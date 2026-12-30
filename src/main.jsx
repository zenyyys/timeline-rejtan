import React, {useEffect, useMemo, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {
  ArrowUpRight, Bookmark, CassetteTape, Sparkles, Minus, Plus, Tags, Bot, Clapperboard,
  CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  Eye, Gamepad2, History, Link2, Play, Search, Shuffle, X
} from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './style.css'
import './journey.css'
import Nostalgia from './Nostalgia.jsx'
import {Scenery} from './Scenery.jsx'
import {number, clipCount, prepare, scales, clipSrc} from './archive.js'
import {categories,onTimeline,tags} from './intelligence.js'
import {Assistant} from './Assistant.jsx'
import {recapYears} from './activity.js'
import {watchRelease} from './refresh.js'
import Cinema from './Cinema.jsx'
import {cinemaCallback,useRoom} from './useRoom.js'
import {screening} from './cinema.js'

import Timeline from './Timeline.jsx'

import {Profiles} from './Profiles.jsx'
import Wrapped from './Wrapped.jsx'
import {watchChannel} from './channel.js'
const bookmarkKey = 'rejtan2137.saved'
const defaults = {term:'', year:'', game:'',tag:''}
function readBookmarks() {
  try {return new Set(JSON.parse(localStorage.getItem(bookmarkKey)) || [])}
  catch {return new Set()}
}

function Header({savedPage,goTo,random,hasResults,startTour,startWrapped,showCinema,showing}) {
  return <header><div className="container topbar">
    <button className="brand" onClick={()=>goTo(false)}>
      <img width="40" height="40" src={import.meta.env.BASE_URL+'thumbs/avatar.webp'} alt="" />
      <span>Rejtan<b>2137</b></span>
    </button>
    <nav aria-label="Nawigacja">
      <button aria-current={!savedPage?'page':undefined} onClick={()=>goTo(false)}><History/>Oś czasu</button>
      <button aria-current={savedPage?'page':undefined} onClick={()=>goTo(true)}><Bookmark/>Zapisane</button>
      <button className="wr-link" onClick={startWrapped} title="Rejtan Wrapped" aria-label="Rejtan Wrapped"><Sparkles/>Wrapped</button>
      <button className="rc-link" data-live={showing} onClick={showCinema} title={showing?'Dołącz do seansu':'Rejtan Cinema'} aria-label="Rejtan Cinema"><Clapperboard/>Cinema</button>
    </nav>
    <button className="primary nostalgia" title="Tryb nostalgii" aria-label="Tryb nostalgii" disabled={!hasResults} onClick={startTour}><CassetteTape/><span>Nostalgia</span></button>
    <button className="secondary random" title="Losuj klip" aria-label="Losuj klip" onClick={random} disabled={!hasResults}><Shuffle/><span>Losuj klip</span></button>
    <Profiles/>
  </div></header>
}

function Select({icon:Icon,label,options,value,onChange,placeholder}) {
  return <label className="select" title={value||placeholder}>
    <Icon/><span>{value || placeholder}</span><ChevronDown size={16}/>
    <select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(item=><option key={item}>{item}</option>)}
    </select>
  </label>
}

function Toolbar({filters,update,years,games,topics,ask}){
  return <div className="toolbar">
    <button className="ai-launch" title="Zapytaj Rejtan AI" aria-label="Rejtan AI" aria-haspopup="dialog" onClick={ask}><Bot size={19}/><span>Rejtan </span>AI</button>
    <div className="search"><Search/>
      <input type="text" aria-label="Szukaj klipów" placeholder="Opisz klip…" title="Wpisz np. przestraszył się w horrorze" maxLength={160} value={filters.term} onChange={e=>update({term:e.target.value})}/>
      {filters.term && <button aria-label="Wyczyść wyszukiwanie" onClick={()=>update({term:''})}><X size={17}/></button>}
    </div>
    <Select icon={Tags} label="Tag AI" options={topics} placeholder="Tagi AI" value={filters.tag} onChange={tag=>update({tag})}/>
    <Select icon={CalendarDays} label="Rok" options={years} placeholder="Rok" value={filters.year} onChange={year=>update({year})}/>
    <Select icon={Gamepad2} label="Kategoria" options={games} placeholder="Gra" value={filters.game} onChange={game=>update({game})}/>
  </div>
}

function Zoom({scale,zoom}){
  return <div className="zoom" role="group" aria-label="Skala osi">
    <button title="Oddal" disabled={scale===0} onClick={()=>zoom(scale-1)}><Minus size={16}/></button>
    <label>{scales[scale]}
      <select aria-label="Skala czasu" value={scale} onChange={e=>zoom(Number(e.target.value))}>
        {scales.map((label,i)=><option value={i} key={label}>{label}</option>)}
      </select>
    </label>
    <button title="Przybliż" disabled={scale===scales.length-1} onClick={()=>zoom(scale+1)}><Plus size={16}/></button>
  </div>
}

