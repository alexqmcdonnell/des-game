// The Hat Rack • a 2½ × 3½ inch, four-ink card back.
// All motifs are drawn in local coordinates, with no external references.
const ink='#0a2035', ivory='#fff0cc', cyan='#51d9dc', coral='#ff7665'
const draw=(d,fill='none',stroke='none',width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const line=(d,color=ink,width=2.5)=>draw(d,'none',color,width)
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const group=(matrix,s)=>'<g transform="'+matrix+'">'+s+'</g>'
const at=(x,y,s)=>group('translate('+x+' '+y+')',s)
const pair=s=>s+group('scale(-1 1)',s)
const spark=(x,y,r,c)=>at(x,y,group('scale('+r+')',draw('M0-1Q.14-.14 .82 0Q.14.14 0 1Q-.14.14-.82 0Q-.14-.14 0-1',c)))

// One recognisable pair of frames throughout. Parallel glints always fall
// from the same side, even though the two lenses are mirror images.
const curls=pair(draw('M-34 56Q-39 54-43 50L-40 61-43 60Q-41 68-35 72Z',ivory))
const spectacles=
 pair(draw('M-40 60Q-24 57-5 61Q-2 62-2 65L-5 77Q-6 82-13 82L-28 82Q-35 81-36 75L-38 66H-40Z',ivory,ink,1.5)+
  draw('M-32 65Q-24 63-9 65L-10 74Q-11 78-15 78H-26Q-30 78-31 75Z',ink))+
 line('M-5 66Q0 63 5 66',ivory,4)+
 pair(dot(36,63,1.3,ink))+
 [-23,18].map(x=>at(x,0,draw('M-6 67H0L-6 74H-8ZM3 67H6L-1 75H-4Z',cyan))).join('')

const bill=(c=ink,edge=ivory)=>draw('M-34 46Q0 39 34 46L39 53Q39 58 28 56Q0 51-28 56Q-39 58-39 53Z',c,edge,2)
const cap=c=>draw('M-33 47V39C-33 5 33 5 33 39V47Z',c)+
 dot(0,13,3.2,c)+pair(line('M6 14Q17 20 17 45',ink,2.1)+dot(23,29,1.8,ink))
const anchor=c=>line('M0-4V9M-5-2H5M-9 2Q-7 8 0 9Q7 8 9 2M-6 3-9 1-10 4M6 3 9 1 10 4',c,2.5)+
 draw('M0-4a3 3 0 1 0 0-6a3 3 0 1 0 0 6','none',c,2.5)

// The hats follow the face-art role IDs. Each has its own silhouette.
const hats=[
 // Doctor · tied scrub cap
 draw('M29 40Q49 25 46 35Q42 41 34 43Q49 44 48 52Q40 52 29 44Z',cyan)+
 draw('M-34 52L-36 37Q-31 29-30 23Q-30 18-19 16L12 11Q26 10 27 19L35 39L32 51Q-5 45-34 52Z',cyan)+
 line('M-35 41Q-11 33 13 16M2 34 23 17M-24 46Q0 39 34 44M-28 26-13 28',ink,2.6)+
 line('M-24 22-11 20',ivory,2.6)+dot(34,43,3.6,ivory),
 // DJ · reversed snapback and headphones
 line('M-39 66V43C-39-4 39-4 39 43V66',ivory,6)+
 draw('M-33 51V39C-33 5 33 5 33 39V51Z',coral)+
 line('M0 14V27M-32 41H32')+
 draw('M-15 43Q-14 29 0 29Q14 29 15 43Z',ink)+
 draw('M-16 43H16V51H-16Z',ivory)+
 [-10,-5,0,5,10].map(x=>dot(x,47,1.3,ink)).join('')+
 pair(draw('M35 48Q47 47 48 55V72Q47 80 35 79Z',cyan,ink,2)+line('M43 53V74',ink,2.2)),
 // Costco · striped warehouse cap
 cap(ink)+line('M-33 45V36C-33 6 33 6 33 36V45',cyan,3.4)+
 pair(line('M8 15Q17 22 17 40',cyan,1.9)+dot(23,29,1.9,ivory))+
 line('M-9 26H9M-9 32H9',coral,3.7)+bill(ink,cyan)+line('M-33 51Q0 43 33 51',ivory,2.3),
 // Disney · night-sky cap
 draw('M-33 48V39C-31 12-1 9 15 16Q32 21 34 47Z',cyan)+
 line('M0 15Q15 21 14 47M22 30H23')+dot(1,14,3,cyan)+
 spark(-7,30,10,ink)+spark(3,23,4,ivory)+spark(-18,35,4,ivory)+
 draw('M33 45Q4 39-31 45L-44 51Q-47 54-41 56Q-11 49 33 50Z',ink,ivory,2.3),
 // Ref · striped panels
 cap(ivory)+pair(line('M15 18Q25 27 25 44',ink,3.5))+line('M0 14V43',ink,3.5)+bill(),
 // Defender · shield cap
 draw('M-34 48L-33 27Q0 1 33 27L34 48Z',ink,cyan,3)+
 pair(line('M16 18Q23 27 23 44',cyan,2))+
 draw('M0 20L12 24Q12 37 0 41Q-12 37-12 24Z',ivory)+
 draw('M0 24L7 27Q7 34 0 37Z',coral)+bill(cyan,ink),
 // Jockey · check silk and racing goggles
 draw('M-35 49C-34-1 34-1 35 49Z',coral)+dot(0,11,4,coral)+
 draw('M0 11L10 21L0 31L-10 21ZM-20 14L-10 21L-20 31L-29 24ZM20 14L29 24L20 31L10 21Z',ink)+
 line('M-33 35H33',ink,6)+
 pair(draw('M-31 31Q-18 25-4 31L-5 38Q-7 44-14 44H-24Q-29 44-31 31Z',cyan,ink,3))+
 line('M-18 32-25 39M24 32 17 39',ivory,3)+bill(coral,ink),
 // Contractor · ridged hard hat
 draw('M-35 47L-34 39Q-30 14 0 14Q30 14 34 39L35 47Z',coral)+
 pair(draw('M-24 22-18 21-16 42H-22Z',ink)+line('M-29 40-28 35',ivory,2.8))+
 draw('M-9 40-10 15Q0 10 10 15L9 40',coral,ink,3)+
 line('M-5 18V34',ivory,3)+
 draw('M-36 45Q0 42 36 45L42 50V54H-42V50Z',coral,ink,2.3)+line('M-35 49H18',ivory,2.4),
 // Pickle · backwards court cap
 draw('M-34 51L-36 39Q-35 16-6 13Q23 10 31 30L36 51Z',cyan)+
 line('M-33 37Q-16 21-6 13L-4 25M-32 42H33')+
 draw('M-17 43Q-15 28 0 28Q15 28 17 43Z',ink)+dot(-5,13,3,cyan)+
 draw('M-35 42H36V52H-35Z',ivory)+dot(4,47,7.2,coral)+
 [-25,-18,-11].map(x=>dot(x,47,2,ink)).join('')+
 line('M5 44 1 49M8 47 6 49',ink,1.5),
 // Dinner · formal fedora
 draw('M-34 47L-27 18Q-25 10-15 13Q0 18 15 13Q25 10 27 18L34 47Z',ink,ivory,2.6)+
 pair(line('M26 20 15 28',ivory,2.1))+
 draw('M-31 32Q0 36 31 32L33 46H-33Z',coral)+
 draw('M-45 45Q0 49 45 45Q43 55 0 54Q-43 55-45 45Z',ink,ivory,2.6)+
 line('M18 36V43',ink,3),
 // Skipper · maple toque
 draw('M-33 48Q-31 15 0 15Q31 15 33 48Z',coral)+
 draw('M0 0L4 4L10 3L10 9L13 13L7 16L4 21L-2 18L-8 20L-9 15L-14 12L-10 7L-9 2L-3 4Z',coral,ink,1.6)+
 line('M-3 8 1 12 4 8M-25 29Q0 25 25 29',ivory,3)+
 draw('M-34 34Q0 29 34 34L36 53Q0 49-36 53Z',coral,ink,2.5)+
 draw('M0 31L3 36L6 34L5 40L10 38L9 41L12 42L5 46L6 48L1 47V50H-1V47L-6 48L-5 46L-12 42L-9 41L-10 38L-5 40L-6 34L-3 36Z',ivory),
 // Bartender · ribboned straw Panama
 draw('M-31 45L-24 21Q-22 11-10 13Q0 17 10 13Q22 11 24 21L31 45Z',ivory)+
 draw('M-27 29Q0 32 27 29L30 42H-30Z',coral)+
 draw('M-45 47Q0 33 45 47Q41 55 0 54Q-41 55-45 47Z',ivory,ink,2.5)+
 line('M-18 23Q0 26 18 23M-31 49Q-8 44 16 47',ink,1.9)+
 draw('M-24 36-16 21-13 24-21 38Z',cyan,ink,1.5),
 // Spreadsheet · accountant's green eyeshade
 draw('M-35 38Q-39 23-15 17Q16 6 32 24Q37 32 34 40L-35 45Z',ink,cyan,2.8)+
 line('M-25 31Q-17 18 1 13Q23 20 21 33',cyan,2)+dot(1,14,3,ivory)+
 draw('M-35 35Q0 30 35 35L35 44H-35Z',ivory)+
 draw('M-33 41H33L28 54L-28 54Z',cyan,ink,2.2)+line('M-15 44-21 50M-8 44-14 50',ivory,2.8),
 // Chef · pleated toque
 draw('M-29 54L-30 37C-54 28-37 3-19 13C-10-2 10-2 19 13C37 3 54 28 30 37L29 54Z',ivory)+
 pair(line('M-19 13Q-23 21-18 26M-22 31-18 41M-9 31-7 41'))+
 line('M-29 42Q0 37 29 42')+line('M-26 49Q-4 46 15 48',cyan,3.2),
 // Captain · peaked cap and anchor badge
 draw('M-30 46L-39 29Q-40 22-28 19L0 10L28 19Q40 22 39 29L30 46Z',ivory)+
 draw('M-34 34Q0 28 34 34L32 45H-32Z',ink)+bill(ink,ivory)+
 line('M-28 38Q0 45 28 38',coral,3)+dot(0,31,14,ink)+at(0,31,anchor(ivory)),
 // Hiker · ribbed watch cap
 draw('M-32 44Q-31 24-20 19L-11 14Q2 6 15 15L23 20Q31 26 32 44Z',cyan)+
 pair(line('M-8 14Q-13 19-14 35M-21 20Q-23 25-24 35'))+line('M0 12V35')+
 draw('M-35 34Q0 29 35 34L36 53Q0 49-36 53Z',cyan,ink,2.4)+
 pair(line('M-28 38-29 48M-21 37-22 47M-14 37-15 47',ink,2))+
 draw('M-10 37H10V47H-10Z',ivory)+draw('M-8 46-2 38 1 43 5 40 8 46Z',ink)
]

// Small dividers carry a second clue without adding lettering.
const cues=[
 c=>line('M-16 0H-9L-5-6L0 9L5-10L8 0H16',c,3),
 c=>line('M-15 2V-2M-10 6V-6M-5 3V-3M0 10V-10M5 6V-6M10 8V-8M15 2V-2',c,3),
 c=>line('M-14-9H-10L-6 4H9L13-5H-8M0-5V3M6-5 5 3',c,2.4)+dot(-4,9,2.3,c)+dot(7,9,2.3,c),
 c=>draw('M-14 9V-1L-10-8L-6-1V2H-4V-4L0-13L4-4V2H6V-1L10-8L14-1V9H3V6A3 3 0 0 0-3 6V9Z',c),
 c=>draw('M-4-4H14V1L4 3A8 8 0 1 1-4-4',c)+dot(-4,4,3.5,ink)+line('M-4-8V-12M1-7 4-10M-9-7-12-10',c,2),
 c=>draw('M-10-2H10V10H-10Z',c)+line('M-6-2V-5A6 6 0 1 1 6-5V-2',c,3)+dot(0,3,2,ink)+line('M0 3V7',ink,2.4),
 c=>line('M-7-8Q-15 8 0 9Q15 8 7-8',c,6)+pair(dot(-9,1,1.1,ink)+dot(-6,6,1.1,ink)),
 c=>group('rotate(-35)',draw('M-14-4H3L8-8H12V8H8L3 4H-14Z',c)+line('M7-6V6',ink,2)+line('M16-6 19-8M16 0H20M16 6 19 8',c,2)),
 c=>group('rotate(41)',draw('M-7-10Q0-13 7-10V0Q7 4 2 6V13H-2V6Q-7 4-7 0Z',c))+dot(-9,-7,3.5,c),
 c=>draw('M-14-8 0-2 14-8V8L0 2-14 8Z',c)+dot(0,0,5.2,ink)+dot(0,0,3.1,c),
 c=>draw('M-14 3Q-13-4-8-4H8Q13-4 14 3Q14 9 8 9H-8Q-14 9-14 3Z',c)+line('M-5-9H2Q6-9 6-4',c,3)+line('M-14 3H14',ink,2.2),
 c=>draw('M-12-6H12L0 5Z',c)+line('M0 3V10M-7 10H7M3-3 9-11',c,2.6)+dot(-7,-9,4,c),
 c=>line('M-12 9V5M-5 9V1M2 9V3M9 9V-2',c,4)+line('M-13-2-5-8 2-4 12-11M6-11H12V-6',c,2.5),
 c=>draw('M-13-4Q-13-9 0-9Q13-9 13-4Q13 0 0 0Q-13 0-13-4Z',c)+draw('M-5-4 0-6 5-4 0-2Z',ink)+line('M-12 1Q0 5 12 1M-12 6Q0 10 12 6',c,2.8),
 c=>draw('M-14-1 0-4 14-1 9 6H-9Z',c)+line('M-7-5V-8H7V-5M0-8V-12M-12 10Q-9 7-6 10T0 10T6 10T12 10',c,2.2),
 c=>draw('M-17 8-5-10 1-1 7-7 17 8Z',c)+draw('M-10 1-5-6 0 1-5-1Z',ink)
]

// Four drawn-in corners and a perforated seam at each row change.
const corner=line('M0-318H194Q194-298 218-298V0',ivory,2.6)+spark(210,-310,7,coral)
const frame=at(250,350,pair(corner+group('scale(1 -1)',corner)))
const cast=[13,1,0,9, 3,5,10,11, 6,4,2,15, 12,8,14,7]
export function capsBack(){
 const rack=cast.map((id,k)=>{
  const x=k%4,y=Math.floor(k/4),accent=(x+y)%2?cyan:coral
  return at(88+108*x,53+156*y,hats[id]+(id===1?'':curls)+spectacles+
   at(0,109,cues[id](accent)+pair(line('M25 0H34',accent,1.7)+dot(39,0,1.6,accent))))
 }).join('')
 const seams=[0,1,2].map(n=>at(250,194+156*n,
  [-108,0,108].map(x=>spark(x,0,7,ivory)).join('')+
  [-162,-54,54,162].map(x=>at(x,0,line('M-35 0H35',cyan,1.1))).join(''))).join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700" width="500" height="700" stroke-linecap="round" stroke-linejoin="round">'+
  '<rect width="500" height="700" rx="27" fill="'+ink+'"/>'+
  frame+rack+seams+'</svg>'
}
