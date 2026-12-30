import index from './ai-index.json' with {type:'json'}
import {clipCount,number,viewCount} from './archive.js'
import {durationLabel,shortDay} from './activity.js'

const clean=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
const intents=[
  ['Jumpscare',/^(jump(scare)?|straszy|przestrasz|wystrasz|przeraz|panik|zawal|boi|strach|screamer)/],
  ['Rage',/^(rage|wkur|wsciek|zlos|nerw|tilt|krzy|wrzask|wydziera|zdenerw|wyzywa)/],
  ['Śmiech',/^(smiej|smiech|smiesz|smiac|smial|zabaw|najsmiesz|beka|komedi|komic|zart|hehe|haha)/],
  ['Popis',/^(popis|wygran|wygryw|zwyci|rekord|mistrz|epick|clutch)/],
  ['Odklejka',/^(odkle|dziwn|absurd|szal|chaos|najdziwn)/],
  ['Wpadka',/^(fail|przypal|wpad|poraz|pomyl|wstyd|nieudan)/],
  ['Wędkarstwo',/^(ryb|lowi|zlow|wedk|jesiotr|szczupak)/],
  ['Muzyka',/^(piosen|spiew|muzy|tanc|taniec|karaoke)/],
  ['Horror',/^(horror|straszn)/],
  ['Rozmowy',/^(rozmow|rozmaw|pogad|gada)/],
  ['Rozgrywka',/^(rozgrywk|gameplay)/]
]
const ignored=new Set(('a i to z ze za co o od do w we na sie jak gdzie kiedy ktory ktorym ktorych ktora ktore ktorego przy oraz ten tego mi dla daj znajdz pokaz szukam poszukaj prosze polec chce zobaczyc obejrzec odtworz uslyszec '+
  'rejtan rejtana rejtanowi jacek jacus byl jest mial gral gra grali gramy gry gier grach roku rok podczas live stream streamie klip klipy klipow klipie filmik moment momenty momentow akcje akcja jakie jaki jaka jakies jakis wszystkie tylko najbardziej najwieksze najwiekszy najlepszy najlepsze najpopularniejszy najpopularniejsze top').split(' '))
const aliases={tibie:'tibia',tibii:'tibia',terrarie:'terraria',terrarii:'terraria',minecrafta:'minecraft',minecraftcie:'minecraft',minecrafcie:'minecraft',rotmg:'realm of the mad god',lola:'league of legends',lol:'league of legends',noite:'noita',noity:'noita',gta:'grand theft auto',robloxa:'roblox',gloomwooda:'gloomwood'}
const getVec=b64=>Int8Array.from(atob(b64),x=>x.charCodeAt(0))
const vectors=new Map()
function vector(b64){
  if(!vectors.has(b64))vectors.set(b64,getVec(b64))
  return vectors.get(b64)
}
export function tags(c){
  return index.clips[c.slug]?.[0] || [c.game==='Just Chatting'?'Rozmowy':'Inne']
}
export const categories=clips=>[...new Set(clips.flatMap(tags))].sort((a,b)=>a.localeCompare(b,'pl'))
const titleOrder=(a,b)=>b.views-a.views||b.date.localeCompare(a.date)
function projection(words){
  const q=new Float32Array(96)
  for(const w of words){
    if(!Object.hasOwn(index.words,w))continue
    const v=vector(index.words[w])
    for(let i=0;i<q.length;i++)q[i]+=v[i]
  }
  const len=Math.hypot(...q)
  if(!len)return null
  return c=>{
    const ref=index.clips[c.slug]?.[1]
    if(!ref)return 0
    const v=vector(ref)
    let dot=0
    for(let i=0;i<q.length;i++)dot+=q[i]*v[i]
    return dot/(127*len)
  }
}
export function themeMatch(clips,terms){
  const score=projection(clean(terms).split(' '))
  return clips.reduce((best,c)=>{
    const value=score?.(c)??0
    return !best||value>best.score?{clip:c,score:value}:best
  },null)
}
function nearSpelling(w){
  if(w.length<5)return w
  for(const term of Object.keys(index.words)){
    if(Math.abs(term.length-w.length)>1 || term[0]!==w[0])continue
    let i=1
    while(i<w.length && w[i]===term[i])i++
    if(w.slice(i+Number(w.length>=term.length))===term.slice(i+Number(term.length>=w.length)))return term
  }
  return w
}

