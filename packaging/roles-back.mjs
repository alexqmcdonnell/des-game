import {icon} from '../icons.mjs'
import {at,pair,path,repeat} from './plates.mjs'

const ink='#071931', blue='#103154', ivory='#fff3d5', cyan='#64e8ef', coral='#ff644b'

// Read two rows from either short edge. The ornaments and checkerboard
// repeat on a half turn, but each of the sixteen role symbols appears once.
const order=[
  3, 2,15, 9,
 11,14,10, 7,
  8,13,12, 5,
  0, 6, 4, 1
]

function mark(id,color){
 const shape=icon(id).match(/<path[^>]+\/>/)[0]
 return `<g transform="scale(3.125) translate(-12 -12)" fill="none" stroke="${color}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${shape}</g>`
}

export function rolesBack(){
 // The curves meet at their tips. The gaps form a second grid of stars.
 const tile=path('M0 -70C12 -45 50 -52 50 0C50 52 12 45 0 70C-12 45 -50 52 -50 0C-50 -52 -12 -45 0 -70Z',blue)
 const symbols=order.map((id,i)=>{
  const row=Math.floor(i/4),col=i%4
  const color=(row+col)%2?cyan:ivory
  return at(100+100*col,140+140*row,tile+mark(id,color),row>=2?180:0)
 }).join('')
 const stars=repeat(5,r=>repeat(5,c=>{
  const x=[59,150,250,350,441][c],y=[73,210,350,490,627][r]
  return at(x,y,path('M0 -11Q2 -2 9 0Q2 2 0 11Q-2 2 -9 0Q-2 -2 0 -11Z',r===0||r===4?cyan:coral))
 }))
 const trim=pair(
  path('M39 132V55Q39 39 55 39H223L207 45H55Q45 45 45 55V116Z M461 132V55Q461 39 445 39H277L293 45H445Q455 45 455 55V116Z',coral)+
  path('M223 43L239 40H261L277 43L261 46H239Z M39 168L43 184V300L39 316Z M461 168L457 184V300L461 316Z',cyan)
 )
 // At 200 design units per inch the outer keyline clears the cut by 0.154".
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700" width="100%" height="100%">
  <rect width="500" height="700" rx="27" fill="${ink}"/>
  <rect x="32" y="32" width="436" height="636" rx="23" fill="none" stroke="${ivory}" stroke-width="2.4"/>
  ${trim}${symbols}${stars}
 </svg>`
}
