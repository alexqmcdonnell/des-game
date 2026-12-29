import {chefStack,getCard} from './lineup-cards.mjs?v=107'
import {dreamArt} from './dream-face.mjs?v=83'

// Team choice is a local view of a target question. A known opponent
// (Rally, Due Diligence) goes directly to the same six-slot picker.
export function targetPrompt(q,focused){
 if(q?.type!=='target')return null
 const rival=q.j??focused
 const overview=rival==null
 const title=overview?(q.trade?'Choose who to take from.':'Choose who to attack.'):
  q.trade?'Choose a card to take':q.riffPrize?'Solo wins! Take 1 teammate':q.c===8?'Choose your Rally prize':q.c===22?'Both Solo! Discard 1 rival teammate':
  q.c===10?'Choose a Des to discard':q.c===11?'Choose a Des to replace':'Choose a Des to steal'
 return {rival,overview,title,canChange:!overview&&q.j==null}
}

// Commands describe the current legal choice. The game still owns all actions.
export function prompt(q,state,who,swapping){
 if(!q)return
 const {type,c,extra}=q
 const ability=getCard(extra&&type==='play'?3:c)
 let title,hint,hand
 switch(type){
  case 'play':
   if(q.optimize||!extra||q.options.every(o=>o.pass))return
   title='Play another Des'
   hint='Then draw 1.'
   hand='Choose your extra Des'
   break
  case 'remix':
   title=swapping?swapping.name?'Move '+swapping.name:'Fill this empty spot':'Rearrange your team'
   hint=swapping?swapping.name?'Choose a destination.':'Tap a teammate to move here.':''
   break
  case 'tradeOut':
   title='Choose a card to give'
   hint=''
   hand='Choose 1 card to give'
   break
  case 'target':
   title=targetPrompt(q).title
   hint=q.targetFirst?'':q.trade?'Giving '+getCard(q.gift).name:c===11?'Next, choose a replacement from your hand.':c===10?'Their spot will be empty.':c===12?'Take any Des, even a protected one.':'Take a Des into your hand.'
   break
  case 'gift':
   title='Replace '+state.players[q.j].slots[q.slot].name
   hint='Give a card to '+who(q.j)+'.'
   hand='Choose a card to give'
   break
  case 'offer':
   title='Give '+who(q.j)+' a card'
   hint=c===16?'':'You don’t have '+getCard(q.request).name+'. Give another card.'
   hand='Choose a card to give'
   break
  case 'rival':
   title=c===8||c===22?'Challenge a rival':c===7?'Choose whose hand to inspect':c===16?'Choose who gives you a gift':'Choose a rival to ask'
   hint=c===16?'They choose the gift, then draw 1 card.':''
   break
  case 'guess':
   title='Guess '+who(q.target)+'’s hand size'
   hint=''
   break
  case 'block':{
   title='Deny with Security?'
   const target=state.players[0].slots[q.slot]
   const lost=target?.height>1?chefStack(target.height):target?.name.replace(/ Des$/,'')
   const incoming=getCard(q.gift)?.name.replace(/ Des$/,'')
   hint=c===1?'Your '+lost+' for their '+incoming:
    c===7?'They’ll see your hand and take 1 card.':
    c===22?'Riff Off · Harmonize or Solo?':c===8?'Rally winner steals 1 teammate.':
    c===9?'They’re asking for '+getCard(q.request).name+'.':
    c===10?'You’ll lose '+lost+'.':
    c===11?incoming+' replaces your '+lost+'.':c===21?'Engineer will swap 2 of your teammates.':''
   break
  }
  case 'recoverTo':
   title='Place or keep in hand'
   hint=''
   if(q.options.length===1){title='Take '+getCard(q.id).name;hint='Team full.'}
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
