// Thirty-two emblems, in sixteen identical pairs a half-turn apart.
// A tile spans 100 × 120 units. Offset the next rank by half a tile.
import {icon} from '../icons.mjs'
import {at, dot, path, repeat} from './plates.mjs'

const navy = '#081c34', teal = '#16677c'
const ivory = '#fff2d6', cyan = '#71e3e8', coral = '#ff785c'
const flip = half => half + at(0, 0, half, 180)
const use = (name, x=0, y=0) => `<use xlink:href="#lattice-${name}" x="${x}" y="${y}"/>`
const mirror = half => half + '<g transform="scale(-1 1)">' + half + '</g>'

// Opposite arcs share a cubic with half-turn symmetry about (25, -30).
function outline() {
  return flip(mirror(path('M0 -60 C0 -30 50 -30 50 0', 'none', cyan, 1.6)))
}

function weave() {
  const ribs = repeat(4, k =>
    path(`M0 ${-48+k*4} C3 -32 ${46-k*4} -28 ${46-k*4} 0`, 'none', teal, 1.3))
  const leaf = path('M0 -45 Q2 -37 13 -29 Q6 -33 0 -33 Q-6 -33 -13 -29 Q-2 -37 0 -45Z', coral)
  const arc = path('M-27 -11 A29 29 0 0 1 27 -11', 'none', cyan, 1.4) + dot(29,0,2.6,ivory)
  return flip(mirror(ribs) + leaf + arc)
}

function fan() {
  const petal = path('M0 -6 Q-4.5 -14 0 -26 Q4.5 -14 0 -6Z', coral)
  return repeat(7, k => at(0, 0, petal, (k-3)*25)) + dot(0,0,9,navy,ivory,1.5)
}

function borders() {
  const side = repeat(4, k => at(-202, 120*k-180, use('fan'), 90))
  const end = repeat(5, k => at(100*k-200, -302, use('fan'), 180))
  const petals = flip(side+end)
  const rail = (n, x, y, angle) => at(x, y,
    repeat(n, k => use('bead', (k-(n-1)/2)*20)), angle)
  const corners = mirror(at(203, -303, dot(0,0,6,coral,navy,2) + dot(0,0,2,navy)))
  return '<g clip-path="url(#lattice-clip)">' + petals + '</g>' +
    frame(50,12,ivory,2) + frame(32,30,cyan,1.5) +
    flip(rail(20,0,-309,0) + rail(30,-209,0,90) + corners)
}

function emblem(id, color) {
  // Reuse the same strokes as the faces, including the horseshoe's nail marks.
  const mark = icon(id).match(/<path.*?\/>/)[0]
  return '<g transform="scale(1.62) translate(-12 -12)" stroke="' + color + '" fill="none" stroke-width="1.82">' + mark + '</g>'
}

function frame(inset, r, color, weight) {
  return `<rect x="${inset-250}" y="${inset-350}" width="${500-2*inset}" height="${700-2*inset}" rx="${r}" fill="none" stroke="${color}" stroke-width="${weight}"/>`
}

export function latticeBack() {
  const order = [6,3,14,1, 10,11,12, 13,7,5,9, 2,4,0, 15,8]
  let half = '', n = 0
  for (let r = 0; r < 5; r++) {
    const count = r === 4 ? 2 : 4 - r%2
    for (let k = 0; k < count; k++) {
      const x = 100*k - 150 + r%2*50
      half += at(x, 60*r - 240, emblem(order[n++], r%2 ? cyan : ivory))
    }
  }
  const corners = name => [0,100].map(x => [0,120].map(y => use(name, x, y)).join('')).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="500" height="700" viewBox="0 0 500 700" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <clipPath id="lattice-clip"><rect x="-200" y="-300" width="400" height="600" rx="12"/></clipPath>
    <g id="lattice-bead">${path('M-10 0 Q0 -9 10 0 Q0 9 -10 0', 'none',cyan,1.5) + dot(0,0,1.75,ivory)}</g>
    <g id="lattice-fan">${fan()}</g>
    <g id="lattice-knot">${weave()}</g>
    <g id="lattice-pins">${flip(dot(0,-52,2.3,navy,coral,1.3))}</g>
    <pattern id="lattice-field" x="50" y="50" width="100" height="120" patternUnits="userSpaceOnUse">
      <rect width="100" height="120" fill="${navy}"/>
      ${use('knot', 50, 60)}
      ${corners('knot')}
      ${at(50,60,outline())}
      ${use('pins',50,60)}
      ${corners('pins')}
    </pattern>
  </defs>
  <rect width="500" height="700" rx="27" fill="${navy}"/>
  <rect x="50" y="50" width="400" height="600" rx="12" fill="url(#lattice-field)"/>
  ${at(250,350,flip(half))}
  ${at(250,350,borders())}
  </svg>`
}
