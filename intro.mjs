const dreamArt=id=>window.artURL?.('dream/'+id+'.webp')??'dream/'+id+'.webp?v=17'
// Per-game quick starts. The longer rules and card guides stay at the table.
export const guides = {
  lineup: ['Des Dream Team', 6, 'Build the ultimate team of Deses. Highest score wins.',
    ['Start with 3 cards', 'Play one Des from your hand onto your team. Use his power, then draw 1. Keep extras.'],
    ['Build two rows of three', 'Fill empty spots first. Once full, replace a teammate or pass. Gifts and moves never trigger play powers.'],
    ['Finish with six each', 'After each turn, check the teams. When everyone has six, add up the stars.']],
  sevens: ['Three Sevens', 4, 'Make three different sets of three cards that add up to seven.',
    ['Build your team', 'Play one Des and use his power. A Food and a shared Trick are optional.'],
    ['Make a seven', 'Bank one trio per turn. Make 1 + 2 + 4, 1 + 3 + 3 and 2 + 2 + 3 once each.'],
    ['Protect your cards', 'Banked cards are safe. Discard a Defender to stop an attack.']],
  deal: ['Des Club Deal', 12, 'Complete three different clubs to win.',
    ['Play up to two cards', 'Play a Des for his power. Match him with his club partner to protect both.'],
    ['Cover your bills', 'Bank money or actions. Pay bills from your bank first, then with unpaired Deses.'],
    ['Keep a Defender handy', 'Discard a Defender from your hand to stop an attack.']],
  match: ['Des Double Trouble', 8, 'Empty your hand twice to win.',
    ['Pick a pile', 'Match the color or number on either pile. If you can’t play, draw one and pass.'],
    ['Start a rally', 'A 2 makes the next player draw two or respond on that pile. A matching 2 or 3 raises the penalty.'],
    ['Get out of trouble', 'A 3 reverses play. A matching 1 or wild Defender ends the rally. If stuck, draw the penalty and pass.']],
  flip: ['Des Double Dare', 6, 'Bank the most points over four heats.',
    ['Choose your starter', 'Keep one Des. Then flip for more points or bank your score and sit out the heat.'],
    ['Watch the odds', 'A repeated name can wipe out your run. Matching numbers are safe.'],
    ['Go for a bonus', 'Add up the numbers. A duo adds three points. Six different Deses earn three more and bank automatically.']],
  boom: ['Party Crash', 1, 'Reach eight applause, then finish the round. Highest score wins.',
    ['Play a power', 'You may use one card before drawing. Save Defender for a Cake Crash.'],
    ['Press your luck', 'Each safe draw earns one applause. Bank your pot or risk another draw, up to three draws total.'],
    ['Dodge the cake', 'Cake costs your pot and three banked points. Defender only saves you on a required draw.']],
  secret: ['Secret Des', 7, 'Solve three cases to trigger the end. Most cases wins after the round.',
    ['Hide your identity', 'Keep your number secret. The three cards in your hand are leads.'],
    ['Choose a suspect', 'Play a lead and pick a rival. Use the clues in your notebook to guess their number.'],
    ['Use every guess', 'A miss rules out a number for everyone. A hit scores a case and the rival draws another identity.']],
  draft: ['Des After Hours', 11, 'Score the most points over three rounds.',
    ['Pick one, pass two', 'Choose a Des in secret. Reveal together, pass the other two and draw one. Four picks make a lineup.'],
    ['Build a combo', 'Choose different Party roles, pair Crew cards for five points, or take the lead in Sports for a bonus.'],
    ['Catch an Encore', 'Pick the same Des as a rival at the same time and you both earn two extra points.']]
}

