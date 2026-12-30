import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {configOK,videoLink,position,screening,drift,timecode,sameFile} from '../src/cinema.js'
import {cdaLink,cdaEmbed,parseTime,cdaSessionKey} from '../src/cda.js'
import {catalogue,chatItems,reactionChannel} from '../src/reactions.js'

test('Cinema • 7TV wybiera alias kanału i podgląd z dozwolonego zestawu',()=>{
  const id='01GBFDVP18000CRDCG0DV7KEMY'
  const data={host:{files:[{name:'1x.webp',static_name:'1x_static.webp'}]}}
  const channel=[{name:'Cinema',id,data},{name:'alias',id},{name:'link',id:'https://example.org'}]
  const global=[{name:'Cinema',id:'01FF3R5C30000FF5VVCKV49G6J'},{name:'xdd',id:'01FF3R5C30000FF5VVCKV49G6J'}]
  const {keys,names}=catalogue([channel,global])
  assert.equal(names.get('Cinema').source,0)
  assert.equal(names.get('Cinema').thumb,'1x_static.webp')
  assert.equal(names.get('xdd').thumb,'1x.webp')
  assert.equal(keys.get(names.get('alias').key).id,id)
  assert.ok(!names.has('link')&&!keys.has('7:https://example.org'))
  assert.ok(catalogue([]).keys.has('XD'))
})

test('Cinema • czat rozpoznaje emotki Twitcha, 7TV i emoji, pomija treść oraz ogranicza spam',()=>{
  const {names}=catalogue([[{id:'01FF3R5C30000FF5VVCKV49G6J',name:'xdd'}]])
  const line=':user!user@user.tmi.twitch.tv PRIVMSG #rejtan2137 :'
  const result=chatItems('@color=;emotes=25:2-6;user-id=1 '+line+'😎 Kappa xdd xdd xdd',names)
  assert.deepEqual(result,[{name:'😎'},{name:'Kappa',twitch:'25'},names.get('xdd')])
  assert.deepEqual(chatItems(line+'xddddd xDD abcxdd',names),[])
  assert.deepEqual(chatItems('@emotes=../bad:0-4 '+line+'Kappa',names),[])
  assert.deepEqual(chatItems(':user PRIVMSG #other :xdd',names),[])
  assert.deepEqual(chatItems(':user NOTICE #rejtan2137 :xdd',names),[])
})

test('Cinema • reakcja przekazuje tylko klucz i nie trafia do kolejnego seansu',()=>{
  let handler,status,removed=false
  const sent=[],received=[]
  const channel={
    on(_,filter,fn){handler=fn;return this},
    subscribe(fn){status=fn;return this},
    async send(event){sent.push(event)}
  }
  const client={channel:topic=>{assert.equal(topic,'cinema-reactions-movie');return channel},
    removeChannel:c=>{removed=c===channel}}
  const bus=reactionChannel(client,'movie',key=>received.push(key),()=>{})
  bus.send('XD')
  status('SUBSCRIBED')
  bus.send('XD')
  handler({payload:{key:'XD'}})
  handler({payload:{key:{url:'malicious'}}})
  bus.close()
  handler({payload:{key:'XD'}})
  bus.send('XD')
  assert.ok(removed)
  assert.deepEqual(received,['XD'])
  assert.deepEqual(sent,[{type:'broadcast',event:'reaction',payload:{key:'XD'}}])
})

test('Cinema • CDA ma stałą domenę, odrzuca obce ramki i pomija parametry udostępniania',()=>{
  const link='https://www.cda.pl/video/1826355773'
  for(const s of [link+'?t=80#foo','m.cda.pl/video/1826355773/','https://ebd.cda.pl/700x413/1826355773?autoplay=0','http://cda.pl/video/1826355773']){
    assert.equal(cdaLink(s),link)
    assert.equal(cdaEmbed(s,61.8),'https://ebd.cda.pl/1280x720/1826355773?t=61&autoplay=1')
  }
  assert.equal(cdaEmbed(link,0,false),'https://ebd.cda.pl/1280x720/1826355773?t=0&autoplay=0')
  assert.equal(cdaLink('https://www.cda.pl/video/5749950c'),'https://www.cda.pl/video/5749950c')
  for(const s of ['https://cda.pl.example.com/video/1826355773','https://example.com@cda.pl/video/1826355773','javascript:alert(1)','<iframe>','https://www.cda.pl/video/abc%22test','https://www.cda.pl/video/','https://example.com/film.mp4','']){
    assert.equal(cdaEmbed(s),'')
  }
})

test('Cinema • czas CDA, późne dołączenie i brak przeładowań przy odświeżaniu zegara',()=>{
  for(const bad of ['','-1','1:99','00:60:09','1:2','24:00:01','abc'])assert.equal(parseTime(bad),null)
  assert.equal(parseTime('00:00'),0)
  assert.equal(parseTime('07:07'),427)
  assert.equal(parseTime('1:02:09'),3729)
  const r={film:{id:'a',src:'https://www.cda.pl/video/1826355773',duration:427},changed:1000,mode:'playing',seconds:40}
  assert.match(cdaEmbed(r.film.src,position(r,27000,3)),/\?t=63&autoplay=1$/)
  assert.equal(cdaSessionKey(r),cdaSessionKey({...r,revision:30,upcoming:{title:'Jutro'}}))
  assert.notEqual(cdaSessionKey(r),cdaSessionKey({...r,seconds:20,changed:3000}))
  assert.notEqual(cdaSessionKey(r),cdaSessionKey({...r,mode:'paused'}))
})

