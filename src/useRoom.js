import {useEffect,useRef,useState} from 'react'
import {configOK} from './cinema.js'

const home=()=>location.origin+location.pathname
const clean=()=>history.replaceState(null,'',location.pathname+'#cinema')
export const cinemaCallback=()=>new URLSearchParams(location.search).has('code')||/[?#&]error(_description)?=/.test(location.href)
const empty={room:null,offset:0,host:false,session:false,status:'loading',error:''}

export function useRoom(inside){
  const [state,set]=useState(empty)
  const [client,connect]=useState(null)
  const [attempt,retry]=useState(0)
  const latest=useRef(-1)
  const reset=()=>{connect(null);latest.current=-1;set(empty);retry(i=>i+1)}
  const fail=error=>set(s=>({...s,error}))
  useEffect(()=>{
    let closed=false
    async function init(){
      const res=await fetch(import.meta.env.BASE_URL+'cinema.json',{cache:'no-cache'})
      if(!res.ok)throw Error()
      const c=await res.json()
      if(closed)return
      if(!configOK(c)){
        set({...empty,status:c.url||c.publishableKey?'error':'setup'})
        return
      }
      const {createClient}=await import('@supabase/supabase-js')
      if(closed)return
      const db=createClient(c.url,c.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:false}})
      if(cinemaCallback()){
        const code=new URLSearchParams(location.search).get('code')
        clean()
        if(!code||(await db.auth.exchangeCodeForSession(code)).error)fail('Nie udało się dokończyć logowania przez Twitcha.')
      }
      if(!closed)connect(db)
    }
    init().catch(()=>{if(!closed)set({...empty,status:'error'})})
    return ()=>{closed=true}
  },[attempt])

  function accept(result,start){
    if(!result?.room||result.room.revision<latest.current)return
    latest.current=result.room.revision
    const now=Date.now()
    const offset=result.now-(start+now)/2
    set(s=>({...s,room:result.room,host:!!result.host,status:'ready',
      offset:now-start<3000||!s.room?offset:s.offset}))
  }
  useEffect(()=>{
    if(!client)return
    let stopped=false,channel,timer,connected=false,generation=0
    async function read(){
      if(stopped||(!inside&&document.hidden))return
      const gen=++generation
      clearTimeout(timer)
      const start=Date.now()
      const {data,error}=await client.rpc('cinema_read').abortSignal(AbortSignal.timeout(14000))
      if(stopped||gen!==generation)return
      if(error||!data?.room)set(s=>({...s,status:'error',host:false}))
      else accept(data,start)
      timer=setTimeout(read,inside?connected&&!error?60000:5000:90000)
    }
    const {data:auth}=client.auth.onAuthStateChange((event,session)=>{
      if(stopped)return
      set(s=>({...s,session:!!session,host:!!session&&s.host}))
      setTimeout(read,0)
    })
    if(inside){
      channel=client.channel('cinema-room').on('postgres_changes',
        {event:'UPDATE',schema:'public',table:'cinema_room'},read).subscribe(status=>{
          connected=status==='SUBSCRIBED'
          read()
        })
    }
    read()
    document.addEventListener('visibilitychange',read)
    window.addEventListener('online',read)
    return ()=>{
      stopped=true
      clearTimeout(timer)
      auth.subscription.unsubscribe()
      if(channel)client.removeChannel(channel)
      document.removeEventListener('visibilitychange',read)
      window.removeEventListener('online',read)
    }
  },[client,inside])

  async function command(action,movie=null,point=null){
    if(!state.host||!state.room)return
    fail('')
    const start=Date.now()
    const {data,error}=await client.rpc('cinema_command',{action,expected:state.room.revision,movie,point})
      .abortSignal(AbortSignal.timeout(15000))
    if(error){
      fail(error.message.includes('stale version')?'Drugi prowadzący zmienił seans. Sprawdź aktualny stan.':'Nie udało się zapisać zmiany. Sprawdź uprawnienia i połączenie.')
      const t=Date.now()
      const fresh=await client.rpc('cinema_read')
      if(fresh.data)accept(fresh.data,t)
      return false
    }
    accept(data,start)
    return true
  }
  async function login(){
    fail('')
    const {error}=state.session?await client.auth.signOut({scope:'local'}):
      await client.auth.signInWithOAuth({provider:'twitch',options:{redirectTo:home()}})
    if(error)fail('Błąd połączenia z Twitchem. Spróbuj ponownie.')
  }
  return {...state,client,command,login,retry:reset,fail}
}
