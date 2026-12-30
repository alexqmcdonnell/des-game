import {lastPlay} from '../narration.mjs'
import {leaderboard} from './leaderboard.mjs'
import {startTie,throwTie,tieView} from '../tiebreak.mjs'
import {faceCount,freeFace,randomFace} from '../faces.mjs'
import {table} from './engine.mjs'
import {botView,storedTeam} from '../checkpoint.mjs'
import {decisionTime} from '../pace.mjs'
import {RULES,canCancel,bot,eventFor,names as defaultNames} from '../lineup.mjs'

const DAY=24*60*60*1000
const actions=new Set(['create','join','lobbyReady','watch','unwatch','rename','addBot','face','start','move','poll','chat','resume','reopen','rematch','leave','remove','ready','rally'])
class TableError extends Error{
 constructor(status,message){super(message);this.status=status}
}
const fail=(status,message)=>{throw new TableError(status,message)}
const stale=()=>fail(409,'The game changed. Check the latest move and try again.')
const gone=()=>fail(404,'That game has closed or expired. Check the invite or start a new game.')

async function digest(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
function playerName(value){
 const name=typeof value==='string'?value.normalize('NFC').trim():''
 if(!/^[\p{L}\p{N}]{1,10}$/u.test(name))fail(400,'Use 1–10 letters or numbers for your name.')
 if(/^(you|host)$/i.test(name))fail(400,'Please pick a different name.')
 return name
}

async function readBody(request,isLive=false){
 if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')
  fail(415,'Send a JSON request.')
 // Bound the body even if the browser does not send a Content-Length.
 const reader=request.body?.getReader()
 if(!reader)fail(400,'Missing request.')
 const decoder=new TextDecoder()
 let size=0,text=''
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.byteLength
  if(size>2048){await reader.cancel();fail(413,'Request too large.')}
  text+=decoder.decode(value,{stream:true})
 }
 let body
 try{body=JSON.parse(text+decoder.decode())}catch{fail(400,'Invalid JSON.')}
 if(isLive)return body
 if(!actions.has(body?.action))fail(400,'Unknown game action.')
 if(typeof body.code!=='string'||!/^[A-Z2-9]{10}$/.test(body.code))
  fail(400,'Enter the 10-character game code.')
 if(typeof body.token!=='string'||!/^[a-f0-9]{64}$/.test(body.token))
  fail(401,'This device has no valid seat key.')
 return body
}

// A null key reserves an AI seat without issuing a credential. Seat indices
// always follow the current roster, including removals before the deal.
const botSeats=room=>room.keys.flatMap((key,i)=>key===null?[i]:[])
function advanceBot(room,engine){
 // Never consume the shuffle RNG outside the replayed moves. Plan with the
 // same public evidence as solo AI and record only the chosen indices.
 function choose(){
  const {g,q}=engine
  const view=botView(g,q.i)
  view.rand=Math.random
  const index=bot(view,q,['balanced','rush','engine','attack'][q.i%4])
  room.moves.push(index)
  engine.advance(index)
 }
 const {i,type}=engine.q
 choose()
 if((type==='play'||type==='endTurn')&&engine.q?.type==='place'&&engine.q.i===i)choose()
}

// Keep confirmations by seat credential so removal never transfers a vote.
const confirmations=room=>room.keys.map((key,i)=>!i||key===null||!!room.confirmed?.includes(key))
function openLobby(room){
 delete room.confirmed
 room.status='lobby'
 for(const k of ['seed','first','moves','peaceful','rules','ready','tie','botAt','record','rpsLock'])delete room[k]
}
function settled(room){
 return room.status==='finished'&&(!room.ready||room.ready.length===room.names.length)&&!(room.tie?.queue.length>1)
}

function scheduleBots(room,engine,now){
 delete room.botAt
 if(room.status==='playing'){
  // A bot's random sign is private until the pair resolves. Include that
  // half in the same revision so a human never waits for an extra poll.
  const next=engine.q
  if(['rps','riff'].includes(next?.type)&&room.keys[next.i]===null&&room.keys[next.j]!==null)advanceBot(room,engine)
  const q=engine.q
  if(q){
   if(room.keys[q.i]===null)room.botAt=now+decisionTime(q,'Normal')
   return
  }
  room.status='finished'
  // The leaderboard trigger copies each team before a rematch can change the seats.
  // Save only opponents’ display names and one AI label for any computer seats.
  const teams=engine.g.rows.map((row,seat)=>{
   const opponents=room.names.filter((_,i)=>i!==seat&&room.keys[i]!==null)
   if(room.keys.includes(null))opponents.push('AI')
   return {cards:storedTeam(row,engine.g.rules),opponents}
  })
  room.record={id:crypto.randomUUID(),finished:now,teams,scores:engine.g.finalPositions.map(p=>p.actual)}
  room.ready=botSeats(room)
  const {winners,countOrder}=engine.snapshot(0).v
  room.tie=startTie(winners,countOrder)
 }
 const tie=room.tie
 if(tie?.queue.length>1&&room.ready.length===room.names.length&&
   tie.queue.slice(0,2).some((i,k)=>room.keys[i]===null&&tie.picks[k]==null))
  room.botAt=now+(tie.point?2100:1150)
}