test('Cinema • dołączenie w trakcie, pauza, koniec i powrót po buforowaniu',()=>{
  const room={film:{duration:90,bytes:1024},mode:'playing',changed:1000,seconds:10}
  assert.equal(position(room,51000),60)
  assert.equal(position(room,91000),90)
  assert.equal(screening(room,91000),false)
  assert.equal(position({...room,mode:'break'},51000),10)
  assert.equal(position({...room,mode:'paused'},51000,4),6)
  assert.equal(position(room,51000,4),56)
  assert.equal(position(room,1000,20),0)
  assert.equal(drift(34,33.9,false).seek,34)
  assert.equal(drift(60,40,true).seek,60)
  assert.equal(drift(60,59.7,true).rate,1.05)
  assert.equal(drift(60,60.5,true).rate,.95)
  assert.equal(drift(60,60.05,true).rate,1)
  assert.equal(drift(60,59.7,false).seek,60)
  assert.equal(timecode(3770),'01:02:50')
  assert.equal(sameFile(room.film,{size:1024},90),true)
  assert.equal(sameFile(room.film,{size:1025},90),false)
  assert.equal(sameFile(room.film,{size:1024},70),false)
  assert.ok(videoLink('https://example.org/a.mp4?token=abc'))
  for(const s of ['http://example.org','https://user:pass@example.org','javascript:alert(1)','blob:aaa'])assert.equal(videoLink(s),'')
  assert.ok(!configOK({url:'https://demo.supabase.co',publishableKey:'sb_secret_x'}))
})

test('Cinema • uprawnienia obu prowadzących i synchronizacja przez PostgreSQL',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create function auth.uid() returns text language sql as $$ select current_setting('test.viewer',true) $$;
    create table auth.identities(user_id text, provider text,provider_id text);
    insert into auth.identities values ('a','twitch','155748632'),('b','twitch','983802396'),
      ('c','twitch','999'),('d','other','983802396');
    create table storage.buckets(id text primary key,name text, public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select,insert,delete on storage.objects to authenticated;
    create publication supabase_realtime;
  `)
  const sql=readFileSync(new URL('../cinema/setup.sql',import.meta.url),'utf8')
  await db.exec(sql)
  await db.exec(sql)
  const read=async q=>(await db.query('select public.cinema_'+q+' as data')).rows[0].data
  const file="insert into storage.objects values ('rejtan-cinema','00112233-0000-0000-0000-000000000000.mp4')"
  const insert="insert into public.cinema_movies(title,src,duration,bytes) values ('Pokaz','https://example.org/movie.mp4',700,0) returning id"
  await db.exec('set role anon')
  assert.equal((await read('read()')).host,false)
  await assert.rejects(read("command('pause',0)"),/permission denied/)
  await db.exec('set role authenticated')
  for(const user of ['c','d']){
    await db.exec("set test.viewer='"+user+"'")
    assert.equal((await read('read()')).host,false)
    await assert.rejects(db.exec(insert),/row-level security/)
    await assert.rejects(db.exec(file),/row-level security/)
    await assert.rejects(db.exec("update public.cinema_room set mode='idle'"),/permission denied/)
    await assert.rejects(read("command('end',0)"),/host only/)
  }
  await db.exec("set test.viewer='a'")
  assert.equal((await read('read()')).host,true)
  const id=(await db.query(insert)).rows[0].id
  await db.exec(file)
  const planned=await read("command('schedule',0,'"+id+"',"+(Date.now()+3600000)+")")
  assert.equal(planned.room.upcoming.title,'Pokaz')
  assert.equal(planned.room.upcoming.src,undefined)
  const playing=await read("command('start',1,'"+id+"')")
  assert.equal(playing.room.mode,'playing')
  assert.equal(playing.room.upcoming,null)
  await db.exec("set test.viewer='b'")
  assert.equal((await read('read()')).host,true)
  await assert.rejects(read("command('end',1)"),/stale version/)
  assert.equal((await read("command('seek',2,null,50)")).room.seconds,50)
  assert.equal((await read("command('pause',3)")).room.mode,'paused')
  assert.equal((await read("command('play',4)")).room.mode,'playing')
  assert.equal((await read("command('break',5)")).room.mode,'break')
  await db.exec('set role anon')
  assert.equal((await read('read()')).room.film.title,'Pokaz')
  await db.exec('set role authenticated')
  const done=await read("command('end',6)")
  assert.equal(done.room.film,null)
  assert.deepEqual(Object.keys(done.room.history[0]).sort(),['at','title'])
  await db.exec("delete from storage.objects; delete from public.cinema_movies")
})
