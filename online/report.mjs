// Owner-only local report. The game has no public stats read endpoint.
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

export function report(rows){
 // Replace persistent IDs with snapshot-local integers before rendering.
 const ids=new Map()
 const stripped=rows.map(({roster,people,...row})=>({...row,people:JSON.parse(people||'[]').map(p=>p.expires>Date.now()?p:{role:p.role,name:p.role==='Solo'?null:p.name}),devices:JSON.parse(roster).flatMap(({device})=>{
  if(!device)return []
  if(!ids.has(device))ids.set(device,ids.size+1)
  return [ids.get(device)]
 })}))
 const data=JSON.stringify(stripped).replaceAll('<','\\u003c')
 return readFileSync(new URL('./report.html',import.meta.url),'utf8').replace('/*ROWS*/',()=>data)
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const sql=`SELECT roster,
 (SELECT json_group_array(json_object('role',role,'name',display_name,'ip',ip,'expires',ip_expires))
  FROM game_players WHERE match_id=g.id) AS people,datetime(started/1000,'unixepoch') AS start_utc,mode,seats,humans,seats-humans AS bots,
 rematch,finished IS NOT NULL AS completed,round((finished-started)/60000.0,1) AS minutes
 FROM game_stats g WHERE started>=unixepoch()*1000-2592000000 ORDER BY started DESC LIMIT 10000`
 const run=execFileSync('npx',['--yes','wrangler@4','d1','execute','des-tables','--remote','--json','--command',sql],
  {encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','inherit']})
 const rows=JSON.parse(run)[0].results
 const path='/'+randomUUID()
 const server=createServer((req,res)=>{
  if(req.method!=='GET'||req.url!==path||req.headers.host!=='127.0.0.1:'+server.address().port){
   res.writeHead(404).end();return
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
   'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'"})
  res.end(report(rows))
 })
 server.listen(0,'127.0.0.1',()=>console.log('Private snapshot · Ctrl+C to close\nhttp://127.0.0.1:'+server.address().port+path))
}
