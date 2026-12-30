"""Turn a portrait (front and side view in one picture) into a head: first the shape, then the skin.
Points were marked by hand on each picture; the same points live on the MakeHuman head in landmarks.json."""
import json,pathlib
import cv2,numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter1d
from body import T,normals,raster,smooth
ROOT=pathlib.Path(__file__).resolve().parents[2];ART=ROOT/'assets/art-source/commission'
LM=json.load(open(pathlib.Path(__file__).with_name('landmarks.json')))
def pts(eL,eR,bL,bR,mid,al,mo,jL,jR,ear):
    P=dict(zip(('eyeOutL','eyeInL','eyeTopL','eyeBotL'),eL));P.update(zip(('eyeInR','eyeOutR','eyeTopR','eyeBotR'),eR));P.update(zip(('browInL','browMidL','browOutL'),bL));P.update(zip(('browInR','browMidR','browOutR'),bR))
    P.update(zip(('nasion','tip','sub','lipTop','lipLine','lipBot','crease','chin'),mid));P['alarL'],P['alarR']=al;P['mouthL'],P['mouthR']=mo
    P.update(zip(('jawAL','jawBL','jawCL','jawDL'),jL));P.update(zip(('jawAR','jawBR','jawCR','jawDR'),jR));return P,dict(zip(('earTop','earFront','earLobe','earBack'),ear))
