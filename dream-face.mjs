// All card lettering, emblems and frames stay separate from the art.
import {icon} from './icons.mjs?v=86'
import {baseId} from './lineup-cards.mjs?v=104'
export function dreamArt(id,large=false){
 const art=baseId(id)
 if(art>=20)return '/expansion/'+art+'.webp'+(art===20?'?v=03a8d92e':art===23?'?v=106f8b6f':'')
 const path='dream/'+art+'.webp'
 if(typeof window!=='undefined'&&window.artURL)return window.artURL(path)
 // One cache key for all art. Bump it to force every browser to refetch,
 // e.g. after a broken or partial download was cached.
 const revision=art===13?'81646d0f':art===10?'e0126e9f':art===5?'8798b3a9':art===12?'70':art===19?'1e2443df':art===18?'54':art===7?'53':art===9?'55':'43'
 const gallery=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-gallery')
 if(gallery&&!large)return 'dream/web/large/'+art+'.webp?v='+revision
 if(typeof document==='undefined'||!document.documentElement.hasAttribute('data-play'))return path+'?v='+revision
 return 'dream/web/'+(large?'large/':'')+art+'.webp?v='+revision
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// A single vector mark survives printing and does not depend on emoji fonts.
export const star='<svg viewBox="0 0 24 24" aria-label="stars"><path fill="currentColor" d="m12 1 3.4 7.2 7.8 1.1-5.6 5.5 1.3 7.8-6.9-3.7-6.9 3.7 1.3-7.8L.8 9.3l7.8-1.1z"/></svg>'
export const sword='<svg class="attackSword" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M22.6 1.4 21.3 8 11 17.1 7 13 16 2.7Z"/><path d="M5 11.7 12.3 19M8 16l-5 5m-1.3-1.2 2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
export const bolt='<svg class="attackBolt" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M14 1 3 14h7l-1 9 12-14h-8l2-8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>'
export function ruleHTML(c){
 const text=esc(c.condition).replace(/ (\([^()]+\))$/, ' <small>$1</small>')
 if(baseId(c.id)===9&&text.startsWith('Eat up to 2 adjacent cards'))
  return text.replace('<small>','<small class="mealNote">')
 if(baseId(c.id)===9&&text.startsWith('Eat cards from two adjacent slots.'))
  return text.replace('two adjacent','two<br>adjacent').replace('Des. Can’t','Des.<br>Can’t')
 if(baseId(c.id)===23&&text.startsWith('Choose any'))return text
  .replace(' Protected from attacks.', '<span class="ruleFollowup">Protected from <strong class="attackTerm">'+sword+'attacks.</strong></span>')
 if(baseId(c.id)===23&&text.includes('Protected from attacks.'))return text
  .replace('Protected from attacks.', 'Protected from <strong class="attackTerm">'+sword+'attacks.</strong>')
  .replace(' Choose any','<span class="ruleFollowup">Choose any').replace(' <small>', '</span><small>')
 if(baseId(c.id)===23)return text.replace(' Gamemaster cannot','<span class="ruleFollowup">Gamemaster cannot')+'</span>'
 if(c.condition.includes("1★ → 2★ → 3★"))return text.replace('1★ → 2★ → 3★','<span class="sequence">1★ → 2★ → 3★</span>')
 if(baseId(c.id)===21&&c.attack)return text.replace(' Then attack:', '<span class="ruleFollowup">Then <strong class="attackTerm">'+sword+'Attack:</strong>')+'</span>'
 if(c.attack){
  const label=c.blockable?'Attack:':'Special Attack:'
  const [normal,attack]=text.split(label+' ')
  if(baseId(c.id)===22&&attack?.includes('Both Harmony:')){
   const [intro,...outcomes]=attack.split(/ (?=Both Harmony:|Both Solo:|One Solo:)/)
   const marks=['M5 12l5 5L20 7','M6 6l12 12M18 6L6 18','M12 5v9m0 4v1']
   const rows=outcomes.map((line,i)=>
    `<small class="riffRuleRow"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"><path d="${marks[i]}"/></svg><strong>${line.split(':')[0]}:</strong> ${line.split(': ')[1]}</small>`)
   return '<strong class="attackTerm">'+sword+label+'</strong> '+intro+rows.join('')
  }
  const effect='<strong class="attackTerm">'+(c.blockable?sword:bolt)+label+'</strong> '+attack
  return normal.endsWith('Then ')?normal.slice(0,-5)+'<span class="ruleFollowup">Then '+effect+'</span>':normal+effect
 }
 if(baseId(c.id)===13)return text.replace('in this slot','in&nbsp;this&nbsp;slot').replace(/\. (Stacking .+)$/,'. <small>$1</small>')
 if(c.timing==='guard')return text.replace(/\battacked\b/,'<em class="attackRef">'+sword+'$&</em>')
  .replace(/\. (Adjacent .+)$/,'. <span class="ruleFollowup">$1</span>')
 return text
}
export function dreamFace(c,points=c.stars,large=false,hint=''){
 const art=baseId(c.id)
 const rule=ruleHTML(c)
 const title=esc(c.name.slice(0,-4))+'<small> Des</small>'
 // Keep the badge exact even on the smallest rival card. Fan up to three
 // paper edges within the existing hit area, leaving the board grid intact.
 const tucked=c.meal||c.growth
 const mealBonus=c.mealBonus??2*c.meal
 const depth=Math.min(3,tucked||((c.height||1)-1))
 const layers=Array.from({length:depth},(_,k)=>
  `<span class="chefLayer${tucked?' tuckedBack':''}" aria-hidden="true" style="--rise:${k};--depth:${depth}"></span>`).join('')
 return `${layers}<div class="fullArt art${art}" style="--tone:${c.color}${depth?`;--rise:${depth};--depth:${depth}`:''}">
    <img class="portrait" src="${dreamArt(c.id,large)}" decoding="async" alt="" draggable="false">
    <div class="topline"><span>${title}</span><b>${points}${star}</b></div>
    ${c.height>1?`<span class="chefCount" aria-label="Stack of ${c.height} cards">${c.height}</span>`:''}
    ${c.growth?`<span class="chefCount growthCount" aria-label="${c.growth} face-down cards, 1 star each at final scoring">+${c.growth}</span>`:''}
    ${c.meal?`<span class="chefCount growthCount" aria-label="${c.meal} consumed, +${mealBonus} stars">+${mealBonus}</span>`:''}
    ${c.still?`<span class="chefCount growthCount" aria-label="Holding the pose, 3 stars">+3</span>`:''}
    <div class="ability"><b>${icon(art)}${esc(c.power)}</b><span>${hint?'<small class="powerUnlock">'+esc(hint)+'</small>':''}${rule}</span></div>
   </div>`
}
