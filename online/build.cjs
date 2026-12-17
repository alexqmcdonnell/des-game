// Build a single Worker module with esbuild. No external runtime libraries.
const {build}=require('esbuild')
const {resolve}=require('node:path')
const {cp}=require('node:fs/promises')
const root=resolve(__dirname,'..')
async function bundle(){
 const dest=resolve(process.argv[2]||'dist')
 const shared={absWorkingDir:root,bundle:true,format:'esm',target:'es2022',charset:'utf8'}
 const ui=await build({...shared,entryPoints:['arcade.mjs'],write:false})
 await build({...shared,entryPoints:['online/worker.mjs'],loader:{'.html':'text'},
  outfile:resolve(dest,'worker/index.js'),plugins:[{
   name:'browser-module',
   setup(b){
    b.onResolve({filter:/^des-client$/},()=>({path:'des-client',namespace:'client'}))
    b.onLoad({filter:/.*/,namespace:'client'},()=>({contents:ui.outputFiles[0].text,loader:'text'}))
   }
  }]})
 await cp(resolve(__dirname,'drizzle'),resolve(dest,'drizzle'),{recursive:true})
}
bundle().catch(e=>{console.error(e);process.exitCode=1})
