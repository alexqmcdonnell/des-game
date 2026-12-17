import {guides} from './intro.mjs?v=17'

// The card gallery is a separate disclosure so a player looking up one card
// doesn't have to open and scroll through the whole rulebook.
export function guide(id, fullHtml) {
  const [, , goal, ...steps] = guides[id]
  const boundary = fullHtml.indexOf('<details><summary>Card guide')
  const rules = boundary < 0 ? fullHtml : fullHtml.slice(0, boundary)
  const gallery = boundary < 0 ? '' : fullHtml.slice(boundary)
  return `
    <style>
      dialog#modal:has(> .tableGuide) {width:min(560px,94vw);background:#fff;color:#172429;border:0;border-radius:18px;padding:clamp(18px,5vw,28px);box-shadow:0 16px 60px #10282426}
      dialog#modal:has(> .tableGuide) > h2 {font:550 24px/1.2 system-ui,sans-serif;color:#172429;text-shadow:none;text-align:left;letter-spacing:-.03em;margin:0 36px 12px 0}
      dialog#modal:has(> .tableGuide) > .close {color:#172429;background:#eff5f3;box-shadow:none;border:none;border-radius:50%;font:400 22px/1 system-ui,sans-serif;width:32px;height:32px;padding:0;position:absolute;right:14px;top:14px}
      .tableGuide {text-align:left;font:400 15px/1.44 system-ui,sans-serif}
      .tableGuide .guideGoal {font:500 18px/1.35 system-ui,sans-serif;color:#08695e;margin:0 0 19px;text-wrap:pretty}
      .tableGuide ol {list-style:none;display:grid;gap:14px;padding:0;margin:0 0 20px}
      .tableGuide li {display:flex;gap:12px;color:#435256}
      .tableGuide li span {flex:0 0 26px;height:26px;display:grid;place-items:center;border-radius:50%;background:#e8f4f1;color:#08695e;font:500 14px system-ui,sans-serif}
      .tableGuide li b {display:block;color:#172429;font:550 16px/1.25 system-ui,sans-serif;margin:2px 0 3px}
      .tableGuide > details {border-top:1px solid #dde6e4;margin:0;padding:0}
      .tableGuide > details > summary {cursor:pointer;padding:13px 0;color:#08695e;font:500 15px/1.4 system-ui,sans-serif}
      .tableGuide > details[open] {padding-bottom:12px}
      .tableGuide .rules b {color:#172429}
      .tableGuide .rules {color:#172429;font:400 15px/1.5 system-ui,sans-serif}
      .tableGuide .rules > b:first-child {display:none}
      @media(max-width:480px){.tableGuide{font-size:14px}.tableGuide ol{gap:11px}.tableGuide li{gap:9px}}
    </style>
    <div class="tableGuide">
      <p class="guideGoal">${goal}</p>
      <ol>${steps.map(([lead,body],k)=>`<li><span>${k+1}</span><div><b>${lead}</b>${body}</div></li>`).join('')}</ol>
      ${id==='lineup'?'<details><summary>When do powers work?</summary><b>From your hand</b><p>Play a Des onto your own team to use his play power once. A stolen card waits in your hand until you play it.</p><b>On your team</b><p>Scoring follows the layout. A gifted Costco scores 0 and draws nothing.</p><b>When attacked</b><p>Play Defender from hand beside the target. Fill an empty spot, or replace a neighbor if your team is full. Defender stays and cannot block again.</p></details>':''}
      ${id==='lineup'?`<details><summary>How do I score my team?</summary>
      <p>Score one Des at a time in any order. Start with his printed stars. Add his bonus for each matching neighbor. Check printed stars only. Diagonals don’t count.</p>
      <p>Double that subtotal once if Ref or Cruise applies. Then move on to the next Des. Add 2 per correct Audit guess at the end.</p>
      <div class="scoreDemo"><span>Ref</span><b>Jockey</b><span>Curling</span><span>Pancake</span><span>Cruise</span><span>Hiker</span></div>
      <p>Jockey starts at 2. His three neighbors add 3. Ref and Cruise both reach him, so double once.</p>
      <b>Jockey scores (2 + 3) × 2 = 10</b>
      <p>Cruise still scores 2. If two Cruises face each other, each scores 2 × 2 = 4. Their scores never feed back into each other.</p></details>`:''}
      <details><summary>Full rules</summary>${rules}</details>
      ${gallery}
    </div>`
}
