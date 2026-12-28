// Who stands where, and from where Arthur sees it, for every story node. Metres; yaw 0 faces +z.
const P=Math.PI,shot=(set,eye,look,cast,o={})=>({set,eye,look,cast,...o});
const a=(id,x,z,face,o={})=>({id,x,z,face,...o});
const farewell=(cast)=>shot('hall_day',[0,1.62,4.25],[-.05,1.45,.6],cast,{push:[0,1.62,4.6]});
export const TITLE=shot('terrace_day',[-8.5,1.6,-33],[.5,7.6,3.4],[],{drift:true});
export const SHOTS={
  arrival:shot('hall_day',[.62,1.62,4.0],[.02,1.50,1.3],[a('margaret',.02,1.95,0,{from:[-1.5,-2.0]}),a('hale',-2.3,-.6,.5),a('thomas',2.35,1.2,-.5)],{place:'The great hall'}),
  dinner:shot('dining_night',[1.10,1.30,.60],[-1.0,1.00,.12],[a('james',-.99,.52,P/2,{pose:'sit'}),a('vivienne',-.99,-.52,P/2-.1,{pose:'sit'}),a('lord',0,-2.86,0,{pose:'sit'}),a('margaret',0,2.86,P,{pose:'sit'}),a('thomas',-2.75,-1.9,P/2)],{place:'The dining room'}),
  margaret_terms:shot('hall_day',[.75,1.60,2.75],[-.75,1.44,.2],[a('margaret',-.62,.55,.55),a('hale',-2.1,-.5,.8),a('thomas',2.35,1.2,-.5)]),
  dinner_lord:shot('dining_night',[1.02,1.36,-.72],[.02,1.06,-2.86],[a('james',-.99,.52,P/2,{pose:'sit'}),a('vivienne',-.99,-.52,P/2-.1,{pose:'sit'}),a('lord',0,-2.86,0,{pose:'sit'}),a('margaret',0,2.86,P,{pose:'sit'}),a('thomas',-2.75,-1.9,P/2)]),
  dinner_table:shot('dining_night',[1.12,1.29,.30],[-.99,1.03,-.50],[a('james',-.99,.52,P/2,{pose:'sit'}),a('vivienne',-.99,-.52,P/2-.1,{pose:'sit'}),a('lord',0,-2.86,0,{pose:'sit'}),a('margaret',0,2.86,P,{pose:'sit'}),a('thomas',-2.35,-1.15,P/2)]),
  james_morning:shot('hall_day',[-.75,1.62,2.9],[.85,1.46,.55],[a('james',.75,.95,-.55,{from:[2.6,-1.9],pose:'relaxed'})],{place:'The great hall, before breakfast'}),
  hale_memory:shot('hall_day',[.55,1.62,2.5],[-.85,1.42,.3],[a('hale',-.70,.70,.60,{from:[-2.6,-2.6]})],{place:'The great hall'}),
  lord_confession:shot('study_day',[-.12,1.38,-.12],[.55,1.06,-1.8],[a('lord',.55,-1.82,.35,{pose:'sit'})]),
  james_war:shot('drawing_day',[.95,1.60,1.95],[2.75,1.50,.50],[a('james',2.55,.70,-.95)]),
  vivienne_offer:shot('terrace_day',[-.35,1.60,-.55],[.40,1.42,-2.6],[a('vivienne',.28,-2.05,-.35)]),
  margaret_price:shot('drawing_night',[-.70,1.58,-.75],[-.02,1.44,-2.5],[a('margaret',-.10,-2.35,-.35),a('james',-3.1,1.9,1.4)]),
  james_night:shot('hall_night',[.2,1.62,2.3],[1.1,1.44,.2],[a('james',.95,.45,-.45,{turn:2.6,pose:'relaxed'})],{place:'The great hall, past midnight'}),
  closed_account:shot('terrace_day',[-.62,1.60,-.70],[.40,1.40,-2.7],[a('vivienne',.28,-2.05,-.42,{pose:'hold',holds:'paper'})]),
  night_fire:shot('drawing_night',[-.80,1.56,-.10],[.16,1.18,-2.6],[a('margaret',.02,-2.30,-.40,{turn:2.9,pose:'hold',holds:'paper'})],{place:'The drawing room, ten past two',props:['hatbox']}),
  night_ashes:shot('hall_night',[.45,1.60,2.5],[-.95,1.42,.2],[a('hale',-.75,.65,.62)],{place:'The great hall'}),
  hale_design:shot('hall_night',[-.05,1.60,2.15],[-.95,1.46,.3],[a('hale',-.75,.65,.42)]),
  dawn:shot('terrace_day',[-1.35,1.60,-.55],[-.10,1.32,-2.7],[a('vivienne',-.15,-2.15,-.62)],{place:'The terrace, before seven',props:['suitcases']}),
  thomas_father:shot('library_night',[.38,1.57,.62],[.95,1.43,-.72],[a('thomas',.98,-.77,-.35)]),
  sunday_gather:shot('drawing_day',[.75,1.60,.75],[-1.65,1.40,-1.65],[a('margaret',-1.75,-1.75,.80),a('lord',-2.02,.15,P/2,{pose:'sit'}),a('james',-3.0,1.75,1.7),a('vivienne',-1.35,2.35,2.2),a('thomas',2.6,3.0,-2.5)],{place:'The drawing room, Sunday'}),
  after_dinner:shot('hall_night',[.4,1.62,2.6],[-1.0,1.42,.2],[a('hale',-.75,.75,.62,{from:[-3.0,-3.6]})],{place:'The great hall, after dinner'}),
  letter_entry:shot('library_day',[-.22,1.56,1.42],[.36,1.18,-.62],[a('thomas',.98,-.77,-.35,{pose:'relaxed'})],{place:'The library',envelope:true}),
  letter_read:shot('library_day',[-.32,1.46,.72],[-.28,.98,-.35],[a('thomas',.98,-.77,-.5)],{letter:true}),
  thomas_confides:shot('library_day',[.28,1.58,.95],[.92,1.44,-.72],[a('thomas',.98,-.77,-.35)]),
  thomas_terms:shot('library_day',[-.05,1.57,1.10],[.80,1.38,-.70],[a('thomas',.98,-.77,-.42)],{envelope:true}),
  letter_refused:shot('library_day',[-.10,1.58,1.75],[1.1,1.35,-.3],[a('thomas',2.35,-1.15,2.4,{from:[.98,-.77]})],{arrive:a('hale',1.35,-.95,-.45,{from:[2.6,-1.4]})}),
  hale_library:shot('library_day',[-.05,1.57,1.20],[.72,1.33,-.72],[a('hale',.86,-.72,-.40,{from:[2.2,-1.35]})]),
  library_payoff:shot('library_day',[-.55,1.60,1.55],[2.9,1.55,-1.35],[],{drift:true}),
  will_entry:shot('study_day',[.15,1.40,.42],[.50,1.02,-1.7],[a('lord',.55,-1.82,-.10,{pose:'sit'})],{place:'The study'}),
  will_records:shot('study_day',[.35,1.60,-.05],[-1.05,1.38,2.0],[a('hale',-1.0,1.70,2.55,{from:[-1.5,2.75]})]),
  james_private:shot('drawing_day',[1.15,1.62,2.35],[2.9,1.55,.35],[a('james',2.85,.55,-.85,{turn:1.75})],{place:'The drawing room'}),
  vivienne_terrace:shot('terrace_day',[.75,1.60,-.35],[-.62,1.40,-3.0],[a('vivienne',-.52,-2.05,.65,{turn:2.7})],{place:'The terrace'}),
  night_entry:shot('drawing_night',[.45,1.60,-.55],[-.02,1.42,-2.9],[a('margaret',-.05,-2.55,.18),a('james',-3.1,1.9,1.4)],{place:'The drawing room, at night'}),
  night_private:shot('library_night',[.15,1.57,1.05],[.92,1.40,-.70],[a('thomas',.98,-.77,-.40)],{place:'The library, at night'}),
  sunday:shot('drawing_day',[.75,1.46,.55],[-2.0,1.16,-.05],[a('lord',-2.02,.15,P/2,{pose:'sit'}),a('margaret',-1.75,-1.75,.75),a('james',-3.0,1.75,1.7),a('vivienne',-1.35,2.35,2.2),a('thomas',2.6,3.0,-2.5)]),
  end_guest:farewell([a('thomas',.55,1.55,.0,{from:[1.8,-.8]}),a('hale',-.75,1.15,.25)]),
  end_villain:farewell([a('vivienne',.15,1.85,0,{from:[-1.2,-1.6]}),a('james',-2.0,-.4,.5)]),
  end_hybrid:farewell([a('margaret',.05,1.85,0,{from:[-1.4,-1.8]}),a('vivienne',1.7,.1,-.5)]),
  end_unresolved:farewell([a('lord',-.35,-.9,.1),a('hale',-2.4,.2,.8)])
};
export const chapterCards={1:['Friday evening','Arrival'],2:['Saturday morning','The Letter'],3:['Saturday afternoon','The Will'],4:['Saturday evening','The Night'],5:['Sunday morning','Sunday']};
