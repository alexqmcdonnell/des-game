// Diner Deluxe. The check repeat divides both trim dimensions so the back
// and its tablecloth have exactly the same registration after a half-turn.
const ink='#102f45', sky='#8bd7e6', cream='#fff5d7', cherry='#c52032', butter='#ffd55a'
const svg=(body,w=500)=>`<svg width="100%" height="100%" viewBox="0 0 ${w} 700" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" aria-label="Des Dream Team">${body}</svg>`
function checks(id,w=500){
 return `<defs><pattern id="pkg6${id}" width="50" height="50" patternUnits="userSpaceOnUse">
 <rect width="50" height="50" fill="${cream}"/><path d="M0 0H25V25H0ZM25 25H50V50H25Z" fill="${sky}"/></pattern></defs>
 <rect width="${w}" height="700" fill="url(#pkg6${id})"/>`
}
function flash(x,y,size,color=cream){
 return `<path transform="translate(${x} ${y}) scale(${size/10})" fill="${color}" d="M0-14Q1-1 10 0Q1 1 0 14Q-1 1-10 0Q-1-1 0-14Z"/>`
}
function wings(x,y,flip=1){
 return `<g transform="translate(${x} ${y}) scale(${flip} 1)" fill="${cherry}">
 <path d="M0-12H95L91-6H10ZM20-2H88L84 4H30ZM40 8H81L77 14H50Z"/></g>`
}
// All details, including the highlights and syrup, are vector paths.
function stack(){
 const flapjacks=[38,14,-10,-34].map((y,k)=>`<g transform="translate(${k%2?2:-2} ${y})">
 <path fill="#ffd372" d="M-87 0V12C-87 46 87 46 87 12V0Z"/>
 <path fill="#d57328" stroke="none" d="M-84 0Q-84 12-68 18Q-5 40 85 11V1Z"/>
 <ellipse rx="87" ry="23" fill="#ed9435"/>
 <path stroke="#fff2ae" stroke-width="3" fill="none" d="M-76 18q10 6 26 8m8 2 8 1"/>
 </g>`).join('')
 return `<g stroke="${ink}" stroke-width="4.6">
 <ellipse cy="58" rx="110" ry="31" fill="#68bace"/>
 <ellipse cy="53" rx="114" ry="29" fill="${cream}"/>
 <ellipse cy="53" rx="100" ry="22" fill="#ffbd4b" stroke-width="2"/>
 ${flapjacks}
 <path d="M-83-29C-72-59 46-70 81-35C86-28 76-24 74-17V-1C74 11 61 9 62-2V-10Q61-21 52-15L49 17C48 28 35 28 35 17V0Q35-9 25-7Q12-5-9-8Q-24-10-24 3V28C-24 44-42 43-42 27V-1Q-42-12-53-14Q-65-16-65-5V5C-65 17-79 14-79 5V-15Z" fill="#a74016" stroke-width="3.4"/>
 <path d="M-69-32Q-54-41-35-40M-48-21Q-30-20-31 0V23M0-15Q35-13 62-27M43-7V12" fill="none" stroke="#ffac3f" stroke-width="4"/>
 <path d="M-44-61-9-73 24-63V-43L-12-33-44-43Z" fill="${butter}" stroke-width="3.5"/>
 <path d="M-44-61-12-51 24-63M-12-51V-33" fill="none" stroke="#96591c" stroke-width="3"/>
 <path d="M-34-60-9-68 11-63-12-56Z" fill="#fff7bb" stroke="none"/>
 <path d="M43-76Q45-100 65-105" fill="none"/>
 <path d="M45-89Q19-85 16-106Q39-108 45-89Z" fill="#23836a" stroke-width="3"/>
 <path d="M43-78C15-91 13-44 41-45C70-42 68-89 43-78Z" fill="${cherry}" stroke-width="3.5"/>
 <path d="M30-65Q29-72 35-73" stroke="white" stroke-width="4" fill="none"/>
 </g>`
}
function front(){
 return svg(`${checks('front')}
 <rect x="21" y="21" width="458" height="658" rx="24" fill="${cream}" stroke="${ink}" stroke-width="5"/>
 <defs><clipPath id="pkg6hero"><rect x="32" y="66" width="436" height="561" rx="30"/></clipPath></defs>
 <image href="dream/13.webp" x="32" y="52" width="436" height="610.4" preserveAspectRatio="xMidYMid slice" clip-path="url(#pkg6hero)"/>
 <rect x="32" y="66" width="436" height="561" rx="30" fill="none" stroke="${ink}" stroke-width="3"/>
 <g transform="rotate(-3 250 115)">
 <path d="M39 73Q156 41 250 41T461 73L448 156Q250 130 52 156Z" fill="${ink}" stroke="${ink}" stroke-width="14"/>
 <path d="M39 68Q156 36 250 36T461 68L448 151Q250 125 52 151Z" fill="${cream}" stroke="${ink}" stroke-width="5"/>
 <path d="M52 78Q250 23 448 78M64 141Q250 132 436 141" fill="none" stroke="${cherry}" stroke-width="3"/>
 <rect x="178" y="13" width="144" height="59" rx="29.5" fill="${cherry}" stroke="${ink}" stroke-width="5"/>
 <rect x="185" y="20" width="130" height="45" rx="22" fill="none" stroke="${cream}" stroke-width="2"/>
 ${flash(204,42,7)}${flash(296,42,7)}
 <text x="250" y="57" text-anchor="middle" font-family="comic" font-size="43" fill="${cream}">Des</text>
 <text x="250" y="129" text-anchor="middle" font-family="comic" font-size="70" textLength="350" lengthAdjust="spacingAndGlyphs" fill="${ink}">Dream Team</text>
 <text x="250" y="124" text-anchor="middle" font-family="comic" font-size="70" textLength="350" lengthAdjust="spacingAndGlyphs" fill="${cherry}" stroke="${cream}" stroke-width="5" paint-order="stroke">Dream Team</text>
 </g>
 ${wings(47,647)}${wings(453,647,-1)}
 <rect x="148" y="611" width="204" height="55" rx="27" fill="${ink}" stroke="${cream}" stroke-width="4"/>
 <text x="250" y="647" font-family="bar" font-size="23" fill="${cream}" text-anchor="middle" letter-spacing="1.5">2–6 PLAYERS</text>
 ${flash(171,638,6,sky)}${flash(329,638,6,sky)}`)
}
function back(){
 const rays=Array.from({length:20},(_,k)=>`<path transform="rotate(${18*k})" d="M0 0L-12-148H12Z" fill="${butter}"/>`).join('')
 const half=`<g id="pkg6half">
 <path d="M63 101Q100 101 100 63H400Q400 101 437 101V275Q392 275 392 320H108Q108 275 63 275Z" fill="${cream}" stroke="${ink}" stroke-width="4"/>
 <path d="M75 112Q109 112 111 75H389Q391 112 425 112V265Q382 265 381 308H119Q118 265 75 265Z" fill="none" stroke="${cherry}" stroke-width="3"/>
 <g transform="translate(250 199)">
 <circle r="151" fill="${ink}"/><circle r="145" fill="${cherry}"/><circle r="137" fill="${cream}"/>
 <g clip-path="url(#pkg6rays)">${rays}</g>
 <circle r="131" fill="none" stroke="${ink}" stroke-width="3"/>
 <g transform="translate(0 6) scale(.99)">${stack()}</g>
 ${flash(-88,-62,10,cherry)}${flash(-64,-89,5,ink)}${flash(93,-48,7,cherry)}
 </g>
 ${flash(91,147,10,ink)}${flash(409,147,10,ink)}
 ${flash(91,233,10,ink)}${flash(409,233,10,ink)}
 <circle cx="90" cy="190" r="5" fill="${cherry}"/><circle cx="410" cy="190" r="5" fill="${cherry}"/>
 <path d="M68 350H176L216 330H284L324 350H432" fill="${ink}" stroke="${ink}" stroke-width="22"/>
 </g>`
 return svg(`${checks('back')}
 <rect x="21" y="21" width="458" height="658" rx="28" fill="${ink}" stroke="${ink}" stroke-width="5"/>
 <rect x="29" y="29" width="442" height="642" rx="21" fill="${cherry}" stroke="${cream}" stroke-width="4"/>
 <rect x="39" y="39" width="422" height="622" rx="16" fill="none" stroke="${cream}" stroke-width="2"/>
 <defs><clipPath id="pkg6rays"><circle r="131"/></clipPath>${half}</defs>
 <use href="#pkg6half"/><use href="#pkg6half" transform="rotate(180 250 350)"/>
 <g fill="${cream}"><path d="M74 350H164M336 350H426" stroke="${sky}" stroke-width="4"/><circle cx="67" cy="350" r="4"/><circle cx="433" cy="350" r="4"/></g>
 ${flash(250,350,19,cream)}${flash(204,350,8,sky)}${flash(296,350,8,sky)}`)
}
function spine(){
 return svg(`${checks('spine',210)}
 <rect x="25" width="160" height="700" fill="${ink}"/><rect x="32" width="146" height="700" fill="${cream}"/>
 <rect x="39" width="4" height="700" fill="${cherry}"/><rect x="167" width="4" height="700" fill="${cherry}"/>
 <g transform="translate(105 73) scale(.45)">${stack()}</g>
 <text transform="translate(80 350) rotate(90)" text-anchor="middle" textLength="460" lengthAdjust="spacingAndGlyphs" fill="${cherry}" font-size="68" font-family="comic">Des Dream Team</text>
 <g transform="translate(105 627) rotate(180) scale(.45)">${stack()}</g>`,210)
}
export function option(){
 return {name:'Diner Deluxe',front:front(),back:back(),spine:spine(),color:cherry}
}
