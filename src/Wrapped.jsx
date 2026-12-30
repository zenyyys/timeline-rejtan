import React,{useEffect,useMemo,useRef,useState} from 'react'
import {Award,CalendarDays,ChevronDown,ChevronLeft,ChevronRight,Clapperboard,Crown,Eye,Maximize,Minimize,Pause,Play,RotateCcw,Sparkles,Timer,Users,X} from 'lucide-react'
import '@fontsource/barlow-condensed/900-italic.css'
import {clipCount,number,viewCount} from './archive.js'
import {recap,months,timeSum} from './recap.js'
import {Poster} from './Poster.jsx'
import {roasts} from './intelligence.js'
import {Flame,Shuffle} from 'lucide-react'
import './wrapped.css'
import {recapYears} from './activity.js'
import {Activity,Badges,Broadcasts} from './Highlights.jsx'

const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
const img=c=>import.meta.env.BASE_URL+'thumbs/'+c.slug+'.webp'
const two=n=>String(n).padStart(2,'0')

function Count({value}){
  const [v,set]=useState(reduced()?value:0)
  useEffect(()=>{
    if(reduced()){set(value);return}
    const start=performance.now()
    let handle
    function tick(now){
      const f=Math.min(1,(now-start)/1200)
      set(Math.round(value*(1-(1-f)**4)))
      if(f<1)handle=requestAnimationFrame(tick)
    }
    handle=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(handle)
  },[value])
  return number(v)
}

function Cover({r,start,allTime}){
  return <section className="wr-hero">
    <div className="wr-title">
      <p className="wr-kicker"><Sparkles/> {r.all?r.live.years[0]+' – '+r.live.years.at(-1):'Podsumowanie roku'}</p>
      <h2>Rejtan<em>Wrapped</em></h2>
      {(!r.live.list.length||!r.ranked.length)&&<p className="wr-coverage">{!r.live.list.length?'Zachowały się klipy, brakuje pomiarów czasu transmisji.':'Zachowały się dane transmisji. Brak klipów z tego roku.'}</p>}
      <button className="wr-cta" onClick={start}><Play fill="currentColor"/>Odtwórz {r.year}</button>
      {!r.all&&<button className="wr-all-link" onClick={allTime}><Sparkles size={16}/> Wrapped All Time</button>}
    </div>
    <div className="wr-art">
      <div className="wr-sun"/>
      <img src={import.meta.env.BASE_URL+'wrapped.webp'} alt="Pikselowy Rejtan z jesiotrem"/>
      <strong>{r.year}</strong>
    </div>
  </section>
}

function Numbers({r}){
  return <section className="wr-stats">
    <div>
      <p className="wr-kicker"><Eye/>{r.all?'Wyświetlenia wszystkich klipów':'Wyświetlenia klipów z '+r.year+' roku'}</p>
      <h2><Count value={r.views}/></h2>
      <p className="wr-copy">{r.ranked.length===1?'Z tego roku zachował się w archiwum jeden klip.':
        r.views?'Najpopularniejszy klip odpowiada za '+Math.round(r.ranked[0].views*100/r.views)+'% tych wyświetleń.':'Brak wyświetleń w archiwum.'}</p>
    </div>
    <div className="wr-ledger">
      {[[Clapperboard,'Klipy',r.ranked.length],[CalendarDays,'Dni z klipami',r.days],[Timer,'Łączna długość',timeSum(r.seconds)],[Users,'Autorzy klipów',r.authors.length]].map(([Icon,name,value],i)=>
        <div key={name} style={{'--i':i}}><Icon/>{name}<strong>{typeof value==='number'?<Count value={value}/>:value}</strong></div>)}
    </div>
  </section>
}

function Feature({clip,watch}){
  return <button className="wr-feature" onClick={()=>watch(clip)} aria-label={'Odtwórz '+clip.title}>
    <img src={img(clip)} alt="" onError={e=>{
      if(e.currentTarget.src!==clip.thumbnail) e.currentTarget.src=clip.thumbnail
    }}/>
    <span><Play fill="currentColor"/></span><small>{clip.duration}</small>
  </button>
}

