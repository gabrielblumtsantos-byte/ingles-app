// Ouvir e falar com o que o navegador oferece de graça.
import{join}from'./facts.js';
const SR=self.SpeechRecognition||self.webkitSpeechRecognition;let active=null;
export const canListen=!!SR;
export const say=(t,rate=1)=>new Promise(done=>{if(!self.speechSynthesis)return done(false);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=rate;const v=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));u.voice=v.find(x=>/US/i.test(x.lang))||v[0]||null;u.onend=()=>done(true);u.onerror=()=>done(false);speechSynthesis.speak(u);setTimeout(()=>done(false),15000)});
export const stopAll=()=>{active?.stop();try{speechSynthesis.cancel()}catch{}};
// Religa o reconhecedor nas pausas, até a pessoa terminar ou o tempo acabar.
export function listen({max=60,onText}){
  if(active)active.stop();let stop=false,rec,parts=[],timer,finish;const t0=Date.now();
  const promise=new Promise(r=>finish=r);
  const end=error=>{clearTimeout(timer);if(active===me)active=null;finish({text:parts.join(' ').trim(),error,seconds:Math.round((Date.now()-t0)/1000)})};
  const begin=()=>{let fin='',err='',over=false;rec=new SR();rec.lang='en-US';rec.interimResults=true;rec.continuous=false;
    rec.onresult=e=>{let s='';for(const r of e.results){const x=r[0].transcript.trim();s=x.toLowerCase().startsWith(s.toLowerCase())?x:(s+' '+x).trim()}fin=s;onText?.([...parts,s].join(' ').trim())};
    rec.onerror=e=>err=e.error;
    rec.onend=()=>{if(over)return;over=true;parts=join(parts,fin);const fatal=/not-allowed|service-not-allowed|audio-capture|network|language-not-supported/.test(err)?err:'';
      if(stop||fatal)return end(fatal);setTimeout(()=>{if(stop)return end('');try{begin()}catch{end('start')}},120)};
    rec.start()};
  const me={promise,stop(){if(stop)return;stop=true;try{rec.stop()}catch{}setTimeout(()=>end(''),2500)}};
  active=me;if(!SR){end('unsupported');return me}
  timer=setTimeout(()=>me.stop(),max*1000);try{begin()}catch{end('start')}return me}
export const why=e=>({unsupported:'Este navegador não reconhece voz. Abra no Chrome.',network:'O serviço de voz não respondeu. Confira a internet.','audio-capture':'Nenhum microfone encontrado.'}[e]||(e?'O microfone não está liberado aqui. Abra o endereço no Chrome, fora do aplicativo do Claude. Se acabou de autorizar, toque outra vez.':''));
