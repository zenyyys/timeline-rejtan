// Only public, read-only status calls. Twitch credentials stay in Actions.
export async function channelLive(signal,request=fetch){
  async function get(url){
    const response=await request(url,{
      signal:AbortSignal.any([signal,AbortSignal.timeout(6000)]),
      credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
    })
    if(!response.ok)throw Error('Channel status unavailable')
    return response
  }
  try{
    const response=await get('https://api.ivr.fi/v2/twitch/user?login=rejtan2137')
    const [user]=await response.json()
    if(user?.id==='155748632' && !user.banned){
      if(user.stream===null)return false
      if(user.stream?.type==='live' && user.stream.id)return true
    }
  }catch{if(signal.aborted)return null}
  try{
    const response=await get('https://decapi.me/twitch/uptime/rejtan2137')
    const value=(await response.text()).trim()
    if(/^rejtan2137 is offline\.?$/i.test(value))return false
    if(/^\d+ (?:day|hour|minute|second)s?(?:, \d+ (?:day|hour|minute|second)s?)*$/i.test(value))return true
  }catch{}
  return null
}

export function watchChannel(onChange){
  let timer,controller
  async function refresh(){
    clearTimeout(timer)
    controller?.abort()
    if(document.hidden)return
    controller=new AbortController()
    const {signal}=controller
    const live=await channelLive(signal)
    if(signal.aborted)return
    onChange(live)
    timer=setTimeout(refresh,60000)
  }
  document.addEventListener('visibilitychange',refresh)
  refresh()
  return ()=>{
    document.removeEventListener('visibilitychange',refresh)
    clearTimeout(timer)
    controller?.abort()
  }
}
