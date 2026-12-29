import React,{useEffect,useRef,useState} from 'react'
import {ArrowUpRight,AtSign,ChevronDown} from 'lucide-react'

const profiles=[
  ['Twitch','rejtan2137','https://www.twitch.tv/rejtan2137','#b282ff','M5 1 1 5v15h5v4l4-4h4l8-8V1H5Zm1 2h14v8l-3.5 3.5H13l-3 3v-3H6V3Zm5 3v5h2V6h-2Zm5 0v5h2V6h-2Z'],
  ['YouTube','Rejtan2137','https://www.youtube.com/channel/UChXToUr8u8oECASVJXlMmXQ','#ff4c59','M2 5Q0 6 0 12T2 19Q12 21 22 19Q24 18 24 12T22 5Q12 3 2 5M10 8L17 12 10 16Z'],
  ['TikTok','@rejtan2137','https://www.tiktok.com/@rejtan2137','#50f5ed','M13 1h4q0 5 5 5v4q-3 .2-5-1.6v8a7 7 0 1 1-7-7v4a3 3 0 1 0 3 3z'],
  ['Instagram','@trochajacek','https://www.instagram.com/trochajacek/','#ff69b8','M8 1h8q7 0 7 7v8q0 7-7 7H8q-7 0-7-7V8Q1 1 8 1m0 2q-5 0-5 5v8q0 5 5 5h8q5 0 5-5V8q0-5-5-5ZM12 6a6 6 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M18 5a1.4 1.4 0 1 0 .01 0']
]
export function Links({compact=false}){
  return <div className={compact?'profiles small-profiles':'profiles'}>{profiles.map(([name,handle,url,color,path])=>
    <a key={name} href={url} target="_blank" rel="noopener noreferrer" title={name+' · '+handle} aria-label={name+' '+handle}>
      <svg width="22" height="22" fill={color} viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={path}/></svg>
      {!compact&&<><span>{name}<small>{handle}</small></span><ArrowUpRight size={16}/></>}
    </a>)}</div>
}
export function Profiles(){
  const [shown,show]=useState(false)
  const root=useRef(null)
  useEffect(()=>{
    if(!shown)return
    function outside(e){if(!root.current.contains(e.target))show(false)}
    function escape(e){if(e.key==='Escape'){show(false);root.current.querySelector('button').focus()}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape)
    }
  },[shown])
  return <div ref={root} className="profiles-menu">
    <button className="secondary" aria-expanded={shown} aria-label="Profile Rejtana" title="Profile Rejtana" onClick={()=>show(!shown)}><AtSign/><span>Profile</span><ChevronDown size={15}/></button>
    {shown&&<Links/>}
  </div>
}

