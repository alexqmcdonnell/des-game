import {botTalk} from './bot-talk.mjs'
import {historyRecorder} from './match-history.mjs?v=83'
// One local table. Bump VERSION if a rule, bot, option ordering or RNG change
// would give an old sequence of choices a different meaning.
// v2: the 90-card deck with 20 roles. v1 saves (72 cards) stay behind unread.
const VERSION=2, KEY='des.lineup.resume.v'+VERSION
const WEEK=7*24*60*60*1000, MAX_MOVES=4096

// Mulberry32. The deck, bots and Rally share this stream. Never use it for UI.
function random(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}

// The old deck reserved IDs 20+ for stacks and held poses. Four new roles
// now occupy those numbers in memory. Keep the storage format tied to the
// rules of the deal so checksums, SQL records and rollbacks stay compatible.
export const storedTeam=(row,rules)=>rules<29?row.map(id=>id>=24?id-4:id):row
export const restoredTeam=(row,rules)=>rules<29?row.map(id=>id>=20?id+4:id):row

// Catch damaged saves and replay drift, including a different pending bot
// choice. Only the checksum is stored, never the reconstructed table.
function checksum(data,{g,q,pending},legacyLines=0){
 const s=JSON.stringify([data,g.round,g.turn,g.deck,g.trash,g.rows.map(row=>storedTeam(row,g.rules)),g.hands,
  g.log.length+legacyLines,q.type,q.i,q.options.length,pending])
 let h=2166136261
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
 return h>>>0
}

export function clearGame(){
 try{localStorage.removeItem(KEY)}catch{}
}

// A stale tab finishing a game must not delete a newer table.
function release(raw){
 try{if(localStorage.getItem(KEY)===raw)clearGame()}catch{}
}

function hiddenPass(q,pending){
 return q?.type==='block'&&q.i!==0&&q.options[pending].block==='pass'
}

// Whitelist the same evidence the simulated players use. Don't pass through
// raw log objects (including the hand index of a card played or given away).
// All neutral events age the Audit memory equally, without identifying e.g.
// who declined a block. Only an announced acquisition can have 'obtained'.
// Policy 3 hides Christmas gifts from unrelated bots. Preserve older replay decisions.
function botView(g,i,policy=3){
 const {rand,round,first,turn,closing,peaceful,rules,handLimit,seats,rows,trash}=g
 const log=[]
 for(const e of g.log){
  const event={}
  if(e.delta||e.obtained!=null){
   event.i=e.i
   event.delta=e.delta
   if(e.obtained!=null&&(policy<3||e.giftFrom==null||e.giftFrom===i||e.i===i))event.obtained=e.obtained
  }
  if(e.count===1&&e.placed!=null){
   event.i=e.i
   event.placed=e.placed
   event.count=1
  }
  if(e.rally)event.rally={at:e.rally.at,pair:e.rally.pair.slice()}
  if(e.audit){
   const {rivals,actual}=e.audit
   event.audit={rivals:rivals.slice(),actual:actual.slice()}
  }
  log.push(event)
 }
 return {rand,round,first,turn,closing,peaceful,rules,handLimit,seats,rows,trash,log,
  ...(rules>=54?{grudges:(g.grudges??[]).map(({victim,attacker,round,expires,cost,action})=>({victim,attacker,round,expires,cost,action}))}:{}),
  hands:seats.map(j=>i===j?g.hands[j].slice():null)}
}

function plan(M,g,q,policy){
 if(!q||q.i===0)return
 // Replaying a pending choice must consume the same randomness exactly once.
 return M.bot(botView(g,q.i,policy),q,g.styles?.[q.i]||'balanced',policy)
}

