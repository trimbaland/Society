// The second story. Same house, another weekend, another guest. Original authored content; all transitions are declarative.
// Nell Farrow comes to value the house. Three people in it have each sold one of three portraits, and each believes
// that the other two are genuine. The same copy hangs in the hall, the dining room and the drawing room.
const c=(id,text,next,effects=[],requires=[],hint='')=>({id,text,next,effects,requires,hint});
const f=(id,source)=>({op:'fact',id,source});
const t=(npc,value)=>({op:'trust',npc,value});
const s=(npc,value)=>({op:'suspicion',npc,value});
const flag=id=>({op:'flag',id});
const promise=(id,status)=>({op:'promise',id,status});
const has=id=>({op:'fact',id});
const not=x=>({op:'not',condition:x});
const all=(...conditions)=>({op:'all',conditions});
const any=(...conditions)=>({op:'any',conditions});
const kept=id=>({op:'promiseIs',id,status:'kept'});
const lit=flag('fire_lit'),told=flag('told_hale');
const FIGURE='The figure has been agreed at eighty-four thousand pounds. You need only look at the house until you believe it.';

const PEOPLE={
  nell:{name:'Nell Farrow',role:'The valuer'},
  lord:{name:'Lord Ashbourne',role:'The patriarch'},
  margaret:{name:'Lady Margaret',role:'The hostess'},
  james:{name:'Captain James Ashbourne',role:'The heir'},
  vivienne:{name:'Vivienne Lang',role:'The American fiancée'},
  hale:{name:'Mrs Hale',role:'The housekeeper'},
  thomas:{name:'Thomas',role:'The footman'},
  narrator:{name:'Nell’s thoughts',role:'Private reflection'}
};
const FACTS={
  V01_FIGURE:{title:'The agreed figure',body:'The firm settled on eighty-four thousand pounds before anyone had seen the house.',kind:'Letter'},
  V02_SISTERS:{title:'Three sisters, one face',body:'Caroline, Charlotte and Augusta hang in three rooms. They are the same woman, painted three times.',kind:'Observation'},
  V03_ROBIN:{title:'The robin',body:'A robin in pencil on the back of the canvas, where nobody was meant to look. Thomas has found it on all three.',kind:'Observation'},
  V04_CAROLINE:{title:'Caroline, 1911',body:'Lord Ashbourne sold her to pay for his father’s funeral. He believes that her sisters are genuine.',kind:'Confidence'},
  V05_CHARLOTTE:{title:'Charlotte, 1916',body:'Lady Margaret sold her to buy hospital beds. She believes that her sisters are genuine.',kind:'Confidence'},
  V06_AUGUSTA:{title:'Augusta, 1919',body:'James sold her for the men of his company. He believes that her sisters are genuine.',kind:'Confidence'},
  V07_DUNMORE:{title:'The discreet man',body:'All three were bought by Mr Dunmore, of Dunmore and Pryce. He also pays your wages.',kind:'Record'},
  V08_FATHER:{title:'The copyist',body:'Edwin Farrow drew a robin on everything he made. He was your father.',kind:'Your own memory'},
  V09_POLICY:{title:'The insurance',body:'The policy was doubled in July. It pays only if everything is lost at once.',kind:'Testimony'},
  V10_NORTH:{title:'The north room',body:'Thomas has slept in the empty north wing since August. Nobody upstairs has been told.',kind:'Confidence'},
  V11_OIL:{title:'Lamp oil',body:'After midnight, James smelled of lamp oil, and advised you to come down by the front stairs.',kind:'Observation'},
  V12_MAID:{title:'The kitchen-maid',body:'A small, dirty picture from the north passage. It is a Hogarth, and it is the only real thing on the walls.',kind:'Your own judgment'},
  V13_OWNER:{title:'Whose she is',body:'The late Lord Ashbourne gave the kitchen-maid to Mrs Hale in 1899, and wrote it on the back.',kind:'Record'}
};
const PROMISES={
  figure:{title:'Lady Margaret’s arrangement',body:'Put down eighty-four thousand pounds, and have a desk with your name on the door.'},
  thomas:{title:'Thomas’s confidence',body:'Say nothing upstairs about where he sleeps.'}
};
const ENDINGS={
  honest:{title:'An Honest Figure',subtitle:'The Valuer',text:'The valuation of Ashbourne Manor runs to two pages. It names a buyer, a painter, and eleven good chairs. Dunmore and Pryce close their doors in the new year, and nobody offers you a desk. In the spring, a small firm opens in a back street off the Strand. It has your whole name over the window and, if one knows where to look, a robin.'},
  agreed:{title:'Eighty-Four Thousand',subtitle:'The Partner',text:'The figure is accepted, and so are you. The desk is walnut, and the door has your name on it. In the spring, the bank sends a man to look at what it has lent upon, and he finds three pictures of the same woman, and one signature. The signature is yours. Mr Dunmore is very sorry. He had always understood that you were the expert.'},
  quiet:{title:'A Discreet Valuation',subtitle:'The Daughter',text:'The figure is small, and it is true, as far as it goes. The house lets a wing, sells some chairs, and survives. Mr Dunmore writes to say how sensibly you have behaved. In three other drawing rooms there are three ladies in grey, with three different tempers, and you know who has been robbed of their names. You have told nobody. You have kept his note.'},
  blank:{title:'An Empty Line',subtitle:'The Visitor',text:'Your report goes in with the last line empty. By Wednesday, the firm has sent a Mr Norman, who is very sure of himself, and stays for an hour. He admires all three sisters. He puts down eighty-four thousand pounds. Nobody can say that it was your doing. You notice that nobody says so rather often.'}
};
const CHAPTERS=[
  {id:1,title:'The Inventory',time:'Friday evening'},
  {id:2,title:'Three Sisters',time:'Saturday morning'},
  {id:3,title:'The Same Hand',time:'Saturday afternoon'},
  {id:4,title:'The North Room',time:'Saturday night'},
  {id:5,title:'The Figure',time:'Sunday morning'}
];
const NODES={
  val_arrival:{chapter:1,room:'Great hall',speaker:'margaret',title:'Mr N. Farrow',description:'The household has assembled to receive a gentleman from the auctioneers. There has been a misunderstanding.',line:'Your firm wrote to us of an N. Farrow. We decided that you were a Norman. You have been put in the bachelors’ passage, Miss Farrow, and I am afraid that somebody has laid out a razor.',choices:[
    c('nell','It is Nell, Lady Margaret. I shall be careful of the razor.','val_sisters',[t('margaret',1)]),
    c('initial','The firm finds that an initial saves a great deal of correspondence.','val_sisters',[flag('said_initial')]),
    c('skirt','I believe that a chair is worth the same to either of us.','val_sisters',[s('margaret',1),t('hale',1)])
  ]},
  val_sisters:{chapter:1,room:'Great hall',speaker:'margaret',title:'Three sisters',description:'Lady Margaret pauses beneath a lady in a silver-grey gown.',line:'There were three of them. This is Caroline. Charlotte is over the dining-room fire, and Augusta is in the drawing room. Mr Romney painted them in a single summer, and is said to have been in love with each of them in turn. They were famously alike.',choices:[
    c('look','May I look at her more closely?','val_dinner',[flag('asked_look')]),
    c('purpose','May I ask what the valuation is for?','val_dinner',[flag('asked_purpose')]),
    c('alike','How alike were they?','val_dinner',[t('margaret',1)])
  ]},
  val_dinner:{chapter:1,room:'Dining room',speaker:'vivienne',title:'A parlour game',description:'Charlotte presides from above the fire. Nobody at the table is looking at her.',line:'Let us play a game. You look at a thing, Miss Farrow, and you say a number. That is right, is it not? Then do this room. What is it worth, with all of us in it?',choices:[
    c('chairs','The chairs are good. I should have to see the rest by daylight.','val_charlotte',[t('james',1)]),
    c('people','I only do furniture, Miss Lang. People do not hold their price.','val_charlotte',[t('vivienne',1)]),
    c('salt','The salt cellar is worth nine pounds. It is the only thing here that has not been moved to impress me.','val_charlotte',[t('lord',1),s('margaret',1)])
  ]},
  val_charlotte:{chapter:1,room:'Dining room',speaker:'lord',title:'The one with the temper',description:'Lord Ashbourne is looking at the picture over the fire as if it had spoken, and he had not quite caught it.',line:'I used to know which of them was which. One of them had a temper. It showed about the mouth. I look for it now, and I cannot find it.',choices:[
    c('cleaned','Has she been cleaned at all, sir? In recent years?','val_candle',[flag('asked_cleaned'),s('james',1),s('margaret',1)]),
    c('temper','Which of them had the temper?','val_candle',[t('lord',1)]),
    c('candle','It is only the candlelight. It flatters everybody equally.','val_candle',[t('margaret',1)])
  ]},
  val_candle:{chapter:1,room:'Great hall',speaker:'hale',title:'The other side of the wall',description:'Mrs Hale has a candle in case the electricity thinks better of it.',line:'Yours is the last door, miss. If you should hear anything on the other side of the wall, that is the north wing, and there is nobody in it. I am told so every quarter.',choices:[
    c('hear','What should I be likely to hear?','val_envelope',[flag('heard_cough')]),
    c('who','Who tells you so?','val_envelope',[s('james',1)]),
    c('night','Then I shall not listen. Good night, Mrs Hale.','val_envelope',[t('hale',1)])
  ]},
  val_envelope:{chapter:1,room:'Library',speaker:'narrator',title:'Instructions',description:'You have come down to the library for a better lamp. The firm’s envelope was not to be opened until you arrived.',line:`“${FIGURE}” It was signed by Mr Dunmore, with his kind regards.`,letter:FIGURE,choices:[
    c('over','Turn it over, to see whether there is any more of it.','val_morning',[f('V01_FIGURE','Mr Dunmore’s letter')]),
    c('keep','Fold it into your notebook.','val_morning',[f('V01_FIGURE','Mr Dunmore’s letter'),flag('kept_letter')]),
    c('begin','Look about the room, and begin to believe it.','val_morning',[f('V01_FIGURE','Mr Dunmore’s letter')])
  ]},
  val_morning:{chapter:2,room:'Great hall',speaker:'lord',title:'Good morning, Caroline',description:'Lord Ashbourne is standing before the portrait in his slippers. He has not heard you on the stairs.',line:'I say good morning to her every day, Miss Farrow. One ought to say it to somebody, and she is the only person in the house who does not ask me whether I have slept.',choices:[
    c('slept','And have you slept, sir?','val_ladder',[t('lord',1)]),
    c('answer','Does she ever answer?','val_ladder',[t('lord',1)]),
    c('borrow','Would you mind if I borrowed her for an hour?','val_ladder',[s('lord',1)])
  ]},
  val_ladder:{chapter:2,room:'Library',speaker:'thomas',title:'The back of the picture',description:'Thomas has carried Caroline into the library, and stood her on an easel, with her back to you.',line:'I ought not to say it, miss. I dust them on a Thursday, all three of them, and I do the backs as well, because nobody else would. There is a bird on the back. It is the same bird.',choices:[
    c('show','Show me the bird.','val_same',[f('V03_ROBIN','Thomas'),t('thomas',1)]),
    c('three','The same bird on all three? You are certain?','val_same',[f('V03_ROBIN','Thomas'),f('V02_SISTERS','Thomas'),t('thomas',1)]),
    c('framer','I expect that it is the framer’s mark. They are fanciful people.','val_same',[flag('hid_robin'),s('thomas',1)])
  ]},
  val_same:{chapter:2,room:'Drawing room',speaker:'vivienne',title:'How many do you count?',description:'Augusta hangs to the left of the fire. Miss Lang is standing beneath her, as if they were about to be introduced.',line:'I walk past that woman in the hall. I sit across from her at dinner. And then I come in here to get away from her. So tell me, Miss Farrow, as a professional. How many sisters do you count?',choices:[
    c('one','One.','val_margaret',[f('V02_SISTERS','Your own eyes'),t('vivienne',1)]),
    c('known','How long have you known?','val_margaret',[f('V02_SISTERS','Vivienne'),t('vivienne',1)]),
    c('book','Three, Miss Lang. It says so in the guidebook.','val_margaret',[s('vivienne',1)])
  ]},
  val_margaret:{chapter:2,room:'Drawing room',speaker:'margaret',title:'Charlotte',description:'Lady Margaret waits until Miss Lang’s footsteps have crossed the hall. She counts them.',line:'Charlotte went to be cleaned in the spring of 1916. She did not come back. What hangs over my dining-room fire is a very good copy, and I should be obliged if you would value it as one values a guest. By how well it behaves.',choices:[
    c('why','What did you need the money for?','val_james',[f('V05_CHARLOTTE','Lady Margaret'),t('margaret',1)]),
    c('others','And her two sisters?','val_james',[f('V05_CHARLOTTE','Lady Margaret')]),
    c('report','I shall have to put it down, Lady Margaret.','val_james',[f('V05_CHARLOTTE','Lady Margaret'),s('margaret',1)])
  ]},
  val_james:{chapter:2,room:'Great hall',speaker:'james',title:'Augusta',description:'Captain Ashbourne is waiting by the stairs, with the air of a man who has decided to be shot.',line:'Very well. It is Augusta. In 1919, I had eleven men home from my company with something missing, and a government that wished to have it in writing. So I sold my great-great-aunt. She left in a laundry van. The other two are as right as rain. You have my word.',choices:[
    c('men','What became of the eleven?','val_lord',[f('V06_AUGUSTA','James'),t('james',1)]),
    c('buyer','Who bought her?','val_lord',[f('V06_AUGUSTA','James'),flag('asked_buyer')]),
    c('van','And if the whole house were to leave in a laundry van?','val_lord',[f('V06_AUGUSTA','James'),flag('asked_whole'),s('james',1)])
  ]},
  val_lord:{chapter:3,room:'Study',speaker:'lord',title:'Caroline',description:'Lord Ashbourne has asked for you by the wrong name, and corrected himself, and closed the door.',line:'I sold Caroline in 1911, to bury my father as he expected to be buried. That is a copy, out there in the hall. I have wished it good morning for thirteen years, and she has never once been at home.',choices:[
    c('receipt','Did you keep the receipt, sir?','val_list',[f('V04_CAROLINE','Lord Ashbourne'),f('V07_DUNMORE','The receipt of 1911')]),
    c('wife','Does Lady Margaret know?','val_list',[f('V04_CAROLINE','Lord Ashbourne')]),
    c('like','What was she like, the real one?','val_list',[f('V04_CAROLINE','Lord Ashbourne'),t('lord',1)])
  ]},
  val_list:{chapter:3,room:'Study threshold',speaker:'hale',title:'Three out, three back',description:'Mrs Hale has her book with her. It would be odder to see her without it.',line:'The fourteenth of March, 1911. The ninth of May, 1916. The second of December, 1919. Three out, and three back. “To be cleaned,” it says, each time. I wrote it down as it was told to me, miss. I did not write down that I believed it.',choices:[
    c('van','Who came to collect them?','val_policy',[f('V07_DUNMORE','Mrs Hale’s book')]),
    c('never','Is there anything in the house that has never been sent to be cleaned?','val_policy',[flag('asked_never'),t('hale',1)]),
    c('tell','Did you never tell them about one another?','val_policy',[flag('asked_told')])
  ]},
  val_policy:{chapter:3,room:'Terrace',speaker:'vivienne',title:'All at once',description:'From here one can see the whole of the north wing. The blinds are down in every window but one.',line:'James asked my father’s man how long a policy has to run before it counts. He said that it was for a friend. They doubled the insurance in July, Miss Farrow, and it only pays if everything goes at once. Who would want to know a thing like that?',choices:[
    c('ask','Have you asked him?','val_father',[f('V09_POLICY','Vivienne'),t('vivienne',1)]),
    c('once','Everything at once? You are sure that is what it says?','val_father',[f('V09_POLICY','Vivienne')]),
    c('usual','People do insure houses, Miss Lang.','val_father',[])
  ]},
  val_father:{chapter:3,room:'Terrace',speaker:'vivienne',title:'The same hand',description:'She has taken a cigarette out of its case, looked at it, and put it back.',line:'Here is what I keep coming back to. Somebody stood there and painted the same woman three times over, and he painted her well. I should like to know what he was thinking about.',choices:[
    c('truth','My school fees. He was my father.','val_offer',[f('V08_FATHER','You said it aloud'),flag('told_vivienne'),t('vivienne',1)]),
    c('paid','Copyists are not paid to think.','val_offer',[f('V08_FATHER','Your own memory')]),
    c('silent','Say nothing, and look at the lake.','val_offer',[f('V08_FATHER','Your own memory')])
  ]},
  val_offer:{chapter:4,room:'Drawing room',speaker:'margaret',title:'A desk of your own',description:'Lady Margaret has had the fire made up. It is a compliment, and she would like you to notice the coal.',line:'On Monday, the bank will lend upon your figure. Without it, this house is shut by the spring, and there are eighteen people in it who never sold anything. Mr Dunmore writes that there is to be a desk for you, with your name on the door. I believe that he means all of it.',choices:[
    c('accept','Eighty-four thousand, then. It is only a number.','val_thomas',[promise('figure','kept'),t('margaret',1)]),
    c('sleep','I should like to sleep on it.','val_thomas',[]),
    c('refuse','It would be a loan upon one sister, Lady Margaret. You have not got three.','val_thomas',[flag('told_margaret'),s('margaret',1)],[has('V02_SISTERS')])
  ]},
  val_thomas:{chapter:4,room:'Library',speaker:'thomas',title:'Where there was room',description:'Thomas has brought a lamp, and stopped twice on the way to cough where he hoped that nobody would hear.',line:'I beg your pardon, miss. It is only the damp. The roof came in over the stables in August, and we were put wherever there was room. It is not known upstairs. If it were known, somebody would have to be embarrassed, and it is generally the footman who is sent away.',choices:[
    c('promise','Tell me where they have put you. I shall not say a word.','val_light',[f('V10_NORTH','Thomas, in confidence'),promise('thomas','kept'),t('thomas',1)]),
    c('where','Where have they put you, Thomas?','val_light',[f('V10_NORTH','Thomas')]),
    c('doctor','You ought to have that cough seen to.','val_light',[flag('missed_north')])
  ]},
  val_light:{chapter:4,room:'Great hall',speaker:'vivienne',title:'The ghost',description:'Miss Lang is standing on the bottom stair in her evening shoes, looking at the dark above the gallery.',line:'Do you know that we have a ghost? There is a light in the north wing, at about eleven, every night. I thought that I had better be frightened of it. But I listened at the door, and it has a cold.',choices:[
    c('cough','That is not a ghost, Miss Lang. That is Thomas.','val_oil',[f('V10_NORTH','The cough in the north wing'),t('vivienne',1)],[not(has('V10_NORTH'))]),
    c('leave','I should let it sleep, whoever it is.','val_oil',[t('vivienne',1)],[has('V10_NORTH')]),
    c('told','Have you told the Captain about the light?','val_oil',[flag('asked_light')]),
    c('ghosts','I do not value ghosts. They are always overinsured.','val_oil',[])
  ]},
  val_oil:{chapter:4,room:'Great hall',speaker:'james',title:'The front stairs',description:'It is past midnight. Captain Ashbourne is fully dressed, and is being very kind to you.',line:'Are you a sound sleeper, Miss Farrow? If there should be any sort of noise tonight, come down by the front stairs. Do not stop for your things. I should hate to think that you had stopped for your things.',choices:[
    c('word','I gave my word not to tell you this. Thomas sleeps in the north room.','val_stopped',[f('V11_OIL','Your own nose'),promise('thomas','broken'),flag('fire_stopped'),t('james',1)],[has('V10_NORTH'),kept('thomas')]),
    c('north','Thomas sleeps in the north room, Captain.','val_stopped',[f('V11_OIL','Your own nose'),flag('fire_stopped'),t('james',1)],[has('V10_NORTH'),not(kept('thomas'))]),
    c('policy','It only pays if everything goes at once, I believe.','val_fire',[f('V11_OIL','Your own nose'),flag('fire_lit'),flag('warned_james')],[has('V09_POLICY')]),
    c('dressed','You are dressed to go out, Captain.','val_fire',[f('V11_OIL','Your own nose'),flag('fire_lit'),s('james',1)]),
    c('night','Good night, Captain.','val_fire',[f('V11_OIL','Your own nose'),flag('fire_lit')])
  ]},
  val_stopped:{chapter:4,room:'Great hall',speaker:'james',title:'The list',description:'He takes a folded paper out of his pocket, and then does not seem to know what it is for.',line:'I made a list. My mother, my father, Vivienne, you, Mrs Hale, and the two girls at the top. I put Thomas over the stables. I went round twice with a candle, counting beds, so that nobody should be hurt. How long has he been in there?',choices:[
    c('august','Since August. The roof came in, and nobody liked to tell you.','val_maid',[t('james',1)]),
    c('beds','You counted the beds that you knew about.','val_maid',[s('james',1)]),
    c('matches','Give me the matches, Captain.','val_maid',[t('james',1)])
  ]},
  val_fire:{chapter:4,room:'Great hall',speaker:'thomas',title:'Ten past three',description:'The front door is standing open to let the smoke out. Thomas has a blanket round him, and is trying to stand to attention in it.',line:'I am quite all right, miss. It was only the passage, and one curtain, and my other boots. I did stop for the picture. I know that one ought not to. But she hangs just outside my door, and nobody had put her on a list.',choices:[
    c('boots','Sit down, Thomas. Nobody is going to ring for you.','val_maid',[f('V10_NORTH','The fire'),t('thomas',1)]),
    c('started','How did it start, Captain?','val_maid',[f('V10_NORTH','The fire'),s('james',1)]),
    c('picture','May I see what you saved?','val_maid',[f('V10_NORTH','The fire'),flag('asked_picture'),t('thomas',1)])
  ]},
  val_maid:{chapter:4,room:'Library',speaker:'hale',title:'A kitchen-maid, by nobody',description:'Mrs Hale has stood a small picture on the easel, facing away from you, and turned the lamp up. She does not generally waste a lamp.',line:'She hung in the north passage, because nobody would have her in the south one. A kitchen-maid, by nobody. His late lordship gave her to me in 1899. He said that she had a look of me, and that I was not to take it for a compliment.',choices:[
    c('tell','I think that you had better sit down, Mrs Hale. She is a Hogarth.','val_desk',[f('V12_MAID','Your own eyes'),f('V13_OWNER','Mrs Hale'),flag('told_hale'),t('hale',1)]),
    c('writing','Did he put that in writing?','val_desk',[f('V12_MAID','Your own eyes'),f('V13_OWNER','The back of the picture')]),
    c('pleasant','She is a pleasant little thing. I should keep her out of the damp.','val_desk',[f('V12_MAID','Your own eyes'),flag('hid_maid')])
  ]},
  val_desk:{chapter:4,room:'Library',speaker:'narrator',title:'The line for the artist',description:'It is almost four. You have the desk, the lamp, and the firm’s printed form.',line:'By the time that the lamp went down, there were two things on my paper. One of them was eighty-four thousand pounds. The other was a robin. I could not remember having drawn it.',choices:[
    c('name','Write your father’s name, and look at it.','val_dawn',[flag('wrote_name')]),
    c('blank','Leave the line for the artist empty.','val_dawn',[]),
    c('tear','Tear off the robin, and keep the rest.','val_dawn',[flag('tore_robin')])
  ]},
  val_dawn:{chapter:5,room:'Terrace',speaker:'james',title:'Something one could put down',description:'Captain Ashbourne has been out here since it was light, looking up at the north wing.',line:'Everybody will suppose that I wanted the money. I wanted it to be over. I thought that a house was a thing that one could put down. And then I stood in that passage with a match, and all that I could think was that somebody had dusted it.',choices:[
    c('yourself','Tell them yourself, Captain. Before I do.','val_tuesday',[flag('james_will_tell')]),
    c('eleven','You looked after eleven men. You had only forgotten that there was a twelfth.','val_tuesday',[t('james',1)],[has('V06_AUGUSTA')]),
    c('aloud','You can put it down. You have only to say so aloud.','val_tuesday',[t('james',1)])
  ]},
  val_tuesday:{chapter:5,room:'Great hall',speaker:'hale',title:'What leaves the house',description:'Mrs Hale is in her outdoor coat. She is not going anywhere. She says that she wished to see how it felt.',line:'For twenty-six years, I have written down everything that leaves this house, Miss Farrow. I have never yet been asked what I should like to take.',choices:[
    c('confess','I ought to have told you last night. Your kitchen-maid is a Hogarth.','val_gather',[flag('told_hale'),f('V13_OWNER','Mrs Hale'),t('hale',1)],[not(told)]),
    c('yours','She is yours, Mrs Hale. You need not lend her to them.','val_gather',[t('hale',1)],[told]),
    c('ask','What would you like to take?','val_gather',[t('hale',1)]),
    c('roof','She would pay for a good deal of roof.','val_gather',[s('hale',1)],[told])
  ]},
  val_gather:{chapter:5,room:'Drawing room',speaker:'margaret',title:'One each',description:'The family has come back from church early. Everyone appears to have something to say, and to wish that somebody else would begin.',line:'Thirteen years. We have each been so very careful not to look at her, for fear of hurting one another. Miss Farrow, is there anything at all in this house that is what it says it is?',choices:[
    c('hale','Your housekeeper, Lady Margaret.','val_figure',[t('hale',1)]),
    c('maid','One picture. It does not belong to you.','val_figure',[flag('told_house'),t('hale',1)],[told,has('V13_OWNER')]),
    c('chairs','The chairs are good. I did say so on Friday.','val_figure',[t('james',1)])
  ]},
  val_figure:{chapter:5,room:'Drawing room',speaker:'lord',title:'What are we worth?',description:'The form is on the table. The motor is at the door. There is one line left to fill in.',line:'Well, Miss Farrow. You have your pen, and it is very nearly eleven. What are we worth?',choices:[
    c('honest','Very little. I shall put down who bought them, and who painted them. He was my father.','end_val_honest',[flag('named_father')],[has('V07_DUNMORE'),any(has('V02_SISTERS'),has('V03_ROBIN'))]),
    c('agreed','Eighty-four thousand pounds.','end_val_agreed',[flag('signed_figure')],[kept('figure')]),
    c('quiet','Very little, I am afraid. The pictures are copies. I could not say by whom.','end_val_quiet',[flag('hid_father')],[any(has('V02_SISTERS'),has('V03_ROBIN'),has('V05_CHARLOTTE'))]),
    c('blank','I had rather not say. I shall leave the line empty.','end_val_blank',[])
  ]},
  end_val_honest:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'honest',title:ENDINGS.honest.title,description:'The departure',line:ENDINGS.honest.text,choices:[]},
  end_val_agreed:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'agreed',title:ENDINGS.agreed.title,description:'The departure',line:ENDINGS.agreed.text,choices:[]},
  end_val_quiet:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'quiet',title:ENDINGS.quiet.title,description:'The departure',line:ENDINGS.quiet.text,choices:[]},
  end_val_blank:{chapter:5,room:'Vestibule',speaker:'narrator',ending:'blank',title:ENDINGS.blank.title,description:'The departure',line:ENDINGS.blank.text,choices:[]}
};
const l=(who,text,when)=>when?{who,text,when}:{who,text};
const SCRIPT={
  val_arrival:{before:[
    l('hale','The gentleman from the auctioneers, my lady.'),
    l('margaret','Thank you, Mrs Hale. I do not see a gentleman.'),
    l('hale','No, my lady. I thought that you would rather discover it for yourself.')],replies:{
    nell:[l('margaret','How sensible. Thomas, Miss Farrow’s case. And you may take away the shaving water.')],
    initial:[l('margaret','I am sure that it does. I have often thought that half the letters in England would never be answered, if one knew who had written them.')],
    skirt:[l('margaret','I dare say. It is only that one likes to know which of you to ask to carry it.'),l('hale','I shall have the razor removed, miss.')]}},
  val_sisters:{before:[
    l('margaret','My husband’s father is all over the house, I am afraid. He had himself copied, four times. He found it cheaper than sitting.'),
    l('narrator','I had been told about the Ashbourne sisters. In our trade, one is told about them as other children are told about the sea.')],replies:{
    look:[l('margaret','By all means. Tomorrow. She is at her best at ten o’clock, and so, I find, are most people.')],
    purpose:[l('margaret','The bank. One tells the bank what one has, and the bank tells one what one may keep. It is quite like being married.')],
    alike:[l('margaret','Their own mother dressed them in different ribbons. One gathers that it was not always enough.')]}},
  val_dinner:{before:[
    l('james','I ought to warn you, Miss Farrow. We are all on our best behaviour. It is generally over by the fish.'),
    l('lord','We had a fellow here in the summer who counted things. I liked him. What do you count?'),
    l('narrator','I said that I counted everything, and that I tried not to do it at table.')],replies:{
    chairs:[l('james','There you are, Mother. Three hundred years of Ashbournes, and we shall be remembered for our chairs.')],
    people:[l('vivienne','Oh, I like her. Do not try to tell that to my father, Miss Farrow. He has me down in the books at cost.')],
    salt:[l('lord','Nine pounds. There. That is the first plain answer that I have had at this table since the old King died.'),l('margaret','It was my mother’s, Miss Farrow. But I expect that you allowed for that.')]}},
  val_charlotte:{before:[
    l('vivienne','You are all very quiet about the lady over the fire. I always feel that she would like to be asked something.'),
    l('margaret','That is Charlotte, my dear. She has never needed to be asked.')],replies:{
    cleaned:[l('narrator','Three people put down their forks. I have dined in a great many houses, and I had never known the word “cleaned” to have that effect.'),l('james','I say. Is there any more of that sauce?')],
    temper:[l('lord','Charlotte. Or it may have been Augusta. She threw an inkwell at a bishop. I used to be able to see it in her face.')],
    candle:[l('margaret','Precisely so. It is why we have never put the electricity in here.'),l('lord','No. It is not the candles. But thank you.')]}},
  val_candle:{before:[
    l('hale','I have moved you, miss, out of the bachelors’ passage. You will be quieter. Or you ought to be.')],replies:{
    hear:[l('hale','Coughing, I should think, miss. Old houses do.')],
    who:[l('hale','The Captain, miss. He signs for the coals. There has been no coal for the north wing since the old King’s funeral. I could show you the page.')],
    night:[l('hale','Good night, miss. I should not listen either. But then, I do not sleep on that side.')]}},
  val_envelope:{before:[
    l('narrator','There was an envelope from the firm in my case. “Not to be opened until you have been shown the house.” I had been shown the house.')],replies:{
    over:[l('narrator','There was. He had written on the back, very small, “I should not trouble the family with questions.” It is a curious thing to tell somebody whose whole employment is to ask them.')],
    keep:[l('narrator','I have been given a great many figures in my life. It was the first time that I had been given one before the furniture.')],
    begin:[l('narrator','I tried. I stood in that beautiful room, and I looked at eighty-four thousand pounds as hard as I could. It would not come into focus.')]}},
  val_morning:{before:[
    l('lord','Good morning, my dear. You are looking very well. Rather flat, but very well.'),
    l('lord','Ah. Not you, Miss Farrow. Though I am sure that you are too.')],replies:{
    slept:[l('lord','Like a child, thank you. I woke every two hours, and wondered where everybody was.')],
    answer:[l('lord','She used to. Not aloud, you understand. She had a way of appearing to be about to. I cannot say just when she stopped.')],
    borrow:[l('lord','Borrow her. Yes. People do. Only do bring her back. I should not know whom to talk to.')]}},
  val_ladder:{before:[
    l('thomas','I have brought her in here, miss, for the light. Mrs Hale said that I was to help you with the lifting.'),
    l('thomas','She is not heavy. None of them is. You would think that they would be, wouldn’t you, for what they are.')],replies:{
    show:[l('thomas','There, miss. In the corner of the stretcher.'),l('narrator','It was a robin, drawn in pencil, no bigger than a thumbnail. It had its head on one side. I had seen that robin before. I told Thomas that the light was poor. It was ten o’clock in the morning, and the light was excellent.')],
    three:[l('thomas','I am certain, miss. I have known those three backs for two years. It is only the fronts that I am not supposed to have an opinion on.'),l('narrator','A robin, in pencil, with its head on one side. I asked him to turn her round again, and he was kind enough not to look at me while he did it.')],
    framer:[l('thomas','Yes, miss. I expect that is what it is.'),l('narrator','He had a way of agreeing with one that made one want to go back and begin again.')]}},
  val_same:{before:[
    l('vivienne','Shut the door, would you? I am about to be vulgar about art.')],replies:{
    one:[l('vivienne','Thank you. I said so to James, and he turned the colour of a candle, and took me to look at a horse.'),l('narrator','The tilt of the head was the same, and the fold at the elbow, and the tear in the lace. Somebody had been paid for three sisters, and had sent them one. In thirteen years, nobody had looked up.')],
    known:[l('vivienne','Since my very first dinner. My aunt in Chicago has the real Charlotte, over her piano. She paid eleven thousand pounds for her. I have been waiting for three months for somebody to mention it.'),l('narrator','So there were three sisters in the world, and one of them, over and over again, in this house.')],
    book:[l('vivienne','The guidebook. All right. You go on reading, honey. I will be in here with Augusta, or whoever she is.')]}},
  val_margaret:{before:[
    l('margaret','You asked at dinner whether something had been cleaned. It was a perfectly civil question. I did not sleep.',flag('asked_cleaned')),
    l('margaret','You look at things for rather a long time, Miss Farrow. I noticed it at dinner. I did not sleep.',not(flag('asked_cleaned')))],replies:{
    why:[l('margaret','Beds. There were two hundred men in this house, and we had ninety beds. One begins by selling what is one’s own. I have always been rather proud that I began there. It is a pity about where one goes on to.')],
    others:[l('margaret','Oh, Caroline and Augusta are perfectly sound, thank heaven. It would kill my husband. He says good morning to Caroline. You are not to breathe a word to him.')],
    report:[l('margaret','Then put it down kindly. There is always a kind way to put a thing. I have run this house on very little else.')]}},
  val_james:{before:[
    l('james','I saw Thomas carrying a picture about, and I saw your face, and I went for a long ride. It has not helped.')],replies:{
    men:[l('james','Nine of them are living. Four of them have shops. One is a bishop’s gardener, with one arm, and he writes to me at Christmas about the roses. She was worth it. I never could tell her from the others, to be honest with you.')],
    buyer:[l('james','A discreet man in St James’s. He came to me. I never did learn how he knew. He had a card with no address on it, and he said how sorry he was about the war.')],
    van:[l('james','Then I should hold the horses. No. That was a joke, Miss Farrow. You might look a little less as though you were writing it down.')]}},
  val_lord:{before:[
    l('lord','Do sit. That is a good chair. You may put that in your book. I do not think that anybody has sold it.')],replies:{
    receipt:[l('lord','The second drawer. I keep everything that I am ashamed of in the second drawer. You will have to give it a pull.'),l('narrator','It was good cream paper. “Dunmore and Pryce, St James’s.” I knew the heading before I had unfolded it. I have it at the top of my wages.')],
    wife:[l('lord','Margaret? Good God, no. She thinks the world of those pictures. The other two are quite genuine, you know. I have always been so thankful that I left her those.')],
    like:[l('lord','Cross. She looked as if she had been kept waiting. One felt that one ought to stand up straighter. This one only looks as though she had been told to sit still.')]}},
  val_list:{before:[
    l('hale','He has told you about Caroline, miss. He tells everybody, one at a time, and asks them not to mention it. There are nine of us now, below stairs.')],replies:{
    van:[l('hale','A plain van, with a gentleman in it. He was particular about the frames. I asked him for a name, and he was foolish enough to give me the right one. Dunmore. It is here, three times over.'),l('narrator','I had worked for him for six years. I had thought that he was a careful man. He had been, with everybody except the housekeeper.')],
    never:[l('hale','One, miss. Nobody ever thought that she was worth the soap. She is mine, as it happens.')],
    tell:[l('hale','Each of them has begged me not to upset the other two, miss. I have been asked three times over to keep one secret. It did not seem my place to tell them that they could share it.')]}},
  val_policy:{before:[
    l('vivienne','My father taught me one thing about houses. If you think that it is hollow, knock.')],replies:{
    ask:[l('vivienne','I asked him what he was thinking about, and he said, rain. He said that he hoped there was not going to be any. Now, what sort of an Englishman says that?')],
    once:[l('vivienne','I read things, Miss Farrow. It is a terrible habit in a bride. If they lose a room, then they get a letter. If they lose the house, then they get eighty-four thousand pounds. They only want somebody respectable to say that it was worth it.')],
    usual:[l('vivienne','They do. They do not usually ask which way the wind blows.')]}},
  val_father:{before:[
    l('vivienne','Aren’t you cold? You have the look of a person who is adding something up.')],replies:{
    truth:[l('vivienne','Oh, honey. And they sent you?'),l('narrator','He put a robin on everything. It was on the paper round my sandwiches. He told me that he restored old pictures for a kind gentleman, and I believe that he believed it. He died in April. Mr Dunmore came to the funeral, and offered me a rise.'),l('narrator','He had not sent me here because I was good. He had sent me because I was safe.')],
    paid:[l('vivienne','Well, this one did. You can see it. He got bored with the sleeves by the third one, but he was always careful of her hands.'),l('narrator','That was true. He was careful of everybody’s hands. There was a robin on the paper round my sandwiches, every day until I was fifteen. Mr Dunmore had not sent me here because I was good. He had sent me because I was safe.')],
    silent:[l('narrator','He put a robin on everything. It was on the paper round my sandwiches, every day until I was fifteen. I had thought that it was only for me.'),l('narrator','Mr Dunmore had known my father for twenty years. He had not sent me here because I was good. He had sent me because I was safe.')]}},
  val_offer:{before:[
    l('margaret','Come and be warm. I have been thinking about you, Miss Farrow. It must be so tiring to be right all day.')],replies:{
    accept:[l('margaret','There. It is astonishing how small it becomes when somebody has said it. I shall tell Mrs Hale that you are to have the good marmalade.')],
    sleep:[l('margaret','Of course. People do. I only find that a thing generally looks the same in the morning, and that one has lost the night.')],
    refuse:[l('margaret','I do not understand you. Charlotte is a copy. I told you so myself. The others are…'),l('narrator','She turned to look at Augusta. I watched her begin to see it, and I watched her decide not to. It took no longer than drawing a curtain.'),l('margaret','I think that you must be very tired, my dear.')]}},
  val_thomas:{before:[
    l('thomas','I saw that you were still working, miss. I thought that you would want the other lamp.')],replies:{
    promise:[l('thomas','The north room, miss. At the end of the passage. It has a beautiful ceiling. I lie there and look at it. There is a picture outside my door, a kitchen-maid, and she is company. She looks as though she has heard the bell, and is thinking about it.')],
    where:[l('thomas','In the north wing, miss. The end room. I had rather that you did not mention it. But I cannot very well ask you to promise.')],
    doctor:[l('thomas','Yes, miss. There are a number of things that I ought to have seen to.')]}},
  val_light:{before:[
    l('vivienne','Oh, good. Somebody else who does not go to bed. I was starting to think that it was only me and the portraits.')],replies:{
    cough:[l('vivienne','Thomas? Our Thomas? In that ice house? Does James know that? No. No, of course he does not. Nobody in this family ever knows where anybody is.')],
    leave:[l('vivienne','You know who it is. All right. I will not ask. I am learning how you people do it.')],
    told:[l('vivienne','I told him this evening. He said that it would be the moon. He said it before I had finished the sentence.')],
    ghosts:[l('vivienne','That is funny. That is very nearly what the insurance man said.')]}},
  val_oil:{before:[
    l('james','Still up? You are as bad as the rest of us.'),
    l('narrator','He smelled of lamp oil. There had not been an oil lamp upstairs in that house since 1909.')],replies:{
    word:[l('james','No. He is over the stables.'),l('narrator','I said that there was no roof over the stables. I watched him understand it. I have never seen a man’s face go out like that, all at once, like a window.')],
    north:[l('james','No. He is over the stables.'),l('narrator','I said that there was no roof over the stables. I watched him understand it. I have never seen a man’s face go out like that, all at once, like a window.')],
    policy:[l('james','You have been talking to Vivienne. There is nobody in the north wing, Miss Farrow. I have been round it twice, with a list. Go to bed. I promise you that nobody is going to be hurt.')],
    dressed:[l('james','Am I? So I am. I thought that I might walk down as far as the lake. One does not sleep, and one may as well not sleep standing up.')],
    night:[l('james','Good night. The front stairs. You will remember that?')]}},
  val_stopped:{before:[
    l('james','I would have rung the bell myself. I should like you to know that. I would have rung it before there was so much as a spark on the main roof.')],replies:{
    august:[l('james','They did not like to tell me. No. I expect that I should have been charming about it, and done nothing. God. He brings me my shaving water.')],
    beds:[l('james','Yes. That is what they ought to put over the door, is it not? In Latin.')],
    matches:[l('james','Here. There are only three left. I kept dropping them. I ought to have known then that I was not going to be any good at it.')]}},
  val_fire:{before:[
    l('narrator','I had gone to bed in my clothes. I told myself that it was because of the cold.',flag('warned_james')),
    l('narrator','I remembered about the front stairs. It was only when I was halfway down them that I understood why.',not(flag('warned_james'))),
    l('hale','It is out, miss. The girls had it out with the bath water. They have been carrying water up those stairs all their lives. It was the first time that there had been any hurry.'),
    l('james','I had a list. I went round twice, counting the beds. He was not on it. Nobody told me that there was one more.')],replies:{
    boots:[l('thomas','No, miss. Thank you, miss. I do not think that I know how.'),l('james','Sit down. There is a chair. Take it, man. For God’s sake.')],
    started:[l('james','I started it.'),l('hale','The Captain means that it was the wiring, miss. We will all know what the Captain means in the morning.')],
    picture:[l('thomas','She is only a kitchen-maid, miss. She has been very good company. I could not leave her to it.')]}},
  val_maid:{before:[
    l('hale','You had better see this, miss. Thomas brought it out under his blanket, and it wants to be somewhere dry.',lit),
    l('hale','The Captain has gone to bed, miss. I have locked his door, and he thanked me. And since nobody is asleep, and since you are valuing things, I thought that you might do this one.',flag('fire_stopped')),
    l('narrator','I went round to look. It was a girl of about sixteen, in a cap. She was not pretty, and she had not been told to smile. Somebody had looked at her for a long time, and had liked her, and had not wanted anything.')],replies:{
    tell:[l('hale','I do not sit in here, miss.'),l('narrator','I told her that there was a picture in the National Gallery, of six servants, by the same hand. He had painted the people who worked for him, because he was fond of them. I said four thousand pounds. I said that it might very well be six.'),l('hale','I believe that I will sit down, after all.')],
    writing:[l('hale','He did, miss. There, on the back. I asked him to. I had only been here a year, but I had already learned that much about the family.'),l('narrator','“E. Hale, her property. 1899.” There was no robin. I looked twice. I ought to have told her what she had. I said that it was late.')],
    pleasant:[l('hale','Yes, miss. That is what I have always thought.'),l('narrator','I had been in the house for a day and a half. It was surprising how quickly one picked up the manner.')]}},
  val_desk:{before:[
    l('narrator','The form has a line for the object, and a line for the date, and a line for the artist, if known. I had never before thought of it as an accusation.')],replies:{
    name:[l('narrator','Edwin Farrow. He never once signed anything. I had supposed that it was modesty.')],
    blank:[l('narrator','“If known.” It is a very well-mannered form. It leaves one all the room in the world.')],
    tear:[l('narrator','It left a hole in the corner of the page, about the size of a bird. I found that I kept looking at it.')]}},
  val_dawn:{before:[
    l('james','One window. Thirty rooms, a can of oil and a west wind, and all that I managed was one window. I was never any use at practical things.',lit),
    l('james','Not a mark on it. You would think that nothing had happened. That is what it does, you know, this house. It looks as though nothing had happened.',flag('fire_stopped'))],replies:{
    yourself:[l('james','Yes. I was rather hoping that you would be a coward about it. It would have been such a comfort.')],
    eleven:[l('james','The twelfth. Yes. He was the only one of them that I saw every day.')],
    aloud:[l('james','Aloud. We do not do things aloud here, Miss Farrow. But I suppose that there must have been a first time for the chairs.')]}},
  val_tuesday:{before:[
    l('hale','I did not sleep, miss. I sat in my own kitchen with four thousand pounds, and neither of us knew what to say.',told),
    l('hale','You did not sleep either, miss. I can always tell. People who have not slept are so careful with the doors.',not(told))],replies:{
    confess:[l('hale','Is she? Well. I thought that somebody must have meant her.'),l('narrator','I told her what it was worth. She asked me to say it again, and then she took off her hat, and put it on again, a little straighter.')],
    yours:[l('hale','No, miss. I have been trying that sentence over. It is a very short one. I cannot think why it should be so hard to get to the end of it.')],
    ask:[l('hale','A Tuesday, miss. I let one go by, once. I should like a whole one, with nothing in it.')],
    roof:[l('hale','She would, miss. I thought of that before you did. And then I thought about whose roof it is.')]}},
  val_gather:{before:[
    l('margaret','Henry, before Miss Farrow begins. There is something that I ought to have told you in 1916. It is about Charlotte.'),
    l('lord','Charlotte? No, no, my dear. It is about Caroline.'),
    l('james','Oh, Lord. It is about Augusta.'),
    l('narrator','There was a silence. And then, for the first time in thirteen years, three people looked up at the same picture.'),
    l('vivienne','So there were three sisters, and you sold one each. And did nobody think that it was odd, when they all came home as the same girl?'),
    l('narrator','It was Lord Ashbourne who began to laugh. I do not believe that any of them had heard it for some time. Lady Margaret looked at him as if somebody she knew had come in from the garden.')],replies:{
    hale:[l('margaret','Yes. I believe that is so. I do not know that I have ever mentioned it to her.'),l('thomas','She is listening at the door, my lady. She generally does.')],
    maid:[l('margaret','Not belong to us? My dear girl, everything in this house belongs to us. That has always been the difficulty.'),l('vivienne','It is Mrs Hale’s. It is on the back. I read things, Margaret. I did warn you.')],
    chairs:[l('james','You did. I think that we ought to have the chairs painted. One at a time. By somebody who can tell them apart.')]}},
  val_figure:{before:[
    l('james','There is another thing. I tried to burn the house down last night. I am so sorry. I should have said so before the coffee.'),
    l('lord','Did you? I once thought of it myself. In 1911. It was raining.'),
    l('thomas','Mr Dunmore is on the telephone, my lord. He would like to know whether Miss Farrow has arrived at the figure.')],replies:{
    honest:[l('lord','You need not have told us that last part, you know. We should never have found it out.'),l('narrator','I said that I did know. I said that it was how I could tell that it was worth something.'),l('thomas','What was his name, miss? If you do not mind. Somebody ought to say it.'),l('narrator','Edwin Farrow. I wrote it out in full, on the line for the artist, and I drew the robin next to it.')],
    agreed:[l('margaret','Thank you, my dear. You will not regret it. One gets used to the feeling, and then one day one finds that it has gone.'),l('lord','Eighty-four thousand. Fancy. And I had thought that we were going to be honest this morning. It did feel so pleasant.')],
    quiet:[l('lord','Copies. Yes. And you could not say by whom. No. One often cannot.'),l('vivienne','I could have sworn that you had somebody in mind.',flag('told_vivienne')),l('narrator','I wrote the word “unknown”. It looks very well in a good hand. He had taught me mine.')],
    blank:[l('lord','An empty line. Well. It is at least a true likeness.'),l('thomas','I shall bring your case down, miss.')]}},
  end_val_honest:{before:[
    l('thomas','I have a room on the south side now, miss, with a fire in it. The Captain carried up the coals himself. He got it all over the stairs.'),
    l('hale','I am going up to London on Tuesday, miss. I shall have her under my arm. I have written it in the book. One kitchen-maid, out. I have not put when we shall be back.',told),
    l('hale','A Hogarth, miss? And you have waited to tell me until the motor was at the door. I ought to be cross with you. I find that I have not the time. I have a train to look up.',not(told))],replies:{}},
  end_val_agreed:{before:[
    l('margaret','You must come to us at Christmas, Miss Farrow. We shall have the sisters cleaned.'),
    l('hale','I have put it in the book, miss. “One valuer, out.” I like to be able to say what we had.')],replies:{}},
  end_val_quiet:{before:[
    l('vivienne','You are a very nice girl, and you would make a very good Ashbourne. I do not mean that kindly.'),
    l('hale','I shall see that the kitchen-maid is kept dry, miss. I may take her to London, one of these days. I should want to ask somebody who would tell me everything.',told),
    l('hale','Her ladyship has asked for my kitchen-maid, miss, for the box room. She has offered me four pounds. Is that fair, would you say? No. Do not trouble. I can see that you had rather not.',not(told))],replies:{}},
  end_val_blank:{before:[
    l('lord','Goodbye, Miss Farrow. Do say goodbye to Caroline. She will not mind that it is not her.'),
    l('hale','Mind the step, miss. People do tend to look back, just there.')],replies:{}}
};
const lead=(chapter,knows)=>({1:'Learn the house, and what the firm expects of you.',
  2:knows('V02_SISTERS')?'Find out who sold the sisters, and who bought them.':'Look properly at the three sisters.',
  3:knows('V07_DUNMORE')?'Ask why the figure matters so much, and to whom.':'Find out who bought the pictures.',
  4:knows('V10_NORTH')?'Somebody is asleep where nobody is meant to be.':'Find out who is in the north wing.',
  5:'Decide what to put on the last line.'}[chapter]);
export const VALUATION={id:'valuation',version:'1.0.0',name:'The Valuation',season:'Early autumn, 1924',
  tagline:'Everything in the house has a price. Almost none of it is real.',player:'nell',start:'val_arrival',custody:{},
  about:'A young valuer is sent to put a figure on Ashbourne Manor. The figure has already been decided. Three people in the house are each keeping the same secret from the other two.',
  letter:{node:'val_envelope',quote:FIGURE,note:'On the firm’s own paper. It was written before anybody had seen the house.'},
  resume:'Continue the valuation',PEOPLE,FACTS,PROMISES,NODES,ENDINGS,SCRIPT,CHAPTERS,lead};
