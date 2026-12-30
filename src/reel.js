// One recording, read a line at a time. A request that hangs must not hold up its line, nor the lines after it: after a
// moment a second one is sent beside it, and whichever answers first is used.
const after=(ms,v=null)=>new Promise(r=>setTimeout(r,ms,v));
export function createReel(url,bytes,{get=(u,o)=>fetch(u,o),shelf=globalThis.caches,patience=2500,tries=4,limit=20000}={}){
  let whole=null,looked=null,first=null;const parts=new Map();
  const slice=(from,to)=>whole instanceof ArrayBuffer?whole.slice(from,to):whole.slice(from,to).arrayBuffer();
  // The copy kept for offline play, if there is one. It is read from storage piece by piece, never held in memory.
  const look=()=>looked??=Promise.race([(async()=>{try{const b=await (await shelf?.match(url))?.blob();if(b?.size===bytes)whole=b;}catch{}})(),after(1500)]);
  async function ask(from,to,signal){
    const r=await get(url,{headers:{Range:`bytes=${from}-${to-1}`},signal,cache:'no-store',priority:'high'});if(!r.ok)throw Error('voices '+r.status);
    const got=await r.arrayBuffer();if(r.status===206&&got.byteLength===to-from)return got;
    if(got.byteLength!==bytes)throw Error('voices length');whole??=got;return got.slice(from,to); // a server that sends the lot
  }
  function hurry(from,to){
    return new Promise((ok,no)=>{let sent=0,out=0,over=false,timer;const stops=[],end=(f,v)=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(last);for(const s of stops)s.abort();f(v);},last=setTimeout(()=>end(no,Error('voices late')),limit);
      const send=()=>{clearTimeout(timer);if(over||sent>=tries)return;const s=new AbortController();stops.push(s);sent++;out++;ask(from,to,s.signal).then(v=>end(ok,v),e=>{out--;if(over)return;if(sent<tries)timer=setTimeout(send,250);else if(!out)end(no,e);});timer=setTimeout(send,patience*sent);};send();});
  }
  async function read(from,to){
    await look();if(!whole&&first)await Promise.race([first,after(1200)]); // the first answer shows whether parts are given
    if(whole)return slice(from,to);const p=hurry(from,to);first??=p.catch(()=>{first=null;});return p;
  }
  return {
    part(from,to){const k=from+'-'+to;let p=parts.get(k);if(p)parts.delete(k);else p=read(from,to).catch(e=>{parts.delete(k);throw e;});parts.set(k,p);while(parts.size>80)parts.delete(parts.keys().next().value);return p;},
    // Fetch the whole of it, quietly, for offline play. The offline copy (sw.js) keeps what passes through.
    async keep(){await look();if(whole)return;try{const r=await get(url,{priority:'low'}),b=r.status===200?await r.blob():null;if(b?.size===bytes)whole??=b;}catch{}}
  };
}