// Search in relevance order. Timeline applies its own chronological ordering.
export function searchAI(clips,query){
  const raw=clean(query.trim())
  if(!raw)return clips
  const date=raw.match(/\b(?:\d\d\.\d\d\.20\d\d|20\d\d-\d\d-\d\d|\d\d:\d\d)\b/)?.[0]
  if(date){
    const dated=clips.filter(c=>c.search.includes(date))
    return searchAI(dated,raw.replace(date,''))
  }
  const exact=clips.filter(c=>c.search.includes(raw))
  if(exact.length && raw.includes(' '))return exact
  const tokens=raw.match(/[a-z0-9_]+/g)||[]
  const years=tokens.filter(w=>/^20\d\d$/.test(w))
  const available=years.length?clips.filter(c=>years.includes(c.year)):clips
  if(!available.length)return []
  const terms=tokens.filter(w=>!ignored.has(w)&&!years.includes(w))
  const topics=new Set(), required=[], semantic=[]
  for(const term of terms){
    const tag=intents.find(([,r])=>r.test(term))?.[0]
    if(tag){topics.add(tag);semantic.push(term);continue}
    const word=Object.hasOwn(aliases,term)?aliases[term]:term
    const key=available.some(c=>c.search.includes(word))||Object.hasOwn(index.words,word)?word:nearSpelling(word)
    required.push(key)
    semantic.push(key)
  }
  if(!terms.length)return years.length?available:exact
  const rank=projection(semantic)
  const hits=[], matches=new Set(exact)
  for(const c of available){
    const literal=matches.has(c)
    const tagged=[...topics].every(t=>tags(c).includes(t))
    const score=rank?.(c)??0
    const contains=required.every(w=>c.search.includes(w))
    if(literal || (tagged&&contains))hits.push({c,score:score+Number(literal)*2+Number(contains)})
  }
  if(hits.length)return hits.sort((a,b)=>b.score-a.score||titleOrder(a.c,b.c)).map(h=>h.c)
  // Retrieve close meanings when the user describes a moment in other words.
  if(!rank || required.some(w=>!Object.hasOwn(index.words,w)))return []
  const similar=available.filter(c=>[...topics].every(t=>tags(c).includes(t)))
    .map(c=>({c,score:rank(c)})).sort((a,b)=>b.score-a.score)
  return similar.filter(h=>h.score>=Math.max(.32,similar[0].score-.07)).slice(0,8).map(h=>h.c)
}
export function onTimeline(clips,filters){
  const {term,year,game,tag}=filters
  const subset=clips.filter(c=>(!year||c.year===year)&&(!game||c.game===game)&&(!tag||tags(c).includes(tag)))
  if(!term.trim())return subset.reverse()
  const matches=new Set(searchAI(subset,term))
  return subset.filter(c=>matches.has(c)).reverse()
}

function leader(items,key){
  const counts=new Map()
  for(const c of items)if(c[key]){
    const row=counts.get(c[key])||[c[key],0,0]
    row[1]++
    row[2]+=c.views
    counts.set(c[key],row)
  }
  return [...counts.values()].sort((a,b)=>b[1]-a[1]||b[2]-a[2]||a[0].localeCompare(b[0],'pl'))[0]
}
export function related(c,items){
  const ref=index.clips[c.slug]?.[1]
  if(!ref)return []
  const v=vector(ref)
  return items.filter(x=>x.title!==c.title&&index.clips[x.slug]).map(x=>{
    const u=vector(index.clips[x.slug][1])
    let score=0
    for(let i=0;i<v.length;i++)score+=v[i]*u[i]
    return {x,score:score/127**2+(x.game===c.game ? .08 : 0)}
  }).sort((a,b)=>b.score-a.score).slice(0,3).map(h=>h.x)
}

