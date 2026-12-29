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
  assert.equal(recap([],clips[0].year),null)
  assert.deepEqual(recap([clips[0]],clips[0].year).scenes.map(([id])=>id),['cover','numbers','hits','final'])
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
