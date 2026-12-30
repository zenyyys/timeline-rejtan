import React,{useState} from 'react'
import {BriefcaseBusiness,Shuffle,HelpCircle,Check,X,ArrowRight,Trophy,ChevronLeft,ChevronRight,Play} from 'lucide-react'
import {Face} from './Rejtan.jsx'
import {durationLabel} from './activity.js'

export function WorkIndex({r,Count}){
  const {value,comments,rows}=r.index
  const [picked,pick]=useState(()=>Math.floor(Math.random()*comments.length))
  return <section className="wr-job">
    <div>
      <p className="wr-kicker"><BriefcaseBusiness/> Indeks bezrobocia • {r.year}</p>
      <h2><Count value={value}/><em>%</em></h2>
      <div className="job-meter" aria-hidden="true">{Array.from({length:10},(_,i)=>
        <span key={i}><b style={{width:Math.min(100,Math.max(0,value*10-i*100))+'%','--i':i}}/></span>)}</div>
      <p className="job-joke" aria-live="polite" key={picked}>{comments[picked]}</p>
      <button className="wr-text" onClick={()=>pick((picked+1+Math.floor(Math.random()*(comments.length-1)))%comments.length)}>
        <Shuffle size={17}/>Losuj komentarz</button>
    </div>
    <aside className="job-slip">
      <small>RAPORT • REJTAN 2137</small>
      {rows.map(x=><div key={x.label}>
        <strong>{x.label}</strong><b>{x.points} / {x.weight} pkt</b>
        <span>{durationLabel(x.seconds)} · próg {x.cap} godz.</span>
      </div>)}
      <p>To żart oparty na zapisanych transmisjach. Status zatrudnienia Jacka pozostaje tajemnicą.</p>
    </aside>
  </section>
}

export function Quiz({r,question,answers,answer,next}){
  const q=r.quiz[question],chosen=answers[question]
  const done=chosen!=null
  const correct=chosen===q.correct
  const score=r.quiz.filter((x,i)=>answers[i]===x.correct).length
  const finished=Object.keys(answers).length===r.quiz.length
  return <section className="wr-quiz">
    <div>
      <p className="wr-kicker"><HelpCircle/> Miniquiz • {question+1} / {r.quiz.length} • {r.year}</p>
      <h2>{q.text}</h2>
      <div className="quiz-tally">{r.quiz.map((item,i)=><i key={i} data-state={answers[i]==null?'open':item.correct===answers[i]?'yes':'no'}/>)}
        {finished?['Turysta','Bywalec','Weteran','Legenda czatu'][score]+' · ':''}{score} / {r.quiz.length} pkt</div>
    </div>
    <div>
      <div className="quiz-picks">
        {q.options.map((s,i)=><button key={i} disabled={done} data-state={done&&i===q.correct?'yes':chosen===i?'no':'open'} onClick={()=>answer(i)}>
          <b>{'ABCD'[i]}</b>{s}{done&&i===q.correct?<Check/>:chosen===i?<X/>:null}</button>)}
      </div>
      <div className="quiz-after">
        <p role="status">{done?(correct?'Trafione! ':'Poprawna odpowiedź to '+q.options[q.correct].replace(/\.$/,'')+'. ')+q.detail:'Wybierz odpowiedź lub pomiń pytanie.'}</p>
        <button className="wr-text" onClick={next}>{done?'Dalej':'Pomiń'}<ArrowRight size={16}/></button>
      </div>
    </div>
  </section>
}

function Host(){
  return <svg className="award-host" viewBox="0 0 64 66" shapeRendering="crispEdges" aria-label="Pikselowy Rejtan w smokingu" role="img">
    <ellipse cx="33" cy="63" rx="26" ry="2" fill="#260d19" opacity=".65"/>
    <path fill="#100d1b" d="M15 43h24v17h4v3H29V49h-4v14H10v-4h5Z"/>
    <path fill="#443858" d="M16 45h3v13h-3zm15 0h3v14h-3z"/>
    <path fill="#0b0812" d="M20 20h13v3h7v3h4v5h5v9h-8v6H12v-2H8v-4H6V29h3v-4h5v-2h6Z"/>
    <path fill="#211e34" d="M14 25h23v2h4v7h6v5h-9v5H14v-6h-3v-8h3Z"/>
    <path fill="#f3f0e2" d="M20 23h13v4h-2v4h-2v4h-2v3h-2v-3h-2v-5h-2Z"/>
    <path fill="#514862" d="M16 25h4v5h2v5h2v4h-2v-3h-3v-3h-3v-3h3Zm17 0h4l-3 5h3v3h-3v3h-3v3h-3Z"/>
    <path fill="#ffd57e" d="M22 25h3v1h3v-1h3v4h-3v-1h-3v1h-3zm3 14h2v2h-2zm10-6h4v1h-4z"/>
    <Face/>
    <g className="host-hand">
      <path fill="#f2a76e" d="M41 34h7v6h-7zM11 37h6v5h-6z"/>
      <path fill="#b7751f" d="M41 23h21v13H41z"/>
      <path fill="#ffdf87" d="M42 24h19v10H42z"/>
      <path fill="#d78c31" d="M42 24h19l-9 7z"/>
      <path fill="#fff1b1" d="M42 24h19l-9 5z"/>
      <path fill="#92222d" d="M50 28h4v4h-4z"/>
    </g>
    <path fill="#120f1c" d="M11 26h3v14h-3zM8 24h2v-2h5v2h2v5h-2v2h-5v-2H8Z"/>
    <path fill="#b8afc2" d="M10 24h5v4h-5z"/>
  </svg>
}

export function Awards({r,award,changeAward,watch}){
  const a=r.awards[award]
  function shift(n){changeAward((award+n+r.awards.length)%r.awards.length)}
  return <section className="wr-gala">
    <div className="gala-title">
      <p className="wr-kicker"><Trophy/> Rejtan Awards • {r.year}</p>
      <h2>{a.name}</h2>
      <Host/>
      <div className="gala-switch">
        <button aria-label="Poprzednia nagroda" disabled={r.awards.length===1} onClick={()=>shift(-1)}><ChevronLeft/></button>
        <span>{award+1} / {r.awards.length}</span>
        <button aria-label="Następna nagroda" disabled={r.awards.length===1} onClick={()=>shift(1)}><ChevronRight/></button>
      </div>
    </div>
    <div className="gala-prize" key={award} aria-live="polite">
      <div className="gala-envelope" aria-hidden="true"><div/><b>R</b></div>
      <div className="gala-winner">
        {a.clip?<button className="gala-play" onClick={()=>watch(a.clip)} aria-label={'Odtwórz '+a.clip.title}>
          <img alt="" src={import.meta.env.BASE_URL+'thumbs/'+a.clip.slug+'.webp'}/><Play fill="currentColor"/>
        </button>:<Trophy className="gala-cup"/>}
        <h3 title={a.title}>{a.title}</h3>
        <strong>{a.detail}</strong><p>{a.rule}</p>
      </div>
    </div>
  </section>
}
