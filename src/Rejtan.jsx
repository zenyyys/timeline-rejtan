import React, {memo,useEffect,useRef,useState} from 'react'
import './activities.css'

// A 56 × 52 pixel puppet. The reference pose has the fist on the left,
// a tied-back ponytail, square glasses and a pointed fish held upright.
export function Face(){
  return <g>
    <g className="ponytail">
      <path fill="#281923" d="M32 13h7v3h2v7h-1v3h-4v-3h-2z"/>
      <path fill="#976142" d="M35 14h3v3h2v5h-2v-3h-2z"/>
      <path fill="#dc9d5e" d="M37 15h1v3h1v2h-1v-1h-1z"/>
    </g>
    <path fill="#241920" d="M21 1h10v1h3v2h2v2h2v6h1v5h-2v2h-3v2h-2v2h-2v2h-9v-1h-2v-2h-2v-3h-2V8h1V5h2V3h3z"/>
    <path fill="#75432e" d="M21 2h10v1h3v2h2v2h1v8h-3v3H16V8h1V5h2V4h2z"/>
    <path fill="#ae7041" d="M21 2h9v1h3v2h2v2h1v3h-3V8h-2V6H20v2h-3V6h2V4h2z"/>
    <path fill="#ebaf6a" d="M21 2h4v1h-3v1h-2v1h-2V4h2V3h1zM27 2h3v1h2v1h-4V3h-1zM32 5h2v1h-2z"/>
    <path fill="#633528" d="M25 2h1v2h2v1h-3v1h-3V5h2V4h1zM30 5h2v1h-2zM19 6h2v1h-2z"/>
    <path fill="#bd674e" d="M22 6h7v1h3v2h2v5h1v-2h2v1h1v3h-2v2h-3v2h-2v2h-2v2h-7v-1h-2v-2h-2v-3h-2v-7h1V9h2V7h3z"/>
    <path fill="#f3a473" d="M21 6h7v1h3v2h2v8h-1v2h-2v2h-2v1h-7v-1h-2v-3h-2v-8h1V8h2V7h1zM35 13h2v3h-2z"/>
    <path fill="#ffcc94" d="M22 6h5v1h3v2h1v5h-1v3h-5v-1h-3v1h-4v-7h1V8h2V7h1z"/>
    <path fill="#804431" d="M18 9h1V8h3v1h1v1h-2V9h-2v1h-1zM26 9h1V8h4v1h1v1h-2V9h-2v1h-2z"/>
    <path fill="#ee805f" d="M17 16h4v1h-4zM29 16h3v1h-3zM23 15h2v1h1v1h-3z"/>
    <path fill="#ae634a" d="M18 18h1v1h1v1h-2zM30 19h2v1h-2zM20 21h2v1h-2zM28 21h2v1h-2zM24 23h3v1h-3z"/>
    <path fill="#441822" d="M20 18h9v2h-1v1h-1v1h-4v-1h-1v-1h-1v-1h-1z"/>
    <path fill="#ffefe1" d="M21 18h6v1h-6z"/>
    <path fill="#ed6965" d="M24 20h3v2h-4v-1h1z"/>
    <path fill="#161522" fillRule="evenodd" d="M14 10h9v1h2v-1h9v-1h2v2h-2v4h-1v1h-7v-1h-1v-3h-2v3h-1v1h-6v-1h-1v-3h-1zM17 11v4h5v-4zM26 11v4h6v-4z"/>
    <path fill="#fff5da" d="M17 11h5v3h-5zM26 11h6v3h-6z"/>
    <g className="pupils">
      <path fill="#453137" d="M18 11h3v3h-3zM28 11h3v3h-3z"/>
      <path fill="#fff" d="M18 11h1v1h-1zM28 11h1v1h-1z"/>
    </g>
    <path fill="#827388" d="M15 10h4v1h-4zM26 10h4v1h-4z"/>
  </g>
}

