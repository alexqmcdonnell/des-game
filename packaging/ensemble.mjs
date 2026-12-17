import {starBack} from './starback.mjs'
import {heistBack} from './heistback.mjs'
import {sunsetBack} from './sunsetback.mjs'
import {plate,text} from './plates.mjs'
export const editions=['premiere','heist','sunset','orbit','expedition','rush','smash','encore','impact','midnight','breakfast']
export const names=[['Des of','All Trades'],['Six of','Des'],['Des','Assemble!'],['The Des','Draft'],['All Hands','on Des'],['Des vs.','Des'],['Too Many','Deses'],['Des to','Impress'],['The Des','Dimension'],['Des','Dream Team'],['Six Degrees','of Des'],['The Many','Hats of Des'],['Des Does','It All'],['Des for','Hire'],['Odd Jobs','with Des'],['The Many','Lives of Des'],['A Des for','Every Occasion']]
export const reverses={premiere:starBack,heist:heistBack,sunset:sunsetBack}
export const matches=['premiere','heist','sunset','premiere','sunset','heist','premiere','premiere','heist','heist','sunset']
export const back=slug=>reverses[matches[editions.indexOf(slug)]]()
const colors=['#70eaff','#ff4b35','#ffc348','#9af7ff','#50efbd','#ff9e41','#ceff40','#ff88ca','#77dbff','#ffc568','#ffcf7d']
const inks=['#041530','#130f15','#023c45','#1c0935','#013425','#091432','#06236c','#1e1144','#071a45','#051332','#620f21']
export function front(slug,index=0){
 const i=editions.indexOf(slug),ink=inks[i],tint=colors[i]
 const [a,b]=names[index],y=slug==='sunset'?28:slug==='impact'?566:544
 const w=Math.min(409,Math.max(184,49*a.length)),l=(462-w)/2
 const line=(s,h,baseline,width,color)=>text(s,250,baseline,h,width,color,'Bungee')
 const logo=line(a,85,63,w,'#fff9e9')+line(b,68,127,Math.min(440,Math.max(222,b.length*49)),tint)
 const wing='<path d="M28 20H'+l+'v10H46zM48 39H'+l+'v10H66z" fill="'+tint+'" stroke="'+ink+'" stroke-width="4" paint-order="stroke"/>'
 return plate(ink,'<image href="packaging/posters/'+slug+'.webp" width="500" height="700" preserveAspectRatio="xMidYMid slice"/><g transform="translate(0 '+y+') scale(1 '+(slug==='impact' ? .83 : 1)+')">'+(w<310?wing+'<g transform="translate(500 0) scale(-1 1)">'+wing+'</g>':'')+'<g transform="translate(0 6)" stroke="'+ink+'" stroke-width="16">'+logo+'</g><g paint-order="stroke fill" stroke="'+ink+'" stroke-width="12">'+logo+'</g></g>')
}
export function spine(slug,index=0){
 const i=editions.indexOf(slug)
 if(slug==='premiere')return '<svg viewBox="0 0 92 700"><rect width="92" height="700" fill="'+inks[i]+'"/><g transform="translate(46 350) rotate(-90)">'+text(names[index].join(' '),0,17,52,604,'#fff7e1','Bungee')+'</g></svg>'
 return '<svg viewBox="0 0 92 700"><rect width="92" height="700" fill="'+inks[i]+'"/><g transform="translate(46 350) rotate(-90)">'+text(names[index].join(' '),0,17,52,491,'#fff7e1','Bungee')+text('★',-297,17,49,47,colors[i],'sans-serif')+text('★',297,17,49,47,colors[i],'sans-serif')+'</g></svg>'
}
