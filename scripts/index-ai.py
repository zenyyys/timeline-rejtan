"""Build a compact multilingual E5 search index offline. No viewer data or API tokens."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import unicodedata
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/ai-index.json'
CACHE = Path.home() / '.cache/rejtan-e5'
REV = '761b726dd34fb83930e26aab4e9ac3899aa1fa78'
FILES = {
    'tokenizer.json': '0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39',
    'onnx/model_quantized.onnx': 'f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193'
}
# Independent training examples and high precision cues for Twitch slang.
TOPICS = {
    'Jumpscare': ('jumpscare|ale się przestraszył|strach i panika|zawał serca ze strachu|przerażenie i krzyk|wystraszył się potwora', r'jump ?scar|zawal|przeraz|wystrasz|przestrasz|screamer'),
    'Rage': ('rage quit|wkurzył się|wściekłość i krzyk|wybuch złości|zdenerwowany gracz|nerwy puściły|wyzywa graczy', r'\brage|wkur[zw]|wsciek|psycha siada|wyzywa|zlosc|nerwy|tilt|krzy(k|cz)'),
    'Śmiech': ('śmieje się|wybuch śmiechu|zabawny żart|śmieszna reakcja|ale beka|komedia i śmiech', r'smiej|smiech|smieszn|beka|haha|hehe|\bx+d{2,}'),
    'Wpadka': ('wpadka|epicka porażka|fail|ale wstyd|przypał|pomyłka|nieudana próba|katastrofa', r'fail|wpadk|przypal|nieudan|porazk|pomylk|wstyd|blad\b'),
    'Popis': ('zwycięstwo|świetna akcja|wygrana i sukces|mistrz gry|rekord świata|epicka walka|potężny cios', r'god run|rekord|pot[eę]zn|wygral|wygrana|critical hit|zwyciest|pentakill|clutch|mistrz'),
    'Odklejka': ('odklejka|absurdalna sytuacja|dziwne zachowanie|co tu się dzieje|szalony pomysł|co za chaos',r'odkle|absurd|szalon|co tu sie dzieje|dziwn|wzywa demona'),
    'Wędkarstwo': ('ryba|łowienie ryb|wędka|jesiotr|wędkarstwo|złowił szczupaka',r'\bryb|wedk|jesiotr|szczupak|zlowil'),
    'Muzyka': ('śpiewa|piosenka|muzyka|taniec|karaoke|koncert',r'spiew|piosenk|muzyk|karaoke|tanczy|taniec|koncert'),
    'Rozmowy': ('rozmowa|opowiada historię|przemyślenia|pogadanka|odpowiada na pytania|dyskusja',r'opowiada|rozmow|pogad|przemysl|dyskusj'),
    'Rozgrywka': ('gramy w grę|gracz|rozgrywka|misja w grze|walka z bossem|gameplay',r'gameplay|rozgryw|boss|quest'),
    'Horror': ('horror|straszna gra|mroczny klimat|przerażająca gra|strach w horrorze',r'horror|straszn')
}
HORROR = r'RESIDENT EVIL|Blair Witch|Gloomwood|BACKROOMS|The Joy of Creation|Scanner Sombre'
# Also encode natural Polish queries absent from the archive itself.
EXTRA = """ryby rybach łowi łowił łowienie ryb krzyczał krzyczy krzyk darcie wrzask wściekły złość wkurzony
zdenerwował zdenerwowany nerwy przeklina wybucha śmieszne zabawne zabawny śmiech śmiechu śmiał śmieszek żarty
żartuje komedia komiczne wystraszył przestraszył przeraził przerażony panikuje boi strach horrorze horrory
dziwne dziwny szaleństwo odklejki szaleje przypały wpadki pomyłki akcje wygrywa wygrał przegrywa zginął
tańczy śpiewa muzykowanie gra muzyka mówi gada opowiada rozmawia czat widzowie mikrofon kamera zepsuł
alkohol pijany jedzenie gotowanie przygoda potwór śmierć umiera szok jumpscare rage fail troll zabija"""
def norm(s):
    return ''.join(x for x in unicodedata.normalize('NFD',s.lower().replace('ł','l')) if not unicodedata.combining(x))

def asset(name):
    CACHE.mkdir(parents=True,exist_ok=True)
    file = CACHE / Path(name).name
    if not file.exists() or hashlib.sha256(file.read_bytes()).hexdigest()!=FILES[name]:
        tmp = file.with_suffix('.part')
        url = f'https://huggingface.co/Xenova/multilingual-e5-small/resolve/{REV}/{name}'
        with urllib.request.urlopen(url,timeout=60) as response:
            tmp.write_bytes(response.read())
        if hashlib.sha256(tmp.read_bytes()).hexdigest()!=FILES[name]:
            raise ValueError(f'Invalid model file {name}')
        tmp.replace(file)
    return str(file)

def build(clips,key):
    import numpy as np
    import onnxruntime as rt
    from tokenizers import Tokenizer
    tok=Tokenizer.from_file(asset('tokenizer.json'))
    tok.enable_padding(pad_id=1,pad_token='<pad>')
    tok.enable_truncation(max_length=64)
    opts=rt.SessionOptions()
    opts.intra_op_num_threads=min(4,os.cpu_count() or 1)
    net=rt.InferenceSession(asset('onnx/model_quantized.onnx'),opts,providers=['CPUExecutionProvider'])

    def unit(v):
        return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)

    def encode(texts):
        # Only run the transformer on previously unseen passages and search terms.
        folder=CACHE/REV
        folder.mkdir(exist_ok=True)
        files=[folder/hashlib.sha256(t.encode()).hexdigest() for t in texts]
        todo=sorted({t:f for t,f in zip(texts,files) if not f.exists() or f.stat().st_size!=384*4},key=len)
        print(f'E5: {len(todo)} new / {len(texts)} vectors',flush=True)
        for start in range(0,len(todo),32):
            batch=todo[start:start+32]
            tokens=tok.encode_batch(batch)
            ids=np.array([t.ids for t in tokens],dtype=np.int64)
            mask=np.array([t.attention_mask for t in tokens],dtype=np.int64)
            hidden=net.run(None,{'input_ids':ids,'attention_mask':mask,'token_type_ids':np.zeros_like(ids)})[0]
            for t,v in zip(batch,unit((hidden*mask[...,None]).sum(1))):
                v.astype(np.float32).tofile(folder/hashlib.sha256(t.encode()).hexdigest())
        return np.stack([np.fromfile(f,dtype=np.float32) for f in files])

    words={}
    titles=[c['title'] for c in clips]
    for t in [*titles,*[c['game'] for c in clips],*[x[0] for x in TOPICS.values()],EXTRA]:
        for w in re.findall(r'[^\W\d_]{3,30}',t.lower()):
            words[norm(w)]=w
    docs=encode(['passage: '+t for t in titles])
    examples=[s.split('|') for s,_ in TOPICS.values()]
    samples=encode(['passage: '+x for group in examples for x in group])
    queries=encode(['query: '+w for w in words.values()])
    # Center E5's shared direction, then retain 96 principal components for mobile.
    samples=unit(samples-docs.mean(0))
    docs=unit(docs-docs.mean(0))
    origin=queries.mean(0)
    queries=unit(queries-origin)
    basis=np.linalg.eigh(docs.T@docs+queries.T@queries)[1][:,-96:]
    def packed(v):
        return base64.b64encode(np.rint(unit(v@basis)*127).astype(np.int8).tobytes()).decode()
    sims=docs@samples.T
    scores=np.stack([m.max(1)*.65+m.mean(1)*.35 for m in np.split(sims,np.cumsum(list(map(len,examples)))[:-1],axis=1)],axis=1)
    indexed={}
    for c,v,row in zip(clips,docs,scores):
        title=norm(c['title'])
        tags=[k for k,(_,pattern) in TOPICS.items() if re.search(pattern,title)]
        best=int(row.argmax())
        if re.search(r'\bxd+\b|🤣|😂',title) and 'Śmiech' not in tags:
            tags.append('Śmiech')
        # A single word rarely identifies a reaction. Require explicit evidence
        # for specific claims, and let E5 resolve broader themes.
        topic=list(TOPICS)[best]
        if not tags and len(title.split())>=2 and row[best]>.32 and topic in ('Rozmowy','Rozgrywka','Odklejka','Śmiech'):
            tags.append(topic)
        if re.search(HORROR,c['game'],re.I) and 'Horror' not in tags:
            tags.append('Horror')
        if not tags:
            tags=['Rozmowy' if c['game'] in ('Just Chatting','IRL') else 'Inne' if c['game'] in ('','Inne') else 'Rozgrywka']
        indexed[c['slug']]=[tags,packed(v)]
    out=dict(key=key,model='multilingual-e5-small',clips=indexed,words={w:packed(v) for w,v in zip(words,queries)})
    temp=OUT.with_suffix('.tmp')
    temp.write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
    temp.replace(OUT)

if __name__=='__main__':
    data=json.loads((ROOT/'public/clips.json').read_text(encoding='utf-8'))
    clips=sorted(({k:c[k] for k in ('slug','title','game')} for c in data['clips']),key=lambda c:c['slug'])
    key=hashlib.sha256((Path(__file__).read_text(encoding='utf-8')+json.dumps(clips)).encode()).hexdigest()
    if OUT.exists() and json.loads(OUT.read_text(encoding='utf-8'))['key']==key:
        print('E5 index up to date')
    elif '--check' in sys.argv:
        sys.exit(1)
    else:
        build(clips,key)