// The database stores salted seat-key digests and the inputs for deterministic
// replay. This allowlist is the only path from the private game to a browser.
function simultaneous(room,engine){
 const q=engine.q
 // Already half-played legacy points and AI reactions use normal replay.
 return ['rps','riff'].includes(q?.type)&&q.i===engine.g.turn&&room.keys[q.i]!==null&&room.keys[q.j]!==null
}
function result(code,rev,room,me,engine){
 const {game,status,names}=room
 const out={code,rev,status,names,me,game,faces:room.faces}
 if(status==='lobby')out.lobbyReady=confirmations(room)
 const bots=botSeats(room)
 if(bots.length)out.bots=bots
 if(room.record)out.finishId=room.record.id
 if(status==="playing"&&room.arrival?.at>Date.now()-5000)out.arrival=room.arrival
 if(room.chat)out.chat=room.chat
 if(room.replayReady)out.replayReady=room.replayReady.slice()
 if(game&&status!=='lobby'){
  engine??=table(room)
  out.snapshot=engine.snapshot(me,simultaneous(room,engine),room.rpsLock?.seat)
 }
 // Seats that pressed Ready for the final count. Absent on older rooms.
 if(Array.isArray(room.ready))out.ready=room.ready.slice()
 if(room.tie&&room.ready.length===names.length){
  out.tie=tieView(room.tie,me,names.length)
  if(out.tie.champion!=null)out.snapshot.v.winners=[out.tie.champion]
 }
 return out
}

// The common poll needs a seat check, but not a copy of the private room.
// Read revision, expiry and membership atomically. CASE skips the JSON scan
// on changed revisions, so reconnects get a snapshot in the same round trip.
const pollSQL=`SELECT rev,CASE WHEN rev=? AND (json_extract(payload,'$.botAt') IS NULL OR json_extract(payload,'$.botAt')>?) THEN
 EXISTS (SELECT 1 FROM json_each(payload,'$.keys') WHERE value=?)
 ELSE payload END AS payload,
 CASE WHEN rev=? AND COALESCE(json_extract(payload,'$.chat[#-1].id'),0)<>?
 THEN json_extract(payload,'$.chat') END AS messages,json_extract(payload,'$.arrival') AS arrival
 FROM des_rooms WHERE room_key=? AND expires>?`

// Spectators have a separate, short-lived queue. They never enter the
// active roster, determine turn order, receive a seat snapshot or vote.
function seatWaiting(room,now){
 if(!room.watchers?.length||room.status!=='lobby')return
 room.watchers=room.watchers.filter(w=>{
  if(w.until<=now||room.names.some(n=>n.toLowerCase()===w.name.toLowerCase()))return false
  if(room.keys.length===6)return true
  room.keys.push(w.key)
  room.names.push(w.name)
  room.faces.push(randomFace(room.faces))
  room.replayReady?.push(null)
  return false
 })
}
function publicTable(room,rev,code,viewer){
 const {names,faces,game,status}=room
 const position=room.watchers.indexOf(viewer)
 const out={code,rev,game,names,faces,status:'watching',viewer:viewer.name,
  waiting:position+names.length>=6}
 if(status==='lobby')return out
 const engine=table(room)
 const {g,q}=engine
 const reveal=settled(room)
 out.publicView=engine.publicView(reveal)
 out.rows=g.rows
 out.round=g.round
 out.active=q?.i??null
 out.final=q?.type==='finalSwap'
 out.call=lastPlay(g.log.map(e=>eventFor(e))).map(p=>typeof p==='number'?names[p]:p).join('')
 if(reveal){
  out.scores=g.finalPositions.map(p=>p.actual)
  out.champion=room.tie?.champion??g.winners[0]
  out.publicView.v.winners=[out.champion]
 }
 return out
}