function Save({clip,saved,toggle}){
  const active = saved.has(clip.slug)
  const label = active?'Usuń z zapisanych':'Zapisz klip'
  return <button className="save" aria-pressed={active} aria-label={label+' – '+clip.title} title={label} onClick={()=>toggle(clip.slug)}>
    <Bookmark fill={active?'currentColor':'none'}/>
  </button>
}

function Card({clip,open,saved,toggle,near}){
  return <article className="card">
    <button className="clip" onClick={()=>open(clip.slug)} aria-label={'Odtwórz '+clip.title+', '+clip.full}>
      <span className="preview">
        <img loading={near?'eager':'lazy'} src={import.meta.env.BASE_URL+'thumbs/'+clip.slug+'.webp'} alt="" onError={e=>{
          if(e.currentTarget.src!==clip.thumbnail) e.currentTarget.src=clip.thumbnail
        }}/>
        <span className="ai-tag" title={'Tagi AI · '+tags(clip).join(', ')}>{tags(clip)[0]}</span>
        <span className="play"><Play size={22} fill="white"/></span>
        <span className="views"><Eye size={14}/>{number(clip.views)}</span>
        <span className="duration">{clip.duration}</span>
      </span>
      <span className="details">
        <strong title={clip.title}>{clip.title}</strong>
        <span className="metadata">
          <Gamepad2 size={15}/>
          <span title={clip.game}>{clip.game}</span>
        </span>
      </span>
    </button>
    <Save clip={clip} saved={saved} toggle={toggle}/>
  </article>
}

