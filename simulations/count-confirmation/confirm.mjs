// Re-run the count experiment on the upgraded Rally opponents, preserving
// the exact analysis functions and deck pairing from the original tournament.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=new URL('../swing-decks/',import.meta.url)
const read=f=>readFileSync(new URL(f,folder),'utf8')
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const revision='46171455cc0724da300d332a6dd72a516420923d'
const trial=read('trial.mjs').replace('45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc',revision)
 .replace("new URL('../../',import.meta.url)","new URL('../../',"+JSON.stringify(folder.href)+")")
assert(trial.includes(revision))
const program=read('run.mjs').replace('./trial.mjs',uri(trial))
const count=Number(process.argv[2]||13824)
const policy=process.argv[3]||'balanced'
const rallies=process.argv[4]==='rallies'
const options=rallies?'Pickle-Bartender,Pickle-Skipper':'Costco-Hiker,Contractor-Skipper,Costco-Hiker+Contractor-Skipper'
process.argv.splice(2,process.argv.length,rallies?'prize32':'confirm32',policy,String(count),options)
await import(uri(program))
