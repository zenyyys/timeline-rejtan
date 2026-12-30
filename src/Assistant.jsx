import React,{useEffect,useRef,useState} from 'react'
import {ArrowUp,ArrowRight,Play,Sparkles,X,History,Trash2} from 'lucide-react'
import {answer} from './intelligence.js'
import {clipCount,viewCount} from './archive.js'
import './intelligence.css'

const prompts=['Kto zrobił najwięcej klipów w 2021?', 'Pokaż jumpscare z horrorów', 'Kiedy Rejtan grał w Terrarię?', 'Ile klipów powstało w 2026?', 'Poleć mi coś']
export function Assistant({data,visible,close,show,play}){
  const dialog=useRef(null),log=useRef(null),input=useRef(null)
  const [history,save]=useState([])
  const [draft,set]=useState('')
  useEffect(()=>{
    const d=dialog.current
    if(visible){d.showModal();input.current.focus({preventScroll:true})}
    else d.close()
  },[visible])
  useEffect(()=>{
    if(visible)log.current.scrollTop=log.current.scrollHeight
  },[history,visible])
  function send(q){
    if(!q.trim())return
    const response=answer(data,q.trim(),history.at(-1)?.ctx)
    save(h=>[...h.slice(-11),{question:q.trim(),...response}])
    set('')
    input.current.focus({preventScroll:true})
  }
  const last=history.at(-1)
  return <dialog className="ai-dialog" ref={dialog} aria-labelledby="ai-title" onCancel={close}
    onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="ai-chat">
      <div className="ai-head">
        <img src={import.meta.env.BASE_URL+'wrapped.webp'} alt=""/>
        <div><h2 id="ai-title">Rejtan <span>AI</span></h2><small>Archiwum Twitcha · {clipCount(data.length)}</small></div>
        {!!history.length&&<button title="Wyczyść rozmowę" aria-label="Wyczyść rozmowę" onClick={()=>save([])}><Trash2 size={17}/></button>}
        <button aria-label="Zamknij Rejtan AI" onClick={close}><X/></button>
      </div>
      <div className="ai-log" role="log" aria-label="Rozmowa o klipach" ref={log}>
        {!history.length&&<div className="ai-welcome">
          <Sparkles size={30}/><h3>Co dziś wyławiamy?</h3>
          <p>Opisz moment albo zapytaj o statystyki. Szukam po tytułach, grach i autorach. Nie słyszę nagrań.</p>
          {prompts.map(q=><button key={q} onClick={()=>send(q)}>{q}<ArrowRight size={16}/></button>)}
        </div>}
        {history.map(({question,message,items,term,ctx},i)=><div className="ai-turn" key={i}>
          <p className="ai-ask">{question}</p>
          <div className="ai-reply">
            <strong><Sparkles size={14}/> Rejtan AI</strong><p>{message}</p>
            {items.map(c=><button key={c.slug} className="ai-result" onClick={()=>play(c)}>
              <img src={import.meta.env.BASE_URL+'thumbs/'+c.slug+'.webp'} alt=""/>
              <span><b>{c.title}</b><small>{c.short} · {viewCount(c.views)}</small></span><Play size={16}/>
            </button>)}
            {!!items.length&&<button className="ai-show" onClick={()=>show({term,year:ctx.year||''},items[0])}>
              <History size={15}/> Pokaż na osi <ArrowRight size={15}/>
            </button>}
          </div>
        </div>)}
      </div>
      {last&&<div className="ai-suggest">
        {[last.ctx.year&&last.ctx.year!=='2026'?'A w 2026?':'A w 2021?',last.items.length?'Pokaż podobne':'Klip roku 2026','Pokaż rage'].map(q=>
          <button key={q} onClick={()=>send(q)}>{q}</button>)}
      </div>}
      <form className="ai-form" onSubmit={e=>{e.preventDefault();send(draft)}}>
        <input ref={input} value={draft} maxLength={240} placeholder="Zapytaj o klipy…" aria-label="Wiadomość do Rejtan AI" onChange={e=>set(e.target.value)}/>
        <button disabled={!draft.trim()} aria-label="Wyślij pytanie"><ArrowUp/></button>
      </form>
      <small className="ai-note">Pytania zostają w przeglądarce. AI może się pomylić.</small>
    </div>
  </dialog>
}
