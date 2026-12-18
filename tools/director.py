"""Compile local shot lists, or an optional local Ollama plan, into editable Studio scenes."""
import json,re,unicodedata,urllib.request
def normalize(s):
    return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('đ','d')) if unicodedata.category(c)!='Mn').strip()

actions={'walk':'walk_happy','run':'run_hero','stop':'idle_neutral','talk':'act_chat_with_friends','wave':'act_hello_wave','angry':'act_scolding_finger','laugh':'laugh_bounce','shrug':'act_confused_shrug','shock':'act_gasp','dance':'victory_dance','jump':'act_jump_for_joy','sneak':'walk_sneak','point':'point_accuse','hide':'act_pretend_innocence','look':'act_double_take','idle':'idle_breathe','cry':'act_wipe_a_tear','stomp':'act_foot_stomp','facepalm':'facepalm_cringe'}
def plan(text,model,names):
    if not re.fullmatch('[a-zA-Z0-9_:./-]{1,85}',model):raise ValueError('Use a local Ollama model name')
    schema={'type':'object','properties':{'beats':{'type':'array','items':{'type':'object','properties':{
      'actor':{'type':'string','enum':names},'action':{'type':'string','enum':list(actions)},'frames':{'type':'integer','minimum':12,'maximum':120},
      'camera':{'type':'string','enum':['wide','close','follow','shake']},'dialogue':{'type':'string'}
    },'required':['actor','action','frames','camera','dialogue']}}},'required':['beats']}
    prompt='Plan the following short cartoon in 2 to 8 chronological shots at 24 fps. Only put explicitly spoken lines in dialogue, otherwise use an empty string. Use the exact character names provided.\n'+text
    req=urllib.request.Request('http://127.0.0.1:11434/api/generate',data=json.dumps(dict(model=model,stream=False,format=schema,prompt=prompt,options=dict(temperature=.15,num_predict=1700))).encode(),headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=180) as res:return json.loads(json.load(res)['response'])['beats']
    except Exception as ex:raise ValueError('Local Ollama unavailable or plan incomplete. Try the shot list mode. '+str(ex)) from ex

