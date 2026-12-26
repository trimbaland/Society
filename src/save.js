import {createState,encodeSave,decodeSave} from './core.js';
const key=mode=>'society:save:'+mode;
export function loadState(mode,storage=null){
  try{
    storage??=globalThis.localStorage;
    const primary=storage.getItem(key(mode));
    if(primary)try{return {state:decodeSave(primary,mode),recovered:false};}catch{}
    const backup=storage.getItem(key(mode)+':backup');
    if(backup)try{return {state:decodeSave(backup,mode),recovered:true};}catch{}
    return {state:createState(mode),recovered:Boolean(primary||backup)};
  }catch{return {state:createState(mode),recovered:true};}
}
export function saveState(state,storage=null){
  try{
    storage??=globalThis.localStorage;
    const raw=encodeSave(state);decodeSave(raw,state.mode);
    const k=key(state.mode);const previous=storage.getItem(k);
    if(previous)try{decodeSave(previous,state.mode);storage.setItem(k+':backup',previous);}catch{}
    storage.setItem(k,raw);return true;
  }catch{return false;}
}
export function clearState(mode,storage=null){
  try{storage??=globalThis.localStorage;storage.removeItem(key(mode));storage.removeItem(key(mode)+':backup');return true;}catch{return false;}
}
