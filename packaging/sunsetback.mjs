// Mirrored adventure title, hand-lettered DES, six stars around a compass sun.
import {at,pair,path,dot,spark,text,repeat,plate} from './plates.mjs'
const ink='#032f38',sea='#056467',aqua='#0b9992',mint='#62d8be'
const gold='#ffbe41',lemon='#ffe58a',cream='#fff5d6',coral='#ff7563',orange='#ff671c',red='#c33536'
const word='M-111-88H-75Q-44-88-44-61V-28Q-44 0-76 0H-111Z M-85-67V-21H-80Q-70-21-70-31V-57Q-70-67-80-67Z M-37-88H27V-67H-11V-55H19V-35H-11V-21H27V0H-37Z M104-88L99-67H65Q59-67 59-62Q59-59 65-57L89-49Q106-43 106-26Q106 0 81 0H30L35-21H73Q80-21 80-26Q80-30 74-32L49-40Q33-45 33-63Q33-88 60-88Z'
const title=(fill,stroke,w)=>path(word,fill,stroke,w)
const wings=repeat(3,i=>at(0,-78+i*23,
  path('M-215 0H-105V17H-192Z M183 0H101V17H160Z',[gold,orange,coral][i]),0,1-i*.046))
const logo=`<g transform="translate(246 146) skewY(-5) skewX(-12)" fill-rule="evenodd">
 ${wings}
 ${at(-3,9,title(red,ink,15))}${title(cream,ink,12)}
 ${at(-2,7,title(orange,orange,1))}${at(-1,4,title(gold,gold,1))}${title(cream,cream,1)}
 ${path('M-192 14H183L164 77H-175Z',red,ink,9)}
 ${path('M-192 14H183L164 72H-175Z',gold)}
 ${path('M-186 18H176L160 67H-171Z',ink)}
 ${text('OF ALL TRADES',-5,60,42,310,cream,'DesTitle')}
</g>`
const ribbons=repeat(5,i=>at(0,i*18,path('M-8 198L190 367L206 364L-8 182Z',[coral,orange,gold,cream,aqua][i])))
const glow=repeat(32,i=>at(250,350,path('M-10-448L0-92L10-448Z',sea),i*11.25))
const half=ribbons+logo+spark(101,159,10,cream)+spark(386,59,11,cream)
 +spark(81,62,5,gold)+spark(416,207,6,lemon)
 +spark(414,267,12,mint)+spark(75,389,14,cream)+spark(107,371,5,gold)
const star='M0-15L4-5L15-5L6 2L9 13L0 7L-9 13L-6 2L-15-5L-4-5Z'
const emblem=dot(0,0,125,ink,ink,10)+dot(0,0,121,ink,orange,5)
 +dot(0,0,114,ink,gold,2)
 +repeat(6,i=>at(0,0,at(0,-95,path(star,cream))+repeat(5,j=>at(0,0,dot(0,-96,j===2?3.8:2.1,gold),20+j*5)),i*60))
 +dot(0,0,75,red,coral,4)
 +repeat(36,i=>at(0,0,path('M-5-73L0-32L5-73Z',orange),10*i))
 +dot(0,0,55,orange)+dot(0,0,44,gold)
 +repeat(8,i=>at(0,0,path('M-13-21L0-68L13-21Z',cream)+path('M0-22L0-68L13-21Z',lemon),45*i))
 +dot(0,0,25,cream)+spark(0,0,21,ink)
const rim=path('M20 30L30 20H470L480 30V670L470 680H30L20 670Z','none',mint,2)
 +pair(path('M20 84V31L31 20H84 M416 20H469L480 31V84','none',cream,4))
export function sunsetBack(){
 return plate(ink,glow+pair(half)+at(250,350,emblem)+rim)
}
