import React, {memo,useEffect,useRef} from 'react'

const seasons = {
  2018: 'morning', 2019: 'snow', 2021: 'forest',
  2022: 'rain', 2023: 'leaves', 2025: 'aurora', 2026: 'stars'
}
const motes = Array.from({length:76},(_,i)=>(
  <i key={i} style={{left:(i*37.31%108-3)+'%', '--phase':-(i*7.81%19)+'s',
    '--rate':.7+(i*4.27%1),'--light':.24+(i*3.71%.54)}}/>
))

export const Scenery = memo(function Scenery({year}){
  const scene = seasons[year] || 'stars'
  const previous = useRef(scene)
  useEffect(()=>{previous.current=scene},[scene])
  const landscape = name=><div key={name} className={'landscape '+name}/>
  return <div aria-hidden="true" className={'scenery '+scene}>
    {previous.current!==scene && landscape(previous.current)}
    {landscape(scene)}
    <div key={'weather'+scene} className="weather">{motes}</div>
  </div>
})

