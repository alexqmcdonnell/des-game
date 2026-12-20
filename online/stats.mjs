// Only the Worker writes stats. Reports are read with the owner's D1 credentials.
const day=86400000
const valid=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)
export const device=id=>valid(id)?id:null
export async function purge(db){
 await db.prepare('DELETE FROM game_stats WHERE started < ?').bind(Date.now()-30*day).run()
 await db.prepare('DELETE FROM player_connections WHERE expires<=?').bind(Date.now()).run()
}

// Only trust Cloudflare's edge header, never a body field or a forwarding chain.
export function connection(request,body){
 if(body.shareIP!==true||!valid(body.stats))return null
 const address=request.headers.get('CF-Connecting-IP')
 return address&&/^[0-9a-f:.]{3,45}$/i.test(address)?{ref:crypto.randomUUID(),address}:null
}
export function recordConnection(db,{ref,address},name=null){
 return db.prepare('INSERT OR IGNORE INTO player_connections(ref,address,solo_name,expires) VALUES(?,?,?,?)')
  .bind(ref,address,name,Date.now()+day).run()
}

// A completion contains the original start, so retries and out-of-order
// delivery (including a whole airplane-mode match) still produce one row.
export function save(db,{id,mode,started,finished=null,seats,humans,rematch,roster}){
 return db.prepare(`INSERT INTO game_stats(id,mode,started,finished,seats,humans,rematch,roster)
 VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET finished=excluded.finished
 WHERE game_stats.finished IS NULL AND excluded.finished IS NOT NULL
 AND game_stats.started=excluded.started AND game_stats.roster=excluded.roster`)
 .bind(mode+'-'+id,mode,started,finished,seats,humans,+rematch,JSON.stringify(roster)).run()
}

export function multiplayer(room,finished){
 if(!room.stats?.[0]||!room.dealStats)return null
 const roster=room.names.flatMap((name,i)=>room.keys[i]===null?[]:
  [room.stats[i]?{device:room.stats[i],name,connection:room.connections?.[i]||undefined}:{}])
 return {...room.dealStats,mode:'friends',seats:room.names.length,humans:roster.length,
  roster,rematch:room.game>1,finished}
}

export async function soloStats(request,db){
 const reply=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}})
 if(request.method!=='POST')return reply(405)
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply(403)
 if(request.headers.get('Content-Type')!=='application/json')return reply(415)
 const length=Number(request.headers.get('Content-Length'))
 if(!length||length>512)return reply(413)
 let body
 try{body=await request.json()}catch{return reply(400)}
 const {id,device,started,finished,seats,rematch}=body||{}
 const now=Date.now()
 if(!valid(id)||!valid(device)||typeof rematch!=='boolean'||!Number.isInteger(seats)||seats<2||seats>6||
  !Number.isSafeInteger(started)||started<now-7*day||started>now+300000||
  finished!==null&&(!Number.isSafeInteger(finished)||finished<started||finished>now+300000))return reply(400)
 await save(db,{id,mode:'solo',started,finished,seats,humans:1,rematch,roster:[{device}]})
 // Never attribute an offline deal to the network that uploads it later.
 if(finished===null&&Math.abs(now-started)<60000){
  const entry=connection(request,{stats:device,shareIP:body.shareIP})
  const name=typeof body.name==='string'&&/^[\p{L}\p{N}]{1,10}$/u.test(body.name)?body.name:null
  if(entry)await recordConnection(db,{...entry,ref:'solo-'+id},name)
 }
 return reply(204)
}
