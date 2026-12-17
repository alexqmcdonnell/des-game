// Matching tuck-box ornaments for lattice.mjs. All coordinates are local
// to each fragment, with no shared IDs, clip paths, CSS or external images.
import {icon} from '../icons.mjs'
import {at, dot, path, repeat} from './plates.mjs'

const navy = '#081c34', teal = '#16677c', ivory = '#fff2d6'
const cyan = '#71e3e8', coral = '#ff785c'
const round = art => `<g stroke-linecap="round" stroke-linejoin="round">${art}</g>`

// The outer edge starts at (0,0). The band is 20 × scale deep, with a
// transparent opening. Adjust link pitch to fit whole repeats on each side.
export function frame(w, h, options = {}) {
  const scale = Math.min(options.scale ?? 1, w/64, h/64)
  const width = w/scale, height = h/scale
  const rim = (d, radius, color, weight) =>
    `<rect x="${d}" y="${d}" width="${width-2*d}" height="${height-2*d}" rx="${radius}" fill="none" stroke="${color}" stroke-width="${weight}"/>`
  const bead = path('M-10 0 Q0 -9 10 0 Q0 9 -10 0', 'none', cyan, 1.5) + dot(0,0,1.75,ivory)
  const pin = dot(0,0,6,coral,navy,2) + dot(0,0,2,navy)
  function rail(length) {
    const n = Math.round(length/20)
    const links = repeat(n, i => at(10+20*i,0,bead))
    return `<g transform="scale(${length/(20*n)} 1)">${links}</g>`
  }
  const rails = at(19,10,rail(width-38)) + at(width-10,19,rail(height-38),90)
  const pins = at(16,16,pin) + at(width-16,16,pin)
  const trim = rails + at(width,height,rails,180) + pins + at(width,height,pins,180)
  return at(0,0,round(rim(10,21,navy,18) + rim(1,30,cyan,1.5) + rim(19,12,ivory,2) + trim),0,scale)
}

// The radius includes the outline. The small dots and twin arcs are the
// same ones that flank each emblem on the card back.
export function medal(id, x, y, r) {
  const mark = icon(id).match(/<path.*?\/>/)[0]
  const glyph = `<g transform="scale(1.85) translate(-12 -12)" stroke="${ivory}" fill="none" stroke-width="1.82">${mark}</g>`
  const arc = path('M-27 -11 A29 29 0 0 1 27 -11', 'none', cyan, 1.4)
  const leaf = path('M0 -38 Q2 -34 12 -29 Q0 -35 -12 -29 Q-2 -34 0 -38Z', coral)
  const ribs = repeat(2,k=>at(0,0,
    path('M-15 -29 A33 33 0 0 0 -15 29 M-19 -30 A35.5 35.5 0 0 0 -19 30','none',teal,1.3),180*k))
  const half = arc + leaf + dot(29,0,2.6,ivory)
  return at(x,y,round(dot(0,0,39,navy,cyan,2) + ribs + half + at(0,0,half,180) + glyph),0,r/40)
}

// Complete the short fans at the edges of the back into one round bloom.
export function rosette(x, y, r) {
  const petal = path('M0 -6 Q-4.5 -14 0 -26 Q4.5 -14 0 -6Z', coral)
  const petals = repeat(14, i=>at(0,0,petal,i*360/14))
  return at(x,y,round(petals + dot(0,0,9,navy,ivory,1.5) + dot(0,0,3,cyan)),0,r/26)
}
