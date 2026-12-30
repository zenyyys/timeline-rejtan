import {readFile,writeFile,rename} from 'node:fs/promises'

const channel='155748632'
const file='src/streams.json'
const stamp=x=>Date.parse(x.start)
export function duration(text){
  const m=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(text)
  if(!m)return 0
  return (+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0)
}
function decode(s){
  const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}
  return s.replace(/<[^>]*>/g,'').trim().replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(all,x)=>
    x.startsWith('#')?String.fromCodePoint(Number(x.slice(1).replace(/^x/i,'0x'))):entities[x]||all)
}
// The public table shows UTC times, durations in minutes and sampled audiences.
export function historyRows(html){
  if(!html.includes('rejtan2137:155748632')&&!/id:\s*155748632\b/.test(html))throw Error('Inny kanał')
  const table=html.match(/<table id="streams"[^>]*>([\s\S]*?)<\/table>/)?.[1]
  if(!table||!table.includes('Avg Viewers')||!table.includes('Duration'))throw Error('Brak tabeli')
  const list=[]
  for(const row of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)){
    const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(m=>decode(m[1]))
    if(!cells.length||!row[1].includes('Past Stream'))continue
    const [day,minutes,avg,peak,,,title]=cells
    const date=Date.parse(day.replace(' ','T')+':00Z')
    if(!Number.isFinite(date)||date<Date.UTC(2018,0,1)||!(+minutes>0&&+minutes<=60*24*31))continue
    const sample=avg&&peak&&+avg>=0&&+peak>=+avg?{avg:+avg,peak:+peak}:{}
    list.push({start:new Date(date).toISOString(),seconds:+minutes*60,title,...sample})
  }
  if(!list.length)throw Error('Brak pomiarów')
  return list
}
export async function videoRows(get){
  const videos=[],seen=new Set()
  let after
  const live=(await get('streams',{user_id:channel})).data[0]
  do{
    const page=await get('videos',{user_id:channel,type:'archive',first:100,...(after?{after}:{})})
    for(const v of page.data){
      if(v.user_id!==channel||v.type!=='archive'||!v.stream_id||v.stream_id===live?.id)continue
      const seconds=duration(v.duration)
      if(!seconds||!Number.isFinite(Date.parse(v.created_at)))continue
      videos.push({start:new Date(v.created_at).toISOString(),seconds,title:v.title,stream:v.stream_id,vod:v.id})
    }
    after=page.pagination?.cursor
    if(!after||seen.has(after))break
    seen.add(after)
  }while(after)
  return videos
}

// Keep expired VOD metadata. When both sources see a session, use Twitch's
// recording length and retain the separate audience sample from TwitchTracker.
export function mergeRows(old,history,videos,now=Date.now()){
  const byTime=new Map(),byId=new Map()
  for(const x of [...old,...history,...videos]){
    if(stamp(x)+x.seconds*1000>now)continue
    if(x.stream)byId.set(x.stream,x)
    else byTime.set(x.start,x)
  }
  const combined=[...byId.values()].map(v=>({...v}))
  for(const h of byTime.values()){
    const v=combined.find(x=>Math.abs(stamp(x)-stamp(h))<60000 ||
      (stamp(x)<stamp(h)+h.seconds*1000 && stamp(h)<stamp(x)+x.seconds*1000))
    if(!v)combined.push(h)
    else if(v.stream&&h.avg!=null)Object.assign(v,{avg:h.avg,peak:h.peak})
  }
  return combined.sort((a,b)=>a.start.localeCompare(b.start))
}
export async function syncBroadcasts(get,source){
  const old=JSON.parse(await readFile(file,'utf8').catch(e=>{if(e.code==='ENOENT')return '[]';throw e}))
  let history=[],videos=[]
  try{
    if(!source){
      const res=await fetch('https://twitchtracker.com/rejtan2137/streams',{signal:AbortSignal.timeout(15000)})
      if(!res.ok)throw Error('HTTP '+res.status)
      source=await res.text()
    }
    history=historyRows(source)
  }catch(e){console.warn('TwitchTracker • zachowano poprzednie dane.',e.message)}
  try{videos=await videoRows(get)}catch(e){console.warn('Twitch VOD • zachowano poprzednie dane.',e.message)}
  const merged=mergeRows(old,history,videos)
  if(!merged.length)throw Error('Brak historii transmisji')
  if(JSON.stringify(old)!==JSON.stringify(merged)){
    await writeFile(file+'.tmp',JSON.stringify(merged,null,2)+'\n')
    await rename(file+'.tmp',file)
  }
  console.log('Transmisje:',merged.length,'• TwitchTracker:',history.length,'• dostępne VOD:',videos.length)
}
