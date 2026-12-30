import React,{useState} from 'react'
import {Radio,CalendarDays,ChevronLeft,ChevronRight,Play,Medal,Timer,Moon,Flame,Crown,Clock,Users,Clapperboard,Gamepad2,Lock,Check,ChevronDown} from 'lucide-react'
import {durationLabel,pad,shortDay} from './activity.js'
import {clipCount} from './archive.js'
import {monthNames} from './recap.js'
import './highlights.css'

const tracker='https://twitchtracker.com/rejtan2137/streams'
function Sources(){
  return <small className="live-source">Dane częściowe · <a target="_blank" rel="noopener noreferrer" href={tracker}>TwitchTracker</a> + Twitch VOD · czas polski</small>
}

export function Broadcasts({r,Count}){
  const a=r.live
  const [tab,pick]=useState(0)
  const hours=Array(24).fill(0)
  for(const s of a.list)hours[Number(s.at.slice(0,2))]++
  const max=Math.max(...hours)
  const tabs=[
    ['Czas',[
      ['Transmisje',a.list.length],['Średnia długość',durationLabel(a.mean)],
      ['Najdłuższa · '+shortDay(a.longest.day),durationLabel(a.longest.span)],
      ['Najkrótsza · '+shortDay(a.shortest.day),durationLabel(a.shortest.span)]]],
    ['Rytm',[
      ['Dni na żywo',a.liveDays],['Najdłuższa seria',a.streak+(a.streak===1?' dzień':' dni')],
      ['Najczęstsza godzina startu',a.usual.slice(0,2)+':00–'+a.usual.slice(0,2)+':59'],
      ['Między 00:00 a 06:00',durationLabel(a.night)]]],
    ['Widownia',[
      ['Rekord widzów',a.peak??'—'],['Średnia ważona czasem',a.average?.toLocaleString('pl-PL',{maximumFractionDigits:1})??'—'],
      ['Transmisje z pomiarem',a.samples+' / '+a.list.length],['Bez danych o widzach',a.list.length-a.samples]]]
  ]
  return <section className="wr-broadcasts">
    <div>
      <p className="wr-kicker"><Radio/> Czas na żywo • {r.year}</p>
      <h2><Count value={Math.floor(a.seconds/3600)}/><em> godz.</em></h2>
      <div className="live-minutes">+ {Math.floor(a.seconds/60)%60} min w zapisanych transmisjach</div>
      <div className="live-wave" aria-label="Liczba startów według godziny">
        {hours.map((n,i)=><div key={i} title={pad(i)+':00 · '+n} style={{'--n':n/max,'--i':i}} data-max={n===max}>
          {i%6===0&&<small>{pad(i)}</small>}
        </div>)}
      </div>
      <p className="live-caption">Starty według godziny · najwięcej od {a.usual}</p>
    </div>
    <aside>
      <div className="live-tabs">{tabs.map(([title],i)=><button key={title} aria-pressed={i===tab} onClick={()=>pick(i)}>{title}</button>)}</div>
      <div key={tab} className="live-values">{tabs[tab][1].map(([label,value])=>
        <div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
      <Sources/>
    </aside>
  </section>
}

const important=days=>days.reduce((a,b)=>!a||b.seconds>a.seconds||(b.seconds===a.seconds&&b.clips.length>a.clips.length)?b:a,null)
function Picker({options,value,select,label}){
  return <label className="live-pick">{options.find(o=>o[0]===value)?.[1]}<ChevronDown size={14}/>
    <select value={value} aria-label={label} onChange={e=>select(e.target.value)}>
      {options.map(([id,text])=><option key={id} value={id}>{text}</option>)}
    </select>
  </label>
}
export function Activity({r,watch}){
  const {dates,days,years}=r.live
  const [key,set]=useState(()=>important(dates).key)
  const year=key.slice(0,4),month=key.slice(0,7)
  const months=years.flatMap(y=>monthNames.map((name,i)=>[y+'-'+pad(i+1),name]))
  const pos=months.findIndex(([id])=>id===month)
  const day=days.get(key)
  const first=(new Date(month+'-01T12:00Z').getUTCDay()+6)%7
  const count=new Date(Date.UTC(+year,+month.slice(5),0)).getUTCDate()
  function choose(prefix){
    const best=important(dates.filter(d=>d.key.startsWith(prefix)))
    set(best?.key||prefix+'-01')
  }
  return <section className="wr-activity">
    <div>
      <p className="wr-kicker"><CalendarDays/> Kalendarz aktywności</p>
      <div className="live-nav">
        <button aria-label="Poprzedni miesiąc" disabled={!pos} onClick={()=>choose(months[pos-1][0])}><ChevronLeft/></button>
        <Picker label="Miesiąc aktywności" options={months.filter(([id])=>id.startsWith(year))} value={month} select={choose}/>
        {r.all?<Picker label="Rok aktywności" options={years.map(y=>[y,y])} value={year} select={choose}/>:<b>{year}</b>}
        <button aria-label="Następny miesiąc" disabled={pos===months.length-1} onClick={()=>choose(months[pos+1][0])}><ChevronRight/></button>
      </div>
      <div className="live-grid">
        {['Pn','Wt','Śr','Cz','Pt','So','Nd'].map(name=><small key={name}>{name}</small>)}
        {Array.from({length:count},(_,i)=>{
          const id=month+'-'+pad(i+1),d=days.get(id)
          const strength=!d?.seconds?0:d.seconds<7200?1:d.seconds<14400?2:d.seconds<28800?3:4
          const text=shortDay(id)+' · '+(d?.seconds?durationLabel(d.seconds):'brak pomiaru')+' · '+clipCount(d?.clips.length||0)
          return <button key={id} data-level={strength} style={i===0?{gridColumnStart:first+1}:undefined} aria-current={key===id?'date':undefined}
            aria-label={text} title={text} onClick={()=>set(id)}>{i+1}{!!d?.clips.length&&<i/>}</button>
        })}
      </div>
      <div className="live-legend"><i/> Klipy <span/> Czas live {[1,2,3,4].map(n=><b key={n} data-level={n}/>)} 8+ godz.</div>
    </div>
    <aside>
      <p className="wr-kicker">{shortDay(key)}</p>
      <h2>{day?.seconds?durationLabel(day.seconds):'Brak pomiaru'}</h2>
      <div key={key} className="live-list">
        {!day?.seconds&&<p>Brak danych o długości transmisji. To nie wyklucza streamu tego dnia.</p>}
        {day?.parts.map(({stream:s,from,to})=><div key={s.start} className="live-entry">
          <b>{from} – {to}</b> {s.peak!=null&&<small>· rekord widzów {s.peak}</small>}
          <p>{s.title||'Transmisja na Twitchu'}</p>
        </div>)}
        {!!day?.clips.length&&<strong>{clipCount(day.clips.length)} z tego dnia</strong>}
        {day?.clips.map(c=><button key={c.slug} onClick={()=>watch(c)}><Play size={14}/><span>{c.title}</span><small>{c.duration}</small></button>)}
      </div>
      <Sources/>
    </aside>
  </section>
}

const symbols={marathon:Timer,moon:Moon,streak:Flame,crown:Crown,clock:Clock,crowd:Users,reel:Clapperboard,games:Gamepad2}
export function Badges({r}){
  const list=r.badges
  const [current,select]=useState(()=>list.find(b=>b.unlocked)||list[0])
  const Icon=symbols[current.id]
  return <section className="wr-badges">
    <div>
      <p className="wr-kicker"><Medal/> Odznaki • {list.filter(x=>x.unlocked).length} / {list.length}</p>
      <div className="badge-grid">
        {list.map((b,i)=>{
          const Symbol=symbols[b.id]
          return <button key={b.id} data-earned={b.unlocked} aria-pressed={b===current} onClick={()=>select(b)} style={{'--i':i}}>
            <Symbol/><span>{b.name}</span>{b.unlocked?<Check size={14}/>:<Lock size={13}/>}
          </button>
        })}
      </div>
    </div>
    <aside key={current.id} data-earned={current.unlocked} aria-live="polite">
      <div className="badge-coin"><Icon/></div>
      <h2>{current.name}</h2>
      <p>{current.rule}</p>
      <div className="badge-meter"><i style={{width:100*current.progress+'%'}}/></div>
      <b>{current.unlocked?'Zdobyta':current.value==null?'Nieznana':'Do zdobycia'} · {current.result}</b>
    </aside>
  </section>
}
