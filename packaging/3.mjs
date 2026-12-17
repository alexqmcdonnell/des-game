// Midnight Copper — the back repeats one engraved plate, rotated half a turn.
const ink='#080f1d'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const lines=(d,w=1)=>`<path d="${d}" stroke="@metal currentColor" stroke-width="${w}"/>`
const solid=d=>`<path d="${d}" fill="currentColor" stroke="none"/>`
const mirror=(s,w=500)=>s+`<g transform="translate(${w} 0) scale(-1 1)">${s}</g>`
const both=(s,w=500)=>s+`<g transform="rotate(180 ${w/2} 350)">${s}</g>`
const diamond=(x,y,r)=>`<g transform="translate(${x} ${y})">${solid(`M0 -${r} L${r*.68} 0 0 ${r} -${r*.68} 0Z`)}</g>`
const star=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/20})">${solid('M0 -20 4 -4 17 0 4 4 0 20 -4 4 -17 0 -4 -4Z')}</g>`
const foil='#ebb47e'
const shades=['#a95e34','#f1b982','#ffdca6','#d48d58','#ab603b','#df9867','#ffddaa','#d48a53','#eba86a']
const stops=[...shades,...shades.slice(0,-1).reverse()].map((c,i)=>`<stop offset="${i/16}" stop-color="${c}"/>`).join('')

