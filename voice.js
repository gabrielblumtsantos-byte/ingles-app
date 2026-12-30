// Ouvir e falar com o que o navegador oferece de graça.
import{join}from'./facts.js';
const SR=self.SpeechRecognition||self.webkitSpeechRecognition;let active=null;
export const canListen=!!SR;
// Fala frase por frase: textos longos cortam em alguns aparelhos.
export const say=(t,rate=1)=>new Promise(done=>{if(!self.speechSynthesis)return done(false);speechSynthesis.cancel();const all=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)),voice=all.find(x=>/US/i.test(x.lang))||all[0]||null;
  const parts=t.match(/[^.?!]+[.?!]*/g)||[t];parts.forEach((x,i)=>{const u=new SpeechSynthesisUtterance(x.trim());u.lang='en-US';u.rate=rate;u.voice=voice;u.onerror=()=>done(false);if(i===parts.length-1)u.onend=()=>done(true);speechSynthesis.speak(u)});setTimeout(()=>done(false),15000+t.length*90)});
export const stopAll=()=>{active?.stop();try{if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel()}catch{}};
// Religa o reconhecedor nas pausas, até a pessoa terminar ou o tempo acabar.
export function listen({max=60,onText}){
  if(active)active.stop();let stop=false,rec,parts=[],fin='',ended=false,timer,finish;const t0=Date.now();
  const promise=new Promise(r=>finish=r);
  // O iPhone pode nunca avisar que parou: o que já foi ouvido entra aqui.
  const end=error=>{if(ended)return;ended=true;clearTimeout(timer);parts=join(parts,fin);fin='';if(active===me)active=null;finish({text:parts.join(' ').trim(),error,seconds:Math.round((Date.now()-t0)/1000)})};
  const begin=()=>{let err='',over=false;fin='';rec=new SR();rec.lang='en-US';rec.interimResults=true;rec.continuous=false;
    rec.onresult=e=>{if(over||ended)return;let s='';for(const r of e.results){const x=r[0].transcript.trim();s=x.toLowerCase().startsWith(s.toLowerCase())?x:(s+' '+x).trim()}fin=s;onText?.([...parts,s].join(' ').trim())};
    rec.onerror=e=>err=e.error;
    rec.onend=()=>{if(over||ended)return;over=true;parts=join(parts,fin);fin='';const fatal=/not-allowed|service-not-allowed|audio-capture|network|language-not-supported/.test(err)?err:'';
      if(stop||fatal)return end(fatal);setTimeout(()=>{if(stop)return end('');try{begin()}catch{end('start')}},120)};
    rec.start()};
  const me={promise,stop(){if(stop)return;stop=true;try{rec.stop()}catch{}setTimeout(()=>end(''),1500)}};
  active=me;if(!SR){end('unsupported');return me}
  timer=setTimeout(()=>me.stop(),max*1000);try{begin()}catch{end('start')}return me}
export const why=e=>({unsupported:'Este navegador não reconhece voz. Abra no Chrome.',network:'O serviço de voz não respondeu. Confira a internet.','audio-capture':'Nenhum microfone encontrado.','service-not-allowed':'O reconhecimento de voz está desligado. No iPhone, ligue em Ajustes, Geral, Teclado, Ativar Ditado.'}[e]||(e?'O microfone não está liberado aqui. Abra o endereço no Chrome, fora do aplicativo do Claude. Se acabou de autorizar, toque outra vez.':''));
