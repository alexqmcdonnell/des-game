import {cards,targets,names} from './engine.mjs'

// All policies see only the acting hand, the public table and legal choices.
function best(options,score){
 let pick,top=-Infinity
 for(const x of options){
  const v=score(x)
  if(v>top){pick=x;top=v}
 }
 return pick
}
function attackOptions(g,i,c){
 // Curling is already in the collection when selecting a victim.
 return targets(g,i,c,g.rows[i].length).filter(o=>c!==10||o.x!==10)
}
export function choose(g,q,style='balance'){
 const {i,type,options}=q,h=g.hands[i],r=g.rows[i],n=r.length
 if(style==='random')return options[Math.floor(g.rand()*options.length)]
 const pressure=style==='attack'?1.55:style==='race'?.55:1
 const fresh=x=>!r.includes(x)
 const threat=j=>g.rows[j].length
 const common=h.some(x=>!cards[x].tier&&fresh(x))
 const value=x=>{
  let worth=[4,1,3,common?10:5,6,7,2,4,4,2,2,2][x]
  if(!cards[x].tier&&h.includes(3))worth+=3
  return worth+(fresh(x)?11:0)
 }
 if(type==='attack'){
  const card=r.at(-1)
  return best(options,({j,x})=>{
   // Break ties toward the rival with opening seat advantage. Avoid bouncing a double play.
   const priority=threat(j)*5-j*.2+(threat(j)===5?12:0)
   const risk=card===8&&x===3?11:0
   return priority-risk-(g.shield[j]?50:0)+(card===10&&!h.includes(x)?2:0)
  })
 }
 if(type==='offer'){
  // Offer the tray to a trailing rival who already owns our best prospect.
  const wanted=best(g.tray,x=>value(x)-(h.includes(x)?10:0))
  return best(options,j=>-threat(j)*3+(g.rows[j].includes(wanted)?4:0))
 }
 if(type==='discard')return best(options,x=>-value(x)+(h.indexOf(x)!==h.lastIndexOf(x)?22:0))
 if(['inspect','revive','drink'].includes(type)){
  return best(options,x=>value(x)-(h.includes(x)?12:0)+(type==='inspect'&&x===3?4:0))
 }
 const junk=h.length-new Set(h.filter(fresh)).size
 return best(options,c=>{
  let gain=+fresh(c),extra=0
  if(c===3){if(common)gain++;else extra=-5}
  if([4,8,10].includes(c)){
   const opts=attackOptions(g,i,c).filter(a=>!g.shield[a.j])
   if(opts.length){
    if(c===10)gain++
    const lead=Math.max(...opts.map(a=>threat(a.j)))
    extra=pressure*(lead*1.15+(c===4?.9:0)+(lead===5?2:0))
   }else extra=-2
  }
  if(c===5)extra=(style==='guard'?8:style==='race'?3:4)+n-(g.shield[i]?7:0)
  if(c===0)extra=g.trash.some(x=>[3,5].includes(x)&&!h.includes(x)&&fresh(x))?6:0
  if(c===9&&!n)extra=3
  if(c===1)extra=junk*2-6
  if(c===11)extra=1
  if(c===2||c===6)extra=1+junk
  if(c===7)extra=pressure*g.rows.filter(a=>a.length>=4).length
  if(n+gain>=6)return 100+gain
  return gain*(style==='race'?18:10)+extra
 })
}
export function talk(g,q,a,multi=false){
 const {type,i}=q,r=g.rows[i],h=g.hands[i]
 const who=j=>j?names[j]:multi?'Host':'you'
 if(type==='inspect')return 'I’ll take this one off your hands.'
 if(type==='offer')return (a||multi?who(a)+' gets':'You get')+' first pick. I keep two and draw one.'
 if(type==='drink')return 'I’ll take '+cards[a].name+' for my hand.'
 if(type==='attack'){
  if(g.shield[a.j])return 'I’ll knock out that shield.'
  const name=who(a.j)
  switch(r.at(-1)){
   case 4:return 'I’ll take a Des away from '+name+'.'
   case 7:return 'I’ll check what '+name+(a.j||multi?' has':' have')+' planned.'
   case 8:return 'Back to '+name+'! That buys me time.'
   case 10:return 'I’ll steal '+cards[a.x].name+' to catch up.'
  }
 }
 if(type==='revive')return 'I want '+cards[a].name+' back in play.'
 if(type==='bonus')return 'And '+cards[a].name+' rides for free!'
 if(r.length===5&&!r.includes(a))return 'That’s my sixth type!'
 if([4,7,8,10].includes(a)&&!attackOptions(g,i,a).length)return 'No target. I’ll draw two instead.'
 if(a===0&&!g.trash.length)return 'Empty discard pile. I draw two!'
 if(a===3&&!h.some(c=>!cards[c].tier))return 'No bonus, but Disney still counts.'
 return ['Let’s see what you threw away.','Time to trade in this hand.','Buying in bulk for more choices.','I’m going for a double play!','Time to cut a team down.','I want cover for my next turn.','Come on, common! Two more draws.','Let’s shake up someone’s hand.','Sending the latest one back!',r.length?'Two more cards, please!':'Dinner first means four draws!','I’m looking for a steal.','Drinks on me. I keep two!'][a]
}
