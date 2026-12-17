// Hard-court graphics with twin perforated pickleballs and flared speed lines.
import {repeat,at,pair,path,dot,text,image,plate} from './plates.mjs'
const ink='#10153a',lime='#ddff18',blue='#2852ff',cyan='#83f3ef',white='#fffef4'
const ball=dot(0,0,116,lime,ink,10)+dot(-15,-16,84,'none',white,3)
 +repeat(10,i=>at(0,0,'<ellipse cy="-91" rx="17" ry="10" fill="'+ink+'"/>',i*36+6))
 +repeat(5,i=>at(0,0,dot(0,-51,15,ink),i*72+13))+dot(0,0,17,ink)
const speed=repeat(9,i=>path(`M${i*37-45} 0h20l-136 175h-20Z`,lime))
const rally=path('M-75 350L234 0H514L219 350Z',blue)
 +path('M189 325L410 35M55 339L279 35H482','none',cyan,5)
 +at(0,0,speed,0,.68)
 +at(230,209,ball,-11,1.19)+at(428,81,ball,25,.29)
 +path('M-12 226L136 174L-12 197Z M-9 278L202 220L-9 251Z M-2 310L93 283L-2 299Z',white)
export function option(){
 const front=plate(ink,`
 ${image(8,0,0,500)}
 ${path('M0 0H500V48L0 135Z',ink)}
 ${at(0,0,speed,0,.46)}
 ${path('M0 490L500 395V700H0Z',lime)}
 ${path('M0 501L500 406V561L0 656Z',ink)}
 <g transform="translate(243 533) skewY(-10.75) skewX(-11)">

 ${text('DES DREAM TEAM',0,39,92,419,white,'DesTitle')}
 </g>
 ${at(407,617,ball,-10,.43)}${at(13,663,text('2–6 PLAYERS    •    72 CARDS',148,24,27,254,ink),-10.75)}`)
 const back=plate(ink,`
 ${pair(rally)}
 ${path('M0 366L500 274V334L0 426Z',lime,ink,8)}
 ${pair(path('M13 371L119 351L69 385Z M103 372L217 338L190 365Z',ink))}
 ${dot(250,350,26,ink)}${dot(250,350,17,lime)+repeat(6,i=>at(250,350,dot(0,10,3,ink),i*60))+dot(250,350,3,ink)}`)
 const spine=plate(blue,at(105,350,path('M-400-40L400-125V41L-400 125Z',ink)
  +text('DES DREAM TEAM',0,30,82,576,lime,'DesTitle'),90),210)
 return {name:'Court Speed',front,spine,back,color:ink}
}
