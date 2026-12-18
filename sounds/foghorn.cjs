// node sounds/foghorn.cjs | ffmpeg -f f32le -ar 44100 -ac 1 -i - -b:a 112k -map_metadata -1 -y sounds/14.mp3
// Two brass bells, a breath of air at the valve, and reflections over water.
const rate=44100,signal=new Float32Array(Math.round(1.86*rate))
let seed=17
const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1
const tau=2*Math.PI
for(const [pitch,level,onset] of [[112,.9,0],[149.6,.58,.037],[224.7,.17,.017]]){
 let phase=0,air=0
 for(let i=0;i<signal.length;i++){
  const t=i/rate-onset
  if(t<0)continue
  const tail=Math.max(0,t-1.03)
  const amp=(1-Math.exp(-t*30))*Math.exp(-tail*10)*(1+.023*Math.sin(tau*3.1*t))
  phase+=tau*pitch*(1-.05*Math.exp(-t*22)+.0019*Math.sin(13*t)-.042*(1-Math.exp(-9*tail)))/rate
  air=.84*air+.16*noise()
  let value=0
  const harmonics=[1,.88,.67,.46,.24,.13,.085,.048,.024]
  for(const [n,gain] of harmonics.entries())
   value+=gain*Math.sin(phase*(n+1)+n*.62)*Math.exp(-tail*n*2)
  signal[i]+=level*amp*(Math.tanh(.6*value)+air*(.055+.35*Math.exp(-t*17)))
 }
}
const out=signal.map((v,i)=>v+.17*(signal[i-5867]||0)+.1*(signal[i-12003]||0)+.055*(signal[i-18459]||0))
const rms=Math.sqrt(out.reduce((sum,x)=>sum+x*x,0)/out.length)
process.stdout.write(Buffer.from(out.map(x=>x*.095/rms).buffer))
