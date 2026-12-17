// Nautical travel poster and a compass rose on repeating scalloped waves.
import {repeat,at,pair,path,dot,text,image,plate} from './plates.mjs'
const sea='#064666',deep='#062943',foam='#fff7de',blue='#0a95a5',red='#ec493a'
const ring=dot(0,0,166,foam,deep,9)+repeat(8,i=>at(0,0,path('M-24-136L-29-162Q0-166 29-162L24-136Z',red),i*45))
 +dot(0,0,135,deep,sea,3)+dot(0,0,123,'none',foam,2)
const compass=repeat(16,i=>at(0,0,path('M0-124V-109','none',foam,3),i*22.5))
 +repeat(8,i=>at(0,0,path('M0-116L23 0H-23Z',foam)+path('M0-116L23 0H0Z',i%2?blue:red),i*45,i%2?.73:1))
 +dot(0,0,23,deep,foam,4)+dot(0,0,10,red)
const waves=repeat(9,i=>at(0,11+i*21,repeat(10,j=>at(60*j-20,0,path('M-30 0Q0-32 30 0','none',blue,5)))))
const anchor=dot(0,-45,13,'none',foam,9)+path('M0-32V49M-32-20H32M-50 13Q0 86 50 13','none',foam,11)
 +path('M-62 0L-55 34L-29 10Z M62 0L55 34L29 10Z',foam)
export function option(){
 const front=plate(foam,`
 <defs><clipPath id="pkg8port">${dot(250,271,177,foam)}</clipPath></defs>
 ${path('M0 0H500V119H0Z M0 152H500V173H0Z M0 190H500V200H0Z',sea)}
 ${path('M0 130H500V141H0Z',red)}
 ${at(250,271,ring,0,1.31)}
 <g clip-path="url(#pkg8port)">${image(14,42,24,416)}</g>
 ${path('M0 496L189 483H311L500 496V700H0Z',deep)}
 ${path('M0 491L188 478H312L500 491','none',red,8)}
 ${dot(250,480,49,red,foam,7)}${at(250,480,anchor,0,.57)}
 ${text('DES DREAM TEAM',250,618,87,444,foam,'DesTitle')}
 ${text('2–6 PLAYERS   •   72 CARDS',250,668,24,234,foam)}
 ${path('M25 658H109M391 658H475','none',red,5)}`)
 const back=plate(sea,`
 ${pair(waves+at(250,98,anchor,0,.85)+path('M36 348H464V370H36Z',foam))}
 ${path('M0 350L250 166L500 350L250 534Z',deep,foam,5)}
 ${at(250,350,ring+compass,0,1.11)}
 ${path('M16 16H484V684H16Z','none',deep,15)}${path('M23 23H477V677H23Z','none',foam,4)}`)
 const spine=plate(deep,at(105,350,path('M-350-81H350M-350 81H350','none',red,13)+at(-263,0,anchor,-90,.78)+text('DES DREAM TEAM',63,37,95,486,foam,'DesTitle'),90),210)
 return {name:'Ocean Passage',front,spine,back,color:deep}
}
