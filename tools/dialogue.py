"""Shared offline dialogue commands and Studio bridge. Runs beside the Rust executable."""
import argparse, base64, json, sys, subprocess, tempfile, shutil
from pathlib import Path

EXE=Path(sys.argv[1]).resolve()
ROOT=EXE.parents[3]
FPS=24

def analyze(data,strength,hold,lead):
    import numpy as np
    from analyze import poses_from_audio
    if not 0<=strength<=2 or not 1<=hold<=12 or not -12<=lead<=12:
        raise ValueError("Invalid strength, hold or lead")
    decoded=subprocess.run(["ffmpeg","-v","error","-protocol_whitelist","pipe","-i","pipe:0","-t","301","-ac","1","-ar","44100","-f","f32le","pipe:1"],input=data,capture_output=True)
    x=np.frombuffer(decoded.stdout,np.float32)
    if decoded.returncode or not 4410<=len(x)<=44100*300:
        raise ValueError("Use a WAV or MP3 between 0.1 and 300 seconds")
    frames=round(len(x)*FPS/44100)
    peaks=[round(float(abs(part).max()),4) for part in np.array_split(x,frames*3)]
    names={"AI":"a","E":"ei","O":"o","U":"u","FV":"fv","CDGK":"cdgk","MBP":"mbp",None:"mbp"}
    keys={0:"mouth_mbp"}
    for frame,name,weight in poses_from_audio(x,44100,FPS,strength,hold,lead):
        shape=names[name]
        if weight<.12: shape="mbp"
        elif name=="AI": shape="soft" if weight<.63 else "shout" if weight>=.99 and strength>1 else "a"
        elif weight<.48 and name in ("O","E"):shape="u" if name=="O" else "soft"
        keys[max(0,min(frames-1,int(frame))) ]="mouth_"+shape
    return dict(frames=frames,peaks=peaks,speech=keys)

def run(cmd):
    p=subprocess.run(cmd,capture_output=True)
    if p.returncode:raise ValueError(p.stderr.decode("utf8","replace")[:600])
    return p.stdout

def plate_frame(image, root):
    from PIL import Image
    x,y,z=root
    size=round(z*1200)
    return image.resize((size,size),Image.Resampling.BICUBIC),(round(x-600*z),round(y-1035*z))

class Layers:
    """Stream finished frames directly to the archive. Keep just one actor on disk."""
    def __init__(self,archive,project):
        self.archive=archive
        self.frames=project['frames']
        self.size=(1280,720) if project['version']==2 else (1200,1200)
        self.entries=[];self.background='00_Background.png'
    def png(self,name,image):
        with self.archive.open(name,'w') as f:
            image.save(f,format='PNG',compress_level=2)
    def actor(self,frames,slug,roots=None):
        import re
        from PIL import Image
        folder=f"{len(self.entries)+1:02d}_"+re.sub('[^a-zA-Z0-9_-]','_',slug)
        self.entries.append(dict(character=slug,sequence=folder+'/frame_%05d.png'))
        for f in range(self.frames):
            path=frames/f'frame_{f:05}.png'
            with Image.open(path) as src:
                if roots is None:
                    self.archive.write(path,folder+'/'+path.name)
                else:
                    layer,xy=plate_frame(src,roots[f])
                    canvas=Image.new('RGBA',self.size)
                    # A masked paste would square edge alpha.
                    canvas.paste(layer,xy)
                    self.png(folder+'/'+path.name,canvas)
            path.unlink()
    def finish(self):
        self.archive.writestr('manifest.json',json.dumps(dict(width=self.size[0],height=self.size[1],
            fps=FPS,firstFrame=0,frames=self.frames,alpha='straight',background=self.background,
            order='back to front',layers=self.entries),indent=2))
        self.archive.writestr('README.txt',f'Import each numbered folder as a PNG sequence at 24 fps, starting at frame 0.\r\n'
            f'Use a {self.size[0]} x {self.size[1]} composition. Stack higher numbers above lower numbers.\r\n'
            'Use straight alpha. Put the 00_Background still or sequence underneath the actors.\r\n'
            'Each actor includes its own shadow. Dialogue and music are available in the MP4 export.\r\n')

