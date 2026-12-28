// Where the hands go. Each arm is solved from the shoulder to a wrist position, then the hand is turned to face
// the right way. Positions are metres on the 1.77 m figure at rest; x is given for the figure's +x side.
const T=globalThis.THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
const frame=(a,b)=>{const x=a.clone().normalize(),z=x.clone().cross(b).normalize(),y=z.clone().cross(x);return new T.Matrix4().makeBasis(x,y,z);};
const turn=(a0,b0,a1,b1)=>new T.Quaternion().setFromRotationMatrix(frame(a1,b1).multiply(frame(a0,b0).transpose()));
// at: [wrist], pole: which way the elbow points, dir: fingers, palm: the way the palm faces.
const POSES={
  clasp:{1:{at:[.070,1.005,.208],pole:[.16,-.35,-1],dir:[-.93,-.34,.10],palm:[-.06,.02,-1]},[-1]:{at:[.082,.990,.172],pole:[.16,-.35,-1],dir:[-.95,-.28,.06],palm:[-.05,.05,-1]}},
  behind:{1:{at:[.050,1.00,-.205],pole:[.75,-.2,-.1],dir:[-.80,-.58,-.02],palm:[.0,.05,-1]},[-1]:{at:[.060,.985,-.178],pole:[.75,-.2,-.1],dir:[-.80,-.58,-.02],palm:[.0,.05,-1]}},
  lap:{1:{at:[.125,1.075,.235],pole:[.45,-.35,-.9],dir:[-.30,-.10,.95],palm:[-.10,-1,-.10]},[-1]:{at:[.125,1.075,.235],pole:[.45,-.35,-.9],dir:[-.30,-.10,.95],palm:[-.10,-1,-.10]}},
  easy:{1:{at:[.262,.935,.050],pole:[.5,.1,-1],dir:[.02,-.98,.20],palm:[-.96,0,-.18]},[-1]:{at:[.262,.935,.050],pole:[.5,.1,-1],dir:[.02,-.98,.20],palm:[-.96,0,-.18]}},
  tell:{1:{at:[.150,1.120,.275],pole:[.30,-.9,-.6],dir:[-.12,.22,.96],palm:[-.62,.78,-.10]},[-1]:{at:[.150,1.120,.275],pole:[.30,-.9,-.6],dir:[-.12,.22,.96],palm:[-.62,.78,-.10]}},
  hold:{1:{at:[.105,1.165,.270],pole:[.30,-.9,-.6],dir:[-.50,.42,.75],palm:[-.55,.80,-.20]},[-1]:{at:[.115,1.090,.225],pole:[.30,-.9,-.6],dir:[-.80,.05,.60],palm:[-.20,.95,-.25]}}
};
const STANCE={margaret:'clasp',hale:'clasp',vivienne:'clasp',thomas:'behind',lord:'clasp',james:'easy'};
export const stanceOf=(id,pose)=>pose==='sit'?'lap':pose==='hold'?'hold':pose==='relaxed'&&id==='thomas'?'easy':STANCE[id];
// at: bone rest positions. Returns, for each pose, local turns for [upper, lower, hand] on each side.
export function armPoses(at,girth=0){
  const out={};
  for(const [name,sides] of Object.entries(POSES)){out[name]={};for(const s of [1,-1]){
    const [u,l,h]=(s<0?[3,4,5]:[6,7,8]).map(i=>V(...at[i])),q=sides[s],m=([x,y,z])=>V(x*s,y,z),W=m(q.at);if(name==='clasp'||name==='hold')W.z+=girth;
    const a=l.distanceTo(u),b=h.distanceTo(l),d=W.clone().sub(u),D=Math.min(d.length(),(a+b)*.995);d.normalize();const c=(a*a+D*D-b*b)/(2*a*D),pole=m(q.pole);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const E=u.clone().addScaledVector(d,a*c).addScaledVector(pole,a*Math.sqrt(Math.max(0,1-c*c))),hand=u.clone().addScaledVector(d,D);
    const u0=l.clone().sub(u),l0=h.clone().sub(l),fwd=V(0,0,1),U1=E.clone().sub(u),L1=hand.clone().sub(E);
    // The elbow folds the way it does at rest: its hinge follows the pole.
    const hinge0=V(-s*.25,0,-1),hinge1=pole.clone(),QU=new T.Quaternion().setFromUnitVectors(u0.clone().normalize(),U1.clone().normalize()).slerp(turn(u0,hinge0,U1,hinge1),.12); // hardly any twist, so the shoulder keeps its shape
    const h0=V(s*.05,-.15,.045),p0=V(-s,0,-.12),QH=turn(h0,p0,m(q.dir),m(q.palm));
    let QL=turn(l0,hinge0,L1,hinge1);{ // let the forearm take most of the wrist's twist
      const ax=L1.clone().normalize(),r=QH.clone().multiply(QL.clone().invert()),k=2*Math.atan2(r.x*ax.x+r.y*ax.y+r.z*ax.z,r.w),w=Math.atan2(Math.sin(k),Math.cos(k));QL=new T.Quaternion().setFromAxisAngle(ax,w*.62).multiply(QL);}
    out[name][s]=[QU,QU.clone().invert().multiply(QL),QL.clone().invert().multiply(QH)];}}
  return out;
}
