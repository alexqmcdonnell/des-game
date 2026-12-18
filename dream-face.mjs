// All card lettering, emblems and frames stay separate from the art.
import {icon} from './icons.mjs?v=43'
import {baseId} from './lineup-cards.mjs?v=55'
export function dreamArt(id,large=false){
 const art=baseId(id),path='dream/'+art+'.webp'
 if(typeof window!=='undefined'&&window.artURL)return window.artURL(path)
 // One cache key for all art. Bump it to force every browser to refetch,
 // e.g. after a broken or partial download was cached.
 const revision=art===12?'70':art===19?'60':art===18?'54':art===7?'53':art===9?'55':'43'
 const gallery=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-gallery')
 if(gallery&&!large)return 'dream/web/large/'+art+'.webp?v='+revision
 if(typeof document==='undefined'||!document.documentElement.hasAttribute('data-play'))return path+'?v='+revision
 return 'dream/web/'+(large?'large/':'')+art+'.webp?v='+revision
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// A single vector mark survives printing and does not depend on emoji fonts.
export const sword='<svg class="attackSword" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M22.6 1.4 21.3 8 11 17.1 7 13 16 2.7Z"/><path d="M5 11.7 12.3 19M8 16l-5 5m-1.3-1.2 2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
export function ruleHTML(c){
 const text=esc(c.condition).replace(/ (\([^()]+\))$/, ' <small>$1</small>')
 if(c.attack){
  const [normal,attack]=text.split('Attack: ')
  const lead=normal.endsWith('Then ')?normal.slice(0,-5).trimEnd()+'<br>Then ':normal
  return lead+'<strong class="attackTerm">'+sword+'Attack:</strong> '+attack
 }
 if(c.timing==='guard')return text.replace(/\b(attacked|attacks)\b/g,'<em class="attackRef">'+sword+'$1</em>')
 return text
}
export function dreamFace(c,points=c.stars,large=false){
 const art=baseId(c.id)
 const rule=ruleHTML(c)
 const title=esc(c.name.slice(0,-4))+'<small> Des</small>'
 // Keep the badge exact even on the smallest rival card. Fan up to three
 // paper edges within the existing hit area, leaving the board grid intact.
 const depth=Math.min(3,c.growth||((c.height||1)-1))
 const layers=Array.from({length:depth},(_,k)=>
  `<span class="chefLayer${c.growth?' tuckedBack':''}" aria-hidden="true" style="--rise:${k};--depth:${depth}"></span>`).join('')
 return `${layers}<div class="fullArt art${art}" style="--tone:${c.color}${depth?`;--rise:${depth};--depth:${depth}`:''}">
    <img class="portrait" src="${dreamArt(c.id,large)}" decoding="async" alt="" draggable="false">
    <div class="topline"><span>${title}</span><b>${points}<svg viewBox="0 0 24 24" aria-label="stars"><path fill="currentColor" d="m12 1 3.4 7.2 7.8 1.1-5.6 5.5 1.3 7.8-6.9-3.7-6.9 3.7 1.3-7.8L.8 9.3l7.8-1.1z"/></svg></b></div>
    ${c.height>1?`<span class="chefCount" aria-label="${c.height} Chefs">${c.height}</span>`:''}
    ${c.growth?`<span class="chefCount growthCount" aria-label="${c.growth} face-down cards, 1 star each at final scoring">+${c.growth}</span>`:''}
    ${c.still?`<span class="chefCount growthCount" aria-label="Holding the pose, 3 stars">+3</span>`:''}
    <div class="ability"><b>${icon(art)}${esc(c.power)}</b><span>${rule}</span></div>
   </div>`
}
