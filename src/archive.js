const zone = 'Europe/Warsaw'
const dateFormat = options => new Intl.DateTimeFormat('pl-PL', {timeZone: zone, ...options})
const monthFormat = dateFormat({month:'long',year:'numeric'})
const shortFormat = dateFormat({day:'numeric', month:'short',year:'numeric'})
const fullFormat = dateFormat({dateStyle:'long',timeStyle:'short'})
const numericFormat = new Intl.DateTimeFormat('sv-SE', {timeZone:zone})
export const number = n => new Intl.NumberFormat('pl-PL',{useGrouping:'always'}).format(n)
export const clipCount = n => number(n) + ' ' + (n===1?'klip':/^[234]$|[^1][234]$/.test(n)?'klipy':'klipów')
const plural=new Intl.PluralRules('pl-PL')
export const viewCount=n=>number(n)+' '+({one:'wyświetlenie',few:'wyświetlenia'}[plural.select(n)]||'wyświetleń')
const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')

export function prepare(c){
  const date = new Date(c.date)
  const day = numericFormat.format(date)
  const month = monthFormat.format(date)
  const seconds = Math.round(c.seconds)
  return {...c, year:day.slice(0,4), month:month[0].toUpperCase()+month.slice(1),
    day, short:shortFormat.format(date), full:fullFormat.format(date),
    duration:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),
    search:normalize([c.title,c.author,c.game,day,day.split('-').reverse().join('.'),month,fullFormat.format(date)].join(' '))}
}

export function filterClips(clips, {term,year,game}){
  const words = normalize(term).trim().split(/\s+/)
  const results = clips.filter(c=>(!year || c.year===year) && (!game || c.game===game)
    && words.every(word=>c.search.includes(word)))
  return results.reverse()
}

export const scales = ['Lata','Miesiące','Dni','Klipy']

// Each period keeps the real clips in chronological order, also for drill-down.
export function periods(clips,scale){
  const groups = []
  for (const clip of clips){
    const key = [clip.year,clip.day.slice(0,7),clip.day,clip.slug][scale]
    let group = groups.at(-1)
    if(group?.key!==key){
      group={key,year:clip.year,label:[clip.year,clip.month,clip.short,clip.short][scale],cover:clip,items:[]}
      groups.push(group)
    }
    group.items.push(clip)
    if (clip.views>group.cover.views) group.cover=clip
  }
  return groups
}

export function clipSrc(clip){
  return 'https://clips.twitch.tv/embed?'+new URLSearchParams({clip:clip.slug,parent:location.hostname,autoplay:'true'})
}
