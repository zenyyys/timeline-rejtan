import React,{useEffect,useRef,useState} from 'react'
import {Download,RotateCcw} from 'lucide-react'
import {number} from './archive.js'
import {timeSum} from './recap.js'
import {durationLabel,shortDay} from './activity.js'

async function paint(canvas,r){
  const c=canvas.getContext('2d')
  const cover=new Image()
  cover.src=import.meta.env.BASE_URL+'wrapped.webp'
  await Promise.all([cover.decode(),document.fonts.load('italic 900 120px "Barlow Condensed"'),document.fonts.ready])
  const [ink,glow,hot]=r.colors
  const base='#130d25'
  const grad=c.createLinearGradient(0,0,830,1660)
  grad.addColorStop(0,ink)
  grad.addColorStop(.52,glow)
  grad.addColorStop(1,base)
  c.fillStyle=grad
  c.fillRect(0,0,1080,1920)
  c.save()
  c.translate(540,784)
  c.fillStyle='#ffffff12'
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16)
    c.beginPath()
    c.moveTo(0,0)
    c.lineTo(1400,0)
    c.lineTo(1400,105)
    c.fill()
  }
  c.restore()
  function label(text,x,y,size,color='#fff',max=964,headline=false){
    c.fillStyle=color
    c.font=headline?'italic 900 '+size+'px "Barlow Condensed"':'750 '+size+'px "Inter Variable"'
    c.fillText(text,x,y,max)
  }
  function star(x,y){
    c.fillStyle=hot
    c.fillRect(x-14,y-50,28,100)
    c.fillRect(x-50,y-14,100,28)
    c.fillRect(x-28,y-28,56,56)
  }
  label('REJTAN2137    /    TWITCH',55,90,35)
  label(r.year,r.all?740:875,95,67,hot,r.all?290:160,true)
  label('WRAPPED',38,375,365,base,985,true)
  label('WRAPPED',38,359,365,hot,985,true)
  star(113,571);star(947,845);star(152,986)
  c.drawImage(cover,107,385,866,866)
  c.fillStyle=base
  c.fillRect(0,1164,1080,756)
  c.fillStyle=hot
  c.fillRect(0,1164,1080,12)
  const data=[['KLIPY',number(r.ranked.length)],['WYŚWIETLENIA',number(r.views)],
    ...(r.live.list.length?[['CZAS LIVE ≈',durationLabel(r.live.seconds)],['TRANSMISJE',r.live.list.length]]:
      [['DŁUGOŚĆ KLIPÓW',timeSum(r.seconds)],['DNI Z KLIPAMI',r.days]])]
  data.forEach(([title,value],i)=>{
    const x=58+(i%2)*506,y=1264+Math.floor(i/2)*185
    label(title,x,y,29,'#c9bbdc')
    label(value,x,y+108,122,hot,442,true)
  })
  const clip=r.ranked[0],stream=r.live.longest
  label(clip?(r.all?'HIT ARCHIWUM':'KLIP ROKU'):'NAJDŁUŻSZA TRANSMISJA',58,1650,29,'#c9bbdc')
  label(clip?clip.title:stream.title,55,1740,86,'white',960,true)
  label(clip?clip.short+'    /    '+clip.game:shortDay(stream.day)+'    /    '+durationLabel(stream.span),58,1800,31)
  label('TWITCH + TWITCHTRACKER   /   DANE CZĘŚCIOWE   /   ODZNAKI '+r.badges.filter(b=>b.unlocked).length+' Z '+r.badges.length,58,1880,24,'#c9bbdc')
}

export function Poster({r,replay}){
  const ref=useRef(null)
  const [href,setHref]=useState('')
  useEffect(()=>{
    let live=true,url
    const canvas=ref.current
    paint(canvas,r).then(()=>{
      if(!live)return
      canvas.toBlob(blob=>{
        if(!live)return
        if(!blob){setHref(null);return}
        url=URL.createObjectURL(blob)
        setHref(url)
      },'image/png')
    }).catch(()=>{if(live)setHref(null)})
    return ()=>{live=false;if(url)URL.revokeObjectURL(url)}
  },[r])
  return <section className="wr-final">
    <canvas width="1080" height="1920" ref={ref} aria-label={'Plakat Rejtan Wrapped '+r.year}/>
    <div><p className="wr-kicker">REJTAN WRAPPED • {r.year}</p>
      <h2>{r.all?'Cała historia':'Rok'} w jednej <em>klatce.</em></h2>
      <p className="wr-copy">Zabierz ze sobą plakat z wynikami i odznakami.</p>
      <div className="wr-choices">
        {href?<a className="wr-cta" href={href} download={'Rejtan-Wrapped-'+r.year+'.png'}><Download/>Pobierz PNG</a>
          :<button className="wr-cta" disabled>{href===null?'Błąd plakatu':'Tworzę plakat…'}</button>}
        <button className="wr-text" onClick={replay}><RotateCcw/>Od początku</button>
      </div>
    </div>
  </section>
}