function Hits({r,watch}){
  const [pos,pick]=useState(0)
  const clip=r.ranked[pos]
  return <section className="wr-hits">
    <div>
      <p className="wr-kicker"><Crown/>{pos===0?(r.all?'Hit archiwum':'Klip roku'):'Miejsce '+(pos+1)} • {r.year}</p>
      <h2 className={clip.title.length>24?'wr-long':''}>{clip.title}</h2>
      <p className="wr-copy">{clip.short}{clip.author?'  ·  '+clip.author:''}</p>
      <strong><Eye/> {viewCount(clip.views)}</strong>
    </div>
    <div>
      <Feature clip={clip} watch={watch}/>
      {r.ranked.length>1&&<div className="wr-picks">{r.ranked.slice(0,3).map((c,i)=>
        <button key={c.slug} aria-pressed={i===pos} onClick={()=>pick(i)}><b>#{i+1}</b><span>{c.title}</span></button>)}</div>}
    </div>
  </section>
}

function Calendar({r,watch}){
  const best=r.periods.reduce((a,b)=>a.items.length>=b.items.length?a:b)
  const [m,select]=useState(best)
  const clip=m.items[0]
  return <section className="wr-calendar">
    <div>
      <p className="wr-kicker"><CalendarDays/>{r.all?'Klipy przez lata':'Kalendarz klipów'}</p>
      <h2>{m.name}<em>{clipCount(m.items.length)}</em></h2>
      <div className="wr-bars">{r.periods.map((month,i)=>
        <button key={month.name} aria-pressed={month===m} disabled={!month.items.length}
          title={month.name+' · '+clipCount(month.items.length)} onClick={()=>select(month)}>
          <div style={{'--height':month.items.length/best.items.length*100+'%','--i':i}}><b>{month.items.length||''}</b></div>
          <span>{r.all?'’'+month.name.slice(-2):months[i]}</span>
        </button>)}</div>
    </div>
    <aside><p className="wr-kicker">Najwięcej wyświetleń</p>
      <Feature clip={clip} watch={watch}/>
      <h3>{clip.title}</h3>
      <p className="wr-copy">{clip.short} · {viewCount(clip.views)}</p>
    </aside>
  </section>
}

function Games({r,watch}){
  const [current,choose]=useState(0)
  const game=r.games[current]
  const pageSize=6
  const start=Math.floor(current/pageSize)*pageSize
  const percent=Math.round(game.items.length*100/r.ranked.length)
  return <section className="wr-games">
    <div className="wr-disc" style={{'--amount':percent+'%'}}>
      <div key={game.name}><strong><Count value={percent}/>%</strong><small>klipów</small></div>
    </div>
    <div>
      <p className="wr-kicker"><Clapperboard/>Kategorie na Twitchu</p>
      <h2 className={game.name.length>28?'wr-long':''}>{game.name}</h2>
      <button className="wr-text" onClick={()=>watch(game.items[0])}><Play fill="currentColor"/>Odtwórz najpopularniejszy klip</button>
      <div className="wr-tags">{r.games.slice(start,start+pageSize).map((g,i)=>
        <button key={g.name} title={g.name} aria-pressed={start+i===current} onClick={()=>choose(start+i)}>
          <span>{g.name}</span> <b>{g.items.length}</b>
        </button>)}
        {r.games.length>pageSize&&<div className="wr-game-pages">
          <button title="Poprzednie kategorie" disabled={!start} onClick={()=>choose(start-pageSize)}><ChevronLeft size={16}/></button>
          {1+start/pageSize} / {Math.ceil(r.games.length/pageSize)}
          <button title="Następne kategorie" disabled={start+pageSize>=r.games.length} onClick={()=>choose(start+pageSize)}><ChevronRight size={16}/></button>
        </div>}
      </div>
    </div>
  </section>
}

function Authors({r,watch}){
  return <section className="wr-authors">
    <div>
      <p className="wr-kicker"><Award/>Autorzy klipów • {r.year}</p>
      <h2>Kto łapał <em>te momenty?</em></h2>
      <p className="wr-copy">Wybierz autora i odtwórz jego najpopularniejszy klip.</p>
    </div>
    <div className="wr-board">
      {r.authors.slice(0,5).map((a,i)=>
        <button key={a.name} style={{'--i':i}} onClick={()=>watch(a.items[0])}>
          <b>{i===0?<Crown/>:two(i+1)}</b><span>{a.name}</span><small>{clipCount(a.items.length)}</small><Play fill="currentColor" size={16}/>
        </button>)}
    </div>
  </section>
}

function Roast({r,watch}){
  const cards=useMemo(()=>roasts(r),[r])
  const [i,next]=useState(0)
  const {clip,label,joke,stat}=cards[i]
  return <section className="wr-roast">
    <div>
      <p className="wr-kicker"><Flame/> Rejtan AI • {r.year}</p>
      <h2>AI <em>Roast</em></h2>
      <p className="roast-line" key={i} aria-live="polite">{joke}</p>
      {cards.length>1&&<button className="wr-cta roast-next" onClick={()=>next((i+1)%cards.length)}><Shuffle size={17}/>Dawaj kolejny <span>{i+1} / {cards.length}</span></button>}
    </div>
    <div className="roast-evidence">
      {clip?<Feature clip={clip} watch={watch}/>:<div className="roast-stat"><Flame/>{stat}</div>}
      <strong>{clip?.title||'Z archiwum transmisji'}</strong><small>{label}</small>
    </div>
  </section>
}
const chapters={cover:Cover,broadcasts:Broadcasts,activity:Activity,badges:Badges,numbers:Numbers,hits:Hits,calendar:Calendar,games:Games,authors:Authors,roast:Roast,final:Poster}
const duration={broadcasts:16500,activity:18000,badges:14000,numbers:9000,hits:13000,calendar:12500,games:12000,authors:11000,roast:15000}

function Progress({r,idx,paused,go}){
  const active=useRef(null)
  useEffect(()=>{
    const ms=duration[r.scenes[idx][0]]
    if(!ms)return
    const bar=active.current
    const anim=bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:ms,fill:'forwards'})
    anim.onfinish=()=>go(idx+1,true)
    const update=()=>{if(document.hidden||bar.dataset.pause==='true')anim.pause();else anim.play()}
    update()
    document.addEventListener('visibilitychange',update)
    bar.control=update
    return ()=>{delete bar.control;anim.onfinish=null;anim.cancel();document.removeEventListener('visibilitychange',update)}
  },[r,idx])
  useEffect(()=>{active.current.control?.()},[paused])
  return <div className="wr-progress">{r.scenes.map(([id,label],i)=>
    <button key={id} onClick={()=>go(i)} aria-current={i===idx?'step':undefined} aria-label={'Rozdział '+(i+1)+' · '+label} title={label}>
      <i><b ref={i===idx?active:null} data-pause={paused} className={i<=idx?'filled':''}/></i>
    </button>)}</div>
}

export default function Wrapped({data,choice,selectYear,exit,Player,saved,toggle}){
  const [idx,setIdx]=useState(0)
  const [hold,pause]=useState(true)
  const [playing,open]=useState(null)
  const [mode,setMode]=useState('normal')
  const expanded=mode!=='normal'
  const screenTitle=mode==='window'?'Przywróć widok':expanded?'Opuść pełny ekran':'Pełny ekran'
  const frame=useRef(null)
  const swipe=useRef(null)
  const years=useMemo(()=>recapYears(data),[data])
  const r=useMemo(()=>recap(data,choice),[data,choice])
  const [id,label]=r.scenes[idx]
  const first=idx===0,last=idx===r.scenes.length-1
  const Component=chapters[id]
  const paused=hold||!!playing||first||last
  const clip=r.ranked.find(c=>c.slug===playing)
  function go(i,autoplay=false){
    if(i<0||i>=r.scenes.length)return
    if(autoplay || (first && i>0))pause(reduced() && first && !autoplay)
    setIdx(i)
  }
  function togglePlay(){
    if(last){go(0);return}
    if(first){go(1,true);return}
    pause(!hold)
  }
  async function fullscreen(){
    if(expanded){
      if(document.fullscreenElement===frame.current)await document.exitFullscreen()
      setMode('normal')
      return
    }
    try{
      await frame.current.requestFullscreen()
    }catch{setMode('window')}
  }
  useEffect(()=>{
    const sync=()=>setMode(document.fullscreenElement===frame.current?'screen':'normal')
    document.addEventListener('fullscreenchange',sync)
    const frameElement=frame.current
    const fallback=()=>setMode('window')
    frameElement.addEventListener('fullscreenerror',fallback)
    return ()=>{
      document.removeEventListener('fullscreenchange',sync)
      frameElement.removeEventListener('fullscreenerror',fallback)
    }
  },[])
  useEffect(()=>{
    function key(e){
      if(playing||e.target.closest('select')||e.ctrlKey||e.altKey||e.metaKey)return
      if(e.key==='ArrowRight')go(idx+1)
      else if(e.key==='ArrowLeft')go(idx-1)
      else if(e.key==='Escape'&&!document.fullscreenElement)expanded?setMode('normal'):exit()
      else if(e.key===' '&&!e.target.closest('button'))togglePlay()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  const [ink,glow,hot]=r.colors
  return <div className={'wrapped wr-'+id+'-view'+(r.all?' wr-all':'')+(expanded?' wr-expanded':'')} style={{'--ink':ink,'--glow':glow,'--hot':hot}} ref={frame}>
    <div className="wr-background" aria-hidden="true">
      <div className="wr-grid"/>
      {Array.from({length:28},(_,i)=><i key={i} style={{left:(i*17.27%100)+'%',top:(i*47.47%100)+'%',animationDelay:(-i*.39)+'s',width:8+i%6*4}}/>)}
    </div>
    <div className="wr-shell">
      <Progress r={r} idx={idx} paused={paused} go={go}/>
      <div className="wr-header">
        <img src={import.meta.env.BASE_URL+'thumbs/avatar.webp'} alt=""/><strong>Rejtan<span>2137</span></strong>
        <label>{r.year}<ChevronDown size={16}/><select aria-label="Rok Wrapped" value={choice}
          onChange={e=>{selectYear(e.target.value);setIdx(0);pause(true)}}>
          <option value="all">All Time</option>{years.map(y=><option key={y}>{y}</option>)}</select></label>
        <button title={screenTitle} onClick={fullscreen}>{expanded?<Minimize/>:<Maximize/>}</button>
        <button title="Zamknij Wrapped" onClick={exit}><X/></button>
      </div>
      <div className="wr-stage" onClickCapture={e=>{if(!first && e.target.closest('.wr-picks,.wr-tags,.wr-bars,.roast-next,.wr-activity,.wr-badges,.wr-broadcasts'))pause(true)}}
        onChangeCapture={()=>pause(true)} onWheel={e=>{if(e.target.closest('.live-list'))pause(true)}}
        onTouchStart={e=>{swipe.current=e.touches.length===1?e.touches[0]:null}}
        onTouchEnd={e=>{
          if(!swipe.current)return
          const dx=e.changedTouches[0].clientX-swipe.current.clientX
          const dy=e.changedTouches[0].clientY-swipe.current.clientY
          if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(dy))go(idx+(dx<0?1:-1))
          swipe.current=null
        }}>
        <Component key={id+choice} r={r} Count={Count} allTime={()=>selectYear('all')} start={()=>go(1,true)} replay={()=>go(0)} watch={c=>open(c.slug)}/>
      </div>
      <div className="wr-footer">
        <div className="wr-page"><b>{two(idx+1)} / {two(r.scenes.length)}</b><span>{label}</span></div>
        <small>Archiwum Twitcha i TwitchTracker · dane częściowe</small>
        <div className="wr-controls">
          <button title="Poprzedni rozdział" disabled={first} onClick={()=>go(idx-1)}><ChevronLeft/></button>
          <button title={last?'Powtórz':paused?'Odtwórz pokaz':'Wstrzymaj pokaz'} onClick={togglePlay}>
            {last?<RotateCcw/>:paused?<Play fill="currentColor"/>:<Pause fill="currentColor"/>}
          </button>
          <button title="Następny rozdział" disabled={last} onClick={()=>go(idx+1)}><ChevronRight/></button>
        </div>
      </div>
    </div>
    {clip&&<Player clip={clip} saved={saved} toggle={toggle} open={open} close={()=>open(null)} clips={r.ranked}/>}
  </div>
}

