// Exercise the unmodified inline module with fictional voices, audio and device events.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('index.html','utf8').split('<script type="module">')[1].split('</script>')[0]
const voice=(name,lang,localService=true)=>({name,lang,voiceURI:name,localService})
const mx=voice('Marta','es-MX'),us=voice('Anna','en-US'),mx2=voice('Maya','es_MX')
const alt=voice('Teresa','es-ES'),uk=voice('Jess','en-GB'),remote=voice('Online','es-MX',false)
const voices=[remote,alt,uk,mx,us,mx2,voice('French','fr-CA'),voice('Remote EN','en-US',false)]
const wait=()=>new Promise(resolve=>setImmediate(resolve))
function boot(db=new Map(),initial=[]){
 const nodes={},events={},spoken=[],timers=new Map(),tracks=[]
 let available=initial,transcript='',stopped,id=0
 const el=k=>nodes[k]??={value:'',textContent:'',hidden:k==='heard',click(){return this.onclick()},
   replaceChildren(){this.children=[]},append(item){this.children.push(item)},focus(){this.focused=true}}
 el('rate').value='0.75'
 const doc={getElementById:el,addEventListener:(k,v)=>events[k]=v,createElement:()=>({})}
 const speech={getVoices:()=>available,addEventListener:(k,v)=>events[k]=v,cancel(){},resume(){},speak(u){spoken.push(u)}}
 const nav={mediaDevices:{getUserMedia:async()=>{const t={stop(){this.stopped=true}};tracks.push(t);return {getTracks:()=>[t]}}}}
 class Recorder{
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['fixture'])});stopped=this.onstop()}
 }
 class Context{
  async resume(){} async close(){} createAnalyser(){return {}} createMediaStreamSource(){return {connect(){}}}
  async decodeAudioData(){return {duration:.05}} createBufferSource(){return {connect(){},start(){}}}
  async startRendering(){return {getChannelData:()=>new Float32Array(16)}}
 }
 const storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
 const env={document:doc,window:{speechSynthesis:speech},speechSynthesis:speech,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
  navigator:nav,localStorage:storage,confirm:()=>true,addEventListener:(k,v)=>events[k]=v,
  setTimeout:(cb,ms)=>{timers.set(++id,{cb,ms});return id},clearTimeout:k=>timers.delete(k),
  setInterval:()=>0,clearInterval(){},MediaRecorder:Recorder,AudioContext:Context,OfflineAudioContext:Context,
  fetch:async()=>({ok:false}),transcribe:async()=>({text:transcript})}
 const api=new Function(...Object.keys(env),source+
  '\nengine={};transcriber=transcribe;return {speak,state:()=>({continuous,speakingNow,recording:recorder?.state,memory})}')(...Object.values(env))
 function choose(key,name){
  const select=el(key);select.value=select.children.find(opt=>opt.textContent.startsWith(name)).value;select.onchange()
 }
 async function record(text,auto=true){
  transcript=text;el('autoSend').checked=auto
  if(api.state().recording!=='recording')await el('mic').click()
  assert.equal(api.state().recording,'recording')
  await el('mic').click();await stopped
 }
 function finish(){
  for(let i=0;i<2;i++){const u=spoken.at(-1);u.onstart();u.onend()}
  assert(!api.state().speakingNow)
 }
 return {...api,el,events,doc,spoken,db,tracks,timers,choose,record,finish,storage,
  update:items=>{available=items;events.voiceschanged()}}
}
async function test(){
 const a=boot()
 assert(a.el('voiceES').disabled)
 a.update(voices)
 for(const [id,count] of [['voiceES',4],['voiceEN',3]]){
  const options=a.el(id).children
  assert.equal(options.length,count)
  assert(!options.some(x=>/Online|Remote|French/.test(x.textContent)))
 }
 a.el('testVoice').click();a.finish()
 assert.deepEqual(a.spoken.map(x=>x.voice),[mx,us])
 a.choose('voiceES','Maya');a.choose('voiceEN','Jess')
 a.update([...voices].reverse())
 const b=boot(a.db,voices)
 b.speak('ES: Hola.\nEN: Hello.',true);b.finish()
 assert.deepEqual(b.spoken.map(x=>x.voice),[mx2,uk])
 assert.deepEqual(b.spoken.map(x=>x.lang),['es-MX','en-GB'])
 assert(Math.abs(b.spoken[0].rate-.60)<1e-6);assert.equal(b.spoken[1].rate,.76)
 b.el('testVoice').click();b.finish()
 assert.deepEqual(b.spoken.slice(-2).map(x=>x.rate),[.75,.95])
 b.update([remote,alt,mx,us]);b.el('testVoice').click();b.finish()
 assert.deepEqual(b.spoken.slice(-2).map(x=>x.voice),[mx,us])
 b.update(voices);b.choose('voiceES','Teresa')
 b.el('input').value='Hello';await b.el('send').click()
 assert.equal(b.spoken.at(-2).voice,alt);assert.equal(b.spoken.at(-1).voice,alt);b.finish()
 b.storage.setItem=()=>{throw Error('No space')}
 b.choose('voiceES','Marta');b.el('testVoice').click();b.finish()
 assert.deepEqual(b.spoken.slice(-2).map(x=>x.voice),[mx,uk])
 const missing=boot(new Map(),[remote,alt,us])
 missing.el('testVoice').click();assert(!missing.spoken.length)
 missing.el('continuous').click();await wait();assert(!missing.spoken.length)
 missing.el('continuous').click();await wait()
 console.log('PASS local-only selectors, delayed list, defaults, saved preferences, missing voices, slow replay')
 const c=boot(new Map(),voices)
 await c.record('Tengo sed')
 assert(!c.el('heard').hidden);assert.equal(c.el('heardText').textContent,'Tengo sed')
 assert.equal(c.el('input').value,'');assert.equal(c.state().memory.turns.length,1)
 assert(![...c.db].some(([k,v])=>k!=='spanish-conversation-v1'&&v.includes('Tengo sed')))
 const stale=c.spoken.at(-1),count=c.spoken.length
 c.el('editHeard').click();stale.onend()
 assert.equal(c.el('input').value,'Tengo sed');assert(c.el('input').focused)
 assert.equal(c.spoken.length,count);assert.equal(c.state().memory.turns.length,1);assert(!c.state().speakingNow)
 c.el('input').value='Tengo hambre';await c.el('send').click();c.finish()
 assert.equal(c.state().memory.turns.length,2);assert(c.el('heard').hidden)
 await c.record('Hello');c.finish();c.el('input').value='A draft';c.el('editHeard').click()
 assert.equal(c.el('input').value,'A draft')
 c.el('input').value='';c.el('clearConversation').click()
 assert(c.el('heard').hidden);assert.equal(c.el('heardText').textContent,'')
 await c.record('My name is Mira');c.finish();await c.record('Forget my name');c.finish()
 assert(c.el('heard').hidden);assert(!JSON.stringify([...c.db]).includes('Mira'))
 await c.record('Hola');c.finish()
 await c.record('My password is PRIVATE_TEST')
 assert(c.el('heard').hidden);assert(!c.el('input').value);assert(!JSON.stringify([...c.db]).includes('PRIVATE_TEST'))
 await c.record('Hola',false);assert(c.el('heard').hidden);assert.equal(c.el('input').value,'Hola')
 c.events.pagehide();assert.equal(c.el('input').value,'')
 await c.record('Hola');c.el('editHeard').click();c.doc.hidden=true;c.events.visibilitychange()
 assert(!c.el('input').value);assert(c.el('heard').hidden)
 console.log('PASS edit without resending, draft, reset, forgetting, sensitive input and hidden page')
 const d=boot(new Map(),voices)
 d.choose('voiceES','Maya');d.el('continuous').click();await wait()
 assert.equal(d.spoken.at(-1).voice,mx2);await d.record('Hello');d.finish()
 const resume=[...d.timers.values()].find(t=>t.ms===600)
 assert(resume);resume.cb();await wait();assert.equal(d.state().recording,'recording')
 d.el('editHeard').click();await wait();resume.cb();await wait()
 assert(!d.state().continuous);assert.notEqual(d.state().recording,'recording')
 assert(d.tracks.every(t=>t.stopped));assert.equal(d.el('input').value,'Hello')
 assert.equal(d.state().memory.turns.length,1)
 console.log('PASS hands-free resume and safe correction during next recording')
}
test().catch(e=>{console.error(e);process.exitCode=1})

