export const bucket='rejtan-cinema'
export const uploadMax=50000000
export function configOK(c){
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c?.url)&&/^sb_publishable_[a-zA-Z0-9_-]+$/.test(c?.publishableKey)
}
export function videoLink(input){
  try{
    const u=new URL(input)
    if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=4096)return u.href
  }catch{}
  return ''
}
export function position(room,now,lag=0){
  if(!room?.film)return 0
  const t=room.seconds+(room.mode==='playing'?Math.max(0,now-room.changed)/1000:0)
  return Math.min(Math.max(0,t-lag),room.film.duration)
}
export function screening(room,now){
  return !!room?.film&&(room.mode!=='playing'||position(room,now)<room.film.duration)
}
export function drift(target,current,playing){
  const gap=target-current
  if(Math.abs(gap)>(playing?1.1:.01))return {seek:target,rate:1}
  return {rate:playing&&Math.abs(gap)>.18?1+Math.sign(gap)*.05:1}
}
export function timecode(s){
  const t=Math.max(0,Math.floor(s||0))
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].slice(t>=3600?0:1).map(x=>String(x).padStart(2,'0')).join(':')
}
export function sameFile(film,file,duration){
  return file.size===film.bytes&&Math.abs(duration-film.duration)<.5
}
export function inspectVideo(src){
  return new Promise((resolve,reject)=>{
    const video=document.createElement('video')
    const timer=setTimeout(()=>finish(),22000)
    function finish(seconds){
      clearTimeout(timer)
      video.onerror=video.onloadedmetadata=null
      video.removeAttribute('src')
      video.load()
      if(Number.isFinite(seconds)&&seconds>0&&seconds<=86400)resolve(seconds)
      else reject(Error('Nie udało się odczytać MP4. Sprawdź format, uprawnienia i bezpośredni adres filmu.'))
    }
    video.onloadedmetadata=()=>finish(video.duration)
    video.onerror=()=>finish()
    video.preload='metadata'
    video.src=src
  })
}
