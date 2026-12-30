def both(d):
    o={}
    for k,v in d.items():
        if k.startswith('eyes/*'):
            for s in 'lr':o['eyes/'+s+'-eye-'+k[6:]]=v
        elif k.startswith('cheek/*'):
            for s in 'lr':o['cheek/'+s+'-cheek-'+k[7:]]=v
        else:o[k]=v
    return o
WHO={
 'vivienne':dict(age=.0,weight=-.12,ideal=.8,d=both({'head/head-oval':.55,'head/head-scale-horiz-decr':.35,'head/head-invertedtriangular':.25,'chin/chin-width-decr':.5,'chin/chin-height-decr':.25,'chin/chin-bones-decr':.4,'nose/nose-volume-decr':.12,'nose/nose-scale-horiz-decr':.35,'nose/nose-point-up':.08,'nose/nose-width2-decr':.3,'nose/nose-scale-depth-decr':.6,'eyes/*scale-incr':.55,'eyes/*corner2-up':.25,'eyes/*eyefold-up':.3,'eyebrows/eyebrows-trans-up':.35,'mouth/mouth-upperlip-volume-incr':.2,'mouth/mouth-lowerlip-volume-incr':.25,'mouth/mouth-trans-backward':.15,'mouth/mouth-cupidsbow-incr':.4,'mouth/mouth-scale-horiz-decr':.25,'mouth/mouth-angles-up':.2,'cheek/*bones-incr':.4,'cheek/*inner-decr':.2,'neck/neck-scale-horiz-decr':.5,'neck/neck-scale-depth-decr':.3,'forehead/forehead-scale-vert-decr':.2,'forehead/forehead-temple-incr':.2})),
 'margaret':dict(age=.72,weight=.12,ideal=.6,d=both({'head/head-oval':.6,'head/head-scale-horiz-decr':.3,'chin/chin-width-decr':.45,'chin/chin-bones-decr':.25,'chin/chin-prominent-incr':.2,'nose/nose-hump-incr':.25,'nose/nose-scale-horiz-decr':.35,'nose/nose-width2-decr':.35,'nose/nose-point-width-decr':.35,'eyes/*scale-incr':.3,'eyes/*corner2-down':.15,'eyes/*bag-incr':.35,'eyes/*eyefold-down':.2,'eyebrows/eyebrows-angle-up':.35,'eyebrows/eyebrows-trans-up':.35,'mouth/mouth-upperlip-volume-decr':.1,'mouth/mouth-scale-horiz-decr':.15,'mouth/mouth-laugh-lines-in':.45,'cheek/*bones-incr':.7,'cheek/*volume-decr':.25,'neck/neck-scale-horiz-decr':.45,'neck/neck-scale-vert-incr':.2,'forehead/forehead-temple-decr':.1})),
 'hale':dict(age=.55,weight=.02,ideal=.3,d=both({'head/head-rectangular':.25,'head/head-oval':.3,'head/head-scale-horiz-decr':.2,'chin/chin-width-decr':.3,'chin/chin-bones-decr':.2,'chin/chin-height-incr':.15,'nose/nose-scale-vert-incr':.15,'nose/nose-scale-horiz-decr':.15,'nose/nose-point-down':.1,'nose/nose-scale-depth-decr':.4,'eyes/*scale-incr':.2,'eyes/*height2-decr':.2,'eyes/*bag-incr':.3,'eyes/*corner2-down':.2,'eyebrows/eyebrows-trans-up':.15,'mouth/mouth-angles-down':.05,'mouth/mouth-upperlip-volume-decr':.15,'mouth/mouth-laugh-lines-in':.35,'cheek/*bones-incr':.35,'cheek/*inner-decr':.3,'cheek/*volume-decr':.2,'neck/neck-scale-horiz-decr':.35,'neck/neck-double-decr':.3})),
}
WHO['vivienne'].update(slim=1,seed=5,skin=(238,208,190),rouge=.42,lid=(.78,.69,.67),liner=.85,lips=(156,48,50),lipmix=.70,iris=(92,112,74),brow=dict(n=170,y=.0225,arch=.0060,fall=.030,w=.0016,c=(58,38,30)),heel=.045)
WHO['margaret'].update(slim=0.7,seed=9,skin=(231,201,185),rouge=.34,lid=(.88,.80,.79),liner=.42,lips=(168,92,90),lipmix=.55,iris=(104,126,142),brow=dict(n=260,y=.0205,arch=.0050,fall=.025,w=.0024,c=(112,96,84)),heel=.03)
WHO['hale'].update(slim=0.6,seed=14,skin=(234,203,184),rouge=.30,lid=(.90,.82,.80),liner=.34,lips=(166,104,96),lipmix=.38,iris=(112,78,48),brow=dict(n=340,y=.0195,arch=.0036,fall=.022,w=.0032,c=(66,54,48)),heel=.02)
# seam, hem, ease [hem, below seam, above seam, waist, underarm, shoulder], cling (how fast cloth may fall in, per metre)
WHO['vivienne']['dress']=dict(seam=.905,hem=.40,ease=[.010,.012,.016,.016,.010,.006],cling=[.02,.05,.06,.10,.25],flare=.030,fold=.0085,folds=[15,11,7],wr=.0011,sleeve=[.006]*6,neck=dict(front=1.318,curve=15,pow=2,back=1.365,curveb=9),armhole=.46,sash=(.915,.040,.006),dip=.012,dipn=5,leg=.42)
WHO['margaret']['dress']=dict(seam=1.075,hem=.075,ease=[.010,.010,.012,.012,.009,.006],cling=[.02,.06,.60,.70,.55],flare=.075,fold=.0150,folds=[12,17,7],wr=.0012,sleeve=[.009,.014,.013,.014,.018,.011],neck=dict(front=1.405,curve=16,pow=2,back=1.455,curveb=9),cuff=.965,sash=(1.085,.038,.006),leg=.24)
WHO['hale']['dress']=dict(seam=1.06,hem=.095,ease=[.010,.010,.013,.013,.009,.006],cling=[.02,.06,.55,.65,.5],flare=.085,fold=.0165,folds=[11,16,7],wr=.0013,sleeve=[.010,.012,.010,.009,.009,.008],neck=dict(front=1.468,curve=16,pow=2,back=1.482,curveb=12),cuff=.955,sash=(1.068,.022,.004),blouse=.008,leg=.24)

