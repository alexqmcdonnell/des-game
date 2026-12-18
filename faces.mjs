// Every expression shares the same glasses, round head and close beard.
const dots='M16 22h.2M32 22h.2'
const happy='M13 23q3-5 6 0m10 0q3-5 6 0'
const grin='M17 32h14q-1 6-7 6t-7-6Z'
const expressions=[
 ['Smile',dots,'M18 32q6 7 12 0'],
 ['Laugh',happy,grin],
 ['Wink','M13 22q3-3 6 0M32 22h.2','M19 34q7 3 11-3'],
 ['Surprise',dots,'M21 35a3 4 0 1 0 6 0a3 4 0 1 0-6 0M12 13q4-4 8 0M28 13q4-4 8 0'],
 ['Sceptical','M18 22h.2M34 22h.2','M20 35l8-2M11 13l8-3M29 14h7'],
 ['Sleepy','M13 21q3 4 6 0M29 21q3 4 6 0','M20 34h8'],
 ['Grumpy',dots,'M18 36q6-6 12 0M12 12l8 3M28 15l8-3'],
 ['Delighted',happy,'M19 32q5 5 10 0M12 12l6-1M30 11l6 1'],
 ['Goofy','M14 22h.2M34 22h.2','M17 32q7 4 14-1M22 34v2a3 3 0 0 0 6 0v-3'],
 ['Whistle','M14 21h.2M30 21h.2','M21 32q7-2 3 2q4 3-3 2M33 34l4 2M33 31l4-1'],
 ['Worried',dots,'M18 36q6-6 12 0M12 14l8-4M28 10l8 4'],
 ['Big grin',dots,grin]
]
export const faceCount=expressions.length
export function face(index){
 const [name,eyes,mouth]=expressions[index]
 return `<svg viewBox="0 0 48 48" role="img" aria-label="${name}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
 <path d="M7 23C7-4 41-4 41 23V27C41 39 33 45 24 45S7 39 7 27ZM7 21H4v6l4 3M41 21h3v6l-4 3"/>
 <path fill="currentColor" stroke="none" d="M7 23q4 9 10 6q7-3 14 0q6 3 10-6q2 21-17 22Q5 44 7 23"/>
 <ellipse cx="24" cy="34.5" rx="10" ry="6.2" fill="white" stroke="none"/>
 <rect x="9" y="17" width="13" height="10" rx="3"/><rect x="26" y="17" width="13" height="10" rx="3"/>
 <path d="M22 20h4M7 19h2M39 19h2M22 28h4"/><path stroke-width="3.3" d="${eyes}"/><path stroke-width="2.1" d="${mouth}"/></svg>`
}

// Build a repeatable permutation without consuming the game's random stream.
// Reopening a saved AI deal restores the same expressions to the same players.
export function dealFaces(seed,count){
 const available=Array.from({length:faceCount},(_,i)=>i)
 return Array.from({length:count},()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return available.splice(Math.floor(seed/4294967296*available.length),1)[0]
 })
}

export function playerIcon(id){
 return '<span class="playerIcon" aria-hidden="true">'+face(id)+'</span>'
}
