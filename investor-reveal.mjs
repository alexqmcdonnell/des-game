// Usually one result. A polling spectator can receive several at once,
// and older games publish a single report containing the whole table.
export function revealGuesses(reports,who,avatar,sound,finish){
 const results=reports.flatMap(({i,audit,eligible})=>audit.rivals.map((seat,k)=>({
  i,seat,guess:audit.guess[k],actual:audit.actual[k],empty:!eligible&&audit.rivals.length===1
 })))
 const dlg=document.createElement('dialog')
 dlg.className='guessReveal'
 dlg.setAttribute('aria-label','Due Diligence results')
 dlg.innerHTML='<button type="button" aria-label="Continue"><span class="guessActor"></span>'+
  '<span class="guessBeat" role="status" aria-atomic="true"></span>'+
  (results.length>1?'<span class="guessTrack" aria-hidden="true">'+results.map(()=>'<i></i>').join('')+'</span>':'')+'</button>'
 const actor=dlg.querySelector('.guessActor')
 const beat=dlg.querySelector('.guessBeat')
 const marks=dlg.querySelectorAll('.guessTrack i')
 let k=0,timer,done=false
 function close(){
  clearTimeout(timer)
  done=true
  dlg.close()
  dlg.remove()
 }
 function next(){
  if(done)return
  clearTimeout(timer)
  if(++k===results.length){close();finish();return}
  show()
 }
 function show(){
  const {i,seat,actual,guess,empty}=results[k]
  const hit=actual===guess
  actor.textContent=(i===0?'Your':who(i)+'’s')+' guess'
  const result=hit?'hit':'miss'
  dlg.dataset.result=result
  dlg.dataset.index=k
  if(marks[k]){
   marks[k].className=result
   marks[k].textContent=hit?'✓':'×'
  }
  beat.innerHTML='<span class="guessTarget">'+avatar(seat)+'<b></b></span>'+
   '<span class="guessStrike"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="'+
   (hit?'M16 40 33 57 65 23':'M20 20 60 60 M20 60 60 20')+'"/></svg></span>'+
   '<strong>'+(hit?'Correct!':'Miss!')+'</strong>'+
   '<span class="guessVs"><span>Guess<b>'+guess+'</b></span><span>Actual<b>'+actual+'</b></span></span>'+
   (hit&&empty?'<span class="guessActor">Empty team</span>':'')
  beat.querySelector('.guessTarget b').textContent=seat===0?'Your hand':who(seat)+'’s hand'
  sound?.play(hit?'guessHit':'guessMiss')
  timer=setTimeout(next,1400)
 }
 dlg.querySelector('button').onclick=next
 dlg.oncancel=e=>{e.preventDefault();next()}
 document.body.append(dlg)
 dlg.showModal()
 show()
 return close
}