import numpy as np
def _line(rows):
    a,d=np.array(rows,float).T
    return lambda EY:(lambda az:EY+np.interp(np.degrees(np.abs(az)),a,d))
WHO['vivienne'].update(tuck=1.,hairline_rows=_line([(0,.054),(25,.053),(42,.046),(55,.030),(66,.010),(78,-.012),(95,-.02),(120,-.045),(180,-.06)]),scalp=(40,26,20),style='bob')
WHO['margaret'].update(tuck=.45,hairline_rows=_line([(0,.056),(14,.059),(30,.057),(45,.047),(57,.030),(68,.010),(78,-.008),(90,.002),(104,-.004),(120,-.034),(145,-.056),(180,-.062)]),scalp=(122,110,100),style='pompadour')
WHO['hale'].update(tuck=.55,hairline_rows=_line([(0,.056),(20,.055),(38,.047),(52,.031),(64,.010),(76,-.014),(90,-.010),(106,-.016),(125,-.040),(150,-.055),(180,-.060)]),scalp=(62,54,50),style='bun')
WHO['margaret'].update(ease=.20,lidrest=.17);WHO['hale'].update(ease=.10,lidrest=.18);WHO['vivienne'].update(ease=.22,lidrest=.15)
WHO['vivienne'].update(cloth='#17605a',trim='#d7bf84',shoe='#c9ab6c',stocking='#b98f78');WHO['margaret'].update(cloth='#3d2447',trim='#b79b67',shoe='#1c1519');WHO['hale'].update(cloth='#17181b',trim='#ece7dc',shoe='#0e0d0e')

