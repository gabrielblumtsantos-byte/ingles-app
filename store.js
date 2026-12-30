// Diário de tentativas: só cresce. O estado é recalculado a partir dele.
// Um documento por aparelho e dia, para celular e computador nunca disputarem o mesmo.
import{newItem,review}from'./engine.js';
export const today=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
const KEY='ingles.diario.v1',read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
export function rebuild(books){
  const seen=new Set(),ev=Object.values(books).flatMap(b=>b.events||[]).filter(e=>!seen.has(e.id)&&seen.add(e.id)).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:a.id<b.id?-1:1);
  const items={},s={items,events:ev,cards:[],talks:[],sessions:[],lessons:[]};
  for(const e of ev){
    if(e.type==='add')items[e.item]??=newItem(e.day,{start:e.start});
    else if(e.type==='try'&&items[e.item]){try{review(items[e.item],e.day,e.level,e.result,e.modality||'speech',e.context)}catch{}}
    else if(e.type==='card')s.cards.push(e);else if(e.type==='talk')s.talks.push(e);else if(e.type==='session')s.sessions.push(e);else if(e.type==='lesson')s.lessons.push(e)}
  return s}
export async function openStore(onChange){
  let dev=read('ingles.aparelho');if(!dev){dev=Math.random().toString(36).slice(2,10);write('ingles.aparelho',dev)}
  const books=read(KEY)||{};let db=null,mode='neste aparelho',state=rebuild(books),queue=Promise.resolve();
  const refresh=()=>{state=rebuild(books);onChange()},push=id=>{if(db)queue=queue.then(()=>db.doc('books/'+id).set(books[id])).then(()=>{mode='sincronizado'},()=>{mode='aguardando rede; salvo neste aparelho'}).then(onChange)};
  const merge=(id,b)=>{const m=new Map([...(books[id]?.events||[]),...(b?.events||[])].map(e=>[e.id,e]));const grew=m.size>(books[id]?.events.length||0);books[id]={events:[...m.values()]};return grew};
  // Tira um dia inteiro do diário. Guarda a cópia antes: sem cópia, não apaga.
  const BK='ingles.apagado',dayEvents=day=>Object.values(books).flatMap(b=>b.events).filter(e=>e.day===day);
  const removal={count:day=>{const e=dayEvents(day),n=t=>e.filter(x=>x.type===t).length;return{total:e.length,lessons:n('lesson'),tries:n('try'),talks:n('talk'),levels:n('level')}},
    removeDay(day){const cut=dayEvents(day);if(!cut.length)return 0;const copy={};for(const[id,b]of Object.entries(books)){const e=b.events.filter(x=>x.day===day);if(e.length)copy[id]={events:e}}
      if(!write(BK,{day,books:copy}))throw Error('copia');for(const id in copy){books[id].events=books[id].events.filter(x=>x.day!==day);if(!books[id].events.length)delete books[id]}write(KEY,books);refresh();return cut.length},
    get removed(){return read(BK)},undoRemove(){const b=read(BK);if(!b)return 0;const n=api.merge(JSON.stringify(b.books));try{localStorage.removeItem(BK)}catch{}refresh();return n}};
  const api={removal,merge(raw){const o=JSON.parse(raw);let n=0;for(const[id,b]of Object.entries(o)){if(!Array.isArray(b?.events))throw Error('formato');const a=books[id]?.events.length||0;merge(id,b);n+=books[id].events.length-a}write(KEY,books);for(const id in o)push(id);refresh();return n},get state(){return state},get mode(){return mode},books,
    add(type,data){const at=new Date().toISOString(),day=today(),id=dev+'_'+day;(books[id]??={events:[]}).events.push({id:dev+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at,day,type,...data});
      if(!write(KEY,books)&&!db)mode='não consegui salvar: copie seus dados em Progresso';state=rebuild(books);push(id)}};
  (async()=>{try{db=await self.claude?.use?.('db')}catch{}if(!db)return;
    db.collection('books').onSnapshot(s=>{let grew=false;const remote=new Map(s.docs.map(d=>[d.id,d.data()]));
      for(const[id,b]of remote)grew=merge(id,b)||grew;
      if(!s.metadata?.fromCache)for(const id in books)if(id.startsWith(dev)&&books[id].events.length>(remote.get(id)?.events.length||0))push(id);
      mode='sincronizado';write(KEY,books);grew?refresh():onChange()},()=>{mode='sem sincronização; salvo neste aparelho';onChange()})})();
  return api}
