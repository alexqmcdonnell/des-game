// Reproduce a historical simulation with its matching engine, deck and bot.
// Requires the listed commits in local Git history. Each load has a separate
// module cache, including when an experiment changes only the engine source.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const revisions={
 v29:'c05f2d15989f6f8bd81689edaacc80febf23da30',
 release28:'a3147ae514a333563a3878880abfe2e6a49b8a5f',
 v26:'0cd6a9dbb44c79a0e2d48ec79cfd589a5c7f35b0',
 v27:'b1bcc492d62858abd52e53071855a0c9f647f075',
 v28:'f857018dc3580d2a62434208256d05426aa1b075'
}
const cwd=new URL('../',import.meta.url)

export async function snapshot(version,editEngine=source=>source){
 if(!Object.hasOwn(revisions,version))throw new Error('Unknown simulation version '+version)
 const dir=mkdtempSync(join(tmpdir(),'des-'+version+'-'))
 try{
  for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
   const source=execFileSync('git',['show',revisions[version]+':'+file],{cwd,encoding:'utf8'})
   writeFileSync(join(dir,file),file==='lineup.mjs'?editEngine(source):source)
  }
  return await import(pathToFileURL(join(dir,'lineup.mjs')))
 }finally{
  rmSync(dir,{recursive:true,force:true})
 }
}
