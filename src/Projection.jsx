import React,{useEffect,useRef,useState} from 'react'
import {Coffee,Pause,Play,RefreshCw,Volume2,VolumeX,FileVideo,Square,Radio,ExternalLink} from 'lucide-react'
import {position,timecode,drift,inspectVideo,sameFile} from './cinema.js'
import {cdaLink,cdaEmbed,cdaSessionKey,parseTime} from './cda.js'

export default function Projection(props){
  const {room}=props.api
  return cdaLink(room.film.src)?<CdaProjection {...props}/>:<Mp4Projection {...props}/>
}

function CdaFrame({room,offset,lag}){
  // Keep the frame URL fixed while the room clock runs. Reopening it on each tick would restart playback.
  const [src]=useState(()=>{
    const time=position(room,Date.now()+offset,lag)
    return time>=room.film.duration?'':cdaEmbed(room.film.src,time)
  })
  if(!src)return <div className="rc-overlay"><h2>Koniec filmu</h2></div>
  return <iframe className="rc-cda-frame" src={src} title={'CDA • '+room.film.title}
    allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
}

function CdaProjection({api,stageRef}){
  const {room,host,offset,command,status}=api
  const {film,mode}=room
  const [lag,delay]=useState(0)
  const [reload,reopen]=useState(0)
  const [invalid,warn]=useState(false)
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    const wake=()=>tick(Date.now())
    const timer=setInterval(wake,250)
    document.addEventListener('visibilitychange',wake)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',wake)}
  },[])
  const wait=host?0:lag
  const time=position(room,now+offset,wait)
  const ended=time>=film.duration
  const playing=mode==='playing'
  const delaying=playing&&wait>0&&time===0
  // CDA handles its own playback and ads. Only the server clock is observable from another origin.
  const frameKey=cdaSessionKey(room)+'/'+wait+'/'+reload
  function jump(e){
    e.preventDefault()
    const seconds=parseTime(e.currentTarget.elements.point.value)
    if(seconds==null||seconds>film.duration){warn(true);return}
    warn(false)
    command('seek',null,seconds)
    e.currentTarget.reset()
  }
  return <div className="rc-projection">
    <div className="rc-screen rc-cda" ref={stageRef}>
      {playing&&!delaying?<CdaFrame key={frameKey} room={room} offset={offset} lag={wait}/>:
        <div className="rc-overlay" role="status">
          {mode==='break'?<Coffee/>:<Pause/>}
          <h2>{delaying?'Czekam na opóźniony start':mode==='break'?'Przerwa':'Pauza'}</h2>
          <p>{timecode(time)} / {timecode(film.duration)}</p>
        </div>}
    </div>
    <RoomControls api={api} time={time} lag={lag} delay={delay}>
      <button className="rc-right" disabled={!playing||delaying||ended} onClick={()=>reopen(n=>n+1)}
        title="Wczytaj CDA od czasu sali tylko u siebie"><RefreshCw/>Wyrównaj czas u mnie</button>
    </RoomControls>
    {host&&<form className="rc-line rc-jump" onSubmit={jump}>
      <input name="point" aria-label="Pozycja filmu CDA" placeholder="HH:MM:SS" required autoComplete="off" maxLength={8} onChange={()=>warn(false)}/>
      <button className="rc-small">Przewiń wszystkim</button>
      {playing&&!ended&&<button type="button" className="rc-small" title="Wczytaj CDA u wszystkich od aktualnego czasu sali"
        onClick={()=>command('seek',null,Math.floor(position(room,Date.now()+offset)))}><RefreshCw/>Wyrównaj wszystkim</button>}
      {invalid&&<span role="alert">Podaj czas w granicach filmu, np. 02:15.</span>}
    </form>}
    <div className="rc-info rc-cda-note">
      <a href={cdaLink(film.src)} target="_blank" rel="noopener noreferrer">Otwórz CDA <ExternalLink size={14}/></a>
      <strong>{status==='error'?'Łączenie z salą…':ended?'Zegar sali dobiegł końca':'CDA · zegar sali'}</strong>
      <p>{host?'Do wspólnej pauzy i przewijania używaj panelu pod filmem. ':''}Przyciski wewnątrz CDA działają tylko u Ciebie.
        {playing&&!ended?' Jeśli film nie ruszył, kliknij ▶ w CDA. Po reklamie dopasuj czas do zegara sali.':''}</p>
    </div>
  </div>
}

