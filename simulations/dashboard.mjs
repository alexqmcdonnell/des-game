// Usage and statistical definitions in dashboard.md. Pure analysis, no bot runs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  baseId, cards, consumed, DINER, growth, LAWN_CAP, doubles, edges, neighbors, scoringFor,
  stillId, vertical, YOGA
} from '../lineup-cards.mjs'

const [currentFile, strategyFile, priorFile, lateFile, cappedFile, paceFile] = process.argv.slice(2)
assert(currentFile && strategyFile && priorFile && lateFile && cappedFile, 'Provide rules 16 deals, strategies, rules 14 deals, late Dining replays and rules 15 deals')
const sum = a => a.reduce((s,v) => s+v, 0)
const pct = (x,n) => n ? 100*x/n : null
const avg = (x,n) => n ? x/n : null
const p95 = a => a.sort((a,b) => a-b)[Math.ceil(.95*a.length)-1]
const sizes = [2,3,4,5,6]
const idOf = ({id,name}) => ({
  id, name:name.replace(/ Des$/,''), dealt:0, fair:0, win:0, played:0, final:0, wins:0, baseline:0, playWins:0,
  spots:0, points:0, peak:0, residuals:[]
})
function group(){
  return {
    games:0, seats:0, distribution:[],winningScores:[], margins:Array(8).fill(0), turns:[], laps:[], score:0, winScore:0,
    firstWin:0, firstFair:0, close:0, tied:0, margin:0, comeback:0, outright:0,
    foGain:0, foKeep:0, foMax:0, foPlusFour:0,
    verticalPair:{teams:0,wins:0},
    lawn:{priorTurns:0,cappedTurns:0,over:0,full:0,shorter:0,longer:0},
    investor:{plays:0, guesses:0, hits:0},
    dining:{plays:0, empty:0, cards:0, net:0, buckets:[0,1,2].map(()=>({count:0,net:0,positive:0})), gross:0, max:0, first:0, positive:0, peak:null},
    pairs:new Map(), roles:cards.map(idOf), finishSeats:Array(6).fill(0)
  }
}
function record(game, groups, M){
  const {n,k,opening,played,wins,before,rows,meals,turns,first,investor} = game
  const scores = rows.map(M.score), prev = before.map(M.score)
  const best = Math.max(...scores), lead = Math.max(...prev)
  const tieN = scores.filter(x => x===best).length
  assert.deepEqual(wins, scores.map(x => x===best ? 1/tieN : 0))
  const margin = best-[...scores].sort((a,b) => b-a)[1]
  const unique = new Set(meals.filter(m => m.round===1 && opening[m.seat].includes(DINER)).map(m => m.seat))
  for(const A of groups){
    A.games++
    A.distribution.push(...scores)
    A.winningScores.push(best)
    A.margins[Math.min(7,margin)]++
    A.seats += n
    A.turns.push(turns)
    A.laps.push(turns/n)
    A.score += sum(scores)
    A.winScore += best
    A.firstWin += wins[first]
    A.firstFair += 1/n
    A.close += Number(margin<=2)
    A.tied += Number(margin===0)
    A.margin += margin
    A.outright += Number(scores.every((x,i) => x!==best || prev[i]<lead))
    for(const [guesses,hits] of investor)if(guesses>0){
      A.investor.plays++
      A.investor.guesses += guesses
      A.investor.hits += hits
    }
    const D = A.dining
    D.first += unique.size
    for(const {cards,net,food} of meals){
      const b=D.buckets[Math.min(2,food)]
      b.count++
      b.net+=net
      b.positive+=Number(net>0)
      D.plays++
      D.empty += Number(cards===0)
      D.cards += cards
      D.net += net
      D.gross += 2+cards
      D.positive += Number(net>0)
    }
  }
  const clusters = new Map()
  for(let i=0;i<n;i++){
    const row = rows[i], gain = scores[i]-prev[i]
    const pts = row.map((_,s) => M.localScore(row,s))
    const visible = new Set(row.filter(x => x!=null).map(baseId))
    const kept = row.every((id,s) => id===before[i][s] || (id===stillId && before[i][s]===YOGA))
    for(const A of groups){
      if(row.some((id,s)=>id===14 && row[(s+3)%6]===17)){
        A.verticalPair.teams++
        A.verticalPair.wins+=wins[i]
      }
      A.finishSeats[(i-first+n)%n] += wins[i]
      if(prev[i]<lead) A.comeback += wins[i]
      A.foGain += gain
      A.foMax = Math.max(A.foMax,gain)
      A.foPlusFour += Number(gain>=4)
      A.foKeep += Number(kept)
      for(const id of new Set(played[i])){
        A.roles[id].played++
        A.roles[id].playWins+=wins[i]
      }
      for(const id of visible){
        A.roles[id].final++
        A.roles[id].wins+=wins[i]
        A.roles[id].baseline+=1/n
      }
      for(let s=0;s<6;s++)if(row[s]!=null){
        const role = A.roles[baseId(row[s])]
        role.spots++
        role.points += pts[s]
        role.peak = Math.max(role.peak,pts[s])
        if(role.id===DINER && pts[s]>A.dining.max){
          A.dining.max = pts[s]
          A.dining.peak = {n,k,seat:i,ids:row.map(baseId),points:pts,total:scores[i],count:consumed(row[s]),slot:s}
        }
      }
    }
    for(const id of new Set(opening[i])){
      const z = clusters.get(id) ?? [0,0]
      z[0] += wins[i]-1/n
      z[1]++
      clusters.set(id,z)
      for(const A of groups){
        const role = A.roles[id]
        role.dealt++
        role.fair += 1/n
        role.win += wins[i]
      }
    }
    // Each directed bonus belongs to one edge. Split overlapping doubles on
    // a single target so a Captain and a Ref never claim the same stars twice.
    const boost = row.map((id,s) => neighbors[s].filter(t => doubles(row[t],id,vertical(row,s,t))).length)
    const linked = new Set()
    for(const [s,t] of edges){
      const u = row[s], v = row[t], vert = vertical(row,s,t)
      if(u==null || v==null) continue
      let value = M.gain(u,v,vert)+M.gain(v,u,vert)
      if(doubles(v,u,vert)) value += pts[s]/(2*boost[s])
      if(doubles(u,v,vert)) value += pts[t]/(2*boost[t])
      if(value<=0) continue
      const [a,b] = [baseId(u),baseId(v)].sort((a,b) => a-b)
      const key = a*cards.length+b
      for(const A of groups){
        if(!A.pairs.has(key)) A.pairs.set(key,{a,b,count:0,bonus:0,wins:0,teams:0,expected:0})
        const p = A.pairs.get(key)
        if(!linked.has(key)){
          p.teams++
          p.wins+=wins[i]
          p.expected+=1/n
        }
        p.count++
        p.bonus += value
      }
      linked.add(key)
    }
  }
  for(const [id,res] of clusters)for(const A of groups) A.roles[id].residuals.push(res)
}

