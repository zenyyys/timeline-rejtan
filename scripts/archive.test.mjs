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

