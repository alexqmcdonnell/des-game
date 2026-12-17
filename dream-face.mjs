// All card lettering, emblems and frames stay separate from the art.
import {icon} from './icons.mjs?v=17'
export const dreamArt=id=>window.artURL?.('dream/'+id+'.webp')??'dream/'+id+'.webp?v=17'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function dreamFace(c){
 const title=esc(c.name.slice(0,-4))+'<small> Des</small>'
 return `<div class="fullArt art${c.id}" style="--tone:${c.color}">
    <img class="portrait" src="${dreamArt(c.id)}" alt="" draggable="false">
    <div class="topline"><i aria-hidden="true">${icon(c.id)}</i><span>${title}</span><b>${c.stars}<svg viewBox="0 0 24 24" aria-label="stars"><path fill="currentColor" d="m12 1 3.4 7.2 7.8 1.1-5.6 5.5 1.3 7.8-6.9-3.7-6.9 3.7 1.3-7.8L.8 9.3l7.8-1.1z"/></svg></b></div>
    <div class="ability"><b>${icon(c.id)}${esc(c.power)}</b><span>${esc(c.condition)}</span></div>
   </div>`
}
