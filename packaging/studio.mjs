import {editions,names,front,spine,reverses,matches} from './ensemble.mjs?v=23.2'
const $=selector=>document.querySelector(selector)
const number=i=>String(i+1).padStart(2,'0')
const pretty=slug=>slug[0].toUpperCase()+slug.slice(1)
const params=new URLSearchParams(location.search)
let i=Math.max(0,editions.indexOf(params.get('box')))
let rear=params.get('side')==='rear'
const panel=side=>'<img src="design/lineup/premiere-'+side+'.png?v=24" alt="">'
let chosen=Object.hasOwn(reverses,params.get('back'))?params.get('back'):null
const title=$('#title')
for(const index of [0,11,12,13,14,15,16,1,2,3,4,5,6,7,8,10,9])title.add(new Option(names[index].join(' '),index))
title.value=names[Number(params.get('title'))]?Number(params.get('title')):0
const reverseLabels={premiere:'Six stars',heist:'Double D',sunset:'Sunburst'}
$('.covers').innerHTML=editions.map((slug,n)=>'<button title="'+pretty(slug)+'" aria-label="'+pretty(slug)+'"><img src="packaging/posters/'+slug+'.webp" alt=""><span>'+number(n)+'</span></button>').join('')
$('.backs').innerHTML=Object.entries(reverses).map(([slug,fn])=>'<button title="'+reverseLabels[slug]+'" aria-label="'+reverseLabels[slug]+'">'+fn()+'</button>').join('')
function render(){
 const slug=editions[i],n=Number(title.value),reverse=chosen||matches[i]
 const premiere=slug==='premiere'&&n===0
 if(!premiere)rear=false
 $('.box-side').hidden=!premiere
 $('#show-front').setAttribute('aria-pressed',!rear)
 $('#show-rear').setAttribute('aria-pressed',rear)
 $('.wrap').setAttribute('aria-label',rear?'Enlarge box back':'Enlarge box front')
 $('.front').innerHTML=rear?panel('rear'):front(slug,n)
 $('.spine').innerHTML=premiere?panel(rear?'right':'left'):spine(slug,n)
 $('.reverse').innerHTML=reverses[reverse]()
 $('h1').innerHTML='<small>'+number(i)+' / '+editions.length+'</small>'+pretty(slug)
 document.querySelectorAll('.covers button').forEach((el,k)=>el.setAttribute('aria-pressed',i===k))
 document.querySelectorAll('.backs button').forEach((el,k)=>el.setAttribute('aria-pressed',reverse===Object.keys(reverses)[k]))
 const query=new URLSearchParams({box:slug,title:n})
 if(rear)query.set('side','rear')
 if(chosen)query.set('back',chosen)
 history.replaceState(null,'','?'+query)
 $('#link').textContent='Copy link'
}
function move(delta){i=(i+delta+editions.length)%editions.length;render()}
$('#prev').onclick=()=>move(-1)
$('#next').onclick=()=>move(1)
title.onchange=render
document.querySelectorAll('.covers button').forEach((b,k)=>b.onclick=()=>{i=k;render()})
document.querySelectorAll('.backs button').forEach((b,k)=>b.onclick=()=>{chosen=Object.keys(reverses)[k];render()})
$('#show-front').onclick=()=>{rear=false;render()}
$('#show-rear').onclick=()=>{rear=true;render()}
$('#reset').onclick=()=>{i=0;chosen=null;rear=false;title.value=0;render()}
$('#link').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('#link').textContent='Copied'}
 catch{window.prompt('Copy this link',location.href)}
}
const modal=$('dialog')
for(const cls of ['wrap','reverse'])$('.'+cls).onclick=()=>{
 $('#large').innerHTML=$(cls==='wrap'?'.front':'.reverse').innerHTML
 $('#large').style.borderRadius=cls==='wrap'?0:'5.4%'
 modal.showModal()
}
modal.onclick=()=>modal.close()
render()
