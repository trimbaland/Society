// A physical gesture never mutates story state; it produces at most one semantic target.
export class PinchGate {
  constructor({close=0.024,open=0.038,stableMs=160}={}){
    this.close=close;this.open=open;this.stableMs=stableMs;this.reset();
  }
  reset(){this.ready=false;this.pressed=false;this.target=null;this.since=0;this.hover=null;this.hoverSince=0;}
  update({valid,distance=Infinity,target=null,now=0}){
    if(!valid){this.reset();return null;}
    if(!this.ready){if(distance>=this.open)this.ready=true;return null;}
    if(!this.pressed){
      if(target!==this.hover){this.hover=target;this.hoverSince=now;}
      if(distance<=this.close){
        this.pressed=true;this.target=target&&now-this.hoverSince>=this.stableMs?target:null;this.since=now;
      }
    }else{
      // Moving off the armed target cancels instead of silently switching it.
      if(target!==this.target)this.target=null;
      if(distance>=this.open){
        const result=this.target;this.pressed=false;this.target=null;this.hover=target;this.hoverSince=now;return result;
      }
    }
    return null;
  }
}
export function spotOffset(viewer,spot){return {x:spot.x-viewer.x,z:spot.z-viewer.z};}