async function serve(db,body,classic){
 const {action,code,token,index,seat}=body
 const [key,credential]=await Promise.all([digest(code),digest(code+':'+token)])
 const now=Date.now(),expires=now+DAY
 if(action==='create'){
  const room={status:'lobby',game:0,faces:[randomFace([])],names:[playerName(body.name)],keys:[credential]}
  // Each new table also clears a bounded number of abandoned ones. Expired
  // rows never grant access, even if physical cleanup hasn't reached them.
  const [,insert]=await db.batch([
   db.prepare('DELETE FROM des_rooms WHERE room_key IN (SELECT room_key FROM des_rooms WHERE expires<=? ORDER BY expires LIMIT 16)').bind(now),
   db.prepare('INSERT INTO des_rooms(room_key,rev,expires,payload) VALUES(?,1,?,?) ON CONFLICT(room_key) DO NOTHING')
    .bind(key,expires,JSON.stringify(room))
  ])
  if(insert.meta.changes)return result(code,1,room,0)
 }
 // Concurrent lobby joins can be retried against the latest roster. A move
 // may only ever apply to the exact prompt its player saw.
 for(let attempt=0;attempt<6;attempt++){
  const checking=action==='poll'&&Number.isSafeInteger(body.rev)&&body.rev>0
  const row=checking
   ?await db.prepare(pollSQL).bind(body.rev,now,credential,body.rev,Number.isSafeInteger(body.chatId)?body.chatId:0,key,now).first()
   :await db.prepare('SELECT rev,payload FROM des_rooms WHERE room_key=? AND expires>?').bind(key,now).first()
  if(!row)gone()
  const {rev,payload}=row
  if(checking&&body.rev===rev&&typeof payload==='number'){
   if(payload!==1)fail(401,'This device no longer has a seat in this game.')
   const out={unchanged:true}
   if(row.messages)out.chat=JSON.parse(row.messages)
   if(body.notices&&row.arrival){
    const notice=JSON.parse(row.arrival)
    if(notice.at>now-5000)out.arrival=notice
   }
   return out
  }
  const room=JSON.parse(payload)
  if(classic&&(action==='start'||action!=='resume'&&room.rules>28&&room.status!=='lobby'))
   fail(409,'Refresh this page for the new cards.')
  // Older tables guaranteed only distinct IDs. Resolve any shared traits
  // once in seat order so every viewer sees the same faces before a write.
  const faces=[]
  for(const [i] of room.names.entries())faces.push(freeFace(faces,room.faces?.[i]??i))
  room.faces=faces
  let me=room.keys.indexOf(credential)
  // A deal from the 72-card deck can't be replayed with the 90-card engine.
  // Send that table back to its lobby so the host can deal again.
  if(room.game&&(!Number.isInteger(room.rules)||room.rules<3||room.rules>RULES)&&room.status!=='lobby'&&me>=0){
   openLobby(room)
   const reset=await db.prepare('UPDATE des_rooms SET rev=rev+1,expires=?,payload=? WHERE room_key=? AND rev=? AND payload=?')
    .bind(expires,JSON.stringify(room),key,rev,payload).run()
   if(reset.meta.changes)return result(code,rev+1,room,me)
   continue
  }
  let engine
  if(action==='watch'&&me>=0)return body.away?{unchanged:true}:result(code,rev,room,me)
  if(action==='unwatch'&&me>=0)return result(code,rev,room,me)
  if(action==='watch'||action==='unwatch'||action==='join'&&body.watch===true&&me<0&&room.status!=='lobby'){
   const watchers=room.watchers??=[]
   let viewer=watchers.find(w=>w.key===credential)
   if(!viewer&&action!=='join')fail(401,'Reopen the invite to join the table.')
   const leaving=action==='unwatch'
   const session=typeof body.watchSession==='string'&&/^[a-f0-9]{64}$/.test(body.watchSession)?body.watchSession:null
   const away=action==='watch'&&body.away===true
   if(away&&(!session||viewer.session!==session))return {unchanged:true}
   if(!viewer||leaving||away||session!==viewer.session||viewer.until-now<15000){
    room.watchers=watchers.filter(w=>w.until>now&&(!leaving||w!==viewer))
    if(!leaving){
     const name=viewer?.name??playerName(body.name)
     if(room.names.some(n=>n.toLowerCase()===name.toLowerCase())||
        room.watchers.some(w=>w!==viewer&&w.name.toLowerCase()===name.toLowerCase()))
      fail(409,'That name is taken. Pick another one.')
     if(!room.watchers.includes(viewer)){
      if(room.watchers.length>=12)fail(409,'The viewing area is full.')
      viewer={name,key:credential}
      room.watchers.push(viewer)
      if(!away&&room.status==='playing')room.arrival={id:crypto.randomUUID(),name,at:now}
     }
     viewer.session=session
     viewer.until=away?0:now+30000
    }
    // Match concurrent moves without changing their revision.
    const saved=await db.prepare('UPDATE des_rooms SET payload=? WHERE room_key=? AND rev=? AND payload=?')
     .bind(JSON.stringify(room),key,rev,payload).run()
    if(!saved.meta.changes)continue
   }
   if(away)return {unchanged:true}
   if(leaving)return {left:true}
   if(action==='watch'&&body.rev===rev)return {unchanged:true}
   return publicTable(room,rev,code,viewer)
  }
  if(action==='create'){
   if(me!==0)fail(409,'That code is taken. Please create another game.')
   return result(code,rev,room,me)
  }
  if(action==='join'){
   if(me>=0)return result(code,rev,room,me)
   if(room.status!=='lobby')fail(409,'That game has already started. Reopen it on the device you joined with.')
   if(room.names.length>=6)fail(409,'All six seats are taken.')
   const name=playerName(body.name)
   if(room.names.some(n=>n.toLowerCase()===name.toLowerCase()))fail(409,'That name is taken. Pick another one.')
   me=room.names.length
   // A newcomer still needs to confirm, but has no results to return from.
   room.replayReady?.push(null)
   room.keys.push(credential)
   room.names.push(name)
   room.faces.push(randomFace(room.faces))
  }else{
   if(me<0)fail(401,'This device no longer has a seat in this game.')
   // The menu needs no cards or turns, and must never advance bots.
   if(action==='resume')return {resume:!settled(room),lobby:room.status==='lobby'}
   // Everyone may return after scoring. A second tap from another seat
   // joins the same lobby without resetting it or dealing over a new game.
   if(action==='reopen'&&(room.game!==body.game||
     room.status==='lobby'&&room.replayReady?.[me]!==false))return result(code,rev,room,me)
   // Every connected human can drive a due move. The revision + payload
   // check below lets only one poll commit, even with simultaneous requests.
   if(action==='poll'){
    if(!(room.botAt<=now)||room.tie&&body.counting)return result(code,rev,room,me)
    if(room.status==='playing'){
     engine=table(room)
     if(engine.q&&room.keys[engine.q.i]===null)advanceBot(room,engine)
    }else if(room.tie){
     const {queue,picks}=room.tie
     for(const [k,i] of queue.slice(0,2).entries()){
      if(room.keys[i]===null&&picks[k]==null)throwTie(room.tie,i,Math.floor(Math.random()*3))
     }
    }
   }
   if(action==='chat'){
    if(body.game!==room.game)stale()
    const text=typeof body.text==='string'?body.text.normalize('NFC')
     .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim():''
    if(!text||text.length>60)fail(400,'Enter a message up to 60 characters.')
    const chat=room.chat??=[]
    const last=chat.findLast(m=>m.seat===me)
    if(last&&now-last.time<700)fail(429,'Wait a moment before sending again.')
    // Anchor messages to the sender's last visible public event. This is
    // presentation metadata only. Never trust it to advance a game.
    const after=Number.isSafeInteger(body.after)&&body.after>=0?Math.min(100000,body.after):0
    chat.push({after,id:(chat.at(-1)?.id??0)+1,seat:me,author:room.names[me],time:now,text})
    if(chat.length>256)chat.shift()
    // Keep the game revision intact. The payload check serializes chat with
    // simultaneous plays. No engine replay or hand data in a chat response.
    const sent=await db.prepare('UPDATE des_rooms SET payload=? WHERE room_key=? AND rev=? AND payload=?')
     .bind(JSON.stringify(room),key,rev,payload).run()
    if(sent.meta.changes)return {game:room.game,chat}
    continue
   }
   // Replay votes identify a game and a credential, never a mutable seat index.
   // A concurrent vote alone is safe to ignore when dealing or removing a seat.
   const sameRoster=(action==='start'||action==='remove')&&Number.isSafeInteger(body.rev)&&
    body.rev>=room.replayRevision&&body.rev<=rev
   // Both players can submit against the revision that opened this point.
   // Only the other participant may use that revision after the first lock.
   const racing=action==='move'&&room.rpsLock?.rev===rev-1&&body.rev===rev-1&&room.rpsLock.seat!==me
   if(!racing&&!sameRoster&&action!=='lobbyReady'&&action!=='reopen'&&action!=='poll'&&action!=='rename'&&action!=='face'&&action!=='leave'&&action!=='ready'&&action!=='rally'&&body.rev!==rev)stale()
   if(action==='lobbyReady'){
    if(room.status!=='lobby'||room.game!==body.game)stale()
    if(me===0)fail(403,'The host starts the game.')
    if(typeof body.value!=='boolean')fail(400,'Choose Ready or Undo.')
    const confirmed=new Set(room.confirmed)
    if(confirmed.has(credential)===body.value)return result(code,rev,room,me)
    if(body.value)confirmed.add(credential)
    else confirmed.delete(credential)
    room.confirmed=[...confirmed]
    if(room.replayReady?.[me]===false)room.replayReady[me]=true
   }else if(action==='reopen'){
    if(room.status!=='lobby'){
     if(!settled(room))fail(409,'Finish scoring before returning to the lobby.')
     openLobby(room)
     room.replayReady=room.keys.map(key=>key===null)
     room.replayRevision=rev+1
    }
    room.replayReady[me]=true
   }else if(action==='rename'){
    if(room.status!=='lobby')fail(409,'Names are locked once play begins.')
    // Resolve the seat from the credential on each retry, even after a removal.
    const name=playerName(body.name)
    if(room.names.some((n,i)=>i!==me&&n.toLowerCase()===name.toLowerCase()))
     fail(409,'That name is taken. Pick another one.')
    if(room.names[me]===name)return result(code,rev,room,me)
    room.names[me]=name
   }else if(action==='addBot'){
    if(me!==0)fail(403,'Only the host can add AI players.')
    if(room.status!=='lobby')fail(409,'Seats are locked once play begins.')
    if(room.names.length>=6)fail(409,'All six seats are taken.')
    const name=[...defaultNames.slice(1),'Ivy'].find(n=>!room.names.some(other=>other.toLowerCase()===n.toLowerCase()))
    room.keys.push(null)
    room.replayReady?.push(true)
    room.names.push(name)
    room.faces.push(randomFace(room.faces))
   }else if(action==='face'){
    if(room.status!=='lobby')fail(409,'Faces are locked once play begins.')
    // Recheck the latest roster after every concurrent write. Clients never
    // choose a seat or reserve an expression on another player's behalf.
    const wanted=body.expression
    const next=Number.isInteger(wanted)&&wanted>=0&&wanted<faceCount?wanted:(room.faces[me]+1)%faceCount
    if(next!==room.faces[me])room.faces[me]=freeFace(room.faces.filter((_,i)=>i!==me),next,room.faces[me])
   }else if(action==='leave'||action==='remove'){
    if(room.status!=='lobby')fail(409,'Seats are locked once play begins.')
    if(action==='remove'){
     if(me!==0)fail(403,'Only the host can remove a player.')
     if(!Number.isInteger(seat)||seat<=0||seat>=room.names.length)fail(400,'Choose a guest to remove.')
    }else if(me===0&&!(body.switching===true&&room.keys.slice(1).some(Boolean))){
     const del=await db.prepare('DELETE FROM des_rooms WHERE room_key=? AND rev=? AND payload=?').bind(key,rev,payload).run()
     if(del.meta.changes)return {left:true}
     continue
    }
    const remove=action==='leave'?me:seat
    // A departing player's seat can be reused. Keep the original byline.
    for(const m of room.chat??[]){
     m.author??=room.names[m.seat]
     if(m.seat===remove)m.seat=-1
     else if(m.seat>remove)m.seat--
    }
    if(room.confirmed)room.confirmed=room.confirmed.filter(k=>k!==room.keys[remove])
    room.faces.splice(remove,1)
    room.names.splice(remove,1)
    room.keys.splice(remove,1)
    room.replayReady?.splice(remove,1)
    // A host joining another lobby hands the original table to its next
    // human, retaining bots, chat authors and the shared URL.
    if(remove===0&&room.keys[0]===null){
     const next=room.keys.findIndex(Boolean)
     for(const list of [room.keys,room.names,room.faces,room.replayReady]){
      if(list)[list[0],list[next]]=[list[next],list[0]]
     }
     for(const m of room.chat??[])if(m.seat===next)m.seat=0
    }
   }else if(action==='start'||action==='rematch'){
    if(me!==0)fail(403,'Only the host can deal.')
    if(action==='rematch'||room.status!=='lobby')fail(409,'The game isn’t ready for a new deal.')
    if(room.names.length<2)fail(409,'Invite at least one other player first.')
    if(!confirmations(room).every(Boolean))fail(409,'Wait for everyone to tap Ready.')
    delete room.confirmed
    delete room.tie
    if(room.game)delete room.chat
    delete room.replayReady
    delete room.replayRevision
    room.status='playing'
    room.seed=crypto.getRandomValues(new Uint32Array(1))[0]
    room.first=room.game%room.names.length
    room.game++
    room.moves=[]
    delete room.ready
    // Pin the rule at deal time so old move indices retain their meaning.
    room.peaceful=true
    room.rules=RULES
    engine=table(room)
   }else if(action==='move'){
    if(room.status!=='playing')fail(409,'There is no active turn.')
    engine=table(room)
    // A hand pick and its placement may arrive together. Never save the
    // first choice unless both prompts match this player and both are legal.
    const paired=Array.isArray(index)
    if(paired&&index.length!==2)fail(400,'Select a card and a spot.')
    let choices=paired?index:[index]
    const duel=simultaneous(room,engine)
    if(duel){
     const {i,j}=engine.q
     if(me!==i&&me!==j)fail(403,'Wait for your turn or a reaction.')
     if(!Number.isInteger(index)||index<0||index>=engine.q.options.length)fail(400,'Choose a valid option.')
     const lock=room.rpsLock
     if(lock?.seat===me)stale()
     // The conditional room write below retries simultaneous arrivals.
     // Keep both signs out of the replay until the whole point resolves.
     if(!lock){
      room.rpsLock={seat:me,index,rev}
      choices=[]
     }else{
      choices=me===i?[index,lock.index]:[lock.index,index]
      delete room.rpsLock
     }
    }else if(racing)stale()
    for(const [k,choice] of choices.entries()){
     const q=engine.q
     if(!q||(duel?!['rps','riff'].includes(q.type):q.i!==me))fail(403,'Wait for your turn or a reaction.')
     if(paired&&(k?q.type!=='place':q.type!=='play'&&!(q.type==='endTurn'&&q.options[choice]?.hand!=null)))fail(400,'Select a card and a spot.')
     const cancel=!paired&&choice===-1&&canCancel(q)
     if(!cancel&&(!Number.isInteger(choice)||choice<0||choice>=q.options.length))fail(400,'Choose a valid move.')
     engine.advance(choice)
     // A cancelled placement or trade returns to the previous prompt.
     if(cancel)room.moves.pop()
     else room.moves.push(choice)
    }
   }else if(action==='rally'){
    // Both throws can arrive on the same revision. The deal and point
    // identify the prompt even after the other player's write commits.
    if(!room.tie||room.ready.length!==room.names.length||
       body.game!==room.game||body.point!==room.tie.point)stale()
    if(!throwTie(room.tie,me,index))fail(409,'Wait for the next throw.')
   }else if(action==='ready'){
    if(room.status!=='finished'||!Array.isArray(room.ready))fail(409,'The final count isn’t waiting.')
    if(room.ready.includes(me))return result(code,rev,room,me)
    room.ready.push(me)
   }
  }
  seatWaiting(room,now)
  if(room.replayReady&&action!=='reopen')room.replayRevision=rev+1
  if(engine||action==='ready'||action==='rally'||action==='poll')scheduleBots(room,engine,now)
  // Checking the previous payload too prevents an old request from updating
  // a replacement room that reused this code and revision.
  const changed=await db.prepare('UPDATE des_rooms SET rev=rev+1,expires=?,payload=? WHERE room_key=? AND rev=? AND payload=?')
   .bind(expires,JSON.stringify(room),key,rev,payload).run()
  if(changed.meta.changes)return action==='leave'?{left:true}:result(code,rev+1,room,me,engine)
  // A simultaneous chat write leaves rev unchanged. Retry against its
  // updated payload. The revision guard above still rejects stale moves.
 }
 stale()
}