function Arm(){
  return <g className="flex-arm">
    <path fill="#231923" d="M6 9h2V7h5v1h2v2h1v4h-4v-1h-2v4H9v4h4v1h5v9h-6v-1H8v-1H5v-2H2v-2H1v-5h1v-3h2v-4h2z"/>
    <path fill="#bd6448" d="M7 10h2V8h4v1h1v2h1v2h-2v-1H9v4H8v4H7v2h6v1h4v7h-4v-1H9v-1H6v-1H4v-2H2v-5h1v-3h2v-4h2z"/>
    <path fill="#f4a16d" d="M7 10h2V8h3v1h1v2h-3v1H8v3H7v4H6v4h2v-1h5v2h3v4h-5v-1H7v-1H4v-2H3v-4h1v-3h2v-4h1z"/>
    <path fill="#ffd49a" d="M7 10h2V8h3v1h-2v1H8v3H7zM5 17h1v3H5v3H3v-3h1v-2h1zM9 22h4v1H9z"/>
    <path fill="#a24c39" d="M10 10h1v2h-1zM12 10h1v2h-1zM6 21h1v3H6z"/>
  </g>
}

function Fish(){
  return <g className="catch">
    <g className="tail">
      <path fill="#161726" d="M42 35h5v5h2v3h1v4h-3v-1h-3v-1h-2v2h-2v1h-4v-3h2v-2h2v-3h2z"/>
      <path fill="#9d8576" d="M43 36h3v5h2v3h1v2h-2v-2h-4v-1h-1v2h-2v1h-2v-1h1v-1h2v-3h2z"/>
      <path fill="#dfb594" d="M45 40h1v2h1v2h-1v-1h-1zM40 44h2v1h-2z"/>
    </g>
    <path fill="#201c28" d="M46 0h3v4h1v3h2v5h1v3h1v6h-3v6h-1v4h-2v5h-2v2h-5v-3h-3v-4h1v-5h-1V15h2v-4h2V8h2V5h1V2h1z"/>
    <path fill="#777065" d="M47 1h1v4h1v3h2v5h1v3h1v4h-2v-2h-1v8h-1v4h-2v5h-2v2h-3v-3h-3v-2h1v-6h-1V16h2v-5h2V9h2V5h1V3h1z"/>
    <path fill="#b09978" d="M47 2h1v4h1v3h1v14h-1v5h-2v4h-2v4h-2v-4h-1V19h1v-5h1V9h2V6h1z"/>
    <path fill="#e1ceb0" d="M48 6h1v2h1v4h-2v2h2v9h-1v4h-2v3h-1V20h1v-5h-1v-4h2z"/>
    <path fill="#e0b29b" d="M49 16h2v6h-2zM46 28h2v3h-1v2h-1z"/>
    <path fill="#514839" d="M44 11h2v1h3v1h2v1h-4v-1h-2v-1h-1zM42 15h2v1h-2zM40 18h2v1h-2zM43 20h2v1h-2zM41 23h2v1h-2zM43 27h2v1h-2zM42 30h1v2h-1z"/>
    <path fill="#fff2ca" d="M44 8h3v3h-3zM46 6h1v1h-1zM45 17h1v1h-1zM43 23h1v1h-1zM44 29h1v1h-1z"/>
    <path fill="#221d28" d="M45 9h2v2h-2zM48 12h3v1h-3z"/>
    <path fill="#923f36" d="M36 26h3v-1h3v2h1v4h-5v-1h-2z"/>
    <path fill="#f9aa76" d="M36 26h3v1h3v3h-5v-1h-1z"/>
    <path fill="#ffda9d" d="M39 27h3v1h-3z"/>
  </g>
}

function Shirt(){
  return <g>
    <path fill="#0f0d19" d="M19 21h13v1h4v2h3v7h-4v10H17v-9h-4v-3h1v-6h3v-1h2z"/>
    <path fill="#302c35" d="M18 22h13v1h5v2h2v4h-4v10H19v-9h-4v-6h3z"/>
    <path fill="#191821" d="M19 24h13v2h2v11h-2v2H20v-2h-2v-9h-2v-3h3z"/>
    <path fill="#696071" d="M14 24h2v-1h3v1h-2v1h-2v4h-1zM31 22h4v1h-4zM19 38h3v1h-3z"/>
    <path fill="#b97b37" d="M23 28h5v1h2v3h-2v2h2v3h-8v-3h1v-2h-2v-2h2zM21 27h1v2h-1zM30 27h1v1h-1z"/>
    <path fill="#f5c467" d="M24 29h4v1h-2v2h-2zM22 34h2v2h-2zM28 33h1v3h-1z"/>
    <path fill="#fff2cc" d="M26 25h1v2h2v-1h1v2h-4z"/>
  </g>
}

