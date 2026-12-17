// Called after the Dream Team board renders. A prompt can belong to someone
// other than the current turn owner (a rally, its prize, or a defense).
let previous
export function updateTurn(state) {
  const board = document.querySelector('#board.lineup')
  const cue = board?.querySelector('.cue')
  if (!cue || cue.dataset.signal) return

  const q = state.question
  const phase = q?.type ?? state.phase
  const over = state.winners?.length > 0
  const response = phase === 'block' || phase === 'rps' ||
    (state.turn != null && state.active !== state.turn)
  const signal = over ? 'final' : !q ? 'bot' : response ? 'move' : 'turn'
  const mine = signal === 'turn' || signal === 'move'
  const title = cue.querySelector('h2')
  cue.dataset.signal = signal
  cue.setAttribute('role','status')
  cue.setAttribute('aria-atomic','true')

  if (mine || over) {
    const tag = document.createElement('strong')
    tag.className = 'turnTag'
    tag.textContent = over ? 'Final' : response ? 'Your move' : 'Your turn'
    cue.prepend(tag)
  } else if (response && title) {
    title.textContent = title.textContent.replace(/’s turn$/, '’s move')
  }

  // The same question may render repeatedly while the player rearranges
  // slots or changes pace. Pulse only when control passes to the player.
  if (mine && (previous?.signal !== signal || previous.round !== state.round || phase==='finalSwap'&&previous.phase!==phase)) {
    cue.classList.add('turnArrival')
  }
  previous = {signal, phase, round: state.round}

  if (!mine) return
  const focus = {
    play: '.handarea', gift: '.handarea',
    tradeOut: '.handarea', recoverTo: '.pitch, .options', offer: '.handarea', place: '.pitch', block: '.pitch, .handarea', remix: '.pitch', finalSwap: '.pitch',
    target: '.seat:has([data-pick])'
  }[phase] ?? '.options'
  for (const el of board.querySelectorAll(focus)) el.classList.add('turnFocus')
}
