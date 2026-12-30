import {setTimeout as wait} from 'node:timers/promises'
import {syncBroadcasts} from './broadcasts.mjs'

// Prefer single-page windows. Rankings can move between requests, so
// re-read dense windows in smaller pieces, overlapping by one second.
export async function collectClips(page,start,end){
  const found=new Map()
  async function visit(from,to){
    let cursor,count=0
    const seen=new Set()
    do{
      const result=await page(new Date(from).toISOString(),new Date(to).toISOString(),cursor)
      if(!Array.isArray(result.data)||!result.pagination)throw Error('Niepełna odpowiedź Helix')
      for(const row of result.data)found.set(row.id,row)
      count+=result.data.length
      cursor=result.pagination.cursor
      if(count>=800 || (cursor && (seen.has(cursor)||to-from>3600000))){
        if(to-from<=3000)throw Error('Nie można podzielić zakresu na krótsze okresy. Archiwum pozostaje bez zmian.')
        const mid=Math.round((from+to)/2000)*1000
        await visit(from,mid)
        await visit(mid-1000,to)
        return
      }
      if(cursor)seen.add(cursor)
    }while(cursor)
  }
  const span=30*86400000
  for(let from=start;from<end;from+=span){
    await visit(from===start?start:from-1000,Math.min(end,from+span))
  }
  return [...found.values()]
}

export async function helix(login,broadcaster,previous=[]){
  const {TWITCH_CLIENT_ID:client_id,TWITCH_CLIENT_SECRET:client_secret}=process.env
  if(!client_id||!client_secret)throw Error('Uzupełnij TWITCH_CLIENT_ID i TWITCH_CLIENT_SECRET w lokalnym pliku .env. Instrukcja w README.md.')
  const auth=await fetch('https://id.twitch.tv/oauth2/token',{
    method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials'}),
    signal:AbortSignal.timeout(30000),redirect:'error'
  })
  if(!auth.ok)throw Error('Twitch OAuth HTTP '+auth.status+'. Sprawdź dane aplikacji w .env.')
  const {access_token}=await auth.json()
  if(!access_token)throw Error('Brak tokenu aplikacji Twitch.')
  async function get(route,params){
    const url='https://api.twitch.tv/helix/'+route+'?'+new URLSearchParams(params)
    for(let n=0;;n++){
      const res=await fetch(url,{headers:{'Client-Id':client_id,Authorization:'Bearer '+access_token},
        signal:AbortSignal.timeout(30000),redirect:'error'})
      if(res.ok)return res.json()
      if(n>=3||!(res.status===429||res.status>=500))throw Error('Helix '+route+' HTTP '+res.status)
      const reset=Number(res.headers.get('ratelimit-reset'))*1000
      await wait(Math.max(1000*2**n,reset-Date.now()+1000))
    }
  }
  const user=(await get('users',{login})).data[0]
  if(user?.id!==broadcaster)throw Error('Niezgodny identyfikator kanału.')
  await syncBroadcasts(get)
  const channel={login,displayName:user.display_name,profileImageURL:user.profile_image_url}
  const dated=await collectClips((started_at,ended_at,after)=>{
    if(!after)console.log('Okres',started_at.slice(0,10),ended_at.slice(0,10))
    return get('clips',{broadcaster_id:broadcaster,first:'100',started_at,ended_at,...(after?{after}:{})})
  },Math.floor(Date.parse(user.created_at)/1000)*1000,Date.now())
  // The unfiltered ranking can include IDs missing from dated queries and vice versa.
  const records=new Map(dated.map(c=>[c.id,c]))
  // Changing page boundaries catches omissions around tied view counts.
  for(const size of [100,83,61,97,79]){
    const seen=new Set()
    const before=records.size
    let after
    do{
      const page=await get('clips',{broadcaster_id:broadcaster,first:String(size),...(after?{after}:{})})
      for(const c of page.data)records.set(c.id,c)
      after=page.pagination?.cursor
      if(!after||seen.has(after))break
      seen.add(after)
    }while(seen.size*size<1000)
    console.log('Ranking, strona po',size,'• nowe:',records.size-before)
    if(size<83&&records.size===before)break
  }
  console.log('Według dat:',dated.length,'• dodatkowe z rankingu:',records.size-dated.length)
  const missing=previous.filter(c=>!records.has(c.slug))
  for(let i=0;i<missing.length;i+=50){
    const page=await get('clips',missing.slice(i,i+50).map(c=>['id',c.slug]))
    for(const c of page.data)records.set(c.id,c)
  }
  const rows=[...records.values()]
  const ids=[...new Set(rows.map(c=>c.game_id).filter(Boolean))]
  const games=new Map()
  for(let i=0;i<ids.length;i+=100){
    const result=await get('games',ids.slice(i,i+100).map(id=>['id',id]))
    for(const g of result.data)games.set(g.id,g.name)
  }
  const clips=rows.map(c=>{
    if(c.broadcaster_id!==broadcaster||!/^[a-zA-Z0-9_-]+$/.test(c.id)||!Number.isFinite(Date.parse(c.created_at)))
      throw Error('Nieprawidłowe dane klipu z Helix.')
    return {slug:c.id,title:c.title.trim()||'Klip bez tytułu',date:c.created_at,
      seconds:c.duration,views:c.view_count,thumbnail:c.thumbnail_url,
      game:games.get(c.game_id)||'Inne',author:c.creator_name||null}
  })
  return {clips,channel}
}
