// IDs are stable across the rule engine, saved artwork, room messages and print exports.
export const cards=[
 ['Doctor Des',1,5,'Resuscitate','Take a discarded Des into hand. If none, draw 2.'],
 ['DJ Des',3,5,'Remix','Shuffle every hand and the main discard pile into the deck. Everyone draws 3.'],
 ['Costco Des',2,9,'Buy in Bulk','Draw 1 now and 1 at the start of each turn while on your team. No stacking.'],
 ['Disney Des',4,2,'FastPass','Play a 1 or 2 from hand now. Use its power.'],
 ['Ref Des',4,3,'Flag on the Play','Attack. Discard one Des from a rival’s live team.'],
 ['Defender Des',2,7,'Not Today!','Play as a 2. When attacked, discard one Defender from hand or team to block.'],
 ['Jockey Des',2,8,'Photo Finish','Reveal 2 cards. If the numbers differ, keep 1. Discard the rest.'],
 ['Home Inspector Des',3,7,'Just a Quick Look','Attack. See a rival’s hand and take 1 card. They draw 1.'],
 ['Pickleball Des',3,7,'Rally','Attack. Play Rock, Paper, Scissors. First to 2 wins steals a live Des.'],
 ['Dinner Des',1,6,'Gluten-free Menu','Attack. Take all gluten-free food from one rival’s hand. If none, draw 1.'],
 ['Curling Des',4,3,'Takeout','Attack. Swap one of your live Deses with a rival’s. You choose both.'],
 ['Bartender Des',3,5,'Soft Drink Special','Give one hand card to a rival, then draw 2.'],
 ['Spreadsheet Des',1,5,'Audit','Guess every rival’s hand size. Draw 1 card for each correct guess.'],
 ['Gluten-free Pizza',0,5,'Extra Slice','Draw 2 cards.'],
 ['Gluten-free Carrot Cake',0,4,'Second Helping','Take a discarded Des into hand.'],
 ['Switcheroo',0,4,'Attack','Swap one of your live Deses with a rival’s. Choose both.'],
 ['Rain Check',0,4,'Attack','Return one rival’s live Des to their hand.'],
 ['Double Shift',0,3,'Bonus','Play a second Des from hand after your normal play. Fire its power.'],
 ['Party Crash',0,3,'Attack','Name a number. A rival gives you a matching Des from hand or shows their hand.'],
 ['One More!',0,4,'Push your luck','Reveal up to 3 cards. Stop to keep them. Repeat a number and lose the draw.']
].map(([name,value,count,power,text],id)=>({id,name,value,count,power,text,kind:id>=15?'Trick':value?'Des':'Food'}))
