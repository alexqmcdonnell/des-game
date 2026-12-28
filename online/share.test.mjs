import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sharePage} from '../lobby-share.mjs'

test('invite unfurls use the host name, never the room fragment',()=>{
 const html=readFileSync(new URL('../online.html',import.meta.url),'utf8')
 const page=path=>sharePage(new URL(path,'https://desgame.ca'),html)
 const invite=page('/online.html?host=Alex#ABCDEFGHJK')
 assert.equal(invite.split('Join Alex’s game · Des of All Trades').length,4)
 assert(!invite.includes('ABCDEFGHJK'))
 assert.match(invite,/og:url" content="https:\/\/desgame.ca\/online.html\?host=Alex"/)
 assert.equal(page('/online.html?host=%3Cbad%3E'),undefined)
 assert.equal(page('/online.html'),undefined)
 assert.equal(page('/index.html?host=Alex'),undefined)
})
