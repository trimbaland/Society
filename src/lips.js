// What a face does with the words. The jaw opens with the loudness of the voice; the lips take their shape from the
// letters of the word being said, and lead it slightly, as real lips do. Nothing here needs three.js, so it is tested alone.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// Mouth shapes by sound: jaw, lips forward, lips back, lips shut; then how long the sound lasts beside a plain vowel.
const S={
  a:[.95,0,.15,0,1.1],o:[.70,.60,0,0,1.1],e:[.50,0,.55,0,.9],i:[.42,0,.65,0,.8],u:[.45,.35,0,0,.9],
  oo:[.30,1,0,0,1.2],ow:[.80,.55,0,0,1.3],ee:[.28,0,1,0,1.2],ay:[.62,0,.70,0,1.3],er:[.38,.35,0,0,1.1],aw:[.80,.65,0,0,1.3],
  m:[0,0,0,1,.7],f:[.10,0,.20,.55,.6],w:[.18,1,0,0,.6],r:[.25,.55,0,0,.5],s:[.08,0,.65,0,.7],sh:[.14,.80,0,0,.8],th:[.20,0,.25,0,.6],l:[.32,0,.20,0,.5],t:[.18,0,.35,0,.4],k:[.30,0,.15,0,.45],h:[.40,0,0,0,.3]
};
const RULES=[[/^(igh|eigh)/,'ay'],[/^(ough|augh)/,'aw'],[/^(tch|sh|ch|j|dge)/,'sh'],[/^(th)/,'th'],[/^(ph|f|v)/,'f'],[/^(wh|w|qu)/,'w'],[/^(oo|ou(?=r?$)|ew|ue)/,'oo'],[/^(ow|ou|oa)/,'ow'],[/^(ee|ea|ie|ey|y$)/,'ee'],[/^(ai|ay|ei)/,'ay'],[/^(aw|au|or|oar)/,'aw'],[/^(er|ir|ur)/,'er'],[/^(oi|oy)/,'ow'],
  [/^(m|b|p)/,'m'],[/^(s|z|c(?=[eiy])|x)/,'s'],[/^r/,'r'],[/^l/,'l'],[/^(kn|n|t|d)/,'t'],[/^(ck|k|g|c)/,'k'],[/^h/,'h'],[/^a/,'a'],[/^o/,'o'],[/^i/,'i'],[/^u/,'u'],[/^y/,'i'],[/^e/,'e']];
// The sounds of a word, each with the part of the word it fills (0 to 1). Rough English, good enough for lips.
export function sounds(word){
  let w=word.toLowerCase().replace(/[^a-z]/g,'');if(w.length>3)w=w.replace(/e$/,'');const list=[];
  while(w){const r=RULES.find(([x])=>x.test(w));if(!r){w=w.slice(1);continue;}const n=w.match(r[0])[0].length;if(list[list.length-1]!==r[1])list.push(r[1]);w=w.slice(n);}
  const total=list.reduce((t,k)=>t+S[k][4],0)||1;let at=0;return list.map(k=>{const from=at/total;at+=S[k][4];return {k,from,to:at/total};});
}
// The mouth at a moment of a word: neighbours blend, but lips that must meet do meet.
export function mouthAt(list,u){
  const o={jaw:0,round:0,wide:0,press:0};if(!list.length)return o;let sum=0;
  for(const {k,from,to} of list){const mid=(from+to)/2,half=(to-from)/2+.10,w=Math.max(0,1-Math.abs(u-mid)/(half*1.5));if(!w)continue;const s=S[k],g=w*w;sum+=g;o.jaw+=s[0]*g;o.round+=s[1]*g;o.wide+=s[2]*g;if(s[3])o.press=Math.max(o.press,s[3]*clamp(w*1.7-.45));}
  if(sum){o.jaw/=sum;o.round/=sum;o.wide/=sum;}o.jaw*=1-o.press;return o;
}
// How long each word takes beside the others, and the pause its punctuation asks for.
export const lengthOf=word=>.13+.045*word.length;
export const pauseAfter=word=>/[.!?]”?$/.test(word)?.55:/[,;:]$/.test(word)?.24:0;
// Where each word of a recording begins. The words are spread over the time the voice is really sounding, so a breath or
// a pause in the recording holds them up instead of letting the lips run on.
export function wordTimes(words,samples,rate,length){
  const hop=Math.round(rate*.02),n=Math.floor(Math.min(samples.length,length*rate)/hop);if(n<5||!words.length)return null;
  const loud=new Float32Array(n);let top=0;for(let i=0;i<n;i++){let s=0;for(let k=0;k<hop;k+=4)s+=samples[i*hop+k]**2;loud[i]=Math.sqrt(s*4/hop);top=Math.max(top,loud[i]);}if(top<1e-4)return null;
  const on=new Uint8Array(n);for(let i=0;i<n;i++)if(loud[i]>top*.055)for(let k=Math.max(0,i-3);k<Math.min(n,i+4);k++)on[k]=1; // gaps under a tenth of a second are part of a word
  let voiced=0;for(const v of on)voiced+=v;const total=words.reduce((t,w)=>t+lengthOf(w),0),times=[];let i=0,seen=0,want=0;
  for(const w of words){const target=want/total*voiced;while(i<n&&(seen<target||!on[i])){seen+=on[i];i++;}times.push(Math.min(i,n-1)*hop/rate);want+=lengthOf(w);}
  return times;
}
// Words that move the body: a no, a yes, oneself, the other person, everyone, or a word said hard.
const CUES=[['no',/^(no|never|nothing|nobody)$/],['yes',/^(yes|indeed|certainly|quite|agreed)$/],['me',/^(i|my|me|myself|mine)$/],['you',/^(you|your|yours|yourself)$/],['all',/^(all|every|everyone|everything|everybody|we|us|house|family)$/]];
export function cueOf(word){const w=word.toLowerCase().replace(/[^a-z’']/g,'').replace(/[’'].*$/,'');for(const [kind,r] of CUES)if(r.test(w))return kind;HARD.lastIndex=0;return w!=='not'&&HARD.test(w)||/!”?$/.test(word)?'hard':null;}
// The mood of a line, from its words and stops: a question lifts the brows, a hard word draws them down.
const HARD=/\b(never|not|no|nothing|lie|lies|lied|liar|liars|dead|death|die|died|murder|poison|stole|stolen|steal|thief|threat|threaten|afraid|fear|danger|dangerous|wrong|warn|warning|careful|ruin|ruined|hate|shame|betray|betrayed|guilty|trust|debt|debts|blame|refuse|leave|stop)\b/gi;
const WARM=/\b(welcome|glad|delighted|pleasure|thank|thanks|kind|dear|lovely|charming|laugh|happy|friend|friends|enjoy|beautiful|wonderful|please|darling|marvellous|splendid)\b/gi;
export function moodOf(text){
  const parts=text.split(/(?<=[.!?])\s+/),n=Math.max(4,text.split(/\s+/).length),count=r=>(text.match(r)??[]).length;
  return {ask:clamp(parts.filter(p=>/\?”?$/.test(p)).length/parts.length),hard:clamp(count(HARD)*7/n),warm:clamp(count(WARM)*8/n)};
}
