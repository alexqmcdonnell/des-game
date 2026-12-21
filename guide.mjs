import {sword,bolt} from './dream-face.mjs?v=83'
import {guides} from './intro.mjs?v=83'

// The card gallery is a separate disclosure so a player looking up one card
// doesn't have to open and scroll through the whole rulebook.
export function guide(id, fullHtml, example, six=false) {
  const [, , goal, ...steps] = guides[id]
  const boundary = fullHtml.indexOf('<details><summary>Card guide')
  const rules = boundary < 0 ? fullHtml : fullHtml.slice(0, boundary)
  const gallery = boundary < 0 ? '' : fullHtml.slice(boundary)
  return `
    <style>
      dialog#modal:has(> .tableGuide) {width:min(560px,94vw);background:#fff;color:#172429;border:0;border-radius:18px;padding:clamp(18px,5vw,28px);box-shadow:0 16px 60px #10282426}
      dialog#modal:has(> .tableGuide) > h2 {font:550 24px/1.2 var(--ui-sans, system-ui);color:#172429;text-shadow:none;text-align:left;letter-spacing:-.03em;margin:0 36px 12px 0}
      dialog#modal:has(> .tableGuide) > .close {color:#172429;background:#eff5f3;box-shadow:none;border:none;border-radius:50%;font:400 22px/1 var(--ui-sans, system-ui);width:32px;height:32px;padding:0;position:absolute;right:14px;top:14px}
      .tableGuide {text-align:left;font:400 15px/1.44 var(--ui-sans, system-ui)}
      .tableGuide .guideGoal {font:500 18px/1.35 var(--ui-sans, system-ui);color:#08695e;margin:0 0 19px;text-wrap:pretty}
      .tableGuide ol {list-style:none;display:grid;gap:14px;padding:0;margin:0 0 20px}
      .tableGuide li {display:flex;gap:12px;color:#435256}
      .tableGuide li span {flex:0 0 26px;height:26px;display:grid;place-items:center;border-radius:50%;background:#e8f4f1;color:#08695e;font:500 14px var(--ui-sans, system-ui)}
      .tableGuide li b {display:block;color:#172429;font:550 16px/1.25 var(--ui-sans, system-ui);margin:2px 0 3px}
      .tableGuide > details {border-top:1px solid #dde6e4;margin:0;padding:0}
      .tableGuide > details > summary {cursor:pointer;padding:13px 0;color:#08695e;font:500 15px/1.4 var(--ui-sans, system-ui)}
      .tableGuide > details[open] {padding-bottom:12px}
      .tableGuide .rules b {color:#172429}
      .tableGuide .rules {color:#172429;font:400 15px/1.5 var(--ui-sans, system-ui)}
      .tableGuide .rules > b:first-child {display:none}
      @media(max-width:480px){.tableGuide{font-size:14px}.tableGuide ol{gap:11px}.tableGuide li{gap:9px}}
    </style>
    <div class="tableGuide">
      <p class="guideGoal">${goal}</p>
      <ol>${steps.map(([lead,body],k)=>`<li><span>${k+1}</span><div><b>${lead}</b>${six?body.replace('Keep extras.','If play continues, everyone discards down to six.'):body}</div></li>`).join('')}</ol>
      ${id==='lineup'?'<p><b>Rounds 1–2</b> · Play any card. Attacks and Special Attacks start in round 3. DJ can still rearrange your team.</p><p><strong class="attackTerm">'+sword+'Attack</strong> Play Security from your hand into an empty spot to block.</p><p><strong class="attackTerm">'+bolt+'Special Attack</strong> Security cannot block Investor’s Due Diligence or protect teammates from it.</p><details><summary>When do powers work?</summary><b>From your hand</b><p>Play a Des onto your own team to use his play power once. A stolen card waits in your hand until you play it.</p><b>Drawing cards</b><p>If Disney fills the last spot, play a replacement from hand. No position swaps. Draw 1 after each extra play or if your hand is empty. Skip an available hand play and you skip that draw.</p><b>On your team</b><p>Scoring follows the layout. Gifts and cards added directly from Discard score normally. Their play powers stay off.</p><b>Pancake Stack</b><p>Play the first Chef normally. On your turn, stack any number of Chefs from hand for free before or after your play. If your hand runs out, resolve any pending powers and end your turn.</p><b>Which moves can I block?</b><p>Only the part marked with a sword. Play Security into an empty spot immediately. A full team cannot block. Security stays and protects adjacent teammates except other Security cards. Investor bypasses both protections.</p></details>':''}
      ${id==='lineup'?`<details><summary>How do I score my team?</summary>
      <p>Final Optimization also applies if the deck runs out and you fill the last gaps. Move each stack as one. No draws, stacking or play powers during Final Optimization. Score after everyone finishes.</p>
      <p>Score one Des at a time in any order. Start with his printed stars. Add his position, neighbor or stack bonus. Check printed stars only. Diagonals don’t count.</p>
      <p>Double that subtotal for each qualifying Ref and Captain. Then move on to the next Des. Add the six scores at the end.</p>
      ${example}</details>`:''}
      <details><summary>Full rules</summary>${rules}</details>
      ${gallery}
      ${id==='lineup'?'<p><a href="https://github.com/alexqmcdonnell/des-game/blob/main/sounds/CREDITS.md" target="_blank" rel="noopener">Sound credits and licenses</a></p>':''}
    </div>`
}
