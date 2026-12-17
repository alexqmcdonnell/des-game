// Vector panels share a 500 × 700 design grid. One half-turn repeats a
// composition at the opposite end without giving away card orientation.
export const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export const at=(x,y,inside,angle=0,scale=1)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${inside}</g>`
export const pair=half=>half+at(250,350,at(-250,-350,half),180)
export const path=(d,fill='none',stroke='none',w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
export const dot=(x,y,r,c,stroke='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`
export const spark=(x,y,r,c)=>at(x,y,path('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10',c),0,r/10)
export const text=(str,x,y,size,w,color,font='bar')=>`<text font-family="${font}" x="${x}" y="${y}" font-size="${size}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${color}">${str}</text>`
export const image=(id,x,y,w)=>`<image href="dream/${id}.webp" x="${x}" y="${y}" width="${w}" height="${w*1.4}"/>`
export const plate=(base,art,w=500)=>`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${w} 700" stroke-linejoin="round"><rect width="${w}" height="700" fill="${base}"/>${art}</svg>`