// Retrieve jokes by clip and topic. Recompute all numbers from this year's archive.
const lines=[
  ['nieudany kich','Rejtan nawet kichnięcia nie dowiózł do końca. A ktoś i tak zdążył zrobić klip.'],
  ['potężny dive','Tyle godzin przy komputerze, a największy hit zrobił, nurkując. W końcu przydała się karta pływacka.'],
  ['wiemy','Tyle materiału, a publikę najbardziej przekonało jedno słowo. Jacek, masz już tytuł autobiografii.'],
  ['jacek wzywa demona','Jacek wezwał demona. Pewnie łatwiej było go ściągnąć na stream niż pięć osób do rankeda.'],
  ['jak to się wyłancza','Po tylu latach na Twitchu wciąż trwa samouczek. Dziś poznajemy przycisk kończenia transmisji.'],
  ['butelka wybucha','Butelka pojawiła się na chwilę, zrobiła jeden numer i już ma własną widownię. Jacek, pilnuj kontraktu.'],
  ['critical hit','Critical hit! Wreszcie coś trafiło. Teraz jeszcze trzeba ustalić, czy to był plan.']
]
const themes=[
  ['Jumpscare','strach panika','Rejtan kupił horror. Gra dostała mikrofon, a sąsiedzi darmowy dźwięk przestrzenny.'],
  ['Rage','wściekły złość','Podobno trzeba dawać ujście emocjom. Jacek wybrał wejście mikrofonowe.'],
  ['Popis','zwycięstwo rekord','Dobrze, że ktoś to nagrał. Drugie podejście mogłoby popsuć legendę.'],
  ['Odklejka','szaleństwo absurd','Tu nawet kontekst poprosił o przerwę reklamową.'],
  ['Śmiech','zabawny żart','Czat dostał do dyspozycji cały alfabet. Po obejrzeniu klipu wystarczyły mu X i D.'],
  ['Rozmowy','rozmowa opowiada','W menu gry wybrał dialogi. Potem odkrył, że do tego nie trzeba nawet uruchamiać gry.'],
  ['Rozgrywka','gra gracz','Plan był prosty. Wejść, wygrać, wyjść. Na razie mamy świetnie udokumentowane wejście.']
]
function clipRoasts(r){
  const cards=[]
  const special=r.ranked[0]
  const highlight=lines.find(([key])=>clean(special.title).includes(clean(key)))
  if(highlight)cards.push({clip:special,label:viewCount(special.views),joke:highlight[1]})
  const picks=[]
  for(const [tag,terms,joke] of themes){
    const group=r.ranked.filter(c=>tags(c).includes(tag))
    if(!group.length)continue
    const score=projection(clean(terms).split(' '))
    if(score)group.sort((a,b)=>score(b)-score(a))
    const clip=group.find(c=>c!==special)||group[0]
    const count=group.length
    const intro=tag==='Jumpscare'&&count>=3?'Aż '+count+' klipów z tagiem „Jumpscare”. ':
      tag==='Rage'&&count>=3?'Klipów z tagiem „Rage” mamy już '+count+'. ':
      tag==='Rozmowy'&&r.games[0]?.name==='Just Chatting'?Math.round(100*r.games[0].items.length/r.ranked.length)+'% klipów to Just Chatting. ':''
    picks.push({clip,label:tag+' · '+clipCount(count),joke:intro+joke,
      priority:(score?.(clip)??0)+Math.log1p(count)*.1-Number(['Rozmowy','Rozgrywka'].includes(tag))*.34})
  }
  for(const pick of picks.sort((a,b)=>b.priority-a.priority)){
    if(!cards.some(card=>card.clip===pick.clip))cards.push(pick)
    if(cards.length===3)break
  }
  if(cards.length<3)cards.push({clip:r.peak.items[0],label:r.peak.name+' · '+clipCount(r.peak.items.length),
    joke:'W jednym miesiącu powstało '+Math.round(r.peak.items.length*100/r.ranked.length)+'% klipów z całego roku. Widać, kiedy ktoś przypomniał sobie skrót do klipowania.'})
  return cards
}
export function roasts(r){
  const a=r.live
  const clips=r.ranked.length?clipRoasts(r):[]
  if(!a.list.length)return clips
  const facts=[]
  function add(stat,label,joke){facts.push({stat,label,joke})}
  const hours=Math.floor(a.seconds/3600)
  const longest=a.longest
  if(hours>=40)add(number(hours)+' H',r.year+' · czas na żywo',
    'Gdyby to był etat po 40 godzin tygodniowo, licznik pokazałby już '+Math.floor(hours/40)+' tyg. pracy. Jacek, zapytaj czat, czy w tej firmie dają urlop.')
  if(longest.span>=8*3600)add(durationLabel(longest.span),shortDay(longest.day)+' · najdłuższy stream',
    'O '+longest.at+' Jacek odpalił stream. Po ośmiu godzinach większość z nas zamknęłaby laptopa. Jacek dopiero rozgrzewał fotel.')
  if(a.streak>=5)add(a.streak+' dni','Najdłuższa seria',
    'Tyle dni z rzędu na żywo. Nawet przycisk „Rozpocznij transmisję” zaczął chodzić do pracy z przyzwyczajenia.')
  if(a.night>=3600)add(durationLabel(a.night),'Między 00:00 a 06:00',
    'Tyle czasu na nocnej zmianie. Gdyby za każdą godzinę wpadał dodatek, czat już dawno miałby trzynastkę.')
  if(facts.length<2)add(a.usual,'Najczęstsza godzina startu',
    'O tej porze najłatwiej było trafić na start. Kalendarz Jacka ma dwa tryby. „Zaraz odpalam” i „o, już jutro”.')
  if(facts.length<2)add(durationLabel(a.seconds),'Zapisane transmisje · '+a.list.length,
    'Tyle udało się odnaleźć w archiwum. Resztę sezonu najwyraźniej trzeba odblokować, pytając najstarszych widzów na czacie.')
  return [facts[0],...clips.slice(0,1),...facts.slice(1),...clips.slice(1)]
}
export function answer(data,question,last={}){
  const q=clean(question).replace(/[^\w\s:]+/g,' ').replace(/\s+/g,' ').trim()
  const year=q.match(/\b20\d\d\b/)?.[0]||(/^(a |i |wtedy|jeszcze|inne|podobne|pokaz podobne|w tym roku)/.test(q)?last.year:'')
  const ask=q.replace(/\b20\d\d\b/g,' ').trim()
  const ctx={year,ask:(!ask||/^(a|a w|w|a z|z|a rok|a w roku|a z roku)$/.test(ask))&&last.ask?last.ask:ask}
  const text=ctx.ask
  const pool=year?data.filter(c=>c.year===year):data
  const when=year?' w '+year+' roku':' w archiwum'
  const reply=(message,items=[],term='')=>({message,items:items.slice(0,3),term,ctx:{...ctx,seed:items[0]}})
  if(!pool.length)return reply('Nie mam klipów'+when+'. Spróbuj wybrać inny rok.')
  if(/podobn|wiecej takich/.test(text)&&last.seed){
    const next=related(last.seed,pool)
    if(next.length)return reply('Podobne do „'+last.seed.title+'” według tytułów i gier.',next)
  }
  if(/^(hej|hejka|czesc|siema|pomoc|kim jestes|witaj)\b/.test(text))return reply('Siema! Mogę znaleźć klip, porównać wyniki kliperów albo pokazać hity konkretnego roku. Zapytaj np. „Kto zrobił najwięcej klipów w 2021?”')
  if(/kto|kliper|autor|jaka gra|w co|najczes|kategoria/.test(text)&&/najwiecej|najczes|najlepsz|lider|top|popular|krol|w co|jaka gra/.test(text)){
    const key=/gra|gry|gier|w co|kategor/.test(text)?'game':'author'
    const top=leader(pool,key)
    if(!top)return reply('W tych klipach brakuje informacji o autorze.')
    return reply((key==='game'?'Najczęstsza kategoria':'Lider kliperów')+when+' to '+top[0]+' • '+clipCount(top[1])+'.',pool.filter(c=>c[key]===top[0]).sort(titleOrder),top[0])
  }
  const phrase=text.replace(/\b(ile|liczba|bylo|jest|ma|maja|mial|powstalo|stworzyl|zrobil|zrobila|wyswietlen|odslon|lacznie|razem|suma|statystyki|podsumuj|podsumowanie|kto|hit|hity|najwiecej|najczesciej|ogladany|ogladane|popularne|losowy|losuj|wylosuj|cos|viral|rekordowy|polecasz|pierwszy|ostatni|najstarszy|najnowszy|najstarsze|najnowsze|ostatnie|pierwsze)\b/g,' ')
    .split(/\s+/).filter(w=>w&&!ignored.has(w)).join(' ')
  const byAuthor=phrase&&pool.filter(c=>clean(c.author||'')===phrase)
  const hits=byAuthor?.length?byAuthor:phrase?searchAI(pool,phrase):pool.slice()
  if(!hits.length || (!phrase&&!year&&!/ile|klip|losuj|polec|hit|statyst|podsum|wyswietl|popular|najlepsz/.test(text))){
    return reply('Nie znalazłem pewnego dopasowania. Znam tytuły, gry, daty i autorów. Spróbuj np. „rage z 2021” albo „Terraria”.')
  }
  if(/najstarsz|pierwsz|najnowsz|ostatni/.test(text)){
    const oldest=/najstarsz|pierwsz/.test(text)
    const c=hits.sort((a,b)=>a.date.localeCompare(b.date))[oldest?0:hits.length-1]
    return reply((oldest?'Najstarszy':'Najnowszy')+' pasujący klip pochodzi z dnia '+c.short+'.',[c],phrase)
  }
  const sorted=hits.sort(titleOrder)
  if(/ile|liczba|statyst|podsum|suma/.test(text)){
    const views=hits.reduce((s,c)=>s+c.views,0)
    return reply('Wynik'+when+' to '+clipCount(hits.length)+' i łącznie '+viewCount(views)+'.',sorted,phrase)
  }
  if(/losuj|losowy|polec/.test(text)){
    const c=hits[Math.floor(Math.random()*hits.length)]
    return reply('Mój typ na dziś to „'+c.title+'”.',[c],phrase)
  }
  if(/kiedy/.test(text))return reply('Najwcześniejszy pasujący klip pochodzi z dnia '+[...hits].sort((a,b)=>a.date.localeCompare(b.date))[0].short+'. Oto najpopularniejsze.',sorted,phrase)
  return reply('Mam '+clipCount(hits.length)+when+'. Na prowadzeniu „'+sorted[0].title+'” ('+number(sorted[0].views)+' wyśw.).',sorted,phrase)
}
