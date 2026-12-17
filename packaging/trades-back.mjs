// Run from the repository root. The SVGs are the source for print and web.
import {mkdirSync,writeFileSync} from 'node:fs'
import {capsBack} from './caps.mjs'
import {rolesBack} from './roles-back.mjs'
import {latticeBack} from './lattice.mjs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const designs = {caps:capsBack(),roles:rolesBack(),lattice:latticeBack()}
const folder='design/backs'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']})
try {
 const p=await browser.newPage({viewport:{width:750,height:1050}})
 for (const [key,art] of Object.entries(designs)){
  if (/<(text|image)\b/.test(art)) throw Error('Use self-contained vector artwork')
  writeFileSync(folder+'/'+key+'.svg',art+'\n')
  await p.setContent('<style>body{margin:0}svg{width:750px;height:1050px}</style>'+art)
  await p.screenshot({path:folder+'/'+key+'.png',omitBackground:true})
 }
 writeFileSync('dream/team-back.svg',designs.lattice+'\n')
 await p.setViewportSize({width:996,height:480})
 await p.setContent('<style>body{display:flex;align-items:center;justify-content:space-evenly;margin:0;background:#e3eaed;height:100vh}svg{width:300px;height:420px;filter:drop-shadow(0 6px 6px #07193138)}</style>'+Object.values(designs).join(''))
 await p.screenshot({path:folder+'/comparison.png'})
} finally { await browser.close() }
