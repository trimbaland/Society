"""Adds the game and the speech model to the compiled app shell and signs it.
Usage: python3 tools/pack_android.py shell.apk model.bin apksigner.jar keystore password out.apk"""
import hashlib,pathlib,subprocess,sys,zipfile
R=pathlib.Path(__file__).resolve().parents[1];shell,model,signer,key,password,out=sys.argv[1:7]
assert hashlib.sha256(open(model,'rb').read()).hexdigest()=='4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f','wrong model'
raw=out+'.unsigned'
with zipfile.ZipFile(shell) as a,zipfile.ZipFile(raw,'w') as z:
    def put(name,data,stored):
        i=zipfile.ZipInfo(name,(2026,1,1,0,0,0));i.compress_type=zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
        if stored: # Android maps stored files directly, so they start on a 4-byte boundary
            pad=-(z.fp.tell()+30+len(name.encode()))%4;i.extra=b'\0'*pad
        z.writestr(i,data)
    for n in a.infolist():put(n.filename,a.read(n),n.compress_type==zipfile.ZIP_STORED)
    put('assets/ear.bin',open(model,'rb').read(),True)
    files=[R/n for n in('index.html','library.html','text.html','manifest.webmanifest')]+[f for d in('src','story','assets','vendor') for f in sorted((R/d).rglob('*')) if f.is_file() and 'art-source' not in f.parts]
    for f in files:put('assets/game/'+f.relative_to(R).as_posix(),f.read_bytes(),f.suffix in('.mp3','.webp','.png','.jpg'))
subprocess.run(['java','-jar',signer,'sign','--ks',key,'--ks-pass','pass:'+password,'--out',out,raw],check=True);pathlib.Path(raw).unlink()
subprocess.run(['java','-jar',signer,'verify','--min-sdk-version','28',out],check=True);print(out,round(pathlib.Path(out).stat().st_size/1e6,1),'MB')
