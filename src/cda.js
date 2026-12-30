// Store only the canonical watch link. Never accept arbitrary iframe HTML or pass through URL parameters.
export function cdaLink(input){
  if(typeof input!=='string')return ''
  const text=input.trim()
  try{
    const url=new URL(/^https?:\/\//i.test(text)?text:'https://'+text)
    if(url.username||url.password||url.port)return ''
    const path=url.hostname==='ebd.cda.pl'?/^\/\d{1,4}x\d{1,4}\/([a-z0-9]{5,32})\/?$/i:
      ['www.cda.pl','cda.pl','m.cda.pl'].includes(url.hostname)?/^\/video\/([a-z0-9]{5,32})\/?$/i:null
    const id=path?.exec(url.pathname)?.[1]
    return id?'https://www.cda.pl/video/'+id:''
  }catch{return ''}
}

export function cdaEmbed(input,seconds=0,autoplay=true){
  const link=cdaLink(input)
  if(!link)return ''
  const id=link.split('/').at(-1)
  const t=Number.isFinite(seconds)?Math.max(0,Math.floor(seconds)):0
  return 'https://ebd.cda.pl/1280x720/'+id+'?t='+t+'&autoplay='+(autoplay?1:0)
}

export function parseTime(value){
  const text=String(value??'').trim()
  if(!/^(?:\d{1,2}:)?\d{1,2}:[0-5]\d$/.test(text))return null
  const parts=text.split(':').map(Number)
  if(parts.length===3&&parts[1]>=60)return null
  const seconds=parts.reduce((s,n)=>s*60+n,0)
  return seconds<=86400?seconds:null
}

// Only playback changes should reload CDA, not the regular clock sample or an upcoming show.
export function cdaSessionKey(room){
  return [room.film.id,room.mode,room.changed,room.seconds].join('/')
}
