// A supper-club marquee. The back is two coupe glasses under a fan of brass ribs.
import {repeat,at,pair,path,dot,spark,text,image,plate} from './plates.mjs'
const plum='#32102d',ruby='#801641',brass='#efb858',light='#ffedb6',pink='#ff725f'
const fan=(r,color)=>repeat(13,i=>at(0,0,path(`M0 0V-${r}`,'none',color,i%3?2:5),i*10-60))
const corner=path('M20 155V20H155L112 38H38V112Z',brass)+path('M49 104V49H104L75 61H61V75Z',light)+spark(83,83,20,brass)
const corners=pair(corner+'<g transform="translate(500 0) scale(-1 1)">'+corner+'</g>')
const glass=path('M-116 0H116Q91 83 0 83T-116 0Z',plum,light,6)
 +path('M-95 19H95Q65 70 0 70T-95 19Z',pink)
 +path('M0 84V139M-59 155Q0 129 59 155Z',brass,light,6)
 +path('M-70 50L79-90','none',light,5)+dot(-33,15,21,ruby,light,4)+dot(1,-17,21,ruby,light,4)+dot(-39,9,5,light)+dot(-5,-23,5,light)
 +spark(-94,-33,18,light)+spark(35,-84,12,light)
const arc='M62 473V243A188 188 0 0 1 438 243V473Z'
export function option(){
 const front=plate(plum,`
 <defs><clipPath id="pkg7arch">${path(arc,'white')}</clipPath></defs>
 ${at(250,350,fan(386,brass))}${path(arc,plum,brass,22)}${path(arc,plum,plum,13)}${path(arc,plum,light,5)}
 <g clip-path="url(#pkg7arch)">${image(11,39,27,422)}</g>
 ${path('M35 457H465V605L250 666L35 605Z',ruby,brass,4)}
 ${path('M45 466H455V598L250 654L45 598Z',plum,brass,2)}
 ${text('D E S',250,518,50,115,brass,'serif')}
 ${text('DREAM TEAM',250,586,71,381,light,'serif')}
 ${[-1,1].map(k=>spark(250+k*87,501,16,brass)+spark(250+k*115,501,7,light)).join('')}
 ${text('2–6 PLAYERS',250,616,19,137,brass)}${corners}`)
 const scene=at(250,190,fan(158,brass)+glass,0,.9)
 const back=plate(plum,`
 ${repeat(15,i=>path(`M${40+i*30} 31V669`,'none',ruby,1.7))}
 ${path('M250 20L475 215V485L250 680L25 485V215Z',ruby,brass,3)}
 ${path('M250 36L461 220V480L250 664L39 480V220Z',plum,light,2)}
 ${pair(scene+spark(91,249,21,brass)+spark(409,249,21,brass)+path('M54 344L147 251L213 317','none',brass,3))}
 ${path('M49 350H451','none',brass,2)}${spark(250,350,17,light)}${corners}`)
 const spine=plate(plum,at(105,350,
  path('M-322-72H322V72H-322Z','none',brass,3)+text('DES DREAM TEAM',0,23,71,519,light,'serif')+spark(-290,0,16,brass)+spark(290,0,16,brass),90),210)
 return {name:'Velvet Lounge',front,spine,back,color:plum}
}
