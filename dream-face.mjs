// All card lettering, emblems and frames stay separate from the art.
import {icon} from './icons.mjs?v=18'
import {baseId} from './lineup-cards.mjs?v=23.3'
export function dreamArt(id){
 const path='dream/'+baseId(id)+'.webp'
 return window.artURL?.(path)??path+(baseId(id)===8?'?v=23.2':'?v=23')
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function dreamFace(c,points=c.stars){
 const art=baseId(c.id)
 const rule=esc(c.condition).replace(/ (\([^()]+\))$/, ' <small>$1</small>')
 const title=esc(c.name.slice(0,-4))+'<small> Des</small>'
 return `<div class="fullArt art${art}" style="--tone:${c.color}">
    <img class="portrait" src="${dreamArt(c.id)}" alt="" draggable="false">
    <div class="topline"><span>${title}</span><b>${points}<svg viewBox="0 0 24 24" aria-label="stars"><path fill="currentColor" d="m12 1 3.4 7.2 7.8 1.1-5.6 5.5 1.3 7.8-6.9-3.7-6.9 3.7 1.3-7.8L.8 9.3l7.8-1.1z"/></svg></b></div>
    ${c.height>1?`<span class="chefCount" aria-label="${c.height} Chefs">×${c.height}</span>`:''}
    <div class="ability"><b>${icon(art)}${esc(c.power)}</b><span>${rule}</span></div>
   </div>`
}
