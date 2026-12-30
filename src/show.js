import {clipCount,number,viewCount} from './archive.js'
import {durationLabel,shortDay} from './activity.js'
import {tags,themeMatch} from './intelligence.js'

// The score is a joke. These three caps are game rules, not labor statistics.
export function jokeIndex(a){
  if(!a.list.length)return null
  const rows=[
    ['Czas na żywo',a.seconds,1000,45],
    ['Średnia transmisja',a.mean,6,30],
    ['Nocą • 00–06',a.night,20,25]
  ].map(([label,seconds,cap,weight])=>({label,seconds,cap,weight,points:Math.round(weight*Math.min(1,seconds/(cap*3600)))}))
  const value=rows.reduce((s,row)=>s+row.points,0)
  const comments=value>=80?[
    'Stan krytyczny. Urząd pracy rozpoczął obserwację kanału.',
    'Jacek ma już tyle godzin na Twitchu, że fotel powinien dostać dodatek stażowy.',
    'Czat przyznał Rejtanowi urlop. Rejtan zapytał, czy można z niego streamować.'
  ]:value>=45?[
    'CV gotowe. W rubryce „dyspozycyjność” wpisano „po streamie”.',
    'Rejtan ustawił status „szukam pracy”. W kategorii Just Chatting.',
    'Szef pyta, czy Jacek weźmie drugą zmianę. Jacek pyta, w jaką grę.'
  ]:[
    'Podejrzanie mało godzin. Ktoś tu chyba ma życie poza Twitchem.',
    'Urząd pracy zamknął kartę. Na wszelki wypadek zostawił follow.',
    'Fotel gamingowy zgłosił zaginięcie właściciela. Ostatnio widziany offline.'
  ]
  return {rows,value,comments}
}

export const tiers=[
  [1,'Common','#e4edf7'],[2,'Uncommon','#7bffa1'],[5,'Rare','#65c1ff'],
  [10,'Epic','#cc8bff'],[25,'Legendary','#ffd16b'],[50,'Mythic','#ff607d'],
  [100,'Rejtan Exclusive','#86ffe2']
]
export const rarity=n=>tiers.findLastIndex(([min])=>n>=min)
export const login=s=>s.trim().replace(/^@/,'').toLowerCase()
export function viewerProfile(archive,nick){
  const pos=archive.authors.findIndex(a=>login(a.name)===login(nick))
  if(pos<0)return null
  const author=archive.authors[pos]
  const ranked=author.items
  const sorted=[...ranked].sort((a,b)=>a.date.localeCompare(b.date))
  const counts=new Map()
  for(const item of ranked)counts.set(item.game,(counts.get(item.game)||0)+1)
  const [game,count]=[...counts].sort((a,b)=>b[1]-a[1])[0]
  const tier=rarity(ranked.length)
  const share=(100*ranked.length/archive.ranked.length).toLocaleString('pl-PL',{maximumFractionDigits:2})+'%'
  const viewer={...author,first:sorted[0],last:sorted.at(-1),top:ranked[0],rank:pos+1,total:archive.authors.length,
    game,count,tier,share,rarity:tiers[tier][1],accent:tiers[tier][2]}
  return {viewer,year:'Widz',ranked,colors:['#332368','#9653fe',viewer.accent],
    scenes:[['profile','Twój wynik'],['memory','Pierwszy i ostatni'],['best','Twój hit'],['personal','AI Roast'],['card','Twoja karta']]}
}
export function personalRoasts(v){
  const topics=[
    ['Jumpscare','panika strach','Kiedy Jacek podskakuje, u Ciebie drga tylko palec na skrócie do klipów.'],
    ['Rage','wściekły złość','Jacek traci cierpliwość, Ty zyskujesz materiał. To się nazywa współpraca.'],
    ['Śmiech','zabawny żart','Zamiast napisać XD na czacie, wystawiasz śmiech na wieczną ekspozycję.'],
    ['Wędkarstwo','ryby wędka','Rejtan łowi ryby, Ty łowisz Rejtana. Łańcuch pokarmowy Twitcha jest kompletny.'],
    ['Odklejka','absurd szaleństwo','Jacek gubi wątek, a Ty natychmiast robisz z niego materiał dowodowy.'],
    ['Popis','zwycięstwo rekord','Ktoś musi dokumentować te zwycięstwa, zanim Jacek włączy kolejną rundę.'],
    ['Rozmowy','opowiada rozmowa','Wystarczyłby podcast, ale po co rezygnować z widoku fotela?'],
    ['Rozgrywka','gracz gra','Jacek gra, Ty robisz zapis gry. W końcu ktoś tu pamięta o zapisywaniu.']
  ]
  const picks=topics.flatMap(([tag,query,line])=>{
    const pool=v.items.filter(c=>tags(c).includes(tag))
    if(!pool.length)return []
    const {clip,score}=themeMatch(pool,query)
    return [{clip,score:score+.12*Math.log(pool.length),label:tag+' · '+clipCount(pool.length),joke:v.name+', '+line[0].toLowerCase()+line.slice(1)}]
  }).sort((a,b)=>b.score-a.score)
  return [picks[0],{clip:v.top,label:viewCount(v.top.views),
    joke:v.name+', '+(v.items.length===1?'jeden klip i już własna karta. To chyba najkrótsza droga na czerwony dywan.':
      v.rank<=3?'miejsce #'+v.rank+' w historii kanału. Twitch powinien wysłać Ci zapasową klawiaturę.':
      'masz już '+v.share+' archiwum. Jeszcze chwila i zaczniesz pobierać czynsz od Jacka.')},
    {clip:v.first,label:v.game+' · '+clipCount(v.count),joke:'Od '+v.first.short+' zbierasz dowody. Ulubiona kategoria? '+v.game+'. Jacek, czas poprosić o dostęp do akt.'}
  ].filter(Boolean)
}

