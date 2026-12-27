// Who stands where, and from where Arthur sees it, for every story node. Metres; yaw 0 faces +z.
const P=Math.PI,shot=(set,eye,look,cast,o={})=>({set,eye,look,cast,...o});
const a=(id,x,z,face,o={})=>({id,x,z,face,...o});
const farewell=(cast)=>shot('hall_day',[0,1.62,4.25],[-.05,1.45,.6],cast,{push:[0,1.62,4.6]});
export const TITLE=shot('hall_day',[1.2,1.75,4.4],[-1.4,1.75,-2.5],[],{drift:true});
export const SHOTS={
  arrival:shot('hall_day',[.05,1.62,4.05],[.02,1.50,1.3],[a('margaret',.02,1.95,0,{from:[-1.5,-2.0]}),a('hale',-2.3,-.6,.5),a('thomas',2.35,1.2,-.5)],{place:'The great hall'}),
  dinner:shot('dining_night',[1.10,1.30,.60],[-1.0,1.00,.12],[a('james',-.99,.52,P/2,{pose:'sit'}),a('vivienne',-.99,-.52,P/2-.1,{pose:'sit'}),a('lord',0,-2.86,0,{pose:'sit'}),a('margaret',0,2.86,P,{pose:'sit'}),a('thomas',-2.75,-1.9,P/2)],{place:'The dining room'}),
  after_dinner:shot('hall_night',[.4,1.62,2.6],[-1.0,1.42,.2],[a('hale',-.75,.75,.62,{from:[-3.0,-3.6]})],{place:'The great hall, after dinner'}),
  letter_entry:shot('library_day',[-.22,1.56,1.42],[.36,1.18,-.62],[a('thomas',.98,-.77,-.35,{pose:'relaxed'})],{place:'The library',envelope:true}),
  letter_read:shot('library_day',[-.32,1.46,.72],[-.28,.98,-.35],[a('thomas',.98,-.77,-.5)],{letter:true}),
  thomas_confides:shot('library_day',[.28,1.58,.95],[.92,1.44,-.72],[a('thomas',.98,-.77,-.35)]),
  thomas_terms:shot('library_day',[-.05,1.57,1.10],[.80,1.38,-.70],[a('thomas',.98,-.77,-.42)],{envelope:true}),
  letter_refused:shot('library_day',[-.10,1.58,1.75],[1.1,1.35,-.3],[a('thomas',2.35,-1.15,2.4,{from:[.98,-.77]})]),
  hale_library:shot('library_day',[-.05,1.57,1.20],[.72,1.33,-.72],[a('hale',.86,-.72,-.40,{from:[2.2,-1.35]})]),
  library_payoff:shot('library_day',[-.55,1.60,1.55],[2.9,1.55,-1.35],[],{drift:true}),
  will_entry:shot('study_day',[.10,1.36,1.10],[.52,1.12,-1.7],[a('lord',.55,-1.82,-.10,{pose:'sit'})],{place:'The study'}),
  will_records:shot('study_day',[.35,1.60,-.05],[-1.05,1.38,2.0],[a('hale',-1.0,1.70,2.55,{from:[-1.5,2.75]})]),
  james_private:shot('drawing_day',[1.15,1.62,2.35],[2.9,1.55,.35],[a('james',2.85,.55,-.85,{turn:1.75})],{place:'The drawing room'}),
  vivienne_terrace:shot('terrace_day',[.75,1.60,-.35],[-.62,1.40,-3.0],[a('vivienne',-.52,-2.05,.65,{turn:2.7})],{place:'The terrace'}),
  night_entry:shot('drawing_night',[.45,1.60,-.55],[-.02,1.42,-2.9],[a('margaret',-.05,-2.55,.18),a('james',-3.1,1.9,1.4)],{place:'The drawing room, at night'}),
  night_private:shot('library_night',[.15,1.57,1.05],[.92,1.40,-.70],[a('thomas',.98,-.77,-.40)],{place:'The library, at night'}),
  sunday:shot('drawing_day',[.75,1.46,.55],[-2.0,1.16,-.05],[a('lord',-2.02,.15,P/2,{pose:'sit'}),a('margaret',-1.75,-1.75,.75),a('james',-3.0,1.75,1.7),a('vivienne',-1.35,2.35,2.2)],{place:'The drawing room, Sunday'}),
  end_guest:farewell([a('thomas',.55,1.55,.0,{from:[1.8,-.8]}),a('hale',-.75,1.15,.25)]),
  end_villain:farewell([a('vivienne',.15,1.85,0,{from:[-1.2,-1.6]}),a('james',-2.0,-.4,.5)]),
  end_hybrid:farewell([a('margaret',.05,1.85,0,{from:[-1.4,-1.8]}),a('vivienne',1.7,.1,-.5)]),
  end_unresolved:farewell([a('lord',-.35,-.9,.1),a('hale',-2.4,.2,.8)])
};
export const chapterCards={1:['Friday evening','Arrival'],2:['Saturday morning','The Letter'],3:['Saturday afternoon','The Will'],4:['Saturday evening','The Night'],5:['Sunday morning','Sunday']};
