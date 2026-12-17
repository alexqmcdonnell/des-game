// The same half-turn symmetric cap and glasses appear on every card.
export function option(){
 const color='#071c32'
 const logo=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k}) rotate(-6) " font-family="comic" text-anchor="middle" stroke-linejoin="round">
  <g stroke="#071c32" stroke-width="20" paint-order="stroke fill">
   <text fill="#ff5542" font-size="151" x="5" y="16">DES</text>
   <text fill="#fff9e3" font-size="151">DES</text>
   <text fill="#c12926" font-size="91" x="3" y="90">DREAM TEAM</text>
   <text fill="#ff6556" font-size="91" y="81">DREAM TEAM</text>
  </g>
 </g>`
 const front=`<svg width="100%" height="100%" viewBox="0 0 500 700">
  <image href="dream/cover.webp" width="500" height="700" preserveAspectRatio="xMidYMid slice"/>
  ${logo(241,132,1)}
  <g fill="#fff9e3" stroke="#071c32" stroke-width="4">
   <path d="M81 84l7 23 24 1-20 14 6 23-19-14-20 13 8-22-18-15h24Z"/>
   <path d="M401 47l7 23 24 1-20 14 6 23-19-14-20 13 8-22-18-15h24Z"/>
  </g>
  <path d="M0 664H500V700H0Z" fill="#071c32"/>
  <text x="250" y="689" font-size="20" fill="#c0fff0" font-family="bar" text-anchor="middle" letter-spacing="3">2–6 PLAYERS   •   72 CARDS</text>
 </svg>`
 const spine=`<svg width="100%" height="100%" viewBox="0 0 210 700">
  <rect width="210" height="700" fill="${color}"/>
  <g transform="translate(99 350) rotate(-90)" font-family="comic" font-size="98" fill="#fff6e3" text-anchor="middle">
   <text y="33">DES <tspan fill="#ff6254">DREAM TEAM</tspan></text>
  </g><path d="M30 50h150M30 650h150" stroke="#7df5df" stroke-width="8"/>
 </svg>`
 const back='<svg width="100%" height="100%" viewBox="0 0 500 700"><image href="dream/back.svg" width="500" height="700"/></svg>'
 return {name:'Double Take',front,spine,back,color}
}
