// The Invitation's recording is one long performance. Decoding all of it takes about 90 MB, more than a headset or an
// older phone may allow, so a line is cut out of the MP3 by its time: constant 128 kbit/s, 1152 samples to a frame.
const RATE=16000,FRAME=1152/44100,SIZE=RATE*FRAME,LEAD=4,LATE=1105/44100; // LATE: the encoder's own delay
export const HEAD=461; // where the sound starts, after the file's labels
export const passage=(from,length,total,head=HEAD)=>[Math.max(head,Math.floor(head+(from/FRAME-LEAD)*SIZE)-2),Math.min(total,Math.ceil(head+(from+length+.08)*RATE)+Math.ceil(SIZE))];
const size=(b,i)=>b[i]===0xff&&(b[i+1]&0xfe)===0xfa&&(b[i+2]>>4)===9&&(b[i+2]&12)===0?417+((b[i+2]>>1)&1):0;
// Start on a whole frame, and say what time that frame has. The first frames lean on ones that were cut off, so LEAD are spare.
export function align(bytes,start,head=HEAD){
  for(let i=0;i<Math.min(bytes.length-900,900);i++){const n=size(bytes,i);if(!n||!size(bytes,i+n))continue;return {at:i,time:Math.max(0,Math.round((start+i-head)/SIZE))*FRAME-LATE};}
  return null;
}
