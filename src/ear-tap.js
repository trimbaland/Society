// Hands the microphone's sound on in pieces of about a tenth of a second.
registerProcessor('ear-tap',class extends AudioWorkletProcessor{
  constructor(){super();this.size=Math.round(sampleRate/128/10)*128;this.part=new Float32Array(this.size);this.at=0;}
  process([[sound]]){
    if(sound){for(let i=0;i<sound.length;i++)this.part[this.at+i]=sound[i]*32768;this.at+=sound.length;if(this.at>=this.size){this.port.postMessage(this.part,[this.part.buffer]);this.part=new Float32Array(this.size);this.at=0;}}
    return true;
  }
});
