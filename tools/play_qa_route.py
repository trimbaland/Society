# The route both playthroughs take, from the first line to one ending.
ROUTE=['ask_invite','honest','vivienne','small','wait','accept','plain','inspect','read','promise','return','ledger','next','why','ask_will','mercy','inventory','private','now','listen','truth','who','independent','unsure','fair','protect','name','keep','book','want','go','say','disclose']
VALUATION=['nell','look','chairs','cleaned','hear','over','slept','three','one','why','men','receipt','van','ask','truth','sleep','promise','leave','word','beds','tell','name','aloud','yours','maid','honest']
ENTERTAINMENT=['clock','honest','suit','take','hand','coat','him','splash','nobody','who','laugh','tomorrow','read','told','bee','sermons','butler','colonel','cross','alive','hat','yes','what','parts','solution']
STORIES={'story':(ROUTE,'end_guest','A Proper Reckoning'),'valuation':(VALUATION,'end_val_honest','An Honest Figure'),'entertainment':(ENTERTAINMENT,'end_ent_solution','The Solution')}
def story(argv): # which story to play: --story valuation
    name=argv[argv.index('--story')+1] if '--story' in argv else 'story';return (name,*STORIES[name])
