// Des of All Trades card IDs. Labels live next to the symbols, so the SVGs are decorative.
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
  // Security · padlock
  'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM12 15v2',
  // Jockey · horseshoe
  'M6 3h4C8 7 7 10 7 12.5a5 5 0 0 0 10 0C17 10 16 7 14 3h4c2 3 3 6.5 3 9.5a9 9 0 0 1-18 0C3 9.5 4 6 6 3ZM5.5 9h.1M5 13h.1M7 17h.1M18.4 9h.1M18.9 13h.1M16.9 17h.1',
  // Home Inspector · house and magnifier
  'M2 10 11 2l9 8M4 9v11h5m9-11v1m1.5 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-1 3 3 3',
  // Pickle · paddle and ball
  'M9 15c-1.5-3-2-5 1-9l2-2q3-3 6 0l2 2q3 3 0 6l-2 2c-4 3-6 2.5-9 1Zm-1-2-6 6 3 3 6-6M5 17l2 2M7 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  // Dining · fork, plate and knife
  'M1 3v5q0 2 2 2t2-2V3M3 3v18M22 21V3q-2 3-2 10h2M18 12a5.5 7 0 1 1-11 0 5.5 7 0 1 1 11 0Z',
  // Skipper · stone and handle
  'M7 5h6q3 0 3 3v1M8 9h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 9ZM2 15h20M5 18h14',
  // Bartender · soda cup
  'M4 7h16M6 7l1.5 15h9L18 7M12 7l1-4 5-1M6.7 13q2.5-2 5.3 0t5.3 0',
  // Investor · grid
  'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 9h18M3 15h18M9 9v12m6-12v12',
  // Pancake · short stack
  'M22 8a10 4.5 0 1 1-20 0 10 4.5 0 1 1 20 0ZM2 12a10 4.5 0 0 0 20 0M2 16q2 5 10 5t10-5M9 7.5l3-1 3 1-3 1Z',
  // Cruise · ship
  'M5 17l-3-6 10-3 10 3-3 6M6 9V5h12v4M10 5V2h4v3m-2 3v9M2 20q2.5 2 5 0 2.5-2 5 0t5 0q2.5-2 5 0',
  // Hiker · mountain peaks
  'M2 20 11 3l5 10 2-3 4 10ZM7 11l3 1 2-2 3 1m1 2-2 3',
  // Santa · gift
  'M3 9h18v4H3ZM5 13v8h14v-8M12 9v12M12 9C10 5 6 5 7 8c.6 1.4 5 1 5 1m0 0c2-4 6-4 5-1-.6 1.4-5 1-5 1',
  // Concert · music notes
  'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 9l11-2',
  // Yoga · lotus
  'M12 20c-4 0-8-3-9-7 3 0 6 1 9 4 3-3 6-4 9-4-1 4-5 7-9 7Zm0-3c-2-2-3-5-3-8 1 1 2 2 3 4 1-2 2-3 3-4 0 3-1 6-3 8ZM12 9q0-3 0-5',
  // Lawn Care · grass
  'M2 21h20M4 21c0-5 1-8 3-10M8 21c0-6-1-10-3-13M12 21c0-7 1-11 4-14M16 21c0-4 2-7 4-8M10 21c0-3 1-5 2-6',
]

paths.push('M4 10l2-5q.4-1 2-1h8q1.6 0 2 1l2 5M2 9l2 1h16l2-1M4 10l-1 2v7h3v-2h12v2h3v-7l-1-2M6 13h2m8 0h2M10 15h4','M3 3h18v18H3zM9 3v12H3m6-6h12m-6 0v12','M9 17V5l12-2v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M5 18 2 6l6 5 4-8 4 8 6-5-3 12zM5 21h14')
export function icon(id) {
  if (!Number.isInteger(id) || !paths[id]) return ''
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+paths[id]+'"/></svg>'
}
