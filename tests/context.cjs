// Run from the app root with: node tests/context.cjs
// Uses the existing audit DOM/storage adapter and bundled corpus. No network,
// downloads, live inference, microphone, or production browser storage.
'use strict'
const assert = require('node:assert/strict')
const {boot} = require(process.cwd() + '/tests/audit.cjs')
const cases = []
const check = (name, fn) => cases.push([name, fn])

async function start(seed) {
  const app = boot(seed)
  // Let the module's asynchronous corpus loader finish before a first turn.
  await new Promise(resolve => setImmediate(resolve))
  assert(app.corpusIndex[1].size > 1000, 'Corpus failed to load')
  return app
}
async function say(app, ...turns) {
  let reply
  for (const q of turns) {
    await app.send(q)
    assert.equal(app.el('input').value, '', 'Send did not finish: ' + q)
    const es = app.el('reply').textContent
    const en = app.el('meaning').textContent
    assert(es.trim() && en.trim(), 'Missing a language after: ' + q)
    reply = {es, en}
  }
  return reply
}
function dialogue(name, turns, es, en) {
  check(name, async () => {
    const result = await say(await start(), ...turns)
    assert.match(result.es, es)
    assert.match(result.en, en)
  })
}

// No inference is needed for these expressions already in the app.
dialogue('ordinary conversation still answers the person',
  ['I am thirsty'], /agua/i, /water/i)
dialogue('learner wants to translate their own words',
  ['I am thirsty','How do I say that in Spanish?'], /tengo sed/i, /thirsty/i)
dialogue('learner explicitly points to their own last statement',
  ['I am hungry','How do I say what I just said in Spanish?'], /tengo hambre/i, /hungry/i)
dialogue('learner asks for the meaning of the reply',
  ['I am thirsty','What does that mean?'], /agua/i, /water/i)
dialogue('meaning after a translation in Spanish',
  ['Translate I need a break','¿Qué significa eso?'], /descanso/i, /break/i)
dialogue('repeat after a translation',
  ['Translate No onion, please.','Say it again'], /sin cebolla/i, /onion/i)
dialogue('correction preserves the translation request',
  ['How do I say I am hungry?','No, I meant I am thirsty.'], /tengo sed/i, /thirsty/i)
dialogue('a second adjective inherits the translation frame',
  ['Translate I am hungry','And thirsty?'], /tengo sed/i, /thirsty/i)
dialogue('a second regional word inherits the definition request',
  ['What does chamba mean?','And troca?'], /troca|camioneta|camión/i, /truck|pickup/i)
dialogue('mixed-language continuation keeps definition mode',
  ['What does chamba mean?','¿Y ahorita?'], /ahorita|ahora/i, /now|little while/i)
dialogue('polite request carries a concrete phrase',
  ['Can you help me say I am hungry in Spanish?'], /tengo hambre/i, /hungry/i)
dialogue('teach me how to say is a translation request',
  ["Can you teach me how to say I'm thirsty?"], /tengo sed/i, /thirsty/i)
dialogue('explicit recall of what the learner said',
  ['I am hungry','What did I say?'], /hambre|hungry/i, /hungry/i)
dialogue('explicit correction beats stale saved facts',
  ['My favorite food is beans','Actually, my favorite food is rice','What is my favorite food?'],
  /arroz/i, /rice/i)
dialogue('roleplay can resume after a meaning question',
  ['Practice ordering tacos','Dos tacos','¿Qué significa eso?','Sí, con todo.'], /tomar|beber/i, /drink/i)

check('roleplay explains a phrase before continuing', async () => {
  const a = await start()
  const {en} = await say(a, 'Practice ordering tacos','Dos tacos','¿Qué significa eso?')
  assert.match(en, /onion/i)
  assert.match(en, /cilantro|coriander/i)
  assert.equal(a.state().scene?.step, 2)
})
check('no entiendo is not a taco topping decision', async () => {
  const a = await start()
  await say(a, 'Practice ordering tacos','Dos tacos','No entiendo')
  assert.equal(a.state().scene?.step, 2)
  assert.match((await say(a, 'Sí, con todo.')).en, /drink/i)
})
check('a word containing no is not a drink decision', async () => {
  const a = await start()
  await say(a, 'Practice ordering tacos','Dos tacos','Sí',"I don't know.")
  assert.equal(a.state().scene?.step, 3)
  assert.match((await say(a, 'Un agua, por favor.')).en, /pesos/i)
})
check('topic switch closes the active roleplay', async () => {
  const a = await start()
  const {en} = await say(a, 'Practice ordering tacos','Dos tacos','Cambiemos de tema','Sí')
  assert(!a.state().scene)
  assert.doesNotMatch(en, /drink|cilantro|pesos/i)
})