def render_layers(project,target):
    from zipfile import ZipFile
    with target.open("xb") as stream:
        try:
            with ZipFile(stream,'w',allowZip64=True) as archive:
                layers=Layers(archive,project)
                render(project,target,layers)
                layers.finish()
        except Exception:
            stream.close()
            target.unlink(missing_ok=True)
            raise

def render_frames(project,target):
    """One lossless, composited PNG per frame, without video encoding."""
    from zipfile import ZipFile
    with target.open('xb') as stream:
        try:
            with ZipFile(stream,'w',allowZip64=True) as archive:
                render(project,target,sequence=archive)
                w,h=(1280,720) if project['version']==2 else (1200,1200)
                archive.writestr('manifest.json',json.dumps(dict(width=w,height=h,fps=FPS,
                    frames=project['frames'],firstFrame=0,sequence='frame_%05d.png'),indent=2))
        except Exception:
            stream.close()
            target.unlink(missing_ok=True)
            raise

def scene(project,target,layers_out=None,sequence=None):
    from PIL import Image, ImageOps
    from math import isfinite
    n=project['frames']
    actors=project['actors']
    if project.get('fps')!=24 or type(n)!=int or not 2<=n<=7200 or not 1<=len(actors)<=12:
        raise ValueError('Expected 1–12 actors and 2–7200 frames at 24 fps')
    lib=ROOT/'studio/web/backdrops'
    sets=json.loads((lib/'index.json').read_text(encoding='utf8'))
    plate=project.get('backdrop','paper')
    bg=Image.new('RGB',(1280,720),'#f4efe2')
    if plate!='paper':
        if not any(s['file']==plate for s in sets):raise ValueError('Unknown scene backdrop')
        with Image.open(ROOT/'studio/web'/plate.lstrip('/')) as im:
            bg=ImageOps.fit(im.convert('RGB'),bg.size)
    pro='stage' in project or any(a.get('direction') for a in actors)
    if layers_out and not pro:layers_out.png('00_Background.png',bg)
    def key_at(keys,f,default):
        if not keys:return default
        from bisect import bisect_right
        j=bisect_right(keys,(f,float('inf')))
        if j==0:return default
        a,x=keys[j-1]
        if j==len(keys):return x
        b,y=keys[j]
        t=(f-a)/(b-a)
        return x+(y-x)*t*t*(3-2*t)
    with tempfile.TemporaryDirectory() as temp:
        d=Path(temp)
        cmd=['ffmpeg','-v','error','-n','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','24','-i','pipe:0']
        filters=[];layers=[];recordings={};decoded={}
        for idx,a in enumerate(actors):
            window=a.get('motion')
            if window is not None:
                if not isinstance(window,dict) or any(type(window.get(k))!=int for k in ('source','length','start')):
                    raise ValueError('Invalid motion clip')
                if not (1<=window['length']<=n and 0<=window['start']<=n-window['length'] and 0<=window['source']<=7200-window['length']):
                    raise ValueError('Motion exceeds timeline')
            speech={}
            # Each line keeps its original samples and phoneme keys. The most
            # recently started line owns the mouth during overlapping dialogue.
            lines=[a,*a.get('lines',[])]
            if len(lines)>64:raise ValueError('Too many recordings on one actor')
            events={}
            for line_id,line in enumerate(lines):
                audio=line.get('audio')
                if line.get('audioRef') is not None:
                    ref=line['audioRef']
                    if not isinstance(ref,list) or len(ref)!=2 or not all(type(x)==int for x in ref) or audio:
                        raise ValueError('Invalid audio reference')
                    audio=recordings.get(tuple(ref))
                    if not audio:raise ValueError('Missing original recording')
                if audio:recordings[idx,line_id]=audio
                off=line.get('offset',0)
                if type(off)!=int or not 0<=off<n:raise ValueError('Invalid audio offset')
                if not audio and not line.get('speech'):continue
                begin=line.get('audioIn',0)
                length=line.get('audioFrames',0) or (n-off)
                total=line.get('audioTotal',length)
                if not (all(type(v)==int for v in (begin,length,total)) and 0<=begin<begin+length<=total<=7200 and off+length<=n):
                    raise ValueError('Invalid voice trim')
                if line.get('speech'):
                    keys=sorted((int(k),v) for k,v in line['speech'].items())
                    if any(f<0 or f>=total for f,v in keys):raise ValueError('Mouth key outside recording')
                    value='mouth_mbp'
                    for frame,shape in keys:
                        if frame<=begin:value=shape
                        elif frame<begin+length:events.setdefault(off+frame-begin,[]).append(((off,line_id),shape))
                    events.setdefault(off,[]).append(((off,line_id),value))
                    events.setdefault(off+length,[]).append(((off,line_id),None))
                if sequence or layers_out or not audio or line.get('silent'):continue
                gain=line.get('gain',100)
                fade_in=line.get('fadeIn',0)
                fade_out=line.get('fadeOut',0)
                if not all(type(v)==int and 0<=v<=limit for v,limit in ((gain,200),(fade_in,length),(fade_out,length))):
                    raise ValueError('Invalid voice levels')
                if audio not in decoded:
                    path=d/f'{idx}_{line_id}.wav'
                    proc=subprocess.run(['ffmpeg','-v','error','-protocol_whitelist','pipe','-i','pipe:0','-t','300','-ar','48000',path],input=base64.b64decode(audio,validate=True),capture_output=True)
                    if proc.returncode:raise ValueError('Invalid embedded audio')
                    decoded[audio]=path
                path=decoded[audio]
                cmd.extend(['-i',str(path)])
                j=len(filters)+1
                chain=f'[{j}:a]atrim=start_sample={begin*2000}:end_sample={(begin+length)*2000},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,volume={gain/100},'
                if fade_in:chain+=f'afade=t=in:ss=0:ns={fade_in*2000},'
                if fade_out:chain+=f'afade=t=out:ss={(length-fade_out)*2000}:ns={fade_out*2000},'
                filters.append(chain+f'adelay={off*2000}S:all=1[a{j}]')
            if events:
                active={}
                speech[0]='mouth_mbp'
                for frame,changes in sorted(events.items()):
                    if frame>=n:break
                    for key,shape in changes:
                        if shape is None:active.pop(key,None)
                        else:active[key]=shape
                    speech[frame]=active[max(active)] if active else 'mouth_mbp'
            root=a.get('root',{})
            curves=[]
            for k,default,lo,hi in [('x',640,-2560,3840),('y',630,-1440,2160),('scale',.455,.1,2)]:
                points=sorted((int(f),float(v)) for f,v in root.get(k,{}).items())
                if any(not (0<=f<(7200 if window else n) and isfinite(v) and lo<=v<=hi) for f,v in points):raise ValueError('Invalid root '+k)
                curves.append((points,default))
            clip=dict(a['base'],seconds=n/24,performance={} if a.get('mutePerformance') else a.get('performance',{}),tracks={} if a.get('mute') else a.get('tracks',{}),speech={} if a.get('muteSpeech') else speech)
            clip['window']=window
            clip['actions']=a.get('actions',[])
            roots=[]
            for f in range(n):
                local=f if not window else window['source']+max(0,min(window['length']-1,f-window['start']))
                roots.append([key_at(keys,local,default) for keys,default in curves])
            clip['fx']=project.get('fx',{})
            clip['path']=roots
            if pro:continue
            spec=d/'input.json'
            spec.write_text(json.dumps(dict(fps=24,clips=[clip])),encoding='utf8')
            frames=d/f'actor{idx}'
            run([EXE,'sequence','--file',spec,'--out',frames])
            if layers_out:layers_out.actor(frames,clip['character'],roots)
            else:layers.append((frames,roots))
        if pro:
            spec=d/'stage.json'
            spec.write_text(json.dumps(project),encoding='utf8')
            run([ROOT/'runtime/canvas/node.exe',ROOT/'tools/stage.cjs',spec,d,'layers' if layers_out else 'movie'])
            if layers_out:
                if (d/'bg/frame_00001.png').is_file():
                    layers_out.background='00_Background/frame_%05d.png'
                    for f in range(n):
                        layers_out.archive.write(d/f'bg/frame_{f:05}.png',layers_out.background%f)
                else:layers_out.archive.write(d/'bg/frame_00000.png',layers_out.background)
                for i,a in enumerate(actors):layers_out.actor(d/str(i),a['base']['character'])
                if (d/'front').is_dir():layers_out.actor(d/'front','Foreground')
        if layers_out:return
        if sequence:
            for i in range(n):
                name=f'frame_{i:05}.png'
                if pro:
                    sequence.write(d/'all'/name,name)
                    continue
                frame=bg.copy()
                for folder,roots in layers:
                    with Image.open(folder/name) as image:
                        layer,xy=plate_frame(image,roots[i])
                        frame.paste(layer,xy,layer)
                with sequence.open(name,'w') as f:frame.save(f,format='PNG',compress_level=2)
            return
        cue=project.get("music")
        if cue is not None:
            if not isinstance(cue,dict):raise ValueError("Expected a music cue")
            off=cue.get("offset",0)
            length=cue.get("frames",192)
            if type(off)!=int or type(length)!=int or off<0 or length<1 or off+length>n:
                raise ValueError("Music exceeds timeline")
            path=d/'music.wav'
            spec=d/'cue.json'
            spec.write_text(json.dumps(cue),encoding='utf8')
            run([EXE,'music','--file',spec,'--out',path])
            if not cue.get('muted'):
                import wave
                import numpy as np
                # Sample-accurate gain curves. The browser uses the same one
                # point per frame, including four frames of lookahead.
                duck=cue.get("duck",45)/100
                frames=np.arange(length+1)+off
                factor=np.ones(length+1)
                for actor in actors:
                    for line in [actor,*actor.get('lines',[])]:
                        if not (line.get("audio") or "audioRef" in line) or line.get('silent') or not line.get('gain',100):continue
                        a=line.get('offset',0)
                        b=a+line.get('audioFrames',0)
                        factor=np.minimum(factor,1-duck*np.clip(np.minimum((frames-a+4)/4,(b+8-frames)/8),0,1))
                if cue.get('fadeIn',4):factor*=np.minimum(1,(frames-off)/cue.get('fadeIn',4))
                if cue.get('fadeOut',12):factor*=np.minimum(1,(length+off-frames)/cue.get('fadeOut',12))
                with wave.open(str(path),'rb') as wav:
                    samples=np.frombuffer(wav.readframes(length*1000),'<i2').reshape(-1,2).copy()
                factor*=cue.get('gain',36)/100
                for i in range(length):
                    block=samples[i*1000:(i+1)*1000]
                    block[:]=block*np.linspace(factor[i],factor[i+1],1000,endpoint=False)[:,None]
                with wave.open(str(path),'wb') as wav:
                    wav.setparams((2,2,24000,0,'NONE','NONE'))
                    wav.writeframes(samples.tobytes())
                cmd.extend(['-i',str(path)])
                j=len(filters)+1
                filters.append(f'[{j}:a]aresample=48000,adelay={off*2000}S:all=1[a{j}]')
        if filters:
            mix=''.join(f'[a{i+1}]' for i in range(len(filters)))
            cmd+=['-filter_complex',';'.join(filters)+f';{mix}amix=inputs={len(filters)}:normalize=0,alimiter=limit=0.97:latency=1,apad[mix]','-map','0:v','-map','[mix]','-c:a','aac']
        cmd+=['-t',str(n/24),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(target)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.PIPE) as proc:
            try:
                for f in range(n):
                    if pro:
                        with Image.open(d/f'all/frame_{f:05}.png') as im:out=im.convert('RGB')
                    else:out=bg.copy()
                    for folder,roots in layers:
                        with Image.open(folder/f'frame_{f:05}.png') as img:
                            layer,xy=plate_frame(img,roots[f])
                            out.paste(layer,xy,layer)
                    proc.stdin.write(out.tobytes())
            except BrokenPipeError:pass
            proc.stdin.close()
            err=proc.stderr.read()
            if proc.wait():raise ValueError(err.decode('utf8','replace')[:500])

