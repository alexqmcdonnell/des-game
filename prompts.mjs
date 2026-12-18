import {getCard} from './lineup-cards.mjs?v=51'
import {dreamArt} from './dream-face.mjs?v=51'

// Commands describe the current legal choice. The game still owns all actions.
export function prompt(q,state,who,swapping){
 if(!q)return
 const {type,c,extra}=q
 const ability=getCard(extra&&type==='play'?3:c)
 let title,hint,hand
 switch(type){
  case 'play':
   if(!extra||q.options.every(o=>o.pass))return
   title='Play another Des or skip'
   hint='Play now to draw 1 more card.'
   hand='Choose your extra Des'
   break
  case 'remix':
   title=swapping?swapping.name?'Move '+swapping.name:'Fill this empty spot':'Rearrange your team'
   hint=swapping?swapping.name?'Tap a teammate to switch places or an empty spot to move there.':'Tap a teammate to move here.':'Choose a teammate to move.'+(q.canTrade?' Optional trade next.':'')
   break
  case 'tradeOut':
   title='Choose 1 card to give'
   hint='From your hand to a rival’s team. Next, choose what to take.'
   hand='Choose 1 card to give'
   break
  case 'target':
   title=q.trade?'Choose 1 card to take':c===11?'Pick a rival Des to replace':c===10?'Pick a rival Des to discard':'Steal a rival Des'
   hint=q.trade?'You give '+getCard(q.gift).name+' to their team and take their card into your hand.':c===11?'Next, choose a replacement from your hand.':c===10?'Their spot will be empty.':c===12?'Take a Des into your hand. Audit ignores protection.':'Take a Des into your hand.'
   break
  case 'gift':
   title='Choose a replacement'
   hint='Your card replaces '+state.players[q.j].slots[q.slot].name+' on '+who(q.j)+'’s team.'
   hand='Choose a card to give'
   break
  case 'offer':
   title='Give '+who(q.j)+' a card'
   hint=c===16?'Christmas Spirit · Choose any card from your hand to give.':'You don’t have '+getCard(q.request).name+'. Choose what to give instead.'
   hand='Choose a card to give'
   break
  case 'rival':
   title=c===8?'Challenge a rival':c===7?'Choose whose hand to inspect':c===16?'Choose who gives you a gift':'Choose a rival to ask'
   hint=c===16?'They pick the card. Santa can’t be blocked.':''
   break
  case 'guess':
   title='Guess '+who(q.target)+'’s hand size'
   hint=''
   break
  case 'block':
   title='Block or let it through?'
   hint=q.hint
   break
  case 'recoverTo':
   title='Place '+getCard(q.id).name+' or keep him'
   hint='Choose an empty spot or take him into your hand.'
   if(q.options.length===1){title='Take '+getCard(q.id).name;hint='Your team is full. Add him to your hand.'}
   break
  case 'recover':title='Choose a discard to recover';hint='';break
  case 'request':title='Ask '+who(q.j)+' for a Des';hint='';break
  case 'inspect':title='Take a card from '+who(q.j);hint='';break
  case 'mow':
   title='Mow the lawn?'
   hint=q.hint
   hand='Tap a card to sacrifice it'
   break
  default:return
 }
 return {title,hint,hand,ability}
}

export function showPrompt(root,action){
 if(!action)return
 const cue=root.querySelector('.cue')
 cue.classList.add('abilityPrompt')
 if(action.ability){
  const context=document.createElement('div')
  context.className='abilitySource'
  const img=document.createElement('img')
  img.alt=''
  img.src=dreamArt(action.ability.id)
  context.append(img,action.ability.power)
  cue.querySelector('.turnTag').after(context)
 }
 if(action.hand){
  const label=root.querySelector('.handHeading')
  label.querySelector('span').textContent=action.hand
  label.querySelector('.touchHint').hidden=true
  label.classList.add('chooseHand')
 }
}
