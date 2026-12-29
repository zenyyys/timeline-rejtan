import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

// Inspect the committed snapshot before npm or Twitch has a chance to fail.
export function checkArchive(root, now=new Date()){
  const file=join(root,'.github','archive-check.json')
  const checkedAt=now.toISOString()
  if(existsSync(file)){
    const previous=JSON.parse(readFileSync(file,'utf8'))
    if(previous.checkedAt.slice(0,7)===checkedAt.slice(0,7))return null
  }
  const {clips,updated}=JSON.parse(readFileSync(join(root,'public','clips.json'),'utf8'))
  if(!Array.isArray(clips)||!clips.length)throw Error('Puste archiwum')
  const ids=new Set()
  let thumbnails=0
  for(const {slug,date} of clips){
    if(!/^[a-zA-Z0-9_-]+$/.test(slug)||!Number.isFinite(Date.parse(date))||ids.has(slug))
      throw Error('Błędna data lub powtórzony identyfikator klipu')
    ids.add(slug)
    const path=join(root,'public','thumbs',slug+'.webp')
    if(!existsSync(path))continue
    const image=readFileSync(path)
    if(image.length>12 && image.toString('ascii',0,4)==='RIFF' &&
       image.toString('ascii',8,12)==='WEBP' && image.readUInt32LE(4)+8===image.length)thumbnails++
  }
  const report={checkedAt,archiveUpdatedAt:updated,clips:ids.size,thumbnails,
    missingOrInvalidThumbnails:ids.size-thumbnails}
  writeFileSync(file,JSON.stringify(report,null,2)+'\n')
  return report
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=checkArchive(process.cwd())
  console.log(report || 'Archiwum już sprawdzone w tym miesiącu.')
  if(report?.missingOrInvalidThumbnails)console.warn('::warning::Brakujące lub uszkodzone miniatury w archiwum')
}
