import {mkdir, writeFile, access} from 'node:fs/promises'
import sharp from 'sharp'
import {setTimeout as wait} from 'node:timers/promises'

export async function thumbnails({clips, channel}) {
  await mkdir('public/thumbs',{recursive:true})
  const todo = [...clips, {slug:'avatar', thumbnail:channel.profileImageURL}]
  async function worker() {
    while(todo.length) {
      const {slug,thumbnail} = todo.shift()
      if(!/^[a-zA-Z0-9_-]+$/.test(slug)) throw new Error('Invalid slug')
      const target = 'public/thumbs/'+slug+'.webp'
      try { await access(target); continue } catch {}
      for(let attempt=0;attempt<3;attempt++){
        try {
          const res = await fetch(thumbnail,{signal:AbortSignal.timeout(20000)})
          if (!res.ok) throw new Error('HTTP '+res.status)
          const bytes = await res.arrayBuffer()
          await writeFile(target,await sharp(bytes).resize({width:800,withoutEnlargement:true}).webp({quality:84}).toBuffer())
          break
        } catch(err) {
          if(attempt===2)console.warn(slug,err.message)
          else await wait(1500*2**attempt)
        }
      }
    }
  }
  await Promise.all(Array.from({length:5},worker))
}