export function awardsFor(r){
  const {ranked,live,authors}=r
  const suffix=r.all?' wszech czasów':' roku'
  const awards=[]
  for(const [name,tag] of [['Krzyk',null],['Rage','Rage'],['Jumpscare','Jumpscare'],['Odklejka','Odklejka'],['Największa wpadka','Wpadka']]){
    const clip=ranked.find(c=>tag?tags(c).includes(tag):/\b(?:o?krzy+y?[kc]|wrzask|scream|głośno|darcie)|uwaga na?\s*uszy/i.test(c.title))
    if(clip)awards.push({name:name+suffix,clip,title:clip.title,detail:viewCount(clip.views)+' · '+clip.short,
      rule:tag?'Najwięcej wyświetleń z tagiem „'+tag+'”':'Najwięcej wyświetleń wśród tytułów sugerujących krzyk'})
  }
  if(ranked.length){
    const clip=ranked.reduce((a,b)=>b.views<a.views?b:a)
    awards.push({name:'Niedoceniony klip'+suffix,clip,title:clip.title,detail:viewCount(clip.views)+' · '+clip.short,rule:'Najmniej wyświetleń, przy remisie najstarszy klip'})
  }
  if(authors.length){
    const a=authors[0]
    awards.push({name:'Kliper'+suffix,clip:a.items[0],title:a.name,detail:clipCount(a.items.length)+' · '+viewCount(a.views),rule:'Najwięcej klipów, przy remisie decydują wyświetlenia'})
  }
  if(live.longest){
    const s=live.longest
    const clip=ranked.find(c=>Date.parse(c.date)>=Date.parse(s.start)&&Date.parse(c.date)<Date.parse(s.start)+s.seconds*1000)
    awards.push({name:'Transmisja'+suffix,clip,title:s.title||shortDay(s.day),detail:durationLabel(s.span)+' · '+shortDay(s.day),rule:'Najdłuższa zarejestrowana transmisja'})
  }
  return awards
}

export function quizFor(r){
  const questions=[]
  function add(text,correct,unit,detail){
    const step=Math.max(1,Math.round(correct*.23))
    const offset=(correct+questions.length+Number(r.all))%4
    const options=[correct]
    for(const delta of [-1,1,2,-2,3]){
      const n=correct+delta*step
      if(n>0&&options.length<4)options.push(n)
    }
    options.sort((a,b)=>a-b)
    const rotate=(options.indexOf(correct)-offset+4)%4
    const values=options.slice(rotate).concat(options.slice(0,rotate))
    questions.push({text,options:values.map(n=>number(n)+unit),correct:values.indexOf(correct),detail})
  }
  const a=r.live
  if(a.longest){
    const sec=a.longest.span
    const hours=sec>=3600
    add('Ile pełnych '+(hours?'godzin':'minut')+' trwała najdłuższa zapisana transmisja?',Math.floor(sec/(hours?3600:60)),hours?' godz.':' min',shortDay(a.longest.day)+' · '+durationLabel(sec))
  }
  if(r.ranked.length)add('Ile klipów trafiło do archiwum?',r.ranked.length,'',clipCount(r.ranked.length)+' · '+viewCount(r.views))
  if(r.authors.length)add('Ilu różnych kliperów podpisało te momenty?',r.authors.length,'','Najwięcej klipów ma '+r.authors[0].name+'.')
  if(questions.length<3&&a.peak)add('Ilu widzów było jednocześnie na rekordowym live?',a.peak,'','Rekord w dostępnych pomiarach TwitchTrackera.')
  if(questions.length<3&&a.liveDays)add('W ilu dniach zarejestrowano transmisję?',a.liveDays,'','Liczymy dni według polskiego czasu.')
  if(questions.length<3&&r.days)add('Z ilu różnych dni pochodzą klipy?',r.days,'','W archiwum mamy '+clipCount(r.ranked.length)+'.')
  return questions
}
