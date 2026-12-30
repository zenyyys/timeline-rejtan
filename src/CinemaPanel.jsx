import React,{useEffect,useRef,useState} from 'react'
import {CalendarDays,Play,Plus,Trash2,X} from 'lucide-react'
import {bucket,uploadMax,inspectVideo,timecode,videoLink} from './cinema.js'
import {cdaLink,cdaEmbed,parseTime} from './cda.js'

export default function CinemaPanel({api,remember,start,close}){
  const {client,room,command}=api
  const [movies,list]=useState([])
  const [kind,select]=useState('url')
  const [warning,warn]=useState('')
  const [busy,work]=useState(false)
  const [when,plan]=useState('')
  const [preview,previewCda]=useState('')
  const dialog=useRef(null)
  const storage=client.storage.from(bucket)
  const library=()=>client.from('cinema_movies')
  async function load(){
    const {data,error}=await library().select('*').order('added')
    if(!error)list(data)
    else warn('Nie udało się pobrać kolejki.')
  }
  useEffect(()=>{
    dialog.current.showModal()
    load()
  },[])
  async function add(e){
    e.preventDefault()
    const form=e.currentTarget
    const values=new FormData(form)
    const file=values.get('file')
    const title=values.get('name').trim()
    const id=crypto.randomUUID()
    const path=id+'.mp4'
    const temp=file?.size?URL.createObjectURL(file):''
    let src=videoLink(values.get('src'))
    let uploaded=false
    work(true)
    warn('')
    try{
      if(!title)throw Error('Podaj tytuł filmu.')
      let duration
      if(kind==='cda'){
        src=cdaLink(values.get('src'))
        if(!src)throw Error('Wklej adres filmu z cda.pl/video/ lub link do odtwarzacza ebd.cda.pl.')
        duration=parseTime(values.get('duration'))
        if(!duration)throw Error('Wpisz długość filmu, np. 07:07 lub 01:32:15. Maksymalnie 24 godziny.')
      }else{
        if(kind==='url'&&cdaLink(values.get('src')))throw Error('Aby dodać ten film, wybierz zakładkę CDA.')
        if(kind==='url'&&!src)throw Error('Wpisz bezpośredni adres HTTPS do filmu.')
        if(kind!=='url'&&(!temp||!file.name.toLowerCase().endsWith('.mp4')))throw Error('Wybierz plik MP4.')
        if(kind==='upload'&&file.size>uploadMax)throw Error('Limit wysyłki to 50 MB. Użyj linku lub kopii lokalnych.')
        duration=await inspectVideo(temp||src)
      }
      if(kind==='upload'){
        const {error}=await storage.upload(path,file,{contentType:'video/mp4'})
        if(error)throw Error('Nie udało się wysłać filmu. Sprawdź limit miejsca i ustawienia Storage.')
        uploaded=true
        src=storage.getPublicUrl(path).data.publicUrl
      }
      const {error}=await library().insert({id,title,duration,bytes:file?.size||0,src})
      if(error){
        if(uploaded)await storage.remove([path])
        throw Error('Nie udało się zapisać filmu w kolejce.')
      }
      if(kind==='local')remember(id,file)
      form.reset()
      previewCda('')
      await load()
    }catch(err){warn(err.message)}
    finally{if(temp)URL.revokeObjectURL(temp);work(false)}
  }
  async function remove(m){
    if(!confirm('Usunąć „'+m.title+'” z kolejki i skasować ewentualny plik z Supabase?'))return
    work(true)
    warn('')
    try{
      const path=m.id+'.mp4'
      if(m.src===storage.getPublicUrl(path).data.publicUrl){
        const {error}=await storage.remove([path])
        if(error)throw Error('Nie udało się usunąć MP4 z magazynu.')
      }
      const {error}=await library().delete().eq('id',m.id)
      if(error)throw Error('Błąd usuwania z kolejki.')
      remember(m.id,null)
      await load()
    }catch(err){warn(err.message)}
    finally{work(false)}
  }
  return <dialog className="rc-panel" ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="rc-line"><h2>Panel prowadzącego</h2><button className="rc-right" aria-label="Zamknij panel" disabled={busy} onClick={close}><X/></button></div>
    <div className="rc-line rc-tabs">{[['url','Link MP4'],['cda','CDA'],['upload','Wyślij MP4'],['local','Kopie lokalne']].map(([key,label])=>
      <button key={key} aria-pressed={kind===key} disabled={busy} onClick={()=>{select(key);warn('');previewCda('')}}>{label}</button>)}</div>
    <form onSubmit={add} key={kind}>
      <input name="name" aria-label="Tytuł" placeholder="Tytuł filmu" maxLength={100} required/>
      {kind==='cda'?<>
        <input name="src" aria-label="Link CDA" type="text" inputMode="url" required placeholder="https://www.cda.pl/video/…" onChange={()=>previewCda('')}/>
        <button type="button" className="rc-small" onClick={e=>{
          const link=cdaLink(e.currentTarget.form.elements.src.value)
          warn(link?'':'Sprawdź adres filmu z CDA.')
          previewCda(preview?'':link)
        }}>{preview?'Zamknij podgląd':'Sprawdź odtwarzacz CDA'}</button>
        {preview&&<iframe className="rc-cda-preview" title="Podgląd filmu z CDA" src={cdaEmbed(preview,0,false)} allowFullScreen/>}
        <label>Długość filmu bez reklam
          <input name="duration" placeholder="MM:SS lub HH:MM:SS" required autoComplete="off" maxLength={8}/>
        </label>
      </>:kind==='url'?<input name="src" aria-label="Link MP4" type="url" required placeholder="https://…/film.mp4"/>:
        <input name="file" aria-label="Film MP4" type="file" accept=".mp4,video/mp4" required/>}
      <p>{kind==='cda'?'Sprawdź w podglądzie, czy CDA pozwala odtworzyć film poza serwisem. Wpisz czas widoczny w odtwarzaczu. Sterowanie dla wszystkich znajdziesz pod filmem.':
        kind==='local'?'Każdy widz wybiera identyczny MP4 ze swojego dysku. Plik zostaje na urządzeniu. Udostępniasz tylko tytuł, czas i rozmiar.':
        kind==='url'?'W trakcie seansu adres będzie publiczny. Wklej link HTTPS z obsługą przewijania. Użyj hostingu bez opłat za transfer.':
        'Do 50 MB. Plik będzie dostępny dla każdego z linkiem. Pobrania zużywają transfer Supabase Free. Po seansie usuń film z kolejki, żeby zwolnić miejsce.'}</p>
      <button className="rc-action" disabled={busy}><Plus/>{busy?'Przetwarzanie…':'Dodaj do kolejki'}</button>
    </form>
    {(warning||api.error)&&<p role="alert">{warning||api.error}</p>}
    <h3>Kolejka · {movies.length}</h3>
    {movies.length>0&&<label>Zapowiedź seansu <input type="datetime-local" value={when} onChange={e=>plan(e.target.value)}/></label>}
    {room.upcoming&&<button onClick={()=>command('unschedule')}>Usuń zapowiedź • {room.upcoming.title}</button>}
    {movies.map(m=><div key={m.id} className="rc-entry">
      <strong>{m.title}</strong>
      <small>{timecode(m.duration)} · {!m.src?'Kopie lokalne':m.bytes?'Supabase':cdaLink(m.src)?'CDA':'Link MP4'}</small>
      <div className="rc-line">
        <button className="rc-action" disabled={busy||!!room.film} onClick={async()=>{if(await start(m.id))close()}}><Play/>Rozpocznij</button>
        <button disabled={busy||!when} onClick={()=>{
          const at=Date.parse(when)
          if(!(at>Date.now())){warn('Wybierz przyszły termin.');return}
          warn('');command('schedule',m.id,at)
        }}><CalendarDays/>Zaplanuj</button>
        <button className="rc-right" aria-label={'Usuń '+m.title} disabled={busy||room.film?.id===m.id||room.upcoming?.id===m.id} onClick={()=>remove(m)}><Trash2/></button>
      </div>
    </div>)}
    {room.film&&<p>Zakończ trwający seans przed rozpoczęciem następnego.</p>}
  </dialog>
}
