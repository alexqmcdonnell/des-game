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

// The center card in the fan is also the scoring example below.
const dreamStyle = `
dialog.quickStart.dreamWelcome {
  --navy:#162c3d; --spruce:#075548; --rule:#d8ddd2;
  width:min(946px,95vw); max-height:96dvh; background:#fffcf4; color:var(--navy);
  border-radius:22px; box-shadow:0 20px 90px #04162254;
}
dialog.dreamWelcome::backdrop {background:#0f2635a6;backdrop-filter:blur(8px)}
.dreamWelcome[open] {
  display:grid; grid-template-columns:49% 51%;
  grid-template-areas:"fan head" "fan body";
}
.dreamWelcome .fan {
  grid-area:fan; display:grid; place-items:center; isolation:isolate; position:relative;
  overflow:hidden; background:radial-gradient(ellipse at 54% 41%,#f4f2d8,#c5e1d4 77%); container-type:inline-size;
}
.dreamWelcome .fan::before {
  content:""; position:absolute; width:88%; aspect-ratio:1; border:1px solid #37756135;
  border-radius:50%; box-shadow:0 0 0 7cqw #fff3,0 0 0 calc(7cqw + 1px) #37756129;
}
.dreamWelcome .fanCard {
  width:min(33.5cqw,43dvh); aspect-ratio:5/7; grid-area:1/1; position:relative; container-type:inline-size;
  border-radius:5%; box-shadow:0 3cqw 5cqw -2cqw #112e40a6;
}
.dreamWelcome .fanCard:first-child {transform:translate(-74%,6%) rotate(-14deg)}
.dreamWelcome .fanCard:nth-child(2) {transform:translate(74%,6%) rotate(14deg)}
.dreamWelcome .fanCard:nth-child(3) {transform:translateY(-5%)}
.dreamWelcome .spark {position:absolute; width:6%; aspect-ratio:1; fill:#bf5039}
.dreamWelcome .spark.one {left:16%;top:15%}
.dreamWelcome .spark.two {right:16%;bottom:10%;width:4%}
.dreamWelcome .dreamHead,.dreamWelcome .dreamBody {padding-inline:clamp(22px,4vw,46px)}
.dreamWelcome .dreamHead {grid-area:head; padding-top:42px}
.dreamWelcome h2 {font:400 clamp(36px,5vw,52px)/1.18 DesTitle,Impact,sans-serif;
  letter-spacing:.01em; margin:0; color:var(--navy)}
.dreamWelcome .dreamHead p {color:var(--navy); font-size:18px; line-height:1.38; margin:12px 0 0; text-wrap:pretty}
.dreamWelcome .dreamBody {grid-area:body; padding-bottom:38px}
.dreamWelcome h3 {font:700 16px/1.2 system-ui,sans-serif; color:var(--spruce); letter-spacing:-.02em; margin:0 0 5px}
.dreamWelcome p {font:400 15px/1.45 system-ui,sans-serif; color:#344952; margin:0; text-wrap:pretty}
.dreamWelcome .dreamTurn {padding:19px 0; margin:21px 0 18px; border-block:1px solid var(--rule)}
.dreamWelcome figure {margin:0 0 26px; display:flex; align-items:center; gap:18px}
.dreamWelcome .neighbors {display:grid; grid-template-columns:repeat(3,1fr); gap:3px; flex:none; width:91px}
.dreamWelcome .neighbors i {aspect-ratio:5/6; display:grid; place-items:center; background:#daede2;
  border-radius:4px; color:var(--spruce); font:700 13px/1 system-ui,sans-serif}
.dreamWelcome .neighbors i:empty {background:none; border:1px dashed #b5bfb6}
.dreamWelcome .neighbors i:nth-child(2) {background:var(--navy);color:white}
.dreamWelcome .qsStart {background:var(--spruce);padding:15px;font-weight:650; border-radius:12px}
.dreamWelcome .qsStart:hover {background:#063f36}
.dreamWelcome .qsStart svg {width:19px;height:19px;vertical-align:-4px;margin-left:9px}
@media(max-width:720px) and (orientation:portrait), (max-width:479px) {
  dialog.quickStart.dreamWelcome {width:min(448px,94vw); grid-template-columns:100%; grid-template-areas:"fan" "head" "body"}
  .dreamWelcome .fan {height:clamp(110px,29dvh,260px)}
  .dreamWelcome .fanCard {width:min(31cqw,15.5dvh)}
  .dreamWelcome .spark.one {left:11%; top:12%}
  .dreamWelcome .spark.two {right:9%;bottom:12%}
  .dreamWelcome .dreamHead {padding-top:22px}
  .dreamWelcome .dreamBody {padding-bottom:22px}
  .dreamWelcome h2 {font-size:clamp(32px,9.7vw,44px)}
  .dreamWelcome .dreamHead p {font-size:16px;margin-top:8px}
  .dreamWelcome .dreamTurn {padding:13px 0;margin:14px 0}
  .dreamWelcome figure {gap:14px;margin-bottom:19px}
  .dreamWelcome .neighbors {width:81px}
}
@media(max-height:620px) and (min-width:480px) and (orientation:landscape) {
  .dreamWelcome[open] {grid-template-columns:40% 60%}
  .dreamWelcome .fanCard {width:min(33.5cqw,36dvh)}
  .dreamWelcome .dreamHead,.dreamWelcome .dreamBody {padding-inline:19px}
  .dreamWelcome .dreamHead {padding-top:15px}
  .dreamWelcome .dreamBody {padding-bottom:15px}
  .dreamWelcome h2 {font-size:clamp(30px,10dvh,48px)}
}
@media(max-height:680px) {
  .dreamWelcome .dreamHead {padding-top:14px}
  .dreamWelcome .dreamBody {padding-bottom:14px}
  .dreamWelcome .dreamHead p {font-size:15px;margin-top:5px}
  .dreamWelcome p {font-size:14px;line-height:1.3}
  .dreamWelcome h3 {font-size:15px;margin-bottom:3px}
  .dreamWelcome .dreamTurn {margin:10px 0;padding:10px 0}
  .dreamWelcome figure {gap:12px;margin-bottom:13px}
  .dreamWelcome .neighbors {width:69px}
  .dreamWelcome .neighbors i {font-size:11px}
  .dreamWelcome .qsStart {padding:11px}
}
@media(max-height:400px) and (orientation:landscape) {
  .dreamWelcome[open] {grid-template-columns:37% 63%}
  .dreamWelcome .dreamHead,.dreamWelcome .dreamBody {padding-inline:14px}
  .dreamWelcome .dreamHead {padding-top:10px}
  .dreamWelcome .dreamBody {padding-bottom:10px}
  .dreamWelcome .dreamHead p,.dreamWelcome p {font-size:13px;line-height:1.25}
  .dreamWelcome .dreamTurn {margin:7px 0;padding:7px 0}
  .dreamWelcome figure {gap:10px;margin-bottom:9px}
  .dreamWelcome .qsStart {padding:9px}
}
@media(max-height:570px) and (orientation:portrait) {
  .dreamWelcome .fan {height:24dvh}
  .dreamWelcome .fanCard {width:12dvh}
  .dreamWelcome .dreamHead,.dreamWelcome .dreamBody {padding-inline:16px}
}
`