# The men's heads. Their bodies are Thomas's scan.
MEN={
 'james':dict(sex='male',age=.12,weight=.05,ideal=.5,heel=.02,d=both({'neck/neck-scale-horiz-decr':.1})),
 'lord':dict(sex='male',age=.85,weight=-.15,ideal=.4,heel=.02,d=both({'neck/neck-scale-horiz-decr':.3})),
}
MEN['james'].update(face='james',seed=21,skin=(200,160,135),rouge=.2,lid=(.9,.85,.83),liner=.2,lips=(170,110,100),lipmix=.3,iris=(104,116,118),brow=dict(n=200,y=.019,arch=.003,fall=.02,w=.003,c=(120,90,60)),tuck=.3)
MEN['lord'].update(face='lord',seed=22,skin=(195,160,140),rouge=.2,lid=(.9,.85,.83),liner=.2,lips=(160,110,105),lipmix=.3,iris=(112,128,130),brow=dict(n=200,y=.019,arch=.003,fall=.02,w=.003,c=(150,140,130)),tuck=.3)
for _k in ('margaret','hale','vivienne'):WHO[_k]['face']=_k
WHO['margaret']['iris']=(112,126,136);WHO['hale']['iris']=(88,58,38);WHO['vivienne']['iris']=(104,114,84)

MEN['lord']['silver']=1.22;WHO['margaret']['silver']=1.06
MEN['thomas']=dict(sex='male',age=.05,weight=-.08,ideal=.6,heel=.02,d=both({'neck/neck-scale-horiz-decr':.2}),file='thomas-head',face='thomas',seed=23,skin=(215,180,160),rouge=.2,lid=(.9,.85,.83),liner=.2,lips=(180,120,112),lipmix=.3,iris=(92,62,40),brow=dict(n=200,y=.019,arch=.003,fall=.02,w=.003,c=(70,52,40)),tuck=.3)
WHO['vivienne']['shoe']='#8f7a4c'
# Hands: slimmer and longer fingers than the base figure's; age in the creases; Vivienne's nails are lacquered, as was the fashion.
for k_,(long_,thin,small,old) in dict(vivienne=(.55,.75,.25,0),margaret=(.40,.45,.15,.8),hale=(.10,.15,.10,.6),james=(.15,.15,.25,0),lord=(.20,.30,.25,.9),thomas=(.20,.20,.25,.1)).items():
    q_=WHO.get(k_) or MEN[k_];q_['old']=old
    for s_ in 'lr':q_['d'].update({f'armslegs/{s_}-hand-fingers-length-incr':long_,f'armslegs/{s_}-hand-fingers-diameter-decr':thin,f'armslegs/{s_}-hand-scale-decr':small})
WHO['vivienne']['nails']=(150,38,46)

# The visitors, who may turn up in any story. A woman's `cut` is whose dress pattern she wears.
import copy
for k_ in ('vivienne','margaret','hale'):WHO[k_]['cut']=k_
def _like(k,cut,**o):
    q=copy.deepcopy(WHO[cut]);d=o.pop('d',{});s=o.pop('dress',{});q.update(cut=cut,face=k,**o);q['d'].update(d);q['dress'].update(s);WHO[k]=q
_like('marlowe','vivienne',seed=31,skin=(226,186,164),iris=(112,132,130),cloth='#c4551c',trim='#e8c48a',shoe='#7a4a2c',nails=(206,84,58),brow=dict(WHO['vivienne']['brow'],c=(112,80,56)),dress=dict(hem=.42,flare=.036),d={'nose/nose-point-up':.2})
_like('carr','hale',slim=.8,seed=32,age=.12,weight=-.05,ideal=.7,old=0,skin=(222,180,158),iris=(120,130,134),cloth='#8e2f4d',trim='#efe6d6',shoe='#3a211b',stocking='#8d6a56',heel=.03,lids=0,brow=dict(WHO['hale']['brow'],c=(92,58,42)),dress=dict(hem=.30,flare=.060),
    d=both({'eyes/*bag-incr':0,'mouth/mouth-laugh-lines-in':0,'eyes/*corner2-down':0,'cheek/*volume-decr':0}))
