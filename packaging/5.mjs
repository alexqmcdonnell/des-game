// The two halves of the night skyline and the vinyl reflections share a half-turn.
const repeat = (n, draw) => Array.from({length:n}, (_,i)=>draw(i)).join('')
const ink='#150a38', cyan='#55fcff', pink='#fc289d'
const canvas=(width,art)=>`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${width} 700" aria-label="Des Dream Team" role="img">${art}</svg>`
const stops=colors=>colors.map(([stop,color])=>`<stop offset="${stop}%" stop-color="${color}"/>`).join('')
const fade=(id,colors)=>`<linearGradient id="pkg5${id}" x2="0" y2="1">${stops(colors)}</linearGradient>`
const star=(x,y,s,color)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${color}" d="M-1 -5H1V-2H2V-1H5V1H2V2H1V5H-1V2H-2V1H-5V-1H-2V-2H-1Z"/>`
const spectrum=[[0,'#fffca3'],[29,'#ffaf57'],[61,'#ff368c'],[100,'#b614da']]
const chrome=[[0,'#ffffff'],[42,'#83fcff'],[48,'#62d6ff'],[50,'#fff4f8'],[55,'#ffbeeb'],[100,'#f538b6']]
const title=(prefix,word,width,size)=>`<g font-family="comic" font-size="${size}" text-anchor="middle" stroke-linejoin="round" paint-order="stroke">
 ${[[10,ink,20,ink],[5,ink,16,ink],[2,cyan,10,ink],[0,ink,8,'url(#pkg5'+prefix+')']].map(([y,c,w,f])=>
 `<text textLength="${width}" lengthAdjust="spacingAndGlyphs" y="${y}" stroke="${c}" stroke-width="${w}" fill="${f}">${word}</text>`).join('')}
</g>`
function cover(){
 return canvas(500,`<defs>
 ${fade('chrome',chrome)}${fade('gold',[[0,'#fffed0'],[25,'#ffef73'],[100,'#ff7650']])}
 <linearGradient id="pkg5floor" x2="0" y2="1"><stop offset=".58" stop-color="${ink}" stop-opacity="0"/><stop offset=".9" stop-color="${ink}" stop-opacity=".93"/></linearGradient>
 </defs>
 <image href="dream/1.webp" width="500" height="700" preserveAspectRatio="xMidYMid slice"/>
 <path fill="url(#pkg5floor)" d="M0 0H500V700H0Z"/>
 <g transform="translate(250 585) rotate(-6)">
 ${repeat(4,i=>`<path fill="${[cyan,'#569cfb','#cc59f9',pink][i]}" d="M-260 ${-125+i*10}h${126+i*11}l10 6h-180Z M260 ${-125+i*10}h-${126+i*11}l-10 6h180Z"/>`)}
 <g transform="translate(-9 -92)">${title('gold','Des',152,112)}</g>
 ${title('chrome','Dream Team',432,111)}
 ${star(-86,-154,3,'white')}${star(209,-87,2.4,'white')}
 </g>
 <g transform="translate(250 657)" fill="white">
 ${star(0,0,1.8,cyan)}
 <g font-family="bar" font-size="18" letter-spacing="2" text-anchor="middle"><text x="-82" y="6">2–6 PLAYERS</text><text x="82" y="6">72 CARDS</text></g>
 </g>`)
}
function skyline(){
 const heights=[92,71,48,60,35,51,78,87,61,41,52,38,64,89,74,40,29,65,90,52,37,60,75,92,58]
 return `<g>
 <circle cx="250" cy="170" r="119" fill="url(#pkg5sun)"/>
 <g clip-path="url(#pkg5disc)">
 ${repeat(8,i=>`<path d="M115 ${131+i*14}h270" stroke="#521078" stroke-width="${2+i}"/>`)}
 </g>
 ${heights.map((h,i)=>`<path fill="${ink}" d="M${20*i} 246v-${h}h19v${h}Z"/>${repeat(Math.floor((h-8)/9),j=>`<path stroke="${[pink,cyan,'#b948ff'][(i+j)%3]}" stroke-width="4" d="M${i*20+4} ${254-h+j*9}h${j%2===0?11:6}"/>`)}`).join('')}
 <path fill="${ink}" d="M0 235H500V350H0Z"/>
 ${repeat(5,i=>`<path fill="none" stroke="${['#ff4abc','#ff57dc','#cd50fa','#7c87ff',cyan][i]}" stroke-width="8" d="M-16 ${202+i*19}C58 ${202+i*19} 57 ${305+i*10} 152 ${305+i*10}H348C443 ${305+i*10} 442 ${202+i*19} 516 ${202+i*19}"/>`)}
 ${[[72,67,2.1],[146,107,1.1],[107,138,.6],[193,48,.8],[381,81,1.4],[423,125,2.2],[318,58,.6],[38,111,.6],[443,47,.7],[340,109,.6]].map(([x,y,s],i)=>star(x,y,s,i%2?cyan:'#fff')).join('')}
 <path fill="none" stroke="${cyan}" stroke-width="3" d="M24 322V52L52 24H448L476 52V322"/>
 <path fill="none" stroke="${pink}" stroke-width="4" d="M33 119V57L57 33H126M374 33H443L467 57V119"/>
 </g>`
}
function record(){
 return `<circle r="159" fill="${ink}" stroke="${cyan}" stroke-width="6"/>
 <circle r="149" fill="url(#pkg5vinyl)" stroke="${pink}" stroke-width="3"/>
 ${repeat(15,i=>`<circle r="${64+i*5.7}" stroke="${ink}" stroke-width="${i%5===0?4:2}" fill="none"/>`)}
 ${repeat(2,i=>`<g transform="rotate(${180*i})" fill="none" stroke-linecap="round">
 <path stroke="#fff" stroke-width="3" d="M-124 -52A135 135 0 0 1 -57 -122"/>
 <path stroke="${cyan}" stroke-width="5" d="M-95 -52A108 108 0 0 1 -65 -86"/>
 <path stroke="${pink}" stroke-width="4" d="M84 -61A104 104 0 0 1 99 -32"/>
 </g>`)}
 <circle r="60" fill="${pink}" stroke="#ff98de" stroke-width="4"/>
 <circle r="49" stroke="${ink}" stroke-width="3" fill="none"/>
 <path fill="#fff291" stroke="${ink}" stroke-width="5" d="M27 -43L-34 7H-3L-27 43L34 -7H3Z"/>
 <circle r="7" fill="${ink}"/>`
}
function reverse(){
 return canvas(500,`<defs>
 ${fade('sun',spectrum)}
 <clipPath id="pkg5disc"><circle cx="250" cy="170" r="119"/></clipPath>
 <radialGradient id="pkg5sky"><stop stop-color="#ff1bb4"/><stop offset=".61" stop-color="#57108c"/><stop offset="1" stop-color="${ink}"/></radialGradient>
 <linearGradient id="pkg5vinyl" x2="1" y2="1">${stops([[0,'#5920a1'],[16,'#291c64'],[31,'#1d104b'],[50,'#27879f'],[69,'#1d104b'],[84,'#291c64'],[100,'#5920a1']])}</linearGradient>
 <g id="pkg5half">${skyline()}</g></defs>
 <path d="M0 0H500V700H0Z" fill="url(#pkg5sky)"/>
 <use href="#pkg5half"/><use href="#pkg5half" transform="rotate(180 250 350)"/>
 <g transform="translate(250 350)">${record()}</g>`)
}
function side(){
 return canvas(210,`<defs>${fade('side',chrome)}</defs>
 <path fill="${ink}" d="M0 0H210V700H0Z"/>
 <g transform="translate(105 350) rotate(90)">
 ${repeat(2,i=>`<g fill="none" transform="rotate(${180*i})">
 ${repeat(4,j=>`<path stroke="${[cyan,'#569cfb','#cc59f9',pink][j]}" stroke-width="6" d="M-350 ${-15+j*10}H-292L-267 ${10+j*10}"/>`)}
 ${star(-289,-38,2.3,'white')}</g>`)}
 <g transform="translate(0 30)">${title('side','Des Dream Team',494,90)}</g>
 </g>`)
}
export function option(){
 return {name:'Neon Remix',front:cover(),back:reverse(),spine:side(),color:ink}
}