FACE={
 'thomas':pts([(336,421),(408,425),(368,404),(367,434)],[(494,425),(572,421),(537,403),(538,433)],[(424,380),(362,372),(299,400)],[(478,380),(545,367),(609,398)],[(452,415),(454,512),(451,546),(452,592),(452,608),(452,636),(452,658),(455,742)],[(402,525),(498,525)],[(385,612),(520,610)],[(292,620),(312,655),(345,695),(395,728)],[(615,620),(590,665),(556,702),(512,730)],[(1386,411),(1322,500),(1340,567),(1428,460)]),
 'james':pts([(308,417),(399,422),(353,396),(353,427)],[(503,420),(593,417),(548,395),(549,427)],[(418,378),(355,370),(277,393)],[(480,367),(535,366),(627,395)],[(450,405),(453,520),(448,564),(450,623),(452,642),(450,665),(451,692),(450,798)],[(392,543),(507,543)],[(365,645),(535,643)],[(253,643),(265,678),(300,722),(365,775)],[(650,643),(640,678),(610,716),(545,772)],[(1390,395),(1335,490),(1345,580),(1447,450)]),
 'lord':pts([(288,397),(375,398),(328,375),(328,403)],[(470,397),(552,393),(513,374),(513,402)],[(380,347),(320,345),(262,367)],[(463,347),(517,342),(583,373)],[(420,373),(422,492),(420,534),(420,603),(421,613),(420,630),(420,665),(417,755)],[(363,513),(477,513)],[(342,618),(500,618)],[(250,618),(257,637),(290,685),(355,728)],[(598,618),(587,637),(553,685),(487,728)],[(1392,375),(1335,470),(1345,565),(1443,430)]),
 'margaret':pts([(323,451),(401,457),(357,436),(357,463)],[(486,457),(565,446),(527,434),(527,462)],[(405,407),(353,392),(298,417)],[(477,403),(533,390),(590,415)],[(441,427),(442,535),(442,577),(442,622),(442,637),(442,661),(443,682),(437,753)],[(398,557),(488,557)],[(372,641),(516,639)],[(289,640),(310,682),(337,720),(375,742)],[(600,640),(576,680),(553,718),(515,742)],[(1360,445),(1310,520),(1320,600),(1403,500)]),
 'hale':pts([(280,424),(370,427),(323,397),(323,434)],[(471,425),(560,422),(517,396),(517,433)],[(380,370),(320,358),(252,390)],[(462,368),(520,357),(590,382)],[(419,402),(419,515),(420,563),(420,615),(420,634),(420,660),(420,687),(415,773)],[(367,543),(475,543)],[(341,638),(503,637)],[(243,637),(264,678),(300,728),(350,757)],[(603,637),(582,678),(548,722),(490,757)],[(1360,405),(1305,500),(1308,592),(1413,460)]),
 'vivienne':pts([(298,437),(382,444),(342,418),(342,450)],[(477,443),(567,436),(519,418),(521,449)],[(387,393),(327,380),(280,393)],[(463,392),(523,377),(590,400)],[(428,422),(430,527),(429,563),(429,607),(429,626),(430,657),(430,677),(428,750)],[(383,547),(477,547)],[(363,630),(500,629)],[(280,630),(302,677),(335,712),(375,738)],[(586,630),(568,680),(533,710),(487,737)],[(1355,422),(1305,505),(1315,575),(1400,490)]),
}
# Side views that sit higher in the picture than the front view are moved down by this many pixels when loaded; points below are read off the original picture.
DROP={'dunmore':13,'carr':9,'lovell':16,'varenin':5,'marlowe':30,'pike':13}
# A beard hides the chin: where the bone would be, for the scale of the head.
BALD={'dunmore'} # the dome of the head still takes its height from the picture
BONE={'varenin':795}
BOB={'vivienne','marlowe'}
FACE.update({
 'dunmore':pts([(242,384),(345,388),(296,366),(296,391)],[(457,389),(560,383),(507,367),(507,391)],[(350,334),(290,319),(205,340)],[(448,334),(510,317),(592,342)],[(410,378),(413,490),(412,538),(410,599),(409,611),(410,637),(410,657),(410,772)],[(342,507),(477,507)],[(310,603),(500,600)],[(178,600),(190,645),(208,690),(265,745)],[(643,600),(630,640),(610,690),(557,745)],[(1450,336),(1379,500),(1412,570),(1511,420)]),
 'carr':pts([(240,420),(337,435),(287,404),(287,437)],[(441,433),(543,420),(490,404),(490,436)],[(350,383),(287,365),(205,375)],[(423,385),(487,363),(573,380)],[(394,415),(393,533),(393,572),(393,620),(393,642),(393,679),(393,693),(393,779)],[(341,547),(447,547)],[(310,639),(480,637)],[(205,638),(218,670),(258,713),(307,757)],[(580,637),(567,677),(540,710),(490,753)],[(1420,415),(1333,520),(1352,584),(1461,450)]),
 'lovell':pts([(240,438),(342,448),(289,427),(289,453)],[(448,447),(540,437),(497,426),(497,451)],[(353,410),(287,400),(202,415)],[(428,413),(500,398),(580,415)],[(398,435),(400,558),(398,597),(398,645),(398,663),(398,696),(398,708),(397,822)],[(335,568),(459,568)],[(301,653),(488,656)],[(188,655),(203,707),(243,750),(303,802)],[(601,655),(592,697),(557,743),(497,793)],[(1438,376),(1360,512),(1392,582),(1499,440)]),
 'varenin':pts([(250,403),(342,413),(291,391),(291,417)],[(448,413),(533,402),(497,390),(497,415)],[(357,373),(297,360),(213,370)],[(423,375),(500,353),(583,383)],[(399,392),(400,530),(400,567),(400,616),(400,639),(400,667),(400,690),(400,832)],[(338,533),(459,533)],[(308,633),(490,630)],[(197,633),(215,680),(250,735),(305,800)],[(602,633),(585,680),(548,735),(495,800)],[(1440,359),(1362,490),(1385,562),(1494,420)]),
 'marlowe':pts([(250,457),(349,468),(297,433),(297,471)],[(459,467),(558,455),(509,432),(509,470)],[(343,415),(285,386),(217,403)],[(462,415),(520,383),(588,402)],[(404,445),(404,572),(404,613),(404,662),(404,679),(404,714),(404,730),(402,812)],[(349,577),(460,577)],[(317,662),(497,658)],[(213,660),(235,703),(267,737),(310,780)],[(598,660),(580,697),(550,730),(493,777)],[(1455,400),(1392,510),(1407,584),(1509,445)]),
 'pike':pts([(243,460),(344,465),(295,441),(295,471)],[(449,464),(550,457),(498,440),(498,470)],[(332,408),(283,387),(217,412)],[(455,408),(515,381),(577,408)],[(398,440),(399,557),(400,598),(400,642),(400,662),(400,688),(400,714),(400,817)],[(336,567),(465,563)],[(308,655),(491,651)],[(195,657),(205,707),(232,747),(297,797)],[(605,657),(593,703),(567,743),(500,797)],[(1440,428),(1352,525),(1372,634),(1480,480)]),
})
# Where hair begins: across the forehead in the front view, and round the ear to the nape in the side view.
HAIR={
 'thomas':([(270,470),(284,335),(300,275),(340,247),(440,238),(530,234),(588,246),(612,300),(628,385),(640,470)],[(1086,278),(1102,262),(1200,242),(1230,262),(1206,330),(1240,370),(1260,400),(1262,470),(1285,475),(1312,440),(1345,422),(1370,408),(1424,420),(1432,470),(1438,590),(1492,665)]),
 'james':([(243,455),(238,330),(258,250),(288,205),(370,180),(450,175),(540,178),(600,190),(632,230),(648,330),(664,455)],[(1040,225),(1130,195),(1195,190),(1215,215),(1200,310),(1255,375),(1265,470),(1300,478),(1320,430),(1345,400),(1420,392),(1452,450),(1458,580),(1510,660)]),
 'lord':([(225,455),(218,330),(240,220),(275,165),(340,145),(420,150),(500,150),(555,175),(590,230),(605,330),(628,455)],[(1080,195),(1150,150),(1240,135),(1285,170),(1215,270),(1225,330),(1260,400),(1280,455),(1310,440),(1345,395),(1380,370),(1445,390),(1448,450),(1425,540),(1470,630),(1500,660)]),
 'margaret':([(255,480),(268,380),(290,310),(340,262),(400,245),(450,240),(500,250),(560,275),(590,320),(612,400),(630,480)],[(1045,285),(1100,262),(1150,290),(1190,360),(1220,420),(1250,500),(1290,500),(1325,455),(1360,440),(1406,460),(1408,560),(1415,650),(1435,700)]),
 'hale':([(215,455),(225,330),(260,250),(330,205),(420,185),(510,205),(580,245),(615,330),(640,455)],[(1040,205),(1100,235),(1150,290),(1190,360),(1230,420),(1270,470),(1310,435),(1360,402),(1416,425),(1418,480),(1400,560),(1430,660),(1455,710)]),
 'vivienne':([(238,470),(262,360),(300,290),(370,240),(440,232),(500,226),(545,262),(590,320),(612,400),(630,470)],[(1012,335),(1060,245),(1100,235),(1140,300),(1200,380),(1240,420),(1270,500),(1300,460),(1320,435),(1360,418),(1402,440),(1412,500),(1395,560),(1335,606),(1318,650),(1360,705),(1450,732)]),
}
HAIR.update({
 'dunmore':([(168,455),(165,350),(170,280),(185,200),(205,145),(250,95),(300,45),(330,0),(500,0),(520,50),(570,110),(600,170),(620,260),(635,350),(642,450)],[(1400,0),(1350,100),(1310,165),(1300,220),(1275,290),(1275,340),(1265,400),(1285,440),(1335,440),(1370,415),(1400,350),(1450,333),(1500,375),(1514,440),(1505,490),(1560,550),(1612,600)]),
 'carr':([(180,480),(183,350),(200,325),(235,300),(252,250),(270,205),(310,188),(385,185),(440,186),(490,200),(515,230),(530,280),(555,310),(592,335),(600,400),(610,480)],[(1010,225),(1050,197),(1072,195),(1075,245),(1090,295),(1140,340),(1185,345),(1220,405),(1245,455),(1265,490),(1300,485),(1360,450),(1400,425),(1425,412),(1462,425),(1466,470),(1455,530),(1450,600),(1465,670),(1500,700)]),
 'lovell':([(172,490),(175,400),(185,330),(195,260),(205,238),(235,225),(252,212),(300,211),(400,210),(440,202),(500,190),(545,183),(560,210),(575,270),(590,330),(600,420),(612,490)],[(1040,222),(1060,202),(1120,182),(1200,165),(1222,180),(1215,230),(1195,260),(1175,290),(1200,325),(1250,375),(1265,430),(1285,460),(1330,458),(1350,425),(1390,395),(1438,373),(1490,400),(1503,450),(1495,520),(1492,590),(1510,650),(1590,690)]),
 'varenin':([(178,455),(183,330),(187,250),(200,195),(250,152),(300,145),(400,144),(480,146),(530,158),(560,180),(585,230),(595,330),(612,455)],[(1092,177),(1130,155),(1200,145),(1262,158),(1265,200),(1240,245),(1225,290),(1268,340),(1266,400),(1264,480),(1300,485),(1322,440),(1358,420),(1390,375),(1440,357),(1490,385),(1497,430),(1490,500),(1480,540),(1500,600),(1565,690)]),
 'marlowe':([(178,480),(182,400),(195,335),(250,330),(300,318),(325,295),(337,250),(342,210),(360,195),(450,192),(500,195),(530,215),(570,262),(600,300),(612,380),(622,480)],[(1022,320),(1025,265),(1050,215),(1100,192),(1150,190),(1165,240),(1190,300),(1260,350),(1290,395),(1287,445),(1315,495),(1360,497),(1400,465),(1420,420),(1450,398),(1495,415),(1510,450),(1500,510),(1460,560),(1455,605),(1495,665),(1555,710)]),
 'pike':([(168,480),(172,400),(185,330),(205,312),(250,310),(262,280),(262,245),(272,225),(300,208),(400,204),(480,206),(520,215),(550,240),(580,290),(600,350),(612,420),(618,490)],[(1040,235),(1070,207),(1110,200),(1140,230),(1170,285),(1200,340),(1245,395),(1265,445),(1290,510),(1320,512),(1360,470),(1400,440),(1440,425),(1475,445),(1481,500),(1477,575),(1475,650),(1520,700)]),
})
BUN={'hale':1592,'pike':(1605,155,112),'carr':(1615,575,115)} # everything behind this line, or a circle
# How far back the brow and eye reach in the side view: the front view already supplies them.
BROW={'thomas':(1182,362,448),'james':(1155,342,436),'lord':(1140,328,432),'margaret':(1136,380,476),'hale':(1122,344,450),'vivienne':(1136,368,470),'varenin':(1200,330,425),'marlowe':(1195,345,465),'pike':(1135,360,485),'carr':(1135,335,445),'lovell':(1190,355,455),'dunmore':(1190,290,375)}
for k_,d_ in DROP.items():
    F_,E_=FACE[k_];FACE[k_]=(F_,{n:(x,y+d_) for n,(x,y) in E_.items()});HAIR[k_]=(HAIR[k_][0],[(x,y+d_) for x,y in HAIR[k_][1]]);BROW[k_]=(BROW[k_][0],BROW[k_][1]+d_,BROW[k_][2]+d_)
