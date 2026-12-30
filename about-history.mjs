import * as live from './lineup-cards.mjs'
import * as A from './archive/54797a7.mjs'
import * as B from './archive/d052212.mjs'
import * as C from './archive/d78d2a2.mjs'
import * as D from './archive/b14c4a0.mjs'
import data from './archive/log.mjs'
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)]
const history=data.map(l=>({id:l.slice(0,40),date:l.slice(41,51),text:l.slice(52)}))
const url=c=>'https://github.com/alexqmcdonnell/des-game/commit/'+c.id
const escape=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;')
for(const el of all('.sources')){
 for(const id of el.dataset.refs.split(' ')){
  const c=history.find(c=>c.id.startsWith(id))
  if(!c)continue
  const a=document.createElement('a')
  a.href=url(c)
  a.textContent=c.date+' · '+id+' · '+c.text+' ↗'
  el.append(a)
 }
}
let count=8
function search(){
 const list=history.filter(c=>(c.id+c.date+c.text).toLowerCase().includes($('search').value.trim().toLowerCase()))
 $('hits').innerHTML='<small>'+list.length+' commits</small>'+list.slice(0,count).map(c=>'<a href="'+url(c)+'"><small>'+c.date+'　'+c.id.slice(0,7)+'</small>'+escape(c.text)+' ↗</a>').join('')
 $('more').hidden=list.length<=count
}
$('search').oninput=()=>{count=8;search()};$('more').onclick=()=>{count+=25;search()};search()
const cards=live.cards,name=id=>cards[id].name.replace(' Des','')
function tile(id,points=cards[id].stars,copy=false){
 return '<div class="face"><img loading="lazy" src="dream/web/large/'+id+'.webp" alt="'+cards[id].name+'"><b>'+name(id)+'</b><strong>'+points+'★</strong>'+(copy?'<div>'+cards[id].power+'<span>'+cards[id].condition+'</span></div>':'')+'</div>'
}
function tabs(id,labels,fn,init=0){
 const el=$(id);el.innerHTML=labels.map(l=>'<button>'+l+'</button>').join('')
 const pick=i=>{[...el.children].forEach((b,k)=>b.setAttribute('aria-pressed',i===k));fn(i)}
 ;[...el.children].forEach((b,i)=>b.onclick=()=>pick(i));pick(init)
}
$('compare').innerHTML='<div class="tabs" id="who"></div><div id="then" class="exchange"></div>'
const oldtext=['Discard any one Des from a rival’s team.','Discard your whole hand. Draw 5.','Draw 3 cards.','Return a rival’s newest Des to their hand, unless it’s Pickleball.']
tabs('who',['Ref','DJ','Costco','Pickle'],i=>{
 const id=[4,1,2,8][i]
 $('then').innerHTML=tile(id)+'<div><small>Des Decisions</small><p>'+oldtext[i]+'</p><small>Family edition</small><p>'+cards[id].condition+'</p></div>'
})
let edition=0,layout,first
const start=[2,5,0,4,6,8],locations=['top left','top middle','top right','bottom left','bottom middle','bottom right']
const modules=[A,B,C,D]
function swap(row,a,b){const out=row.slice();out[a]=row[b];out[b]=row[a];return out}
function grid(){
 const m=modules[edition]
 $('total').textContent=m.score(layout)+'★'
 $('oldboard').innerHTML=layout.map((id,i)=>{
  const c=m.cards[id]
  return '<button style="--tone:'+c.color+'" aria-pressed="'+(first===i)+'"><strong>'+c.name.replace(' Des','')+' · '+c.stars+'★</strong><span>'+(c.suit||c.power)+'</span></button>'
 }).join('')
 $('explain').textContent=first==null?(m.links?m.links(layout)+' scoring links. ':'')+'Select a card to read its power.':m.cards[layout[first]].name+' · '+[m.cards[layout[first]].text,m.cards[layout[first]].condition].filter(Boolean).join(' ')
 $('prompt').textContent=first==null?'Tap any two to swap.':'Choose the other spot.'
 all('#oldboard button').forEach((b,i)=>b.onclick=()=>{if(first==null)first=i;else{layout=swap(layout,first,i);first=null}grid();$('oldboard').children[i].focus({preventScroll:true})})
}
$('undo').onclick=()=>{layout=start.slice();first=null;grid()}
layout=start.slice()
tabs('editions',['First grid','Positions','Family','Icons'],i=>{
 edition=i;first=null
 $('rule').textContent=['Different jobs in the same suit earn +2 per shared edge. Try moving Doctor to the other row.','Keep the links. Add individual preferences. Try Doctor in the middle with different suits on either side.','A shared deck replaces the shop. Personal bonuses now double the stars on a card.','No suits. Jockey scores per neighbour and Ref doubles adjacent athletes. Can you put them together?'][i]
 $('version').textContent=['10:36 pm','10:41 pm','10:47 pm','11:04 pm'][i]
 grid()
})
$('crop').innerHTML='<div id="costcoArt"></div><div><small>One portrait, three jobs</small><p id="frame"></p><div class="tabs" id="frames"></div></div>'
tabs('frames',['Art','Card','Team'],i=>{
 $('costcoArt').innerHTML=i?tile(2,1,i===1):'<img loading="lazy" src="dream/web/large/2.webp" alt="Costco portrait">'
 $('costcoArt').className=i===2?'tiny':''
 $('frame').textContent=['The full cart tells the story. Look how far down the frame it extends.','The rule panel sits over the bottom of the illustration. The face and cart still have to read above it.','On a team you need to recognize the picture, name and value in a fraction of the space.'][i]
})
function team(id,row,show=true){$(id).innerHTML=row.map((x,i)=>tile(live.baseId(x),show?live.localScore(row,i):cards[x].stars)).join('')}
let stack=1
function meal(){
 const row=[6,8,14,10,17,live.pancakeId(stack)]
 team('stackteam',row)
 $('stackscore').textContent=live.score(row)+'★'
 $('add').disabled=stack===4
 $('stackmath').textContent=stack+' × 2★ × 2 from Captain = '+4*stack+'★ for Chef. Concert stays at 6★.'+(stack===4?' That’s Dad’s winning team.':'')
}
$('add').onclick=()=>{stack++;meal()};$('clear').onclick=()=>{stack=1;meal()};meal()
const original=[8,4,6,14,10,2]
let best=original,choice=null
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const r=swap(original,i,j);if(live.score(r)>live.score(best))best=r}
function verdict(r){
 team('challenge',r);$('keep').disabled=true
 const better=live.score(best)>live.score(r)
 $('verdict').innerHTML='<b>'+live.score(r)+'★ · '+(better?'Better move available':'Perfect final move!')+'</b>'+(better?'<button id="better">Show best swap →</button>':'No other swap scores more.')
 if(better)$('better').onclick=()=>{team('challenge',best);$('verdict').textContent=live.score(best)+'★ · Swap '+original.filter((x,j)=>x!==best[j]).map(name).join(' and ')+'.'}
}
$('again').onclick=()=>{
 choice=null;$('keep').disabled=false
 $('verdict').textContent='Coach Des will check all 15 swaps and keeping the team.'
 $('challenge').innerHTML=original.map(id=>'<button aria-pressed="false">'+tile(id)+'</button>').join('')
 all('#challenge button').forEach((b,i)=>b.onclick=()=>{if(choice==null){choice=i;b.setAttribute('aria-pressed',true)}else if(i===choice){choice=null;b.setAttribute('aria-pressed',false)}else verdict(swap(original,choice,i))})
}
$('keep').onclick=()=>verdict(original);$('again').click()
tabs('seats',['Alex','Des','Spectator'],i=>{
 $('gift').innerHTML=i<2?tile(8):'<div class="giftBack">DES</div>'
 $('viewer').textContent=['You played Santa','You chose the gift','You’re watching'][i]
 $('event').textContent=['Des gave you Pickle Des.','You gave Pickle Des to Alex.','Des gave Alex a card.'][i]
})
