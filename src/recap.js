import {activity,achievements,archiveSegments} from './activity.js'
import {awardsFor,jokeIndex,quizFor} from './show.js'
const palette={
  all:['#3c229c','#ee4fbb','#a6ffce'],
  2020:['#26388e','#c546ff','#fff3a1'],
  2024:['#095468','#009ac4','#ffcb76'],
  2018:['#ab3212','#ff7e37','#fff680'],
  2019:['#173fa6','#468aff','#acfff7'],
  2021:['#006450','#04b78c','#f5ff50'],
  2022:['#5c1596','#ff56a6','#74feff'],
  2023:['#af213f','#ff7439','#fff188'],
  2025:['#005589','#00b9bf','#bfff78'],
  2026:['#5515c4','#a14cff','#dbff42']
}
export const months='Sty Lut Mar Kwi Maj Cze Lip Sie Wrz Paź Lis Gru'.split(' ')
export const monthNames='Styczeń Luty Marzec Kwiecień Maj Czerwiec Lipiec Sierpień Wrzesień Październik Listopad Grudzień'.split(' ')
function ranking(clips,field){
  const groups=new Map()
  for(const c of clips){
    const name=c[field]?.trim()
    if(!name)continue
    const key=field==='author'?name.toLowerCase():name
    if(!groups.has(key))groups.set(key,{name,views:0,items:[]})
    const group=groups.get(key)
    group.items.push(c)
    group.views+=c.views
  }
  return [...groups.values()].sort((a,b)=>b.items.length-a.items.length || b.views-a.views || a.name.localeCompare(b.name,'pl'))
}
export const sum=(items,key)=>items.reduce((acc,c)=>acc+c[key],0)
export function recap(clips,choice,parts=archiveSegments){
  const all=choice==='all',year=all?'All Time':choice
  const ranked=clips.filter(c=>all||c.year===choice).sort((a,b)=>b.views-a.views || a.date.localeCompare(b.date))
  const live=activity(ranked,choice,parts)
  if(!live.dates.length)return null
  const badges=achievements(ranked,live)
  const byMonth=monthNames.map((name,i)=>({name,items:ranked.filter(c=>Number(c.day.slice(5,7))===i+1)}))
  const peak=byMonth.reduce((best,m)=>m.items.length>best.items.length?m:best)
  const authors=ranking(ranked,'author'),games=ranking(ranked,'game')
  const scenes=[['cover','Start']]
  if(live.list.length)scenes.push(['broadcasts','Transmisje'])
  scenes.push(['activity','Aktywność'])
  if(ranked.length)scenes.push(['numbers','W liczbach'],['hits',all?'Hit archiwum':'Klip roku'])
  if(ranked.length>1){
    scenes.push(['calendar','Kalendarz'])
    if(games.length>1)scenes.push(['games','Kategorie'])
    if(authors.length)scenes.push(['authors','Autorzy klipów'])
  }
  const index=jokeIndex(live)
  if(index)scenes.push(['index','Indeks bezrobocia'])
  scenes.push(['badges','Odznaki'],['awards','Rejtan Awards'],['roast','AI Roast'],['final','Pamiątka'])
  // Sum integer milliseconds so the ranking order can't change rounding at half a second.
  const milliseconds=ranked.reduce((total,c)=>total+Math.round(c.seconds*1000),0)
  const periods=all?live.years.map(name=>({name,items:ranked.filter(c=>c.year===name)})):byMonth
  const result={year,all,live,badges,periods,ranked,authors,games,byMonth,peak,scenes,index,colors:palette[choice]||palette[2026],
    views:sum(ranked,'views'),seconds:Math.round(milliseconds/1000),days:new Set(ranked.map(c=>c.day)).size}
  result.awards=awardsFor(result)
  result.quiz=quizFor(result)
  const before=['activity',ranked.length?'hits':'badges','awards']
  result.quiz.forEach((q,i)=>scenes.splice(scenes.findIndex(([id])=>id===before[i]),0,['quiz'+i,'Quiz '+(i+1)]))
  return result
}
export const timeSum=s=>s<60?s+' s':Math.floor(s/60)+' min '+s%60+' s'

