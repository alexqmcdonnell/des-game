import * as game from '../lineup.mjs'
import {verifiedFinish,storedTeam,restoredTeam} from '../checkpoint.mjs'

// Published example and clearly identified practice opponents. Recalculate
// with the rules in force when the teams were assembled.
const seeds=[
 ['Des',[6,8,14,10,17,game.pancakeId(4)]],
 ['Ruby',[4,8,14,6,game.pancakeId(3),17]],
 ['Miles',[6,14,17,4,8,11]],
 ['Vera',[8,14,16,16,game.pancakeId(3),17]],
 ['Eli',[1,8,4,9,14,8]]
].map(([name,team],i)=>({name,team,score:game.scoringFor(28).score(team),rules:28,bot:i>0}))

export async function leaderboard(req,db,playerName,classic=false){
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 const deal=new URL(req.url).searchParams.get('deal')
 let own
 if(req.method==='POST'){
  if(!req.headers.get('Content-Type')?.startsWith('application/json')||req.headers.get('Sec-Fetch-Site')==='cross-site')return reply({},403)
  let name,g
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder()
   let size=0,text=''
   for(;;){
    const {done,value}=await reader.read()
    if(done)break
    if((size+=value.length)>16384)return reply({},413)
    text+=decoder.decode(value,{stream:true})
   }
   const body=JSON.parse(text+decoder.decode())
   name=playerName(body.name)
   g=verifiedFinish(game,body)
   own=['solo',body.rules,body.seed,body.players,body.first,+body.six].join('.')
  }catch{return reply({error:'Unverified finish'},400)}
  await db.prepare('INSERT OR IGNORE INTO des_leaders(id,name,score,team,rules,finished) VALUES(?,?,?,?,?,?)')
   .bind(own,name,g.finalPositions[0].actual,JSON.stringify(storedTeam(g.rows[0],g.rules)),g.rules,Date.now()).run()
 }else if(req.method!=='GET')return reply({},405)
 const {results}=await db.prepare('SELECT * FROM des_leaders ORDER BY score DESC,finished,id LIMIT 5').bind().all()
 const real=results.map(({id,name,score,team,rules,finished})=>{
  // Solo scores and older friend games stored a bare array of card IDs.
  const saved=JSON.parse(team)
  const opponents=id.startsWith('solo.')?['AI']:saved.opponents
  return {name,score,finished,opponents,team:restoredTeam(saved.cards??saved,rules),rules,
   seat:own?(id===own?0:null):deal&&id.startsWith(deal+'.')?Number(id.slice(deal.length+1)):null}
 })
 // Des wins ties as the earliest finish. Humans win ties with placeholders.
 const top=[seeds[0],...real,...seeds.slice(1)].sort((a,b)=>b.score-a.score).slice(0,5)
 if(!classic)return reply(top)
 if(top.some(p=>p.rules>28))return reply({error:'Refresh for the latest teams.'},409)
 return reply(top.map(p=>({...p,team:storedTeam(p.team,p.rules)})))
}
