import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,Crown,Download,Flame,Play,RotateCcw,Search,Shuffle,Sparkles,UserRound} from 'lucide-react'
import {clipCount,number,viewCount} from './archive.js'
import {login,personalRoasts,tiers} from './show.js'
import {drawCard} from './collectible.js'

export function ViewerSearch({authors,choose,back}){
  const [query,write]=useState('')
  const [error,setError]=useState(false)
  const term=login(query)
  const found=authors.filter(a=>login(a.name).includes(term))
    .sort((a,b)=>Number(login(b.name).startsWith(term))-Number(login(a.name).startsWith(term)))
  function submit(e){
    e.preventDefault()
    const exact=found.find(a=>login(a.name)===term)
    if(exact)choose(exact.name)
    else if(found.length===1&&term)choose(found[0].name)
    else setError(true)
  }
  return <section className="wr-lookup">
    <div>
      <p className="wr-kicker"><UserRound/> {authors.length} kliperów • All Time</p>
      <h2>Twój <em>Wrapped</em></h2>
      <p className="wr-copy">Wpisz nick autora klipów z Twitcha. Odkryj swój największy hit i odbierz kartę kolekcjonerską.</p>
      <button className="wr-text" onClick={back}>Wróć do kanału</button>
    </div>
    <div className="viewer-finder">
      <form onSubmit={submit}>
        <Search/><input placeholder="Nick z Twitcha" aria-label="Nick z Twitcha" maxLength={50} autoComplete="off" value={query} onChange={e=>{write(e.target.value);setError(false)}}/>
        <button aria-label="Pokaż mój Wrapped" type="submit"><ArrowRight/></button>
      </form>
      <p role="status">{!found.length?'Brak klipów tego autora. Sprawdź nick lub spróbuj dawnej nazwy.':error?'Wybierz autora z listy.':term?'Pasujący kliperzy':'Najaktywniejsi kliperzy'}</p>
      {found.slice(0,5).map(a=><button key={a.name} onClick={()=>choose(a.name)}>
        <b>{a.name}</b><small>{clipCount(a.items.length)}</small><ArrowRight size={16}/></button>)}
    </div>
  </section>
}

export function Profile({r,Count}){
  const v=r.viewer
  return <section className="wr-me">
    <div><p className="wr-kicker"><Crown/> Kliper • All Time</p>
      <h2>{v.name}</h2><p className="wr-copy">Miejsce <strong>#{v.rank}</strong> z {v.total} w historii kanału. Twoje klipy to <strong>{v.share}</strong> całego archiwum.</p></div>
    <div className="me-stats">
      <strong><Count value={v.items.length}/></strong><span>Twoje klipy</span>
      <strong><Count value={v.views}/></strong><span>Wyświetlenia</span>
      <p>Ulubiona kategoria • {clipCount(v.count)}</p><b>{v.game}</b>
    </div>
  </section>
}

function Clip({c,watch,tag}){
  return <div className="viewer-clip">
    {tag&&<p className="wr-kicker">{tag} • {c.short}</p>}
    <button className="wr-feature" onClick={()=>watch(c)} aria-label={'Odtwórz '+c.title}>
      <img src={import.meta.env.BASE_URL+'thumbs/'+c.slug+'.webp'} alt=""/><span><Play fill="currentColor"/></span><small>{c.duration}</small>
    </button>
    <b title={c.title}>{c.title}</b><small>{viewCount(c.views)} · {c.game}</small>
  </div>
}
export function Memory({r,watch}){
  const {first,last}=r.viewer
  return <section className="wr-memory">
    <Clip c={first} tag="Pierwszy klip" watch={watch}/>
    {first===last?<h2>Debiut i <em>finał w jednym.</em></h2>:<Clip c={last} tag="Ostatni klip" watch={watch}/>}
  </section>
}
export function Best({r,watch}){
  const v=r.viewer
  return <section className="wr-best">
    <div><p className="wr-kicker"><Sparkles/> Twój hit • {v.top.short}</p>
      <h2>{number(v.top.views)}<em>wyświetleń</em></h2>
      <p className="wr-copy">{v.views?Math.round(v.top.views*100/v.views)+'% wyświetleń Twoich klipów pochodzi z tego momentu.':'Twój pierwszy klip czeka na pierwsze wyświetlenie.'}</p>
    </div>
    <Clip c={v.top} watch={watch}/>
  </section>
}
export function Personal({r,watch}){
  const [pos,pick]=useState(0)
  const list=personalRoasts(r.viewer)
  const item=list[pos]
  return <section className="wr-personal">
    <div>
      <p className="wr-kicker"><Flame/>Rejtan AI • Twój roast</p>
      <p className="roast-line" aria-live="polite" key={pos}>{item.joke}</p>
      <button className="wr-cta roast-next" onClick={()=>pick((pos+1)%list.length)}><Shuffle size={17}/>Dawaj kolejny <span>{pos+1} / {list.length}</span></button>
    </div>
    <Clip c={item.clip} watch={watch} tag={item.label}/>
  </section>
}

