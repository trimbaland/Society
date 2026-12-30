// The third story. Same house, another weekend, another guest. Original authored content; all transitions are declarative.
// Olivant Tremble sells parlour murders by post, and has never been to Ashbourne. Every door in it is where the plan in the
// box says it is, because the plan was learned from Miss Bell, who is Lord Ashbourne's sister, and is supposed to be dead.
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
const proof=any(has('O05_TRUNK'),has('O09_TIN'));
const CONFESSION='On the second of November, 1889, I took her down to the lake, and I came back alone.';

const PEOPLE={
  olivant:{name:'Olivant Tremble',role:'The entertainment'},
  lord:{name:'Lord Ashbourne',role:'The patriarch'},
  margaret:{name:'Lady Margaret',role:'The hostess'},
  james:{name:'Captain James Ashbourne',role:'The heir'},
  vivienne:{name:'Vivienne Lang',role:'The American fiancée'},
  hale:{name:'Mrs Hale',role:'The housekeeper'},
  thomas:{name:'Thomas',role:'The footman'},
  narrator:{name:'Olivant’s thoughts',role:'Private reflection'}
};
const FACTS={
  O01_EIGHT:{title:'The eighth envelope',body:'You posted seven parts. An eighth was on the tray, addressed “To whoever did it”. It holds a confession.',kind:'Letter'},
  O02_HOUSE:{title:'The house in the box',body:'You have never been to Ashbourne. The plan that you drew for your game is a plan of it, as it was some thirty-five years ago.',kind:'Observation'},
  O03_HAND:{title:'Whose hand it is',body:'Lord Ashbourne wrote the eighth part himself, and asked Thomas not to say so.',kind:'Testimony'},
  O04_STONE:{title:'The stone in the church',body:'Beatrice Ashbourne, taken by the water in 1889, aged nineteen. They never found her.',kind:'Record'},
  O05_TRUNK:{title:'One trunk, to the station',body:'The old housekeeper’s book sends a trunk to the station on the very day that Beatrice is said to have drowned.',kind:'Record'},
  O06_PLAN:{title:'Who sent for you',body:'Vivienne bought your game in a shop, unfolded the plan, and knew the house. She had Lady Margaret engage you.',kind:'Confidence'},
  O07_LAKE:{title:'What he remembers',body:'Lord Ashbourne remembers a boat, his sister, and rowing home without her. He has concluded that he drowned her.',kind:'Confidence'},
  O08_BELL:{title:'Miss Bell',body:'The lady who taught you to draw also taught you this house, one room at a time. She is Beatrice Ashbourne, and she is alive.',kind:'Your own memory'},
  O09_TIN:{title:'The peppermint tin',body:'Hidden behind the sermons, a note in Lord Ashbourne’s hand: “Boat at six. The road is clear. Do not bring the hat. H.”',kind:'Record'},
  O10_LETTER:{title:'The letter of 1911',body:'Beatrice wrote to her brother when their father died. Lady Margaret read the letter, and never gave it to him.',kind:'Record / testimony'},
  O11_SHARE:{title:'Twelve thousand pounds',body:'Beatrice’s share came to the house when she was given up for dead. It has been spent on the roof.',kind:'Confidence'},
  O12_DOCTOR:{title:'The man on Monday',body:'James believes that the confession is true. He has engaged a doctor to certify his father before anybody else can hear it.',kind:'Confidence'}
};
const PROMISES={
  bell:{title:'Miss Bell’s condition',body:'If you should ever find the house, do not tell them where she is.'},
  accident:{title:'Lady Margaret’s solution',body:'Let the game end with an accident, and nobody to blame.'}
};
const ENDINGS={
  solution:{title:'The Solution',subtitle:'The Witness',text:'It takes four minutes to say, and it costs the house twelve thousand pounds. You have broken the only promise that Miss Bell ever asked of you. On Tuesday, there is a telegram for Lord Ashbourne. It says, “Kept the hat. Is the boat sound? Bee.” He reads it every morning, and every morning it is news.'},
  thursday:{title:'Every Thursday',subtitle:'The Correspondent',text:'You tell him by the water, where nobody else can hear. He is happy until Tuesday, and then he has forgotten. So you write to him. You write every Thursday, and you begin at the beginning, and she always gets away. Miss Bell has read the first of the letters. She has corrected the drawing of the boat.'},
  accident:{title:'An Accident',subtitle:'The Entertainer',text:'You are very good at endings. You give him a sudden wind, and a brave young man, and nobody to blame. He weeps, and thanks you, and sleeps. The cheque is generous, and you are engaged for next year. On Monday, there is a drawing lesson. Miss Bell asks where you have been, and you tell her that you went to the sea.'},
  envelope:{title:'The Eighth Envelope',subtitle:'The Author',text:'He says it in church, in a clear voice, and everybody is very kind. The doctor comes a day early. The study is locked, and a nurse is engaged who does not care for stories. Your game sells rather well that Christmas. Nobody who buys it ever asks why there is an extra envelope in the box, with nothing written on it.'}
};
const CHAPTERS=[
  {id:1,title:'The Cast',time:'Friday, Hallowe’en'},
  {id:2,title:'The Eighth Part',time:'Saturday morning'},
  {id:3,title:'The House You Drew',time:'Saturday afternoon'},
  {id:4,title:'The Performance',time:'Saturday night'},
  {id:5,title:'All Souls',time:'Sunday morning'}
];
const NODES={
  ent_arrival:{chapter:1,room:'Great hall',speaker:'margaret',title:'The entertainment',description:'Lady Margaret is receiving the person who has come to arrange a murder.',line:'You will want to be shown the library, Mr Tremble. People generally lose their way. We found a curate in the linen cupboard once, and he had been there since luncheon.',choices:[
    c('clock','Second door along, just past the tall clock.','ent_stair',[f('O02_HOUSE','Your own feet'),flag('said_clock'),s('margaret',1)]),
    c('shown','I should be glad to be shown, Lady Margaret.','ent_stair',[t('margaret',1)]),
    c('arrange','I only arrange them. Somebody else always does it.','ent_stair',[t('hale',1)])
  ]},
  ent_stair:{chapter:1,room:'Great hall',speaker:'hale',title:'The seventh stair',description:'Mrs Hale has carried nothing upstairs, and has come down again with a question.',line:'You stepped over the seventh stair, sir. It groans. It took me a year to learn it, and I have seen bishops caught by it. You have been in the house for ten minutes.',choices:[
    c('habit','I always step over the seventh. It is a superstition.','ent_parts',[s('hale',1)]),
    c('honest','I do not know how I knew it, Mrs Hale. I wish that I did.','ent_parts',[f('O02_HOUSE','Mrs Hale'),t('hale',1)]),
    c('which','Are there any others that I ought to look out for?','ent_parts',[flag('asked_stairs')])
  ]},
  ent_parts:{chapter:1,room:'Dining room',speaker:'james',title:'Everybody is somebody else',description:'The envelopes have been handed round with the soup. Each of them holds a part for tomorrow night.',line:'I am the butler. It says that I have been with the family for thirty years, and that I have seen everything, and that I have never once been asked. I say, Mr Tremble. That is rather good.',choices:[
    c('suit','I find that people play best what they have never been allowed to say.','ent_eighth',[t('james',1)]),
    c('luck','It is only luck, Captain. I deal them out like cards.','ent_eighth',[]),
    c('earl','Wait until you see who is playing the earl.','ent_eighth',[t('thomas',1),s('margaret',1)])
  ]},
  ent_eighth:{chapter:1,room:'Dining room',speaker:'lord',title:'One too many',description:'Seven people have opened seven envelopes. There is still one on the tray.',line:'There is another. It says, “To whoever did it.” Well? Somebody ought to own up. It is only manners. The poor fellow’s soup will be getting cold.',choices:[
    c('take','That will be for me, I think. I always do it, in the end.','ent_page',[flag('took_page'),t('lord',1)]),
    c('count','I posted seven, Lady Margaret. I counted them twice.','ent_page',[s('margaret',1),flag('said_seven')]),
    c('give','Perhaps our hostess would like to open it.','ent_page',[flag('gave_page'),t('margaret',1)])
  ]},
  ent_page:{chapter:1,room:'Library',speaker:'narrator',title:'To whoever did it',description:'The library, after everybody has gone up. You have the eighth part, and a lamp.',line:`“${CONFESSION}” There was nothing else on the page. I have written forty-one murders, and I had never before read one that was sorry.`,letter:CONFESSION,choices:[
    c('hand','Look at the handwriting, and not at the words.','ent_breakfast',[f('O01_EIGHT','The tray at dinner'),flag('saw_hand')]),
    c('date','Work out what day the second of November falls upon.','ent_breakfast',[f('O01_EIGHT','The tray at dinner'),flag('saw_date')]),
    c('draw','Turn it over, and draw the lake on the back.','ent_breakfast',[f('O01_EIGHT','The tray at dinner'),flag('drew_lake')])
  ]},
  ent_breakfast:{chapter:2,room:'Great hall',speaker:'james',title:'Before the kidneys',description:'Captain Ashbourne has a man’s overcoat over his arm. It is not his own, and the hem of it is wet.',line:'That extra envelope, last night. I should like you to say that it was one of yours. I do not mind whether it is true. I should only like to have heard somebody say it.',choices:[
    c('say','Very well. It was one of mine.','ent_thomas',[t('james',1),flag('lied_james')]),
    c('coat','Whose coat is that, Captain?','ent_thomas',[flag('asked_coat')]),
    c('no','It was not. I think that you know whose it was.','ent_thomas',[s('james',1)])
  ]},
  ent_thomas:{chapter:2,room:'Library',speaker:'thomas',title:'A part for the footman',description:'Thomas is learning to be an earl. He has the page in one hand, and a duster in the other.',line:'I was asked to put it on the tray, sir. I was asked not to say by whom. I said that I would not, and he was so pleased that he shook my hand. And then he came back, and asked me all over again.',choices:[
    c('him','You need not say it. You have told me as much as I need.','ent_margaret',[f('O03_HAND','Thomas, without meaning to'),t('thomas',1)]),
    c('again','He asked you twice? How long apart?','ent_margaret',[f('O03_HAND','Thomas'),flag('asked_twice')]),
    c('lines','Let us leave that. How is the earl coming along?','ent_margaret',[flag('heard_lines'),t('thomas',1)])
  ]},
  ent_margaret:{chapter:2,room:'Drawing room',speaker:'margaret',title:'The solution',description:'Lady Margaret has brought your game to the drawing room, in order to improve it.',line:'I have read your ending. It will not do. I should like it to be an accident, Mr Tremble. A lady slips, there is a splash, and nobody is to blame. I find that nobody is ever to blame, if one looks into it carefully enough.',choices:[
    c('yes','It is your party, Lady Margaret. An accident it shall be.','ent_plan',[promise('accident','offered'),t('margaret',1)]),
    c('splash','There is no water in my game. Why should there be a splash?','ent_plan',[s('margaret',1),flag('asked_splash')]),
    c('people','People do not dress for dinner to be told that it was an accident.','ent_plan',[])
  ]},
  ent_plan:{chapter:2,room:'Drawing room',speaker:'vivienne',title:'Five shillings, by post',description:'Miss Lang waits until the door has closed. Then she unfolds the plan from the lid of your box.',line:'I bought this in a shop on Regent Street. I got it home, and I opened it up, and I sat down on my bed. Because that is the hall. And that is the library. And this is my own bedroom, honey, with the murderer in it. So who told you?',choices:[
    c('nobody','Nobody told me. I have always known it. I thought that I had made it up.','ent_stone',[f('O06_PLAN','Vivienne'),f('O02_HOUSE','Vivienne'),t('vivienne',1)]),
    c('wrong','The clock is wrong. There is no clock in the hall.','ent_stone',[f('O06_PLAN','Vivienne'),f('O02_HOUSE','The plan'),flag('asked_clock')]),
    c('sent','Then it was you who had me sent for.','ent_stone',[f('O06_PLAN','Vivienne'),f('O02_HOUSE','Vivienne')])
  ]},
  ent_stone:{chapter:2,room:'Great hall',speaker:'hale',title:'The clock',description:'Mrs Hale is standing where the tall clock is on your plan. There are four small dents in the floor.',line:'There was a clock here, sir. The old lord stopped it, and had it carried out, on the day after Miss Beatrice. I never knew her. It was before my time. There is a stone in the church, with nobody under it.',choices:[
    c('who','Who was Miss Beatrice?','ent_study',[f('O04_STONE','Mrs Hale'),t('hale',1)]),
    c('nobody','Why is there nobody under it?','ent_study',[f('O04_STONE','Mrs Hale')]),
    c('second','Was that by any chance the second of November?','ent_study',[f('O04_STONE','Mrs Hale'),flag('asked_day')],[has('O01_EIGHT')])
  ]},
  ent_study:{chapter:3,room:'Study',speaker:'lord',title:'What he remembers',description:'Lord Ashbourne has a clean sheet of paper in front of him. He has got as far as the date.',line:'I had a sister. We went down to the lake, and it was getting dark, and she was laughing. I rowed. And then I was rowing back, and there was nobody in the other end of the boat. I have looked for the piece in the middle. I look for it every day.',choices:[
    c('laugh','Why was she laughing?','ent_solve',[f('O07_LAKE','Lord Ashbourne'),flag('asked_laugh'),t('lord',1)]),
    c('sure','That is not a memory of killing somebody, sir.','ent_solve',[f('O07_LAKE','Lord Ashbourne'),t('lord',1)]),
    c('wrote','It was you who wrote the eighth part.','ent_solve',[f('O07_LAKE','Lord Ashbourne'),f('O03_HAND','Lord Ashbourne')])
  ]},
  ent_solve:{chapter:3,room:'Study',speaker:'lord',title:'A favour',description:'He has folded the paper, and forgotten which pocket he put it in.',line:'You are the fellow who knows how these things come out. I should like to be found out, Mr Tremble. I should like it to be done properly, in front of everybody, while I can still remember what it is that I am sorry for.',choices:[
    c('promise','If you did it, sir, I shall find you out. You have my word.','ent_trunk',[t('lord',1),flag('gave_word')]),
    c('tomorrow','What will you do if I cannot?','ent_trunk',[flag('asked_rector')]),
    c('kind','Would you not rather that somebody told you that it was not so?','ent_trunk',[t('lord',1)])
  ]},
  ent_trunk:{chapter:3,room:'Study threshold',speaker:'hale',title:'The book before mine',description:'Mrs Hale has a book under her arm. It is older than her own, and it has been dusted for the occasion.',line:'This was Mrs Pell’s, sir. She was housekeeper before me. I have never opened it, because it was not mine to open. I have only ever noticed that nobody asked me to burn it. In this house, that means that they do not know that it is there.',choices:[
    c('read','May I see the second of November, 1889?','ent_yew',[f('O05_TRUNK','Mrs Pell’s book'),t('hale',1)]),
    c('you','You read it, Mrs Hale. I think that it ought to be you.','ent_yew',[f('O05_TRUNK','Mrs Pell’s book'),t('hale',1),flag('hale_read')]),
    c('leave','I should not like to get you into trouble.','ent_yew',[flag('left_book')])
  ]},
  ent_yew:{chapter:3,room:'Terrace',speaker:'james',title:'The coat',description:'From the terrace one can see the lake, and the yews on this side of it, and a path that has been walked on lately.',line:'He goes down there at night. I go after him with a coat. He stands at the edge, and he says that he is sorry, and I stand behind a tree like a damned governess. He did it, Tremble. I have heard him say so four times since Michaelmas.',choices:[
    c('then','And what do you mean to do about it?','ent_bell',[f('O12_DOCTOR','James'),t('james',1)]),
    c('told','Have you ever stepped out from behind the tree?','ent_bell',[f('O12_DOCTOR','James'),flag('asked_tree')]),
    c('doubt','I have heard a great many confessions. That one has a hole in it.','ent_bell',[f('O12_DOCTOR','James'),s('james',1)])
  ]},
  ent_bell:{chapter:3,room:'Terrace',speaker:'narrator',title:'The other side of the water',description:'You are alone on the terrace. You have never seen the lake before, and you know how many trees there are on the far bank.',line:'There were five. I had drawn them when I was eleven, at a kitchen table in Camden Town, for a lady who shut her eyes and told me where everything went. Miss Bell. She laughed at all my murders. She told me that she had once been in one.',choices:[
    c('bee','Say her other name aloud, to see how it sounds.','ent_shelf',[f('O08_BELL','Your own memory'),promise('bell','kept'),flag('said_bee')]),
    c('promise','Remember what she asked you to promise.','ent_shelf',[f('O08_BELL','Your own memory'),promise('bell','kept')]),
    c('laugh','Sit down on the step, and laugh.','ent_shelf',[f('O08_BELL','Your own memory'),promise('bell','kept')])
  ]},
  ent_shelf:{chapter:4,room:'Library',speaker:'thomas',title:'An earl in the library',description:'Thomas is wearing Lord Ashbourne’s second-best dinner jacket. Lord Ashbourne has done up the tie for him.',line:'His lordship says that it fits me better than it fits him, sir. I do not know what to do with my hands. They keep looking for a tray. Is there anything that you want moved, before we begin? I should feel a good deal more like myself.',choices:[
    c('sermons','The third shelf, behind the sermons. There ought to be a gap.','ent_play',[f('O09_TIN','Behind the sermons'),t('thomas',1)]),
    c('hands','Put them behind your back, and look at the ceiling. That is all that earls do.','ent_play',[t('thomas',1)]),
    c('bow','Only one thing. When you sit down tonight, do not thank anybody.','ent_play',[])
  ]},
  ent_play:{chapter:4,room:'Dining room',speaker:'thomas',title:'The earl is at dinner',description:'Thomas has the head of the table. Captain Ashbourne has the wine. Mrs Hale, who is the corpse, has declined to lie down.',line:'“I am the Earl of Nowhere, and somebody in this house has been murdered, and I should like to know why I was not told.” Is that right, sir? “I sit at this end, and nobody tells me anything. I had supposed that it was respect.”',choices:[
    c('butler','I call the butler. What have you seen, in thirty years?','ent_masks',[flag('called_butler'),t('james',1)]),
    c('corpse','I call the deceased.','ent_masks',[flag('called_corpse'),t('hale',1)]),
    c('detective','I call the detective. What have you found?','ent_masks',[flag('called_detective'),s('margaret',1)])
  ]},
  ent_masks:{chapter:4,room:'Dining room',speaker:'vivienne',title:'The vicar has a question',description:'Nobody has looked at a card for some time. The candles are getting low.',line:'“I am only the vicar. I do the christenings, and I do the stones. And I would like to ask this family about a stone.” That is not on my card. I am making it up as I go. What was she like? Beatrice. Does nobody here ever say her name?',choices:[
    c('wait','Say nothing. Let the silence do it.','ent_solution',[flag('let_silence')]),
    c('colonel','Perhaps the Colonel remembers her.','ent_solution',[t('lord',1)]),
    c('save','I think that the vicar has had enough sherry.','ent_solution',[t('margaret',1),s('vivienne',1)])
  ]},
  ent_solution:{chapter:4,room:'Dining room',speaker:'lord',title:'The Colonel’s confession',description:'Lord Ashbourne has been playing a colonel who is above suspicion. He puts down his card.',line:'I should like to give the solution now. I think that I had better, while I have it. It was not a stranger, and it was not the butler. It was on a Saturday. It was I.',choices:[
    c('cross','Then I shall cross-examine the Colonel. What was she wearing?','ent_letter',[flag('cross_examined'),t('lord',1)]),
    c('stop','And there we must stop. The solution is always given on Sunday.','ent_letter',[flag('stopped_play'),t('james',1)]),
    c('let','Let him finish.','ent_letter',[flag('let_finish')])
  ]},
  ent_letter:{chapter:4,room:'Drawing room',speaker:'margaret',title:'In a lady’s hand',description:'Lady Margaret has sent everybody to bed. She has not gone herself.',line:'You are thinking that I am a cold woman. I have watched him walk down to that lake for a month. I could stop it with a word, and I have not said it. Do ask me why. I have been waiting for thirteen years for somebody to be so rude.',choices:[
    c('alive','Because you know that she is alive.','ent_boots',[f('O10_LETTER','Lady Margaret'),f('O11_SHARE','Lady Margaret'),t('margaret',1)]),
    c('money','What would the word cost you?','ent_boots',[f('O10_LETTER','Lady Margaret'),f('O11_SHARE','Lady Margaret'),s('margaret',1)]),
    c('polite','I am only the entertainment, Lady Margaret.','ent_boots',[promise('accident','kept'),flag('was_polite')])
  ]},
  ent_boots:{chapter:4,room:'Great hall',speaker:'lord',title:'Wet boots',description:'The front door is open. Lord Ashbourne is standing in the hall in his dressing gown and his boots, and James’s coat is round his shoulders.',line:'I went to see whether she had come back. One does not like to lock the door. She will have left her key. She never could keep hold of a key. Do you know, I can see her perfectly well. She is holding something on her head.',choices:[
    c('hat','It was a hat, sir. You told her not to bring it.','ent_dawn',[flag('gave_hat'),t('lord',1)],[has('O09_TIN')]),
    c('what','What is she holding?','ent_dawn',[flag('asked_hat'),t('lord',1)]),
    c('bed','Leave the door, sir. I shall sit up for her.','ent_dawn',[flag('sat_up'),t('lord',1)])
  ]},
  ent_dawn:{chapter:5,room:'Terrace',speaker:'vivienne',title:'A way out',description:'There is mist on the lake. Miss Lang has walked down to it, and has come back with wet shoes.',line:'You want to know why I sent for you? I thought that there was a girl who got out. I looked at that plan, and I thought, somebody loved this house, and left it, and lived. I wanted to know that it could be done. I am supposed to be marrying it.',choices:[
    c('yes','It can be done. I had a drawing lesson from her on Monday.','ent_hat',[flag('told_vivienne'),t('vivienne',1)]),
    c('road','If you want to get out, Miss Lang, use the front door. It is not locked.','ent_hat',[t('vivienne',1)]),
    c('cannot','I cannot tell you that. I made a promise.','ent_hat',[flag('kept_quiet')])
  ]},
  ent_hat:{chapter:5,room:'Great hall',speaker:'hale',title:'Church is at eleven',description:'There is a tall clock in the hall, where the plan says that it should be. Lord Ashbourne’s hat is not on its peg. Mrs Hale has noticed it before anybody else has.',line:'He has his hat on, sir. He has had it on since six. He means to say it to the rector, in front of the whole village, and then they will all be very kind to him. I have seen what is left of people, when everybody has been kind. If there is something that you want, ask me for it now.',choices:[
    c('book','I should have looked in Mrs Pell’s book. May I look now?','ent_gather',[f('O05_TRUNK','Mrs Pell’s book'),t('hale',1)],[not(proof)]),
    c('post','Did a letter ever come for him, from a lady? About 1911?','ent_gather',[f('O10_LETTER','Mrs Hale’s book')],[not(has('O10_LETTER'))]),
    c('what','What would you do, Mrs Hale?','ent_gather',[t('hale',1)]),
    c('chair','Only a chair for him, near the fire.','ent_gather',[flag('asked_chair')])
  ]},
  ent_gather:{chapter:5,room:'Drawing room',speaker:'margaret',title:'The last page',description:'Everybody is dressed for church, and nobody has gone out to the motor.',line:'Mr Tremble owes us an ending. We may as well have it before the sermon. I am told that it is customary to gather everybody into one room, and then to be unpleasant to each of them in turn.',choices:[
    c('parts','Then I shall begin with the parts. You all played them very well.','ent_truth',[t('james',1)]),
    c('nobody','I do not think that anybody in this room has been murdered yet.','ent_truth',[t('hale',1)]),
    c('sorry','I should like to say that I am sorry. It was only meant to be a game.','ent_truth',[t('margaret',1)])
  ]},
  ent_truth:{chapter:5,room:'Drawing room',speaker:'lord',title:'Who did it',description:'He is in the chair by the fire, with his hat on his knees. The bells have begun.',line:'I am quite ready. I have written it down, in case I lose my place. I did ask you to do it properly, I think. Who was it, Mr Tremble? Who did it?',choices:[
    c('solution','Nobody did it. She lived. I can prove it, and I know where she is.','end_ent_solution',[promise('bell','broken'),flag('named_bell')],[all(proof,has('O10_LETTER'))]),
    c('thursday','Will you walk down to the lake with me, sir? Only you.','end_ent_thursday',[flag('told_alone')],[proof]),
    c('accident','It was an accident. There was a sudden wind, and you tried to save her.','end_ent_accident',[promise('accident','kept'),flag('gave_accident')]),
    c('envelope','I do not know, sir. I only write the envelopes.','end_ent_envelope',[flag('said_nothing')])
  ]},
  end_ent_solution:{chapter:5,room:'Great hall',speaker:'narrator',title:'The Solution',description:'The motor is at the door, and nobody has gone to church.',line:'I had written forty-one endings, and in every one of them somebody was led away. It had never occurred to me that a person might simply be let off. I must see whether it can be done with six players and a gong.',ending:'solution',choices:[]},
  end_ent_thursday:{chapter:5,room:'Great hall',speaker:'narrator',title:'Every Thursday',description:'There is mud on your shoes, and on his.',line:'I told him at the edge of the water, and I watched it arrive. I have never had an audience like it. I knew that it would not last. I thought, well, then I shall have to do it again. There are worse things to be than a person who brings good news on a Thursday.',ending:'thursday',choices:[]},
  end_ent_accident:{chapter:5,room:'Great hall',speaker:'narrator',title:'An Accident',description:'The cheque is in an envelope. It is the ninth.',line:'It was the best thing that I have ever written. There was not a line out of place. I sat in the train, and I tried to draw the lake, and I found that I could not remember how many trees there were.',ending:'accident',choices:[]},
  end_ent_envelope:{chapter:5,room:'Great hall',speaker:'narrator',title:'The Eighth Envelope',description:'The church bells have stopped. The house is very quiet.',line:'I had kept my promise. I said so to myself all the way to the station. It is a curious thing about a promise. One can keep it perfectly, and still have somebody look at one as if one had dropped it.',ending:'envelope',choices:[]}
};
const l=(who,text,when)=>when?{who,text,when}:{who,text};
const SCRIPT={
  ent_arrival:{before:[
    l('margaret','Mr Tremble. For a person who arranges murders. How very suitable. We had expected somebody thinner.'),
    l('narrator','I make jokes when I am frightened. It is the whole foundation of my business. I looked round that hall, and I could not think of one.'),
    l('narrator','I had never been there in my life. And I knew which of the doors stuck.')],replies:{
    clock:[l('margaret','There is no clock in this hall, Mr Tremble. There has not been one since before I was married. Who told you that there was a clock?'),l('narrator','I said that there generally was one, in this sort of house. It was a poor answer. I have hanged people for better.')],
    shown:[l('narrator','She led the way. I took some care to be surprised by the turning.'),l('margaret','You have a very good sense of direction. I do hope that it will not spoil the fun.')],
    arrange:[l('margaret','Yes. I have always found that to be the way, with staff.'),l('hale','I have put you in the blue room, sir. I trust that there will be nothing on the carpet.')]}},
  ent_stair:{before:[
    l('hale','Your box has gone up, sir. Thomas carried it. He asked me whether there was a body in it, and I said that I had not been told.')],replies:{
    habit:[l('hale','Is it, sir? There are eleven stairs in the back flight. I shall listen out for you, with interest.')],
    honest:[l('hale','Well. I would sooner have that than the superstition, sir. I shall not mention it upstairs. They would only have it mended.')],
    which:[l('hale','Only the one, sir. Though I notice that you did not ask me where the seventh was.')]}},
  ent_parts:{before:[
    l('margaret','Mr Tremble tells me that we are not to choose. I have been made the detective. I cannot imagine why. I never notice anything.'),
    l('vivienne','I am the vicar. I have never been so happy. Do I get to forgive people, or do I only get to be told things?'),
    l('narrator','I like to watch people open their parts. They always look as if they had been found out.')],replies:{
    suit:[l('james','Never been allowed. Yes. Well. More wine, anybody? I had better get into practice.')],
    luck:[l('james','Do you? Then you are a very lucky fellow. I should keep away from the races.'),l('narrator','It was not luck. I had asked for a list of the household, and one line about each. The lines had come back in an American hand, and they were merciless.')],
    earl:[l('thomas','I beg your pardon, my lady. I have only just opened it. I think that there has been a mistake.'),l('lord','Not at all. You will be very good. It is mostly a matter of sitting still, and being sorry about the weather.')]}},
  ent_eighth:{before:[
    l('lord','Mine says that I am a colonel, and that I am above suspicion. I do not think that anybody can have checked.'),
    l('thomas','I beg your pardon, my lady. There is one left over.')],replies:{
    take:[l('lord','Do you? Then I am sorry for you, my dear fellow. It is a wretched thing to have to carry about.'),l('narrator','He gave it to me with both hands, as one hands over something hot.')],
    count:[l('margaret','Then you must have counted them wrongly twice. Thomas, you may put it on the fire.'),l('narrator','Thomas took it to the fire. He stood with his back to us for some time. When I went up to bed, it was under my door.')],
    give:[l('margaret','How thoughtful. I shall keep it for tomorrow.'),l('narrator','She did not open it. She put it in her sleeve, as if she already knew what it said. When I went up to bed, it was under my door, and one corner of it was burnt.')]}},
  ent_page:{before:[
    l('narrator','I went down to the library with it. I did not have to look for the switch.'),
    l('narrator','It was my own envelope, and my own paper. Somebody had taken a spare sheet out of my box, and had written on it in ink.')],replies:{
    hand:[l('narrator','It was an old hand, and a well-taught one, and it shook. He had written the word “alone” very carefully. It was the only word on the page that was perfectly steady.')],
    date:[l('narrator','It was All Souls. It would be the day after tomorrow. When I was a child, somebody told me that you leave a door open on All Souls, in case anybody should want to come home. I could not remember who.')],
    draw:[l('narrator','I draw when I cannot think. I drew the lake, and a boat, and five trees on the far side. Then I looked at what I had done. I had come by the other road. I had not seen any lake.')]}},
  ent_breakfast:{before:[
    l('james','You are an early bird. So am I. So is everybody here, really. We meet on the stairs at five in the morning, and we all pretend to have heard a noise.')],replies:{
    say:[l('james','Thank you. You did that beautifully. I very nearly believed it.')],
    coat:[l('james','My father’s. He leaves it about. I pick it up. One does not make a fuss.'),l('narrator','There was duckweed on the sleeve. I decided not to notice it. Then I decided to remember that I had not.')],
    no:[l('james','I know whose hand it is. I learned to write by copying it. But I do not know anything, Mr Tremble. I have been most careful not to.')]}},
  ent_thomas:{before:[
    l('thomas','“I should like to know who has been at my sherry.” I do not think that I can say that, sir. It was me who counted it.')],replies:{
    him:[l('thomas','Thank you, sir. I should not have liked to break my word to him. He would not have remembered that I had, but I should.')],
    again:[l('thomas','As long as it takes to walk to the window, sir. He shook hands with me both times. He said that it was a weight off his mind. I thought, well, then he can have it off twice.')],
    lines:[l('thomas','He is easier when he is cross, sir. I have been thinking about somebody.'),l('narrator','He did the sherry again, and it lifted the hair on my neck. There was a great deal of earl in Thomas. Nobody had ever asked to see it.')]}},
  ent_margaret:{before:[
    l('margaret','Do sit down. You keep looking at that wall as if there ought to be a door in it.'),
    l('narrator','There ought to have been. I had drawn one. I found out afterwards that they had papered over it in 1902.')],replies:{
    yes:[l('margaret','You are very obliging. My husband does so enjoy these evenings. I should like him to go to bed with the answer, and to find that it is still there in the morning.')],
    splash:[l('margaret','Did I say a splash? How odd. I dare say that I was thinking of the soup.'),l('narrator','People will tell one anything, if one lets them correct one’s work.')],
    people:[l('margaret','You would be surprised, Mr Tremble, by what people will dress for. I have dressed for a good deal less.')]}},
  ent_plan:{before:[
    l('vivienne','Is she gone? All right. I have something of yours, and I want you to look at it before you say a thing.')],replies:{
    nobody:[l('vivienne','You did not make it up. You have a cupboard behind the back stairs that I had to move a dresser to find.'),l('narrator','I am not often without an answer. I looked at the plan, and I turned it round. It looked back at me, whichever way up I held it.')],
    wrong:[l('vivienne','That is what I thought. One mistake, in the whole house. So I went and stood there, where you have the clock. You go and stand there. And then ask Mrs Hale.')],
    sent:[l('vivienne','I told Margaret that everybody was doing it in New York. She would sooner be murdered than be behind.'),l('narrator','So it was she who had written the list of the household. I told her that it was the best character work that I had ever been sent. She was rather pleased.')]}},
  ent_stone:{before:[
    l('hale','You are standing just where I thought that you would, sir. Mind your foot. That is where it stood.')],replies:{
    who:[l('hale','His lordship’s sister, sir. She was nineteen. She was to have been married at Christmas, to a gentleman with a great deal of Lincolnshire. She went down to the lake instead, and they never found her.')],
    nobody:[l('hale','Because they dragged the lake for a week, sir, and they found a pram, and a cannon, and four of the good spoons. They did not find a young lady. The old lord put up the stone without her. He did not like to be kept waiting.')],
    second:[l('hale','It was, sir. It is on the stone. It will be thirty-five years tomorrow. I had wondered whether anybody but his lordship was counting.')]}},
  ent_study:{before:[
    l('lord','Come in, come in. You are the doctor. No. You are the murderer. I am so glad. I have had enough of doctors.')],replies:{
    laugh:[l('lord','Do you know, nobody has ever asked me that. I cannot think. It was something that she had with her. I told her not to bring it.')],
    sure:[l('lord','Is it not? You are very kind. But I went out with her, and I came home without her. I have never been good at sums, but I can do that one.')],
    wrote:[l('lord','Did I? Yes. I expect that I did. It is a good idea, you know, your envelopes. A man can say a thing in an envelope that he could not possibly say at breakfast.')]}},
  ent_solve:{before:[
    l('lord','It goes, you see. I had the name of my own dog this morning, and by luncheon he was only a dog. One of these days I shall wake up, and I shall not be sorry. And then who is going to be?')],replies:{
    promise:[l('lord','Good man. Shake hands on it. There. What was it that we were shaking hands on?'),l('narrator','I told him. He was just as pleased the second time.')],
    tomorrow:[l('lord','Then I shall tell the rector. Tomorrow, in church. It is All Souls. She will be read out with the others, and I shall stand up. I have written it on my cuff, so that I cannot miss it.')],
    kind:[l('lord','I should rather that it were true, whichever it is. People do tell me kind things. I can always tell. They say them a little too slowly.'),l('lord','No. If you cannot do it, I shall stand up in church tomorrow, and I shall tell the rector.')]}},
  ent_trunk:{before:[
    l('hale','He has asked you to find him out, sir. He asked me, in the summer. I told him that it was not in my wages.')],replies:{
    read:[l('narrator','It was in a small, cross hand. “One trunk, to the station, by the carrier. Mr Henry says that it is books, for the missionaries.” And under it, “He is a bad liar. God go with her.”'),l('hale','He never had a book to give away, sir. He has told me so himself. He had a trombone.')],
    you:[l('hale','“One trunk, to the station, by the carrier. Mr Henry says that it is books, for the missionaries. He is a bad liar. God go with her.”'),l('narrator','She read the last line twice. Then she shut the book, and she stood very straight, as if Mrs Pell had just come into the room.')],
    leave:[l('hale','I have been twenty-six years in this house, sir. If I were going to get into trouble, I should have started sooner. I shall have it by me, if you should change your mind.')]}},
  ent_yew:{before:[
    l('james','You will not put this in one of your boxes. No. I beg your pardon. I seem to have started being the butler already.')],replies:{
    then:[l('james','There is a man coming from Harley Street, on Monday. He will sign something, and nobody will take any notice of what my father says after that. They cannot hang a man who is not there.'),l('narrator','He thought that he was saving him. He looked quite ill with it.')],
    told:[l('james','And say what? “Hello, Father. I heard all that. Lovely night.” No. There is a man coming from Harley Street, on Monday. He will sign a paper. It is the only thing that I could think of that did not involve speaking to him.')],
    doubt:[l('james','A hole. It is a lake, Tremble. It is all hole. No, do not tell me. There is a man coming from Harley Street, on Monday, to sign a paper and say that he is not responsible. If I begin to hope, I shall not be able to go through with it.')]}},
  ent_bell:{before:[
    l('narrator','He went in. I stayed where I was. I was counting the trees on the far side of the water.')],replies:{
    bee:[l('narrator','“Beatrice.” It went out over the water, and it did not come back. She signs her drawings with a bee. I had always supposed that it was for Bell.'),l('narrator','She is fifty-four. She keeps a drawing school up two flights of stairs, and she is the most cheerful person that I have ever met. She had been dead for thirty-five years, and it had suited her down to the ground. And when I was eleven, she had made me promise that if I ever found the house, I should not tell them where she was.')],
    promise:[l('narrator','“If you ever find the house, dear, you may go in, and you may count the stairs for me. But you are not to tell them where I am.” I had thought that it was part of the game. I said, cross my heart. I was eleven.')],
    laugh:[l('narrator','It was not a very good laugh. An old man was breaking his heart over a murder, and I had taken tea with the corpse on Monday. She had been cross with me about my perspective.'),l('narrator','And I had promised, when I was eleven years old, that if I ever found the house I should not tell them where she was.')]}},
  ent_shelf:{before:[
    l('narrator','Miss Bell used to do the library last, because she liked it best. The third shelf, she said. Behind the sermons, where nobody would ever look.')],replies:{
    sermons:[l('thomas','There is something here, sir. It is a tin. Curiously strong peppermints. It has not got any peppermints in it.'),l('narrator','There was a scrap of paper, folded small. “Boat at six. The road is clear. Do not bring the hat. H.” It was the same hand as the confession. It had been thirty-five years younger, and it had not shaken at all.'),l('thomas','You knew that it was there, sir.'),l('narrator','I said that I had only known where to look. It is not the same thing. It had felt very like it.')],
    hands:[l('thomas','Like that, sir? Oh. Oh, I see. One feels as though one owned it.')],
    bow:[l('thomas','Not anybody, sir? What do they do instead?'),l('narrator','I told him that they waited until it stopped being awkward. He said that he would try, but that he thought it might take him all night.')]}},
  ent_play:{before:[
    l('narrator','It generally takes them about ten minutes to stop giggling. That night, it took two.'),
    l('james','“Your sherry, my lord. I have taken the liberty of leaving some of it in the bottle.”')],replies:{
    butler:[l('james','“I have seen the master go down to the water at night, my lord. I go after him, with a coat. He does not know. I stand behind a tree.” That is what the butler says.'),l('lord','What a good butler. I hope that somebody has thanked him.'),l('narrator','Captain Ashbourne poured a glass of wine, very slowly, for nobody.')],
    corpse:[l('hale','“The deceased has nothing to add, sir. She would only like it noted that she was dusted on Thursday.”'),l('hale','“And that in twenty-six years, she has not been asked to sit down in this room. She thinks that it is a pity that she had to be dead first.”'),l('thomas','“Then give that lady a chair.” I am sorry, my lady. It was the earl.')],
    detective:[l('margaret','“I have found nothing. I looked very carefully. I looked in all the places where it was not.”'),l('narrator','It got a laugh. She had not meant it to. She sat with her hands folded over her card, and I saw that she had not turned it over.')]}},
  ent_masks:{before:[
    l('lord','I am enjoying this. Everybody is so much more like themselves.')],replies:{
    wait:[l('narrator','I have used a silence in every game that I have written. I give them eight seconds. That one went on for longer than I would have dared.')],
    colonel:[l('lord','She could whistle. Our father could not abide it. She whistled in church, once, all through the Creed, and she looked so holy that he blamed the organ.'),l('james','You have never told me that.'),l('lord','Have I not? I tell you every night, my dear boy. I thought that it was you, behind the tree.')],
    save:[l('vivienne','The vicar has not had nearly enough. But all right. I can take a hint. I just do not have to like it.')]}},
  ent_solution:{before:[
    l('margaret','Henry, it is not your turn.')],replies:{
    cross:[l('lord','Wearing? She had her brown coat on. And a hat. It was an enormous hat. It had a whole bird on it. I said, Bee, for heaven’s sake, you cannot run away in that.'),l('narrator','He heard it. I saw him hear it. “Run away.” Then the candle nearest to him went out, and he looked round to see who had left the room.')],
    stop:[l('vivienne','Oh, that is a good trick. You leave them wanting it.'),l('lord','Sunday. Yes. That will do very well. I had planned to do it on Sunday in any case.'),l('narrator','Captain Ashbourne let go of the decanter. There were marks on his hand from the cut glass.')],
    let:[l('lord','I took her out in the boat, and I drowned her. I do not know why. I was very fond of her. I am so sorry. Is there any pudding?'),l('narrator','Nobody spoke. Then Thomas got up from the head of the table, and went round to him, and brought him his pudding.')]}},
  ent_letter:{before:[
    l('margaret','He said it in front of the footman. You might have prevented that, Mr Tremble.',flag('let_finish')),
    l('margaret','You managed that quite well. I had thought for a moment that we were going to have the truth, with the savoury.',not(flag('let_finish')))],replies:{
    alive:[l('margaret','Yes. She wrote to him in 1911, when their father died. I opened it. I open everything. I had just seen the estimate for the roof.'),l('margaret','She had been given up for dead, and so her share came to us. Twelve thousand pounds. It is over your head at this moment. It is lead, chiefly. I thought that I would tell him when things were easier. I should like you to tell me when that was.'),l('narrator','She had kept the letter. She keeps it in her sleeve. It was not the kind of thing that one could put down.')],
    money:[l('margaret','Twelve thousand pounds. It was his sister’s share, and she was dead, and it went on the roof. And then she wrote to him. In 1911, in violet ink, to say how sorry she was about their father. She has never asked for a penny. It would have been so much easier if she had.'),l('narrator','She had kept the letter. It was in her sleeve. She did not offer it to me, but she let me see that it was there.')],
    polite:[l('margaret','So you are. I had forgotten. One does so easily mistake a person who listens for a person who will do something about it.'),l('margaret','Then we shall have the accident, tomorrow, after breakfast. Good night, Mr Tremble.')]}},
  ent_boots:{before:[
    l('james','He is quite all right. I did not stand behind the tree tonight. I thought that I would try it. He said, “There you are,” as if I had been late for tea.',any(flag('asked_tree'),flag('called_butler'))),
    l('james','I have got him. He is quite all right. He is only wet as far as the knees.',not(any(flag('asked_tree'),flag('called_butler'))))],replies:{
    hat:[l('lord','I did. I did tell her. It had a bird on it. She said that she would sooner leave me behind than the hat.'),l('james','Father, how can he know that?'),l('lord','I expect that he was there. It was a very nice evening. I remember now. I was happy. Why was I happy?')],
    what:[l('lord','I cannot make it out. It is very large. I think that it may be a goose. No. She is laughing too much for it to be a goose.')],
    bed:[l('lord','Would you? That is good of you. She takes her cocoa without sugar.'),l('narrator','James took him up. They both trod on the seventh stair. I sat by the open door until it was light, and I am not at all sure that I was being kind. I think that I half expected her.')]}},
  ent_dawn:{before:[
    l('narrator','It was the second of November. Nobody had come home in the night. Somebody had shut the front door, very quietly, and then had thought better of it, and had opened it again.')],replies:{
    yes:[l('vivienne','On Monday. You had a drawing lesson. From her. Oh, that is the best thing that I have ever heard in my life. Give me a minute. I am not crying. It is the lake.'),l('vivienne','You have to tell him. You know that, do you not? You cannot let that poor man put his hat on.')],
    road:[l('vivienne','You know, it is funny. I have been here since the summer. I have looked at every window in this place, and I have never once tried the door.')],
    cannot:[l('vivienne','You just did, honey. Nobody promises to keep quiet about a dead woman.'),l('narrator','I have never been any good at the vicar. They always see straight through one.')]}},
  ent_hat:{before:[
    l('hale','I have put the clock back, sir. I had it brought down from the stables. It does not go. But it is All Souls, and I thought that somebody in this house ought to look as if they were expecting her.')],replies:{
    book:[l('hale','I had it in my apron, sir. I thought that you would come round to it.'),l('narrator','“One trunk, to the station, by the carrier. Mr Henry says that it is books, for the missionaries. He is a bad liar. God go with her.”'),l('narrator','I read it standing up, with the church bells tuning themselves across the park. I had very nearly gone home without it.')],
    post:[l('hale','The nineteenth of May, 1911, sir. “One letter, for his lordship, in violet ink. Her ladyship took it up herself.” I remember it. I remember thinking that he would come down and say who it was from. He came down, and he asked for the marmalade.')],
    what:[l('hale','I should think about who would be left holding it, sir, when I had gone home. It is what I always think, when a visitor breaks something.')],
    chair:[l('hale','It is there already, sir. I moved it at half past six. It is the only thing in this house that I have ever been able to do for him.')]}},
  ent_gather:{before:[
    l('james','The rector will be in the pulpit in twenty minutes. I thought that I might let the air out of the tyres.'),
    l('vivienne','I already did.')],replies:{
    parts:[l('james','I did not play mine at all, you know. I only stopped playing the other one.'),l('narrator','I said that I had noticed. I said that it had been the best butler that I ever had.')],
    nobody:[l('hale','I was, sir. But I have quite got over it.')],
    sorry:[l('margaret','It was never a game, Mr Tremble. You were simply the only one of us who had brought the rules.')]}},
  ent_truth:{before:[
    l('lord','Is everybody here? There ought to be one more. No. That is the whole point, is it not? I do beg your pardon.'),
    l('narrator','They were all looking at me. I have written that moment forty-one times. I had never before had to stand in it.')],replies:{
    solution:[l('narrator','I told him about the boat, and the train, and the lady who had got into it. I told him about two flights of stairs in Camden Town, and I heard myself break my word, and I went on. Lady Margaret had taken the letter out of her sleeve before I got to it.'),l('margaret','It is addressed to you, Henry. I am afraid that it has been opened.'),l('lord','She got away. I rowed her over, and she got away. Oh, well done. Well done, both of us.'),l('james','You did not drown her. You were helping. Father, you were helping.')],
    thursday:[l('lord','To the lake? Now? I shall miss the rector.'),l('hale','I shall send word to the rector, my lord. I shall tell him that you were called away.'),l('margaret','Mr Tremble. You will have him back by luncheon? He is inclined to forget that he is cold.'),l('narrator','She knew what I was going to tell him. She found him his scarf.')],
    accident:[l('narrator','I gave it everything that I had. I gave him the wind, and the dark, and the oar that broke. I had him dive for her three times. I watched his face, and I put in whatever it asked me for.'),l('lord','I did try, then. Three times. I am so glad to know that. I had thought… Thank you. You said it very slowly. But thank you.'),l('margaret','That was beautifully done, Mr Tremble. I am sure that we shall all remember it just like that.')],
    envelope:[l('lord','Ah. No. Well, it was a good deal to ask of a visitor. James, is that the motor? I seem to have my hat.'),l('james','I will drive you, Father. I will come in with you. I will sit where you can see me.')]}},
  end_ent_solution:{before:[
    l('thomas','His lordship has asked me to find out about the boat, sir. He wants to know whether it would hold a lady, and a hat.'),
    l('vivienne','I asked Margaret what happens now, about the money. She says that she supposes we shall have to be poor. She said it as if somebody had opened a window.')],replies:{}},
  end_ent_thursday:{before:[
    l('lord','Goodbye, my dear fellow. I had some very good news this morning. I cannot tell you what it was. It is a secret. She got away.'),
    l('hale','I shall read them to him myself, sir, on a Friday, after his egg. You might write them large. And you might put in something about the hat. He is very fond of the hat.')],replies:{}},
  end_ent_accident:{before:[
    l('margaret','He slept, Mr Tremble. He slept through the whole of the sermon. You have been worth every penny. Shall we say the same time next year?'),
    l('thomas','It was a very good ending, sir. I liked it. I only wondered what the trunk was for.',has('O05_TRUNK')),
    l('thomas','It was a very good ending, sir. I liked it. I only wondered why he should have told her not to bring the hat.',all(has('O09_TIN'),not(has('O05_TRUNK')))),
    l('thomas','It was a very good ending, sir. I liked it. I only wondered how you came to know so much about the boat.',not(proof))],replies:{}},
  end_ent_envelope:{before:[
    l('james','He did it very well. You would have been proud of him. There was a sort of rustle, and then the rector said, “Let us pray,” and everybody looked at the floor.'),
    l('hale','You have left your drawing in the library, sir. The one of the lake. I shall keep it, if you do not mind. I should like to know who was going to be in the boat.',flag('drew_lake')),
    l('hale','You have left one of your envelopes on the tray, sir. There is nothing in it. I thought that you had better have it back.',not(flag('drew_lake')))],replies:{}}
};
const lead=(chapter,knows)=>({1:'Get through the evening without anybody asking how you know the house.',
  2:knows('O04_STONE')?'Find out what happened to Beatrice Ashbourne.':'Find out who wrote the eighth part.',
  3:knows('O08_BELL')?'Decide what a promise is worth.':knows('O07_LAKE')?'There is a piece missing from the middle of his story. Find it.':'Hear it from the person who wrote it.',
  4:knows('O09_TIN')?'Get everybody to the end of the evening.':'Put on the play. Watch who forgets that it is one.',
  5:'Give them an ending.'}[chapter]);
export const ENTERTAINMENT={id:'entertainment',version:'1.0.0',name:'The Entertainment',season:'Hallowe’en, 1924',
  tagline:'You have never been to this house. You drew it from memory.',player:'olivant',start:'ent_arrival',custody:{},
  about:'Olivant Tremble sells parlour murders by post, and has come to stage one at Ashbourne Manor. Seven parts were sent. Eight have arrived, and the last of them is a confession.',
  letter:{node:'ent_page',heading:'To whoever did it',quote:CONFESSION,note:'On your own paper, from your own box, in somebody else’s hand.'},
  resume:'Continue the entertainment',PEOPLE,FACTS,PROMISES,NODES,ENDINGS,SCRIPT,CHAPTERS,lead};
