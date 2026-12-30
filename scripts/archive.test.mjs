import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,mkdirSync,writeFileSync,copyFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {checkArchive} from './monthly-check.mjs'
import {scrollIndex} from '../src/rail.js'
import {channelLive} from '../src/channel.js'
import {filterClips,prepare,clipCount,viewCount} from '../src/archive.js'
import {recap} from '../src/recap.js'
import {jokeIndex,viewerProfile,personalRoasts,rarity,tiers} from '../src/show.js'
import {activity,splitStream,recapYears,achievements} from '../src/activity.js'
import broadcasts from '../src/streams.json' with {type:'json'}
import {duration,historyRows,mergeRows,videoRows} from './broadcasts.mjs'
import {answer,onTimeline,roasts,searchAI,tags} from '../src/intelligence.js'
import index from '../src/ai-index.json' with {type:'json'}
import {collectClips} from './helix.mjs'
import data from '../public/clips.json' with {type:'json'}

test('oś śledzi klipy w obu kierunkach mimo zmian szerokości o piksel',()=>{
  const rail={clientWidth:1366,scrollWidth:253266,scrollLeft:0}
  for(const direction of [1,-1]){
    for(let n=0;n<902;n++){
      const index=direction===1?n:901-n
      rail.scrollWidth=253266+n%2
      rail.scrollLeft=Math.round(index*251900/901)
      assert.equal(scrollIndex(rail,902),index)
    }
  }
  assert.equal(scrollIndex({...rail,scrollLeft:-4},902),0)
  assert.equal(scrollIndex({...rail,scrollLeft:252000},902),901)
  assert.equal(scrollIndex({...rail,scrollWidth:1366},3),null)
})

const clips = data.clips.map(prepare)

test('Wrapped widza łączy warianty nicku, porządkuje klipy i przyznaje kartę',()=>{
  const c=(i,views,author,game)=>prepare({...data.clips[0],date:'2022-01-0'+i+'T10:00:00Z',views,author,game})
  const r=recap([c(2,30,'TenNick','B'),c(3,5,'tennick','A'),c(1,1,'TENNick','A'),c(4,50,'Drugi','B')],'all',[])
  assert.equal(viewerProfile(r,'brak'),null)
  const {viewer:v}=viewerProfile(r,' @Tennick ')
  assert.deepEqual([v.rank,v.total,v.items.length,v.views,v.share,v.game,v.count],[1,2,3,36,'75%','A',2])
  assert.deepEqual([v.first.views,v.top.views,v.last.views],[1,30,5])
  assert.ok(personalRoasts(v).every(x=>x.joke&&v.items.includes(x.clip)))
  const {viewer:solo}=viewerProfile(r,'drugi')
  assert.equal(solo.first,solo.last)
  assert.equal(solo.rarity,'Common')
  for(const [i,[n]] of tiers.entries()){
    assert.equal(rarity(n-1),i-1)
    assert.equal(rarity(n),i)
  }
})

test('Żartobliwy indeks wymaga pomiaru i ma ograniczone składowe',()=>{
  assert.equal(jokeIndex({list:[]}),null)
  const live={list:[{}],seconds:1200*3600,mean:7*3600,night:0}
  assert.equal(jokeIndex(live).value,75)
  assert.equal(jokeIndex({...live,night:21*3600}).value,100)
})