function Mp4Projection({api,localFile,remember,stageRef}){
  const {room,host,offset,status}=api
  const {film,mode}=room
  const video=useRef(null)
  const [url,setURL]=useState(film.src)
  const [volume,adjust]=useState(.8)
  const [problem,warn]=useState('')
  const [ready,loaded]=useState(false)
  const [blocked,block]=useState(false)
  const [waiting,buffer]=useState(true)
  const [time,tick]=useState(0)
  const sync=useRef(()=>{})
  const [lag,delay]=useState(0)
  const playing=mode==='playing'
  const ended=time>=film.duration
  useEffect(()=>{
    if(film.src||!localFile)return
    const src=URL.createObjectURL(localFile)
    warn('')
    setURL(src)
    return ()=>URL.revokeObjectURL(src)
  },[localFile,film.src])
  async function pick(file){
    if(!file)return
    const src=URL.createObjectURL(file)
    try{
      if(!sameFile(film,file,await inspectVideo(src)))throw Error('Rozmiar lub czas filmu nie pasuje. Wskaż dokładnie ten sam plik MP4.')
      remember(film.id,file)
    }catch(e){warn(e.message)}
    finally{URL.revokeObjectURL(src)}
  }
  useEffect(()=>{
    if(video.current){video.current.muted=!volume;video.current.volume=volume}
  },[volume,url])
  useEffect(()=>{
    let active=true,pending=false
    const v=video.current
    function align(force=false){
      const target=position(room,Date.now()+offset,host?0:lag)
      tick(target)
      if(!v||!ready||v.error)return
      const run=playing&&(host||!lag||target>0)&&target<film.duration
      if(!run&&!v.paused)v.pause()
      const {seek,rate}=drift(target,v.currentTime,run)
      if(force||(!v.seeking&&seek!=null))v.currentTime=Math.min(target,v.duration)
      if(v.playbackRate!==rate)v.playbackRate=rate
      if(run&&v.paused&&!pending&&(!blocked||force)){
        pending=true
        v.play().then(()=>{if(active)block(false)}).catch(e=>{
          if(active&&e.name!=='AbortError')block(true)
        }).finally(()=>{pending=false})
      }
    }
    sync.current=align
    align()
    const timer=setInterval(align,500)
    const wake=()=>{if(!document.hidden)align()}
    document.addEventListener('visibilitychange',wake)
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',wake)}
  },[room,ready,url,offset,blocked,lag,host])
  const label=status==='error'?'Ponowne łączenie…':ended?'Koniec filmu':!url?'Czekam na plik':problem?'Błąd odtwarzania':!playing?mode==='break'?'Przerwa':'Pauza':blocked?'Dołącz do seansu':!ready||waiting?'Buforowanie…':'Zsynchronizowano'
  return <div className="rc-projection">
    <div className="rc-screen" ref={stageRef}>
      {url&&<video ref={video} playsInline preload="auto" src={url} onLoadedMetadata={()=>loaded(true)}
        onWaiting={()=>buffer(true)} onPlaying={()=>buffer(false)} onCanPlay={()=>buffer(false)}
        onError={()=>warn('Nie udało się odtworzyć filmu. Sprawdź dostęp do MP4 i obsługę formatu w przeglądarce.')}/>}
      {(!url||problem||ended||blocked||mode==='break')&&<div className="rc-overlay">
        {!url?<><FileVideo/><h2>Wybierz swoją kopię filmu</h2>
          <p>{film.title} · {timecode(film.duration)} · {(film.bytes/1e6).toFixed(1)} MB</p>
          <label className="rc-action">Wybierz MP4<input type="file" accept=".mp4,video/mp4" onChange={e=>pick(e.target.files[0])}/></label>
          <small>Plik pozostanie na Twoim urządzeniu.</small></>
        :problem?null:ended?<h2>Koniec filmu</h2>:mode==='break'?<><Coffee/><h2>Przerwa</h2><p>Wracamy, gdy prowadzący wznowi seans.</p></>:
          <button className="rc-action" onClick={()=>sync.current(true)}><Play/> Dołącz do seansu</button>}
        {problem&&<p role="alert">{problem}</p>}
      </div>}
    </div>
    <RoomControls api={api} time={time} lag={lag} delay={delay}>
      <button title="Wycisz lub włącz dźwięk filmu" onClick={()=>adjust(volume?0:.8)}>{volume?<Volume2/>:<VolumeX/>}</button>
      <input aria-label="Głośność filmu" type="range" min="0" max="1" step=".01" value={volume} onChange={e=>adjust(Number(e.target.value))}/>
      <button className="rc-right" aria-label={'Wyrównaj czas filmu • '+label} onClick={()=>sync.current(true)} title="Wyrównaj czas filmu"><RefreshCw/>{label}</button>
    </RoomControls>
  </div>
}

function RoomControls({api,time,lag,delay,children}){
  const {room:{mode,film},host,command}=api
  const [slider,drag]=useState(null)
  const playing=mode==='playing',ended=time>=film.duration
  return <div className="rc-controls">
      {host?<input type="range" aria-label="Przewiń wszystkim" min="0" max={film.duration} step=".1" value={slider??time}
        onChange={e=>drag(Number(e.target.value))} onPointerUp={e=>{command('seek',null,Number(e.target.value));drag(null)}}
        onPointerCancel={()=>drag(null)} onKeyUp={e=>{if(slider!=null){command('seek',null,slider);drag(null)}}} onBlur={()=>drag(null)}/>:
        <progress value={time} max={film.duration} aria-label="Postęp seansu"/>}
      <div className="rc-line">
        {host&&<button className="rc-action" onClick={()=>command(playing&&!ended?'pause':'play')}>{playing&&!ended?<Pause/>:<Play/>}{playing&&!ended?'Pauza':'Odtwórz'}</button>}
        <span>{timecode(slider??time)} / {timecode(film.duration)}</span>
        {children}
      </div>
      {host?<div className="rc-line rc-admin">
        <b><Radio/> Sterowanie dla wszystkich</b>
        <button onClick={()=>command(mode==='break'?'play':'break')}><Coffee/>{mode==='break'?'Wznów':'Przerwa'}</button>
        <button onClick={()=>{if(confirm('Zakończyć seans dla wszystkich?'))command('end')}}><Square/>Zakończ</button>
      </div>:<label className="rc-lag">Opóźnienie filmu względem prowadzącego
        <select value={lag} onChange={e=>delay(Number(e.target.value))}>{[0,1,2,3,4,5,6,8,10,15,20].map(n=><option key={n} value={n}>{n} s</option>)}</select>
      </label>}
  </div>
}
