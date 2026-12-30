const palette={
  2018:['#ab3212','#ff7e37','#fff680'],
  2019:['#173fa6','#468aff','#acfff7'],
  2021:['#006450','#04b78c','#f5ff50'],
  2022:['#5c1596','#ff56a6','#74feff'],
  2023:['#af213f','#ff7439','#fff188'],
  2025:['#005589','#00b9bf','#bfff78'],
  2026:['#5515c4','#a14cff','#dbff42']
}
export const months='Sty Lut Mar Kwi Maj Cze Lip Sie Wrz Paź Lis Gru'.split(' ')
const monthNames='Styczeń Luty Marzec Kwiecień Maj Czerwiec Lipiec Sierpień Wrzesień Październik Listopad Grudzień'.split(' ')
function ranking(clips,field){
  const groups=new Map()
  for(const c of clips){
    const name=c[field]
    if(!name)continue
    if(!groups.has(name))groups.set(name,{name,views:0,items:[]})
    const group=groups.get(name)
    group.items.push(c)
    group.views+=c.views
  }
  return [...groups.values()].sort((a,b)=>b.items.length-a.items.length || b.views-a.views || a.name.localeCompare(b.name,'pl'))
}
export const sum=(items,key)=>items.reduce((acc,c)=>acc+c[key],0)
export function recap(clips,year){
  const ranked=clips.filter(c=>c.year===year).sort((a,b)=>b.views-a.views || a.date.localeCompare(b.date))
  if(!ranked.length)return null
  const byMonth=monthNames.map((name,i)=>({name,items:ranked.filter(c=>Number(c.day.slice(5,7))===i+1)}))
  const peak=byMonth.reduce((best,m)=>m.items.length>best.items.length?m:best)
  const authors=ranking(ranked,'author'),games=ranking(ranked,'game')
  const scenes=[['cover','Start'],['numbers','W liczbach'],['hits','Klip roku']]
  if(ranked.length>1){
    scenes.push(['calendar','Kalendarz'])
    if(games.length>1)scenes.push(['games','Kategorie'])
    if(authors.length)scenes.push(['authors','Autorzy klipów'])
  }
  scenes.push(['roast','AI Roast'],['final','Pamiątka'])
  // Sum integer milliseconds so the ranking order can't change rounding at half a second.
  const milliseconds=ranked.reduce((total,c)=>total+Math.round(c.seconds*1000),0)
  return {year,ranked,authors,games,byMonth,peak,scenes,colors:palette[year]||palette[2026],
    views:sum(ranked,'views'),seconds:Math.round(milliseconds/1000),days:new Set(ranked.map(c=>c.day)).size}
}
export const timeSum=s=>s<60?s+' s':Math.floor(s/60)+' min '+s%60+' s'

