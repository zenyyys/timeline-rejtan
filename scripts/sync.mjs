import {writeFile,rename,readFile,appendFile} from 'node:fs/promises'
import {thumbnails} from './thumbnails.mjs'
import {helix} from './helix.mjs'

const login = 'rejtan2137'
const broadcaster = '155748632'
const clips = new Map()
let channel
async function get(url,options) {
  const res = await fetch(url,{...options,signal:AbortSignal.timeout(30000)})
  if(!res.ok) throw new Error(new URL(url).pathname + ' HTTP ' + res.status)
  return res.text()
}

function addClip(c){
  clips.set(c.slug,{slug:c.slug,title:c.title.trim() || 'Klip bez tytułu',date:c.createdAt,
    seconds:c.durationSeconds,views:c.viewCount,thumbnail:c.thumbnailURL,
    game:c.game?.displayName || 'Inne',author:c.curator?.displayName || null})
}
// Public channel listings are limited. Keep earlier snapshots across refreshes.
async function publicListings(file){
  const old = await readFile('public/clips.json','utf8').catch(err=>{
    if (err.code !== 'ENOENT') throw err
  })
  if(old){
    const saved=JSON.parse(old)
    channel=saved.channel
    for(const c of saved.clips) clips.set(c.slug,c)
  }
  const html = await get('https://www.twitch.tv/'+login+'/clips')
  const client = html.match(/clientId="([a-z0-9]+)"/i)?.[1]
  if (!client) throw new Error('Public Twitch client unavailable')
  if(file){
    if(!channel)throw Error('Najpierw uruchom npm run sync, aby wczytać dane kanału.')
    const raw=(await readFile(file,'utf8')).trim()
    const links=[...raw.matchAll(/(?:\/rejtan2137\/clip\/|clips\.twitch\.tv\/)([a-zA-Z0-9_-]+)/gi)]
    const ids=[...new Set(links.length?links.map(m=>m[1]):raw.split(/\s+/))].filter(id=>!clips.has(id))
    if(ids.some(id=>!/^[a-zA-Z0-9_-]+$/.test(id)))throw Error('Niepoprawny identyfikator klipu')
    const query='query PublicClip($slug:ID!) {clip(slug:$slug) {broadcaster {id} slug title createdAt durationSeconds viewCount thumbnailURL(width:480,height:272) game {displayName} curator {displayName}}}'
    for(let i=0;i<ids.length;i+=10){
      const batch=ids.slice(i,i+10)
      const payload=JSON.parse(await get('https://gql.twitch.tv/gql',{
        method:'POST',headers:{'Client-ID':client,'Content-Type':'text/plain'},
        body:JSON.stringify(batch.map(slug=>({query,variables:{slug}})))
      }))
      if(!Array.isArray(payload)||payload.length!==batch.length)throw Error('Niepełna odpowiedź Twitcha')
      for(const entry of payload){
        if(entry.errors)throw Error(entry.errors[0].message)
        const c=entry.data.clip
        if(c?.broadcaster?.id===broadcaster && batch.includes(c.slug))addClip(c)
      }
    }
    console.log('Dodane klipy z pliku:',ids.filter(id=>clips.has(id)).length)
    return
  }
  for(const period of ['ALL_TIME','LAST_MONTH','LAST_WEEK','LAST_DAY']){
    const query = `query ChannelClips($login:String!) {
      user(login:$login) { id displayName profileImageURL(width:150)
        clips(first: 100, criteria:{period: ${period}}) {
          edges {node {slug title createdAt durationSeconds viewCount
            thumbnailURL(width:480,height:272) game {displayName} curator {displayName}}}
        }
      }
    }`
    const payload = JSON.parse(await get('https://gql.twitch.tv/gql',{
      method:'POST', headers:{'Client-ID':client,'Content-Type':'text/plain'},
      body:JSON.stringify({query,variables:{login}})
    }))
    if (payload.errors) throw new Error(JSON.stringify(payload.errors))
    const {id, displayName, profileImageURL, clips:page} = payload.data.user
    if (id !== broadcaster) throw new Error('Unexpected channel')
    channel = {login,displayName,profileImageURL}
    for (const {node:c} of page.edges) addClip(c)
    console.log(period,page.edges.length)
  }
}

let baseline
if(process.argv[2]==='--all'){
  const previous=await readFile('public/clips.json','utf8').catch(err=>{
    if(err.code!=='ENOENT')throw err
  })
  baseline=previous && JSON.parse(previous)
  if(baseline)for(const c of baseline.clips)clips.set(c.slug,c)
  const snapshot=await helix(login,broadcaster,[...clips.values()])
  if(!snapshot.clips.length)throw Error('Brak wyników Helix. Zachowano poprzednią listę.')
  channel=snapshot.channel
  for(const c of snapshot.clips)clips.set(c.slug,c)
  console.log('Helix:',snapshot.clips.length,'• tylko w starszych kopiach:',clips.size-snapshot.clips.length)
}else await publicListings(process.argv[2])
if(!clips.size) throw new Error('No clips found')
console.log('Klipy:', clips.size)
const result={channel,updated:new Date().toISOString(),clips:[...clips.values()].sort((a,b)=>b.date.localeCompare(a.date))}
await thumbnails(result)
// A timestamp alone must not trigger a daily commit.
if(!baseline || JSON.stringify({...baseline,updated:result.updated})!==JSON.stringify(result)){
  await writeFile('public/clips.json.tmp',JSON.stringify(result,null,2)+'\n')
  await rename('public/clips.json.tmp','public/clips.json')
}
if(baseline && process.env.GITHUB_STEP_SUMMARY){
  await appendFile(process.env.GITHUB_STEP_SUMMARY,
    '### Archiwum Rejtana\n\nNowe klipy **'+(clips.size-baseline.clips.length)+'** · Łącznie **'+clips.size+'**\n')
}
