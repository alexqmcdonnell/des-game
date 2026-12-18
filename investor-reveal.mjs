// A single published report drives the sequence. No hand counts are available
// to the client while any guesses are still outstanding.
export function revealGuesses(event,who,avatar,sound,finish){
 const {rivals,guess,actual}=event.audit
 const dlg=document.createElement('dialog')
 dlg.className='guessReveal'
 dlg.setAttribute('aria-label','Due Diligence results')
 dlg.innerHTML='<button type="button" aria-label="Continue"><span class="guessActor"></span>'+
  '<span class="guessBeat" role="status" aria-atomic="true"></span>'+
  '<span class="guessTrack" aria-hidden="true">'+rivals.map(()=>'<i></i>').join('')+'</span></button>'
 const actor=dlg.querySelector('.guessActor')
 actor.textContent=(event.i===0?'Your':who(event.i)+'’s')+' '+(rivals.length===1?'guess':'guesses')
 const beat=dlg.querySelector('.guessBeat')
 const marks=dlg.querySelector('.guessTrack').children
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
  if(++k===rivals.length){close();finish();return}
  show()
 }
 function show(){
  const seat=rivals[k],hit=actual[k]===guess[k]
  const result=hit?'hit':'miss'
  dlg.dataset.result=result
  dlg.dataset.index=k
  marks[k].className=result
  marks[k].textContent=hit?'✓':'×'
  beat.innerHTML='<span class="guessTarget">'+avatar(seat)+'<b></b></span>'+
   '<span class="guessStrike"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="'+
   (hit?'M16 40 33 57 65 23':'M20 20 60 60 M20 60 60 20')+'"/></svg></span>'+
   '<strong>'+(hit?'Correct!':'Miss!')+'</strong>'+
   '<span class="guessVs"><span>Guess<b>'+guess[k]+'</b></span><span>Actual<b>'+actual[k]+'</b></span></span>'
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