function Angling(){
  return <>
    <path fill="#563135" d="M8 40h29v5h-3v7h-5v-7H16v7h-5v-7H8z"/>
    <path fill="#da8945" d="M9 40h27v2H9zM12 45h2v6h-2zM30 45h2v6h-2z"/>
    <path fill="#2162ad" d="M58 50h6v-2h32v2h6v2H58z"/>
    <path fill="#86faff" className="ripple" d="M56 49h13v1H56zM70 47h14v1H70zM88 49h12v1H88zM73 51h9v1h-9z"/>
    <g className="minnow">
      <path fill="#222039" d="M79 43h4v-2h8v2h3v2h3v-3h3v10H96v-3h-3v2H82v-2h-3z"/>
      <path fill="#ff914a" d="M80 44h3v-2h7v2h3v2h5v-2h1v6h-2v-2h-5v2H82v-2h-2z"/>
      <path fill="#ffe89c" d="M83 47h9v2h-9zM85 43h5v1h-5z"/>
      <path fill="#201528" d="M82 44h2v2h-2z"/>
    </g>
    <path stroke="#effcff" strokeWidth="1.1" d="M77 10v34"/>
    <g className="float">
      <path fill="#fff" d="M76 37h2v5h2v4h-6v-4h2z"/>
      <path fill="#ff434e" d="M76 36h2v4h-2zM74 42h6v2h-6z"/>
    </g>
    <path d="M28 38 55 14 67 9h11" fill="none" stroke="#1b1524" strokeWidth="4"/>
    <path d="M28 38 55 14 67 9h11" fill="none" stroke="#ffc46e" strokeWidth="2"/>
    <path fill="#242239" d="M40 28h7v7h-7z"/>
    <path fill="#baebff" d="M41 29h4v4h-4z"/>
  </>
}

function Computer(){
  return <>
    <path fill="#141124" d="M30 19h8v20h14v5h-9v5h7v3H31v-3h8v-5h-7v-5h-2z"/>
    <path fill="#9852df" d="M31 20h3v18h-3zM34 40h14v2H34z"/>
    <path fill="#191423" d="M52 34h51v6h-3v12h-5V40H61v12h-5V40h-4z"/>
    <path fill="#8a60b8" d="M53 35h49v2H53zM57 40h2v11h-2zM96 40h2v11h-2z"/>
    <path fill="#161126" d="M65 6h37v23H86v3h6v2H76v-2h6v-3H65z"/>
    <path fill="#9485bc" d="M66 7h35v1H66zM66 8h1v18h-1zM68 27h32v1H68zM83 29h2v3h-2z"/>
    <path fill="#392f62" d="M68 9h31v17H68z"/>
    <g className="live-screen">
      <path fill="#ed2048" d="M68 9h31v17H68z"/>
      <path className="rec-light" fill="#fff" d="M70 16h3v3h-3z"/>
      <path fill="#fff" d="M75 14h2v6h3v2h-5zM81 14h2v8h-2zM84 14h2v5h2v-5h2v6h-1v2h-4v-2h-1zM92 14h6v2h-4v1h3v2h-3v1h4v2h-6z"/>
      <path fill="#ff768b" d="M68 9h31v1H68zM68 10h1v16h-1z"/>
    </g>
    <path fill="#5cfafa" d="M56 32h17v2H56zM86 27h2v1h-2z"/>
    <path fill="#aa67ff" d="M60 32h3v2h-3zM66 32h4v2h-4z"/>
  </>
}

