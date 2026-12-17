// Four panels share an off-axis gutter. Both ends of the back use one plate.
export function option(){
 const ink='#10122c',red='#ed3029',gold='#ffce27',ivory='#fff8de',blue='#0577d4',aqua='#50e5ed'
 const wrap=(w,s)=>`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${w} 700" fill="${ink}" stroke-linejoin="round">${s}</svg>`
 const dots=(id,r,color)=>`<pattern id="pkg4${id}" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="${r}" fill="${color}"/><circle cx="6" cy="6" r="${r}" fill="${color}"/></pattern>`
 function star(x,y,r,fill,angle=0,stroke=ink,line=3){
  return `<path transform="translate(${x} ${y}) rotate(${angle}) scale(${r/50})" d="M0-50 12-16 48-15 19 6 29 41 0 20-29 41-19 6-48-15-12-16Z" stroke="${stroke}" stroke-width="${line*50/r}" fill="${fill}"/>`
 }
 function panel(id,x,y,w,path){
  return `<clipPath id="pkg4cut${id}"><path d="${path}"/></clipPath>
   <g clip-path="url(#pkg4cut${id})">
    <image href="dream/${id}.webp" x="${x}" y="${y}" width="${w}" height="${w*1.4}" preserveAspectRatio="xMidYMid slice"/>
    <path d="${path}" fill="none" stroke="${ivory}" stroke-width="7"/>
   </g>`
 }
 const burst='M-239 19 -176-20 -243-80 -110-63 -160-156 -70-117 -68-186 -6-142 55-180 48-128 156-175 116-90 237-114 182-60 256-46 199-8 260 39 170 54 220 128 98 96 119 140 29 112 -14 155 -51 119 -135 138 -107 96 -231 139 -176 72 -251 71 -210 41Z'
 function logo(){
  const type=(word,y,w,size,color)=>`<text font-size="${size}" y="${y}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${color}" stroke="${ink}" stroke-width="11" paint-order="stroke fill">${word}</text>`
  const letters=type('Des',-21,182,123,ivory)+type('Dream Team',71,376,99,gold)
  return `<path d="${burst}" transform="translate(0 10)" stroke="${ink}" stroke-width="11"/>
  <path d="${burst}" fill="${red}" stroke="${ink}" stroke-width="9"/>
  <path d="${burst}" fill="url(#pkg4red)" opacity=".38"/>
  <g font-family="comic" text-anchor="middle" letter-spacing="1">
   <g transform="translate(1 7)">${letters.replaceAll(ivory,ink).replaceAll(gold,ink)}</g>${letters}
  </g>${star(-135,-58,23,gold,-11)}${star(135,-62,23,gold,12)}`
 }
 const front=wrap(500,`<defs>${dots('red',1.6,'#8d0719')}</defs>
  <rect width="500" height="700"/>
  ${panel(1,-23,-45,310,'M-6-6H275L214 337 0 380Z')}
  ${panel(6,228,-30,287,'M284-6H505V327L222 344Z')}
  ${panel(13,-12,413,300,'M-5 416L298 410 224 706H-5Z')}
  ${panel(14,213,380,318,'M308 378L505 382V706H233Z')}
  <g transform="translate(250 355) rotate(-7)">${logo()}</g>
  <path d="M109 642H399L386 684H95Z" fill="${ink}" stroke="${ivory}" stroke-width="3"/>
  <text x="247" y="672" font-family="bar" font-size="25" text-anchor="middle" fill="${ivory}">2–6 PLAYERS   •   72 CARDS</text>`)
 const ray=(angle,width,fill)=>`<path d="M${-width} -520 L0 -69 ${width} -520Z" transform="rotate(${angle})" fill="${fill}"/>`
 const rays=Array.from({length:12},(_,i)=>ray(i*15,34,blue)+ray(i*15+6,5,aqua)).join('')
 const bolt='M-258-348 -149-249 -165-316 -45-167 -113-204 -36-82 -219-246 -168-228Z'
 const half=`<path d="${bolt}" fill="${gold}" stroke="${ink}" stroke-width="9"/>
  <path d="M-261 17 -180 6 -215-26 -106-20 -119 16 -261 54Z" fill="${red}" stroke="${ink}" stroke-width="8"/>
  ${star(3,-259,64,red,6,ink,8)}${star(3,-259,38,ivory,6,ink,5)}
  ${star(153,-265,31,gold,20,ink,5)}${star(106,-197,14,ivory,8)}
  ${star(-154,-102,32,aqua,-13,ink,5)}${star(-209,-151,15,ivory,-14)}`
 const pair=s=>s+'<g transform="rotate(180)">'+s+'</g>'
 const flare='M0-185 19-120 75-162 58-101 134-135 99-73 185-87 123-31 205-14 127 4 169 48 100 41 129 105 62 80 83 157 23 112 0 185'
 const back=wrap(500,`<defs>${dots('blue',1.5,ink)}</defs>
  <rect width="500" height="700" fill="#123688"/>
  <g transform="translate(250 350)">${pair(rays)}
  <rect x="-250" y="-350" width="500" height="700" fill="url(#pkg4blue)" opacity=".45"/>
  ${pair(half)}

  ${pair(`<path d="${flare}Z" fill="${red}" stroke="${ink}" stroke-width="8"/>`)}
  <path d="M0-114 38-41 128-40 72 0 128 40 38 41 0 114-38 41-128 40-72 0-128-40-38-41Z" fill="${gold}" stroke="${ink}" stroke-width="8"/>
  <path d="M0-78 12-13 70 0 12 13 0 78 -12 13 -70 0 -12-13Z" fill="${ivory}" stroke="${ink}" stroke-width="7"/>
  </g>`)
 const spine=wrap(210,`<defs>${dots('spine',1.8,'#940f23')}</defs>
  <rect width="210" height="700" fill="${red}"/><rect width="210" height="700" fill="url(#pkg4spine)" opacity=".6"/>
  <g transform="translate(105 350) rotate(90)">
   ${pair(star(-301,0,32,gold,0,ink,5))}
   <g font-family="comic" text-anchor="middle" transform="skewX(-5)">
   ${[6,0].map(y=>`<text y="${37+y}" font-size="119" textLength="506" lengthAdjust="spacingAndGlyphs" fill="${y?ink:ivory}" stroke="${ink}" stroke-width="11" paint-order="stroke fill">Des <tspan fill="${y?ink:gold}">Dream Team</tspan></text>`).join('')}
   </g>
  </g>`)
 return {name:'Panel Punch',front,back,spine,color:red}
}
