// Varsity lettering drawn on a 60 × 90 grid, shared by the box and crest.
const ink='#102748',paper='#ffefce',red='#e63d25'
const letters={
 D:'M0 0H45L60 15V75L45 90H0V74H6V16H0ZM25 17V73H36L41 68V22L36 17Z',
 E:'M0 0H57V27H41V17H25V36H48V53H25V73H41V63H57V90H0V74H6V16H0Z',
 S:'M0 13L13 0H47L60 13V29H41V20L38 17H22L19 20V32L23 36H47L60 49V77L47 90H13L0 77V61H19V70L22 73H38L41 70V57L37 53H13L0 40Z',
 R:'M0 0H48L60 12V43L49 54L56 74H61V90H39L28 56H25V74H29V90H0V74H6V16H0ZM25 17V39H37L41 35V21L37 17Z',
 A:'M0 90V74H4L17 0H43L56 74H60V90H33V74H37L36 65H24L23 74H27V90ZM25 50H35L30 18Z',
 M:'M0 0H22L30 31L38 0H60V16H56V74H60V90H36V74H40V39L30 70L20 39V74H24V90H0V74H4V16H0Z',
 T:'M0 0H60V31H45V17H40V74H47V90H13V74H20V17H15V31H0Z'
}
function label(word,x,y,w,h,fill){
 let advance=0,paths=''
 for(const letter of word){
  if(letter===' '){advance+=25;continue}
  paths+='<path transform="translate('+advance+' 0)" d="'+letters[letter]+'"/>'
  advance+=letter==='E'?63:66
 }
 return `<g fill-rule="evenodd" fill="${fill}" transform="translate(${x} ${y}) scale(${w/(advance-6)} ${h/90})">${paths}</g>`
}
const star=(x,y,r,c)=>`<path transform="translate(${x} ${y}) scale(${r/10})" fill="${c}" d="M0-10 2.6-3.4 9.7-3.1 4.2 1.5 6 8.2 0 4.4-6 8.2-4.2 1.5-9.7-3.1-2.6-3.4Z"/>`
function svg(w,title,body){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${w} 700" role="img" aria-label="${title}"><title>${title}</title><rect width="${w}" height="700" fill="${paper}"/>${body}</svg>`
}
function crest(x,y,scale){
 // Interlocking varsity initials with a single ink keyline.
 return `<g transform="translate(${x} ${y}) scale(${scale}) skewX(-9) translate(-50 -62)" fill-rule="evenodd" stroke-linejoin="round">

 <path d="${letters.D}" transform="scale(1.18 1)" fill="${paper}" stroke="${ink}" stroke-width="5"/>
 <path d="${letters.T}" transform="translate(34 34)" fill="${red}" stroke="${ink}" stroke-width="5" paint-order="stroke"/>
 </g>`
}
function front(){
 return svg(500,'Des Dream Team',`
 <defs>
  <clipPath id="pkg2field"><path d="M37 216L463 167V568L37 618Z"/></clipPath>
  <pattern id="pkg2dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".85" fill="${ink}"/></pattern>
 </defs>
 <rect x="12" y="12" width="476" height="676" stroke="${ink}" stroke-width="4" fill="none"/>
 <rect x="22" y="22" width="456" height="656" fill="${ink}"/>
 <path d="M31 225V620M469 175V570" stroke="${red}" stroke-width="4"/>
 <g clip-path="url(#pkg2field)">
 <image href="dream/6.webp" x="37" y="132" width="426" height="596.4" preserveAspectRatio="xMidYMid slice"/>
 <rect width="500" height="700" fill="url(#pkg2dots)" opacity=".21"/>
 </g>
 <g transform="translate(250 109) skewY(-6.5) translate(-250 -109)">
 <path d="M25 205H475" stroke="${paper}" stroke-width="27"/>
 <path d="M25 205H475" stroke="${red}" stroke-width="15"/>
 <g transform="translate(10) skewX(-5)">
 ${label('DES',190,41,120,46,red)}
 ${label('DREAM TEAM',47,108,422,80,red)}
 ${label('DREAM TEAM',43,102,422,80,paper)}
 </g>
 ${star(158,64,16,paper)}${star(350,64,16,paper)}
 <path d="M42 75H129 M379 53H460" stroke="${red}" stroke-width="6"/>
 <path d="M42 86H129 M379 64H460" stroke="${paper}" stroke-width="4"/>
 </g>
 <g transform="translate(250 597) skewY(-6.5) translate(-250 -597)">
 <path d="M25 597H475" stroke="${paper}" stroke-width="22"/>
 <path d="M25 597H475" stroke="${red}" stroke-width="11"/>
 </g>
 <g transform="translate(250 629) skewY(-6.5)" fill="${paper}" font-family="bar" font-size="22" text-anchor="middle" letter-spacing="1.7">
 <text x="-143" y="8" textLength="114" lengthAdjust="spacingAndGlyphs">2–6 PLAYERS</text>${star(-71,0,8,red)}
 <text y="8">16 DESES</text>${star(71,0,8,red)}<text x="143" y="8">72 CARDS</text>
 </g>`)
}
function back(){
 const half=`<path d="M24 24H476V113L250 210L24 113Z" fill="${ink}"/>
 <path d="M24 131L250 228L476 131" stroke="${red}" stroke-width="20" fill="none"/>
 <path d="M24 153L250 250L476 153" stroke="${ink}" stroke-width="5" fill="none"/>
 ${[-2,-1,0,1,2].map(k=>star(250+44*k,69, k===0?18:12,k===0?red:paper)).join('')}
 <path d="M65 101H435" stroke="${paper}" stroke-width="3" fill="none"/>
 <path d="M104 109H396L369 119H131Z" fill="${red}"/>

 `
 return svg(500,'Des Dream Team • Varsity back',`
 <defs><pattern id="pkg2pin" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M5 0V10" stroke="${ink}" opacity=".2"/></pattern></defs>
 <rect x="24" y="24" width="452" height="652" fill="url(#pkg2pin)"/>
 ${half}<g transform="rotate(180 250 350)">${half}</g>
 <path d="M24 350L250 130L476 350L250 570Z" fill="${ink}" stroke="${paper}" stroke-width="16"/>
 <path d="M24 350L250 130L476 350L250 570Z" fill="none" stroke="${red}" stroke-width="6"/>
 ${crest(259,257,1.1)}<g transform="rotate(180 250 350)">${crest(259,257,1.1)}</g>
 <path d="M90 350H220M280 350H410" stroke="${paper}" stroke-width="3"/>
 ${star(250,350,15,red)}
 <g transform="rotate(180 250 350)">${star(250,350,15,red)}</g>
 <rect x="23" y="23" width="454" height="654" fill="none" stroke="${ink}" stroke-width="6"/>
 <rect x="11" y="11" width="478" height="678" fill="none" stroke="${red}" stroke-width="4"/>`)
}
function spine(){
 return svg(210,'Des Dream Team',`
 <rect width="210" height="700" fill="${ink}"/>
 <path d="M15 0V700M195 0V700" stroke="${paper}" stroke-width="6"/>
 <path d="M30 0V700M180 0V700" stroke="${red}" stroke-width="10"/>
 ${crest(105,82,.84)}
 <g transform="translate(105 416) rotate(90) skewX(-7)">
 ${label('DES',-249,-48,115,96,red)}
 ${label('DREAM TEAM',-115,-48,364,96,paper)}
 </g>`)
}
export function option(){
 return {name:'Varsity Club',front:front(),back:back(),spine:spine(),color:ink}
}
