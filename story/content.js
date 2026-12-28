// Original authored narrative prototype. All transitions are declarative.
export const CONTENT_VERSION = '0.3.0';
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
  E08_REQUEST:{title:'Thomas’s wishes',body:'Thomas wants his father’s name cleared without sacrificing the livelihood of his family.',kind:'Confidence'},
  E09_CLAUSE:{title:'Clause nine',body:'The marriage settlement pays three thousand pounds into the account of Samuel Marsh, who is dead. Found there, it would make him the thief for good.',kind:'Record'},
  E10_WITNESS:{title:'The other name on the receipt',body:'Two initials beneath James’s signature: A.V. Arthur held the lamp, and never asked what was being signed.',kind:'Record / your own memory'},
  E11_FORTUNE:{title:'The Lang fortune',body:'There is no sixty thousand pounds. The company went to the receivers in March.',kind:'Confidence'},
  E12_DESIGN:{title:'Who arranged the weekend',body:'Mrs Hale kept the book, found Thomas his place, and put Arthur’s name in front of Lord Ashbourne.',kind:'Testimony'}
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
const burned=hasFlag('witness_burned');
const war=all(has('E02_LETTER'),has('E03_LEDGER'),has('E04_SIGNATURE'),not(burned));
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
    c('ask_invite','How kind. Did Lord Ashbourne ask for me particularly?','margaret_terms',[f('E01_INVITE','Lady Margaret'),t('margaret',1)]),
    c('polite','Not at all. It is a privilege to be here.','margaret_terms',[f('E01_INVITE','Invitation'),flag('polite_arrival')])
  ]},
  dinner:{chapter:1,room:'Dining room',speaker:'james',title:'A place at dinner',description:'The china is impeccable; the conversation has been arranged with similar care.',line:'You must excuse the old man. It has been a rather trying summer. We try to keep him occupied with agreeable subjects.',choices:[
    c('james','Do tell me what constitutes an agreeable subject here.','dinner_lord',[t('james',1)]),
    c('vivienne','Miss Lang, perhaps you will tell me what I have missed.','dinner_lord',[t('vivienne',1)]),
    c('listen','I think I shall listen and learn.','dinner_lord',[])
  ]},
  after_dinner:{chapter:1,room:'Great hall',speaker:'hale',title:'A quiet word',description:'Mrs Hale waits until the drawing-room door has closed.',line:'There is a young man in service who asked whether you might be in the library tomorrow. I took the liberty of telling him you might.',choices:[
    c('accept','I shall be there. Thank you, Mrs Hale.','james_morning',[t('hale',1)]),
    c('neutral','Perhaps. I had intended to read after breakfast.','james_morning',[])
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
    c('next','Leave the library and seek Lord Ashbourne.','hale_memory')
  ]},
  will_entry:{chapter:3,room:'Study',speaker:'lord',title:'A revision',description:'Lord Ashbourne is sitting beside the window. An unopened packet lies on the desk.',line:'I made an arrangement many years ago. I should not like my family to mistake an arrangement for an inevitability.',choices:[
    c('ask_will','Would you care to tell me what you arranged?','lord_confession',[f('E05_AMENDMENT','Lord’s letter to solicitor'),flag('lord_confirmation'),t('lord',1)]),
    c('ask_james','Does James know what you intend to change?','lord_confession',[s('lord',1),flag('lord_permission')]),
    c('leave','I would not presume to advise you.','lord_confession',[])
  ]},
  will_records:{chapter:3,room:'Study threshold',speaker:'hale',title:'The inventory',description:'The housekeeper has an inventory of documents removed from the study.',line:'Everything in the house is accounted for, Mr Vale. Even those things which have been mislaid.',choices:[
    c('inventory','Read the inventory and the amended draft.','james_private',[f('E06_CUSTODY','Mrs Hale’s inventory'),f('E05_AMENDMENT','Testament draft')]),
    c('ask_ledger','Ask for the account book and the annex.','james_private',[f('E03_LEDGER','Ledger excerpt'),f('E04_SIGNATURE','Ledger annex')]),
    c('continue','You need not concern yourself.','james_private',[])
  ]},
  james_private:{chapter:3,room:'Drawing room',speaker:'james',title:'The signature',description:'James studies the garden without appearing to notice the window.',line:'It is a curious thing to be asked to remember what one was ordered to forget. I signed the statement. I was very young.',choices:[
    c('private','I am interested in the account, not in making a spectacle.','james_war',[f('E04_SIGNATURE','James’s admission'),t('james',1)],[has('E03_LEDGER')]),
    c('accuse','You ought to have thought of that before you signed.','james_war',[s('james',1),t('james',-1),flag('james_accused')]),
    c('silence','I shall not press you now.','james_war',[])
  ]},
  vivienne_terrace:{chapter:3,room:'Terrace',speaker:'vivienne',title:'An understanding',description:'Outside, the garden is less interested in who stands to inherit it.',line:'I was asked to marry a man. It seems I am also being asked to marry a set of accounts. I do not object to a bargain, Arthur, provided it is an honest one.',choices:[
    c('listen','Then tell me what you were offered.','vivienne_offer',[f('E07_TERMS','Vivienne’s confidence'),t('vivienne',1)]),
    c('ally','Perhaps we could make a better arrangement together.','vivienne_offer',[f('E07_TERMS','Vivienne’s confidence'),t('vivienne',1),promise('vivienne','kept')]),
    c('no','That is a matter between you and James.','vivienne_offer',[])
  ]},
  night_entry:{chapter:4,room:'Drawing room',speaker:'margaret',title:'The night',description:'The lamps have been turned down. Lady Margaret’s concern has somehow grown more distinct in the dark.',line:'We are very particular about our papers. It saves so much time when one knows which things have never happened.',choices:[
    c('independent','Then I hope you will welcome independent scrutiny.','margaret_price',[s('margaret',1),flag('seek_review')]),
    c('bargain','I imagine a discreet arrangement would suit us both.','margaret_price',[t('margaret',1),flag('private_bargain')]),
    c('abstain','What a remarkably well-organised household.','margaret_price',[])
  ]},
  night_private:{chapter:4,room:'Library',speaker:'thomas',title:'One more question',description:'He has come back for an answer rather than a letter.',line:'If my father’s name is mentioned, I should like to know beforehand. I am not asking you to do me a favour at any price.',choices:[
    c('protect','I will respect your wishes.','thomas_father',[f('E08_REQUEST','Thomas’s explicit request'),promise('discretion','kept'),t('thomas',1)]),
    c('refuse','I cannot promise what the family may say.','thomas_father',[f('E08_REQUEST','Thomas’s explicit request'),flag('no_consent')]),
    c('leave','I have no further questions.','thomas_father',[])
  ]},
  sunday:{chapter:5,room:'Drawing room',speaker:'lord',title:'Sunday',description:'The papers lie on the table. The motor is due. There is very little time for comfortable ambiguities, though no one is rushing you.',line:'You have seen a great deal of my house, Mr Vale. What, if anything, do you propose to do with it?',choices:[
    c('disclose','All of it goes to an independent review, with my own name included.','end_guest',[flag('disclosed')],[all(war,testament)]),
    c('ally','Say nothing of what I know, and let the wedding go ahead.','end_villain',[flag('selective_disclosure')],[bargain]),
    c('mixed','Hand over what I can prove, and leave my own name out of it.','end_hybrid',[flag('partial_disclosure')],[all(has('E02_LETTER'),has('E03_LEDGER'))]),
    c('leave','I have no judgment to offer. I shall take my leave.','end_unresolved',[])
  ]},
  margaret_terms:{chapter:1,room:'Great hall',speaker:'margaret',title:'Two rules',description:'Lady Margaret has the gift of making a tour sound like a warning.',line:'You were in France yourself, I think. Not fighting. Something to do with hospitals, and a report that nobody enjoyed. Do tell me I have been misinformed.',choices:[
    c('honest','You have been informed exactly. I counted the blankets, and there were too few.','dinner',[s('margaret',1),flag('arthur_candid')]),
    c('deflect','It was a dull report, Lady Margaret. I am told nobody finished it.','dinner',[t('margaret',1)]),
    c('travel','I had not realised my reputation travelled so far into the country.','dinner',[])
  ]},
  dinner_lord:{chapter:1,room:'Dining room',speaker:'lord',title:'A small figure',description:'Lord Ashbourne puts down his spoon. The rest of the table discovers an interest in theirs.',line:'Tell me something. When they asked you to change it, was it a large figure?',choices:[
    c('small','Quite a small one, sir. That was what made it so difficult to forgive.','dinner_table',[t('lord',1)]),
    c('large','Large enough that somebody wanted it smaller.','dinner_table',[s('james',1)]),
    c('soup','I believe Lady Margaret is right about the soup.','dinner_table',[t('margaret',1)])
  ]},
  dinner_table:{chapter:1,room:'Dining room',speaker:'vivienne',title:'The salt',description:'A silence has been laid at the table like an extra place.',line:'Now everybody is looking at the salt. Mr Vale, you are the stranger here. What do you do in England when a whole table goes quiet?',choices:[
    c('wait','One waits, Miss Lang, and remembers who spoke first.','after_dinner',[flag('saw_silence')]),
    c('ask','One asks about the fund. Who kept the accounts, Captain?','after_dinner',[s('james',1)]),
    c('rescue','One admires the salt. It is very fine salt.','after_dinner',[t('james',1)])
  ]},
  james_morning:{chapter:2,room:'Great hall',speaker:'james',title:'Before breakfast',description:'Captain Ashbourne has mud on his boots and the expression of a man who prefers it there.',line:'My father has taken a liking to you. He takes likings, lately. I only ask that you do not mistake them for instructions.',choices:[
    c('plain','What is it you are afraid he will instruct me to do?','letter_entry',[s('james',1)]),
    c('ease','I shall try to deserve the liking, and ignore the rest.','letter_entry',[t('james',1)]),
    c('horse','Does the horse ever answer?','letter_entry',[t('james',1)])
  ]},
  hale_memory:{chapter:2,room:'Great hall',speaker:'hale',title:'A thin book',description:'Mrs Hale is waiting at the foot of the gallery. She has the air of having been passing for some time.',line:'You will be wondering why I did not burn it. I told her ladyship that I had. It is the only lie I have told in this house, and I have told it every day for seven years.',choices:[
    c('why','Then why tell me, and not his lordship?','will_entry',[t('hale',1)]),
    c('margaret','It was Lady Margaret who asked you to burn it?','will_entry',[s('margaret',1)]),
    c('kind','That sounds like a heavy thing to have carried.','will_entry',[t('hale',1)])
  ]},
  lord_confession:{chapter:3,room:'Study',speaker:'lord',title:'Good fortune',description:'He speaks to the window, as though it had asked him first.',line:'I did not ask how. That is the whole of my confession, Vale. It is not that I knew. It is that I took care not to.',choices:[
    c('hard','Then the widows paid for your roof, sir.','will_records',[t('lord',1)],[has('E03_LEDGER')]),
    c('who','Who told you that you had been fortunate?','will_records',[s('margaret',1)]),
    c('mercy','You are asking now. That must count for something.','will_records',[t('lord',1)])
  ]},
  james_war:{chapter:3,room:'Drawing room',speaker:'james',title:'The shape of Ireland',description:'He has stopped pretending to look at the garden.',line:'Years afterwards, I found out what it was. By then, Marsh had been sent away for it. I could have spoken. I went to Scotland, and shot things.',choices:[
    c('thomas','His son pours your wine, Captain.','vivienne_terrace',[flag('thomas_exposed'),s('thomas',1)],[has('E02_LETTER')]),
    c('now','You could speak now. It would cost you less than Scotland.','vivienne_terrace',[t('james',1)]),
    c('cost','What would it cost you, if it were known?','vivienne_terrace',[])
  ]},
  vivienne_offer:{chapter:3,room:'Terrace',speaker:'vivienne',title:'A closed account',description:'She has the letter of agreement folded in her glove, and does not trouble to hide it.',line:'So here is my question. If the truth comes out, I lose a wedding, and they lose a roof. If it does not, I marry into a secret. Which would you rather your sister did?',choices:[
    c('truth','I would rather she knew exactly what she was signing.','closed_account',[t('vivienne',1)]),
    c('love','That depends on whether she cares for him.','closed_account',[]),
    c('dodge','I have no sister, Miss Lang.','closed_account',[s('vivienne',1)])
  ]},
  margaret_price:{chapter:4,room:'Drawing room',speaker:'margaret',title:'Until Easter',description:'The fire has been allowed to burn low. She does not ring for anybody to see to it.',line:'I borrowed from the dead to feed the living. I meant to pay it back by Easter. Then Easter came, and nobody asked. Tell me honestly, Mr Vale. What would you have done?',choices:[
    c('marsh','I hope I should not have let Samuel Marsh answer for it.','james_night',[s('margaret',1)],[has('E02_LETTER')]),
    c('unsure','I do not know. I was never asked to save anyone but myself.','james_night',[t('margaret',1)]),
    c('repay','I should have paid it back by the next Easter.','james_night',[])
  ]},
  james_night:{chapter:4,room:'Great hall',speaker:'james',title:'The ancestors',description:'The great hall is dark above the gallery. Somebody has left one glass on the mantel, and is standing beside it.',line:'She told you, then. I can see that she did. People come out of that room looking as though they had been thanked for something dreadful. What are you going to do, Vale?',choices:[
    c('fair','Whatever I do, I shall tell you to your face first.','night_private',[t('james',1)]),
    c('ask','What would you have me do?','night_private',[]),
    c('tired','I am going to bed, Captain. So should you.','night_private',[])
  ]},
  thomas_father:{chapter:4,room:'Library',speaker:'thomas',title:'It does not come out',description:'He ought to have gone ten minutes ago. Neither of you mentions it.',line:'He used to add up everything. Stairs, sheep, the buttons on a stranger. When he was dying, he was still adding. He said, “It doesn’t come out, Tom. I have done it every way, and it doesn’t come out.” I should like it to come out, sir. That is all I want.',choices:[
    c('name','Then we shall start with his name, and work downwards.','night_fire',[t('thomas',1)]),
    c('careful','It may come out, and still not come right.','night_fire',[]),
    c('hand','Say nothing, and put out your hand.','night_fire',[t('thomas',1)])
  ]},
  sunday_gather:{chapter:5,room:'Drawing room',speaker:'margaret',title:'After church',description:'Everyone has arrived early, and nobody has admitted it.',line:'Very well. The papers are on the table, since everyone has been so clever. I have kept this family in its house for thirty years. I ask only that somebody should say so, before the rest of it is said.',choices:[
    c('say','You kept them in it, Lady Margaret. That is true, and so is the rest.','sunday',[t('margaret',1)]),
    c('marsh','Samuel Marsh kept the books. I should like somebody to say that, too.','sunday',[t('thomas',1)],[has('E02_LETTER')]),
    c('quiet','I think it is for your family to say it.','sunday',[])
  ]},
  closed_account:{chapter:3,room:'Terrace',speaker:'vivienne',title:'Clause nine',description:'She unfolds the agreement on the balustrade, and puts one gloved finger on the page.',line:'Three thousand pounds, to be paid on the wedding day to a Mr S. Marsh. I asked about him. He has been dead for five years. Now, why would anybody want a dead man to be rich?',choices:[
    c('frame','Because a dead man cannot explain how the money came to be there.','night_entry',[f('E09_CLAUSE','The marriage settlement'),t('vivienne',1)],[has('E02_LETTER')]),
    c('who','Who wrote that clause?','night_entry',[f('E09_CLAUSE','The marriage settlement'),s('margaret',1)]),
    c('debt','Perhaps it is an old debt, being paid at last.','night_entry',[])
  ]},
  night_fire:{chapter:4,room:'Drawing room',speaker:'margaret',title:'Ten past two',description:'She is standing at the hearth in her pearls, with a hat box open beside her. She does not put down the paper.',line:'This one is the receipt. My son’s name, and beneath it, the witness. You held the lamp, Mr Vale. You put your initials where I pointed, and you never asked me what it was. I knew you the moment that you came through my door.',choices:[
    c('burn','Take the receipt from her, and put it in the fire.','night_ashes',[f('E10_WITNESS','The receipt, before it burned'),flag('witness_burned'),t('margaret',1)]),
    c('keep','Take the receipt from her, and put it in your pocket.','night_ashes',[f('E10_WITNESS','The receipt'),f('E04_SIGNATURE','The receipt'),flag('witness_kept'),s('margaret',1)]),
    c('why','If you knew me, why did you let me in?','night_ashes',[f('E10_WITNESS','Lady Margaret'),t('margaret',1)]),
    c('clause','And the money for Samuel Marsh? Is clause nine for the fire as well?','night_ashes',[f('E10_WITNESS','Lady Margaret'),flag('clause_named'),s('margaret',1)],[has('E09_CLAUSE')])
  ]},
  night_ashes:{chapter:4,room:'Great hall',speaker:'hale',title:'A Tuesday',description:'Mrs Hale is sitting on the stairs. You have never seen her sit.',line:'Samuel Marsh asked me to marry him. It was a Tuesday. I said that I should like to think about it. They sent him away on the Friday, and I have been thinking about it ever since.',choices:[
    c('thomas','Does Thomas know?','hale_design',[t('hale',1)]),
    c('book','That is why you kept the book.','hale_design',[t('hale',1)]),
    c('initials','My initials are on that receipt, Mrs Hale.','hale_design',[t('hale',1),flag('told_hale')])
  ]},
  hale_design:{chapter:4,room:'Great hall',speaker:'hale',title:'What was put in front of him',description:'She stands, and is the housekeeper again. It is like watching a door close, and finding that you are on the inside of it.',line:'His lordship signs whatever is put in front of him. In March, I put your report beside his egg. By the Friday, inviting you was his own idea. I am a very good housekeeper, Mr Vale. Things are found where I leave them.',choices:[
    c('arranged','You arranged all of it. Thomas, the letter, and me.','dawn',[f('E12_DESIGN','Mrs Hale')]),
    c('asked','You might simply have asked me.','dawn',[f('E12_DESIGN','Mrs Hale'),t('hale',1)]),
    c('want','What is it that you want me to do?','dawn',[f('E12_DESIGN','Mrs Hale'),t('hale',1)])
  ]},
  dawn:{chapter:5,room:'Terrace',speaker:'vivienne',title:'Two suitcases',description:'It is not yet seven. There are two suitcases on the terrace, and Miss Lang is standing between them in last night’s dress.',line:'There is no sixty thousand pounds, Arthur. My father’s company went to the receivers in March. I came here to marry a roof, and they were hoping to marry a cheque. It is the only thing that James and I have in common.',choices:[
    c('james','Does James know?','sunday_gather',[f('E11_FORTUNE','Vivienne'),t('vivienne',1)]),
    c('go','Then why have you not simply gone?','sunday_gather',[f('E11_FORTUNE','Vivienne'),t('vivienne',1)]),
    c('safe','Your secret is safe with me.','sunday_gather',[f('E11_FORTUNE','Vivienne'),f('E07_TERMS','Vivienne’s confidence'),t('vivienne',1),promise('vivienne','kept')])
  ]},
  end_guest:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'guest',title:ENDINGS.guest.title,description:'The departure',line:ENDINGS.guest.text,choices:[]},
  end_villain:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'villain',title:ENDINGS.villain.title,description:'The departure',line:ENDINGS.villain.text,choices:[]},
  end_hybrid:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'hybrid',title:ENDINGS.hybrid.title,description:'The departure',line:ENDINGS.hybrid.text,choices:[]},
  end_unresolved:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'unresolved',title:ENDINGS.unresolved.title,description:'The departure',line:ENDINGS.unresolved.text,choices:[]}
};
// Performed around each scene's central line. Presentation only: nothing here changes story state.
// before: heard before the central line (an optional `when` guard picks between versions).
// replies: how the room answers each thing Arthur says.
const l=(who,text,when)=>when?{who,text,when}:{who,text};
export const SCRIPT={
  arrival:{before:[
    l('hale','The motor was heard at the lodge, my lady. That will be Mr Vale.'),
    l('margaret','Thank you, Mrs Hale. Thomas, his cases. The blue room, not the north one. Nobody sleeps in the north one who can help it.')],replies:{
    ask_invite:[l('margaret','By name. He does not ask for many people by name now, so you will forgive us if we are curious what you have done to deserve it.')],
    polite:[l('margaret','What a graceful answer. One says privilege on a Friday, and something rather shorter by the time the motor comes.')]}},
  margaret_terms:{before:[
    l('margaret','There are only two rules, and they are hardly rules. We dine at eight. And we do not discuss the war at table. My son was in it, and my husband believes that he was.')],replies:{
    honest:[l('margaret','Too few blankets. Yes. I expect there generally were.'),l('hale','I will show you up, sir.')],
    deflect:[l('margaret','Then it had the two great virtues of a report. Thomas will take you up.')],
    travel:[l('margaret','Reputations do travel, Mr Vale. It is their owners who are obliged to take the slow train.')]}},
  dinner:{before:[
    l('lord','Vale. You came. Good. Margaret said that you would not.'),
    l('margaret','I said that he might be busy, Henry. People are.'),
    l('vivienne','Mr Vale, save me. I have been here nine days, and I still cannot tell which fork is an insult.')],replies:{
    james:[l('james','Horses. Drainage. The weather, provided it has not been political. You will find that we are extremely well informed about rain.')],
    vivienne:[l('vivienne','Well, on Tuesday a gentleman came about the roof, and stayed to look at me instead. I believe we were both being valued.'),l('james','Vivienne.'),l('vivienne','It was a joke, darling. Mostly.')],
    listen:[l('lord','Sensible man. I have sat at this table for forty years, and nobody has tried it yet.')]}},
  dinner_lord:{before:[
    l('lord','I read your report, Vale. The hospital at Étaples. Every page.'),
    l('margaret','Henry. The soup.'),
    l('lord','The soup can wait. He lost his position over it, Margaret. He was asked to alter a figure, and he did not.')],replies:{
    small:[l('lord','Small. Yes. It is always a small figure, to begin with.'),l('james','Shall we have the fish?')],
    large:[l('james','How thrilling. I had thought that arithmetic was the one subject we were safe on.'),l('lord','Nothing is safe, James. That is rather what I have been trying to say.')],
    soup:[l('margaret','Thank you, Mr Vale. One does so value a guest who can take a hint.'),l('lord','He is not a guest who takes hints. He is a guest who takes his time.')]}},
  dinner_table:{before:[
    l('vivienne','Nobody told me there was a fund. James, you never said that your family ran a fund.'),
    l('james','It was for the widows, during the war. It was wound up years ago.'),
    l('vivienne','With a dinner?'),
    l('james','With a signature. Most things are.'),
    l('narrator','Behind him, the footman had stopped pouring. It was only for a moment. I do not think that anyone else was counting.')],replies:{
    wait:[l('margaret','How observant. I do hope that you will find time to enjoy yourself as well.')],
    ask:[l('james','A clerk. He is dead, poor fellow, so there is not much use in asking him.'),l('lord','His name was Marsh. A man ought to be dead under his own name, James.')],
    rescue:[l('james','Mr Vale, I believe you may be the best guest we have ever had.'),l('lord','We have had a good many guests. They have all admired the salt.')]}},
  after_dinner:{before:[
    l('hale','You will want the lamp, sir. The stairs are older than they look, and they look it.'),
    l('narrator','She had been standing there for some time. I had the impression that she had been deciding something.')],replies:{
    accept:[l('hale','He is a good boy. I would not say so in front of him. The library is generally empty by ten.')],
    neutral:[l('hale','Naturally, sir. And if you should happen to read near the window, the light is best at about ten o’clock.')]}},
  james_morning:{before:[
    l('james','You are up early. Guests usually hide until the toast has gone.'),
    l('james','I ride before breakfast. The horse does not ask questions.')],replies:{
    plain:[l('james','Afraid. What a word before breakfast. He is old, and he has begun to confess to things. Some of them are not his.')],
    ease:[l('james','Good man. You will find the library quite safe. Nobody has finished a book in it since 1911.')],
    horse:[l('james','Only when I am wrong. It makes for noisy mornings.')]}},
  letter_entry:{before:[
    l('thomas','Your tea, sir. Mrs Hale said that you might take it in here.'),
    l('thomas','I was to put the tray down, and go. I have put the tray down.')],replies:{
    inspect:[l('thomas','It has been folded a good many times, sir. Mind the crease.')],
    ask_first:[l('thomas','That is the first time anyone has asked me that upstairs.')],
    decline:[l('thomas','No, sir. Of course. I beg your pardon.')]}},
  letter_read:{before:[
    l('narrator','The paper was cheap, and it had been kept with great care. It was dated the ninth of November, 1917.')],replies:{
    read:[l('narrator','A man does not write such a sentence unless he has already written it several times, and torn it up.'),l('thomas','That is his hand, sir. He always pressed too hard.')],
    return_unread:[l('thomas','Perhaps that is wisest, sir.')]}},
  thomas_confides:{before:[
    l('thomas','His name was Samuel Marsh. He kept the books for her ladyship’s relief fund. Widows, mostly, and men who had come back without the use of something.')],replies:{
    promise:[l('thomas','In confidence. People do say that, sir. You are the first that I have wanted to believe.')],
    context:[l('thomas','The Captain’s. My father always said there was a name on the receipt that had no business being there.')],
    probe:[l('thomas','Mrs Hale. And now you, sir. If there is a third person, then I should start looking for another situation.')],
    decline:[l('thomas','No, sir. I ought not to have asked. I shall take the tray.')]}},
  thomas_terms:{before:[
    l('thomas','They let him go at Christmas. No character, and no reason given. He went from door to door for two years, and every door had already heard.'),
    l('thomas','He died owing the doctor four pounds. I send a little home. That is why I am careful, sir. It is not that I am timid.')],replies:{
    return:[l('thomas','Thank you, sir. It is only paper. But it has been in my coat for so long that I feel the cold without it.')],
    request_copy:[l('thomas','If you write it down, sir, would you write his name as well? It is always left out.')],
    keep:[l('thomas','I had rather you asked for it than took it, sir. But I suppose it is safer with somebody who can answer back.')]}},
  letter_refused:{before:[
    l('narrator','He took the tray away without a sound. I had wished to be left out of it, and I had been. It was remarkable how little I enjoyed it.')],replies:{
    hale:[l('hale','I wondered how long it would take you, sir. Stay where you are. I have brought it with me.')]}},
  hale_library:{before:[
    l('hale','I have kept this house for twenty-six years. I know which stairs creak, and I know who is standing on them.'),
    l('hale','This is the relief fund’s account for 1917. It was to have been burned. It was given to me to burn.')],replies:{
    read_copy:[l('hale','Mr Marsh wrote his letter out twice, in case. That is the fair copy. Now turn to the last page, and see what was done with the money.'),l('narrator','Four thousand pounds received. Eleven hundred paid to widows. The remainder was marked “estate, temporary”.')],
    ledger:[l('hale','Four thousand pounds received. Eleven hundred paid to widows. The remainder is marked “estate, temporary”. That was seven years ago, sir. I should call that a long temporary.')],
    decline:[l('hale','As you wish, sir. I shall put it back where it is not.')]}},
  library_payoff:{before:[
    l('narrator','When she had gone, I stood at the window for some time. Below, a gardener was straightening a border that was already straight.')],replies:{next:[]}},
  hale_memory:{before:[
    l('hale','A moment, Mr Vale, before you go up to his lordship.')],replies:{
    why:[l('hale','Because his lordship would have forgiven me. I did not want forgiving. I wanted it put right.')],
    margaret:[l('hale','I said that I had told her so, sir. You may arrange the words yourself. I have arranged enough for one morning.')],
    kind:[l('hale','It was not heavy, sir. It is a very thin book. That is what troubled me.')]}},
  will_entry:{before:[
    l('lord','Close the door, Vale. No, properly. It listens if you leave it.'),
    l('lord','Forty years I have sat in this chair, and signed what was put in front of me. It is extraordinary how much harm a man can do sitting down.')],replies:{
    ask_will:[l('lord','I have written to my solicitor. The estate is to go to trustees. Strangers, God help them. And the first thing they are to do is open the books.')],
    ask_james:[l('lord','He knows that I mean to change something. He thinks it is about him. The young always do, and in this case he is nearly right.')],
    leave:[l('lord','No. You would not. That is why I asked for you, and not for any of the people who would.')]}},
  lord_confession:{before:[
    l('lord','In 1917, the bank meant to take this house. The roof, the land, the village with it. And then one morning, it did not. I was told that we had been fortunate.')],replies:{
    hard:[l('lord','Yes. I have lain in bed, and listened to the rain not coming in, and thought precisely that.')],
    who:[l('lord','My wife. She was very tired, and she had been crying, and I told her how clever she was. I have thought about that a good deal.')],
    mercy:[l('lord','It counts for about seven years less than it should.')]}},
  will_records:{before:[
    l('hale','You have been an hour with him, sir. He has not talked for an hour since the spring.'),
    l('hale','Some papers went out of that room on Thursday, in a hat box. I write down everything that leaves a room. It is a habit, like prayer, and about as often answered.')],replies:{
    inventory:[l('hale','Thursday, a quarter past four. One packet, with the solicitor’s seal. Removed by her ladyship. And this is the draft she left behind, because it had slipped beneath the blotter.')],
    ask_ledger:[l('hale','The annex is pinned at the back. One receipt, signed for the whole sum. You will know the name. He was twenty years old, and he was in a hospital bed when he wrote it.'),l('narrator','There was a second line beneath it, for a witness. Two initials, in blue pencil. I shut the book rather quickly, and said that the light was poor.')],
    continue:[l('hale','I am not concerned, sir. I am only accurate.')]}},
  james_private:{before:[
    l('james','Hale has been talking. Do not look startled. She polishes a silence differently when she has broken it.')],replies:{
    private:[l('james','Thank you. You have no idea how restful it is to be suspected quietly.')],
    accuse:[l('james','I ought to have thought of a great many things. I had a hole in my side, and my mother was holding the pen.')],
    silence:[l('james','No. You will simply stand there, being decent at me. I assure you that it is worse.')]}},
  james_war:{before:[
    l('james','I shall tell you what I remember. The ceiling had a stain in the shape of Ireland. Somebody said, “Sign here, darling, it is only to help Papa.” So I helped Papa.'),
    l('james','There was an orderly holding the lamp. He put his initials to it as well, and he never said a word. I have often wondered whether he slept.'),
    l('narrator','I told him that it was a long time ago. It was the first thing I had said to him that was not quite honest.')],replies:{
    thomas:[l('james','Thomas. Thomas Marsh. Good God. He has been standing behind my chair for two years.')],
    now:[l('james','Would it? You are an optimist, Vale. I had you down as an accountant.')],
    cost:[l('james','The house, the marriage, and my mother. In that order, if you ask the bank. In the other, if you ask me.')]}},
  vivienne_terrace:{before:[
    l('vivienne','Come and look at this view, Mr Vale. I am told it comes with the husband.'),
    l('vivienne','My father makes plumbing. Half of Chicago washes its hands because of him. He wanted a title in the family, and I wanted to see whether I could stand one.')],replies:{
    listen:[l('vivienne','Sixty thousand pounds, on the wedding day. And then I read the agreement, which nobody expected of me. All forty pages. Wait until you get to clause nine.')],
    ally:[l('vivienne','Now that is the first honest proposal I have had in this garden. You keep my confidence, and I will see that you never need to worry about your position again.')],
    no:[l('vivienne','You are the third man this week to tell me that something is not my business. I am paying for most of the business, Mr Vale.')]}},
  vivienne_offer:{before:[
    l('vivienne','Do you know what I like about James? He is ashamed. It is the only thing in that house that is not inherited.')],replies:{
    truth:[l('vivienne','There. That is what I thought, and I had to cross an ocean to hear somebody say it.')],
    love:[l('vivienne','That is a very inconvenient answer. I was hoping you would not bring it up.')],
    dodge:[l('vivienne','No. You have the look of a man who has had nobody to practise on.')]}},
  night_entry:{before:[
    l('margaret','Do sit, Mr Vale. Or stand, if you have come to say something. People generally stand.'),
    l('margaret','You have had a busy day. The library, the study, the terrace. You have seen more of my house since breakfast than Miss Lang will in a year.')],replies:{
    independent:[l('margaret','Scrutiny. What a clean word. I wonder whether you have ever seen it done to a family.')],
    bargain:[l('margaret','I thought that you might be practical. It is a quality that people apologise for, and then rely upon.')],
    abstain:[l('margaret','It is organised because I organise it. Nobody has ever asked what would happen if I stopped.')]}},
  margaret_price:{before:[
    l('margaret','I shall tell you what I did, since everyone is so anxious to discover it. In 1917, we had two hundred men convalescing in this house, and forty families on the land, and a letter from the bank.')],replies:{
    marsh:[l('margaret','No. That is the part I do not say aloud. The money, I could explain to God. Mr Marsh, I think, He will want explained to Him twice.')],
    unsure:[l('margaret','That is the first answer to that question that I have believed. I have asked it of a bishop.')],
    repay:[l('margaret','Yes. It is always the next Easter. You will find, when you are older, that it is a movable feast.')]}},
  james_night:{before:[
    l('james','Do not mind me. I am saying good night to the ancestors. They never say it back.')],replies:{
    fair:[l('james','Will you? How very old-fashioned. I believe I should like that.')],
    ask:[l('james','God, do not ask me. I should only say the easy thing, and then admire you for refusing it.')],
    tired:[l('james','Bed. Yes. I am told that people sleep in them.')]}},
  night_private:{before:[
    l('thomas','The Captain spoke to me, sir. By my name. My whole name. He has not known it for two years, and tonight he did. I should like to think that was not your doing.',hasFlag('thomas_exposed')),
    l('thomas','I saw the lamp, sir. I hoped that it was you, and not somebody tidying.',not(hasFlag('thomas_exposed')))],replies:{
    protect:[l('thomas','Then I shall sleep, sir. I had forgotten what it was like to have somebody on the same side of the door.')],
    refuse:[l('thomas','No. Well. That is honest, sir. It is cold, but it is honest.')],
    leave:[l('thomas','As you like, sir.')]}},
  thomas_father:{before:[
    l('thomas','May I tell you a thing about him, sir? It is not evidence.')],replies:{
    name:[l('thomas','Samuel Marsh. Yes, sir. M, A, R, S, H.')],
    careful:[l('thomas','I know, sir. I am not a child. I would take the one without the other.')],
    hand:[l('narrator','He looked at it for a moment, as though it were something he would have to account for. Then he shook it.')]}},
  sunday_gather:{before:[
    l('margaret','Nobody was meant to be in here until after church.'),
    l('vivienne','I skipped church. I thought that the interesting sermon was going to be in here. Somebody ought to read clause nine aloud. It puts three thousand pounds in the name of Samuel Marsh, so that he can be caught with it.'),
    l('thomas','My father, miss?'),
    l('narrator','Nobody answered him. Lady Margaret looked at the footman as if a chair had spoken, and then, very slowly, as if it had not.'),
    l('james','Mother. He knows. We all know. I should think that the horse knows.'),
    l('lord','Sit down, James.'),
    l('james','I would rather stand, sir. I was lying down the last time.')],replies:{
    say:[l('margaret','Thank you. I find that I can bear a good deal, if it is said in the right order.')],
    marsh:[l('lord','He did. He kept them better than we deserved. Thomas, come in from the door. You have stood there long enough.')],
    quiet:[l('james','Then I will. You did, Mother. God forgive us, we let you.')]}},
  sunday:{before:[
    l('lord','The motor is ordered for eleven. It is always eleven. Nothing in this house has ever been settled after eleven.'),
    l('lord','There are two names on that receipt. My son was twenty, and in a fever. The other man was holding the lamp. I have been waiting since Friday for him to mention it.',not(burned)),
    l('lord','There was a receipt. I am told that it has been burned. I had rather hoped to see whose initials were on it. Never mind. I expect that he knows.',burned)],replies:{
    disclose:[l('lord','Independent. Yes. I believe that is the word I was too much of a coward to use.'),l('thomas','You held the lamp, sir. Mrs Hale told me in the spring. I wanted to see whether you would say so.'),l('narrator','I had come to that house to be believed. It had not occurred to me that I was the one being asked to confess.')],
    ally:[l('vivienne','A bargain is a bargain. James, close your mouth, darling. Mr Vale is joining the firm.'),l('margaret','How sensible. Thomas, you may take the letter away. It seems that nobody is going to need it.'),l('narrator','He took it. He did not look at me. He was, after all, very well trained.')],
    mixed:[l('margaret','Some of it. How very English. We shall all be a little ruined, and nobody quite enough.'),l('james','There were two names on it, Vale. I notice that you have only brought us one.')],
    leave:[l('lord','No judgment. No. I had hoped. Well. It is a long drive, Vale. I expect that you will think of one on the way.'),l('thomas','Shall I bring your cases down, sir?')]}},
  closed_account:{before:[
    l('vivienne','Now I shall show you something. Page thirty-one. They put it there because they thought that no bride would ever get so far.')],replies:{
    frame:[l('vivienne','So on Monday, somebody opens his account, and there it is. The thief was the clerk, all along. And everybody in that house can cry about it, and keep the silver.'),l('narrator','It was so neat that I admired it before I was ashamed of doing so.')],
    who:[l('vivienne','Her ladyship’s man, in London. He blotted it twice. I like a lawyer who is nervous. It means that he has read what he wrote.')],
    debt:[l('vivienne','You are sweet. Nobody pays an old debt with a new wife, Arthur. Not unless they are buying something.')]}},
  night_fire:{before:[
    l('narrator','I woke at ten past two, to a smell that I remembered from France. Somebody was burning paper.'),
    l('margaret','Do come in, Mr Vale. You are letting the smoke out.'),
    l('margaret','That was the testament. Henry will write it again, of course. And then he will forget that he has, and I shall burn it again. We have been at it since the spring. It is almost a pastime.')],replies:{
    burn:[l('narrator','It went up very quickly. Seven years, and it did not last as long as a match.'),l('margaret','There. Now you know precisely how it feels. It feels like nothing at all. That is the difficulty with it.')],
    keep:[l('margaret','You do understand that it is your own name you are carrying? How brave. Or perhaps you have not quite woken up.')],
    why:[l('margaret','Because a man with his name on the paper is the safest guest in the world. At least, so I believed, until you opened your mouth at dinner.'),l('narrator','She folded the receipt very small, and put it in her sleeve. I did not ask for it. I have often thought about that.')],
    clause:[l('margaret','No. That is for Monday. A dead man is found to have had the money all along, and everybody who is living is forgiven. I thought that it was rather merciful.'),l('narrator','I believe that she did think so. It was the most frightening thing that I heard in that house.')]}},
  night_ashes:{before:[
    l('hale','You have soot on your cuff, sir.'),
    l('narrator','It was then that I saw she had been crying, some time ago, and very tidily.')],replies:{
    thomas:[l('hale','He knows that I found him a situation. He believes that it was kindness. He wrote to me twice, Samuel did, from the road. I still had a place, and he had not, and I did not answer.')],
    book:[l('hale','It has his figures in it, sir. He made a very good seven. I was the only person in this house who was allowed to dust them.')],
    initials:[l('hale','A. V. In blue pencil. I know, sir. I have dusted those as well. Why do you suppose that I put the book into your hands?')]}},
  hale_design:{before:[
    l('hale','You have been wondering who sent for you. Everybody does tell you that it was his lordship. He believes it himself.')],replies:{
    arranged:[l('hale','I arrange everything in this house, sir. The flowers, the fires, and who sits beside whom. It is remarkable what people will not notice, if it is brought in on a tray.')],
    asked:[l('hale','I did ask you, sir. I asked you whether you would be in the library.')],
    want:[l('hale','What you did in France the second time, sir. Not what you did the first.')]}},
  dawn:{before:[
    l('vivienne','Do not look at the suitcases. They are only for courage.'),
    l('vivienne','I had better tell my partner exactly what he has gone into partnership with.',promiseIs('vivienne','kept')),
    l('vivienne','You are the only person here who has not tried to sell me anything. So I am going to tell you something for nothing.',not(promiseIs('vivienne','kept')))],replies:{
    james:[l('vivienne','James knows that I am unhappy. He thinks that it is his fault, and he has been so kind about it that I could scream.')],
    go:[l('vivienne','Because I got to page thirty-one, and I wanted to know how it ended. And because of you, a little. Do not look so alarmed. I said, a little.')],
    safe:[l('vivienne','Then nobody need find out until after the wedding. Listen to us. A week ago, I would have been ashamed. It must be something in the water. My father always said that it was the pipes.')]}},
  end_guest:{before:[
    l('thomas','Mr Vale. They have said that his name will be on the paper. His own name, at the top. And yours at the bottom, sir. I saw you write it.'),
    l('hale','I have given Thomas his Monday, sir. We are going to see about a headstone. It wants a line adding.'),
    l('hale','Mind the step, sir. It is older than it looks.')],replies:{}},
  end_villain:{before:[
    l('vivienne','You will come at Christmas, of course. Bring something black. Somebody in this house is always in mourning, or ought to be.'),
    l('vivienne','And smile, Arthur. By the time that anybody counts the money, we shall all be family.'),
    l('james','Goodbye, Vale. I had rather hoped that you would say something.')],replies:{}},
  end_hybrid:{before:[
    l('margaret','You have been discreet, Mr Vale. I do not say kind. But discretion is what one remembers at Christmas.'),
    l('vivienne','She means thank you. It takes a translator.')],replies:{}},
  end_unresolved:{before:[
    l('lord','Another Sunday, then. I am told that there are always others. At my age, one counts them.'),
    l('hale','Your coat, sir. I have brushed it. There was nothing on it.',not(burned)),
    l('hale','Your coat, sir. I went through the grate this morning. One does sometimes find a corner. It had an A on it.',burned)],replies:{}}
};
export const SLICE_STOP='library_payoff';
