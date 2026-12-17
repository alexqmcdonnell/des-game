// Only public round results belong here. In particular the second thrower
// must see exactly the same score and signs as the first thrower.
const signs={
 Rock:'M3 9 9 3l8 1 5 9-4 7-11 1-5-6Z M3 9l6 4 8-2 5 2M9 13l-2 8m10-10 1 9M9 3l8 8',
 Paper:'M5 4a2 2 0 0 1 2-2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Zm9-2v6h6M9 12h7m-7 4h5',
 Scissors:'M9 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm0 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8 8.5 21 20M8 15.5 21 4'
}
const beats={Rock:'Scissors',Paper:'Rock',Scissors:'Paper'}
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

export function spectator(q,who){
 if(!q||!(q.i>0))return ''
 const name=i=>safe(who(i))
 if(q.type==='guess'){
  const total=q.players-1
  // Guesses proceed in seat order, excluding the player running the Audit.
  const number=q.online?(q.target-q.i+q.players)%q.players:q.target+(q.target<q.i?1:0)
  if(!Number.isInteger(total)||total<1||total>5||q.target===q.i||!(number>=1&&number<=total))return ''
  return `<div class="spectator auditWatch">
   <b>${name(q.i)}’s Audit</b>
   <div>Checking ${q.target?name(q.target):'you'} <strong>${number} of ${total}</strong></div>
   <div class="watchTrack" aria-hidden="true">${Array.from({length:total},(_,i)=>'<i class="'+(i<number?'lit':'')+'"></i>').join('')}</div>
  </div>`
 }
 const finished=q.type==='target'&&q.lastEvent?.i===q.i&&q.lastEvent.msg==='won the Rally.'
 if(q.c!==8||!(q.j>0)||(!finished&&q.type!=='rps'))return ''
 const left=q.turn,right=left===q.i?q.j:q.i
 if(left!==q.i&&left!==q.j)return ''
 // During live throws, require the latest event itself to be a throw. A
 // stale lastThrow from a prior Rally must never appear in a new 0–0.
 const event=finished?q.lastThrow:q.lastEvent
 const match=event?.i===left&&event.msg?.match(/^threw (Rock|Paper|Scissors) against (.+?)[’']s? (Rock|Paper|Scissors)\. .* (\d+)–(\d+)\.$/)
 const pair=match&&match[2]===who(right)?[match[1],match[3]]:null
 let points
 if(finished){
  if(!pair)return ''
  points=[+match[4],+match[5]]
  if(points[+(left!==q.i)]!==2)return ''
 }else points=left===q.i?q.wins:[q.wins[1],q.wins[0]]
 const heading=finished?name(q.i)+' wins':pair&&pair[0]===pair[1]?'Tie':'First to 2'
 const side=(seat,k)=>{
  const hand=pair?.[k]
  const won=hand&&beats[hand]===pair[1-k]
  const sign=hand?`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${signs[hand]}"/></svg>${hand}`:'Waiting'
  return `<div class="watchSide${won?' point':''}"><div>${name(seat)} <strong>${points[k]}</strong></div> <div class="watchSign">${sign}</div></div>`
 }
 return `<div class="spectator rallyWatch"><b>Rally · ${heading}</b><div class="watchSides">${side(left,0)}${side(right,1)}</div></div>`
}
