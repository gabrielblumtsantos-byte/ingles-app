// Whisper no próprio aparelho, pelo processador: a placa gráfica costuma falhar no Android.
import{pipeline,env}from'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
env.allowLocalModels=false;let run=null,name='';
onmessage=async({data})=>{try{
  if(data.model!==name){await run?.dispose?.();run=null;const seen={};
    run=await pipeline('automatic-speech-recognition',data.model,{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress'&&p.total){seen[p.file]=[p.loaded,p.total];const v=Object.values(seen);postMessage({type:'load',loaded:v.reduce((a,x)=>a+x[0],0),total:v.reduce((a,x)=>a+x[1],0)})}}});name=data.model;postMessage({type:'ready'})}
  if(data.audio){const t=performance.now(),r=await run(data.audio,{language:'english',task:'transcribe',...(data.audio.length>464000?{chunk_length_s:30,stride_length_s:5}:{})});postMessage({type:'text',id:data.id,text:r.text.trim(),ms:Math.round(performance.now()-t)})}
}catch(e){postMessage({type:'error',id:data.id,message:String(e?.message||e)})}};
