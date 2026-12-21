// Simulated device callbacks, real lifecycle handlers from index.html.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('index.html','utf8').split('<script type="module">')[1].split('</script>')[0]
const nodes={},events={},spoken=[],tracks=[],timers=new Map()
const el=k=>nodes[k]??={value:'',textContent:'',click(){return this.onclick()}}
const doc={getElementById:el,addEventListener:(k,v)=>events[k]=v}
const speech={getVoices:()=>['es-MX','en-US'].map(lang=>({localService:true,lang})),cancel(){},resume(){},speak(u){spoken.push(u)}}
let grant
const nav={mediaDevices:{getUserMedia:()=>new Promise(r=>grant=()=>{const t={stop(){this.stopped=true}};tracks.push(t);r({getTracks:()=>[t]})})}}
class Recorder{
 state='inactive'
 start(){this.state='recording'}
 stop(){this.state='inactive';queueMicrotask(()=>this.onstop())}
}
class Context{
 resume(){return Promise.resolve()}
 close(){return Promise.resolve()}
 createAnalyser(){return {}}
 createMediaStreamSource(){return {connect(){}}}
}
let id=0
const env={document:doc,window:{speechSynthesis:speech},speechSynthesis:speech,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
 navigator:nav,localStorage:{getItem(){},setItem(){}},addEventListener:(k,v)=>events[k]=v,
 setTimeout:(cb,ms)=>{timers.set(++id,{cb,ms});return id},clearTimeout:k=>timers.delete(k),
 MediaRecorder:Recorder,AudioContext:Context,fetch:async()=>({ok:false})}
const app=new Function(...Object.keys(env),src+`
engine={};transcriber=()=>{};return {speak,state:()=>({continuous,micBusy,speakingNow,recording:recorder?.state})}`)(...Object.values(env))
const tick=()=>new Promise(r=>setImmediate(r))
async function test(){
 for(let i=0;i<100;i++){
  app.speak('ES: Hola. EN: Hello.')
  const u=spoken.at(-1);assert.equal(u.lang,'es-MX')
  u.onstart();u.onend();u.onend()
  assert(app.state().speakingNow)
  const en=spoken.at(-1);assert.equal(en.lang,'en-US');en.onstart();en.onend()
  assert(!app.state().speakingNow);assert(!timers.size)
 }
 app.speak('ES: Hola. EN: Hello.')
 for(const {cb} of [...timers.values()])cb()
 assert(!app.state().speakingNow)
 console.log('PASS 100 bilingual playbacks, duplicate end, startup timeout')
 el('continuous').click();el('continuous').click();grant();await tick()
 assert(tracks[0].stopped);assert(!app.state().continuous)
 el('continuous').click();grant();await tick();assert.equal(app.state().recording,'recording')
 doc.hidden=true;events.visibilitychange();await tick()
 assert(tracks[1].stopped);assert(!app.state().continuous);assert(!app.state().micBusy)
 doc.hidden=false;el('mic').click();grant();await tick();events.pagehide();await tick()
 assert(tracks[2].stopped);assert(!app.state().micBusy)
 console.log('PASS delayed permission, hidden hands-free, manual page exit')
}
test().catch(e=>{console.error(e);process.exitCode=1})
