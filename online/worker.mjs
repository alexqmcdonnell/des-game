// The API and browser module share an origin. The game artwork, sounds,
// typography, and stylesheet URLs all resolve to the published game repo.
import table from './server.mjs'
import shell from '../online.html'
import client from 'des-client'
const origin='https://alexqmcdonnell.github.io/des-game/'
export default {
 fetch(req,env){
  const url=new URL(req.url)
  if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/online.html')){
   const html=shell.replace('<head>', '<head><base href="'+origin+'">')
    .replace(/src="arcade.mjs[^"]*"/,'src="'+url.origin+'/table.mjs"')
   return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
  }
  if(req.method==='GET'&&url.pathname==='/table.mjs')
   return new Response(client,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'}})
  return table.fetch(req,env)
 }
}
