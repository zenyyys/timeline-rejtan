import React,{useEffect,useRef,useState} from 'react'
import {ArrowLeft,Clapperboard,Clock3,ExternalLink,FileVideo,History,ListVideo,LogIn,LogOut,Maximize,Minimize,PanelRight,Ticket,X} from 'lucide-react'
import {Face} from './Rejtan.jsx'
import Projection from './Projection.jsx'
import CinemaPanel from './CinemaPanel.jsx'
import {timecode} from './cinema.js'
import './cinema.css'
import Reactions from './Reactions.jsx'

const channel='https://www.twitch.tv/rejtan2137'
const when=ms=>new Date(ms).toLocaleString('pl-PL',{dateStyle:'medium',timeStyle:'short'})

function Audience(){
  return <svg viewBox="0 0 640 120" className="rc-audience" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <g id="rc-seat">
        <path fill="#130d21" d="M0 12h4V6h6V2h48v4h6v6h4v54H0Z"/>
        <path fill="#551833" d="M4 14h4V9h5V6h42v3h5v5h4v48H4Z"/>
        <path fill="#aa3550" d="M5 13h4V9h5V6h39v3H14v3H9v7H5Z"/>
        <path fill="#35142d" d="M8 49h4V24h5v-6h34v6h5v25h5v12H8Z"/>
        <path fill="#39122a" d="M0 38h7v24H0Zm61 0h7v24h-7Z"/>
      </g>
    </defs>
    {[0,1,2].map(n=><g key={n}>
      {Array.from({length:12},(_,i)=><use key={i} href="#rc-seat" x={i*68-(n===1?52:18)} y={24+n*34} opacity={n===0?.6:1}/>)}
      {n===1&&<g transform="translate(255 3) scale(2.4)">
        <path fill="#111021" d="M12 37v-9h4v-4h5v-4h12v4h4v3h5v10Z"/>
        <path fill="#dd9c58" d="M21 27h3v3h4v-3h3v6H21Z"/>
        <Face/>
        <path fill="#fff3ba" d="M34 28v-4h2v-3h4v2h2v-3h5v3h4v5Z"/>
        <path fill="#ffc469" d="M36 25h3v3h-3zm7-2h3v3h-3zm5 3h3v2h-3Z"/>
        <path fill="#feebce" d="M34 28h17l-2 11H36Z"/>
        <path fill="#ea3348" d="M34 28h3l2 11h-3Zm7 0h3v11h-3Zm7 0h3l-2 11h-3Z"/>
      </g>}
    </g>)}
  </svg>
}

function Lobby({room,offset,preview,stageRef}){
  const [now,tick]=useState(Date.now)
  const next=room?.upcoming
  useEffect(()=>{
    if(!next)return
    const id=setInterval(()=>tick(Date.now()),1000)
    return ()=>clearInterval(id)
  },[next])
  const left=next?Math.ceil((next.at-now-offset)/1000):0
  return <>
    <div className="rc-lobby" ref={stageRef}>
      <div className="rc-curtain"/><div className="rc-curtain rc-flip"/>
      <div className="rc-poster">
        <div className="rc-marquee">★　REJTAN 2137　★</div>
        <h1>Cinema</h1>
        {next?<><strong>{next.title}</strong><p>{when(next.at)} · {left>0?'Start za '+timecode(left):'Czekamy na prowadzącego'}</p></>:
          <p>Aktualnie nie trwa żaden seans</p>}
      </div>
      <Audience/>
    </div>
    <div className="rc-line rc-preview">
      <label className="rc-small"><FileVideo/>Sprawdź MP4<input type="file" accept=".mp4,video/mp4" onChange={e=>preview(e.target.files[0])}/></label>
      <small>Podgląd tylko na Twoim urządzeniu</small>
    </div>
    {!!room?.history.length&&<details className="rc-history"><summary><History/> Ostatnie seanse</summary>
      {room.history.map(h=><p key={h.at}>{h.title}<small>{when(h.at)}</small></p>)}
    </details>}
  </>
}

function Twitch({live}){
  const parent=encodeURIComponent(location.hostname)
  const [wide,resize]=useState(()=>window.innerWidth>=424)
  useEffect(()=>{
    const update=()=>resize(window.innerWidth>=424)
    window.addEventListener('resize',update)
    return ()=>window.removeEventListener('resize',update)
  },[])
  return <aside className="rc-twitch">
    <div className="rc-line">
      <a href={channel} target="_blank" rel="noopener noreferrer"><img src={import.meta.env.BASE_URL+'thumbs/avatar.webp'} alt=""/>Rejtan2137 <ExternalLink size={14}/></a>
      <span className="rc-right" data-live={!!live}>{live===null?'TWITCH':live?'● NA ŻYWO':'OFFLINE'}</span>
    </div>
    {wide&&live!==false?<iframe title="Podgląd Twitcha Rejtana" src={'https://player.twitch.tv/?channel=rejtan2137&parent='+parent+'&muted=true&autoplay=false'} allow="autoplay; fullscreen" allowFullScreen/>:
      !wide&&live!==false?<a className="rc-small" href={channel} target="_blank" rel="noreferrer">Otwórz kamerkę na Twitchu <ExternalLink/></a>:null}
    <a className="rc-chatlink" href={channel+'/chat'} target="_blank" rel="noopener noreferrer">Czat Twitch <ExternalLink size={14}/></a>
    <iframe className="rc-chat" title="Czat Twitcha Rejtana" src={'https://www.twitch.tv/embed/rejtan2137/chat?darkpopout&parent='+parent} allow="storage-access"/>
  </aside>
}

