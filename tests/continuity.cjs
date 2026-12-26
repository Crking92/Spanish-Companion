// High-value edge cases after review. Exercise the actual Send handler with
// fictional state. Stub the model to inspect message construction and parsing.
const assert=require('node:assert/strict')
const {boot}=require('./audit.cjs')
const run=async()=>{
 const a=boot()
 await new Promise(r=>setImmediate(r))
 let calls=[],raw='ES: Probemos algo diferente.\nEN: Let us try something different.'
 function spy(app){
  app.setModel({chat:{completions:{create:async o=>{
   calls.push(o.messages);return {choices:[{message:{content:raw}}]}
  }}}})
 }
 spy(a)
 async function local(q,re){
  const count=calls.length
  assert.match(await a.send(q),re,q)
  assert.equal(calls.length,count,q+' called the model')
 }
 await local('I am thirsty',/water/i)
 await local('How do I say that?',/Tengo sed/)
 await local('What does that mean in English?',/thirsty/i)
 await local('Why tengo?',/tener/)
 await local('Say it again but slower',/tener/)
 await local('Translate chamba',/job/)
 await local('¿Y ahorita?',/little while/)
 await local('Translate who are you into Spanish?',/Quién eres/)
 await local('Translate good morning',/Buenos días/)
 await local('And good night?',/Buenas noches/)
 await local('Translate I am tired',/cansado/)
 await local('But I’m a woman',/cansada/)
 await local('Can we just talk?',/platicar/)
 assert(a.el('practice').hidden)
 await local("I'm tired",/rough day/)
 await local('Yeah',/hardest/)
 await local('I am hungry',/eating/)
 await local('Tacos',/salsa/)
 console.log('PASS chained referents, register, slow repeat route and conversation replies')
 await local('Practice ordering tacos',/damos/)
 await local('Dos tacos',/cilantro/)
 await local('No entiendo',/onion/i)
 assert.equal(a.state().scene.step,2)
 await local('Sin cebolla, por favor',/drink/)
 await local("I don't know yet",/drink/)
 assert.equal(a.state().scene.step,3)
 await local('Un vaso de agua, por favor',/pesos/)
 await local('How much is it?',/cien/)
 await local('Cash',/Gracias/)
 assert(!a.state().scene)
 console.log('PASS interruptions, order details, price and scene exit')
 for(const q of ['What does he want for lunch?', 'What does your day usually look like?']){
  const before=calls.length
  await a.send(q)
  assert.equal(calls.length,before+1)
  assert.doesNotMatch(calls.at(-1)[0].content,/translate the requested|explain the requested/i)
  assert.equal(calls.at(-1).at(-1).content,q)
 }
 raw='ES: Tengo hambre.\nEN: I am thirsty.'
 assert.doesNotMatch(await a.send('Give me an example of a feeling'),/thirsty/)
 assert.match(a.el('meaning').textContent,/hungry/)
 raw='**ES** — Un boleto de tren.\n**EN** — A train ticket.'
 assert.match(await a.send('How could I ask about a ticket?'),/train ticket/)
 raw='ES: <script>bad</script> EN: Do not read this.'
 assert.doesNotMatch(await a.send('And a bus?'),/bad|script|Do not/)
 console.log('PASS ordinary questions, bilingual formatting, curated correction and markup rejection')
 await local('My name is Pia',/Pia/)
 await local('What did I just say?',/Which phrase/)
 await local('Can you greet me by name?',/Pia/)
 await local('Repeat that',/Pia/)
 await local('Forget my name',/anymore/)
 assert(!JSON.stringify([a.state(),[...a.db]]).includes('Pia'))
 await local('I grow tomatoes',/plant/)
 await local('How do I say that?',/Cultivo tomates/)
 await local('Forget what I grow',/anymore/)
 assert.doesNotMatch(JSON.stringify([a.state(),[...a.db]]),/tomato|tomate/i)
 await a.send('A fictional town called Redbridge.')
 await local('Change the subject',/talk about/)
 const b=boot(Object.fromEntries(a.db))
 spy(b)
 await b.send('Is a bridge easy to build?')
 assert(!JSON.stringify(calls.at(-1)).includes('Redbridge'))
 console.log('PASS no stale personal quotes, forgetting, topic boundary after reload')
 const c=boot()
 let finish
 c.setModel({chat:{completions:{create:()=>new Promise(done=>finish=done)}}})
 const response=c.send('Can we go for a walk?')
 c.el('input').value='My next draft'
 finish({choices:[{message:{content:'ES: ¿A dónde?\nEN: Where to?'}}]})
 await response
 assert.equal(c.el('input').value,'My next draft')
 console.log('PASS in-flight draft protection')
}
run().catch(e=>{console.error(e);process.exitCode=1})