function table(M,config,saved=null,verify=null){
 // Preserve the policy of pre-upgrade saves. Their checksums depend on
 // the same opponent making the same move on every step of the replay.
 const {seed,first,players,six,mixed=false,policy=1,peaceful=false,rules=0}=config
 const g=M.create(random(seed),first,players,undefined,rules)
 // Untagged saves can include an attack or a block before the player's first
 // turn. Keep their original rules for replay and all subsequent checkpoints.
 g.peaceful=peaceful
 g.starter=first
 // Assign styles without drawing from the game RNG. Rebuilding the same
 // mixed table restores both the seats and their exact decision sequence.
 if(mixed)g.styles=g.seats.map(i=>i?['rush','engine','attack'][(seed+i-1)%3]:null)
 if(six)g.handLimit=6
 const react=botTalk(g.seats.slice(1),g.styles??[],seed)
 const stream=M.play(g),moves=[]
 let saveEnabled=!!saved
 const history=historyRecorder()
 const session={g,seed,finish:()=>({seed,first,players,six,rules,policy,moves:moves.slice()}),frames:history.frames,get highlight(){return history.highlight},lastStart:0,dealt:g.hands[0].length,q:stream.next().value,advance,saveDeal}
 session.pending=plan(M,g,session.q,policy)

 function step(index){
  const {q,pending}=session
  if(!q||!Number.isInteger(index))throw new RangeError('Invalid move')
  const cancel=index===-1&&M.canCancel(q)
  if((!cancel&&(index<0||index>=q.options.length))||(q.i!==0&&index!==pending))
   throw new RangeError('Move does not match this turn')
  if(q.i===0&&!cancel&&(q.type==='place'||q.type==='block'&&q.options[index].block==='place'))saveEnabled=true
  const before=g.log.length
  // An ordinary commitment starts a fresh recap. Reconstruct the same
  // boundary during replay without storing identities or logs.
  if(!q.i&&!q.extra&&!cancel&&!q.stackOnly&&(q.type==='place'||q.type==='play'&&(q.options[index].pass||q.options[index].a!=null)))
   session.lastStart=before
  const {turn,round}=g
  const next=stream.next(index)
  react(g,before,q.type==='finalSwap')
  history.step(g,turn,round,q.type==='finalSwap',next.value,cancel,q.type)
  const events=g.log.length-before
  session.q=next.done?null:next.value
  session.pending=plan(M,g,session.q,policy)
  if(moves.length<=MAX_MOVES)moves.push(index)
  return events
 }

 function advance(index){
  let events=step(index)
  // All choices (including auto-passes) are recorded. Save only at a
  // visible prompt so a reload never pauses to show a private decision.
  while(hiddenPass(session.q,session.pending))events+=step(session.pending)
  persist()
  return events
 }

 // Menu previews never replace a save. The actual deal opts into saving
 // immediately, even before the first placement.
 function saveDeal(){
  if(moves.length||saved)return
  saveEnabled=true
  persist()
 }
 function persist(){
  if(!session.q||moves.length>MAX_MOVES){
   if(saved)release(saved)
  }else if(saveEnabled){
   const data={v:VERSION,time:Date.now(),seed,players,first,six,moves,
    ...(mixed?{mixed:true}:{}),...(policy>=2?{policy}:{}),...(peaceful?{peaceful:true}:{}),...(rules?{rules}:{})}
   try{
    if(!saved||localStorage.getItem(KEY)===saved){
     const raw=JSON.stringify({...data,check:checksum(data,session)})
     localStorage.setItem(KEY,raw)
     saved=raw
    }
   }catch{} // Disabled storage or quota. Keep playing and retry next move.
  }
 }

 if(verify){
  for(const index of verify)step(index)
  if(session.q||!g.finalPositions)throw RangeError('Incomplete game')
  return g
 }
 if(saved){
  const {check,...data}=config
  for(const index of data.moves)step(index)
  if(!session.q||hiddenPass(session.q,session.pending))return null
  // Early v2 saves counted up to one commentary line per bot decision in
  // the checksum. Only the length can differ. Verify all moves, cards,
  // pending choice and saved fields using each possible old length.
  for(let extra=0;checksum(data,session,extra)!==check;extra++){
   if(extra>=moves.length+1)return null
  }
 }
 return session
}

// Creating a welcome-screen deal leaves the old save alone. The caller
// clears it on a deliberate new deal, or continues the existing session.
export function newGame(M,{players=4,first=0,six=false,mixed=false,seed=Math.floor(Math.random()*4294967296)}={}){
 return table(M,{players,first,six,seed,mixed,policy:3,peaceful:true,rules:M.RULES})
}

export function resumeGame(M,{players,six=false}={}){
 let raw
 try{raw=localStorage.getItem(KEY)}catch{return null}
 if(raw===null)return null
 try{
  if(raw.length>32768)throw new Error('Oversize save')
  const data=JSON.parse(raw)
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
  const age=Date.now()-data.time
  if(data.v!==VERSION||!integer(age,0,WEEK)||!Number.isSafeInteger(data.time)||
     !integer(data.seed,0,0xffffffff)||!integer(data.players,2,6)||
     !integer(data.first,0,data.players-1)||typeof data.six!=='boolean'||(data.mixed!=null&&data.mixed!==true)||
     (data.policy!==undefined&&data.policy!==2&&data.policy!==3)||(data.peaceful!==undefined&&data.peaceful!==true)||(data.rules!==undefined&&!integer(data.rules,3,M.RULES))||
     !integer(data.check,0,0xffffffff)||!Array.isArray(data.moves)||
     !integer(data.moves.length,0,MAX_MOVES))throw new Error('Invalid save')
  // An explicit URL for a different mode should not erase a valid save.
  if(data.six!==six||(players!=null&&players!==data.players))return null
  const session=table(M,data,raw)
  if(session)return session
 }catch{} // Malformed, expired, or no longer reproducible by this engine.
 release(raw)
 return null
}

// Use the same public view for bot tournaments and live play.
export {botView}

// Replay only, with no access to browser storage or the caller's claimed score.
// step() also validates each automatic pass and every simulated player's move.
export function verifiedFinish(M,{players,first,seed,moves,rules,six,policy=2}){
 if(policy!==2&&policy!==3)throw RangeError("Invalid policy")
 if((rules!==M.RULES&&rules!==28)||!Number.isInteger(seed)||seed<0||seed>4294967295||
    !Number.isInteger(players)||players<2||players>6||!Number.isInteger(first)||first<0||first>=players||
    typeof six!=='boolean'||!Array.isArray(moves)||moves.length>MAX_MOVES)throw RangeError('Invalid deal')
 return table(M,{players,first,seed,rules,six,mixed:true,policy,peaceful:true},null,moves)
}