// Live IDs are one-way digests. Neither they nor invite IDs prove ownership.
// Only the original browser can claim an offer. A watch request resolves
// the same link as Copy link, never a player's private seat credential.
const validId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)
const activeRoom=`FROM des_presence p JOIN des_rooms r ON p.room=r.room_key
 JOIN json_each(r.payload,'$.keys') k ON k.value=p.seat
 WHERE p.mode IN ('room','friends') AND p.expires>? AND r.expires>? AND json_extract(r.payload,'$.status')='playing'`
// One directory for the home sheet, the lobby and invite authorization.
// In a room the server takes identity and game status from the current seat.
// Only the opaque target ID is shared, never the room link or seat key.
const directory=`active AS (
 SELECT p.session,p.room,p.seat,p.mode,json_array_length(r.payload,'$.keys') AS size,
  coalesce(json_extract(r.payload,'$.status'),p.mode) AS status,
  CASE WHEN p.room IS NULL THEN p.name ELSE json_extract(r.payload,'$.names['||k.key||']') END AS name,
  coalesce(p.face,json_extract(r.payload,'$.faces['||k.key||']'),0) AS face,
  CASE WHEN p.room IS NULL THEN p.seat='available'
       ELSE p.mode='friends' AND json_extract(r.payload,'$.status')='lobby' END AS available,
  p.room IS NOT NULL AND p.name IS NOT NULL AS watchable
 FROM des_presence p LEFT JOIN des_rooms r ON p.room=r.room_key AND r.expires>?
 LEFT JOIN json_each(r.payload,'$.keys') k ON k.value=p.seat
 WHERE p.expires>? AND (
  p.mode IN ('ai','menu','results') OR (k.key IS NOT NULL AND
  (p.mode='friends' OR (p.mode='room' AND json_extract(r.payload,'$.status')='playing'))))
)`
async function live(db,body){
 const now=Date.now(),mode=body?.mode
 if(typeof body?.session!=='string'||!/^[a-f0-9]{32}$/.test(body.session))fail(400,'Invalid presence.')
 const session=await digest(body.session)
 if(mode==='watch'){
  if(!validId(body.target))fail(400,'Invalid game.')
  const row=await db.prepare('SELECT p.name AS code '+activeRoom+' AND p.room=? AND p.name IS NOT NULL LIMIT 1')
   .bind(now,now,body.target).first()
  if(!row)fail(409,'This game is no longer live.')
  return row
 }
 if(mode==='joinLobby'){
  if(!validId(body.target)||!validId(body.room))fail(400,'Invalid lobby.')
  const row=await db.prepare(`WITH ${directory}
   SELECT p.name AS code FROM active a JOIN des_presence p USING(session,room) WHERE a.session=? AND a.room=? AND a.available AND a.size<6`)
   .bind(now,now,body.target,body.room).first()
  if(!row)fail(409,'This lobby is no longer open.')
  return row
 }
 if(mode==='later'||mode==='inbox'){
  if(mode==='later'){
   if(typeof body.id!=='string')fail(400,'Invalid invite.')
   await db.prepare('UPDATE des_invites SET later=1,expires=? WHERE target=? AND id=? AND expires>?')
    .bind(now+1800000,session,body.id,now).run()
  }
  const offer=await db.prepare(`SELECT i.id,i.code,i.later,json_extract(r.payload,'$.names['||k.key||']') AS name
    FROM des_invites i JOIN des_rooms r ON i.room=r.room_key
    JOIN json_each(r.payload,'$.keys') k ON k.value=i.sender
    WHERE i.target=? AND i.expires>? AND r.expires>? AND (
     (json_extract(r.payload,'$.status')='lobby' AND json_extract(r.payload,'$.game')=i.game
      AND json_array_length(r.payload,'$.keys')<6)
     OR (i.later=1 AND json_extract(r.payload,'$.status')='playing' AND json_extract(r.payload,'$.game')=i.game+1)
    )`).bind(session,now,now).first()
  return {offer:offer||null}
 }
 let room=null,seat=null,name=null,face=null
 if(mode==='friends'||mode==='room'||mode==='invite'||mode==='lobby'){
  if(typeof body.code!=='string'||!/^[A-Z2-9]{10}$/.test(body.code)||!validId(body.token))fail(400,'Invalid seat.')
  room=await digest(body.code)
  seat=await digest(body.code+':'+body.token)
  // Only resolve this link through activeRoom after proving membership.
  name=body.code
  if(mode==='invite'||mode==='lobby'){
   const member=await db.prepare(`SELECT json_array_length(payload,'$.keys') AS size,
     json_extract(payload,'$.game') AS game,json_extract(payload,'$.status') AS status FROM des_rooms
    WHERE room_key=? AND expires>?
    AND EXISTS (SELECT 1 FROM json_each(payload,'$.keys') WHERE value=?)`).bind(room,now,seat).first()
   // A final roster poll can cross the deal. Stop listing candidates.
   if(mode==='lobby'&&member&&member.status!=='lobby')return {players:[]}
   if(member?.status!=='lobby')fail(403,'Reopen the lobby to invite players.')
   if(mode==='invite'){
    if(member.size>=6)fail(409,'All six seats are taken.')
    if(!validId(body.target)||body.target===session)fail(400,'Choose another player.')
    // Atomic claim prevents duplicate taps or competing lobbies from
    // replacing a pending decision. A closed lobby cannot block a new one.
    const sent=await db.prepare(`WITH ${directory} INSERT INTO des_invites(target,id,room,code,sender,game,expires)
     SELECT session,?,?,?,?,?,? FROM active
     WHERE session=? AND available AND room IS NOT ?
     AND NOT EXISTS (SELECT 1 FROM des_invites reverse WHERE reverse.target=? AND reverse.expires>? AND reverse.room=active.room)
     ON CONFLICT(target) DO UPDATE SET id=excluded.id,room=excluded.room,code=excluded.code,
      sender=excluded.sender,game=excluded.game,expires=excluded.expires,later=0
     WHERE expires<=? OR NOT EXISTS (SELECT 1 FROM des_rooms r WHERE r.room_key=des_invites.room AND json_extract(r.payload,'$.game')=des_invites.game
      AND json_extract(r.payload,'$.status')='lobby' AND r.expires>?
      AND EXISTS (SELECT 1 FROM json_each(r.payload,'$.keys') WHERE value=des_invites.sender))`)
     .bind(now,now,crypto.randomUUID(),room,body.code,seat,member.game,now+30000,body.target,room,session,now,now,now).run()
    if(!sent.meta.changes)fail(409,'That player is unavailable or already invited.')
    return {ok:true}
   }
   // Keep accepted guests visible while they read their results, even
   // after they leave Live now. They have no seat until the actual join.
   const {results}=await db.prepare(`WITH ${directory}, offers AS (
     SELECT i.* FROM des_invites i JOIN des_rooms r ON i.room=r.room_key
     WHERE i.expires>? AND i.room=? AND i.game=?
     AND EXISTS (SELECT 1 FROM json_each(r.payload,'$.keys') WHERE value=i.sender)
    )
    SELECT CASE WHEN p.available OR i.later=1 THEN p.session END AS id,p.name,p.face,p.status,CASE WHEN p.status='lobby' AND p.size<6 THEN p.room END AS lobby,CASE WHEN p.mode='results' AND i.later=1 THEN 2 ELSE i.later END AS later
     FROM active p LEFT JOIN offers i ON i.target=p.session
     WHERE p.session<>? AND p.room IS NOT ? AND (p.available OR i.later=1 OR p.status='playing')
     ORDER BY p.name LIMIT 500`)
    .bind(now,now,now,room,member.game,session,room).all()
   return {players:results}
  }
 }else if(mode==='ai'||mode==='results'||mode==='menu'){
  name=playerName(body.name)
  face=Number.isInteger(body.face)&&body.face>=0&&body.face<faceCount?body.face:0
  if(body.available===true)seat='available'
 }else if(mode!=='home')fail(400,'Invalid presence.')
 await db.batch([
  db.prepare('DELETE FROM des_presence WHERE expires<=?').bind(now),
  db.prepare('DELETE FROM des_invites WHERE expires<=? OR (target=? AND room=?)').bind(now,session,room),
  mode==='home'?db.prepare('DELETE FROM des_presence WHERE session=?').bind(session):
  db.prepare('INSERT OR REPLACE INTO des_presence(session,expires,mode,name,face,room,seat) VALUES(?,?,?,?,?,?,?)')
   .bind(session,now+120000,mode,name,face,room,seat)
 ])
 if(mode!=='home'&&mode!=='menu')return {ok:true}
 const {results}=await db.prepare(`WITH ${directory}
  SELECT * FROM active WHERE session<>? AND (mode<>'results' OR available)
  ORDER BY name LIMIT 500`).bind(now,now,session).all()
 const groups=new Map(),seen=new Set()
 let count=0
 for(const p of results){
  if(p.room&&seen.has(p.seat))continue
  if(p.room)seen.add(p.seat)
  const key=p.status==='playing'?p.room:p.status
  if(!groups.has(key))groups.set(key,{status:p.status||p.mode,names:[],faces:[]})
  const group=groups.get(key)
  if(p.status==='lobby')(group.lobbies??=[]).push(p.size<6?p.room:null)
  if(p.status!=='playing')(group.targets??=[]).push(p.available?p.session:null)
  else if(p.watchable)group.watch=p.room
  group.names.push(p.name)
  group.faces.push(p.face)
  count++
 }
 return {count,groups:[...groups.values()]}
}