const style = `
.quickStart .exampleRow{margin:14px 0 0;background:#f0f6f4;border-radius:12px;padding:10px;text-align:center}
.quickStart .exampleRow div{display:flex;align-items:stretch;justify-content:center;gap:4px}
.quickStart .exampleRow span{display:grid;flex:1;justify-items:center;gap:3px;padding:6px 0;border-radius:7px;background:white;font:500 12px/1.25 system-ui,sans-serif}
.quickStart .exampleRow span:nth-child(2){color:#07564d;box-shadow:inset 0 0 0 1.5px #08695e}
.quickStart .exampleRow img{width:42px;height:42px;object-fit:cover;object-position:50% 10%;border-radius:6px}
.quickStart .qsSymbol{display:grid;place-items:center;background:#e9f5f1;color:#08695e}
.quickStart .qsSymbol svg{width:58%;height:58%}
.quickStart .exampleRow figcaption{text-wrap:balance;font:500 13px/1.35 system-ui,sans-serif;color:#08695e;margin-top:7px}
@media(max-height:690px){.quickStart .exampleRow svg{display:none}dialog.quickStart:has(.exampleRow) ol{margin:10px 0 12px;padding-top:10px;gap:8px}}
dialog.quickStart {
  position:fixed; inset:0; margin:auto; width:min(465px,94vw); max-width:none; max-height:94dvh;
  padding:0; border:0; border-radius:20px; background:white; color:#172429;
  box-shadow:0 16px 60px #10282426; text-align:left; font:400 15px/1.48 system-ui,sans-serif;
  letter-spacing:normal; overscroll-behavior:contain;
}
dialog.quickStart::backdrop { background:#12282e66; backdrop-filter:blur(5px) }
.quickStart .qsHeading { display:flex; align-items:center; gap:18px; padding:28px 30px 0 }
.quickStart .qsHero { flex:0 0 76px; height:76px; border-radius:50%; overflow:hidden }
.quickStart .qsHero img { width:100%; height:100%; object-fit:cover; object-position:var(--focus) center; max-width:none }
.quickStart .qsHeading span { font:500 14px/1.4 system-ui,sans-serif; color:#08695e }
.quickStart .qsHeading h2 {
  font:550 clamp(22px,5.8vw,26px)/1.16 system-ui,sans-serif; letter-spacing:-.045em;
  color:#172429; text-align:left; margin:3px 0 0; text-transform:none;
}
.quickStart .qsBody { padding:20px 30px 28px }
.quickStart .qsGoal { margin:0; font:400 18px/1.35 system-ui,sans-serif; color:#172429; text-wrap:pretty }
.quickStart ol { list-style:none; padding:20px 0 0; margin:20px 0 25px; display:grid; gap:16px; border-top:1px solid #dde6e4 }
.quickStart li { display:grid; grid-template-columns:26px 1fr; gap:12px; color:#435256 }
.quickStart li span {
  display:grid; place-items:center; width:26px; height:26px; background:#e8f4f1;
  color:#08695e; border-radius:50%; font:500 14px system-ui,sans-serif;
}
.quickStart li b { display:block; font:550 16px/1.25 system-ui,sans-serif; color:#172429; margin:2px 0 3px }
.quickStart .qsStart {
  display:block; width:100%; padding:13px; background:#08695e; border:0; box-shadow:none;
  color:#fff; font:500 16px/1.35 system-ui,sans-serif; letter-spacing:normal; border-radius:10px; cursor:pointer;
}
.quickStart .qsStart:hover { background:#07564d; outline:none; filter:none }
.quickStart .qsStart:focus-visible { outline:2px solid #08695e; outline-offset:3px }
@media(max-width:470px),(max-height:700px){
  dialog.quickStart { font-size:14px; line-height:1.38 }
  .quickStart .qsHeading { padding:20px 20px 0; gap:14px }
  .quickStart .qsHero { flex-basis:62px; height:62px }
  .quickStart .qsBody { padding:16px 20px 20px }
  .quickStart .qsGoal { font-size:17px }
  .quickStart ol { gap:12px; margin:16px 0 20px; padding-top:15px }
  .quickStart li b { font-size:15px }
}
`

export function intro(id, done) {
  const [title,art,goal,...steps]=guides[id]
  const image='faces/art'+art+'.webp'
  const dlg=document.createElement('dialog')
  dlg.className='quickStart'
  dlg.setAttribute('aria-labelledby','quickStartTitle')
  dlg.style.setProperty('--focus',({4:'15%',11:'25%',12:'30%'})[art]||'47%')
  const example=(i,name,stars)=>'<span><img src="'+dreamArt(i)+'" alt="">'+name+' '+stars+'★</span>'
  const hero=id==='lineup'
    ? '<div class="qsHero"><img src="'+dreamArt(1)+'" alt=""></div>'
    : '<div class="qsHero"><img src="'+(window.artURL?.(image)??image)+'" alt=""></div>'
  dlg.innerHTML=`<style>${style}</style>
    <div class="qsHeading">
      ${hero}
      <div><span>How to play</span><h2 id="quickStartTitle">${title}</h2></div>
    </div>
    <div class="qsBody">
      <p class="qsGoal">${goal}</p>
      ${id==='lineup'?'<figure class="exampleRow"><div>'+example(4,'Ref',0)+example(6,'Jockey',2)+example(5,'Defender',0)+'</div><figcaption>Jockey gets +1 per neighbor. Ref doubles that total.<br><b>Jockey scores (2 + 1 + 1) × 2 = 8</b></figcaption></figure>':''}
      <ol>${steps.map(([lead,body],i)=>`<li><span>${i+1}</span><div><b>${lead}</b>${body}</div></li>`).join('')}</ol>
      <button type="button" class="qsStart" autofocus>Start playing</button>
    </div>`
  dlg.addEventListener('close',()=>{dlg.remove();done()},{once:true})
  dlg.querySelector('button').onclick=()=>dlg.close()
  document.body.append(dlg)
  dlg.showModal()
}
