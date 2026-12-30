// Runs the recogniser away from the picture. Its own chatter goes nowhere, and the download reports how far it has got.
const quiet=()=>{};console.log=console.info=console.warn=console.error=quiet;
const real=self.fetch.bind(self);
self.fetch=async(url,options)=>{
  const r=await real(url,options);if(!r.ok||!/\.tar\.gz$/.test(String(url)))return r;
  const all=Number(r.headers.get('content-length'))||0;let got=0,told=-1;
  const body=r.body.pipeThrough(new TransformStream({transform(part,out){got+=part.length;const k=all?Math.floor(got/all*100):0;if(k!==told){told=k;postMessage({event:'progress',percent:k});}out.enqueue(part);}}));
  return {ok:true,status:r.status,headers:r.headers,body};
};
import('../vendor/vosk/vosk.worker.js').then(()=>postMessage({event:'awake'}),e=>postMessage({event:'error',error:String(e?.message??e)}));
