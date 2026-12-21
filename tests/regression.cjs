// Run: node tests/regression.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const script=html.split('<script type="module">')[1].split('</script>')[0];
new Function(script);
const section=(a,b)=>{const i=script.indexOf(a),j=script.indexOf(b,i);assert(i>=0&&j>i);return script.slice(i,j)};
const kb=new Function(section('const coreKnowledge=','function recallAnswer')+';return {kbAnswer,grammarAnswer,knowledgeContext,coreKnowledge}')();
const cases=[
['translation',()=>assert.equal(kb.kbAnswer("How do I say I'm hungry in Spanish?")[0],'Tengo hambre.')],
['regional meaning',()=>assert.equal(kb.kbAnswer('What does qué onda mean?')[1],"What's up?")],
['unknown translation',()=>assert.equal(kb.kbAnswer('Translate quantum entanglement'),null)],
['grammar',()=>assert.match(kb.grammarAnswer('Soy sed')[0],/Tengo sed/)],
['grammar negative',()=>assert.equal(kb.grammarAnswer('Tengo sed'),null)],
['bilingual retrieval',()=>assert.match(kb.knowledgeContext('hambre'),/hungry/)],
['irrelevant retrieval',()=>assert.equal(kb.knowledgeContext('quantum physics'),'')],
['knowledge count',()=>assert(kb.coreKnowledge.length>=70)],
['controls',()=>{for(const id of ['load','send','mic','continuous','extras','backupMemory','restoreMemory','rate'])assert(html.includes('id="'+id+'"'))}]
];for(const [name,fn] of cases){fn();console.log('PASS '+name)}console.log(cases.length+' checks passed; browser/device tests separate.');
