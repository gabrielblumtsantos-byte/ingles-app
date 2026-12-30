// Grava a fala e transcreve com o Whisper no aparelho ou com a IA do Google.
// Mesmo contrato de listen(): {promise, stop}, com {text, error, seconds}.
import{transcribe,reason}from'./ai.js';
const MODEL='onnx-community/whisper-base';let w=null,ready=null,seq=0;const jobs=new Map();
export const canRecord=!!(navigator.mediaDevices?.getUserMedia&&self.MediaRecorder);
const drop=msg=>{w?.terminate();w=null;ready=null;for(const j of jobs.values())j.no(Error(msg));jobs.clear()};
export function prepare(onLoad){
  if(!ready)ready=new Promise((ok,no)=>{w=new Worker('./whisper-worker.js',{type:'module'});w.onerror=()=>{no(Error('modelo'));drop('modelo')};
    w.onmessage=({data:d})=>{if(d.type==='load')prepare.cb?.(d.loaded,d.total);else if(d.type==='ready')ok();
      else if(d.type==='text'){jobs.get(d.id)?.ok(d.text);jobs.delete(d.id)}else if(d.type==='error'){no(Error('modelo'));drop('modelo')}};w.postMessage({model:MODEL})});
  if(onLoad)prepare.cb=onLoad;return ready}
const whisper=async a=>{await prepare();return new Promise((ok,no)=>{const id=++seq;jobs.set(id,{ok,no});w.postMessage({model:MODEL,audio:a,id},[a.buffer])})};
// WAV de 16 bits, mono, 16 kHz, em base64.
export function wav(a){const b=new DataView(new ArrayBuffer(44+a.length*2)),s=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));
  s(0,'RIFF');b.setUint32(4,36+a.length*2,true);s(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,16000,true);b.setUint32(28,32000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);s(36,'data');b.setUint32(40,a.length*2,true);
  a.forEach((x,i)=>b.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));const u=new Uint8Array(b.buffer);let t='';for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(t)}
export const clean=t=>/^\s*[\[(].*[\])]\s*$/.test(t)?'':t.replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim();
let active=null;export const stopRecord=()=>active?.stop();
export function record(engine,{max=60,onText}){active?.stop();let mr,str,timer,stopped=false;const t0=Date.now(),parts=[];
  const me={stop(){stopped=true;if(mr?.state==='recording')mr.stop()}};active=me;
  me.promise=(async()=>{let secs=0;const out=(text,error='',message='')=>({text,error,message,seconds:secs});
    try{str=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})}catch{return out('','not-allowed')}
    try{const t1=Date.now();mr=new MediaRecorder(str);mr.ondataavailable=e=>parts.push(e.data);const done=new Promise(r=>mr.onstop=r);mr.start();if(stopped)mr.stop();timer=setTimeout(()=>me.stop(),max*1000);onText?.('Gravando… O texto aparece quando você terminar.');await done;clearTimeout(timer);secs=Math.round((Date.now()-t1)/1000)}
    catch{return out('','audio-capture')}finally{str.getTracks().forEach(t=>t.stop())}
    let a;try{a=(await new OfflineAudioContext(1,1,16000).decodeAudioData(await new Blob(parts,{type:mr.mimeType}).arrayBuffer())).getChannelData(0).slice()}catch{return out('','leitura','Não consegui ler a gravação. Tente de novo.')}
    let peak=0;for(const x of a)peak=Math.max(peak,Math.abs(x));if(a.length<4800||peak<.01)return out('');
    onText?.('Transcrevendo…');
    try{return out(clean(engine==='google'?await transcribe(wav(a)):await whisper(a)))}catch(e){return out('','motor',engine==='google'?reason(e):'O Whisper não funcionou neste aparelho. Escolha outro reconhecedor em Progresso.')}
  })().finally(()=>{if(active===me)active=null});return me}
