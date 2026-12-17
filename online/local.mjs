// Same request handler and migration as the hosted tables.
// By default only this computer can connect. Use --lan for a trusted home network.
import {networkInterfaces} from "node:os"
import {tableServer} from './node-server.mjs'
const port=Number(process.argv.slice(2).find(a=>/^\d+$/.test(a))||4193)
const lan=process.argv.includes('--lan')
const addresses=Object.values(networkInterfaces()).flat()
 .filter(n=>n.family==='IPv4'&&!n.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(n.address))
 .map(n=>n.address)
const bind=lan?addresses[0]:'127.0.0.1'
if(!bind)throw Error('Connect this computer to your home Wi-Fi, then try again.')
const origins=[bind,...(lan?[]:['localhost'])].map(host=>'http://'+host+':'+port)
tableServer({origins,home:'/index.html'}).listen(port,bind,()=>{
 console.log('Des of All Trades · '+(lan?'Home Wi-Fi':'Local test'))
 console.log('Open http://'+bind+':'+port+'/online.html')
 console.log('Leave this window open until the game ends. Press Ctrl+C to close all tables.')
})
