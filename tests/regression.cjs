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