function roleSummary({id,name,dealt,fair,win,played,final,points,peak,spots,residuals},seats){
  const diff = avg(win-fair,dealt)
  // Game-clustered sandwich estimate for a ratio of sums. The factor is
  // 1.96 standard errors × 100 to express the half-width in percentage points.
  const ci = dealt ? 196*Math.sqrt(sum(residuals.map(([w,k]) => (w-k*diff)**2)))/dealt : null
  return {id,name,dealt,win:pct(win,dealt),fair:pct(fair,dealt),lift:pct(win-fair,dealt),ci,
    played:pct(played,seats),final:pct(final,seats),points:avg(points,spots),peak,spots}
}
function describe(scores){
  scores.sort((a,b)=>a-b)
  const count=scores.length, mean=sum(scores)/count
  const bins=Array(scores.at(-1)+1).fill(0)
  for(const score of scores) bins[score]++
  assert.equal(sum(bins),count)
  const sd=Math.sqrt(sum(scores.map(v=>(v-mean)**2))/count)
  const q=p=>scores[Math.ceil(count*p)-1]
  return {count,mean,sd,bins,min:scores[0],q1:q(.25),median:q(.5),q3:q(.75)}
}
function summary(A,n){
  const {games,seats,dining:d,investor:v,turns,laps} = A
  const roles = A.roles.map(r => ({
    ...roleSummary(r,seats),copies:cards[r.id].count,teams:r.final,
    winWith:pct(r.wins,r.final),winPlayed:pct(r.playWins,r.played),winning:pct(r.wins,games),
    onWinnersLift:pct(r.wins-r.baseline,games),expected:pct(r.baseline,r.final)
  }))
  const pairs = [...A.pairs.values()].sort((a,b) => b.bonus-a.bonus).map(p => ({a:p.a,b:p.b,count:p.count,teams:p.teams,win:pct(p.wins,p.teams),winning:pct(p.wins,games),lift:pct(p.wins-p.expected,p.teams),points:p.bonus/p.count}))
  return {
    distribution:describe(A.distribution),winningScores:describe(A.winningScores),
    games,seats,margins:A.margins,turns:sum(turns)/games,p95Turns:p95(turns),laps:sum(laps)/games,p95Laps:p95(laps),
    score:A.score/seats, winScore:A.winScore/games, firstWin:pct(A.firstWin,games), firstFair:pct(A.firstFair,games),
    bySeat:n==='all' ? undefined : A.finishSeats.slice(0,n).map(x => pct(x,games)),
    tied:pct(A.tied,games),close:pct(A.close,games),margin:A.margin/games,
    comeback:pct(A.comeback,games),outright:pct(A.outright,games),
    foGain:A.foGain/seats,foKeep:pct(A.foKeep,seats),foMax:A.foMax,foPlusFour:pct(A.foPlusFour,seats),
    verticalPair:{teams:A.verticalPair.teams,win:pct(A.verticalPair.wins,A.verticalPair.teams)},
    investor:{plays:v.plays,guesses:avg(v.guesses,v.plays),hits:avg(v.hits,v.plays),accuracy:pct(v.hits,v.guesses)},
    dining:{
      buckets:d.buckets.map(b=>({n:b.count,net:avg(b.net,b.count),positive:pct(b.positive,b.count)})),plays:d.plays,empty:pct(d.empty,d.plays),cards:avg(d.cards,d.plays),net:avg(d.net,d.plays),
      gross:avg(d.gross,d.plays),max:d.max,peak:d.peak,first:pct(d.first,roles[DINER].dealt),positive:pct(d.positive,d.plays)
    },
    roles,pairs
  }
}
const input = file => readFileSync(file,'utf8').trim().split('\n')
const games = input(currentFile)
assert(games.length && games.length%sizes.length===0)
const groups = Object.fromEntries([...sizes,'all'].map(n => [n,group()]))
const strategy = JSON.parse(readFileSync(strategyFile,'utf8'))
const rules = scoringFor(16)
const prior = input(priorFile), capped = input(cappedFile)
assert.equal(games.length,capped.length)
assert.equal(games.length,prior.length)
const late = input(lateFile).map(line=>JSON.parse(line))
assert(late.length && late.every(g=>g.k>=18000 && g.k<19000))
const lateStats = {
  cases:late.length,
  win:pct(sum(late.map(g=>g.eat.win)),late.length),
  other:pct(sum(late.map(g=>g.other.win)),late.length),
  laps:avg(sum(late.map(g=>(g.eat.turns-g.other.turns)/g.n)),late.length)
}
for(const [i,line] of games.entries()){
  const game = JSON.parse(line), n = sizes[i%sizes.length]
  assert.deepEqual([game.n,game.k],[n,Math.floor(i/sizes.length)])
  const old = JSON.parse(prior[i]), cap = JSON.parse(capped[i])
  assert.deepEqual([cap.n,cap.k,cap.first,cap.opening],[old.n,old.k,old.first,old.opening])
  assert.deepEqual([game.n,game.k,game.first,game.opening],[old.n,old.k,old.first,old.opening])
  const previous = Math.max(...old.rows.flat().map(growth))
  const now = Math.max(...cap.rows.flat().map(growth))
  assert(game.rows.flat().every(id=>growth(id)<=LAWN_CAP))
  assert(now<=LAWN_CAP)
  for(const {lawn} of [groups[n],groups.all]){
    lawn.priorTurns+=old.turns
    lawn.cappedTurns+=cap.turns
    lawn.over+=Number(previous>LAWN_CAP)
    lawn.full+=Number(now===LAWN_CAP)
    lawn.shorter+=Number(cap.turns<old.turns)
    lawn.longer+=Number(cap.turns>old.turns)
  }
  record(game,[groups[n],groups.all],rules)
}
for(const n of [...sizes,'all']){
  const s = summary(groups[n],n)
  assert.equal(sum(s.margins),s.games)
  assert.equal(sum(s.dining.buckets.map(x=>x.n)),s.dining.plays)
  assert(Math.abs(sum(strategy[n].map(x=>x.win-x.fair)))<.01)
  const lawn=groups[n].lawn
  lawn.priorTurns/=s.games
  lawn.cappedTurns/=s.games
  groups[n] = {...s,strategies:strategy[n],lawn}
  if(n==='all')groups[n].late=lateStats
}
const pace=JSON.parse(readFileSync(paceFile,'utf8'))
for(const mode of ['live','starter','opening','catchup','delay']){
  assert.equal(pace[mode].games,pace.live.games)
  assert.equal(pace[mode].allFull,100)
}
groups.all.pace=pace
console.log('export default '+JSON.stringify(groups,(_,x)=>typeof x==='number'?Math.round(x*1000)/1000:x))