function welcome(title,cards,dreamFace,six,players){
  const face=id=>'<div class="fanCard">'+dreamFace(cards[id])+'</div>'
  const spark=cls=>'<svg class="spark '+cls+'" viewBox="0 0 32 32"><path d="M16 0Q18 14 32 16Q18 18 16 32Q14 18 0 16Q14 14 16 0"/></svg>'
  return `<style>${dreamStyle}</style>
    <div class="fan" aria-hidden="true">${face(1)}${face(14)}${face(6)}${spark('one')}${spark('two')}</div>
    <div class="dreamHead">
      <h2 id="quickStartTitle">${title}</h2>
      <p id="dreamGoal">When every team fills all six spots, the player with the most stars wins.</p>
    </div>
    <div class="dreamBody">
      <div class="dreamTurn"><h3>On your turn</h3>
        <p>Start with 3 cards. Fill an empty spot, use the power, then draw one. Team full? Replace a Des or pass.${six?' After each turn, everyone discards down to six.':''}</p>
      </div>
      <figure>
        <div class="neighbors" aria-hidden="true"><i>+1</i><i>${cards[6].stars}★</i><i>+1</i><i></i><i>+1</i><i></i></div>
        <figcaption><h3>Edges count. Diagonals don’t.</h3>
          <p>Jockey scores ${cards[6].stars+3} here. He starts at ${cards[6].stars} and adds 1 per neighbor.</p>
        </figcaption>
      </figure>
      ${players?'<label class="gameSize">Players <select id="gameSize" aria-label="Number of players">'+[2,3,4,5,6].map(n=>'<option value="'+n+'" '+(n===players?'selected':'')+'>'+n+' · You + '+(n-1)+' bot'+(n===2?'':'s')+'</option>').join('')+'</select></label>':''}
      <button type="button" class="qsStart" autofocus>Start playing<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h14m-6-6 6 6-6 6"/></svg></button>
    </div>`
}

export function intro(id, done, cards, dreamFace, six=false, players=null) {
  const [title,art,goal,...steps]=guides[id]
  const image='faces/art'+art+'.webp'
  const dlg=document.createElement('dialog')
  dlg.className='quickStart'
  dlg.setAttribute('aria-labelledby','quickStartTitle')
  dlg.style.setProperty('--focus',({4:'15%',11:'25%',12:'30%'})[art]||'47%')
  const hero='<div class="qsHero"><img src="'+(window.artURL?.(image)??image)+'" alt=""></div>'
  if(id==='lineup'){
    dlg.classList.add('dreamWelcome')
    dlg.setAttribute('aria-describedby','dreamGoal')
    dlg.innerHTML=`<style>${style}</style>${welcome(title,cards,dreamFace,six,players)}`
  }else dlg.innerHTML=`<style>${style}</style>
    <div class="qsHeading">
      ${hero}
      <div><span>How to play</span><h2 id="quickStartTitle">${title}</h2></div>
    </div>
    <div class="qsBody">
      <p class="qsGoal">${goal}</p>
      <ol>${steps.map(([lead,body],i)=>`<li><span>${i+1}</span><div><b>${lead}</b>${body}</div></li>`).join('')}</ol>
      <button type="button" class="qsStart" autofocus>Start playing</button>
    </div>`
  dlg.addEventListener('close',()=>{const count=Number(dlg.querySelector('#gameSize')?.value);dlg.remove();done(count)},{once:true})
  dlg.querySelector('button').onclick=()=>dlg.close()
  document.body.append(dlg)
  dlg.showModal()
}