for k_ in ('pike','carr'):BUN[k_]=(BUN[k_][0],BUN[k_][1]+DROP[k_],BUN[k_][2])
def at(p,n):t,w=LM[n];return np.array(w)@p[t]
def picture(k):
    a=cv2.imread(str(ART/(k+'.jpg')))[...,::-1].astype(np.float32);d=DROP.get(k,0)
    if d:a[d:,864:]=a[:-d,864:].copy();a[:d,864:]=a[d,864:]
    bg=np.median(np.r_[a[:20].reshape(-1,3),a[200:600,840:880].reshape(-1,3)],0)
    lab=cv2.cvtColor((a/255).astype(np.float32),cv2.COLOR_RGB2LAB);lb=cv2.cvtColor((bg[None,None]/255).astype(np.float32),cv2.COLOR_RGB2LAB)[0,0]
    m=(np.linalg.norm((lab-lb)*[.8,1.6,1.6],axis=2)>9).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9)));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5)))
    n,l,s,_=cv2.connectedComponentsWithStats(m);keep=np.zeros_like(m)
    for i in range(1,n):
        if s[i,4]>20000:keep[l==i]=1
    inv=1-keep;n,l,s,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        if s[i,4]<30000:keep[l==i]=1
    return a,keep.astype(bool)
