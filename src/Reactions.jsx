import React,{useEffect,useEffectEvent,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Eye,EyeOff,SmilePlus,X} from 'lucide-react'
import {catalogue,chatItems,listenChat,reactionChannel,sets} from './reactions.js'
import './reactions.css'

const preference='cinema.hideReactions'
const quick=['❤️','😂','Cinema','xdd','catJAM','OMEGALUL']
function useCatalogue(enabled){
  const [lists,setLists]=useState([[],[]])
  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(!enabled)return
    const controller=new AbortController()
    async function load(){
      const results=await Promise.allSettled(sets.map(async source=>{
        const res=await fetch(source.url,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])})
        if(!res.ok)throw Error()
        const entries=source.read(await res.json())
        if(!Array.isArray(entries))throw Error()
        return entries
      }))
      if(controller.signal.aborted)return
      setLists(old=>results.map((result,i)=>result.value??old[i]))
      fail(results.some(result=>result.status==='rejected'))
    }
    load()
    const timer=setInterval(()=>{if(!document.hidden)load()},15*60*1000)
    return ()=>{controller.abort();clearInterval(timer)}
  },[enabled,attempt])
  const data=useMemo(()=>catalogue(lists),[lists])
  return {data,failed,reload:()=>retry(n=>n+1)}
}

function Icon({item,flying=false}){
  const [broken,setBroken]=useState(false)
  if((!item.id&&!item.twitch)||broken)return <span>{item.name}</span>
  const moving=flying&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const src=item.twitch?'https://static-cdn.jtvnw.net/emoticons/v2/'+item.twitch+'/'+(moving?'default':'static')+'/dark/2.0':
    'https://cdn.7tv.app/emote/'+item.id+'/'+(moving?'2x.webp':item.thumb)
  return <img alt={item.name} draggable={false} loading={flying?'eager':'lazy'}
    src={src}
    onError={()=>setBroken(true)}/>
}

function Picker({data,failed,reload,pick,close,online}){
  const [filter,search]=useState('')
  const [group,select]=useState(-1)
  const items=data.items.filter(item=>(group===-1||item.source===group)&&item.name.toLowerCase().includes(filter.trim().toLowerCase()))
  return <section className="rx-picker" role="dialog" aria-label="Reakcje i emotki 7TV">
    <div className="rc-line">
      <strong>Reakcje</strong>
      <small data-online={online}>{online?'Dla całej sali':'Tylko u Ciebie'}</small>
      <button className="rc-right" onClick={close} aria-label="Zamknij reakcje"><X/></button>
    </div>
    <input type="search" autoFocus aria-label="Szukaj emotki" placeholder="Szukaj emotki, np. xdd" value={filter} onChange={e=>search(e.target.value)}/>
    <div className="rx-tabs">
      {['Wszystkie',...sets.map(s=>s.label)].map((label,i)=>
        <button key={label} aria-pressed={group===i-1} onClick={()=>select(i-1)}>{label}</button>)}
    </div>
    {failed&&<small>Problem z pobieraniem 7TV. <button onClick={reload}>Ponów</button></small>}
    <div className="rx-grid" key={group+filter}>
      {items.map(item=><button key={item.name} onClick={()=>pick(item)} title={item.name} aria-label={item.name}><Icon item={item}/></button>)}
      {!items.length&&<small>Brak wyników</small>}
    </div>
  </section>
}

export default function Reactions({stage,scope,client,local}){
  const [enabled,toggle]=useState(()=>{
    try{return localStorage.getItem(preference)!=='1'}catch{return true}
  })
  const catalogue=useCatalogue(enabled)
  const [open,show]=useState(false)
  const [online,connect]=useState(false)
  const [sprites,update]=useState([])
  const bus=useRef(null),trigger=useRef(null),bar=useRef(null)
  const last=useRef(0),uid=useRef(0)
  const {names,keys}=catalogue.data

  function close(){show(false);trigger.current?.focus({preventScroll:true})}
  useEffect(()=>{
    if(!open)return
    const outside=e=>{if(!bar.current?.contains(e.target))show(false)}
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();close()}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',key,true)
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key,true)}
  },[open])

  function fly(item){
    const edge=10+Math.random()*16
    const sprite={item,id:++uid.current,style:{left:(Math.random()<.5?edge:100-edge)+'%','--drift':(Math.random()*48-24)+'px'}}
    update(old=>[...old.slice(-13),sprite])
  }
  const receive=useEffectEvent((limit,key,line)=>{
    if(document.hidden)return
    const items=line?chatItems(line,names):[keys.get(key)]
    for(const item of items)if(item&&limit())fly(item)
  })
  useEffect(()=>{
    update([])
    connect(false)
    if(!enabled||!stage||local)return
    let tokens=8,lastUpdate=Date.now()
    const limit=()=>{
      const now=Date.now()
      tokens=Math.min(8,tokens+(now-lastUpdate)/280)
      lastUpdate=now
      if(tokens<1)return false
      tokens--
      return true
    }
    const stop=listenChat(line=>receive(limit,null,line))
    if(client)bus.current=reactionChannel(client,scope,key=>receive(limit,key),connect)
    return ()=>{stop();bus.current?.close();bus.current=null}
  },[enabled,stage,client,scope,local])

  function change(){
    show(false)
    toggle(!enabled)
    try{localStorage.setItem(preference,enabled?'1':'0')}catch{}
  }
  function pick(item){
    if(!stage||Date.now()-last.current<700)return
    last.current=Date.now()
    fly(item)
    bus.current?.send(item.key)
    if(open)close()
  }
  return <div className="rx-bar rc-right" ref={bar}>
    {enabled&&<>
      {quick.map(name=>names.get(name)).filter(Boolean).map(item=>
        <button key={item.name} className="rx-fast" title={item.name} aria-label={item.name} onClick={()=>pick(item)}><Icon item={item}/></button>)}
      <button ref={trigger} className="rx-open" aria-label="Reakcje i emotki 7TV" aria-expanded={open} aria-haspopup="dialog"
        title="Reakcje i emotki 7TV" onClick={()=>show(!open)}><SmilePlus size={17}/>7TV</button>
      {open&&<Picker {...catalogue} pick={pick} close={close} online={online}/>}
      {stage&&createPortal(<div className="rx-sky" aria-hidden="true">
        {sprites.map(s=><div key={s.id} className="rx-fly" style={s.style}
          onAnimationEnd={()=>update(old=>old.filter(x=>x.id!==s.id))}><Icon item={s.item} flying/></div>)}
      </div>,stage)}
    </>}
    <button onClick={change} aria-pressed={enabled} aria-label="Latające emotki" title={enabled?'Ukryj latające emotki':'Włącz latające emotki'}>
      {enabled?<Eye size={18}/>:<EyeOff size={18}/>}
    </button>
  </div>
}
