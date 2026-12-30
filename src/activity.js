import archive from './streams.json' with {type:'json'}
import {number} from './archive.js'
const zone='Europe/Warsaw'
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
const clock=new Intl.DateTimeFormat('pl-PL',{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
const short=new Intl.DateTimeFormat('pl-PL',{timeZone:zone,day:'numeric',month:'short',year:'numeric'})
export const clockAt=t=>clock.format(t)
export const shortDay=d=>short.format(Date.parse(d+'T12:00Z'))
export const pad=n=>String(n).padStart(2,'0')
export function durationLabel(seconds){
  if(seconds==null)return 'Brak danych'
  if(seconds>0&&seconds<60)return '< 1 min'
  const minutes=Math.floor(seconds/60)
  return [minutes>=60&&number(Math.floor(minutes/60))+' godz.',(minutes%60||minutes<60)&&minutes%60+' min'].filter(Boolean).join(' ')
}
const dayNumber=d=>Date.parse(d+'T00:00Z')/86400000
// In Warsaw both 00:00 and 06:00 are unambiguous on DST transition days.
function localHour(day,h){
  const u=(day*24+h)*3600000
  return u-(Number(clockAt(u).slice(0,2))-h)*3600000
}
export function splitStream(stream){
  const start=Date.parse(stream.start),end=start+stream.seconds*1000
  const parts=[]
  for(let t=start;t<end;){
    const key=date.format(t),day=dayNumber(key),until=Math.min(end,localHour(day+1,0))
    if(until<=t)throw Error('Niepoprawna granica dnia transmisji')
    const night=Math.max(0,Math.min(until,localHour(day,6))-t)/1000
    parts.push({key,stream,seconds:(until-t)/1000,night,from:clockAt(t),to:until===localHour(day+1,0)?'24:00':clockAt(until)})
    t=until
  }
  return parts
}
const segments=archive.flatMap(splitStream)
export const recapYears=clips=>[...new Set([...clips.map(c=>c.year),...segments.map(p=>p.key.slice(0,4))])].sort().reverse()
export const archiveSegments=segments
export function activity(clips,choice,parts=segments){
  const all=choice==='all',days=new Map(),sessions=new Map()
  function getDay(key){
    if(!days.has(key))days.set(key,{key,seconds:0,parts:[],clips:[]})
    return days.get(key)
  }
  for(const clip of clips)if(all||clip.year===choice)getDay(clip.day).clips.push(clip)
  let seconds=0,night=0
  for(const p of parts){
    if(!all&&!p.key.startsWith(choice+'-'))continue
    seconds+=p.seconds
    night+=p.night
    const d=getDay(p.key)
    d.seconds+=p.seconds
    d.parts.push(p)
    const s=p.stream
    if(!sessions.has(s))sessions.set(s,{...s,day:p.key,span:0,at:clockAt(Date.parse(s.start))})
    sessions.get(s).span+=p.seconds
  }
  const dates=[...days.values()].sort((a,b)=>a.key.localeCompare(b.key))
  const liveDays=dates.filter(d=>d.seconds>0)
  const list=[...sessions.values()].sort((a,b)=>a.start.localeCompare(b.start))
  const samples=list.filter(s=>s.avg!=null)
  const longest=list.reduce((a,s)=>!a||s.span>a.span?s:a,null)
  const shortest=list.reduce((a,s)=>!a||s.span<a.span?s:a,null)
  const hours=Array(24).fill(0)
  for(const s of list)hours[Number(s.at.slice(0,2))]++
  let streak=0,run=0,last=null
  for(const d of liveDays){
    const n=dayNumber(d.key)
    run=last===n-1?run+1:1
    streak=Math.max(streak,run)
    last=n
  }
  const measured=samples.reduce((n,s)=>n+s.span,0)
  const average=measured?samples.reduce((n,s)=>n+s.span*s.avg,0)/measured:null
  return {dates,days,seconds,night,list,liveDays:liveDays.length,streak,longest,shortest,
    mean:list.length?seconds/list.length:null,average,peak:measured?Math.max(...samples.map(s=>s.peak)):null,
    samples:samples.length,usual:pad(hours.indexOf(Math.max(...hours)))+':00',
    years:[...new Set(dates.map(d=>d.key.slice(0,4)))]}
}

export function achievements(items,a){
  const has=a.list.length>0
  const rules=[
    ['marathon','Maratończyk','12 godz. na jednym live',a.longest?.span??null,12*3600,'time'],
    ['moon','Nocny marek','100 godz. między północą a 6 rano',has?a.night:null,100*3600,'time'],
    ['streak','Bez przerwy','7 kolejnych dni z transmisją',has?a.streak:null,7,'dni'],
    ['crown','Król klipów','100 klipów w archiwum',items.length,100,'klipów'],
    ['clock','Godzina 21:37','Start transmisji o 21:37',has?a.list.filter(x=>x.at==='21:37').length:null,1,'start'],
    ['crowd','Pełna sala','Minimum 10 widzów jednocześnie',a.peak,10,'widzów'],
    ['reel','Łowca chwil','Klipy w 30 różnych dniach',new Set(items.map(x=>x.day)).size,30,'dni'],
    ['games','Odkrywca','10 różnych kategorii Twitcha',new Set(items.filter(x=>x.game&&x.game!=='Inne').map(x=>x.game)).size,10,'kategorii']
  ]
  return rules.map(([id,name,rule,value,goal,unit])=>({id,name,rule,value,goal,
    progress:Math.min(1,(value||0)/goal),unlocked:value!=null&&value>=goal,
    result:value==null?'Brak pomiaru':unit==='time'?durationLabel(value):number(value)+' / '+goal}))
}
