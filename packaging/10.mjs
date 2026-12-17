// Cut-paper peaks, a climbing sun and a border inspired by national park patches.
import {repeat,at,pair,path,dot,text,image,plate} from './plates.mjs'
const pine='#0c3e35',moss='#49805f',sand='#ffefca',red='#db472a',peach='#ff9751',gold='#ffd261'
const fir=path('M0-120L-17-78H-8L-27-51H-15L-37-21H-7V0H7V-21H37L15-51H27L8-78H17Z',pine)
const hills=path('M0 0H500V350H0Z',gold)
 +dot(250,152,114,peach)+dot(250,152,88,red)+dot(250,152,64,sand)
 +path('M0 164L75 96L165 194L251 116L372 206L473 117L500 134V350H0Z',red)
 +path('M0 246L85 166L137 197L235 92L327 178L373 129L500 251V352H0Z',moss)
 +path('M153 180L235 91L306 159L250 136L236 160L214 135Z M346 159L373 129L434 189L374 152L369 169Z',sand)
 +path('M0 205Q95 175 250 268Q402 182 500 212V350H0Z',pine)
 +path('M248 233Q352 249 260 269T392 350H128Q77 316 229 286T248 233Z',sand)
 +repeat(9,i=>at(i*58+16,245+12*Math.sin(i),fir,0,.38+.4*Math.cos(i+1)**2))
 +at(55,304,fir,0,1.55)+at(445,310,fir,0,1.75)
const border=path('M26 26H474V674H26Z','none',pine,45)+path('M28 28H472V672H28Z','none',sand,4)
export function option(){
 const front=plate(pine,`
 ${image(15,0,17,500)}
 ${path('M0 435L250 475L500 435V700H0Z',pine)}
 ${path('M0 441L250 481L500 441','none',gold,23)}
 ${path('M0 429L250 469L500 429','none',red,12)}
 ${border}
 ${path('M38 38H462V74L250 93L38 74Z',pine)}
 ${text('2–6 PLAYERS     •     72 CARDS',250,67,21,240,sand)}
 ${path('M61 527H166M334 527H439','none',peach,5)}
 ${text('D E S',250,552,58,127,gold,'DesTitle')}
 ${text('DREAM TEAM',250,645,94,382,sand,'DesTitle')}`)
 const back=plate(pine,pair(hills)
  +path('M115 350L250 271L385 350L250 429Z',pine,sand,7)
  +path('M135 350L250 285L365 350L250 415Z','none',gold,3)
  +pair(path('M183 350L250 301L317 350L250 327Z',peach))
  +dot(250,350,14,sand)+border)
 const spine=plate(pine,at(105,350,text('DES DREAM TEAM',0,35,85,534,sand,'DesTitle')
  +path('M-321-63H321M-321 63H321','none',peach,7)+dot(-305,0,17,gold)+dot(305,0,17,gold),90),210)
 return {name:'Summit Trail',front,spine,back,color:pine}
}
