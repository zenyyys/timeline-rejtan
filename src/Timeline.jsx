import React, {useLayoutEffect,useMemo, useRef, useState} from 'react'
import {ChevronFirst,ChevronLast,ChevronLeft,ChevronRight,Layers,ZoomIn} from 'lucide-react'

import {Traveller} from './Rejtan.jsx'
import {periods,clipCount,scales} from './archive.js'

const clamp = (x,min,max)=>Math.min(max,Math.max(min,x))
const behavior = ()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'

function Navigator({clips,index,jump,move,locked}){
  const years = [...new Set(clips.map(c=>c.year))]
  const current = clips[index] || clips.at(-1)
  const scrub = useRef(null)
  const groups = years.map(year=>({
    year,start:clips.findIndex(c=>c.year===year),end:clips.findLastIndex(c=>c.year===year)
  }))
  const pos = groups.findIndex(g=>g.year===current.year)
  const {start,end} = groups[pos]
  const fraction = (index-start+.5)/(end-start+1)
  const cursor = (pos+clamp(fraction,.04,.96))/groups.length
  function seek(e){
    const bounds = e.currentTarget.getBoundingClientRect()
    const value = clamp((e.clientX-bounds.left)/bounds.width,0,.999999)*groups.length
    const g = groups[Math.floor(value)]
    jump(g.start+Math.floor((value%1)*(g.end-g.start+1)),true)
  }
  return <footer>
    <div className="container navigator">
      <button title="Najstarszy klip" disabled={locked || index===0} onClick={()=>jump(0)}><ChevronFirst/></button>
      <button title="W lewo" disabled={locked || index===0} onClick={()=>move(-1)}><ChevronLeft/></button>
      <div className="ruler" style={{'--progress':100*cursor+'%'}}
        onPointerDown={e=>{scrub.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
        onPointerMove={e=>{if(scrub.current!=null && Math.abs(e.clientX-scrub.current)>3) seek(e)}}
        onPointerUp={e=>{
          if(Math.abs(e.clientX-scrub.current)>3) seek(e)
          else {
            const rect=e.currentTarget.getBoundingClientRect()
            const group=groups[clamp(Math.floor((e.clientX-rect.left)/rect.width*groups.length),0,groups.length-1)]
            jump(group.end)
          }
          scrub.current=null
        }}
        onPointerCancel={()=>scrub.current=null}>
        {groups.map(g=><button key={g.year} aria-current={current.year===g.year?'date':undefined}
          onClick={e=>{if(!e.detail)jump(g.end)}}>{g.year}</button>)}
        <i/>
      </div>
      <button title="W prawo" disabled={locked || index===clips.length-1} onClick={()=>move(1)}><ChevronRight/></button>
      <button title="Najnowszy klip" disabled={locked || index===clips.length-1} onClick={()=>jump(clips.length-1)}><ChevronLast/></button>
    </div>
  </footer>
}

function PeriodCard({period,drill,scale}){
  const count=period.items.length
  return <article className="card period-card">
    <button className="clip" onClick={drill} aria-label={'Przybliż '+period.label+', '+clipCount(count)}>
      <span className="preview">
        <img loading="lazy" src={import.meta.env.BASE_URL+'thumbs/'+period.cover.slug+'.webp'} alt="" onError={e=>{
          if(e.currentTarget.src!==period.cover.thumbnail) e.currentTarget.src=period.cover.thumbnail
        }}/>
        <span className="play"><ZoomIn/></span>
        <span className="views"><Layers size={14}/>{clipCount(count)}</span>
      </span>
      <span className="details">
        <strong>{period.label}</strong>
        <span className="metadata">Pokaż {scales[scale+1].toLowerCase()}</span>
      </span>
      <ZoomIn className="zoom-hint"/>
    </button>
  </article>
}

export default function Timeline({items,Card,playing,scale,focus,zoom,onYear,live,...props}){
  const clips = useMemo(()=>periods(items,scale),[items,scale])
  const active = useRef(0)
  const rail = useRef(null)
  const [locked,setLocked] = useState(false)
  const [index,setIndex] = useState(clips.length-1)
  const drag = useRef(null)
  const moved = useRef(false)
  const geometry = useRef({})
  const count = clips.length

  function select(i){
    const period=clips[i]
    if(!period) return
    active.current=i
    setIndex(i)
    onYear(period.year)
    if(!period.items.some(c=>c.slug===focus.current)) focus.current=period.items.at(-1).slug
  }
  function jump(i,instant=false){
    const el = rail.current
    const max = el.scrollWidth-el.clientWidth
    i=clamp(i,0,count-1)
    if(!max || instant) select(i)
    el.scrollTo({left:max*i/Math.max(1,count-1),behavior:instant?'instant':behavior()})
  }
  function move(direction){
    jump(active.current+direction)
  }
  function track(){
    const el=rail.current
    const max=el.scrollWidth-el.clientWidth
    if(!max || geometry.current.max!==max) return
    const i=clamp(Math.round((count-1)*el.scrollLeft/max),0,count-1)
    if(active.current!==i) select(i)
  }

  useLayoutEffect(()=>{
    const el = rail.current
    function measure(){
      const max = el.scrollWidth-el.clientWidth
      geometry.current={max}
      setLocked(count<=1)
      const idx=clips.findIndex(p=>p.items.some(c=>c.slug===focus.current))
      jump(idx<0 ? count-1:idx,true)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    function wheel(e){
      if(document.querySelector('dialog[open]') || e.ctrlKey || e.target.closest('select')) return
      e.preventDefault()
      const scale = e.deltaMode===1 ? 32 : e.deltaMode===2 ? el.clientWidth : 1
      // Wheel down goes back into the archive. Native horizontal gestures keep their direction.
      if(geometry.current.max===0){move(Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:-e.deltaY));return}
      el.scrollLeft+=scale*(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:-e.deltaY)
    }
    function key(e){
      if(document.querySelector('dialog[open]') || e.target.closest('input,select') || e.altKey || e.ctrlKey || e.metaKey) return
      if(e.key==='ArrowLeft') move(-1)
      else if(e.key==='ArrowRight') move(1)
      else if(e.key==='Home') jump(0)
      else if(e.key==='End') jump(count-1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',key)
    window.addEventListener('wheel',wheel,{passive:false})
    return ()=>{
      observer.disconnect()
      window.removeEventListener('keydown',key)
      window.removeEventListener('wheel',wheel)
    }
  },[clips])
  useLayoutEffect(()=>{
    if(playing) {
      const i = clips.findIndex(p=>p.items.some(c=>c.slug===playing))
      if (i>=0) {focus.current=playing; jump(i,true)}
    }
  },[playing,clips])

  function down(e){
    moved.current=false
    if(e.pointerType==='touch'||e.button!==0) return
    drag.current={x:e.clientX,left:rail.current.scrollLeft}
  }
  function motion(e){
    if(!drag.current) return
    const dx=e.clientX-drag.current.x
    if(!moved.current && Math.abs(dx)<5) return
    moved.current=true
    const el=rail.current
    el.setPointerCapture(e.pointerId)
    el.classList.add('dragging')
    el.scrollLeft=drag.current.left-dx
  }
  function up(){
    drag.current=null
    rail.current.classList.remove('dragging')
  }
  const position=clamp(index,0,count-1)
  // Keep the entire scroll range, mounting only the cards near the viewport.
  const first=Math.max(0,position-24),end=Math.min(count,position+25)
  const offset = count===1 ? -.46 : position>=count/2 ? -.5 : .5
  return <>
    <div className="rail" ref={rail} role="region" aria-label="Oś czasu klipów" tabIndex={0}
      onScroll={track} onPointerDown={down} onPointerMove={motion} onPointerUp={up} onPointerCancel={up}
      onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId)) up()}}
      onClickCapture={e=>{if(moved.current && e.detail){e.preventDefault();e.stopPropagation()}}}
      onDragStart={e=>e.preventDefault()}>
      <div className="track">
        <div aria-hidden="true" style={{flex:'none',width:'calc(var(--step) * '+first+')'}}/>
        {clips.slice(first,end).map((period,j)=><div className={'event '+((count-first-j)%2?'above':'below')+(position===first+j?' selected':'')} key={period.key}>
          <div className="pin"/>
          <time dateTime={scale===3?period.cover.date:period.key} title={scale===3?period.cover.full:period.label}>{period.label}</time>
          {scale===3 ? <Card clip={period.cover} {...props}/> :
            <PeriodCard period={period} scale={scale} drill={()=>{
              focus.current=period.items.at(-1).slug
              zoom(scale+1)
            }}/>}
        </div>)}
        <div aria-hidden="true" style={{flex:'none',width:'calc(var(--step) * '+(count-end)+')'}}/>
        <Traveller key={scale} step={position} live={live} style={{
          '--shift':position-(count-1)/2+offset,
          '--clearance':Math.sign(offset)*((count-position)%2?-1:1)
        }}/>
      </div>
    </div>
    <Navigator clips={clips} index={Math.min(index,count-1)} jump={jump} move={move} locked={locked}/>
  </>
}