export default function Cinema({api,live,exit}){
  const {room,host,status,login,session,error,command,client}=api
  const screen=useRef(null)
  const [stage,setStage]=useState(null)
  const [panel,show]=useState(false)
  const [side,toggle]=useState(true)
  const [full,expand]=useState(false)
  const [files,save]=useState({})
  const [preview,choose]=useState(null)
  const [url,setURL]=useState('')
  const [bad,flag]=useState(false)
  const film=room?.film
  useEffect(()=>{
    if(film)choose(null)
  },[film?.id])
  useEffect(()=>{
    if(!preview){setURL('');return}
    const src=URL.createObjectURL(preview)
    flag(false)
    setURL(src)
    return ()=>URL.revokeObjectURL(src)
  },[preview])
  useEffect(()=>{
    const sync=()=>expand(!!document.fullscreenElement)
    const key=e=>{if(e.key==='Escape'&&!document.fullscreenElement&&!panel)expand(false)}
    document.addEventListener('fullscreenchange',sync)
    window.addEventListener('keydown',key)
    return ()=>{document.removeEventListener('fullscreenchange',sync);window.removeEventListener('keydown',key)}
  },[panel])
  async function fullscreen(){
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(full){expand(false);return}
    try{await screen.current.requestFullscreen()}catch{expand(true)}
  }
  function remember(id,file){save(s=>({...s,[id]:file}))}
  return <div className={'rc'+(full?' rc-full':'')} ref={screen}>
    <div className="rc-bar rc-line">
      <button className="rc-small" aria-label="Wróć do osi czasu" onClick={exit}><ArrowLeft/><span>Oś czasu</span></button>
      <strong><Clapperboard/>Rejtan <i>Cinema</i></strong>
      <div className="rc-right rc-line">
        {host&&<button className="rc-action" onClick={()=>show(true)}><ListVideo/>Kolejka</button>}
        {client&&<button className="rc-small" onClick={login} title={session?'Wyloguj':'Logowanie prowadzących przez Twitcha'}>
          {session?<LogOut/>:<LogIn/>}<span>{session?'Wyloguj':'Prowadzący'}</span>
        </button>}
      </div>
    </div>
    <div className={'rc-layout'+(side?'':' rc-wide')}>
      <div className="rc-main">
        <div className="rc-line rc-title">
          <Ticket/><b>{film?.title||preview?.name||'Sala kinowa'}</b>
          <Reactions stage={stage} client={preview&&!film?null:client} scope={film?.id||'lobby'} local={!!preview&&!film}/>
          <button onClick={()=>toggle(!side)} title={side?'Ukryj Twitcha':'Pokaż Twitcha'} aria-pressed={side}><PanelRight/></button>
          <button title={full?'Wyjdź z pełnego ekranu':'Pełny ekran'} onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>
        </div>
        {error&&!panel&&<p role="alert">{error}</p>}
        {status==='error'&&<p role="alert">Brak połączenia z salą. <button onClick={api.retry}>Spróbuj ponownie</button></p>}
        {session&&!host&&status==='ready'&&<p className="rc-info">Jesteś widzem. Seans mogą prowadzić rejtan2137 i thezenyx.</p>}
        {film?<Projection key={film.id} api={api} localFile={files[film.id]} remember={remember} stageRef={setStage}/>:
          preview?<><div className="rc-screen" ref={setStage}><video src={url||undefined} controls playsInline onError={()=>flag(true)}/></div>
            {bad&&<p role="alert">Przeglądarka nie obsługuje tego pliku. Spróbuj MP4 z obrazem H.264 i dźwiękiem AAC.</p>}
            <div className="rc-line rc-preview">Podgląd lokalny · tylko Ty <button className="rc-right" onClick={()=>choose(null)}><X/> Zamknij</button></div></>:
          status==='loading'?<p className="rc-info"><Clock3/> Łączę z salą…</p>:<Lobby room={room} offset={api.offset} preview={choose} stageRef={setStage}/>}
        {status==='setup'&&<p className="rc-info">Wspólne seanse czekają na konfigurację. <a href="https://github.com/zenyyys/timeline-rejtan/blob/main/cinema/README.md" target="_blank" rel="noreferrer">Instrukcja dla właściciela <ExternalLink size={14}/></a></p>}
      </div>
      {side&&<Twitch live={live}/>}
    </div>
    {panel&&host&&<CinemaPanel api={api} close={()=>show(false)} remember={remember} start={id=>command('start',id)}/>}
  </div>
}