test('Quiz i gala korzystają wyłącznie z dostępnych danych danego okresu',()=>{
  for(const choice of ['all',...recapYears(clips)]){
    const r=recap(clips,choice)
    assert.ok(r.quiz.length>0&&r.quiz.length<=3)
    assert.equal(r.scenes.filter(([id])=>id.startsWith('quiz')).length,r.quiz.length)
    for(const q of r.quiz){
      assert.equal(new Set(q.options).size,4)
      assert.ok(q.options[q.correct])
    }
    assert.ok(r.awards.length>=1&&r.awards.length<=8)
    for(const a of r.awards)if(a.clip)assert.ok(r.ranked.includes(a.clip))
    assert.equal(r.awards.some(a=>a.name.startsWith('Transmisja')),!!r.live.longest)
    if(r.authors.length)assert.equal(r.awards.find(a=>a.name.startsWith('Kliper')).title,r.authors[0].name)
    if(r.ranked.length)assert.equal(r.awards.find(a=>a.name.startsWith('Niedoceniony')).clip.views,r.ranked.at(-1).views)
  }
})
test('TwitchTracker i VOD oznaczają ten sam stream tylko raz, ponowny import jest stabilny',()=>{
  const row=historyRows('<table id="streams"><thead>Avg Viewers Duration</thead><tbody><tr><td title="Past Stream">2026-01-03 14:36</td><td>210</td><td>5</td><td>9</td><td>1</td><td>1</td><td>Gra &amp; czat</td></tr></tbody></table>rejtan2137:155748632')
  assert.equal(row[0].title,'Gra & czat')
  assert.equal(row[0].seconds,12600)
  const vod={start:'2026-01-03T14:36:29.000Z',seconds:duration('4h14m12s'),stream:'17',vod:'21',title:'Gra'}
  const data=mergeRows(row,row,[vod],Date.UTC(2026,1,1))
  assert.equal(data.length,1)
  assert.equal(data[0].seconds,15252)
  assert.equal(data[0].peak,9)
  assert.deepEqual(mergeRows(data,row,[vod],Date.UTC(2026,1,1)),data)
  assert.deepEqual(mergeRows(data,[],[],Date.UTC(2026,1,1)),data)
  assert.throws(()=>historyRows('<html>Brak danych</html>'))
})
test('Import pomija trwające transmisje, obce kanały i skróty wideo',async()=>{
  const single={user_id:'155748632',type:'archive',id:'17',stream_id:'987',created_at:'2025-01-01T22:00Z',duration:'37m',title:'Test'}
  const rows=await videoRows(async(route,params)=>{
    if(route==='streams')return {data:[{id:'live'}]}
    if(params.after)return {data:[single],pagination:{}}
    return {data:[{...single,stream_id:'live'},{...single,type:'highlight'},{...single,user_id:'4'}],pagination:{cursor:'next'}}
  })
  assert.equal(rows.length,1)
  assert.equal(rows[0].seconds,2220)
})
test('Kalendarz rozdziela północ, zmianę roku i obie zmiany czasu w Polsce',()=>{
  const parts=splitStream({start:'2025-12-31T22:30:00Z',seconds:7200})
  assert.deepEqual(parts.map(d=>[d.key,d.seconds,d.night]),[['2025-12-31',1800,0],['2026-01-01',5400,5400]])
  assert.equal(activity([],'2025',parts).seconds,1800)
  assert.equal(activity([],'all',parts).streak,2)
  for(const [start,h] of [['2026-03-28T23:00:00Z',5],['2026-10-24T22:00:00Z',7]]){
    const [day]=splitStream({start,seconds:28800})
    assert.equal(day.night,h*3600)
  }
})
test('All Time zachowuje wszystkie lata, transmisje, odznaki i klipy bez podwójnego liczenia godzin',()=>{
  const r=recap(clips,'all')
  assert.equal(r.ranked.length,clips.length)
  assert.equal(r.live.list.length,broadcasts.length)
  assert.equal(r.live.seconds,broadcasts.reduce((n,x)=>n+x.seconds,0))
  assert.equal(r.live.seconds,recapYears(clips).reduce((n,y)=>n+recap(clips,y).live.seconds,0))
  assert.equal(new Set(broadcasts.map(x=>x.start)).size,broadcasts.length)
  assert.ok(r.badges.every(b=>b.progress<=1&&b.progress>=0))
  assert.equal(r.badges.length,8)
  for(const year of ['2020','2024']){
    const partial=recap([],year)
    assert.ok(partial.live.list.length)
    assert.deepEqual(partial.scenes.map(s=>s[0]).filter(id=>!id.startsWith('quiz')),['cover','broadcasts','activity','index','badges','awards','roast','final'])
    assert.ok(roasts(partial).every(x=>x.stat&&x.joke))
  }
  const old=recap(clips,'2018',[])
  assert.ok(old.live.dates.length)
  assert.equal(old.live.longest,null)
  assert.equal(old.badges.find(x=>x.id==='marathon').value,null)
  assert.equal(old.live.average,null)
})
test('Odznaki sprawdzają godzinę lokalną, ciągłość dni i długość sesji',()=>{
  const list=Array.from({length:7},(_,i)=>({start:'2025-01-0'+(i+1)+'T20:37:00Z',seconds:i?1800:43200}))
  const a=activity([],'all',list.flatMap(splitStream))
  const badges=achievements([],a)
  for(const id of ['marathon','clock','streak'])assert.equal(badges.find(x=>x.id===id).unlocked,true)
  assert.equal(badges.find(x=>x.id==='moon').unlocked,false)
})
test('E5 zapisuje wektory i tagi, a świeży klip bez indeksu nadal działa',()=>{
  assert.equal(index.model,'multilingual-e5-small')
  assert.ok(Object.keys(index.words).length>0)
  for(const [categories,vec] of Object.values(index.clips)){
    assert.ok(categories.length>0)
    assert.equal(atob(vec).length,96)
  }
  const c=prepare({...data.clips[0],slug:'future-clip',title:'Archiwalny test',game:'Just Chatting'})
  assert.deepEqual(tags(c),['Rozmowy'])
  assert.deepEqual(searchAI([c],'archiwalny test'),[c])
})
test('Wyszukiwanie łączy opis, rok i tagi bez zmiany kolejności osi',()=>{
  const pool=clips.filter(c=>c.year==='2026')
  const found=searchAI(pool,'Znajdź klip, w którym Rejtan przestraszył się w horrorze')
  assert.ok(found.length)
  assert.ok(found.every(c=>tags(c).includes('Jumpscare')&&tags(c).includes('Horror')))
  const rage=onTimeline(clips,{term:'Pokaż największe rage z 2021 roku',tag:'Rage'})
  assert.ok(rage.length)
  assert.ok(rage.every((c,i)=>c.year==='2021'&&(!i||rage[i-1].date<=c.date)))
  assert.deepEqual(onTimeline(clips,{term:'',year:'2021',game:'Terraria'}),clips.filter(c=>c.year==='2021'&&c.game==='Terraria').reverse())
  assert.ok(searchAI(clips,'śmierć').length<searchAI(clips,'śmiech').length)
  assert.deepEqual(searchAI(clips,'lopxmnmczzz'),[])
})
test('Pytania o statystyki, autora oraz kolejne lata zachowują właściwy kontekst',()=>{
  const start=answer(clips,'Ile klipów powstało w 2026?')
  const follow=answer(clips,'A w 2021?',start.ctx)
  for(const response of [start,follow]){
    const subset=clips.filter(c=>c.year===response.ctx.year)
    assert.ok(response.message.includes(clipCount(subset.length)))
    assert.ok(response.items.every(c=>c.year===response.ctx.year))
  }
  assert.equal(follow.ctx.year,'2021')
  const top=answer(clips,'Kto zrobił najwięcej klipów w 2021?')
  assert.ok(top.message.includes(recap(clips,'2021').authors[0].name))
  assert.equal(answer(clips,'Jaki jest najpopularniejszy klip?').items[0].views,Math.max(...clips.map(c=>c.views)))
  assert.equal(answer(clips,'Ile klipów w 2002?').items.length,0)
  assert.ok(answer(clips,'Pokaż podobne',start.ctx).items.every(c=>c.title!==start.ctx.seed.title))
})
test('Roast zawsze ma klip z właściwego roku i prowadzi do pamiątki',()=>{
  for(const year of new Set(clips.map(c=>c.year))){
    const r=recap(clips,year), cards=roasts(r)
    assert.equal(r.scenes.at(-2)[0],'roast')
    assert.equal(r.scenes.at(-1)[0],'final')
    assert.ok(cards.length>0)
    assert.ok(cards.every(x=>(x.clip?x.clip.year===year:!!x.stat)&&x.joke&&x.label))
  }
})
test('Rejtan wykrywa start i zakończenie transmisji bez danych logowania',async()=>{
  const signal=new AbortController().signal
  for(const [stream,live] of [[null,false],[{type:'live',id:'123'},true],[null,false]]){
    const calls=[]
    const status=await channelLive(signal,async(url,options)=>{
      calls.push({url,options})
      return Response.json([{id:'155748632',stream}])
    })
    assert.equal(status,live)
    assert.equal(calls.length,1)
    assert.equal(calls[0].options.credentials,'omit')
    assert.equal(calls[0].options.headers,undefined)
  }
})
test('Zapasowy status rozróżnia czas streama, offline i niedostępne dane',async()=>{
  for(const [text,expected] of [['1 hour, 2 minutes',true],['Rejtan2137 is offline.',false],['Unknown channel',null]]){
    const status=await channelLive(new AbortController().signal,async url=>{
      if(url.includes('ivr.fi'))throw Error('offline')
      return new Response(text)
    })
    assert.equal(status,expected)
  }
  const status=await channelLive(new AbortController().signal,async()=>new Response('',{status:503}))
  assert.equal(status,null)
})
test('Kontrola archiwum zapisuje jeden raport w miesiącu także bez nowych klipów',t=>{
  const root=mkdtempSync(join(tmpdir(),'rejtan-check-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  mkdirSync(join(root,'.github'))
  mkdirSync(join(root,'public','thumbs'),{recursive:true})
  const [a,b]=clips
  writeFileSync(join(root,'public','clips.json'),JSON.stringify({updated:data.updated,clips:[a,b]}))
  copyFileSync('public/thumbs/'+a.slug+'.webp',join(root,'public','thumbs',a.slug+'.webp'))
  const report=checkArchive(root,new Date('2026-12-01T05:17:00Z'))
  assert.equal(report.clips,2)
  assert.equal(report.thumbnails,1)
  assert.equal(report.missingOrInvalidThumbnails,1)
  assert.equal(checkArchive(root,new Date('2026-12-31T05:17:00Z')),null)
  const saved=()=>JSON.parse(readFileSync(join(root,'.github','archive-check.json'),'utf8'))
  assert.deepEqual(saved(),report)
  const next=checkArchive(root,new Date('2027-01-03T05:17:00Z'))
  assert.notEqual(next.checkedAt,report.checkedAt)
  assert.deepEqual(saved(),next)
})
test('Helix pobiera również klipy poza limitem tysiąca, bez duplikatów na granicach dat',async()=>{
  const ninetyDays=90*86400000
  const rows=Array.from({length:1527},(_,i)=>({id:String(i),time:i*1000}))
  rows.push({id:'boundary',time:ninetyDays},{id:'next',time:ninetyDays+1000})
  const page=async(start,end,cursor)=>{
    const items=rows.filter(c=>c.time>=Date.parse(start)&&c.time<Date.parse(end)).slice(0,1000)
    const offset=Number(cursor||0),next=offset+100
    return {data:items.slice(offset,next),pagination:next<items.length?{cursor:String(next)}:{}}
  }
  const result=await collectClips(page,0,ninetyDays+2000)
  assert.equal(result.length,rows.length)
  assert.deepEqual(new Set(result),new Set(rows))
})
test('Helix przerywa import w razie uszkodzonej strony lub zapętlonego kursora',async()=>{
  await assert.rejects(collectClips(async()=>({data:[]}),0,5000),/Niepełna/)
  await assert.rejects(collectClips(async()=>({data:[],pagination:{cursor:'loop'}}),0,10000),/podzielić/)
})
test('Wrapped liczy każdy klip dokładnie raz w jego roku i miesiącu',()=>{
  const original=clips.slice()
  for(const year of new Set(clips.map(c=>c.year))){
    const r=recap(clips,year)
    const subset=clips.filter(c=>c.year===year)
    assert.equal(r.views,subset.reduce((a,c)=>a+c.views,0))
    assert.equal(r.seconds,Math.round(subset.reduce((a,c)=>a+Math.round(c.seconds*1000),0)/1000))
    assert.equal(r.days,new Set(subset.map(c=>c.day)).size)
    assert.equal(r.byMonth.length,12)
    assert.equal(r.peak.items.length,Math.max(...r.byMonth.map(m=>m.items.length)))
    assert.equal(r.ranked[0].views,Math.max(...subset.map(c=>c.views)))
    assert.deepEqual(r.byMonth.flatMap(m=>m.items.map(c=>c.slug)).sort(),subset.map(c=>c.slug).sort())
    for(const [i,m] of r.byMonth.entries())assert.ok(m.items.every(c=>+c.day.slice(5,7)===i+1))
    for(const groups of [r.authors,r.games]){
      for(const [i,g] of groups.entries()){
        if(i)assert.ok(g.items.length<=groups[i-1].items.length)
        assert.equal(g.items[0].views,Math.max(...g.items.map(c=>c.views)))
      }
    }
  }
  assert.deepEqual(clips,original)
})
test('Wrapped zaokrągla sumę długości klipów dopiero na końcu',()=>{
  const items=[10.1,10.1,10.1,10.1,10.1].map(seconds=>({...clips[0],seconds}))
  assert.equal(recap(items,items[0].year).seconds,51)
})
test('Wrapped skraca pokaz dla jednego klipu i pomija puste lata',()=>{
  assert.equal(recap([],clips[0].year,[]),null)
  assert.deepEqual(recap([clips[0]],clips[0].year,[]).scenes.map(([id])=>id).filter(id=>!id.startsWith('quiz')),['cover','activity','numbers','hits','badges','awards','roast','final'])
  assert.deepEqual([1,12,54].map(viewCount),['1 wyświetlenie','12 wyświetleń','54 wyświetlenia'])
})
test('Wszystkie punkty od lewej do prawej mają rosnące daty',()=>{
  const results=filterClips(clips,{term:''})
  assert.ok(results.length>0)
  assert.equal(new Set(results.map(c=>c.slug)).size,results.length)
  for(const [i,c] of results.entries()){
    if(i>0) assert.ok(Date.parse(c.date)>=Date.parse(results[i-1].date))
    assert.ok(existsSync('public/thumbs/'+c.slug+'.webp'))
  }
})
test('Data uwzględnia strefę czasową i łączy się z filtrami',()=>{
  const c=prepare({...clips[0],date:'2025-12-31T23:10:00Z',game:'Tibia',title:'Żółw'})
  assert.equal(c.year,'2026')
  assert.deepEqual(filterClips([c],{term:'01.01.2026 zolw',game:'Tibia',year:'2026'}),[c])
  assert.deepEqual(filterClips([c],{term:'',year:'2025'}),[])
})
test('Odmiana liczby klipów',()=>{
  assert.deepEqual([1,2,12,22,121].map(clipCount),['1 klip','2 klipy','12 klipów','22 klipy','121 klipów'])
})

import {periods,scales} from '../src/archive.js'
test('Każda skala zachowuje wszystkie klipy i kolejność dat',()=>{
  const results=filterClips(clips,{term:''})
  const keys=['year','month','day','slug']
  for(const [level,key] of keys.entries()){
    const groups=periods(results,level)
    assert.equal(groups.length,new Set(results.map(c=>c[key])).size,scales[level])
    assert.deepEqual(groups.flatMap(g=>g.items),results)
    for(const g of groups) assert.equal(g.cover.views,Math.max(...g.items.map(c=>c.views)))
  }
})
test('Zoom rozróżnia dni po obu stronach północy w Warszawie',()=>{
  const items=['2026-03-31T21:59:59Z','2026-03-31T22:00:00Z'].map(date=>prepare({...clips[0],date}))
  assert.equal(periods(items,0).length,1)
  assert.equal(periods(items,1).length,2)
  assert.deepEqual(periods(items,2).map(p=>p.key),['2026-03-31','2026-04-01'])
})
