const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),script=html.split('<script type="module">')[1].split('</script>')[0];
new Function(script);
const section=(a,b)=>{const i=script.indexOf(a),j=script.indexOf(b,i);assert(i>=0&&j>i,a);return script.slice(i,j)};
const source=section('const coreKnowledge=','function reviewDue').replace(/\(async\(\)=>\{try\{const rows=[\s\S]*?\}\)\(\);/,'');
const kb=new Function(source+';return {kbAnswer,grammarAnswer,knowledgeContext,coreKnowledge,corpusAdd,corpusAnswer,boundedReferences}')();
const cases=[
['translation',()=>assert.equal(kb.kbAnswer("How do I say I'm hungry in Spanish?")[0],'Tengo hambre.')],
['regional meaning',()=>assert.equal(kb.kbAnswer('What does qué onda mean?')[1],"What's up?")],
['unknown translation',()=>assert.equal(kb.kbAnswer('Translate quantum entanglement'),null)],
['grammar',()=>assert.match(kb.grammarAnswer('Soy sed')[0],/Tengo sed/)],
['grammar negative',()=>assert.equal(kb.grammarAnswer('Tengo sed'),null)],
['bilingual retrieval',()=>assert.match(kb.knowledgeContext('hambre'),/hungry/)],
['irrelevant retrieval',()=>assert.equal(kb.knowledgeContext('quantum physics'),'')],
['knowledge count',()=>assert(kb.coreKnowledge.length>=149)],
['controls',()=>{for(const id of ['load','send','mic','continuous','extras','backupMemory','restoreMemory','rate'])assert(html.includes('id="'+id+'"'))}],
['corpus structure',()=>{const rows=Array.from({length:10},(_,i)=>JSON.parse(fs.readFileSync(path.join(root,'data','corpus-'+String(i).padStart(2,'0')+'.json')))).flat();assert.equal(rows.length,10000);assert.equal(new Set(rows.map(r=>r[0].toLowerCase()+'\t'+r[1].toLowerCase())).size,10000);assert(rows.every(r=>r.length===3&&r[2].includes('CC-BY 2.0')))}],
['exact corpus lookup',()=>{kb.corpusAdd([['La tierra está seca.','The soil is dry.','test']]);assert.equal(kb.corpusAnswer('Translate the soil is dry')[0],'La tierra está seca.');assert.equal(kb.corpusAnswer('Translate la tierra está seca into English')[1],'The soil is dry.')}],
['contextual lookup',()=>{assert.match(kb.boundedReferences('soil dry',''),/tierra/);assert.equal(kb.boundedReferences('quantum physics',''),'');assert.equal(kb.boundedReferences('soil dry','curated'),'curated')}],
['ambiguous translation',()=>{kb.corpusAdd([['Otra frase.','The soil is dry.','test']]);assert.equal(kb.corpusAnswer('Translate the soil is dry'),null)}]
];for(const [name,fn] of cases){fn();console.log('PASS '+name)}console.log(cases.length+' checks passed; browser/device tests separate.');


const conv=new Function(section('function normPhrase(','function recordUse')+section('function conversationControl','function conversationReply')+section('function conversationReply','function conversationFallback')+';return {conversationControl,safeLegacyIntent,conversationReply}')();
const checks=[
['negation',()=>assert.match(conv.conversationControl("I'm not going to bed yet")[1],/still chat/)],
['mixed language',()=>assert.match(conv.conversationControl("I'm muy hungry")[1],/very hungry/)],
['chat mode',()=>assert.match(conv.conversationControl('Just chat')[1],/just chat/)],
['contrast guard',()=>assert.equal(conv.safeLegacyIntent('I had a bad day but now I feel good'),null)],
['negation guard',()=>assert.equal(conv.safeLegacyIntent('I am not going to bed'),null)],
['empathy',()=>assert.match(conv.conversationReply("I'm feeling sad")[1],/sorry/)],
['unknown question',()=>assert.equal(conv.conversationReply('What is quantum physics?'),null)]
];
for(const [name,fn] of checks){fn();console.log('PASS '+name)}
(async()=>{const {review}=await import('../vendor/fsrs.mjs');const t=Date.now(),a=review(null,true,t),b=review(JSON.parse(JSON.stringify(a.card)),false,a.due);assert(a.due>t&&b.due>a.due);console.log('PASS real FSRS round trip');console.log('21 language and scheduler checks passed')})().catch(e=>{console.error(e);process.exitCode=1});

const factsStore={turns:[],highlights:[]};
const mem=new Function('memory',section('function kbNorm','function searchWords')+section('function preferenceFact','function reviewDue')+section('function pruneRetractedFact','function rememberTurn')+';return {personalFact,preferenceRecall,recallAnswer,pruneRetractedFact}')(factsStore);
factsStore.turns.push({time:1,q:'My favorite food is tacos'},{time:2,q:'Actually, my favorite food is pizza'});
assert.match(mem.preferenceRecall("What's my favorite food?")[1],/pizza/);
console.log('PASS latest preference');
factsStore.highlights.push({time:0,q:'My favorite food is beans'},{time:0,q:'My name is Calvin'});
mem.pruneRetractedFact(factsStore,'favorite food');
assert.equal(factsStore.turns.length,0);assert.equal(factsStore.highlights.length,1);
assert.match(mem.preferenceRecall("What's my favorite food?")[1],/remember for sure/);
console.log('PASS explicit fact removal and unrelated fact preservation');
assert.match(mem.recallAnswer('What is my name?')[1],/Calvin/);
console.log('PASS retained name');
assert.equal(mem.personalFact('Is my favorite food pizza?'),null);
console.log('PASS question is not a fact');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
(async()=>{const handlers={},store=new Map(),base='https://example.test/app/';let online=true,p;
new Function('self','caches','fetch','Response',sw)({registration:{scope:base},addEventListener:(k,v)=>handlers[k]=v,skipWaiting:async()=>{},clients:{claim:async()=>{}}},{open:async()=>({put:async(k,v)=>store.set(k,v),match:async k=>store.get(k)})},async()=>{if(!online)throw Error('offline');return {ok:true,clone(){return this}}},{error:()=>({ok:false})});
handlers.install({waitUntil:x=>p=x});await p;assert.equal(store.size,14);online=false;
for(const url of [...store.keys(),base+'index.html']){handlers.fetch({request:{url,mode:url===base||url.endsWith('index.html')?'navigate':'cors',method:'GET'},respondWith:x=>p=x});assert((await p).ok)}
console.log('PASS offline shell and 13 assets plus index alias simulation');
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{const handlers={},stores=new Map(),base='https://example.test/app/';let online=true,p,requests=0;
const key=k=>typeof k==='string'?k:k.url;
new Function('self','caches','fetch','Response',sw)({registration:{scope:base},addEventListener:(k,v)=>handlers[k]=v,skipWaiting:async()=>{},clients:{claim:async()=>{}}},{open:async name=>{if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {put:async(k,v)=>m.set(key(k),v),match:async k=>m.get(key(k))}}},async()=>{requests++;if(!online)throw Error('offline');return {ok:true,status:200,type:'cors',clone(){return this}}},{error:()=>({ok:false})});
const req=url=>({url,method:'GET',mode:'cors',destination:'script',headers:{has:()=>false}});
const run=async request=>{p=null;handlers.fetch({request,respondWith:x=>p=x});return p?await p:null};
const urls=['https://esm.run/@mlc-ai/web-llm@0.2.79','https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2','https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.wasm'];
for(const url of urls)assert((await run(req(url))).ok);
assert.equal(requests,3);online=false;
for(const url of urls)assert((await run(req(url))).ok);
assert.equal(requests,3);
assert.equal(await run(req('https://example.org/unknown.js')),null);
assert.equal(await run({...req(urls[2]),headers:{has:()=>true}}),null);
console.log('PASS runtime cache reuse, origin exclusion and range bypass');
})().catch(e=>{console.error(e);process.exitCode=1});
