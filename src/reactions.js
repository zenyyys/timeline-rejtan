export const basic=['❤️','😂','💀','🔥','🍿','👏','😱','😭','🤯','🤡','🤣','💜','👍','👎','XD'].map(name=>({name,key:name}))

export const sets=[
  {label:'Rejtan',url:'https://7tv.io/v3/users/twitch/155748632',read:data=>data?.emote_set?.emotes},
  {label:'Globalne',url:'https://7tv.io/v3/emote-sets/global',read:data=>data?.emotes}
]

// Only accept IDs from our own 7TV catalogue. A broadcast cannot supply an image URL.
export function catalogue(lists){
  const names=new Map(basic.map(item=>[item.name,item]))
  const keys=new Map(basic.map(item=>[item.key,item]))
  lists.forEach((list,source)=>{
    for(const entry of list){
      const {id,name}=entry??{}
      if(typeof id!=='string'||!/^(?:[a-f0-9]{24}|[0-9A-Z]{26})$/i.test(id))continue
      if(typeof name!=='string'||!name||name.length>100||names.has(name))continue
      const file=entry.data?.host?.files?.find(f=>f.name==='1x.webp')
      const thumb=file?.static_name==='1x_static.webp'?'1x_static.webp':'1x.webp'
      const item={key:'7:'+id,id,name,source,thumb}
      names.set(name,item)
      keys.set(item.key,item)
    }
  })
  return {keys,names,items:[...names.values()]}
}

export function chatItems(line,names){
  const match=/^(?:@(\S+) )?:\S+ PRIVMSG #rejtan2137 :(.+)$/.exec(line)
  if(!match)return []
  const [,tags='',message]=match
  const native=new Map()
  const text=[...message]
  const emotes=tags.split(';').find(tag=>tag.startsWith('emotes='))?.slice(7)
  for(const entry of emotes?.split('/')??[]){
    const [id,ranges]=entry.split(':')
    if(!/^(?:\d{1,20}|emotesv2_[a-zA-Z0-9_-]{1,64})$/.test(id)||!ranges)continue
    const [start,end]=ranges.split(',')[0].split('-').map(Number)
    if(start>=0&&end>=start&&end<text.length){
      const name=text.slice(start,end+1).join('')
      native.set(name,{name,twitch:id})
    }
  }
  const items=[]
  for(const word of message.split(/\s+/)){
    const item=native.get(word)??names.get(word)
    if(item)items.push(item)
    else if(/^\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?$/u.test(word))items.push({name:word})
    if(items.length===3)break
  }
  return items
}

export function listenChat(receive){
  let socket,timer,closed=false,retry=3000
  function connect(){
    try{socket=new WebSocket('wss://irc-ws.chat.twitch.tv:443')}
    catch{return}
    socket.onopen=()=>{
      socket.send('CAP REQ :twitch.tv/tags twitch.tv/commands\r\n')
      socket.send('NICK justinfan'+Math.floor(100000+Math.random()*800000)+'\r\n')
    }
    socket.onmessage=({data})=>{
      if(closed||typeof data!=='string')return
      for(const line of data.split('\r\n')){
        if(line.startsWith('PING '))socket.send('PONG '+line.slice(5)+'\r\n')
        else if(/^:\S+ 001 /.test(line))socket.send('JOIN #rejtan2137\r\n')
        else if(/^:\S+ (JOIN|366) /.test(line))retry=3000
        else if(/^:\S+ RECONNECT/.test(line))socket.close()
        else if(line.includes(' PRIVMSG '))receive(line)
      }
    }
    socket.onclose=()=>{
      if(closed)return
      timer=setTimeout(connect,retry+Math.random()*1000)
      retry=Math.min(60000,retry*2)
    }
  }
  connect()
  return ()=>{closed=true;clearTimeout(timer);socket?.close()}
}

export function reactionChannel(client,scope,receive,connected){
  let active=false,closed=false
  const channel=client.channel('cinema-reactions-'+scope,{config:{broadcast:{self:false}}})
    .on('broadcast',{event:'reaction'},({payload})=>{
      if(!closed&&typeof payload?.key==='string')receive(payload.key)
    })
    .subscribe(status=>{
      if(closed)return
      active=status==='SUBSCRIBED'
      connected(active)
    })
  return {
    send(key){
      if(active)channel.send({type:'broadcast',event:'reaction',payload:{key}}).catch(()=>{})
    },
    close(){closed=true;active=false;client.removeChannel(channel)}
  }
}
