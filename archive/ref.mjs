// Adapted from Ref() and K.off, Des Simulator b804900, index.html.
// Replay one snap at a time, with the original player paths, odds and scoring.
(() => {
  const sim = document.querySelector('#sim')
  if (!sim) return
  sim.innerHTML = `
    <style>
      #sim .ref-shell{font:500 15px/1.3 system-ui,sans-serif;background:#0b2038;color:#fffaf0;border-radius:18px;padding:14px;box-sizing:border-box;outline-offset:3px;text-align:left;font-variant-numeric:tabular-nums}
      #sim .ref-head,#sim .ref-foot{display:flex;gap:8px;align-items:center;justify-content:space-between}
      #sim .ref-head{font-size:14px;font-weight:700}
      #sim .ref-head strong{font:800 18px/1.2 system-ui;color:#fffaf0}
      #sim .ref-score{color:#8aeeea}
      #sim .ref-field{display:block;margin:10px 0 0;width:100%;height:clamp(135px,26vw,162px);border-radius:10px 10px 0 0}
      #sim .ref-timer{height:4px;background:#244966}
      #sim .ref-timer div{height:100%;background:#4ce0d0;transform-origin:left}
      #sim .ref-copy{font:500 14px/1.25 system-ui,sans-serif;min-height:2.5em;display:flex;align-items:center;margin:7px 0;color:#fffaf0}
      #sim .ref-foot button{font:750 15px/1.1 system-ui,sans-serif;letter-spacing:0;box-sizing:border-box;min-height:44px;padding:9px 4px;margin:0;border-radius:9px;border:0;color:#0b2038;background:#43e2d1;flex:1;cursor:pointer;touch-action:manipulation}
      #sim .ref-foot button+button{background:#fffaf0}
      #sim .ref-foot button:disabled{opacity:.55;cursor:default}
      #sim .ref-foot button:focus-visible,#sim .ref-shell:focus-visible{outline:3px solid #ffd460;outline-offset:2px}
      #sim .ref-foot button:not(:disabled):hover{filter:brightness(1.08)}
      #sim .ref-foot button[hidden]{display:none}
    </style>
    <div class="ref-shell" role="group" aria-label="Ref Des offside challenge" tabindex="-1">
      <div class="ref-head"><strong>Offside?</strong><span class="ref-score">0 points</span></div>
      <canvas class="ref-field" aria-label="Four blue defenders face the red offense at the dashed line. Watch when the first blue defender moves relative to the snap."></canvas>
      <div class="ref-timer"><div></div></div>
      <div class="ref-copy" role="status" aria-live="polite">Did a blue defender move before the snap? You’ll have 2 seconds to call it.</div>
      <div class="ref-foot"><button type="button">Watch the play</button><button type="button" hidden>Slow replay</button></div>
    </div>`
  const el = name => sim.querySelector('.ref-'+name)
  const panel=el('shell'), [left,right]=panel.querySelectorAll('button')
  const canvas=el('field'), c=canvas.getContext('2d'), timer=el('timer').firstElementChild
  const ink='#0b2038', cream='#fffaf0', yellow='#ffd460'
  let p={ts:1,tj:1,j:0,dur:1.55}, question=0, streak=0, score=0, state='idle', time=0, start=0, deadline=0, result='', frame=0

  function draw(k){
    time=k
    const ratio=Math.min(3,window.devicePixelRatio||1)
    const w=Math.round(canvas.clientWidth*ratio), h=Math.round(canvas.clientHeight*ratio)
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const scale=Math.min(h/161,w/230), W=w/scale
    c.setTransform(scale,0,0,scale,w/2-180*scale,h/2-278*scale)
    const s=Math.max(0,k-p.ts), xMin=180-W/2, xMax=180+W/2
    const line=(x,y,u,v,color,width=1)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    const dot=(x,y,color)=>{
      c.fillStyle=color;c.strokeStyle=cream;c.lineWidth=1.5
      c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill();c.stroke()
    }
    const label=(x,y,t,color,size)=>{
      c.fillStyle=color;c.font='800 '+size+'px system-ui';c.textAlign='center';c.fillText(t,x,y)
    }
    c.fillStyle='#16515a';c.fillRect(xMin-1,150,W+2,260)
    for(let y=188;y<=388;y+=40){
      line(xMin,y,xMax,y,'#ffffff33')
      for(const x of [74,286])for(let a=8;a<40;a+=8)line(x-4,y+a,x+4,y+a,'#ffffff55')
    }
    c.setLineDash([7,6]);line(xMin,268,xMax,268,yellow,1.6);c.setLineDash([])
    for(let i=0;i<5;i++)dot(120+i*30,286+Math.min(8,s*60),'#df3748')
    dot(180,326+Math.min(20,s*80),'#df3748')
    for(let i=0;i<4;i++){
      const x=135+i*30,y=250+(i===p.j?Math.min(34,Math.max(0,k-p.tj)*220):Math.min(14,Math.max(0,s-.12)*120))
      dot(x,y,'#1946b0')
      if(i===p.j&&k>=p.tj&&(state==='replay'||state==='done')){
        c.strokeStyle=yellow;c.lineWidth=2.5;c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.stroke()
      }
    }
    c.save();c.translate(180,Math.min(322,272+s*400));c.rotate(.63)
    c.beginPath();c.ellipse(0,0,5,8,0,0,Math.PI*2);c.fillStyle='#8a4229';c.fill()
    c.strokeStyle=cream;c.lineWidth=1;c.stroke();line(0,-4,0,4,cream);for(let y=-2;y<=2;y+=2)line(-2,y,2,y,cream)
    c.restore()
    if(state==='answer')label(180,222,'YOUR CALL',yellow,15)
    else if(s>0&&s<.3&&state!=='done')label(180,222,'HUT!',yellow,18)
    else label(180,222,state==='replay'?'¼ SPEED':'DEFENSE',cream,11)
  }
  function controls(a,b='',disabled=false){
    left.textContent=a;right.textContent=b;right.hidden=!b
    left.disabled=right.disabled=disabled
  }
  function finish(call){
    if(state!=='answer')return
    cancelAnimationFrame(frame)
    const dl=Math.max(0,(deadline-performance.now())/1000)
    if(!dl)call=null
    const ok=call===p.flag
    if(ok)streak++;else streak=0
    const points=ok?Math.round((50+50*dl/2)*(1+.25*Math.min(streak-1,4))):call===null?0:-40
    score+=points
    result=(ok?'Correct! +'+points:call===null?'Time’s up.':'Missed it. −40')+' '+(p.flag?'Flag. He jumped ':'Clean. He moved ')+Math.round(Math.abs(p.ts-p.tj)*1000)+' ms '+(p.flag?'before':'after')+' the snap.'
    el('score').textContent=score+' points'+(streak>1?' · '+streak+' in a row':'')
    done()
  }
  function done(){
    state='done';draw(p.dur);timer.style.transform='scaleX(0)'
    el('copy').textContent=result
    controls('Next play','Slow replay')
  }
  function tick(now){
    if(state==='answer'){
      if(now>=deadline)return finish(null)
      timer.style.transform='scaleX('+Math.min(1,(deadline-now)/2000)+')'
    }else{
      const replay=state==='replay'
      const k=Math.max(0,(now-start)/(replay?4000:1000))+(replay?p.ts-.5:0)
      if(k>=p.dur){
        if(replay)return done()
        state='answer';deadline=now+2000
        el('copy').textContent='Did a blue defender jump early?'
        controls('No flag','Flag');draw(p.dur)
      }else draw(k)
    }
    frame=requestAnimationFrame(tick)
  }
  function play(replay){
    if(!replay){
      const rnd=(a,b)=>a+(b-a)*Math.random()
      const d=Math.max(.3,1-question++*.09),flag=Math.random()<.5
      const ts=rnd(.8,1.15),m=flag?.05+rnd(.08,.22)*d:rnd(.04,.1)
      p={flag,ts,dur:ts+.55,tj:flag?ts-m:ts+m,j:Math.floor(Math.random()*4)}
    }
    panel.focus({preventScroll:true})
    controls('No flag','Flag',true)
    state=replay?'replay':'watch'
    timer.style.transform=replay?'scaleX(0)':'scaleX(1)'
    el('copy').textContent=replay?'The first defender to move is circled in yellow.':'Watch for movement before the ball snaps.'
    start=performance.now();frame=requestAnimationFrame(tick)
  }
  left.onclick=()=>state==='answer'?finish(false):play(false)
  right.onclick=()=>state==='answer'?finish(true):play(true)
  panel.addEventListener('keydown',e=>{
    if(state==='answer'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();finish(e.key==='ArrowRight')
    }
  })
  draw(0)
  if(window.ResizeObserver)new ResizeObserver(()=>draw(time)).observe(canvas)
  else window.addEventListener('resize',()=>draw(time))
})()