function Player({clip,clips,saved,toggle,open,close}){
  const dialog = useRef(null)
  const [feedback,message] = useState('')
  const idx = clips.indexOf(clip)
  const url = 'https://clips.twitch.tv/'+clip.slug
  const src = clipSrc(clip)
  useEffect(()=>{
    const el = dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  useEffect(()=>{message('')},[clip])
  async function copy(){
    try {
      await navigator.clipboard.writeText(url)
      message('Skopiowano')
    } catch { message(url) }
  }
  return <dialog ref={dialog} aria-labelledby="player-title" onCancel={close} onClick={e=>{if(e.target===dialog.current) close()}}>
    <div className="player">
      <div className="player-head">
        <h2 id="player-title">{clip.title}</h2>
        <Save clip={clip} saved={saved} toggle={toggle}/>
        <button onClick={close} aria-label="Zamknij"><X/></button>
      </div>
      <iframe key={clip.slug} title={clip.title} src={src} allow="autoplay; fullscreen" allowFullScreen/>
      <div className="player-meta">{clip.full} · {clip.game}{clip.author && ' · Autor klipu: '+clip.author}</div>
      <div className="player-actions">
        <button disabled={idx<=0} onClick={()=>open(clips[idx-1].slug)} title="Poprzedni klip"><ChevronLeft/></button>
        <button disabled={idx<0 || idx>=clips.length-1} onClick={()=>open(clips[idx+1].slug)} title="Następny klip"><ChevronRight/></button>
        <button onClick={copy} title="Kopiuj link">{feedback==='Skopiowano'?<Check/>:<Link2/>}<span>{feedback==='Skopiowano'?feedback:'Kopiuj link'}</span></button>
        <a className="secondary" href={url} target="_blank" rel="noopener noreferrer">Twitch<ArrowUpRight/></a>
      </div>
      {feedback===url && <input readOnly value={url} onFocus={e=>e.target.select()} aria-label="Link do klipu"/>}
    </div>
  </dialog>
}

function App({snapshot}){
  const [data,setData]=useState(()=>snapshot.clips.map(prepare))
  const revision=useRef(snapshot.updated)
  const upgrade=useRef(false)
  const pending=useRef(null)
  const [savedPage,setPage] = useState(false)
  const [saved,setSaved] = useState(readBookmarks)
  const [filters,setFilters] = useState(defaults)
  const [reset,setReset] = useState(0)
  const [playing,open] = useState(null)
  const [persistError,setPersistError] = useState(false)

  const [scale,zoom]=useState(3)
  const [year,onYear]=useState(data[0]?.year)
  const [wrapped,showWrapped]=useState(()=>['all','viewer',...recapYears(data)].find(y=>location.hash==='#wrapped/'+y))
  const [tour,setTour]=useState(false)
  const [live,setLive]=useState(null)
  useEffect(()=>watchChannel(setLive),[])
  const focus=useRef(null)
  const clips=useMemo(()=>savedPage?data.filter(c=>saved.has(c.slug)):data,[savedPage,saved,data])
  const [chat,setChat]=useState(false)
  const [cinema,toggleCinema]=useState(()=>location.hash==='#cinema'||cinemaCallback())
  const api=useRoom(cinema)
  const showing=screening(api.room,Date.now()+api.offset)
  useEffect(()=>{
    const change=()=>toggleCinema(location.hash==='#cinema')
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  function showCinema(){location.hash='cinema'}
  function closeCinema(){
    history.replaceState(null,'',location.pathname)
    toggleCinema(false)
  }
  const busy=!!(chat||playing||wrapped||tour||cinema)
  const occupied=useRef(busy)
  useEffect(()=>{
    occupied.current=busy
    if(!busy&&pending.current){setData(pending.current);pending.current=null}
  },[busy])
  useEffect(()=>watchRelease((next,changed)=>{
    upgrade.current=changed
    if(!next.updated||next.updated===revision.current)return
    const updated=next.clips.map(prepare)
    revision.current=next.updated
    if(occupied.current)pending.current=updated
    else setData(updated)
  }),[])
  const topics=useMemo(()=>categories(clips),[clips])
  const results=useMemo(()=>onTimeline(clips,filters),[clips,filters])
  function fromChat(patch,clip,watch=false){
    setChat(false)
    goTo(false)
    zoom(3)
    setFilters({...defaults,...patch})
    focus.current=clip.slug
    onYear(clip.year)
    if(watch)open(clip.slug)
  }
  const current = data.find(c=>c.slug===playing)
  const years = [...new Set(clips.map(c=>c.year))]
  const games = [...new Set(clips.map(c=>c.game))].sort((a,b)=>a.localeCompare(b,'pl'))
  function toggle(slug){
    const next = new Set(saved)
    if(next.has(slug)) next.delete(slug)
    else next.add(slug)
    try {localStorage.setItem(bookmarkKey,JSON.stringify([...next]));setPersistError(false)}
    catch {setPersistError(true)}
    setSaved(next)
  }
  function goTo(page){
    focus.current=null
    setPage(page)
    setFilters(defaults)
    setReset(n=>n+1)
  }
  function setWrapped(value){
    history.replaceState(null,'',location.pathname+location.search+(value?'#wrapped/'+value:''))
    if(value&&!wrapped&&upgrade.current){location.reload();return}
    showWrapped(value)
  }
  if(cinema)return <Cinema api={api} live={live} exit={closeCinema}/>
  if(wrapped) return <Wrapped data={data} choice={wrapped} selectYear={setWrapped} exit={()=>setWrapped(null)} Player={Player} saved={saved} toggle={toggle}/>
  if(tour) return <Nostalgia clips={results} exit={clip=>{
    focus.current=clip.slug
    onYear(clip.year)
    zoom(3)
    setTour(false)
  }}/>
  return <>
    <Header showCinema={showCinema} showing={showing} startWrapped={()=>setWrapped(year)} startTour={()=>setTour(true)} savedPage={savedPage} goTo={goTo} random={()=>open(results[Math.floor(Math.random()*results.length)].slug)} hasResults={results.length>0}/>
    {showing&&!tour&&!playing&&!chat&&<button className="rc-invite" onClick={showCinema}><Clapperboard/> Trwa seans · Dołącz do Cinema</button>}
    <main>
      <Scenery year={year}/>
      <div className="container tools">
        <h1>{savedPage?'Zapisane':'Archiwum'} <span>{savedPage?'klipy':'klipów'}</span></h1>
        <span className="count" aria-live="polite">{clipCount(results.length)}</span>
        <Zoom scale={scale} zoom={zoom}/>
        <Toolbar filters={filters} update={patch=>{focus.current=null;setFilters({...filters,...patch})}} years={years} games={games} topics={topics} ask={()=>setChat(true)}/>
      </div>
      {persistError && <p role="alert">Zakładki pozostaną dostępne do odświeżenia strony.</p>}
      {results.length>0 && <Timeline key={JSON.stringify([filters,reset])} live={live} items={results} scale={scale} focus={focus} zoom={zoom} onYear={onYear} Card={Card} saved={saved} toggle={toggle} playing={playing} open={open}/>}
      {!results.length && <div className="empty">
        {clips.length ? <><Search/><h2>Brak pasujących klipów</h2><button className="secondary" onClick={()=>setFilters(defaults)}>Wyczyść filtry</button></>
          : <><Bookmark/><h2>Brak zapisanych klipów</h2><p>Kliknij zakładkę przy klipie, żeby zachować go w tej przeglądarce.</p>
            <button className="secondary" onClick={()=>goTo(false)}>Wróć do osi czasu</button></>}
      </div>}
    </main>
    <Assistant data={data} visible={chat} close={()=>setChat(false)} show={fromChat} play={clip=>fromChat({},clip,true)}/>
    {current && <Player clip={current} clips={results} saved={saved} toggle={toggle} open={open} close={()=>open(null)}/>}
  </>
}

const root = createRoot(document.getElementById('root'))
fetch(import.meta.env.BASE_URL+'clips.json',{cache:'no-cache'}).then(res=>res.json()).then(snapshot=>{
  root.render(<App snapshot={snapshot}/>)
}).catch(()=>root.render(<div className="empty">Nie udało się wczytać archiwum.<button className="secondary" onClick={()=>location.reload()}>Spróbuj ponownie</button></div>))