// A spy checks what the app did before inference. Its placeholder answer
// deliberately contains no test keywords. These are NOT Qwen quality tests.
function spy(a, raw='ES: Vamos a hablar.\nEN: Let us talk.') {
  const calls = []
  a.setModel({chat:{completions:{create:async request => {
    calls.push(request.messages.map(m => ({role:m.role, content:m.content})))
    return {choices:[{message:{content:raw}}]}
  }}}})
  return calls
}
async function probe(turns, seed) {
  const a = await start(seed)
  const calls = spy(a)
  const before = turns.slice(0, -1)
  await say(a, ...before)
  calls.length = 0
  const q = turns.at(-1)
  const reply = await say(a, q)
  const messages = calls.at(-1)
  const prompt = messages?.map(m => m.content).join('\n') || ''
  if (messages) {
    assert.equal(messages.at(-1).role, 'user')
    assert(messages.at(-1).content.includes(q), 'Latest request was lost')
  }
  return {a, q, reply, messages, prompt, evidence:prompt || reply.es+' '+reply.en}
}
check('a specific grammar request avoids the generic help reply', async () => {
  const p = await probe(['Can you help me understand why por is used before a time period?'])
  assert(p.messages || /duration|period|length of time/i.test(p.reply.en), p.reply.en)
})
check('quoted identity question is about the phrase', async () => {
  const p = await probe(["Could you tell me what 'who are you' means in Spanish?"])
  assert(p.messages || /qui[eé]n (eres|es)/i.test(p.reply.es), p.reply.en)
})
check('explicit name request uses the real fictional name, never the demo name', async () => {
  const p = await probe(['My name is Mira','Can you greet me by name?'])
  assert.match(p.evidence, /\bMira\b/i)
  assert.doesNotMatch(p.evidence, /\bLina\b/i)
})
check('corrected name is available, obsolete name is absent', async () => {
  const p = await probe(['My name is Mira','Actually, my name is Sol','Can you greet me by name?'])
  assert.match(p.evidence, /\bSol\b/i)
  assert.doesNotMatch(p.evidence, /\b(Mira|Lina)\b/i)
})
check('forgotten name stays out of the next request and saved vocabulary', async () => {
  const p = await probe(['My name is Mira','What is my name?','Forget my name','Can you greet me by name?'])
  assert.doesNotMatch(p.evidence + JSON.stringify([...p.a.db]), /\bMira\b/i)
})
check('known preference is available for an example', async () => {
  const p = await probe(['My favorite color is yellow','Can you use my favorite color in a sentence?'])
  assert.match(p.evidence, /yellow|amarill[oa]/i)
})
check('a third recent learner turn can supply the missing referent', async () => {
  const p = await probe(['I mailed a package to Leon.','The box was green.',
    'They accepted my receipt.','Who was the recipient?'])
  assert.match(p.evidence, /\bLeon\b/i)
})
check('new subject does not revive old remarks through a related word', async () => {
  const p = await probe(['I planted zinnias in the garden.','My neighbor loved them.',
    "Let's talk about something else",'How do families in Mexico save water?'])
  assert.doesNotMatch(p.evidence, /zinnias|neighbor/i)
})
check('an incidental number does not insert a taco order', async () => {
  const p = await probe(['Just chat','Could you describe your ideal Sunday in two words?'])
  assert(p.messages, 'Open-ended request bypassed model')
  assert.doesNotMatch(p.prompt, /two tacos|dos tacos/i)
})
check('the actual question is the last thing the model reads', async () => {
  const p = await probe(['I helped plant a tree after work','Can you rephrase what I said more casually?'])
  assert(p.messages, 'Rephrasing request bypassed model')
  assert.match(p.prompt, /plant a tree/i)
  assert(p.messages.at(-1).content.trim().endsWith(p.q), 'Example or old remark follows the question')
})
check('short valid bilingual answer survives output filtering', async () => {
  const a = await start()
  const calls = spy(a,'ES: Un boleto de tren.\nEN: A train ticket.')
  const answer = await say(a,'How could I ask for a train ticket?')
  assert.equal(calls.length, 1)
  assert.match(answer.es, /boleto de tren/i)
  assert.match(answer.en, /train ticket/i)
})
check('an invalid model reply does not become a translation', async () => {
  const a = await start()
  const calls = spy(a,'ES: <unverified>\nEN: Read the placeholder.')
  const answer = await say(a,'How could I ask for a train ticket?')
  assert.equal(calls.length, 1)
  assert.doesNotMatch(answer.es+' '+answer.en, /unverified|placeholder/i)
})
check('cleared conversation stays cleared after a reload', async () => {
  const a = await start()
  await say(a, 'My name is Mira','What is my name?')
  a.el('clearConversation').click()
  const p = await probe(['Can you greet me by name?'], Object.fromEntries(a.db))
  assert.doesNotMatch(p.evidence + JSON.stringify([...p.a.db]), /\bMira\b/i)
})

async function run() {
  let passed = 0
  for (const [name, fn] of cases) {
    try { await fn(); passed++; if (process.argv.includes('--verbose')) console.log('PASS', name) }
    catch (e) { console.error('FAIL', name, '-', e.message.replace(/\s+/g,' ').slice(0,200)) }
  }
  console.log(passed + '/' + cases.length + ' conversation checks passed (offline adapter and model spy)')
  if (passed !== cases.length) process.exitCode = 1
}
run().catch(e => {console.error(e); process.exitCode = 1})
