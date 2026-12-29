import {writeFile,rename,readFile} from 'node:fs/promises'
import {thumbnails} from './thumbnails.mjs'

const login = 'rejtan2137'
const broadcaster = '155748632'
const clips = new Map()
let channel
async function get(url,options) {
  const res = await fetch(url,{...options,signal:AbortSignal.timeout(30000)})
  if(!res.ok) throw new Error(new URL(url).pathname + ' HTTP ' + res.status)
  return res.text()
}

// Public channel listings are limited. Keep earlier snapshots across refreshes.
async function publicListings(){
  const old = await readFile('public/clips.json','utf8').catch(err=>{
    if (err.code !== 'ENOENT') throw err
  })
  if(old) for(const c of JSON.parse(old).clips) clips.set(c.slug,c)
  const html = await get('https://www.twitch.tv/'+login+'/clips')
  const client = html.match(/clientId="([a-z0-9]+)"/i)?.[1]
  if (!client) throw new Error('Public Twitch client unavailable')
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
    for (const {node:c} of page.edges) {
      clips.set(c.slug,{slug:c.slug,title:c.title.trim() || 'Klip bez tytułu',date:c.createdAt,
        seconds:c.durationSeconds,views:c.viewCount,thumbnail:c.thumbnailURL,
        game:c.game?.displayName || 'Inne',author:c.curator?.displayName || null})
    }
    console.log(period,page.edges.length)
  }
}

await publicListings()
if(!clips.size) throw new Error('No clips found')
console.log('Klipy:', clips.size)
const result={channel,updated:new Date().toISOString(),clips:[...clips.values()].sort((a,b)=>b.date.localeCompare(a.date))}
await thumbnails(result)
await writeFile('public/clips.json.tmp',JSON.stringify(result,null,2)+'\n')
await rename('public/clips.json.tmp','public/clips.json')
