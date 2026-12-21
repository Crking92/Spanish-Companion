// Exercises the complete inline module with a DOM/storage adapter. No model downloads.
const fs=require('node:fs'), assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
const src=html.split('<script type="module">')[1].split('</script>')[0]
const rows=Array.from({length:10},(_,i)=>require(process.cwd()+'/data/corpus-0'+i+'.json'))
function boot(seed={}){
 const nodes={},alerts=[],db=new Map(Object.entries(seed)),events={}
 const el=id=>nodes[id]??={value:'',textContent:'',focus(){},click(){return this.onclick()}}
 const doc={getElementById:el,addEventListener:(k,v)=>events[k]=v}
 const storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
 const api=new Function('document','localStorage','window','navigator','confirm','alert','fetch','addEventListener',
 src+ `\nreturn {lessonPlans,corpusIndex,knowledgeContext,boundedReferences,coreKnowledge,scheduleReview,personalFact,
 setModel(m){engine=m},setScheduler(f){fsrsReview=f},state:()=>({last,current,history,memory,seen,scene,activeLesson,continuous,speakingNow})}`)
 (doc,storage,{}, {},()=>true,x=>alerts.push(x),async url=>({ok:true,json:async()=>rows[Number(url.match(/(\d+)\.json/)[1])]}),(k,v)=>events[k]=v)
 const send=async q=>{el('input').value=q;await el('send').onclick();return el('reply').textContent+' | '+el('meaning').textContent}
 return {...api,el,send,db,alerts,storage,events}
}
const tests=[]
const check=(name,f)=>tests.push([name,f])
const dialogues=[
[['Hello',/día/],['And you?',/gracias/]],
[['Buenos días',/Hola/],['Muy bien',/hecho/]],
[['My name is Lia',/.+/],["What's my name?",/Lia/]],
[['Estoy triste',/siento/],['sí',/escucho/]],
[["I'm sad",/sorry/],['no gracias',/otra cosa/]],
[['Tengo sed',/agua/],['yes',/water/]],
[['Tell me a joke',/pez/]], [['Cuéntame un chiste',/Nada/]],
[['I had a great day',/best part/]], [['I’m not hungry',/plans/]],
[['I am hungry but I already ate',/comiste/]],
[['No estoy cansada',/planes|ganas/]], [['I am muy hungry',/very hungry/]],
[['Estoy very tired',/pesado/]], [['Me entendiste mal',/Perdón/]],
[['I did it',/progress/]], [['Me cuesta mucho',/normal/]],
[['How do I say I am hungry in Spanish?',/Tengo hambre/]],
[['¿Cómo se dice I am thirsty en español?',/Tengo sed/]],
[['What does chamba mean?',/work|job/i]], [['¿Qué significa troca?',/truck/i]],
[['What does órale mean?',/depending/]], [['¿Qué significa ahorita?',/right now/]],
[['Translate quantum entanglement',/reliable/]], [['What is my name?',/remember/]],
[['My favorite food is beans',/.+/],['Actually, my favorite food is rice',/.+/],['What is my favorite food?',/rice/]],
[['My name is Lia',/.+/],['Actually, my name is Mira',/.+/],['What is my name?',/Mira/],['Forget my name',/anymore/],['What is my name?',/remember/]],
[['I grow tomatoes',/.+/],['What am I growing?',/tomatoes/],['I stopped growing tomatoes',/anymore/],['What am I growing?',/remember/]],
[['Practice ordering tacos',/damos/],['Dos tacos',/cilantro/],['sí',/tomar/],['agua',/pesos/],['tarjeta',/Gracias/]],
[['Practice ordering tacos',/damos/],['Just chat',/platicar/],['Dos tacos',/^(?!.*cilantro)/]],
[['Practice ordering tacos',/damos/],['Change the subject',/platicar/],['Dos tacos',/^(?!.*cilantro)/]],
[['I made a garden bed',/^(?!.*descanses)/]], [['Can I buy a bed?',/^(?!.*descanses)/]],
[['Why are you tired?',/^(?!.*rough day|.*rest for)/]],
[['I was tired although I feel great now',/^(?!.*rest for)/]],
[['Translate who are you into French',/reliable/]],
[['Who are you?',/companion/]], [['No sé',/poco/]],
[['Teach me Spanish',/poco/]], [['Talk to you tomorrow',/mañana/]],
[['Thanks',/nada/],['Repeat that',/nada/]],
[['Soy sed',/Tengo sed/]], [['Yo querer tacos',/Quiero tacos/]],
[['What does year mean?',/^(?!.*anus)/]],
[['Translate I am hungry in Spanish',/hambre/]],
[['What is the difference between tu and usted?',/informal/]],
[['No tengo hambre',/planes/]], [['¿Qué significa qué onda?',/up/]],
[['Hello',/día/],['Hello',/^(?!.*Cómo va tu día)/]],
[['I have no idea',/more|más/]], [['¿Cómo te llamas?',/compañera/]]
]
for(const d of dialogues)check(d[0][0],async()=>{const a=boot();for(const [q,re] of d)assert.match(await a.send(q),re)})
check('clear during inference',async()=>{
 const a=boot();let finish
 a.setModel({chat:{completions:{create:()=>new Promise(r=>finish=r)}}})
 const pending=a.send('A fictional story about Mira')
 a.el('clearConversation').click()
 finish({choices:[{message:{content:'ES: Hola Mira. EN: Hello Mira.'}}]})
 await pending;assert.equal(a.state().memory.turns.length,0);assert(!a.state().last)
})
check('clear playback and vocabulary privacy',async()=>{
 const a=boot();await a.send('Hello');await a.send('My name is Lia');await a.send('What is my name?')
 a.el('clearConversation').click();assert(!a.state().last);assert(!JSON.stringify([...a.db]).includes('Lia'));assert(Object.keys(a.state().seen).length)
})
check('forget during exercise',async()=>{
 const a=boot();await a.send('My name is Lia');await a.send('Practice beginner lesson: Greetings')
 await a.send('Forget my name');assert(!JSON.stringify(a.state()).includes('Lia'))
})
check('correction purges old context',async()=>{
 const a=boot();await a.send('My name is Lia');await a.send('What is my name?');await a.send('Actually, my name is Mira')
 assert(!JSON.stringify(a.state()).includes('Lia'))
})
check('no sensitive persistence',async()=>{const a=boot();await a.send('My password is FAKE_EXAMPLE');assert(!JSON.stringify([...a.db]).includes('FAKE_EXAMPLE'))})
check('negative coaching',async()=>{const a=boot();await a.send('I am not hungry');assert(a.el('practice').hidden)})
check('broken storage shape',async()=>{const a=boot({'spanish-phrases-v1':'null','spanish-conversation-v1':'{"turns":[null],"highlights":[]}'});assert.match(await a.send('hi'),/Hola/)})
check('FSRS fallback',()=>{const a=boot(),v={fsrsCard:{example:true}};a.setScheduler(()=>{throw Error()});a.scheduleReview(v,false,1);assert.equal(v.due,21600001);assert(v.fsrsCard.example)})
check('malformed backup',async()=>{
 const a=boot(),input=a.el('restoreMemory');await a.send('Hola')
 input.files=[{size:200,text:async()=>'{"version":1,"memory":{"turns":[],"highlights":[]},"seen":{"__proto__":{"delayedUseDays":42}}}'}]
 await input.onchange();assert.equal(a.state().memory.turns.length,1)
})
check('hint withholds full target',async()=>{const a=boot();await a.send('Practice advanced lesson: Subjunctive');assert.doesNotMatch(await a.send('hint'),/Espero que te vaya bien/)})
check('chat escape',async()=>{const a=boot();await a.send('Practice beginner lesson: Food');assert.match(await a.send('What does órale mean?'),/depending/)})
check('alternative answer',async()=>{const a=boot();await a.send('Practice intermediate lesson: Past habits');assert.match(await a.send('Cuando era niña, jugaba afuera.'),/match|works/i)})
check('long turn control',async()=>{const a=boot();for(let i=0;i<315;i++)await a.send(i%2?'hola':'gracias');assert.equal(a.state().memory.turns.length,300);assert(a.state().history.length<=6)})
async function run(){
 let failed=0
 for(const [name,test] of tests){try{await test()}catch(e){failed++;console.error('FAIL',name,e.message.slice(0,110))}}
 console.log(tests.length-failed,'/',tests.length,'passed;',dialogues.length,'dialogues')
 if(failed)process.exitCode=1
}
if(require.main===module)run()
module.exports={boot,rows}
