import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {filterClips,prepare,clipCount,viewCount} from '../src/archive.js'
import {recap} from '../src/recap.js'
import data from '../public/clips.json' with {type:'json'}

const clips = data.clips.map(prepare)
test('Wrapped liczy każdy klip dokładnie raz w jego roku i miesiącu',()=>{
  const original=clips.slice()
  for(const year of new Set(clips.map(c=>c.year))){
    const r=recap(clips,year)
    const subset=clips.filter(c=>c.year===year)
    assert.equal(r.views,subset.reduce((a,c)=>a+c.views,0))
    assert.equal(r.seconds,Math.round(subset.reduce((a,c)=>a+c.seconds,0)))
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