function plate(face,body,width=500){
 const id='pkg3'+face
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 700" width="100%" height="100%" role="img" aria-label="Des Dream Team · Midnight Copper ${face}">
 <title>Des Dream Team</title>
 <defs>
  <linearGradient id="${id}Foil" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>
  <radialGradient id="${id}Night"><stop stop-color="#142b3a"/><stop offset="1" stop-color="${ink}"/></radialGradient>
  <pattern id="${id}Silk" width="16" height="16" patternUnits="userSpaceOnUse" x="${width/2}" y="350"><path d="M0 8 8 0 16 8 8 16Z" fill="none" stroke="#bb9262" stroke-width=".6" opacity=".16"/></pattern>
 </defs>
 <rect width="100%" height="100%" fill="url(#${id}Night)"/>
 <rect width="100%" height="100%" fill="url(#${id}Silk)"/>
 <g fill="none" color="${foil}" stroke="url(#${id}Foil)" stroke-linejoin="round" stroke-linecap="round">${body.replaceAll('@metal','url(#'+id+'Foil)')}</g></svg>`
}

// A stepped corner fan and a continuous pinstripe just inside the trim.
function border(w=500){
 const corner=lines('M32 99V32H99 M41 84V41H84 M32 99 99 32 M41 119 119 41',2)+
  lines('M31 70H51L70 51V31 M41 93H61L93 61V41 M28 119H41V149L51 159V300 M119 28V41H149L159 51H194',1.5)+
  diamond(54,54,7)+diamond(89,89,5)+
  repeat(5,i=>lines(`M${51+i*7} ${124-i*7}l.03 ${12-i*2}`))
 const frame=repeat(3,i=>{
  const d=[14,20,26][i]
  return `<rect x="${d}" y="${d}" width="${w-2*d}" height="${700-2*d}" stroke-width="${i===1?3:1}"/>`
 })
 return frame+(w===500?both(mirror(corner)):'')
}

function mark(x,y,k){
 const crown=lines('M-85 1 -67 -68Q-64 -81 -51 -84L-28 -90 -5 -83Q0 -81 5 -83L28 -90 51 -84Q64 -81 67 -68L85 1Z',4)
 const cut=lines('M-55 -71 -29 -77 0 -67 29 -77 55 -71 M-58 -62 -32 -52 -22 -39M58 -62 32 -52 22 -39',2)
 const band=`<path fill="@metal" stroke="none" d="M-77 -30Q0 -16 77 -30L83 -10Q0 5 -83 -10Z"/>`
 const hat=`<path fill="@metal" stroke="none" d="M-133 -8 Q0 13 133 -8L118 6 Q0 29 -118 6Z"/>`
 const glasses=mirror(lines('M-93 28L-74 26 -21 29 -8 38 -14 63 -26 73 -64 73 -78 63 -85 33Z',7)+
  lines('M-70 52 -56 38M-65 62 -43 40',2.7),0)+lines('M-10 42 Q0 36 10 42',6)
 return `<g transform="translate(${x} ${y}) scale(${k})" fill="${ink}">${crown}<g fill="none">${cut}${band}${hat}${glasses}</g></g>`
}

function medallion(y,k){
 const rays=repeat(72,i=>Math.abs(i-36)<8&&y===186?'':`<g transform="rotate(${5*i})">${lines(`M0 -115 l0.08 -${i%3===0?52:i%3===1?41:35}`,i%3===0?2.7:1)}${i%3===0?diamond(0,-174,5):''}</g>`)
 const ring=repeat(3,i=>`<circle r="${[113,120,143][i]}" stroke-width="${i===0?2.8:1}"/>`)
 return `<g transform="translate(250 ${y}) scale(${k})"><circle r="114" fill="${ink}"/>${rays}${ring}${star(0,-103,7)}${star(0,95,10)}${mark(0,0,1)}</g>`
}

const type=(text,x,y,size,width,serif=false)=>`<text x="${x}" y="${y}" fill="@metal" stroke="none" font-family="${serif?'Georgia,serif':'bar,sans-serif'}" font-size="${size}" font-weight="${serif?'bold':'normal'}" letter-spacing="${serif?1:3}" text-anchor="middle" textLength="${width}" lengthAdjust="spacingAndGlyphs" style="text-transform:uppercase">${text}</text>`
function front(){
 const ornament=mirror(lines('M42 313V226L90 178 M62 310V229L100 191 M73 312V245L104 214 M40 341 85 296H182L207 321 M49 344 88 305H178L204 331 M64 343 91 315H174L196 335',1.7)+
  lines('M57 554 103 600H187L199 588 M57 562 104 609H194L207 596 M68 582 105 618H201L214 605',2)+diamond(145,331,5))
 return border()+ornament+medallion(186,.81)+
  lines('M54 455H446 M54 461H446',1.3)+
  type('Des',250,353,47,90,true)+type('Dream',250,438,88,372,true)+type('Team',250,548,111,366,true)+
  star(250,590,24)+diamond(222,590,5)+diamond(278,590,5)+
  type('72 CARDS',171,648,17,95)+diamond(250,642,5)+type('2–6 PLAYERS',329,648,17,107)
}
function back(){
 const shoulders=mirror(lines('M72 255V174L152 94H184 M62 248V168L146 84H181 M89 262V182L162 109 M41 199V265L126 350 M51 247L154 350 M71 242L179 350',1.8)+
  repeat(5,i=>lines(`M${79+9*i} 350l.03 -${29-3*i}`))+diamond(61,335,7))
 const compass=repeat(8,i=>`<g transform="rotate(${45*i})">${lines('M0 -85 17 -48 0 -28 -17 -48Z',1.8)}${diamond(0,-51,12)}</g>`)
 return border()+both(shoulders+medallion(209,.74)+star(250,54,13)+diamond(228,54,5)+diamond(272,54,5))+
  `<g transform="translate(250 350) scale(.64)"><path fill="${ink}" d="M0 -110 110 0 0 110 -110 0Z" stroke-width="3"/><path d="M0 -96 96 0 0 96 -96 0Z" stroke-width="1.5"/>${compass}${star(0,0,25)}</g>`
}
function spine(){
 const end=mark(105,98,.48)+star(105,164,12)+mirror(lines('M39 48V133L55 169V350 M50 48H105',1.5),210)
 return border(210)+both(end,210)+`<g transform="translate(105 350) rotate(-90)">${type('Des Dream Team',0,12,36,316,true)}</g>`
}

export function option(){
 return {name:'Midnight Copper',front:plate('front',front()),back:plate('back',back()),spine:plate('spine',spine(),210),color:ink}
}
