// The player's own hands, drawn as pale gloves from the headset's tracked joints. Presentation only.
const finger=n=>['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(j=>n+'-finger-'+j);
export const FINGERS=[['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],finger('index'),finger('middle'),finger('ring'),finger('pinky')];
export const JOINTS=Object.freeze(['wrist',...FINGERS.flat()]);
// Least thickness in metres, so that the palm closes into one shape whatever the headset reports.
const FLOOR=JOINTS.map(j=>j==='wrist'?.021:/finger-metacarpal/.test(j)?.0135:/thumb-metacarpal/.test(j)?.014:/proximal/.test(j)?.0105:.0078);
const across=j=>['index','middle','ring'].map((f,i)=>[f+'-finger-'+j,['middle','ring','pinky'][i]+'-finger-'+j]);
// Along every finger, then across the palm so that it reads as one solid shape.
export const LINKS=Object.freeze([...FINGERS.flatMap(f=>f.map((j,i)=>[i?f[i-1]:'wrist',j])),...across('metacarpal'),...across('phalanx-proximal'),['thumb-metacarpal','index-finger-metacarpal'],['thumb-phalanx-proximal','index-finger-metacarpal']].map(l=>l.map(j=>JOINTS.indexOf(j))));
export function createGloves(parent){
  const T=globalThis.THREE,material=new T.MeshStandardMaterial({color:'#a39884',roughness:.88,metalness:0,envMapIntensity:.45});
  const ball=new T.SphereGeometry(1,12,8),rod=new T.CylinderGeometry(1,1,1,10,1,true),up=new T.Vector3(0,1,0);
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),mid=new T.Vector3(),d=new T.Vector3(),still=new T.Quaternion();
  const make=()=>{
    const group=new T.Group(),balls=new T.InstancedMesh(ball,material,JOINTS.length),rods=new T.InstancedMesh(rod,material,LINKS.length);
    for(const o of [balls,rods]){o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(o);}
    group.name='Player glove';group.visible=false;parent.add(group);
    return {group,balls,rods,at:JOINTS.map(()=>new T.Vector3()),r:new Float32Array(JOINTS.length)};
  };
  const gloves={left:make(),right:make()};
  return {
    gloves,
    hide(side){gloves[side].group.visible=false;},
    // Joints are in the headset's own space; the parent carries the travel offset.
    update(side,hand,frame,ref){
      const g=gloves[side];
      for(let i=0;i<JOINTS.length;i++){
        const space=hand.get(JOINTS[i]),pose=space&&frame.getJointPose(space,ref);if(!pose){g.group.visible=false;return false;}
        const p=pose.transform.position;g.at[i].set(p.x,p.y,p.z);g.r[i]=Math.min(.03,Math.max(FLOOR[i],pose.radius||0));
        g.balls.setMatrixAt(i,m.compose(g.at[i],still,s.setScalar(g.r[i])));
      }
      LINKS.forEach(([a,b],i)=>{
        d.subVectors(g.at[b],g.at[a]);const length=Math.max(.0001,d.length()),r=Math.min(g.r[a],g.r[b]);
        g.rods.setMatrixAt(i,m.compose(mid.addVectors(g.at[a],g.at[b]).multiplyScalar(.5),q.setFromUnitVectors(up,d.divideScalar(length)),s.set(r,length,r)));
      });
      g.balls.instanceMatrix.needsUpdate=g.rods.instanceMatrix.needsUpdate=true;g.group.visible=true;return true;
    }
  };
}
