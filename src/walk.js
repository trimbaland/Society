// Looking round Ashbourne between stories: where each place is, where you can stand in it, and where its doors lead.
// Metres, as in staging3d.js. A place has a daylight set, an evening one, or both.
const spot=(name,eye,look)=>({name,eye,look});
export const PLACES={
  hall:{name:'The great hall',go:'The great hall',about:'Everything at Ashbourne begins and ends under these arches.',day:'hall_day',night:'hall_night',to:['library','study','drawing','dining','bedroom','kitchen','terrace'],
    spots:[spot('Stand by the front door',[.62,1.62,4.6],[-.6,2.0,-1.5]),spot('Stand by the great fire',[-2.6,1.62,-2.2],[2.6,1.9,2.6])]},
  library:{name:'The library',go:'The library',about:'Two rooms thrown into one, and a writing table that has seen a good many letters.',day:'library_day',night:'library_night',to:['hall','billiard'],
    spots:[spot('Stand by the window',[3.7,1.62,1.3],[-2.2,1.5,-1.0]),spot('Stand behind the columns',[-6.6,1.62,2.6],[1.0,1.4,-1.0])]},
  study:{name:'The study',go:'The study',about:'Lord Ashbourne’s own room. One knocks.',day:'study_day',to:['hall'],
    spots:[spot('Stand by the door',[2.2,1.62,2.8],[-1.0,1.3,-1.6]),spot('Stand by the bookcases',[-2.2,1.62,-2.4],[1.6,1.2,1.8])]},
  drawing:{name:'The drawing room',go:'The drawing room',about:'White, gold and green, and a piano that is opened when conversation fails.',day:'drawing_day',night:'drawing_night',to:['hall','conservatory'],
    spots:[spot('Stand by the door',[-1.4,1.62,3.6],[.9,1.6,-2.6]),spot('Stand by the piano',[3.6,1.62,-.9],[-3.0,1.4,.6])]},
  dining:{name:'The dining room',go:'The dining room',about:'Laid for ten, by candlelight.',night:'dining_night',to:['hall','billiard'],
    spots:[spot('Stand by the door',[-1.9,1.62,4.6],[.4,1.2,-2.4]),spot('Stand by the sideboard',[2.3,1.62,-3.9],[-1.2,1.2,2.0])]},
  billiard:{name:'The billiard room',go:'The billiard room',about:'The gentlemen come here after dinner to say what they could not say at it.',night:'billiard_night',to:['library','dining'],
    spots:[spot('Stand by the door',[3.4,1.65,2.9],[-1.6,1.1,-1.4]),spot('Stand by the bench',[-2.75,1.65,-2.0],[2.2,1.1,1.6])]},
  kitchen:{name:'The kitchen',go:'Down to the kitchen',about:'Below stairs. The range is never let out, and every bell on the wall means somebody’s legs.',day:'kitchen_day',to:['hall','walled'],
    spots:[spot('Stand by the door',[3.3,1.62,3.1],[-2.5,1.2,-1.6]),spot('Stand by the dresser',[-2.6,1.62,-2.4],[2.4,1.3,2.8])]},
  bedroom:{name:'The Blue Room',go:'Up to the Blue Room',about:'Kept for guests. The bags are down, and somebody has already lit the fire.',day:'bedroom_day',night:'bedroom_night',to:['hall'],
    spots:[spot('Stand by the window',[2.75,1.62,1.75],[-2.2,1.3,-.5]),spot('Stand by the bed',[-.95,1.62,1.9],[2.2,1.3,-1.8])]},
  conservatory:{name:'The conservatory',go:'The conservatory',about:'Warm glass, lemon trees and wicker chairs, a very good place to be overheard.',day:'conservatory_day',to:['drawing','terrace'],
    spots:[spot('Stand by the house',[.0,1.62,-2.6],[.25,1.4,3.0]),spot('Stand by the garden door',[3.5,1.62,2.55],[-2.6,1.5,-2.2])]},
  terrace:{name:'The terrace',go:'Out to the terrace',about:'The garden front, with the park running down to the lake.',day:'terrace_day',to:['hall','conservatory','walled','lake'],
    spots:[spot('Stand by the balustrade',[1.0,1.62,-1.5],[-2.0,1.0,-14]),spot('Stand on the lawn',[-8.5,1.6,-31],[.5,6.0,3.4])]},
  walled:{name:'The walled garden',go:'The walled garden',about:'An acre of work so that there may be peaches in the dining room.',day:'walled_day',to:['kitchen','terrace','lake'],
    spots:[spot('Stand by the gate',[0,1.62,9.0],[0,1.35,-6]),spot('Stand by the vinery',[-7.9,1.62,.3],[4,1.1,-5])]},
  lake:{name:'The lake',go:'Down to the lake',about:'The temple was built for a view, and has mostly been used for secrets.',day:'lake_day',to:['terrace','walled'],
    spots:[spot('Stand on the path',[2.6,1.62,4.6],[-3.6,1.7,-5]),spot('Stand on the landing stage',[3.4,1.65,-6.5],[-5.5,1.9,-3]),spot('Stand in the temple',[-6.4,2.15,-.9],[2,1.0,-9])]}
};
export const HOURS={day:'by daylight',night:'after dark'};
export const open=(id,hour)=>Boolean(PLACES[id]?.[hour]);
// What can be done from here: somewhere else in this place, through its doors, or wait for the other half of the day.
export function waysFrom({place,hour,spot}){
  const p=PLACES[place],other=hour==='day'?'night':'day';
  return [...p.spots.map((s,i)=>({id:'spot:'+i,text:s.name,at:{place,hour,spot:i}})).filter((_,i)=>i!==spot),
    ...p.to.filter(id=>open(id,hour)).map(id=>({id:'go:'+id,text:PLACES[id].go,at:{place:id,hour,spot:0}})),
    ...(p[other]?[{id:'wait',text:other==='night'?'Wait until evening':'Wait until morning',at:{place,hour:other,spot}}]:[])];
}
export function shotAt({place,hour,spot}){const p=PLACES[place],s=p.spots[spot];return {set:p[hour],eye:s.eye,look:s.look,cast:[]};}