def render(project,target,layers_out=None,sequence=None):
    if project.get("version")==2:return scene(project,target,layers_out,sequence)
    if project.get("fps")!=FPS or project.get("version")!=1:raise ValueError("Expected a Studio 3 project at 24 fps")
    n=project["frames"]
    if type(n)!=int or not 2<=n<=7200:raise ValueError("Expected 2..7200 frames")
    base=project["base"]
    if set(base)-{"character","view","flip","cycle","pose","speed","phase","enable"}:raise ValueError("Unknown base setting")
    clip=dict(base,seconds=n/FPS,fx=project.get("fx",{}),performance={} if project.get("mutePerformance") else project.get("performance",{}),tracks={} if project.get("mute") else project["tracks"],speech={} if project.get("muteSpeech") else project["speech"])
    with tempfile.TemporaryDirectory() as tmp:
        d=Path(tmp)
        spec=d/"sequence.json"
        spec.write_text(json.dumps(dict(fps=FPS,clips=[clip])),encoding="utf8")
        if layers_out or sequence:
            from PIL import Image
            frames=d/"frames"
            run([EXE,"sequence","--file",spec,"--out",frames])
            if sequence:
                for i in range(n):
                    name=f'frame_{i:05}.png'
                    with Image.open(frames/name) as src:
                        image=Image.new('RGB',(1200,1200),'#fff8ee')
                        rgba=src.convert('RGBA')
                        image.paste(rgba,(0,0),rgba)
                        with sequence.open(name,'w') as out:image.save(out,format='PNG',compress_level=2)
                return
            layers_out.png('00_Background.png',Image.new('RGB',layers_out.size,'#fff8ee'))
            layers_out.actor(frames,base['character'])
            return
        movie=d/"visual.mp4"
        run([EXE,"sequence","--file",spec,"--out",movie])
        if project.get("audio"):
            sound=base64.b64decode(project["audio"],validate=True)
            p=subprocess.run(["ffmpeg","-v","error","-n","-i",movie,"-protocol_whitelist","pipe","-i","pipe:0","-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-af","apad","-t",str(n/FPS),"-movflags","+faststart",target],input=sound,capture_output=True)
            if p.returncode:raise ValueError(p.stderr.decode("utf8","replace")[:500])
        else:
            with target.open("xb") as out:out.write(movie.read_bytes())

