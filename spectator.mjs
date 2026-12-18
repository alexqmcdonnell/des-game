// Only public round results belong here. In particular the second thrower
// must see exactly the same score and signs as the first thrower.
import {throwGlyph} from './decisions.mjs?v=84'
const beats={Rock:'Scissors',Paper:'Rock',Scissors:'Paper'}
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

export function spectator(q,who){
 if(!q||!(q.i>0))return ''
 const name=i=>safe(who(i))
 if(q.type==='guess'){
  const total=q.players-1
  // Guesses proceed in seat order, excluding the player running Due Diligence.
  const number=q.online?(q.target-q.i+q.players)%q.players:q.target+(q.target<q.i?1:0)
  if(!Number.isInteger(total)||total<1||total>5||q.target===q.i||!(number>=1&&number<=total))return ''
  return `<div class="spectator auditWatch">
   <b>Due Diligence</b>
   <div class="watchTarget">Checking ${q.target?name(q.target)+'’s':'your'} hand</div>
   <strong>${number} of ${total}</strong>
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
 const heading=finished?'<span class="accessibleLabel">'+name(q.i)+' wins</span><div aria-hidden="true">'+(q.i===left?'← Wins':'Wins →')+'</div>':pair&&pair[0]===pair[1]?'Tie':'First to 2'
 const side=(seat,k)=>{
  const hand=pair?.[k]
  const won=hand&&beats[hand]===pair[1-k]
  return `<div class="watchSide${won?' point':''}">
   <div class="watchName">${name(seat)}</div> <strong>${points[k]}</strong>
   <div class="watchHand">${hand||''}</div>
   <div class="watchSign" aria-hidden="true">${hand?throwGlyph(hand):'<i></i>'}</div>
  </div>`
 }
 // Only animate the completed pair. The second throw must not trigger
 // a second visual reveal of the previous point.
 return `<div class="spectator rallyWatch${pair&&q.reveal?' revealPoint':''}${finished?' rallyWon':''}">
  <div class="watchTitle"><b>Rally</b> ${heading}</div>
  <div class="watchSides">${side(left,0)}${side(right,1)}</div>
 </div>`
}
