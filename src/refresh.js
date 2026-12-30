// Check in a visible tab. An open show, player, tour or chat keeps its snapshot.
export const refreshMs=30*60*1000
export function watchRelease(onUpdate){
  let checked=Date.now(),busy=false,stopped=false
  const controller=new AbortController()
  const current=document.querySelector('script[type="module"][src]')?.src
  async function check(){
    if(stopped||busy||document.hidden||Date.now()-checked<refreshMs)return
    checked=Date.now()
    busy=true
    try{
      const options={cache:'no-cache',signal:typeof AbortSignal.any==='function'
        ?AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]):controller.signal}
      const latest=await fetch(import.meta.env.BASE_URL+'clips.json',options)
      if(!latest.ok)return
      const data=await latest.json()
      let upgrade=false
      if(current){
        const res=await fetch(import.meta.env.BASE_URL+'index.html',options).catch(()=>null)
        if(res?.ok){
          const script=(await res.text()).match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1]
          upgrade=!!script&&new URL(script,res.url).href!==current
        }
      }
      if(!stopped&&data.clips?.length)onUpdate(data,upgrade)
    }catch{ /* Retry next cycle without disturbing the current timeline. */ }
    finally{busy=false}
  }
  // A visibility change can shift the next due check relative to the timer.
  const timer=setInterval(check,60000)
  document.addEventListener('visibilitychange',check)
  return ()=>{stopped=true;controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',check)}
}
