// Two identical fans meet at the hub. Everything off-axis is repeated by a
// half-turn, including the little scratches of light at the edge of the frame.
import {at, dot, pair, path, plate, repeat, spark} from './plates.mjs?v=21'

export function starBack(){
 const ink='#041328',blue='#0a2950',ocean='#0e4975',sea='#048fb5'
 const cyan='#26e5ff',light='#a0f4ff',cream='#fff1cc',red='#fa3433',wine='#ad172b'
 const rect=(x,y,w,h,r,fill,stroke='none',width=0)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
 const ray=(angle,r,l,w,c)=>at(250,350,path(`M0 -${r}L${-w} -${l}H${w}Z`,c),angle)
 const facet=(edge,left,right)=>repeat(5,i=>at(0,0,
  path('M0 0L0-50 12-16Z',left)+path('M0 0L0-50 -12-16Z',right),72*i,edge/50))
 const border=rect(13,13,474,674,29,'none',sea,2)+rect(21,21,458,658,23,'none',cyan,3)
 const sky=pair(path('M0 208L350 0H500L0 366Z',ocean))+
  pair(path('M0 384L500 0V37Z',sea))+
  pair(repeat(10,i=>ray(-45+i*9,153,588,i%3===0?18:4,ocean)))+
  pair(path('M0 215L207 33 0 171Z',red)+path('M0 164L210 28 0 132Z',wine)+
  path('M0 128L174 38 0 111Z',cream)+path('M0 218L127 125 0 244Z',cyan)+
  path('M300 150L500 26V63Z',cyan)+path('M380 123L500 75V86Z',light)+
  path('M470 265L500 224V307L387 427Z',red)
 )
 const stars=pair(
  spark(91,276,13,light)+spark(405,168,16,cream)+spark(332,67,9,cyan)+
  spark(64,334,7,cream)+spark(389,82,6,cream)+spark(183,92,9,cream)+
  repeat(4,i=>dot(125+i*19,169-i*13,2.8-i*.42,cyan))+
  repeat(5,i=>dot(372+i*18,216-i*8,2+i*.18,cream))
 )
 function card(angle,y,main){
  const bg=main?red:cyan,shade=main?wine:sea,lit=main?cream:light
  const star=main?cream:ink
  return at(250,350,at(0,y,
   rect(-72,0,144,202,14,ink,ink,12)+
   rect(-72,0,144,202,14,bg,cream,5)+
   path('M-69 170L69 62V187Q69 199 57 199H-57Q-69 199-69 187Z',shade)+
   path('M-68 148L62 20 -68 119Z',shade)+
   rect(-61,11,122,180,7,'none',ink,2.5)+
   path('M-52 46V25Q-52 20-47 20H-21L-43 27Z M52 46V25Q52 20 47 20H21L43 27Z',lit)+
   at(Math.sign(angle)*10,main?74:54,path('M0-49 13-16 48-15 20 7 30 42 0 21-30 42-20 7-48-15-13-16Z',star,ink,6)+
    facet(46,star,main?'#ffbf47':blue),0,main?1:.76)+
   path('M-46 138L0 123 46 138 0 132Z',lit)
  ),angle)
 }
 const hands=pair(card(-42,-227,false))+pair(card(42,-227,false))+pair(card(0,-245,true))
 const frame=pair(
  path('M30 83V45Q30 30 45 30H96L82 42H48Q42 42 42 48V71Z',cream)+
  path('M404 30H455Q470 30 470 45V83L458 71V48Q458 42 452 42H418Z',cream)+
  path('M109 30H195L204 36H104Z M391 30H305L296 36H396Z',cyan)+
  path('M203 14H297L279 34 250 54 221 34Z',ink)+
  path('M211 20H289L275 33 250 47 225 33Z',red)+
  path('M228 20H272L250 34Z',cream)+
  path('M29 250V450L54 350Z',ink)+
  path('M30 280V420L43 350Z',cyan)+spark(34,350,10,cream)
 )
 const orbit=pair(
  path('M50 405C97 311 310 234 422 274C359 250 157 319 50 405Z',cream,ink,5)+
  path('M66 352C110 313 163 280 235 265C179 285 122 313 66 352Z',cyan)
 )
 const hub=at(250,350,
  dot(0,0,79,ink)+dot(0,0,70,red,cream,5)+dot(0,0,58,ink)+
  repeat(6,i=>at(0,0,path('M0-54L16-27 0 0-16-27Z',cream)+path('M0-54L16-27 0 0Z',cyan),i*60))
 )
 const art=at(250,350,at(-250,-350,hands+orbit+hub),-9)
 // The outside stroke masks the cut edges without reusable SVG IDs.
 const trim=rect(0,0,500,700,44,'none',ink,46)
 return plate(ink,rect(13,13,474,674,29,blue)+sky+stars+art+trim+border+frame)
}