// A browser already in a live game may still be running the 20-role client.
// Convert only card fields on the public projection. Scores, revision numbers,
// messages, credentials and database records must never be rewritten here.
function classicProjection(value){
 const obj=Array.isArray(value)?value.slice():{...value}
 for(const [key,value] of Object.entries(obj)){
  if((key==='rows'||key==='table')&&Array.isArray(value))obj[key]=value.map(row=>storedTeam(row,28))
  else if((key==='row'||key==='old')&&Array.isArray(value))obj[key]=storedTeam(value,28)
  else if(value&&typeof value==='object')obj[key]=classicProjection(value)
  else if(typeof value==='number'&&value>=24&&value<=35&&
   ['id','prior','old','placed','removed','revealed','card','food','offer','trade','gift'].includes(key))obj[key]-=4
 }
 return obj
}

export default {
 async fetch(request,env,classic=false){
  const headers=new Headers({'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'})
  const reply=(body,status=200)=>Response.json(body,{status,headers})
  const url=new URL(request.url),origin=request.headers.get('Origin')
  const isLive=url.pathname==='/api/live'
  const scores=url.pathname==='/api/leaderboard'
  if(!isLive&&!scores&&url.pathname!=='/api/table')return reply({error:'Not found.'},404)
  if(origin&&origin!==url.origin)return reply({error:'Use the official game site.'},403)
  if(origin)headers.set('Access-Control-Allow-Origin',origin)
  if(request.method==='OPTIONS'){
   headers.set('Access-Control-Allow-Methods','POST, OPTIONS')
   headers.set('Access-Control-Allow-Headers','Content-Type, X-Des-Rules')
   headers.set('Access-Control-Max-Age','86400')
   return new Response(null,{status:204,headers})
  }
  if(scores){try{return await leaderboard(request,env.DB,playerName,classic)}catch{return reply({error:'Scores unavailable'},503)}}
  if(request.method!=='POST')return reply({error:'Use POST.'},405)
  try{
   const data=await (isLive?live:serve)(env.DB,await readBody(request,isLive),classic)
   if(classic&&!isLive){
    if(data.snapshot)data.snapshot=classicProjection(data.snapshot)
    if(data.publicView)data.publicView=classicProjection(data.publicView)
    if(data.rows)data.rows=data.rows.map(row=>storedTeam(row,28))
   }
   return reply(data)
  }
  catch(error){
   if(error instanceof TableError)return reply({error:error.message},error.status)
   return reply({error:'The game is unavailable. Please reconnect.'},503)
  }
 }
}
