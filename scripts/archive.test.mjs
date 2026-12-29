import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {filterClips,prepare,clipCount} from '../src/archive.js'
import data from '../public/clips.json' with {type:'json'}

const clips = data.clips.map(prepare)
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
