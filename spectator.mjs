// Only a bystander sees the public Rally in the ticker. The challenger
// stays on the left even while the rival chooses or claims the prize.
export function spectator(q,{turn,log}){
 if(q?.c!==8||!(q.i>0&&q.j>0)||turn!==q.i&&turn!==q.j)return null
 const finished=q.type==='target'
 if(!finished&&q.type!=='rps')return null
 const rival=turn===q.i?q.j:q.i
 if(finished&&(!log[0]?.rally||log[0].i!==q.i))return null
 // Never search back to a previous Rally or read either pending throw.
 const event=log[finished?1:0]
 const point=event?.i===turn&&event.point?.opponent===rival?event.point:null
 if(finished&&!point)return null
 return {seats:[turn,rival],wins:point?.wins??[0,0],throws:point?.throws,
  winner:finished?q.i:null}
}
