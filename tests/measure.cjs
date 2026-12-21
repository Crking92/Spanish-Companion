const {boot}=require('./audit.cjs')
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)].toFixed(3)
async function main(){
 const a=boot();await new Promise(r=>setImmediate(r))
 console.log('keys',a.corpusIndex.map(m=>[m.size,[...m.values()].filter(x=>!x).length]))
 const start=performance.now();a.boundedReferences('volcano island','');console.log('first index ms',performance.now()-start)
 const timings=[]
 let prompt
 a.setModel({chat:{completions:{create:async({messages})=>{prompt=messages;return {choices:[{message:{content:'ES: Vamos a hablar. EN: Let us talk.'}}]}}}}})
 for(let i=0;i<100;i++)await a.send('We walked through the forest number '+i)
 for(let i=0;i<101;i++){
 let t=performance.now();a.boundedReferences('volcano island','');let b=performance.now()
 a.knowledgeContext('water plants');let c=performance.now()
 await a.send('We walked through the forest number '+(i+100));let d=performance.now()
 timings.push([b-t,c-b,d-c])
 }
 console.log('median ms', [0,1,2].map(i=>median(timings.map(x=>x[i]))),'prompt chars',prompt.map(x=>x.content).join('').length,'heap MiB',Math.round(process.memoryUsage().heapUsed/1048576))
}
main()
