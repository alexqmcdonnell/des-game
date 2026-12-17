// Index, order and proof colour are shared across digital and print editions.
const washes=['#c4dada','#e4d9cc','#c5c8d0','#f0dac5','#d8cfe4','#c9e5df','#e5c9cf','#c8e7eb','#d3e0fc','#e7daba']
export const options=await Promise.all(washes.map(async(wash,i)=>({
 ...(await import('./'+(i+1)+'.mjs?v=21')).option(),wash,number:String(i+1).padStart(2,'0')
})))
