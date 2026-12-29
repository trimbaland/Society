// Sums behind the headset view, kept apart from the drawing so they can be tested on their own.
// Where to put the play space so that a head at `p`, facing `baseYaw`, sees the scene as it was composed.
// Someone seated is raised to a standing scene and the reverse; small differences in height are left alone.
export function eyePlace(shot,p,baseYaw=0){
  const [ex,ey,ez]=shot.eye,[lx,,lz]=shot.look,yaw=Math.atan2(ex-lx,ez-lz)-baseYaw,c=Math.cos(yaw),s=Math.sin(yaw),dy=ey-p.y;
  return {yaw,x:ex-(c*p.x+s*p.z),y:Math.abs(dy)<.12?0:dy,z:ez-(-s*p.x+c*p.z)};
}
// Which way to turn for someone who speaks from outside the middle of the view.
export function bearing(shot,at,ahead=.61){
  const a=Math.atan2(shot.look[0]-shot.eye[0],shot.look[2]-shot.eye[2]),b=Math.atan2(at.x-shot.eye[0],at.z-shot.eye[2]),d=Math.atan2(Math.sin(b-a),Math.cos(b-a));
  return Math.abs(d)<ahead?'':d>0?'left':'right';
}
// How far below eye level the card's top edge hangs: under the chin of anyone standing or sitting behind it.
export function cardDrop(shot,away,least=.125,most=.36){
  let drop=least;for(const c of [...(shot.cast??[]),...(shot.arrive?[shot.arrive]:[])]){if(bearing(shot,c,.46))continue;const d=Math.hypot(c.x-shot.eye[0],c.z-shot.eye[2]);drop=Math.max(drop,(shot.eye[1]-(c.pose==='sit'?.97:1.39))/d*away);}
  return Math.min(most,drop);
}
export function flow(text,width,measure){
  const rows=[];let row='';for(const w of String(text).split(/\s+/).filter(Boolean)){const next=row?row+' '+w:w;if(row&&measure(next)>width){rows.push(row);row=w;}else row=next;}
  if(row)rows.push(row);return rows;
}
// When stronger edge softening has not been enough, draw fewer pixels; give them back once there is room to spare.
export class ViewportEase{
  constructor(least=.65){this.least=least;this.reset();}
  reset(){this.scale=1;this.bad=this.good=0;}
  window(q){
    const t=q?.timing;if(!t)return;const spent=q.foveationStatus!=='reported'||q.requestedFoveation>=.5-1e-6;
    const bad=t.lateFraction>.08,good=!t.disruption&&t.lateFraction<.015;this.bad=bad?this.bad+1:0;this.good=good?this.good+1:0;
    if(this.bad>=2&&spent){this.scale=Math.max(this.least,Math.round((this.scale-.1)*100)/100);this.bad=0;}
    else if(this.good>=10&&this.scale<1){this.scale=Math.min(1,Math.round((this.scale+.05)*100)/100);this.good=0;}
  }
}
