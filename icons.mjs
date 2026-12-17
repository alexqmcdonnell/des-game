// Dream Team card IDs. Labels live next to the symbols, so the SVGs are decorative.
const paths = [
  // Doctor · medical cross
  'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  // DJ · headphones
  'M3 15v-3a9 9 0 0 1 18 0v3M8 12H6a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h2Zm8 0h2a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3h-2Z',
  // Costco · shopping cart
  'M2 3h3l3 13h11M6 7h16l-2 6H7.5M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m9 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  // Disney · castle
  'M3 21V11h5v3h8v-3h5v10ZM2 11l3.5-6L9 11m6 0 3.5-6 3.5 6M9 10V8l3-6 3 6v2M10 21v-2a2 2 0 0 1 4 0v2',
  // Ref · whistle
  'M8 8a6.5 6.5 0 1 0 6.5 6.5L22 12V8h-8v2h-3V8ZM10 14.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12.5 5V2M8.5 5 7 3m9.5 2L18 3',
  // Defender · shield
  'M12 2 3.5 5.5V11c0 5 3.5 8.5 8.5 11 5-2.5 8.5-6 8.5-11V5.5ZM8 11.5l3 3 5-5.5',
  // Jockey · horseshoe
  'M6 3h4C8 7 7 10 7 12.5a5 5 0 0 0 10 0C17 10 16 7 14 3h4c2 3 3 6.5 3 9.5a9 9 0 0 1-18 0C3 9.5 4 6 6 3ZM5.5 9h.1M5 13h.1M7 17h.1M18.4 9h.1M18.9 13h.1M16.9 17h.1',
  // Home Inspector · house and magnifier
  'M2 10 11 2l9 8M4 9v11h5m9-11v1m1.5 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-1 3 3 3',
  // Pickleball · paddle and ball
  'M9 15c-1.5-3-2-5 1-9l2-2q3-3 6 0l2 2q3 3 0 6l-2 2c-4 3-6 2.5-9 1Zm-1-2-6 6 3 3 6-6M5 17l2 2M7 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  // Dinner · serving cloche
  'M2 17h20M4 20h16M3 17a9 9 0 0 1 18 0M12 8V4m-2 0h4M7 14q.5-1.6 2-2.5',
  // Curling · stone and handle
  'M7 5h6q3 0 3 3v1M8 9h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 9ZM2 15h20M5 18h14',
  // Bartender · cocktail
  'M2 5h20L12 15ZM12 15v6m-5 0h10M7 10h10M14 9l5-7',
  // Spreadsheet · grid
  'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 9h18M3 15h18M9 9v12m6-12v12',
  // Pancake · short stack
  'M22 8a10 4.5 0 1 1-20 0 10 4.5 0 1 1 20 0ZM2 12a10 4.5 0 0 0 20 0M2 16q2 5 10 5t10-5M9 7.5l3-1 3 1-3 1Z',
  // Cruise · ship
  'M5 17l-3-6 10-3 10 3-3 6M6 9V5h12v4M10 5V2h4v3m-2 3v9M2 20q2.5 2 5 0 2.5-2 5 0t5 0q2.5-2 5 0',
  // Hiker · mountain peaks
  'M2 20 11 3l5 10 2-3 4 10ZM7 11l3 1 2-2 3 1m1 2-2 3',
  // Pirate · skull and crossbones
  'M8 14v-2a5 5 0 0 1-2.5-4.5C5.5 4 8 2 12 2s6.5 2 6.5 5.5A5 5 0 0 1 16 12v2ZM9.5 8h.25m4.5 0h.25M12 13.5V12M4 16l16 5M4 21l16-5M3.5 14.5l-.8 2.6m.8 5-.8-2.6m17.8-5 .8 2.6m-.8 5 .8-2.6'
]

export function icon(id) {
  if (!Number.isInteger(id) || !paths[id]) return ''
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+paths[id]+'"/></svg>'
}