function Activity({live,sleep}){
  return <svg className={live?'at-pc':sleep?'napping':'angling'} viewBox="0 0 104 52" shapeRendering="crispEdges" aria-hidden="true">
    {live?<Computer/>:<Angling/>}
    <g className="actor">
      <g className="stride">
        <path className="leg-one" fill="#1e1a29" stroke="#0f0c17" strokeWidth="2" d="M18 38h9v7h-4v6H12v-4h6z"/>
        <path className="leg-two" fill="#353043" stroke="#0f0c17" strokeWidth="2" d="M25 38h12v9h5v4H31v-8h-6z"/>
      </g>
      <g className="seated">
        <path fill="#111021" d="M17 37h24v10h5v5H32v-8h-4v4h3v4H19v-8h-2z"/>
        <path fill="#474158" d="M20 39h19v7h-4v-4H20zM21 43h4v4h-4z"/>
        <path fill="#c6bcde" d="M20 50h10v1H20zM33 50h12v1H33z"/>
      </g>
      <g className="actor-body">
        <Shirt/>
        <g className="actor-head">
          <g transform="translate(52 0) scale(-1 1)">
            <Face/>
            {sleep&&<path fill="#553336" d="M17 11h5v4h-5zM26 11h6v4h-6zM20 18h9v2h-9z"/>}
            {sleep&&<path fill="#f5ac79" d="M17 11h5v2h-5zM26 11h6v2h-6zM19 18h11v4H19z"/>}
            {live&&<g className="headset">
              <path fill="#161021" d="M16 5h3V2h4V0h10v2h3v3h2v5h3v9h-8V9h2V5h-3V3h-9v1h-4v4h-3z"/>
              <path fill="#ba7dff" d="M23 1h9v1h-9zM35 10h5v8h-5z"/>
              <path fill="#57e5fa" d="M36 12h3v4h-3z"/>
              <path fill="#161021" d="M35 17h2v3h-7v1h-3v-3h3v1h5z"/>
            </g>}
          </g>
        </g>
        <g className="action-arm">
          <path fill="#221624" d="M15 28h6v4h9v-2h6v-2h5v6h-6v2h-5v2H17v-2h-2z"/>
          <path fill="#ee9866" d="M16 29h4v4h11v-2h6v-2h3v4h-6v2h-5v2H18v-2h-2z"/>
          <path fill="#ffd296" d="M17 29h2v5h9v1H17zM36 30h3v2h-3z"/>
        </g>
      </g>
    </g>
    {sleep&&<g className="snores" fill="#ecf7ff" stroke="#282044" strokeWidth="1.6" paintOrder="stroke">
      <path d="M39 10h7v2h-2v2h-2v1h4v2h-7v-2h1v-2h2v-1h-3z"/>
      <path d="M49 1h10v3h-2v2h-2v2h-2v1h6v2H49V8h2V6h2V4h2V3h-6z"/>
    </g>}
  </svg>
}

export const Traveller = memo(function Traveller({step,style,live}){
  const last=useRef(step)
  const [walking,setWalking]=useState(false)
  const [face,setFace]=useState(1)
  const [sleep,nap]=useState(false)
  useEffect(()=>{
    if(live!==false||walking){nap(false);return}
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const timer=setTimeout(()=>nap(!sleep),sleep?10000:16000)
    return ()=>clearTimeout(timer)
  },[live,walking,sleep])
  useEffect(()=>{
    if(last.current===step) return
    setFace(step>last.current?1:-1)
    last.current=step
    setWalking(true)
    const stop=setTimeout(()=>setWalking(false),550)
    return ()=>clearTimeout(stop)
  },[step])
  const active=typeof live==='boolean'
  const Wrapper=live?'a':'div'
  const label=live?'Rejtan jest na żywo. Otwórz Twitcha':sleep?'Rejtan drzemie':'Rejtan łowi ryby'
  return <Wrapper className={'traveller'+(walking?' walking':'')+(active?' reactive':'')} style={{...style,'--face':face}}
    {...live?{href:'https://www.twitch.tv/rejtan2137',target:'_blank',rel:'noopener noreferrer',title:label,'aria-label':label}:
      active?{role:'img','aria-label':label}:{'aria-hidden':true}}>
    {active&&<Activity live={live} sleep={!live&&sleep}/>}
    {(!active||walking)&&
    <svg viewBox="0 0 56 52" shapeRendering="crispEdges">
      <g className="boot a">
        <path fill="#14111b" d="M18 39h9v13H15v-4h2v-4h1z"/>
        <path fill="#494052" d="M19 40h6v3h-2v3h-4zM17 49h7v1h-7z"/>
        <path fill="#dad6ec" d="M16 50h10v1H16z"/>
      </g>
      <g className="boot b">
        <path fill="#14111b" d="M27 39h8v6h1v3h3v4H27z"/>
        <path fill="#383142" d="M29 41h5v5h-4zM29 49h8v1h-8z"/>
        <path fill="#dad6ec" d="M28 50h10v1H28z"/>
      </g>
      <g className="body">
        <Arm/>
        <Shirt/>
        <Face/>
        <Fish/>
      </g>
    </svg>}
  </Wrapper>
})
