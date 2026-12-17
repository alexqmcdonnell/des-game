// All card lettering, emblems and frames stay separate from the art.
import {icon} from './icons.mjs?v=27'
import {baseId} from './lineup-cards.mjs?v=29'
export function dreamArt(id){
 const art=baseId(id),path='dream/'+art+'.webp'
 return window.artURL?.(path)??path+(art===11?'?v=27':'?v=24')
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function dreamFace(c,points=c.stars){
 const art=baseId(c.id)
 const rule=esc(c.condition).replace(/ (\([^()]+\))$/, ' <small>$1</small>')
 const title=esc(c.name.slice(0,-4))+'<small> Des</small>'
 // Keep the badge exact even on the smallest rival card. Fan up to three
 // paper edges within the existing hit area, leaving the board grid intact.
 const depth=Math.min(3,(c.height||1)-1)
 const layers=Array.from({length:depth},(_,k)=>
  `<span class="chefLayer" aria-hidden="true" style="--rise:${k};--depth:${depth}"></span>`).join('')
 return `${layers}<div class="fullArt art${art}" style="--tone:${c.color}${depth?`;--rise:${depth};--depth:${depth}`:''}">
    <img class="portrait" src="${dreamArt(c.id)}" alt="" draggable="false">
    <div class="topline"><span>${title}</span><b>${points}<svg viewBox="0 0 24 24" aria-label="stars"><path fill="currentColor" d="m12 1 3.4 7.2 7.8 1.1-5.6 5.5 1.3 7.8-6.9-3.7-6.9 3.7 1.3-7.8L.8 9.3l7.8-1.1z"/></svg></b></div>
    ${c.height>1?`<span class="chefCount" aria-label="${c.height} Chefs">${c.height}</span>`:''}
    <div class="ability"><b>${icon(art)}${esc(c.power)}</b><span>${rule}</span></div>
   </div>`
}