def main():
    mode=sys.argv[2]
    if mode=="bridge":
        args=json.load(sys.stdin)
        if args["action"]=="analyze":
            print(json.dumps(analyze(base64.b64decode(args["audio"],validate=True),args["strength"],args["hold"],args["lead"])))
        elif args["action"]=="direct":
            from director import direct
            print(json.dumps(direct(ROOT,args["text"],args.get("model"))))
        elif args["action"] in ("layers","frames"):
            whole=args["action"]=="frames"
            dest=ROOT/"exports"
            dest.mkdir(exist_ok=True)
            folder=Path(tempfile.mkdtemp(prefix="Frames_" if whole else "Layers_",dir=dest))
            path=folder/("PNG_Frames.zip" if whole else "PNG_Layers.zip")
            try:(render_frames if whole else render_layers)(args["project"],path)
            except Exception:
                if not any(folder.iterdir()):folder.rmdir()
                raise
            print(json.dumps(dict(file="/exports/"+folder.name+"/"+path.name,bytes=path.stat().st_size)))
        elif args["action"]=="movie":
            with tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp)/"scene.mp4"
                render(args["project"],path)
                sys.stdout.buffer.write(path.read_bytes())
        else:raise ValueError("Unknown action")
        return
    p=argparse.ArgumentParser(prog="puppet "+mode)
    p.add_argument("--out",required=True,type=Path)
    if mode=="direct":p.add_argument("--model")
    if mode=="lipsync":
        p.add_argument("--character",required=True)
        p.add_argument("--audio",required=True,type=Path)
        p.add_argument("--view",default="front")
        motion=p.add_mutually_exclusive_group()
        motion.add_argument("--cycle")
        motion.add_argument("--pose")
        p.add_argument("--strength",type=float,default=1)
        p.add_argument("--hold",type=int,default=2)
        p.add_argument("--lead",type=int,default=1)
    else:p.add_argument("--file",required=True)
    if mode in ("scene","project"):p.add_argument("--flatten",action="store_true")
    a=p.parse_args(sys.argv[3:])
    if getattr(a,"flatten",False) and a.out.suffix.lower()!=".zip":raise ValueError("--flatten requires a ZIP target")
    target=a.out.absolute()
    if target.exists():raise ValueError("Output already exists")
    target.parent.mkdir(parents=True,exist_ok=True)
    if mode=="direct":
        from director import direct
        source=sys.stdin.read() if a.file=="-" else Path(a.file).read_text(encoding="utf-8-sig")
        result=direct(ROOT,source,a.model)
        if target.suffix.lower()!=".json":raise ValueError("Choose a JSON scene output")
        with target.open("x",encoding="utf8") as out:json.dump(result,out,ensure_ascii=False,indent=2)
        print(json.dumps(dict(out=str(target),frames=result["frames"],actors=len(result["actors"]))))
        return
    if mode=="lipsync":
        run([EXE,"inspect","--character",a.character,"--view",a.view])
        catalog=json.loads(run([EXE,"list"]))
        base=dict(character=a.character,view=a.view)
        key="pose" if a.pose else "cycle"
        base[key]=a.pose or a.cycle or "idle_breathe"
        if not any(c["id"]==base[key] for c in catalog[key+"s"]):raise ValueError("Unknown motion")
        raw=a.audio.read_bytes()
        project=dict(version=1,fps=FPS,base=base,tracks={},audio=base64.b64encode(raw).decode(),name=a.audio.name,**analyze(raw,a.strength,a.hold,a.lead))
    else:project=json.load(sys.stdin) if a.file=="-" else json.loads(Path(a.file).read_text(encoding="utf-8-sig"))
    if target.suffix.lower()==".json" and mode=="lipsync":
        with target.open("x",encoding="utf8") as f:json.dump(project,f,indent=2)
    elif target.suffix.lower()==".zip" and mode in ("scene","project"):(render_frames if a.flatten else render_layers)(project,target)
    elif target.suffix.lower()==".mp4":render(project,target)
    else:raise ValueError("Expected .mp4, .zip layers or a .json lipsync project")
    print(json.dumps(dict(out=str(target),frames=project["frames"],fps=FPS,keys=sum(len(a.get('speech',{})) for a in project.get('actors',[project])),actors=len(project.get("actors",[project])))))

if __name__=="__main__":
    try:main()
    except Exception as e:
        print(json.dumps(dict(error=str(e))),file=sys.stderr)
        sys.exit(1)
