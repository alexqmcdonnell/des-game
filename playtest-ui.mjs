export const $=s=>document.querySelector(s)
export const num=n=>n.toLocaleString('en-US')
export const pct=n=>n.toFixed(1)+'%'
export const pp=n=>(n>0?'+':'')+n.toFixed(1)+' pp'
export const star=n=>n.toFixed(2)+'★'
export const art=(id,name='')=>`<img class="art" src="dream/web/large/${id}.webp" alt="${name}" title="${name}" loading="lazy">`
export const row=(title,val)=>`<div class="row"><span>${title}</span><strong>${val}</strong></div>`
export const stat=(val,label)=>`<div class="stat"><strong>${val}</strong><small>${label}</small></div>`
export const title=(a,b,c='')=>`<div class="title"><div><div class="eyebrow">${a}</div><h2>${b}</h2></div>${c}</div>`
export function bar(x,max,marker=null,signed=false){
 const at=v=>signed?50+50*v/max:100*v/max
 const neg=x<0
 return `<span class="track" aria-hidden="true"><i class="${neg?'neg':''}" style="left:${at(Math.min(0,x))}%;width:${Math.abs(at(x)-at(0))}%"></i>${marker==null?'':`<b style="left:${at(marker)}%"></b>`}</span>`
}
export const metric=(name,x,max,val,marker=null,signed=false)=>`<div class="metric"><span>${name}</span>${bar(x,max,marker,signed)}<strong>${val}</strong></div>`
export function setup(draw){
 const f=$('#filters')
 f.innerHTML=['all',2,3,4,5,6].map(n=>`<button data-size="${n}" aria-label="${n==='all'?'All sizes':n+' players'}">${n==='all'?'All sizes':n}</button>`).join('')+'<small style="color:#c8d9e8">players</small>'
 const select=n=>{
  const anchor=[...document.querySelectorAll('main section')].find(s=>s.getBoundingClientRect().bottom>90)
  const offset=anchor?.getBoundingClientRect().top
  for(const b of f.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.size===n)
  draw(n)
  if(anchor?.id&&scrollY>100)scrollBy(0,document.getElementById(anchor.id).getBoundingClientRect().top-offset)
 }
 f.onclick=e=>{if(e.target.dataset.size)select(e.target.dataset.size)}
 select('all')
}
