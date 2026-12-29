import React, {useLayoutEffect, useRef, useState} from 'react'
import {ChevronFirst,ChevronLast,ChevronLeft,ChevronRight} from 'lucide-react'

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

export default function Timeline({clips,Card,playing,...props}){
  const rail = useRef(null)
  const [locked,setLocked] = useState(false)
  const [index,setIndex] = useState(clips.length-1)
  const drag = useRef(null)
  const moved = useRef(false)
  const geometry = useRef({})
  const count = clips.length

  function jump(i,instant=false){
    const el = rail.current
    const {step,first} = geometry.current
    const left = first + i*step - el.clientWidth/2
    el.scrollTo({left: i===count-1 ? el.scrollWidth : i===0 ? 0 : left,behavior:instant?'instant':behavior()})
  }
  function move(direction){
    rail.current.scrollBy({left:direction*geometry.current.step,behavior:behavior()})
  }
  function track(){
    const el = rail.current
    const {step,first,width,max:oldMax} = geometry.current
    const max = el.scrollWidth-el.clientWidth
    if(width!==el.clientWidth || oldMax!==max) return
    geometry.current.lastScroll=el.scrollLeft
    const i = Math.round((el.scrollLeft+el.clientWidth/2-first)/step)
    setIndex(el.scrollLeft>=max-1?count-1:el.scrollLeft<=1?0:clamp(i,0,count-1))
  }

  useLayoutEffect(()=>{
    const el = rail.current
    const row = el.firstElementChild
    function measure(){
      const last = geometry.current
      const old = last.width ? (last.lastScroll+last.width/2-last.first)/last.step : count-1
      const first = row.firstElementChild
      const step = first.getBoundingClientRect().width
      geometry.current = {first:first.offsetLeft+step/2, step, width:el.clientWidth,max:el.scrollWidth-el.clientWidth}
      setLocked(el.scrollWidth<=el.clientWidth)
      if(last.max===undefined || last.lastScroll>=last.max-1 || old>=count-1) el.scrollLeft=el.scrollWidth
      else el.scrollLeft=last.lastScroll>0?geometry.current.first+old*step-el.clientWidth/2:0
      track()
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    function wheel(e){
      if(document.querySelector('dialog[open]') || e.ctrlKey || e.target.closest('select')) return
      e.preventDefault()
      const scale = e.deltaMode===1 ? 32 : e.deltaMode===2 ? el.clientWidth : 1
      // Wheel down goes back into the archive. Native horizontal gestures keep their direction.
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
  },[count])
  useLayoutEffect(()=>{
    if(playing) {
      const i = clips.findIndex(c=>c.slug===playing)
      if (i>=0) jump(i,true)
    }
  },[playing])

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
  return <>
    <div className="rail" ref={rail} role="region" aria-label="Oś czasu klipów" tabIndex={0}
      onScroll={track} onPointerDown={down} onPointerMove={motion} onPointerUp={up} onPointerCancel={up}
      onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId)) up()}}
      onClickCapture={e=>{if(moved.current && e.detail){e.preventDefault();e.stopPropagation()}}}
      onDragStart={e=>e.preventDefault()}>
      <div className="track">
        {clips.map((clip,i)=><div className={'event '+((count-i)%2?'above':'below')} key={clip.slug}>
          <div className="pin"/>
          <time dateTime={clip.date} title={clip.full}>{clip.short}</time>
          <Card clip={clip} {...props}/>
        </div>)}
      </div>
    </div>
    <Navigator clips={clips} index={Math.min(index,count-1)} jump={jump} move={move} locked={locked}/>
  </>
}