export function Card({r,replay,switchViewer}){
  const v=r.viewer
  const ref=useRef(null)
  const [url,set]=useState('')
  const [back,turn]=useState(false)
  useEffect(()=>{
    let active=true,href
    const portrait=new Image()
    const canvas=ref.current
    portrait.src=import.meta.env.BASE_URL+'wrapped.webp'
    Promise.all([portrait.decode(),document.fonts.load('italic 900 110px "Barlow Condensed"'),document.fonts.load('750 32px "Inter Variable"')])
      .then(()=>{
        if(!active)return
        drawCard(canvas,v,portrait)
        canvas.toBlob(blob=>{
          if(!active)return
          if(!blob){set(null);return}
          href=URL.createObjectURL(blob)
          set(href)
        },'image/png')
      }).catch(()=>{if(active)set(null)})
    return ()=>{active=false;if(href)URL.revokeObjectURL(href)}
  },[v])
  function tilt(e){
    const el=e.currentTarget
    const b=el.getBoundingClientRect()
    const x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height
    el.style.setProperty('--tilt-x',((.5-y)*22)+'deg')
    el.style.setProperty('--tilt-y',((x-.5)*24)+'deg')
    el.style.setProperty('--glint',x*100+'%')
  }
  return <section className="wr-card">
    <button className="holo" aria-label={back?'Pokaż przód karty':'Obróć kartę i pokaż progi rzadkości'} aria-pressed={back}
      onClick={()=>turn(!back)} onPointerMove={tilt} onPointerLeave={e=>e.currentTarget.removeAttribute('style')}>
      <span className="holo-inner">
        <span className="holo-face"><canvas ref={ref} width="900" height="1260"/><i/></span>
        <span className="holo-back" aria-hidden={!back}>
          <Crown/><strong>Rzadkość karty</strong>
          {tiers.map(([n,name,color],i)=><span key={n} style={{color}} data-own={i===v.tier}>{name}<b>{n}+</b></span>)}
          <small>Liczba klipów • All Time</small>
        </span>
      </span>
    </button>
    <div><p className="wr-kicker"><Sparkles/> Karta #{String(v.rank).padStart(3,'0')} • {v.name}</p>
      <h2>{v.rarity}</h2>
      <p className="wr-copy">{clipCount(v.items.length)} · {viewCount(v.views)}. Kliknij kartę, żeby sprawdzić progi rzadkości.</p>
      <div className="wr-choices">
        {url?<a className="wr-cta" href={url} download={'Rejtan-'+v.name+'.png'}><Download size={18}/>Pobierz PNG</a>:<button className="wr-cta" disabled>{url===null?'Błąd zapisu':'Rysuję kartę…'}</button>}
        <button className="wr-text" onClick={replay}><RotateCcw size={16}/>Powtórz</button>
      </div>
      <button className="wr-text viewer-other" onClick={switchViewer}>Wybierz inny nick <ArrowRight size={15}/></button>
    </div>
  </section>
}