def direct(root,text,model=None):
    if not isinstance(text,str) or not 1<=len(text.strip())<=12000:raise ValueError('Write a scene of 1 to 12000 characters')
    cat=json.loads((root/'puppets/catalog.json').read_text('utf8'))['characters']
    for p in (root/'puppets').glob('custom_*/character.json'):cat.append(json.loads(p.read_text('utf8')))
    names={normalize(k):c for c in cat for k in (c['slug'],c['name'])}
    names['fat wang']=names['phat wang']
    beats=[]
    if model:
        found=[c['name'] for c in cat if normalize(c['name']) in normalize(text) or c['slug'] in text]
        if not found:raise ValueError('Mention at least one cast member by name')
        beats=plan(text,model,found)
    else:
        for i,line in enumerate(text.splitlines(),1):
            if not line.strip() or line.lstrip().startswith('#'):continue
            row=[s.strip() for s in line.split('|',4)]
            if len(row)<2:raise ValueError(f'Line {i} needs Actor | action | frames | camera | dialogue')
            who,action,length,camera,words=(row+['']*3)[:5]
            beats.append(dict(actor=who,action=action.lower(),frames=int(length or 36),camera=camera.lower() or 'wide',dialogue=words))
    if not 1<=len(beats)<=150:raise ValueError('Use 1–150 beats')
    cast={}
    lib=json.loads((root/'pose_motion_library.json').read_text('utf8'))
    cycles={c['id'] for c in lib['cycles']}
    poses={p['id'] for p in lib['poses']}
    for b in beats:
        who=names.get(normalize(b['actor']))
        if not who:raise ValueError('Unknown actor '+b['actor']+'. Use the cast name or slug.')
        b['actor']=slug=who['slug']
        cast.setdefault(slug,len(cast))
    if len(cast)>12:raise ValueError('Use up to 12 characters')
    actors=[]
    for slug,i in cast.items():
        z={'mla_10_mama_wok':.5,'mla_01_phat_wang':.31}.get(slug,.43)
        x=640+(i-(len(cast)-1)/2)*min(436,960/len(cast))
        actors.append(dict(uid='performer'+str(i),base=dict(character=slug,view='three_quarter',flip=x>640,cycle='idle_breathe',enable=[]),root=dict(x={0:x},y={0:630},scale={0:z}),actions=[],direction=dict(cues=[],effects=[],layers=[],keys={},ease='smooth',correct=True),tracks={},speech={}))
    f=0;camera={};notes=[];accents=[]
    def cut(a,f,m):
        choice={'cycle':m} if m in cycles else {'pose':m}
        if not f:
            a['base'].pop('cycle',None);a['base'].pop('pose',None);a['base'].update(choice)
        else:
            if a['actions'] and a['actions'][-1]['at']==f:a['actions'].pop()
            a['actions'].append(dict(at=f,**choice))
    for b in beats:
        n=b['frames'];action=b['action'];m=actions.get(action,action)
        if m not in cycles|poses:raise ValueError('Unknown action '+action)
        if type(n)!=int or not 2<=n<=7200 or f+n>7200:raise ValueError('Invalid duration or shot exceeds five minutes')
        i=cast[b['actor']];a=actors[i];d=a['direction'];line=str(b.get('dialogue','')).strip()[:500]
        cut(a,f,m)
        if f+n<7200:cut(a,f+n,'idle_breathe')
        if len(actors)>1:d.update(look=actors[(i+1)%len(actors)]['uid'])
        if action in ('walk','run','sneak'):
            x=a['root']['x'];start=x[max(x)];x[f]=start;x[f+n-1]=max(120,min(1160,start+(-1 if a['base']['flip'] else 1)*(246 if action=='run' else 136)))
        if action in ['angry','shock','laugh','cry','hide']:
            d['cues'].append(dict(at=f,length=n,name={'cry':'Tears','hide':'Suspicious'}.get(action,action.title())))
        hit={'jump':'boing','run':'zip','shock':'pop','stomp':'thump','angry':'thump','hide':'pop'}.get(action)
        if hit and len(accents)<256: accents.append([f,hit])
        if action in ['angry','shock','jump','run','hide','stomp']:
            d['effects'].append(dict(at=f,length=min(17,n),name={'angry':'Vein','shock':'Surprise','jump':'Dust','run':'Speed lines','hide':'Sweat','stomp':'Shockwave'}[action]))
        if line:
            notes.append(dict(at=f,length=n,uid=a['uid'],text=line))
            d['effects'].append(dict(at=f,length=n,name='Speech',text=line,size=60,y=105))
            for j in range(0,n-2,3):d.setdefault('scratch',{})[j+f]=['mouth_a','mouth_ei','mouth_o','mouth_mbp'][j//3%4]
            d.setdefault('scratch',{})[f+n-1]=None
        shot=b['camera']
        if shot not in ['wide','close','follow','shake']:raise ValueError('Use wide, close, follow or shake')
        cam=dict(z=1,x=640,y=360,roll=0,ease='hold')
        if shot in ('close','follow'):cam.update(follow=a['uid'],height=.58,z=1.68 if shot=='close' else 1.2,delay=2 if shot=='follow' else 0)
        if shot=='shake':cam.update(shake=13,z=1.1)
        camera[f]=cam;f+=n
    for a in actors:a['actions']=[c for c in a['actions'] if c['at']<f]
    mood=next((m for act,m in [('run','chase'),('hide','mystery'),('sneak','mystery'),('cry','sad'),('dance','happy')] if any(b['action']==act for b in beats)),'comedy')
    cue=dict(mood=mood,frames=f,bpm={'chase':152,'mystery':85,'sad':72}.get(mood,123),gain=28,accents=accents,fadeIn=1,fadeOut=min(8,f//3))
    return dict(version=2,music=cue,frames=f,fps=24,actors=actors,backdrop='paper',stage=dict(camera=camera,notes=notes),fx=dict(spring=True,squash=70,sway=65,settle=18,blur=False,shutter=160))

