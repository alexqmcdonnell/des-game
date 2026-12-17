let preview
function clear(){preview?.remove()}
document.addEventListener('pointerover',e=>{
 clear()
 const card=e.target.closest('.card')
 if(e.pointerType==='touch'||!card||card.closest('dialog'))return
 const box=card.getBoundingClientRect()
 preview=card.querySelector('img').cloneNode()
 preview.id='peek'
 document.body.append(preview)
 const w=preview.offsetWidth
 preview.style.left=(box.right+w+10<innerWidth?box.right+10:box.left-w-10)+'px'
 preview.style.top=Math.max(4,Math.min(innerHeight-w*1.4-4,box.top+box.height/2-w*.7))+'px'
})
for(const event of ['pointerout','scroll','click','keydown'])document.addEventListener(event,clear)