class Head:
    def __init__(s,k,p):
        s.k=k;s.F,s.E=FACE[k];s.im,s.mask=picture(k);F=s.F;im=s.im;y0=int(F['chin'][1])+25
        s.mask[y0:]&=((im.max(2)-im.min(2))/np.maximum(im.max(2),1))[y0:]>.20 # backdrop and shirt are grey, skin is not
        s.mask=cv2.morphologyEx(s.mask.astype(np.uint8),cv2.MORPH_OPEN,np.ones((21,21))).astype(bool)|(s.mask&(np.arange(1152)[:,None]<y0))
        s.cx=np.mean([F[n][0] for n in ('nasion','sub','lipLine','chin')]);s.ey=np.mean([F[n+c][1] for n in ('eyeOut','eyeIn') for c in 'LR'])
        my=np.mean([at(p,n+c)[1] for n in ('eyeOut','eyeIn') for c in 'LR']);s.Y=my;s.S=(BONE.get(k,F['chin'][1])-s.ey)/(my-at(p,'chin')[1])
        # The side view: depth measured from the front edge of the ear, which stays where it is.
        s.zr=at(p,'earFrontR')[2];s.xr=s.E['earFront'][0]
        half=s.mask[:,864:];s.edge=np.array([864+np.argmax(r) if r.any() else 1728 for r in half],float);s.edge=gaussian_filter1d(s.edge,1.2)
        if k in HAIR: # signed distance to the hair's edge, in metres, positive inside the hair
            f,g=HAIR[k];h=np.zeros(s.im.shape[:2],np.uint8);cv2.fillPoly(h,[np.array([(0,f[0][1])]+f+[(863,f[-1][1]),(863,0),(0,0)],np.int32)],1);h[:,864:]=0;h2=np.zeros_like(h);cv2.fillPoly(h2,[np.array([(864,g[0][1])]+g+[(1727,g[-1][1]),(1727,0),(864,0)],np.int32)],1);h[:,864:]=h2[:,864:]
            s.sd=(cv2.distanceTransform(h,cv2.DIST_L2,5)-cv2.distanceTransform(1-h,cv2.DIST_L2,5))/s.S
    zed=lambda s,x:s.zr+(s.xr-x)/s.S
    def warp(s,p):
        src=[];dst=[];X=lambda q:((q[0]-s.cx)/s.S,s.Y-(q[1]-s.ey)/s.S);mids=('nasion','tip','sub','lipTop','lipLine','lipBot','crease','chin');my=[];dz=[]
        front=lambda y:s.zed(s.edge[int(round(s.ey+(s.Y-y)*s.S))])
        for n in mids:
            a=at(p,n);x,y=X(s.F[n]);yy=y+(.004 if n=='chin' else 0);z=front(yy)-(.0035 if n=='chin' else 0)
            if n=='lipLine':z=(front(y+.004)+front(y-.004))/2-.004
            src.append(a);dst.append([0,y,z]);my.append(y);dz.append((z-s.zr)/(a[2]-s.zr))
        for h in (.028,.045,.060): # the forehead
            c=np.where((np.abs(p[:13380,0])<.004)&(p[:13380,2]>.02)&(np.abs(p[:13380,1]-(s.Y+h))<.006))[0];a=p[c[np.argmax(p[c,2])]];z=front(a[1])
            if s.k in BOB and h>(.05 if s.k=='vivienne' else .04):continue
            src.append(a);dst.append([a[0],a[1],z]);my.append(a[1]);dz.append((z-s.zr)/(a[2]-s.zr))
        o=np.argsort(my);my=np.array(my)[o];dz=np.array(dz)[o];s.dz=(my,dz)
        for n,q in s.F.items():
            if n in mids:continue
            a=at(p,n);x,y=X(q);k=np.interp(y,my,gaussian_filter1d(dz,1.2));src.append(a);dst.append([x,y,s.zr+(a[2]-s.zr)*k])
        for n,q in s.E.items():
            a=at(p,n+'R');y=s.Y-(q[1]-s.ey)/s.S;b=[a[0],y,s.zed(q[0])];src+=[a,a*[-1,1,1]];dst+=[b,[-b[0],b[1],b[2]]]
        if s.k in HAIR: # the hairline at the temples: its width from the front view, its depth from the side
            f,g=HAIR[s.k];f=np.array(f,float);top=np.argmin(f[:,1]);gi=np.array(g[:next(i for i in range(1,len(g)) if g[i][1]<g[i-1][1] and g[i][1]>s.ey-60)],float);gi=gi[np.argmin(gi[:,1]):]
            for h in (.018,.032,.046):
                v=s.ey-h*s.S;L=f[:top+1][::-1];xh=(np.interp(v,f[top:,1],f[top:,0])-np.interp(v,L[:,1],L[:,0]))/2/s.S;zh=s.zed(np.interp(v,gi[:,1],gi[:,0]));y=s.Y+h
                i=np.where((np.abs(p[:13380,1]-y)<.007)&(p[:13380,0]>.02)&(p[:13380,2]>s.zr))[0];a=np.arctan2(p[i,0],p[i,2]-s.zr+.01);j=i[np.argmin(np.abs(a-np.arctan2(xh,zh-s.zr+.01))+30*np.abs(p[i,1]-y))];b=np.array([xh,p[j,1],zh])
                if np.linalg.norm(b-p[j])<.022:
                    for sg in (1,-1):src.append(p[j]*[sg,1,1]);dst.append(b*[sg,1,1])
                    print('  temple',s.k,h,np.round(b-p[j],4))
        src=np.array(src);dst=np.array(dst)
        c=np.where((p[:13380,1]>1.40)&(p[:13380,1]<1.44)&(np.abs(p[:13380,0])<.10))[0];c=np.r_[c[::6],np.where((p[:13380,1]>s.Y-.02)&(p[:13380,2]<-.05))[0][::14],np.where(p[:13380,1]>s.Y+.09)[0][::9]]
        S_=np.vstack([src,p[c]]);D_=np.vstack([dst,p[c]])-S_;_,u=np.unique(np.round(S_,5),axis=0,return_index=True)
        f=RBFInterpolator(S_[u],D_[u],kernel='thin_plate_spline',smoothing=1e-7);w=smooth(1.40,1.47,p[:,1]);j=w>0;d=np.zeros_like(p);d[j]=f(p[j])*w[j,None];P=p+d;return d+s.volume(P) if s.k in HAIR else d
    def rays(s,cx,cy,x0,x1,n=181):
        a=np.radians(np.arange(-150,151,2.));r=np.zeros(len(a));t=np.arange(0,620,1.)
        for i,q in enumerate(a):
            X=(cx+np.sin(q)*t).astype(int);Y_=(cy-np.cos(q)*t).astype(int);ok=(X>=x0)&(X<x1)&(Y_>=0)&(Y_<1152);m=np.zeros(len(t),bool);m[ok]=s.mask[Y_[ok],X[ok]];r[i]=t[np.where(m)[0].max()] if m.any() else 0
        return a,gaussian_filter1d(r,1.0)/s.S
    def volume(s,p):
        """Raise the scalp to the outline of the hair in both views."""
        C=np.array([0,s.Y+.030,-.020]);cy=s.ey-.030*s.S;zx=s.xr-(C[2]-s.zr)*s.S
        a,rf=s.rays(s.cx,cy,0,864);m2=s.mask.copy()
        if s.k in BUN:s.mask&=~s.knot()
        a,rs=s.rays(zx,cy,864,1728);s.mask=m2
        q=p-C;r=np.linalg.norm(q,axis=1);h=np.hypot(q[:,0],q[:,2])+1e-9;ph=np.arctan2(h,q[:,1]) # from straight up
        lim=np.radians(132 if s.k in BOB else 78);fx=np.where(q[:,0]>0,1,-1);rx=np.interp(np.minimum(ph,lim)*fx,a,rf);rx=(rx+np.interp(-np.minimum(ph,lim)*fx,a,rf))/2;rz=np.where(q[:,2]>0,np.interp(-ph,a,rs),np.interp(np.minimum(ph,np.radians(118)),a,rs))
        cx,cz=q[:,0]/h,q[:,2]/h;R=1/np.sqrt((cx/np.maximum(rx,.05))**2+(cz/np.maximum(rz,.05))**2)
        u=(s.cx+p[:,0]*s.S).astype(np.float32);v=(s.ey-(p[:,1]-s.Y)*s.S).astype(np.float32);w=(s.xr-(p[:,2]-s.zr)*s.S).astype(np.float32);S_=lambda U:cv2.remap(s.sd.astype(np.float32),U[None],v[None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]
        n=q/np.maximum(r,1e-9)[:,None];t=smooth(.35,.75,np.abs(cz)*(q[:,2]>0));sd=S_(u)*t+S_(w)*(1-t);k=smooth(.000,.022,sd)*smooth(*((s.Y-.088,s.Y-.070) if s.k not in BOB else (s.Y-.104,s.Y-.088)),p[:,1]);k[13380:]=0
        if s.k in BALD:k=np.maximum(k,smooth(s.Y+.048,s.Y+.075,p[:,1])*(np.arange(len(p))<13380))
        e=np.clip(R-r,-.035,.040);s.hair=k;return n*(e*k)[:,None]
    def knot(s):
        y,x=np.mgrid[0:1152,0:1728];b=BUN[s.k];return x>=b if not isinstance(b,tuple) else (np.hypot(x-b[0],y-b[1])<b[2])
    def bun(s):
        """Centre, half height and depth of the coil at the back, from the side view."""
        if isinstance(BUN[s.k],tuple):x,y,r=BUN[s.k];return np.array([0,s.Y-(y-s.ey)/s.S,s.zed(x)]),r/s.S
        m=s.mask[:,BUN[s.k]:];yy,xx=np.where(m);y0,y1=np.percentile(yy,[2,98]);x1=np.percentile(xx,99)+BUN[s.k];r=(y1-y0)/2/s.S
        return np.array([0,s.Y-((y0+y1)/2-s.ey)/s.S,s.zed(x1)+.6*r]),r
    def tone(s):
        """The colour of the neck, for skin the portrait does not reach."""
        y=int(s.ey+.120*s.S);x=int(s.xr-(-.010-s.zr)*s.S);c=s.im[y-30:y+30,x-70:x+10];m=s.mask[y-30:y+30,x-70:x+10];return np.median(c[m],0)
    def paint(s,q,b,o):
        """o: per texel x,y,z,nx,ny,nz,lip,ao. Returns colour (0..255) and relief."""
        x,y,z=[o[...,i].astype(np.float32) for i in range(3)];n=o[...,3:6];im=s.im.copy();N=x.shape[0]
        # Close the eyes: what is behind the lids is a separate eyeball.
        hole=np.zeros(im.shape[:2],np.uint8)
        for c in 'LR':
            a,i,t,e=[np.array(s.F['eye'+m+c],float) for m in ('Out','In','Top','Bot')];u=np.linspace(0,1,24);up=np.c_[a[0]+(i[0]-a[0])*u,a[1]+(i[1]-a[1])*u-((a[1]+i[1])/2-t[1])*np.sin(np.pi*u)**.75];dn=np.c_[i[0]+(a[0]-i[0])*u,i[1]+(a[1]-i[1])*u+(e[1]-(a[1]+i[1])/2)*np.sin(np.pi*u)**.75]
            cv2.fillPoly(hole,[np.vstack([up,dn]).round().astype(np.int32)],1)
        x0=im[:,:864].clip(0,255).astype(np.uint8);im[:,:864]=cv2.inpaint(x0,cv2.dilate(hole[:,:864],np.ones((3,3))),5,cv2.INPAINT_TELEA)
        bx,b0,b1=BROW[s.k];h=np.zeros((1152,864),np.uint8);h[b0:b1,60:bx-864]=1;h&=s.mask[:,864:].astype(np.uint8);sm=lambda a:cv2.resize(a,(216,288),interpolation=cv2.INTER_AREA);a_=im[:,864:].copy();g_=a_.clip(0,255).astype(np.uint8);m=cv2.dilate((sm(h.astype(np.float32))>0).astype(np.uint8),np.ones((3,3)))
        fl=cv2.GaussianBlur(cv2.resize(cv2.inpaint(sm(g_),m,3,cv2.INPAINT_NS),(864,1152),interpolation=cv2.INTER_CUBIC).astype(np.float32),(0,0),5);gr=np.roll(a_-cv2.GaussianBlur(a_,(0,0),4),-(b1-b0)-40,axis=0);w=cv2.GaussianBlur(h.astype(np.float32),(0,0),6)[...,None];w=np.clip(w*1.6,0,1);im[:,864:]=a_*(1-w)+(fl+gr)*w
        # Beyond the outline, carry on with the nearest hair or skin instead of the grey backdrop.
        for a0,a1 in ((0,864),(864,1728)):
            m=cv2.erode(s.mask[:,a0:a1].astype(np.uint8),np.ones((17,17)));_,lab=cv2.distanceTransformWithLabels(1-m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);yy,xx=np.where(m>0);t=np.zeros(lab.max()+1,int);t[lab[yy,xx]]=np.arange(len(yy));k_=t[lab];im[:,a0:a1]=np.where(m[...,None]>0,im[:,a0:a1],cv2.GaussianBlur(im[:,a0:a1][yy[k_],xx[k_]],(0,0),1.5))
        solid=cv2.erode(s.mask.astype(np.uint8),np.ones((9,9))).astype(np.float32);lum=im@np.float32([.3,.59,.11]);sat=(im.max(2)-im.min(2))/np.maximum(im.max(2),1)
        fu=(s.cx+x*s.S).astype(np.float32);fv=(s.ey-(y-s.Y)*s.S).astype(np.float32);su=(s.xr-(z-s.zr)*s.S).astype(np.float32)
        take=lambda a,u:cv2.remap(a,u,fv,cv2.INTER_CUBIC if a.ndim==3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        cf=take(im,fu);cs=take(im,su);ok=take(solid,fu);oks=take(solid,su)
        nl=np.hypot(n[...,0],n[...,2])+1e-6;nz=n[...,2]/nl;wf=np.maximum(smooth(.50,.86,nz),smooth(.064,.053,np.abs(x))*(y>s.Y-.012)*(y<s.Y+.034)*(z>.02)*smooth(-.003,-.008,take(s.sd.astype(np.float32),fu)))*smooth(-.02,.03,z);ws=1-wf
        if s.k=='vivienne': # her hair falls over both cheeks in the front view
            lf=take(cv2.GaussianBlur(lum,(0,0),2),fu);wf=wf*np.where(y<s.Y+.05,smooth(60,95,lf),1);ws=1-wf
        wf=wf*(ok>.6);ws=ws*np.maximum(oks,.05)+1e-5
        band=(wf>.25)&(ws>.25)&(y>s.Y-.10)&(y<s.Y+.03)
        dm=np.clip(cv2.distanceTransform(s.mask.astype(np.uint8),cv2.DIST_L2,5)/70-.12,0,1).astype(np.float32);s.conf=np.where(y<s.Y-.10,take(dm,fu)*(wf/(wf+ws))+take(dm,su)*(ws/(wf+ws)),1)
        gain=np.median(cf[band],0)/np.maximum(np.median(cs[band],0),1) if band.sum()>500 else np.ones(3);s.gain=gain;cs=cs*np.clip(gain,.94,1.06)
        t=wf/(wf+ws);t=cv2.GaussianBlur(t.astype(np.float32),(0,0),6);lo=lambda a:cv2.GaussianBlur(a,(0,0),18);lf,ls=lo(cf),lo(cs);T2=cv2.GaussianBlur(t,(0,0),30)[...,None];t=t[...,None]
        c=(lf*T2+ls*(1-T2))+((cf-lf)*t+(cs-ls)*(1-t))
        if s.k in HAIR and q.get('silver'): # white hair is colder and brighter than skin; warm lamps would hide it
            sd=s.sd.astype(np.float32);t2=t[...,0];w=smooth(-.002,.006,take(sd,fu)*t2+take(sd,su)*(1-t2))[...,None];c=c*(1-w)+(c@np.float32([.3,.59,.11]))[...,None]*np.float32([.99,1.,1.01] if s.k=='lord' else [1.02,1.,.96])*q['silver']*w
        c=np.clip(c,0,255)*np.float32(q.get('lift',1.06));L=c@np.float32([.3,.59,.11]);d=L-cv2.GaussianBlur(L,(0,0),5);bump=np.clip(d/14,-1.6,1.6)
        return c,bump
