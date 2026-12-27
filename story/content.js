// Original authored narrative prototype. All transitions are declarative.
export const CONTENT_VERSION = '0.1.0';
export const LETTER_QUOTE = 'I cannot reconcile the figures in the relief account with the statement submitted in my name.';
export const PEOPLE = {
  arthur: {name:'Arthur Vale', role:'The invited guest'},
  lord: {name:'Lord Ashbourne', role:'The patriarch'},
  margaret: {name:'Lady Margaret', role:'The hostess'},
  james: {name:'Captain James Ashbourne', role:'The heir'},
  vivienne: {name:'Vivienne Lang', role:'The American heiress'},
  hale: {name:'Mrs Hale', role:'The housekeeper'},
  thomas: {name:'Thomas', role:'The footman'},
  narrator: {name:'Arthur’s thoughts', role:'Private reflection'}
};
export const FACTS = {
  E01_INVITE:{title:'The invitation', body:'Lord Ashbourne expressly requested Arthur’s presence this weekend.',kind:'Observation'},
  E02_LETTER:{title:'The contested letter',body:'Thomas’s father disputed the relief account. On its own, the letter is an allegation, not proof.',kind:'Allegation'},
  E03_LEDGER:{title:'The account ledger',body:'The account records a discrepancy in wartime relief funds, corroborating the letter.',kind:'Record'},
  E04_SIGNATURE:{title:'James’s signature',body:'James attested to receipt of the funds. The circumstances remain a matter of testimony.',kind:'Record / testimony'},
  E05_AMENDMENT:{title:'The proposed testament',body:'Lord Ashbourne intended to revise the disposition of his estate and nominate independent oversight.',kind:'Record'},
  E06_CUSTODY:{title:'The papers were moved',body:'The household inventory records that Lady Margaret relocated the papers.',kind:'Record'},
  E07_TERMS:{title:'The engagement',body:'The engagement is entangled with the estate’s financial future.',kind:'Confidence'},
  E08_REQUEST:{title:'Thomas’s wishes',body:'Thomas wants his father’s name cleared without sacrificing the livelihood of his family.',kind:'Confidence'}
};
export const PROMISES = {
  discretion:{title:'Thomas’s confidence',body:'Speak privately and respect Thomas’s wishes.'},
  vivienne:{title:'Vivienne’s bargain',body:'Keep Vivienne’s confidence in exchange for her support.'}
};
const c=(id,text,next,effects=[],requires=[],hint='')=>({id,text,next,effects,requires,hint});
const f=(id,source)=>({op:'fact',id,source});
const t=(npc,value)=>({op:'trust',npc,value});
const s=(npc,value)=>({op:'suspicion',npc,value});
const flag=id=>({op:'flag',id});
const promise=(id,status)=>({op:'promise',id,status});
const custody=(id,owner)=>({op:'custody',id,owner});
const has=id=>({op:'fact',id});
const hasFlag=id=>({op:'flag',id});
const trust=(npc,min)=>({op:'trustAtLeast',npc,min});
const promiseIs=(id,status)=>({op:'promiseIs',id,status});
const not=x=>({op:'not',condition:x});
const all=(...conditions)=>({op:'all',conditions});
const any=(...conditions)=>({op:'any',conditions});
const war=all(has('E02_LETTER'),has('E03_LEDGER'),has('E04_SIGNATURE'));
const testament=all(has('E05_AMENDMENT'),any(has('E06_CUSTODY'),hasFlag('lord_confirmation')));
const bargain=all(has('E07_TERMS'),trust('vivienne',1),promiseIs('vivienne','kept'));
export const ENDINGS={
  guest:{title:'A Proper Reckoning',subtitle:'The Guest',text:'By the time the motor arrives, the papers are in independent hands. The truth is not yet a judgment, but it can no longer be dismissed as gossip. You leave without a place at the family table. It appears that there are things even Ashbourne cannot afford.'},
  villain:{title:'A Seat at the Table',subtitle:'The Opportunist',text:'Vivienne has made a place for you in the arrangements to come. One confidence is preserved at the expense of another. You are invited to return. You find it difficult to remember whether that had been the object of your visit.'},
  hybrid:{title:'A Useful Truth',subtitle:'The Compromise',text:'Some truths are carried out of the house; others remain safely indoors. It is not the conclusion Thomas had wished for, nor the one Margaret feared. You take a little comfort in the distinction, and considerably more in the invitation to return.'},
  unresolved:{title:'The Unfinished Invitation',subtitle:'The Departure',text:'The matter is deferred to another Sunday. You leave with the impression that the house is better at postponing judgment than escaping it. Some doors will not open again, and some questions will remain with you.'}
};
export const CHAPTERS=[
  {id:1,title:'Arrival',time:'Friday evening'},
  {id:2,title:'The Letter',time:'Saturday morning'},
  {id:3,title:'The Will',time:'Saturday afternoon'},
  {id:4,title:'The Night',time:'Saturday evening'},
  {id:5,title:'Sunday',time:'Sunday morning'}
];
export const NODES={
  arrival:{chapter:1,room:'Great hall',speaker:'margaret',title:'An invitation',description:'The afternoon light falls over dark oak and portraits whose subjects appear rather more accustomed to being seen than to seeing.',line:'Mr Vale. How good of you to come. My husband has been quite insistent about your visit. I hope the journey was not too disagreeable.',choices:[
    c('ask_invite','How kind. Did Lord Ashbourne ask for me particularly?','dinner',[f('E01_INVITE','Lady Margaret'),t('margaret',1)]),
    c('polite','Not at all. It is a privilege to be here.','dinner',[f('E01_INVITE','Invitation'),flag('polite_arrival')])
  ]},
  dinner:{chapter:1,room:'Dining room',speaker:'james',title:'A place at dinner',description:'The china is impeccable; the conversation has been arranged with similar care.',line:'You must excuse the old man. It has been a rather trying summer. We try to keep him occupied with agreeable subjects.',choices:[
    c('james','Do tell me what constitutes an agreeable subject here.','after_dinner',[t('james',1)]),
    c('vivienne','Miss Lang, perhaps you will tell me what I have missed.','after_dinner',[t('vivienne',1)]),
    c('listen','I think I shall listen and learn.','after_dinner',[])
  ]},
  after_dinner:{chapter:1,room:'Great hall',speaker:'hale',title:'A quiet word',description:'Mrs Hale waits until the drawing-room door has closed.',line:'There is a young man in service who asked whether you might be in the library tomorrow. I took the liberty of telling him you might.',choices:[
    c('accept','I shall be there. Thank you, Mrs Hale.','letter_entry',[t('hale',1)]),
    c('neutral','Perhaps. I had intended to read after breakfast.','letter_entry',[])
  ]},
  letter_entry:{chapter:2,room:'Library',speaker:'thomas',title:'The letter at tea',description:'A half-finished cup of tea, a confidential envelope and a book left open on a polished writing table. Thomas lingers beside the tray.',line:'I was told that some matters were better left undisturbed. I have noticed that they are invariably someone else’s matters.',prop:'letter',choices:[
    c('inspect','Examine the envelope.','letter_read',[flag('letter_inspected'),custody('letter','arthur')]),
    c('ask_first','You seem troubled. What is it?','thomas_confides',[t('thomas',1)]),
    c('decline','You needn’t show me.','letter_refused',[flag('hale_copy_route')])
  ]},
  letter_read:{chapter:2,room:'Library',speaker:'narrator',title:'An uncomfortable correspondence',description:'You unfold the letter. A name and date have been underlined in a different hand.',line:`“${LETTER_QUOTE}” There is no signature visible on this copy. It is a question, not an answer.`,prop:'letter',choices:[
    c('read','Read the underlined sentence again, then look at Thomas.','thomas_confides',[f('E02_LETTER','Thomas’s letter')]),
    c('return_unread','Put the letter back without pursuing it.','letter_refused',[custody('letter','tray'),flag('hale_copy_route')])
  ]},
  thomas_confides:{chapter:2,room:'Library',speaker:'thomas',title:'What is owed',description:'Thomas straightens the tray although nothing on it is out of place.',line:'It was my father’s. They said the accounts were his responsibility. I only wanted someone to understand that he had objected. I cannot afford to have it discussed downstairs.',choices:[
    c('promise','I can look into it, if you wish. In confidence.','thomas_terms',[promise('discretion','kept'),t('thomas',1),f('E02_LETTER','Thomas’s letter'),f('E08_REQUEST','Thomas’s request')]),
    c('context','Whose signature do you believe is missing?','thomas_terms',[f('E02_LETTER','Thomas’s account'),f('E08_REQUEST','Thomas’s request'),s('thomas',1)]),
    c('probe','Who else has seen it?','thomas_terms',[f('E02_LETTER','Thomas’s account'),s('thomas',1)]),
    c('decline','I would rather not involve myself.','letter_refused',[flag('hale_copy_route'),t('thomas',-1)])
  ]},
  thomas_terms:{chapter:2,room:'Library',speaker:'thomas',title:'A matter of custody',description:'He looks towards the library door. The paper has ceased to be an innocent object.',line:'Mrs Hale knows there was a book of accounts. I should like you to see it, if she will permit it. The letter itself is all I have.',prop:'letter',choices:[
    c('return','I shall return your letter. It belongs with you.','hale_library',[custody('letter','thomas'),t('thomas',1)]),
    c('request_copy','May I make a note of it, with your permission?','hale_library',[custody('letter','thomas'),flag('letter_copy'),t('hale',1)]),
    c('keep','I will keep it safe until we have spoken again.','hale_library',[custody('letter','arthur'),s('thomas',1)])
  ]},
  letter_refused:{chapter:2,room:'Library',speaker:'narrator',title:'A closed envelope',description:'Thomas withdraws the tray. After a silence, the door opens again.',line:'It was extraordinary how often a man’s character improved once he had ceased to be useful.',choices:[
    c('hale','Speak to Mrs Hale about the young man.','hale_library',[custody('letter','thomas')])
  ]},
  hale_library:{chapter:2,room:'Library',speaker:'hale',title:'A book of accounts',description:'Mrs Hale places a modest volume beside the blotter. She makes no effort to conceal her opinion of this entire business.',line:'There are papers which are kept because they are useful, and papers which are kept because they ought to be. Mr Thomas has his reasons for this one.',prop:'ledger',choices:[
    c('read_copy','Ask for a copy of the disputed letter and inspect the ledger.','library_payoff',[f('E02_LETTER','Mrs Hale’s documented copy'),f('E03_LEDGER','Household ledger'),flag('letter_copy')],[hasFlag('hale_copy_route')]),
    c('ledger','Compare Thomas’s account with the ledger.','library_payoff',[f('E03_LEDGER','Household ledger')],[has('E02_LETTER')]),
    c('decline','Thank her, but leave the papers where they are.','library_payoff',[])
  ]},
  library_payoff:{chapter:2,room:'Library',speaker:'narrator',title:'The first fracture',description:'The library is quite still. You hear a clock in another room.',line:'A house such as this had the admirable habit of turning a question of money into a question of manners. I was beginning to see how convenient that was.',choices:[
    c('next','Leave the library and seek Lord Ashbourne.','will_entry')
  ]},
  will_entry:{chapter:3,room:'Study',speaker:'lord',title:'A revision',description:'Lord Ashbourne is sitting beside the window. An unopened packet lies on the desk.',line:'I made an arrangement many years ago. I should not like my family to mistake an arrangement for an inevitability.',choices:[
    c('ask_will','Would you care to tell me what you arranged?','will_records',[f('E05_AMENDMENT','Lord’s letter to solicitor'),flag('lord_confirmation'),t('lord',1)]),
    c('ask_james','Does James know what you intend to change?','will_records',[s('lord',1),flag('lord_permission')]),
    c('leave','I would not presume to advise you.','will_records',[])
  ]},
  will_records:{chapter:3,room:'Study threshold',speaker:'hale',title:'The inventory',description:'The housekeeper has an inventory of documents removed from the study.',line:'Everything in the house is accounted for, Mr Vale. Even those things which have been mislaid.',choices:[
    c('inventory','Read the inventory and the amended draft.','james_private',[f('E06_CUSTODY','Mrs Hale’s inventory'),f('E05_AMENDMENT','Testament draft')]),
    c('ask_ledger','Ask for the account book and the annex.','james_private',[f('E03_LEDGER','Ledger excerpt'),f('E04_SIGNATURE','Ledger annex')]),
    c('continue','You need not concern yourself.','james_private',[])
  ]},
  james_private:{chapter:3,room:'Drawing room',speaker:'james',title:'The signature',description:'James studies the garden without appearing to notice the window.',line:'It is a curious thing to be asked to remember what one was ordered to forget. I signed the statement. I was very young.',choices:[
    c('private','I am interested in the account, not in making a spectacle.','vivienne_terrace',[f('E04_SIGNATURE','James’s admission'),t('james',1)],[has('E03_LEDGER')]),
    c('accuse','You ought to have thought of that before you signed.','vivienne_terrace',[s('james',1),t('james',-1),flag('james_accused')]),
    c('silence','I shall not press you now.','vivienne_terrace',[])
  ]},
  vivienne_terrace:{chapter:3,room:'Terrace',speaker:'vivienne',title:'An understanding',description:'Outside, the garden is less interested in who stands to inherit it.',line:'I was asked to marry a man. It seems I am also being asked to marry a set of accounts. I do not object to a bargain, Arthur, provided it is an honest one.',choices:[
    c('listen','Then tell me what you were offered.','night_entry',[f('E07_TERMS','Vivienne’s confidence'),t('vivienne',1)]),
    c('ally','Perhaps we could make a better arrangement together.','night_entry',[f('E07_TERMS','Vivienne’s confidence'),t('vivienne',1),promise('vivienne','kept')]),
    c('no','That is a matter between you and James.','night_entry',[])
  ]},
  night_entry:{chapter:4,room:'Drawing room',speaker:'margaret',title:'The night',description:'The lamps have been turned down. Lady Margaret’s concern has somehow grown more distinct in the dark.',line:'We are very particular about our papers. It saves so much time when one knows which things have never happened.',choices:[
    c('independent','Then I hope you will welcome independent scrutiny.','night_private',[s('margaret',1),flag('seek_review')]),
    c('bargain','I imagine a discreet arrangement would suit us both.','night_private',[t('margaret',1),flag('private_bargain')]),
    c('abstain','What a remarkably well-organised household.','night_private',[])
  ]},
  night_private:{chapter:4,room:'Library',speaker:'thomas',title:'One more question',description:'He has come back for an answer rather than a letter.',line:'If my father’s name is mentioned, I should like to know beforehand. I am not asking you to do me a favour at any price.',choices:[
    c('protect','I will respect your wishes.','sunday',[f('E08_REQUEST','Thomas’s explicit request'),promise('discretion','kept'),t('thomas',1)]),
    c('refuse','I cannot promise what the family may say.','sunday',[f('E08_REQUEST','Thomas’s explicit request'),flag('no_consent')]),
    c('leave','I have no further questions.','sunday',[])
  ]},
  sunday:{chapter:5,room:'Drawing room',speaker:'lord',title:'Sunday',description:'The papers lie on the table. The motor is due. There is very little time for comfortable ambiguities, though no one is rushing you.',line:'You have seen a great deal of my house, Mr Vale. What, if anything, do you propose to do with it?',choices:[
    c('disclose','Preserve the evidence for independent review, in confidence.','end_guest',[flag('disclosed')],[all(war,testament)]),
    c('ally','Honour Vivienne’s bargain and accept her support.','end_villain',[flag('selective_disclosure')],[bargain]),
    c('mixed','Disclose the part I can corroborate, while limiting confidences.','end_hybrid',[flag('partial_disclosure')],[all(has('E02_LETTER'),has('E03_LEDGER'))]),
    c('leave','I have no judgment to offer. I shall take my leave.','end_unresolved',[])
  ]},
  end_guest:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'guest',title:ENDINGS.guest.title,description:'The departure',line:ENDINGS.guest.text,choices:[]},
  end_villain:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'villain',title:ENDINGS.villain.title,description:'The departure',line:ENDINGS.villain.text,choices:[]},
  end_hybrid:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'hybrid',title:ENDINGS.hybrid.title,description:'The departure',line:ENDINGS.hybrid.text,choices:[]},
  end_unresolved:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'unresolved',title:ENDINGS.unresolved.title,description:'The departure',line:ENDINGS.unresolved.text,choices:[]}
};
export const SLICE_STOP='library_payoff';
