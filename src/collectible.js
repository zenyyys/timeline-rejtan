import {number} from './archive.js'
export function drawCard(canvas,v,portrait){
  const c=canvas.getContext('2d')
  const w=900,h=1260
  canvas.width=w;canvas.height=h
  function gradient(x,y,x2,y2,colors){
    const g=c.createLinearGradient(x,y,x2,y2)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  function box(x,y,a,b,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,a,b,r);c.fill()
  }
  function text(s,x,y,size,color='#fffbfa',max=740,big=false,align='left'){
    c.fillStyle=color;c.textAlign=align
    c.font=big?'italic 900 '+size+'px "Barlow Condensed",sans-serif':'bold '+size+'px "Inter Variable",sans-serif'
    c.fillText(s,x,y,max)
  }
  const dark='#100f22'
  const foil=gradient(0,0,w,h,v.tier===6?['#ffb8d5','#ffdf77','#77ffbf','#86dbff','#c586ff','#ff67cc','#ffc7a6']:['#fff',v.accent,'#504486',v.accent,'#fffae6',v.accent,'#655ba3'])
  const ink=gradient(0,0,w,h,['#292451','#0d0b1c','#18132d'])
  box(0,0,w,h,54,foil)
  box(17,17,w-34,h-34,42,dark)
  box(25,25,w-50,h-50,37,foil)
  box(30,30,w-60,h-60,34,ink)
  text('REJTAN  /  2137',66,104,58,foil,420,true)
  const serial=String(v.rank).padStart(3,'0')
  text('KLIPER   #'+serial,834,97,29,'#ede7ff',310,false,'right')
  c.save()
  box(56,132,788,626,23,v.accent);c.clip()
  const g=c.createRadialGradient(440,430,45,440,440,519)
  g.addColorStop(0,'#fff');g.addColorStop(.35,v.accent);g.addColorStop(1,'#231943')
  c.fillStyle=g;c.fillRect(56,132,788,626)
  c.save();c.translate(443,485)
  for(let i=0;i<34;i++){
    c.rotate(Math.PI*2/34)
    c.fillStyle=i%2?'#ffffff36':'#2810462b'
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-700);c.lineTo(76,-700);c.fill()
  }
  c.restore()
  let seed=Array.from(v.name).reduce((n,t)=>(Math.imul(n,31)+t.charCodeAt(0))>>>0,413)
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<66;i++){
    const x=75+random()*750,y=155+random()*520,sz=3+random()*12
    c.fillStyle=i%4?'#fff9':'#fff'
    c.fillRect(x-sz,y-sz/4,2*sz,sz/2);c.fillRect(x-sz/4,y-sz,sz/2,sz*2)
  }
  c.shadowColor='#09052188';c.shadowBlur=22;c.shadowOffsetY=16
  c.drawImage(portrait,138,150,630,630);c.restore()
  c.save();c.translate(42,690);c.rotate(-.048)
  box(0,0,816,134,14,foil)
  text(v.name,408,102,112,dark,746,true,'center')
  c.restore()
  text(v.rarity.toUpperCase(),68,891,66,v.accent,510,true)
  for(let i=0;i<7;i++)box(604+i*34,849,25,40,4,i<=v.tier?v.accent:'#453d60')
  box(65,924,770,2,1,'#4a4364')
  const stats=[['KLIPY',number(v.items.length)],['WYŚWIETLENIA',number(v.views)],['UDZIAŁ',v.share]]
  stats.forEach(([k,n],i)=>{
    text(k,68+i*262,977,23,'#d7cdea',235)
    text(n,68+i*262,1052,76,'#fff',230,true)
  })
  box(65,1088,770,2,1,'#4a4364')
  text('TOP KATEGORIA',68,1141,23,'#d7cdea')
  text(v.game,68,1190,36,'#fff',555)
  const years=v.first.year===v.last.year?v.first.year:v.first.year+'–'+v.last.year
  text(years,832,1186,31,v.accent,184,false,'right')
}
