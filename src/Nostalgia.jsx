import React, {useEffect,useRef,useState} from 'react'
import {CassetteTape,Pause,Play,SkipBack,SkipForward,RotateCcw,X,ArrowUpRight,Maximize,Minimize} from 'lucide-react'
import {clipSrc} from './archive.js'
import {Scenery} from './Scenery.jsx'
import {Traveller} from './Rejtan.jsx'

// Twitch Clips iframes expose no "ended" event. Count only visible time after
// loading, with a small buffer for startup and a fallback for stalled iframes.
function Countdown({seconds,ready,paused,onEnd}){
  const [left,setLeft]=useState(seconds)
  const next=useRef(onEnd)
  next.current=onEnd
  useEffect(()=>{
    if(!ready || paused) return
    let time=performance.now()
    function reset(){time=performance.now()}
    const timer=setInterval(()=>{
      if(document.hidden) return
      const now=performance.now()
      const delta=(now-time)/1000
      time=now
      setLeft(n=>Math.max(0,n-delta))
    },200)
    document.addEventListener('visibilitychange',reset)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',reset)
    }
  },[ready,paused])
  useEffect(()=>{if(left===0) next.current()},[left])
  return <div className="counter">
    <span>{paused?'Przejścia wstrzymane':ready?'Automatyczne przejście za '+Math.ceil(left)+' s':'Ładowanie klipu…'}</span>
    <progress max={seconds} value={seconds-left}/>
  </div>
}

export default function Nostalgia({clips,exit}){
  const dialog=useRef(null)
  // Only the iframe is replaced between clips. The fullscreen owner stays mounted.
  const stage=useRef(null)
  const [mode,setMode]=useState('normal')
  const expanded=mode!=='normal'
  const screenTitle=expanded?'Opuść pełny ekran':'Pełny ekran'
  async function toggleScreen(){
    if(expanded){
      if(document.fullscreenElement===stage.current) await document.exitFullscreen()
      setMode('normal')
      return
    }
    try {
      await stage.current.requestFullscreen()
      setMode('screen')
    } catch {
      // Some mobile browsers only allow native fullscreen on video elements.
      setMode('window')
    }
  }
  useEffect(()=>{
    const el=dialog.current
    function syncScreen(){
      if(!document.fullscreenElement) setMode('normal')
    }
    document.addEventListener('fullscreenchange',syncScreen)
    el.showModal()
    return ()=>{
      document.removeEventListener('fullscreenchange',syncScreen)
      el.close()
    }
  },[])
  const [index,setIndex]=useState(0)
  const [paused,setPaused]=useState(false)
  const [loaded,setLoaded]=useState('')
  const [done,setDone]=useState(false)
  const [session,restart]=useState(0)
  const clip=clips[index]
  const last=index===clips.length-1
  function go(i){
    setLoaded('')
    setIndex(i)
    setDone(false)
  }
  useEffect(()=>{
    const timer=setTimeout(()=>setLoaded(clip.slug),12000)
    return ()=>clearTimeout(timer)
  },[clip,session])
  function replay(){
    setPaused(false)
    restart(n=>n+1)
    go(0)
  }
  return <main className="tour">
    <Scenery year={clip.year}/>
    <dialog className={'tour-dialog '+mode} aria-label="Tryb nostalgii" ref={dialog} onCancel={e=>{
      if(expanded){e.preventDefault();toggleScreen()}
      else exit(clip)
    }}>
      <div ref={stage} className={'player'+(expanded?' expanded':'')}>
        <div className="player-head">
          <CassetteTape/><h2>{expanded?clip.title:'Tryb nostalgii'}</h2>
          <span className="count">{index+1} / {clips.length}</span>
          <button className="screen-mode" onClick={toggleScreen} title={screenTitle} aria-label={screenTitle}>
            {expanded?<Minimize/>:<Maximize/>}<span>{screenTitle}</span>
          </button>
          <button onClick={()=>exit(clip)} aria-label="Wróć do osi czasu"><X/></button>
        </div>
        <iframe key={session+clip.slug} title={clip.title} src={clipSrc(clip)} allow="autoplay; fullscreen" allowFullScreen onLoad={()=>setLoaded(clip.slug)}/>
      <div className="tour-panel">
        <div className="now" aria-live="polite">
          <time dateTime={clip.date}>{clip.full}</time>
          <h2 title={clip.title}>{clip.title}</h2>
          <a target="_blank" rel="noopener noreferrer" href={'https://clips.twitch.tv/'+clip.slug}>
            {clip.game} <ArrowUpRight size={14}/>
          </a>
        </div>
        {done?<strong className="end">Koniec podróży</strong>:
          <Countdown key={session+clip.slug} seconds={Math.ceil(clip.seconds)+3} ready={loaded===clip.slug} paused={paused}
            onEnd={()=>last?setDone(true):go(index+1)}/>}
        <div className="tour-actions">
          <button title="Poprzedni klip" disabled={index===0} onClick={()=>go(index-1)}><SkipBack/></button>
          {done?<button className="primary" onClick={replay}><RotateCcw/>Od początku</button>:
            <button className="primary" onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}{paused?'Wznów przejścia':'Wstrzymaj przejścia'}</button>}
          <button title="Następny klip" disabled={last} onClick={()=>go(index+1)}><SkipForward/></button>
        </div>
        <p className="tour-tip">Jeśli klip nie ruszy sam, kliknij ▶ w odtwarzaczu Twitcha.</p>
      </div>
      </div>
    <div className="tour-rail">
      <div className="tour-track" style={{'--index':index}}>
        {clips.map((item,i)=><button key={item.slug} aria-current={i===index?'step':undefined}
          title={item.title} onClick={()=>{if(i!==index) go(i)}}>
          <span className="pin"/>{item.short}
        </button>)}
      </div>
      <Traveller step={index}/>
    </div>
    </dialog>
  </main>
}


