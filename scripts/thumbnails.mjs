import {mkdir, writeFile, access} from 'node:fs/promises'
import sharp from 'sharp'

export async function thumbnails({clips, channel}) {
  await mkdir('public/thumbs',{recursive:true})
  const todo = [...clips, {slug:'avatar', thumbnail:channel.profileImageURL}]
  async function worker() {
    while(todo.length) {
      const {slug,thumbnail} = todo.shift()
      if(!/^[a-zA-Z0-9_-]+$/.test(slug)) throw new Error('Invalid slug')
      const target = 'public/thumbs/'+slug+'.webp'
      try { await access(target); continue } catch {}
      try {
        const res = await fetch(thumbnail,{signal:AbortSignal.timeout(20000)})
        if (!res.ok) throw new Error('HTTP '+res.status)
        const bytes = await res.arrayBuffer()
        await writeFile(target,await sharp(bytes).resize({width:800,withoutEnlargement:true}).webp({quality:84}).toBuffer())
      } catch(err) {console.warn(slug,err.message)}
    }
  }
  await Promise.all(Array.from({length:5},worker))
}
