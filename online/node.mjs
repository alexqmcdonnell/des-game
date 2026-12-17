// Single-instance deployment. For HTTPS, preserve Host at the reverse proxy
// and set PUBLIC_ORIGIN to the exact external origin, e.g. https://play.example.org.
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {tableServer} from './node-server.mjs'

const {HOST='127.0.0.1',PORT='8080',DATA_DIR='./.des-data',PUBLIC_ORIGIN}=process.env
const port=Number(PORT)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT')
const origins=['127.0.0.1','localhost'].map(host=>new URL('http://'+host+':'+port).origin)
if(PUBLIC_ORIGIN){
 const url=new URL(PUBLIC_ORIGIN)
 if(!['https:','http:'].includes(url.protocol)||url.href!==url.origin+'/')
  throw Error('PUBLIC_ORIGIN must contain just the scheme, host and optional port')
 origins.splice(0,origins.length,url.origin)
}
process.umask(0o077)
mkdirSync(DATA_DIR,{recursive:true,mode:0o700})
const filename=resolve(DATA_DIR,'tables.sqlite')
const server=tableServer({origins,filename})
server.listen(port,HOST,()=>console.log('Des of All Trades · '+origins[0]+' · '+filename))
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>server.close())
