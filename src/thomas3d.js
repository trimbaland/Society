// Thomas in the VR library: the same man as in the story scenes (jointed hands, solved arms and feet, moving mouth),
// lit by this room's own lamps.
import {setLighter} from './lighter.js';
import {prepareCast,createActor} from './cast3d.js';
import {DATA} from '../assets/characters/thomas-head.js';
import {FABRICS} from '../assets/characters/fabrics.js';
export async function prepareThomas(){
  try{await prepareCast({people:{thomas:DATA},cloth:FABRICS});return true;}catch(e){console.warn('Society: Thomas fallback',e);return false;}
}
const around=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Replaces the plain figure the room is built with. Returns null, leaving that figure, if his data did not load.
export function attachThomas(room,ready,facing){
  if(!ready)return null;
  try{
    const T=globalThis.THREE,man=createActor('thomas',{lit:false}),plain=room.actor,at=plain.position;let triangles=0,meshes=0;setLighter(man.actor,true);
    man.lookAt=new T.Vector3();man.place(at.x,at.z,Math.atan2(facing.x-at.x,facing.z-at.z),'relaxed');
    man.actor.traverse(o=>{if(o.isMesh){meshes++;triangles+=o.geometry.index.count/3;}});
    plain.parent.add(man.actor);plain.parent.remove(plain);room.actor=man.actor;
    return {
      man,metrics:{source:'story cast',bones:man.bones.length,meshes,triangles},
      get mouth(){return man.mouth;},
      // How he takes the player's answer: a nod if it pleased him, eyes turned away if it did not.
      answer(change){if(change>0){man.nod=1;man.smileTo=1;}else{man.smileTo=0;if(change<0)man.away=1;else man.nod=.45;}},
      // viewer: the player's head. level: how loud his recorded line is now.
      update({viewer,t,level,speaking,pose,lowered,reducedMotion}){
        const p=man.actor.position,dx=viewer.x-p.x,dz=viewer.z-p.z,far=Math.hypot(dx,dz);
        // His eyes and head follow the player; past a comfortable angle he turns on his feet.
        const bearing=Math.atan2(dx,dz);
        if(!man.path&&far>.35&&Math.abs(around(bearing-man.actor.rotation.y))>.34){if(reducedMotion)man.actor.rotation.y=bearing;else man.walkTo(p.x,p.z,bearing);}
        man.pose=pose;man.lookAt.copy(viewer);if(lowered)man.lookAt.y=Math.min(viewer.y,1.62-.17*far);
        man.speaking=speaking;man.update(t,speaking?level:0);
      }
    };
  }catch(e){console.warn('Society: Thomas rig fallback',e);return null;}
}
