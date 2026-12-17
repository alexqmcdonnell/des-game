import {at,dot,pair,path,plate,repeat,spark} from './plates.mjs'

export function heistBack(){
 const ink='#091425',red='#f3462c',paper='#ffedbb'
 // Each D emerges from underneath its partner and crosses over the opposite bar.
 const d='M-138-126H-22a88 88 0 0 1 0 176h-116Z'
 const crossing='M-22-126A88 88 0 0 1 57.024 0.716'
 const ribbon=path(crossing,'none',ink,64)+path('M-24-126H-22A88 88 0 0 1 56.156 2.444','none',paper,42)
 const twice=shape=>shape+at(0,0,shape,180)
 const weave='<g stroke-linejoin="miter">'+twice(path(d,'none',paper,42))+twice(ribbon)+'</g>'
 const wing=repeat(8,k=>{
  const x=36+k*23
  return path('M'+x+' 36h13L36 '+(49+k*23)+'v-13Z',red)
 })
 const sweep=repeat(18,k=>at(0,0,path('M-8-186L10-186 38-215 12-215Z',k%6===0?paper:red),k*10))
 const band=path('M100 214L278 36H357L100 293Z',red)
  +path('M36 245L245 36H229L36 229Z',paper)
 const half=wing+band+spark(397,110,39,paper)+spark(440,60,15,paper)
 const rim='<rect x="25" y="25" width="450" height="650" rx="10" fill="none" stroke="'+paper+'" stroke-width="4"/>'
 return plate(ink,pair(half)+dot(250,350,226,ink)+pair(at(250,350,sweep,-80))+dot(250,350,174,ink,paper,4)+at(250,350,weave,-18,.76)+rim)
}