_like('pike','hale',slim=0,seed=33,age=.5,weight=.85,ideal=0,skin=(218,164,144),iris=(118,108,66),cloth='#5d86b4',trim='#f1ede2',shoe='#241d1a',stocking='#1d1a1b',coil=-50,brow=dict(WHO['hale']['brow'],c=(120,82,58)),dress=dict(hem=.16),
    d=both({'neck/neck-scale-horiz-decr':0,'neck/neck-double-decr':0,'cheek/*volume-decr':0,'cheek/*inner-decr':0,'chin/chin-width-decr':0,'head/head-scale-horiz-decr':0}))
_like('honoria','margaret',slim=.9,seed=37,age=1.,weight=-.12,ideal=.5,skin=(222,184,164),iris=(108,134,158),cloth='#8d8e92',trim='#d9d6cf',shoe='#26262a',silver=1.05,brow=dict(WHO['margaret']['brow'],c=(170,160,148)),dress=dict(hem=.06),d=both({'neck/neck-scale-horiz-decr':.55}))
_like('clementine','vivienne',seed=38,skin=(232,192,170),iris=(104,72,36),lips=(176,82,80),cloth='#4f929c',trim='#e6e2d6',shoe='#b9b2a4',nails=(214,150,140),brow=dict(WHO['vivienne']['brow'],c=(84,60,44)),dress=dict(hem=.45,flare=.040))
_like('daisy','hale',slim=.9,seed=39,age=.0,weight=.0,ideal=.7,skin=(232,188,168),iris=(96,130,166),cloth='#8c9bb4',trim='#f3f0e8',shoe='#1f1b1a',stocking='#1d1a1b',brow=dict(WHO['hale']['brow'],c=(104,72,50)),dress=dict(hem=.24,flare=.070),
    d=both({'eyes/*bag-incr':0,'mouth/mouth-laugh-lines-in':0,'eyes/*corner2-down':0,'cheek/*volume-decr':0,'cheek/*inner-decr':0}))
for k_,(long_,thin,small,old) in dict(marlowe=(.45,.60,.25,0),carr=(.40,.45,.20,0),pike=(0,0,0,.5),honoria=(.40,.60,.20,1.),clementine=(.45,.65,.30,0),daisy=(.15,.25,.20,0)).items():
    WHO[k_]['old']=old
    for s_ in 'lr':WHO[k_]['d'].update({f'armslegs/{s_}-hand-fingers-length-incr':long_,f'armslegs/{s_}-hand-fingers-diameter-decr':thin,f'armslegs/{s_}-hand-scale-decr':small})
def _man(k,like,**o):q=copy.deepcopy(MEN[like]);q.update(face=k,**o);MEN[k]=q
_man('lovell','thomas',file='lovell',age=.10,seed=34,skin=(208,158,134),iris=(98,126,150),brow=dict(MEN['thomas']['brow'],c=(40,32,28)))
_man('varenin','james',age=.35,seed=35,old=.3,skin=(214,166,146),iris=(120,130,108),brow=dict(MEN['james']['brow'],c=(110,72,44)))
_man('dunmore','lord',age=.5,weight=.6,seed=36,old=.5,silver=1.,skin=(222,166,146),iris=(112,126,134),brow=dict(MEN['lord']['brow'],c=(150,118,84)));MEN['dunmore']['d']['neck/neck-scale-horiz-decr']=0;MEN['dunmore']['d']['neck/neck-double-incr']=.6
_man('garrick','james',age=.35,weight=.15,seed=40,old=.35,skin=(206,148,118),iris=(104,88,52),brow=dict(MEN['james']['brow'],c=(58,42,32)))
_man('finch','lord',age=.7,weight=-.25,seed=41,old=.75,silver=1.,skin=(208,158,132),iris=(122,132,134),brow=dict(MEN['lord']['brow'],c=(52,42,36)))
_man('rudd','thomas',file='rudd',age=.05,seed=42,skin=(210,150,118),iris=(118,128,92),brow=dict(MEN['thomas']['brow'],c=(96,68,44)))
