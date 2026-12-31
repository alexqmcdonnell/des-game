var xu = Object.defineProperty;
var lt = (e, t) => () => (e && (t = e(e = 0)), t);
var gi = (e, t) => {
  for (var n in t) xu(e, n, { get: t[n], enumerable: true });
};
function Fn(e, t) {
  return !(t >= 9) || e.filter((n) => n != null).length >= 2;
}
function va(e, t) {
  let n = e.flatMap((o, a) => o == null ? [a] : []);
  return t >= 10 && !n.length ? e.map((o, a) => a) : n;
}
function It(e) {
  if (!Number.isInteger(e) || e < 1 || e > Nr) throw new RangeError("Invalid Pancake stack size");
  return e === 1 ? Bn : Re.length + e - 2;
}
function sn(e) {
  if (!Number.isSafeInteger(e) || e < 0) throw new RangeError("Invalid Lawn Care growth");
  let t = ga + e;
  return e === 0 ? ot : t >= gt ? t + 1 : t;
}
function Ke(e) {
  return e === dn ? Eu : at(e) ? (Rr.has(e) || Rr.set(e, { ...Re[Ie], id: e, meal: at(e), mealBonus: e<=-100 ? (-e)%100 : at(e), count: 0 }), Rr.get(e)) : e === gt ? qu : e <= ga || !Number.isSafeInteger(e) ? Re[e] ?? Au[e - Re.length] ?? null : (Pr.has(e) || Pr.set(e, { ...Re[ot], id: e, growth: e - ga - (e > gt ? 1 : 0), count: 0 }), Pr.get(e));
}
function Pt(e, t, n) {
  return n === Bn ? It(Pe(e[t]) + 1) : n;
}
function xn(e, t = 14) {
  return t >= 14 && at(e) ? Ie : t >= 6 && Ye(e) ? ot : e;
}
function No(e, t, n, o) {
  let a = Ht(e);
  return a[t] = xn(e[n], o), a[n] = xn(e[t], o), a;
}
function On(e, t, n = 14) {
  let o = Ht(e);
  return e.forEach((a, r) => {
    t[r] !== a && (o[r] = xn(a, n));
  }), o;
}
function yt(e, t, n) {
  let o = Ht(e);
  return o[t] = n, o;
}
// Stored rule-43 moves used a different set of legal meals and placement indices.
export function diningNeighbors(row,slot,rules=ta){
  return Lt(row,slot).filter(i=>(rules>=46 || row[i]!==23) && (rules!==43 || ze(row[i])!==ot))
}
function jn(e, t, n = false, o = ta) {
  return jnRaw(e, t, n, o).filter((q) => (o >= 46 || e[q.slot] !== 23) && canJoinTeam(e,t,q.slot,o));
}
function jnRaw(e, t, n = false, o = 18) {
  if (!n && t === Ie && o >= 14) return ba(e).flatMap((r) => {
    if (Ft(e, r.slot, o)) return r;
    let i = diningNeighbors(e,r.slot,o);
    return i.length === 3 ? i.map((c) => ({ ...r, spare: c })) : r;
  });
  if (n || t !== Bn) return ba(e);
  let a = !e.includes(null);
  return ya.filter(({ slot: r }) => e[r] == null || Pe(e[r]) || a);
}
function Ct(e, t, n, o = ta) {
  if (e[t] !== Ie || Ft(e, t, o)) return null;
  let a = diningNeighbors(e,t,o), r = o >= 14 && a.length === 3 ? a.filter((s) => s !== (n ?? a[2])) : a;
  if (o >= 14 && r.length > 2) throw new RangeError("Choose a neighbor to keep");
  if (!r.length) return null;
  let i = r.reduce((s, d) => s + (Pe(e[d]) || 1) + (o < 14 ? at(e[d]) : 0), 0), c = r.reduce((s, d) => s + Ye(e[d]) + (o >= 14 ? at(e[d]) : 0), 0), f = yt(e, t, dn - i);
  for (let s of r) f[s] = null;
  let l = o >= 14 ? i : 2 * i;
  // Encode card count and face value separately. Old meals retain their original IDs.
  if(o>=43){
    l=r.reduce((sum,k)=>sum+(Pe(e[k])||1)*ut(o).getCard(e[k]).stars,0)
    f[t]=-(100*i+l)
  }
  return { eat: t, food: r, meal: i, mealBonus: l, discarded: c, row: f, label: "Eat " + i + " for +" + l + "★" };
}
function zn(e, t, n = 36) {
  if (t != null && e[t] == null) return [];
  let o = e.flatMap((a, r) => a == null ? [r] : []);
  return o.length || n < 30 || n >= 36 ? o : e.flatMap((a, r) => a === 5 ? [] : [r]);
}
function fo(e, t, n) {
  return e === 4 && (t === 6 || t === 8 || t === 10) || e === 14 && n && t != null;
}
var prior56, prior55, prior54, prior50, prior49, prior48, restricted47, aura46, preAura, prevRules, legacyqi, threeqi, oldqi, trialqi;
function kt(e) {
  let t = e < 11, n = e < 43 ? Re.slice(0, e < 29 ? 20 : Re.length) : Re;
  if(e>=43 && e<55){
    n=Re.slice()
    n[22]={...n[22],condition:n[22].condition.replace('1 free move each.', 'Both players draw 1.')}
  }
  if(e>=48 && e<56){
    if(n===Re)n=Re.slice()
    n[23]={...n[23],condition:'Choose any card from the deck, reveal it, then add it to your hand. Protected from attacks.'}
  }
  if(e===47){
    n=n.slice()
    n[23]={...n[23],condition:n[23].condition+' (Cannot choose another Gamemaster.)'}
  }
  if(e===46){
    n=n.slice()
    n[23]={...n[23],condition:'+2★ to all adjacent cards. Protected from attacks. Choose any card from the deck. Reveal it, then play it now or keep it in hand. (Cannot choose another Gamemaster.)'}
  }
  if(e>=38 && e<46){
    if(n===Re)n=Re.slice()
    n[23]={...n[23],condition:'Take any non-Gamemaster card from the deck into your hand. Gamemaster cannot be moved or removed until Final Optimization.'}
  }
  if(e<49){
    if(n===Re)n=Re.slice()
    n[14]={...n[14],condition:n[14].condition.replace('Only 1 Captain per team. ','')}
  }
  if(e<29){
    n[19]={...n[19],condition:"Once per turn, you may place one card from your hand under this card. +1★ for each, up to +4★. (discard stack if this card moves)"}
    n[9]={...n[9],condition:"Eat cards from two adjacent slots. +1★ per card. (Place eaten cards under Dining Des. Can’t eat if team is full. Loses meal if moved.)"}
  }
  if(e>=29 && e<43){
    n[21]={...n[21], stars:3,badge:'★3',attack:true,blockable:true,timing:'play',condition:'Swap positions of 2 cards. Then attack: swap positions of 2 cards on a rival team.'}
    n[22]={...n[22], stars:2,badge:'★2',power:'Harmony',text:'Harmony',attack:false,blockable:false,timing:'score',condition:' +4★ if this row’s cards are exactly 1★ → 2★ → 3★ from left to right.'}
    n[9]={...n[9],condition:'Eat cards from 2 adjacent slots. +1★ per card. (Can’t eat if team is full. Loses meal if moved.)'}
  }
  if (e >= 29 && e < 42) n[14] = { ...n[14], stars: 1, badge: "★1" };
  if (pullThrough(e)) {
    if (n === Re) n = Re.slice();
    n[20] = {...n[20], stars:3, badge:"★3", power:"Pull Through", text:"Pull Through", condition:"Play in the top row with an empty space directly below."};
  }
  if (e >= 39 && e < 50) {
    if (n === Re) n = Re.slice();
    n[23] = {...n[23], count: 2};
  }
  if (e >= 29 && e < 39) n[23] = { ...n[23], count: 3 };
  if (e >= 29 && e < 38) {
    n[22] = { ...n[22], condition: "+1★ per teammate in this row with 0★ or 1★." };
    n[23] = { ...n[23], condition: "Take any card from the deck. Add to hand or play now. (No multipliers or Gamemasters)" };
    n[8] = { ...n[8], condition: "Attack: Challenge a rival to a Rally. Winner adds 1 card from the loser’s team to their hand." };
  }
  e >= 29 && e < 37 && (n[21] = { ...n[21], condition: "Swap 2 teammates or replace 1 from your hand. Then Attack: Swap 2 teammates on a rival team." }), e >= 33 && e < 36 && (n[5] = { ...n[5], condition: "When attacked, fill a gap to block. Team full? Discard a different role to play Security. Adjacent teammates are protected." }), e >= 30 && e < 33 && (n[5] = { ...n[5], condition: "When attacked, block by filling an empty spot. Team full? Swap in for a different role. Adjacent teammates are protected." }), e < 32 && (n[0] = { ...n[0], condition: "Add any card from the Discard pile to your hand or team." }), e < 31 && (n[zt] = { ...n[zt], condition: "A player of your choice gives you any card from their hand." }), e < 30 && (n[5] = { ...n[5], condition: "When you get attacked, you may play this card into any empty space to block. Adjacent teammates become protected from attacks." }), e < 29 && (n[14] = { ...n[14], stars: 2, badge: "★2" }, n[11] = { ...n[11], condition: n[11].condition.replace(" Then draw 1 card.", "") }), e >= 14 && e < 18 && (n[Ie] = { ...Re[Ie], condition: "Eat two adjacent cards. Place them under this card. +1★ per card. A stack counts as one pick. (discard stack if this card moves)" }), e < 16 && (n[6] = { ...Re[6], stars: 0, badge: "★0", power: "Photo Finish", text: "Photo Finish", condition: "+1★ per adjacent card." }), e === 14 && (n[ot] = { ...Re[ot], condition: "Once per turn, you may place one card from your hand under this card. +1★ for each. (discard stack if this card moves)" }), e < 14 && (n[ot] = { ...Re[ot], condition: "Once per turn, you may place 1 card from your hand under this card. +1★ for each card. (cards are discarded if Lawn Care moves)" }), e === 13 && (n[Ie] = Ti), e === 12 && (n[Ie] = Li), t && (n[In] = { ...Re[In], condition: "Double ★ if you have another Concert on your team" }), e < 12 && (n[Ie] = { ...Re[Ie], name: "Diner Des", stars: 3, badge: "★3", attack: true, blockable: true, timing: "play", power: "Gluten-free Menu", text: "Gluten-free Menu", condition: "Attack: Ask a specific rival for a specific Des. If it’s in their hand, you take it. If not, they choose a card to give you." }), e < 21 && (n[9] = { ...n[9], count: 5 }, n[10] = { ...n[10], count: 5 }), e < 20 && (n[2] = { ...n[2], count: 3 }, n[3] = { ...n[3], count: 4 });
  let o = /* @__PURE__ */ new Map(), a = e < 43 ? (m) => {
    if (n[m]) return n[m];
    if (m == null) return null;
    if (!o.has(m)) {
      let k = Ke(m), C = at(m) ? { ...n[Ie], id: m, meal: at(m), mealBonus: (e < 14 ? 2 : 1) * at(m), count: 0 } : Ye(m) ? { ...k, condition: n[ot].condition } : k;
      o.set(m, C);
    }
    return o.get(m);
  } : e<57 ? id=>id===23||id===14||id===20?n[id]:Ke(id) : Ke, r = (m, k) => t && m[k] === In && m.filter((C) => C === In).length > 1;
  function i(m, k, C) {
    if (m == null || k == null) return 0;
    let q = !t && m === In && !C && a(k).stars === 2;
    return (e === 46 && k === 23 ? 2 : 0) + (e < 16 && m === 6 ? 1 : 0) + (m === 15 && a(k).stars < 2 ? 2 : 0) + (q ? 2 : 0) + (rn.yoga === "support" && ze(k) === vt ? 1 : 0);
  }
  function c(m, k, C) {
    return i(m, k, C) > 0;
  }
  let f = (m) => e >= 23 ? m : Math.min(m, 1);
  function l(m, k) {
    return r(m, k) || Lt(m, k).some((C) => fo(m[C], m[k], Ut(m, k, C)));
  }
  let s = (m, k) => e >= 16 && m === 6 && k % 3 === 0 ? 2 : 0, d = (m, k) => m === 20 ? !pullThrough(e) && k === 2 ? 3 : 0 : m === 6 ? s(m, k) : at(m) ? a(m).mealBonus : Pe(m) > 1 ? 2 * (Pe(m) - 1) : m === gt ? Ro : Ye(m);
  function h(m, k) {
    let C = k < 3 ? 0 : 3;
    if (e >= 41) return k % 3 === 1 && a(m[C])?.stars === 1 && a(m[C + 1])?.stars === 2 && a(m[C + 2])?.stars === 3 ? 4 : 0;
    if (e >= 38) return k % 3 === 2 && m[k - 2] != null && m[k - 1] != null && a(m[k - 2]).stars < a(m[k - 1]).stars && a(m[k - 1]).stars < a(m[k]).stars ? 3 : 0;
    return m.slice(C, C + 3).filter((q) => q != null && a(q).stars <= 1).length;
  }
  function b(m, k) {
    return Lt(m, k).reduce((C, q) => C + i(m[k], m[q], Ut(m, k, q)), m[k] === (e>=43?21:22) ? h(m, k) : d(m[k], k));
  }
  function g(m) {
    let k = m.reduce((q, H) => q + (a(H)?.stars || 0), 0), C = m.reduce((q, H, N) => q + b(m, N), 0);
    return { base: k, boost: A(m) - k - C, addition: C };
  }
  function v(m, k) {
    let C = m[k];
    if (C == null) return 0;
    let q = C === (e>=43?21:22) ? h(m, k) : d(C, k), H = r(m, k) ? 1 : 0;
    for (let N of Po[k]) {
      let W = m[N];
      W != null && (q += i(C, W, Ut(m, k, N)), fo(W, C, Ut(m, k, N)) && H++);
    }
    return (a(C).stars + q) * (1 << f(H));
  }
  let T = (m) => m.map((k, C) => k == null ? 0 : v(m, C) - a(k).stars);
  function A(m) {
    let k = 0;
    for (let C = 0; C < 6; C++) k += v(m, C);
    return k;
  }
  return { cards: n, getCard: a, doubleCount: f, rail: s, gain: i, builds: c, echoes: r, doubled: l, plus: b, tally: g, localScore: v, bonuses: T, score: A };
}
var Mi, wa, Xt, $r, Po, Cu, Mu, Tu, Hn, zt, In, vt, ot, Ro, rn, Ci, Lu, po, Re, $o, Bn, Nr, ft, Au, ga, gt, qu, Pr, Ie, dn, Ti, Li, Eu, at, Rr, Pe, Ye, ze, Wt, Dr, ka, Ht, ya, Ai, ba, Ft, Lt, Zt, Ut, qi, Pu, Ru, $u, Nu, Du, Iu, Hu, Fu, Bu, Ou, ju, zu, Wu, Yu, Gu, _u, Vu, ut, Ei, Pi, Ri, $i, Ni, Di, Sa, Ii, xa, Xe = lt(() => {
  Mi = [0, 1, 2, 3], wa = ["You", "Ruby", "Miles", "Vera", "Nina", "Felix"], Xt = ["A1", "A2", "A3", "B1", "B2", "B3"], $r = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]], Po = Xt.map((e, t) => $r.flatMap(([n, o]) => t === n ? [o] : t === o ? [n] : [])), Cu = ["#ad1633", "#7822a9", "#9b3921", "#3d51af", "#282b34", "#006b62", "#aa4700", "#61447c", "#507100", "#731836", "#0c5486", "#b12b71", "#08703f", "#864016", "#00717f", "#465f27", "#a3122a", "#6b2fb3", "#2f7d6b", "#3f7f1a"], Mu = [3, 4, 4, 3, 4, 7, 5, 6, 6, 4, 6, 4, 2, 7, 4, 4, 4, 5, 4, 4, 3, 3, 3, 1], Tu = [["Doctor", 1, "Resuscitate", "Add any card from the Discard pile to your hand or team."], ["DJ", 2, "Remix", "Rearrange your team. Then Attack: Swap 1 rival teammate with 1 card from your hand."], ["Costco", 1, "Buy in Bulk", "Draw 2 cards."], ["Disney", 2, "FastPass", "Play another Des, then draw 1 card."], ["Ref", 1, "Official Ruling", "Double ★ for adjacent Pickle, Skipper, and Jockey. (Apply multiplication last.)"], ["Security", 0, "Fort Knox", "When attacked, play Security into an empty spot to block. Adjacent teammates are protected."], ["Jockey", 1, "Inside Rail", "+2★ in the left column."], ["Contractor", 1, "Home Inspection", "Attack: See a rival’s full hand. Take any 1 card."], ["Pickle", 3, "Rally", "Attack: Challenge a rival to rock paper scissors. Winner takes 1 card from loser’s team and adds to their hand."], ["Dining", 2, "Gluten-Free Menu", "Eat up to 2 adjacent cards by placing them under this card. Score the total ★ value of eaten cards. (Can’t eat if team is full. Loses meal if moved.)"], ["Skipper", 2, "Takeout", "Attack: Discard 1 Des from a rival’s team."], ["Bartender", 2, "On the House", "Attack: Discard 1 rival card. Replace it with 1 from your hand. Then draw 1 card."], ["Investor", 1, "Due Diligence", "Special Attack: Guess each rival’s hand size. For each correct guess, take 1 card from that team into your hand. (Cannot be blocked by Security)"], ["Chef", 2, "Pancake Stack", "Stack Chefs in this slot for +2★ each. Stacking doesn’t count as a move."], ["Captain", 2, "All Aboard", "Double ★ for the card directly above or below. (Only 1 Captain per team. Apply multiplication last.)"], ["Hiker", 1, "Summit", "+2★ per adjacent card with 0★ or 1★."], ["Santa", 2, "Christmas Spirit", "Choose a player. They give you 1 card of their choice. They then draw 1 card."], ["Concert", 2, "Deja Vu", "+2★ per teammate directly left or right with 2★ on the card."], ["Yoga", 1, "Hold the Pose", "+3★ if you keep your team unchanged during Final Optimization."], ["Lawn Care", 1, "Weekly Mow", "Once per turn, you may tuck 1 card from your hand here, then draw 1. +1★ each, up to +4★. (Mowing doesn’t count as a move. Discard the stack if Lawn Care moves.)"], ["Parking", 1, "Perfect Spot", "+3★ in the top right corner."], ["Engineer", 2, "Floor Plan", "+4★ if this row’s cards are exactly 1★ → 2★ → 3★ from left to right."], ["Pitch Perfect", 3, "Riff Off", "Attack: Challenge a rival. Secretly choose Harmony or Solo. Both Harmony: 1 free move each. Both Solo: Discard 1 from each other’s teams. One Solo: Soloist takes 1 from rival’s team."], ["Gamemaster", 3, "Bend the Rules", "Choose any card from the deck. Reveal it, then play it now or keep it in hand. Protected from attacks."]], Hn = 4, zt = 16, In = 17, vt = 18, ot = 19, Ro = 3, rn = { yoga: "still", lawnStep: 2, lawnMax: 4, lawnWilt: true, santa: "giver" };
  Ci = /* @__PURE__ */ new Set([22, 1, 7, 8, 10, 11]), Lu = /* @__PURE__ */ new Set([12]), po = 2, Re = Tu.map(([e, t, n, o], a) => ({ id: a, art: a >= 13 ? a + 2 : a, name: e + " Des", stars: t, power: n, badge: "★" + t, color: Cu[a] || "#091c32", timing: a === 5 ? "guard" : [4, 6, 13, 14, 15, 17, 18, 19, 20, 21].includes(a) ? "score" : "play", text: n, condition: o, attack: Ci.has(a) || Lu.has(a), blockable: Ci.has(a), count: Mu[a] })), $o = (e, t) => e.name.localeCompare(t.name, "en"), Bn = 13, Nr = 8, ft = (e) => "Chef (stack of " + e + ")";
  Au = Array.from({ length: Nr - 1 }, (e, t) => ({ ...Re[Bn], id: It(t + 2), height: t + 2, count: 0 }));
  Re[Bn].height = 1;
  ga = Re.length + Nr - 2, gt = ga + 5, qu = { ...Re[vt], id: gt, still: true, count: 0 };
  Pr = /* @__PURE__ */ new Map(), Ie = 9, dn = -2, Ti = { ...Re[Ie], stars: 0, badge: "★0", condition: "Eat all adjacent cards. Tuck them under for +2★ each." }, Li = { ...Ti, name: "Diner Des", timing: "score", power: "Buffet", text: "Buffet", condition: "Once per game, this card can consume all adjacent cards. Place consumed cards underneath. +2★ for every card consumed." }, Eu = { ...Li, id: dn, count: 0, spent: true, condition: "This Diner has already used Buffet." }, at = (e) => Number.isSafeInteger(e) && e < dn ? e<=-100 ? Math.floor(-e/100) : dn - e : 0, Rr = /* @__PURE__ */ new Map();
  Pe = (e) => Ke(e)?.height ?? 0, Ye = (e) => Ke(e)?.growth ?? 0, ze = (e) => e === dn || at(e) ? Ie : Pe(e) ? Bn : Ye(e) ? ot : e === gt ? vt : e, Wt = (e) => e == null ? [] : Pe(e) ? Array(Pe(e)).fill(Bn) : [ze(e)];
  Dr = [0, 1, 2, 100, 101, 102], ka = () => Dr, Ht = (e) => Object.assign(e.slice(), { spots: Dr });
  ya = Dr.map((e, t) => ({ slot: t, point: e })), Ai = () => ya, ba = (e) => e.includes(null) ? ya.filter((t) => e[t.slot] == null) : ya, Ft = (e, t, n = 18) => n >= 18 && !e.some((o, a) => a !== t && o == null);
  Lt = (e, t) => Po[t].filter((n) => e[n] != null);
  Zt = (e, t) => e[t] != null && e[t] !== 5 && Po[t].some((n) => e[n] === 5), Ut = (e, t, n) => Math.abs(t - n) === 3;
  qi = kt(57), prior56 = kt(56), prior55 = kt(55), prior54 = kt(51), prior50 = kt(50), prior49 = kt(49), prior48 = kt(48), restricted47 = kt(47), aura46 = kt(46), preAura = kt(43), prevRules = kt(42), trialqi = kt(41), oldqi = kt(39), threeqi = kt(38), legacyqi = kt(37), Pu = kt(36), Ru = kt(33), $u = kt(32), Nu = kt(31), Du = kt(30), Iu = kt(29), Hu = kt(23), Fu = kt(22), Bu = kt(20), Ou = kt(19), ju = kt(17), zu = kt(15), Wu = kt(14), Yu = kt(13), Gu = kt(12), _u = kt(11), Vu = kt(10), ut = (e) => e < 11 ? Vu : e < 12 ? _u : e === 12 ? Gu : e === 13 ? Yu : e === 14 ? Wu : e === 15 ? zu : e < 18 ? ju : e < 20 ? Ou : e === 20 ? Bu : e < 23 ? Fu : e < 29 ? Hu : e === 29 ? Iu : e === 30 ? Du : e === 31 ? Nu : e === 32 ? $u : e < 36 ? Ru : e < 37 ? Pu : e < 38 ? legacyqi : e < 39 ? threeqi : e < 41 ? oldqi : e < 42 ? trialqi : e < 43 ? prevRules : e < 46 ? preAura : e === 46 ? aura46 : e === 47 ? restricted47 : e === 48 ? prior48 : e === 49 ? prior49 : e === 50 ? prior50 : e < 55 ? prior54 : e < 56 ? prior55 : e < 57 ? prior56 : qi, { gain: Ei, builds: Pi, echoes: Ri, doubled: $i, plus: Ni, tally: Di, localScore: Sa, bonuses: Ii, score: xa } = qi;
});
Xe();
Xe();
var Rs = [0, 1, 2, 3, 4, 5], Qd = 1.5, Jd = 1;
function ef(e, t, n) {
  let o = e.seats?.length || e.rows.length, a = (e.round - 1) * o + (e.turn - e.first + o) % o;
  return e.log.some(({ rally: r }) => r && a - r.at <= o && r.pair.includes(t) && r.pair.includes(n));
}
function tf(e, t) {
  let n = (o) => o.count === 1 && o.placed != null;
  return e.find(n)?.placed === 8 || e.find((o) => o.i === t && n(o))?.placed === 8;
}
var vo = (e) => Rs.filter((t) => e[t] != null && !Zt(e, t));
function nf(e, t) {
  if (!e.includes(5)) return 0;
  let n = 0;
  for (let o of Rs) e[o] != null && Zt(e, o) && (n += t(e, o));
  return Math.min(0.8, n * 0.1);
}
function Ac(e, t, n, spread = 0.025) {
  let o = -1 / 0, a = 0;
  return e.forEach((r, i) => {
    let c = t(r) + n() * spread;
    c > o && (o = c, a = i);
  }), a;
}
var of = /* @__PURE__ */ new Map(), af = /* @__PURE__ */ new Map(), rf = /* @__PURE__ */ new Map(), sf = /* @__PURE__ */ new Map(), lf = /* @__PURE__ */ new Map(), cf = /* @__PURE__ */ new Map(), uf = /* @__PURE__ */ new Map();
function qc(e, t, n) {
  let o = t >= 5 ? -1 : It(Re[13].count) + 1, a = e.map((d) => d ?? o).sort((d, h) => d - h), r = t >= 6 && e.some(Ye) || t >= 14 && e.some(at), i = t < 11 ? cf : t < 12 ? uf : t < 14 ? lf : t < 16 ? sf : t < 23 ? rf : t < 29 ? af : of, c = r ? "v6:" + e.join(",") : t >= 5 ? a.join(",") : a.reduce((d, h) => d * (o + 1) + h, 0);
  if (i.has(c)) return i.get(c);
  let f = Array(6), l = 0;
  function s(d, h) {
    if (d === 6) {
      l = Math.max(l, n(r ? On(f, e, t) : f));
      return;
    }
    let b;
    for (let g = 0; g < 6; g++) h & 1 << g || a[g] === b || (b = a[g], f[d] = b === o ? null : b, s(d + 1, h | 1 << g));
  }
  return s(0, 0), i.set(c, l), l;
}
function df(e, t, n, o, a, r) {
  if (!t.length) return 0;
  let i = o(e), c = e.slice(), f = 0;
  for (let l of new Set(t)) for (let { slot: s, spare: d } of jn(e, l, n, a)) {
    if (l === 13 && Pe(e[s]) === Re[13].count) continue;
    c[s] = Pt(e, s, l);
    let h = r && l === Ie ? Ct(c, s, d, a)?.row ?? c : c;
    f = Math.max(f, o(h) - i), c[s] = e[s];
  }
  return f;
}
var tr = { rush: 9, attack: 16, balanced: 20, engine: 26 };
function Ec(e, t, n = e.log.length) {
  let o = 0;
  for (let a = 0; a < Math.min(n, e.log.length); a++) {
    let r = e.log[a], i = r.audit?.rivals.indexOf(t) ?? -1;
    if (i >= 0) return Math.max(0, r.audit.actual[i] + o);
    r.i === t && (o += r.delta ?? 0);
  }
  return Math.max(0, 3 + o);
}
function Es(e, t) {
  for (let n of e.log) if (n.i === t) {
    if (n.delta < 0) break;
    if (n.obtained != null) return n.obtained;
  }
}
function Pc(e) {
  return [3, 6].includes(e) ? 4 : [5, 10, 12, 13, 15, 17, 18, 19].includes(e) ? 2 : e === 16 ? 1 : 0;
}
var Ps = (e) => e === 10 || e === 11 || e === 12, Rc = (e) => e === 8 || e === 12;
// Rules 52. Estimate options a placement leaves for later turns. The regular
// one-play search already counts realized points; these credits are for the
// second teammate or a future draw. Never inspect the deck or a rival hand.
function layoutPotential(row,hand,style,rules) {
  if (rules < 52 || !row.includes(null)) return 0;
  const stars = id => ut(rules).getCard(id)?.stars;
  const fits = (slot, wanted) => hand.some(id =>
    stars(id) === wanted && canJoinTeam(row,id,slot,rules));
  let value = 0, bestPlan = 0;
  for (const left of [0,3]) {
    const mid = left+1, right = left+2;
    const set = row[mid] === 21;
    if (!set && (row[mid] != null || !hand.includes(21))) continue;
    if (row[left] != null && stars(row[left]) !== 1) continue;
    if (row[right] != null && stars(row[right]) !== 3) continue;
    // A completed Floor Plan already earns all four points in score().
    if (set && row[left] != null && row[right] != null) continue;
    const one = row[left] != null ? 1 : fits(left,1) ? .78 : .35;
    const three = row[right] != null ? 1 : fits(right,3) ? .78 : .18;
    // Don't spend the same held Engineer twice on two possible rows.
    const chance = 2.2 * one * three;
    if (set) value += .85 + chance;
    else bestPlan = Math.max(bestPlan, chance);
  }
  value += bestPlan;
  for (const slot of Rs) {
    const id = row[slot];
    if (id == null) continue;
    if (id === 21 && slot % 3 !== 1) value -= .65;
    for (const next of Po[slot]) {
      if (row[next] != null) continue;
      const across = Math.abs(slot-next) === 3;
      // Preserve space for neighbors, especially cards already in hand.
      if (id === 15) value += fits(next,1) || hand.includes(5) ? .34 : .18;
      if (id === 17 && !across) value += fits(next,2) ? .42 : .19;
      if (id === 4) value += hand.some(c=>fo(id,c,across)) ? .32 : .11;
      if (id === 14 && across) value += fits(next,3) ? .46 : .2;
      if (id === 5) value += .09;
    }
  }
  // Pull Through needs both halves of a column clear. Value keeping the
  // last feasible lane open, not every empty slot.
  if (hand.includes(20) && (pullThrough(rules) ? [0,1,2].some(k=>row[k]==null && row[k+3]==null) : row[2]==null)) value += .5;
  return value * (style === 'rush' ? .65 : style === 'engine' ? 1.15 : .9);
}
function $s(e, t, n = "balanced", o = 2) {
  let { cards: a, score: r, localScore: i } = ut(e.rules), c = (P) => nf(P, i), { i: f, options: l } = t;
  if (l.length < 2) return 0;
  if (t.type === "finalSwap") {
    let P = l.map((Y) => r(Y.row));
    return P.indexOf(Math.max(...P));
  }
  if(t.type==="riff"){
    // Risk averse with a full team, more aggressive when trailing.
    const risk=(n==='attack'?.78:n==='rush'?.32:.55)+(r(e.rows[t.j])>r(e.rows[f])?.12:0)-(e.rows[f].includes(null)?0:.20)
    if (e.rules < 54) return e.rand()<risk?1:0
    // A small hand makes a mutual draw tempting. A valuable rival target
    // makes Solo tempting. Never consult the rival’s secret choice.
    const steal = e.rows[t.j].some((id,k)=>id!=null && id!==23 && i(e.rows[t.j],k)>=5)
    // A second move is worth negotiating for when I can use it.
    const usable = e.rules>=55 && (!e.rows[f].includes(null) || e.hands[f].some(id=>jn(e.rows[f],id,false,e.rules).length))
    const incentive = e.rules < 55 ? 0 : usable ? (n==='rush'?.12:.08) : -.16
    const adjusted = risk - incentive + (steal ? .12 : 0) - (e.hands[f].length<=1 ? .16 : 0)
    return e.rand()<Math.min(.92,Math.max(.08,adjusted))?1:0
  }
  if (t.type === "rps" || n === "random") return Math.floor(e.rand() * l.length);
  let s = e.rows[f], d = e.hands[f], h = (e.seats ?? e.rows.map((P, Y) => Y)).filter((P) => P !== f), b = (P) => r(e.rows[P]), g = Math.max(...h.map(b)), v = h.every((P) => !e.rows[P].includes(null)), T = v && !s.includes(null), A = !T && !e.closing, m = (P, Y, Q = false) => df(P, Y, Q, r, e.rules, e.rules >= 13 && A && !Q), k = n === "attack" ? 1.25 : n === "rush" ? 0.35 : 0.74, C = A ? n === "engine" ? 0.64 : n === "rush" ? e.rules >= 52 ? 0.22 : 0 : 0.43 : 0, q = (P) => Ac(l, P, e.rand, playSpread);
  // One seeded draw per option, as before. Allow close calls about *which*
  // card to play, never random placements or mistakes in the final puzzle.
  const playSpread = e.rules >= 54 && A && t.type === "play"
    ? ({rush:.85,attack:.65,balanced:.55,engine:.4}[n] ?? .55) : .025;
  function reserve(id) {
    if (e.rules < 54 || !A || d.filter(c=>c===id).length>1) return 0;
    // Budget for one future play, using only my own hand and the table.
    if (id===23 || id===12) return 3;
    if (id===13 && s.some(Pe)) return 2;
    if (id===20 && (pullThrough(e.rules) ? [0,1,2].some(i=>s[i]==null && s[i+3]==null) : s[2]==null)) return 1;
    if (s.includes(21) && [0,3].some(i=>s[i+1]===21 &&
        ((s[i]==null && ut(e.rules).getCard(id).stars===1 && ut(e.rules).getCard(s[i+2])?.stars===3) ||
         (s[i+2]==null && ut(e.rules).getCard(id).stars===3 && ut(e.rules).getCard(s[i])?.stars===1)))) return 2;
    return 0;
  }
  const plan = (row,hand=d) => layoutPotential(row,hand,n,e.rules);
  if (t.type === "rallySwap") return q((opt) => opt.gain + k * opt.loss);
  if (t.type === "floor") return q((P) => {
    if (P.pass) return 0.01;
    let Y = e.rules >= 34 && P.id === Ie ? Ct(P.row, P.slot, P.spare, e.rules) : null;
    return r(Y?.row ?? P.row) - r(s) - (P.hand != null ? 0.35 : 0);
  });
  if (t.type === "disrupt") return q((P) => P.pass ? 0.01 : b(P.target) - r(P.row));
  if (t.type === "search") return q((P) => {
    if (e.rules >= 52 && !jn(s,P.id,false,e.rules).length) return -1;
    return m(s, [P.id]) + (e.rules >= 52 ? plan(s,[...d,P.id]) : 0) +
      ([1, 3, 7, 10, 12, 21].includes(P.id) ? 0.75 : 0);
  });
  if (t.type === "recruit") return q((P) => P.pass ? 0 : r(yt(s, P.slot, Pt(s, P.slot, P.id))) - r(s) + 0.5);
  if (t.type === "guess") {
    let P = Math.min(e.handLimit ?? 1 / 0, Ec(e, t.target, tr[n] ?? tr.balanced));
    return Math.max(0, l.findIndex((Y) => Y.n === P));
  }
  if (t.type === "trim") {
    let P = [1, 1, 0, 4, 1, 4, 0, 2, 1, 0, 2, 1, 2, 0, 1, 0, 1, 2, 2, 1, 1, 1, 1, 1], Y = l.map(({ id: Q }) => m(s, [Q]) + P[ze(Q)] - (Q !== 13 && d.filter((le) => le === Q).length > 1 ? 2 : 0));
    return Y.indexOf(Math.min(...Y));
  }
  function H(P) {
    return m(s, Wt(P)) + Pc(P) + (P === 5 && !d.includes(5) ? 3 : 0);
  }
  function N(P, Y, Q) {
    let re = e.rows[P], le = yt(re, Y, Q ?? null);
    return r(re) - r(le) + (A ? c(re) - c(le) : 0);
  }
  function W(P, Y) {
    return Y.length ? Es(e, P) === 5 ? 1 : 0.23 : 0;
  }
  function F(P, Y, Q, re = t.c) {
    let le = e.rows[P];
    if (a[re]?.blockable && Zt(le, Y)) return -1 / 0;
    let de = N(P, Y, Q), I = re === 8 || re === 12 ? [] : zn(le, Y, e.rules), me = W(P, I), w = de;
    for (let V of I) w = Math.min(w, N(P, V, 5));
    let M = Rc(re) && A ? H(le[Y]) * 0.3 : 0;
    return (1 - me) * (de + M) + me * w - Math.min(10, g - b(P)) * (A ? 0.42 : 1);
  }
  function y(P, Y) {
    let Q = d.filter((re) => re === P).length > 1;
    return H(P) + (P===12 && t.c===zt ? 0 : reserve(P)) + (P === 5 && !Q ? 3 : 0) + 0.65 * m(e.rows[Y], [P]) - (Q && P !== 13 ? 1 : 0);
  }
  if (t.type === "offer" && t.c === zt && e.rules >= 53) {
    const recipient = e.rows[t.j];
    return q(({id}) => {
      // A final-slot Santa can leave only Final Optimization. Neither
      // player can trigger the gift then, so compare scoring fits alone.
      if (!A) return -m(s,[id],true) - m(recipient,[id],true);
      // Unlike a Bartender replacement, Santa's gift goes into a hand.
      // Investor can wait out the opening rounds and steal through Security.
      // Losing that opportunity AND giving it away costs roughly a 3-star
      // target on each side. Discount additional guesses and duplicate copies.
      const duplicate = d.filter(card => card === id).length > 1;
      const audit = id === 12 ? (duplicate ? 3 : 6) + .5 * (h.length - 1) : 0;
      return -y(id,t.j) - audit;
    });
  }
  if (t.type === "offer") return q((P) => -y(P.id, t.j));
  // A grudge can break a close call between rival players. It never makes
  // a bot play an attack, changes legal targets or overrides a DJ pass.
  const grudge = e.rules >= 54 && (t.type === "target" || t.type === "rival")
    && e.grudges?.find(hit => hit.victim === f && e.round <= hit.expires
      && l.some(opt => opt.target != null && opt.target !== hit.attacker));
  const nudge = target => grudge && grudge.attacker === target
    ? (n === 'attack' ? .85 : n === 'rush' ? .35 : n === 'engine' ? .45 : .65)
    : 0;
  function x(P, Y, Q) {
    if(e.rules>=52 && !canJoinTeam(e.rows[Y],P,Q,e.rules)) return -Infinity;
    let re = e.rows[Y], le = re[Q];
    if (P === le) return 0;
    let de = N(Y, Q, P), I = W(Y, zn(re, Q, e.rules)), me = T ? 1 : k, w = de * Math.max(0.2, 1 - (g - b(Y)) * 0.1), M = T ? m(s, Wt(le)) - m(s, [P]) : H(le) - H(P) + 0.7 * (Pe(le) - 1);
    return (1 - I) * (me * w + (T ? 0.65 : 0.36) * M);
  }
  if (t.type === "tradeOut" || t.type === "target" && t.c === 1) {
    let P = function(Q) {
      if (Q.pass) return 0.05;
      if (t.targetFirst) return t.type === "tradeOut" ? x(Q.id, t.target, t.slot) : Math.max(...d.map((le) => x(le, Q.target, Q.slot)));
      if (t.type === "target") return x(t.gift, Q.target, Q.slot);
      let re = -1 / 0;
      for (let le of h) for (let de of vo(e.rows[le])) re = Math.max(re, x(Q.id, le, de));
      return re;
    }, Y = l.map(P);
    if (grudge)
      Y = Y.map((value,index) => value > .05 ? value + nudge(l[index].target) : value);
    return Y.indexOf(Math.max(...Y));
  }
  let L = /* @__PURE__ */ new Map();
  function E(P, Y, Q) {
    if(e.rules>=52 && !canJoinTeam(e.rows[Y],P,Q,e.rules)) return -Infinity;
    return L.has(P) || L.set(P, A ? 0.3 * H(P) : 0), F(Y, Q, P, 11) - L.get(P);
  }
  if (t.type === "target") {
    if (t.c === 8 && h.length === 1) return q((Y) => F(Y.target, Y.slot) - (e.rows[Y.target][Y.slot] === 8 ? Jd : 0));
    if (t.c !== 11) return q((Y) => F(Y.target, Y.slot) + nudge(Y.target));
    let P = [...new Set(d)];
    return q((Y) => Math.max(...P.map((Q) => E(Q, Y.target, Y.slot))) + nudge(Y.target));
  }
  if (t.type === "gift") return q((P) => E(P.id, t.j, t.slot));
  if (t.type === "block") {
    let P = t.c === 8 || t.c === 22, Y = t.c === 7, Q = t.c === 9, re = !P && !Y && !Q, le = (me) => Math.max(0, ...vo(e.rows[me]).map((w) => N(me, w))), de = P ? (le(f) - le(t.attacker)) * 0.5 : 0, I;
    return Q && (I = d.includes(t.request) ? t.request : d.reduce((me, w) => y(me, t.attacker) <= y(w, t.attacker) ? me : w)), q((me) => {
      let w = me.block === "pass", M = w ? t.c === 21 ? No(s, t.slot, t.second, e.rules) : re ? yt(s, t.slot, t.gift ?? null) : s : yt(s, me.slot, 5), V = r(M);
      if (v && !M.includes(null) && !(w && P)) return V + (V > g ? 100 : V === g ? 35 : -60);
      let O = d.slice();
      if (!w) O.splice(O.indexOf(5), 1, ...e.rules >= 33 ? [] : Wt(s[me.slot]));
      else if (Q) O.splice(O.indexOf(I), 1);
      else if (Y) {
        let J = O.map(H);
        O.splice(J.indexOf(Math.max(...J)), 1);
      }
      let _ = V + m(M, O) + c(M);
      return w ? t.c === 1 ? _ - 0.35 * (m(e.rows[t.attacker], Wt(s[t.slot])) - m(e.rows[t.attacker], [t.gift])) : P ? _ - de + 0.35 : Y || Q ? _ - 1 : _ + (Rc(t.c) ? -1 : 0.45) : _;
    });
  }
  if (t.type === "rival") return q((P) => {
    let Y = P.target;
    if (t.c === 8 || t.c === 22) {
      let re = vo(e.rows[Y]).map((de) => F(Y, de)), le = o >= 2 && h.length > 1 && ef(e, f, Y);
      return re.length ? Math.max(...re) - (le ? 3.5 : 0) + nudge(Y) : -100;
    }
    let Q = Es(e, Y);
    return Ec(e, Y) + b(Y) * 0.15 + (Q != null ? H(Q) : 0) + (t.c === 7 ? nudge(Y) : 0);
  });
  if (t.type === "inspect") return q((P) => H(P.id));
  if (t.type === "mow") {
    let P = e.rules < 4 && s.some((Y) => Ye(Y));
    return q((Y) => Y.pass ? 0 : 1 + (P ? 1 : 0) + (A ? 0.6 : 0) - 0.55 * H(Y.id) - reserve(Y.id) - (d.length < 2 ? 3 : 0));
  }
  function p(P, Y, Q, re) {
    if (Q == null) return 0.43 * m(P, [Y]) + 0.34 * Pc(Y);
    let le = e.rules >= 32, de = yt(P, Q, le ? Pt(P, Q, Y) : Y);
    le && Y === Ie && (de = Ct(de, Q, re, e.rules)?.row ?? de);
    let I = r(de), me = I - r(P) + plan(de) - plan(P);
    return le && (!a[Y].attack || !e.peaceful || e.round > po) && (Y === 3 && (me += m(de, d)), Y === 1 && (me += qc(de, e.rules, r) - I), [0, 2, 7, 10, 12, 16, e.rules>=43?22:21, 23].includes(Y) && (me += 1)), v && !de.includes(null) ? me + (I > g ? 100 : I === g ? 35 : -60) : me + 0.7 + c(de) - c(P);
  }
  function R(P, Y) {
    let Q = p(P, Y, null);
    if (e.rules >= 32) for (let { slot: re, spare: le } of jn(P, Y, false, e.rules)) (Y !== 0 || P[re] !== 0) && (Q = Math.max(Q, p(P, Y, re, le)));
    else for (let re of va(P, e.rules)) Q = Math.max(Q, p(P, Y, re));
    return Q;
  }
  if (t.type === "recover") return q((P) => R(s, P.id));
  if (t.type === "recoverTo") return q((P) => p(s, P.id, P.slot, P.spare));
  if (t.type === "request") {
    let P = Es(e, t.j);
    return q((Y) => Y.id === P ? 100 : H(Y.id) - 2 * d.filter((Q) => Q === Y.id).length);
  }
  if (t.type === "remix") return q((P) => {
    let Y = e.rules >= 6 ? On(P.row, s, e.rules) : P.row;
    return r(Y) + plan(Y) + (A ? c(Y) : 0) + (P.pass ? 0.05 : 0);
  });
  let G = Ps(t.c) || l.some((P) => Ps(P.id)), j = h.filter((P) => Fn(e.rows[P], e.rules)), K = G ? ((P) => Math.max(0, ...j.flatMap((Y) => vo(e.rows[Y]).map((Q) => F(Y, Q, null, P)))))(10) : 0, z = 0, S = 1;
  if (!e.closing && d.includes(12) && (t.c === 12 || l.some((P) => P.id === 12))) {
    let P = (tr[n] ?? tr.balanced) - 1, Y = e.log.slice(0, P);
    for (let Q of j) {
      let re = Rs.filter((w) => e.rows[Q][w] != null);
      if (!re.length) continue;
      let de = e.log.length <= P || Y.some((w) => w.audit?.rivals.includes(Q)) ? 1 : 0.42, I = re.map((w) => F(Q, w, null, 12)), me = Math.max(...I);
      z += de * Math.max(0, me), S *= 1 - de;
    }
  }
  let B, Z;
  function ce(P, { slot: Y, point: Q, spare: re }) {
    let le = yt(s, Y, Pt(s, Y, P), Q), de = d.slice();
    if (de.splice(de.indexOf(P), 1), e.closing) return r(le) + (le.includes(null) ? m(le, de, true) : 0);
    P === Ie && e.rules >= 13 && (le = Ct(le, Y, re, e.rules)?.row ?? le);
    let I = P === 1 ? qc(le, e.rules, r) : r(le) + plan(le,de);
    if (P === 3 && e.rules === 24 && s[Y] == null && !le.includes(null)) {
      for (let w = 0; w < 5; w++) for (let M = w + 1; M < 6; M++) I = Math.max(I, r(No(le, w, M, e.rules)));
      return v ? I + (I > g ? 100 : I === g ? 35 : -30) : I + 0.3;
    }
    if (P === Ie && e.rules === 12) {
      let w = Ct(le, Y, re, e.rules);
      w && (I = Math.max(I, r(w.row) + w.food.length));
    }
    // Save a useful attack for round 3, especially if that is next turn.
    // DJ can still rearrange the team. A great scoring fit can outweigh waiting.
    if (e.rules>=54 && e.peaceful && e.round<=po && a[ze(P)].attack && P!==1)
      I -= (n==="attack"?1.25:n==="rush"?.35:.75) * (e.round===po ? 1 : .6);
    if (a[ze(P)].attack && (e.peaceful && e.round <= po || !j.length)) return I + C * m(le, de) - 0.85;
    let me = v && !le.includes(null);
    if (P === 1 && de.length) {
      if (Z == null) {
        Z = 0;
        let w = new Set(de);
        for (let M of j) for (let V of vo(e.rows[M])) {
          let O = 1 - W(M, zn(e.rows[M], V, e.rules));
          for (let _ of w) if(e.rules<52 || canJoinTeam(e.rows[M],_,V,e.rules)) Z = Math.max(Z, N(M, V, _) * O);
        }
      }
      I += Math.min(3, k * Z * 0.55);
    }
    if (me && !Ps(P) && P !== 8) {
      let w = I - g;
      return w >= 0 ? I + (w > 0 ? 100 : 35) : P === 3 && de.length ? I + m(le, de) : I - 30;
    }
    if (P === 11 && de.length && j.some((w) => e.rows[w].some((M) => M != null))) {
      if (!B) {
        let w = de.map((V) => {
          let O = -1 / 0;
          for (let _ of j) for (let J of vo(e.rows[_])) O = Math.max(O, E(V, _, J));
          return O;
        }), M = Math.max(...w);
        B = { index: w.indexOf(M), value: e.rules>=52 && !Number.isFinite(M) ? 0 : M };
      }
      de.splice(B.index, 1), I += k * B.value * (A ? 0.55 : 0.88);
    }
    if (P === 3 && de.length ? (I += m(le, de) + 0.3, de.includes(3) && de.length > 1 && (I += 1)) : C && (I += C * m(le, de)), P === 12 && (me && I < g && (I -= 30 * S), I += k * z), A && !me && (I += c(le)), P === 5 && !de.includes(5) && (I -= 1.2), P === 10 && e.round > 1 && (I += k * K * (A ? 0.55 : 0.88)), A && P === 7 && (I += 0.85), P === 0) {
      let w = new Set(e.trash);
      if (s[Y] != null) for (let M of Wt(s[Y])) w.add(M);
      w.size && (I += Math.max(...Array.from(w, (M) => R(le, M))));
    }
    return A && P === 2 && (I += 0.57), I;
  }
  if (e.rules >= 26 && s.some(Pe)) {
    if (t.type === "play" || t.type === "endTurn") {
      let P = l.findIndex((Y) => Y.id === 13 && Y.hand != null);
      if (P >= 0) return P;
    }
    if (t.type === "place" && t.c === 13 && !e.closing) return q((P) => Pe(s[P.slot]) ? r(yt(s, P.slot, Pt(s, P.slot, 13))) : -1 / 0);
  }
  if (t.type === "place") return q((P) => ce(P.id ?? t.c, P));
  if (t.type === "play" || t.type === "endTurn") {
    let P = l.findIndex((Q) => Q.mow != null || Q.eat != null || Q.mergeFrom != null);
    if (P >= 0) {
      let Q = r(s) + c(s), re = l.slice(P), le = Ac([...re, { pass: true }], (de) => {
        if (de.pass) return 0;
        if (de.mergeFrom != null) return r(de.row) + c(de.row) - Q - 0.1;
        if (de.eat != null) return de.meal === 1 && s.includes(null) && A ? -1 : r(de.row) + c(de.row) - Q + de.food.length;
        if (e.rules < 29 && de.from == null && d.length < 2 && t.type === "play") return -1;
        let I = yt(s, de.mow, sn(Ye(s[de.mow]) + 1));
        return de.from != null && (I[de.from] = de.left), r(I) + c(I) - Q + (de.from == null ? (A ? 0.6 : 0) - 0.55 * H(de.id) - reserve(de.id) : 0);
      }, e.rand);
      return le < re.length ? P + le : t.type === "endTurn" ? 0 : $s(e, { ...t, options: l.slice(0, P) }, n, o);
    }
    let Y = /* @__PURE__ */ new Map();
    return q((Q) => {
      if (Q.a != null) return r(Q.row) + C * m(Q.row, d) + (A ? c(Q.row) : 0);
      if (Q.pass && (!t.extra || t.optimize)) return r(s) + C * m(s, d) + (A ? c(s) : 0) + 0.05;
      if (Q.pass) return r(s) + (T ? b(f) > g ? 100 : b(f) === g ? 35 : -60 : 0) + 0.05;
      Y.has(Q.id) || Y.set(Q.id, Math.max(...jn(s, Q.id, e.closing, e.rules).map((le) => ce(Q.id, le))));
      let re = Q.id === 8 && !e.closing && (h.length === 1 ? tf(e.log, f) : o >= 2 && e.log.find((le) => le.count === 1 && le.placed != null)?.placed === 8);
      return Y.get(Q.id) - (re ? o >= 2 ? 3.5 : Qd : 0);
    });
  }
  return 0;
}
var ta = 57;
function pullThrough(rules) { return rules >= 51 && rules <= 56; }
// Only active teammates count. An exchange can replace the existing Captain.
export function canJoinTeam(row, id, slot = -1, rules = ta) {
  // Pull Through checks entry only. Moving a teammate never rechecks it.
  if (pullThrough(rules) && id === 20) return slot >= 0 && slot < 3 && row[slot+3] == null;
  return rules < 49 || id !== 14 || !row.some((card, i) => card === 14 && i !== slot);
}
function ff(e) {
  return e.type === "place" || (e.targetFirst ? e.type === "tradeOut" : e.type === "target" && !!e.trade);
}
var pf = { title: "Des of All Trades", inspiration: "Family card game", goal: "Fill every team, then make one optional swap each. Highest score wins.", rules: Nc(), guide: Re };
function Nc(e = ta) {
  let t = e >= 32 ? "Play the recovered card immediately with its power or keep it in hand. A recovered Doctor can’t replace another Doctor." : "A recovered teammate joins without a play power or stacking.", n = e >= 31 ? " They give you a card of their choice, then immediately draw 1 replacement." : " They give you a card of their choice.", o = e >= 36 ? " A full team cannot block." : e >= 33 ? " If your team is full, swap Security for any teammate other than Security. Discard that teammate and all cards underneath." : e >= 30 ? " If your team is full, swap Security for any teammate other than Security. Return that teammate to hand." : " A full team cannot block.";
  const total=e>=50?100:101, rare=e>=50?"two Investors and one Gamemaster":"two each of Investor and Gamemaster";
  return ["For 2–6 players, use all "+total+" cards: seven each of Chef and Security, six each of Pickle, Contractor and Skipper, five each of Jockey and Concert, four each of DJ, Costco, Ref, Dining, Bartender, Captain, Hiker, Santa, Yoga and Lawn Care, three each of Doctor, Disney, Parking, Engineer and Pitch Perfect, and "+rare+". Shuffle all "+total+" together. Deal one at a time clockwise, starting with the first player, until everyone has three. Leave the rest face down as the draw pile.", "Rounds 1 and 2 are for building. Any Des can be played, but neither Attacks nor Special Attacks trigger, even on extra plays. DJ can rearrange his team. Both start in round 3 against teams with at least two occupied spots.", "Take turns clockwise. At the start of each regular turn, draw 1 card, or 2 if your hand is empty. This applies even with a full team. Play one Des and resolve his power, or use a full-team option below. Once on your turn, before or after a play, you may tuck one card from your hand face down under Lawn Care, then draw 1. Each adds exactly 1★ regardless of stars on the card. Each Lawn Care holds up to four cards. Tucked powers do nothing. Discard the tucked cards if Lawn Care changes spots or leaves the team. Keep all extras. There is no end draw.", "Your team has two rows of three. Fill an empty spot whenever you can, including on an extra play. With six Deses, you can optimize. Swap two positions instead of playing, replace a teammate from hand and use the new power, or pass. To replace, discard the outgoing Des first. To pass, keep your team and end your turn. Bartender can replace a rival teammate even if that team has empty spots.", "During a regular turn a play power fires once when you play a Des onto your own team, including a FastPass play. Moving a teammate or taking a card into hand never fires a power. After all powers and blocks resolve, check the teams. If all teams are full, move to Final Optimization.", "Starting with the next player clockwise, each player may swap two teammates, replace one teammate from hand or pass. Discard the teammate you replace, including any stack. No draws, stacking or play powers during Final Optimization. Scoring abilities still count. Then score every team. Highest score wins. Tied leaders play One last rally. Win two throws of Rock, Paper, Scissors to advance. Draws replay. With three or more leaders, play in turn order, sending each winner to the back of the line until one remains.", "Score each occupied spot separately, in any order. Always read stars on the card, never a teammate’s total. Ref’s Official Ruling doubles adjacent Jockey, Pickle and Skipper. Captain doubles the teammate directly above or below. After adding bonuses, double the subtotal for every qualifying Ref and Captain.", "Start with stars on the card and add every matching adjacent card bonus. Adjacent means sharing an edge. Diagonals never count. Jockey gets 2 extra stars in the left column. Hiker gets 2 per adjacent card with 0 or 1 star on the card. A Chef stack counts as an adjacent card with 2 stars on the card. These bonuses stack. Double this subtotal last if Ref or Captain applies. Recount when the team changes.", "Play one Chef to start a Pancake Stack worth 2 stars. On your regular turn, stack Chefs from your hand or team for free before or after your play. Move the whole stack onto another Chef, leaving its old spot empty. No stacking during Final Optimization. If your hand runs out, finish resolving powers and end your turn. Each extra Chef adds 2 stars. Captain doubles the whole stack. A stack fills one spot. A steal or knockout takes the whole stack. Separate the cards in hand or in the discard pile. Doctor recovers only one card.", "Santa works from round 1. Choose a player with cards in hand." + n, "Doctor adds any discard to your hand or an empty spot on your team. If your team is full, you can replace a teammate instead. " + t + " Skip recovery if the pile is empty. Costco draws two cards. Disney lets you play another Des, resolve his power, then draw one card. If Disney fills the last spot, play from hand to replace a teammate. You cannot swap positions with FastPass. If your hand is empty, still draw one. Choosing to skip an available extra play forfeits its draw. A second Disney can grant another extra play.", (pullThrough(e) ? "Play Parking in the top row with an empty space directly below. " : "Parking gets +3★ in the top right. ")+"Engineer gets +4★ if this row’s cards are exactly 1★ → 2★ → 3★ from left to right.", e >= 37 ? "Pitch Perfect challenges a rival to a Riff Off. Both players secretly choose Harmony or Solo. If both choose Harmony, "+(e>=55?"each gets 1 free move, challenger first. Play from hand or optimize if full. Powers work.":"each draws 1 card.")+" If both go solo, each chooses 1 card to discard from the other’s team. If only 1 goes solo, that player takes 1 card from the other’s team into their hand." : "Engineer may swap two of your teammates or replace another teammate from hand" + (e >= 34 ? " and use its power" : " without firing its power") + ". Then, starting in round 3, swap two unprotected teammates on one rival team. Security can block the attack.", "Only Investor can target Gamemaster. Choose any card from the deck, reveal it, then "+(e>=56?"play it now or keep it in hand.":"add it to your hand.")+" Shuffle the deck.", "A sword marks a blockable Attack. A lightning bolt marks a Special Attack, which Security cannot block. DJ rearranges his own team first, including empty spots. He can then swap one card from his hand with an unprotected rival teammate. The teammate goes into his hand, including every Chef in a stack. The card from hand takes that spot without activating its play power. Blocking stops only the swap.", "Contractor privately sees one rival’s hand and takes a card. If your team is full after placing Dining, skip the meal. Otherwise eat cards from two adjacent slots. Choose which two if there are three. If there is only one, eat that one. Eating Lawn Care adds 1★ and discards its tucked cards. Add the stars on each eaten card. A stack uses one pick and every Chef scores. Discard any cards under Dining or Lawn Care when either moves or leaves the team, including when eaten. Investor’s Special Attack is Due Diligence. Guess one rival’s hand size at a time. Reveal their count immediately. On a hit, take one Des from their team into your hand before guessing again. Skip teams with fewer than two teammates. Due Diligence can take protected teammates.", "Skipper discards a rival teammate. For Bartender, choose a rival teammate first, then choose his replacement from your hand. The rival may block after seeing the gift. If unblocked, discard the target and put the gift in his spot. Gifts score normally but never activate a play power. After successfully replacing a rival teammate, draw 1 card. A gifted Disney grants no extra play. Pickle challenges a rival to Rock, Paper, Scissors. Ties replay. Win 2 throws to take a card from the loser’s team and add it to your hand.", "When threatened by a sword Attack, play Security from hand into any empty spot to block immediately, even far from the target." + o + " Block Contractor before inspection, Pickle before the Rally, Skipper after targeting, and DJ or Bartender once both cards are revealed. The attacker keeps their card if blocked. A Rally has no second block. Only a new Security from hand can block an Attack.", "Security stays for 0 stars and protects adjacent teammates against Attacks, including the Rally prize. Security cards themselves remain legal targets. Protection moves with Security and ends when he leaves. A gifted or recovered Security protects adjacent cards too. Play Security like any Des, or keep him in hand to block. If you hold only Security cards, you may pass instead. During scoring-only gap filling, any card may fill a spot. Skip a power with no legal target.", "Empty deck? Shuffle the discard pile into a new deck once. Do this when you need to draw, even mid-power, or at the end of a turn if anyone still has gaps. If the deck runs out again or there are no discards, finish the turn with any draws available. If the deck is still empty, go clockwise filling gaps. Skip full teams. Play just one card into an empty spot. Scoring still applies, but skip stacking, play powers and regular draws. Only if a player needs a card to play, draw one, shuffling the discards into a new deck if needed. If both piles are empty, take a random card from the largest hand."];
}
function nr(e, t) {
  for (let n = e.length - 1; n > 0; n--) {
    let o = Math.floor(t() * (n + 1));
    [e[n], e[o]] = [e[o], e[n]];
  }
  return e;
}
function hf(e = Math.random, t = 0, n = 4, o, a = ta) {
  if (!Number.isInteger(n) || n < 2 || n > 6) throw new RangeError("Choose 2 to 6 players.");
  if (!Number.isInteger(t) || t < 0 || t >= n) throw new RangeError("Choose a first player at this table.");
  let r = Array.from({ length: n }, (f, l) => l), i = nr(ut(a).cards.flatMap((f) => Array(o ? o[f.id] : f.count).fill(f.id)), e), c = r.map(() => []);
  for (let f = 0; f < 3; f++) for (let l of r) c[(t + l) % n].push(i.pop());
  return { peaceful: true, rules: a, ...(a>=54?{grudges:[]}:{}), tucked: r.map(() => Array.from({ length: 6 }, () => [])), rand: e, first: t, seats: r, deck: i, hands: c, trash: [], tray: [], rows: r.map(() => Object.assign(Array(6).fill(null), { spots: [0, 1, 2, 100, 101, 102] })), log: [], winners: [], round: 1, turn: t, played: null, closing: false };
}
var $c = (e) => (e > 0 ? "+" : "") + e + " ★", ke = (e) => e == null ? "an empty spot" : Pe(e) > 1 ? ft(Pe(e)) : Ke(e).name + (Ye(e) ? " (+" + Ye(e) + "★)" : ""), Dc = (e, t) => ut(e.rules).score(e.rows[t]);
function mf(e, rules) {
  let t = [];
  function n(o, a) {
    if (!a.length) {
      let r = Object.assign(o, { spots: ka(e).slice() });
      t.push({ row: r, pass: t.length === 0 });
      return;
    }
    a.forEach((r, i) => {
      a.indexOf(r) === i && n([...o, r], a.filter((c, f) => f !== i));
    });
  }
  return n([], e), rules >= 46 ? t : t.filter((q) => e.every((v, i) => v !== 23 || q.row[i] === 23));
}
function or(e, t, final = false) {
  let n = [];
  for (let o = 0; o < e.length; o++) for (let a = o + 1; a < e.length; a++) {
    if (!final && t < 46 && (e[o] === 23 || e[a] === 23)) continue;
    let r = No(e, o, a, t);
    n.push({ a: o, b: a, row: r, label: "Swap " + ke(e[o]) + " and " + ke(e[a]) });
  }
  return n;
}
function Ic(e, t, n) {
  let o = Ht(e);
  rn.yoga === "still" && o.forEach((i, c) => {
    i === vt && (o[c] = gt);
  });
  let a = [{ pass: true, row: o, label: "Keep my team" }];
  a.push(...or(e, n, n >= 45));
  let r = (i) => ze(i) === 13 && Pe(i) < Re[13].count;
  return t.forEach((i, c) => (i !== 5 || n >= 2) && e.forEach((f, l) => {
    if ((f === 23 && n < 45) || !canJoinTeam(e,i,l,n)) return;
    let s = Ht(e);
    if (i === 13 && n >= 2 && r(f)) {
      if (n >= 26) return;
      s[l] = Pt(e, l, 13), a.push({ hand: c, id: i, slot: l, prior: f, stack: true, row: s, label: "Add Chef Des to the stack" });
      return;
    }
    s[l] = i, a.push({ hand: c, id: i, slot: l, old: f, row: s, label: "Replace " + ke(f) + " with " + ke(i) });
  })), a;
}
function gf(e, t = ta) {
  if (!e) return null;
  let { row: n, hand: o, actual: a } = e, { score: r } = ut(t), i = /* @__PURE__ */ new Set(), c = -1 / 0, f;
  for (let l of Ic(n, o, t)) {
    let s = l.row.join(",");
    if (i.has(s)) continue;
    i.add(s);
    let d = r(l.row);
    d > c && (c = d, f = l);
  }
  return { perfect: a === c, actual: a, best: c, move: f };
}
function yf(e, t) {
  let { getCard: n, bonuses: o } = ut(e.rules), a = e.finalPositions?.[t];
  return { ...a ? { finalPosition: { row: a.row.slice(), hand: a.hand.slice(), actual: a.actual } } : {}, peaceful: !!e.peaceful, rules: e.rules | 0, round: e.round, turnNumber: e.turnNumber, closing: e.closing, played: n(e.played), players: e.seats.map((r) => {
    let i = e.rows[r], c = o(i), f = c.reduce((l, s) => l + s, 0);
    return { score: Dc(e, r) + " ★", detail: f ? "+" + f + " position" : "", cards: [], slots: Object.assign(i.map(n), { spots: ka(i) }), bonuses: c };
  }), hand: e.hands[t].map(n), center: e.trash.slice(-3).reverse().map(n), caption: "Latest discards", status: e.deck.length + " in deck · " + e.trash.length + " discarded", note: "Adjacent cards share an edge. Count stars on the card and position bonuses." };
}
function ea(e, t, n, o, a, r = ta, i = false) {
  let c = !n && t === 13 && e.some(Pe), f = i ? "Choose a Chef to stack on." : r >= 26 && t === 13 && !n ? c ? "Stack for free or play in another spot." : "You can stack more Chefs for free after playing." : c ? "Choose a spot or add one Chef to a stack." : t === 13 && !n ? "Play one Chef. Add another on a later turn." : e.every((l) => l == null) ? "Choose any of the six spots." : e.includes(null) ? "Choose an empty spot." : "Your team is full. Choose a teammate to replace.";
  return { type: "place", i: 0, closing: n, ...i ? { stackOnly: i } : {}, title: "Place " + ke(t), hint: f, options: jn(e, t, n, r).filter((l) => !i || Pe(e[l.slot])).map(({ slot: l, point: s, spare: d }) => ({ id: t, slot: l, point: s, ...d != null ? { spare: d } : {}, label: d != null ? "Keep " + ke(e[d]) + " at " + Xt[d] : e[l] == null ? "Place " + ke(t) : c && Pe(e[l]) ? "Add one Chef" : "Replace " + ke(e[l]) })), c: t, extra: o, hand: a };
}
function* bf(e, t = wa) {
  let { cards: n, score: o, getCard: a } = ut(e.rules), r = (w) => ({ id: w, card: a(w), label: ke(w), desc: a(w).condition }), i = t === wa ? 0 : null, c = (w) => w === i ? "your" : t[w] + "’s", f = (w) => w === i ? "you" : t[w], { rows: l, hands: s, trash: d, deck: h, seats: b } = e;
  function g(w, M) {
    d.push(...e.tucked[w][M].splice(0));
  }
  function v(w, M, V, O = 0, _ = {}) {
    e.log.unshift({ i: w, msg: M, card: a(V) ?? void 0, delta: O, ...O > 0 && V != null ? { obtained: ze(V) } : {}, ..._ });
  }
  function T() {
    e.closing || h.length || e.refilled || !d.length || (e.refilled = d.length, h.push(...nr(d.splice(0), e.rand)));
  }
  function A(w, M) {
    let V = 0;
    for (; V < M && (T(), !!h.length); ) s[w].push(h.pop()), V++;
    v(w, V ? "drew " + V + " card" + (V === 1 ? "" : "s") + "." : "could not draw. The deck is empty.", void 0, V);
  }
  function* m(w, M, V, O, _, J = {}) {
    let te = yield { i: w, type: M, title: V, hint: O, options: _, closing: e.closing, ...J };
    return _[te];
  }
  function* k(w, M, V, O = null, { gift: _, verb: J, request: te, second: ue } = {}) {
    if (!n[V].blockable || !s[M].includes(5)) return false;
    let ne = l[M][O], ge = V === 22 ? "challenge you to a Riff Off" : V === 21 ? "swap your " + ke(ne) + " and " + ke(l[M][ue]) : V === 1 ? "swap " + ke(_) + " with your " + ke(ne) : V === 7 ? "inspect your hand and take a card" : V === 8 ? "challenge you to a Rally" : V === 9 ? "ask for " + ke(te) : J.toLowerCase() + " your " + ke(ne) + (V === 11 ? " with " + ke(_) : ""), xe = !l[M].includes(null), ve = zn(l[M], O, e.rules).map((Mt) => ({ block: "place", slot: Mt, label: xe ? (e.rules >= 33 ? "Discard " : "Swap out ") + ke(l[M][Mt]) : "Block here", desc: "Play Security" }));
    if (!ve.length) return false;
    let Be = V === 22 ? "Play the Riff Off." : V === 21 ? "Swap " + ke(ne) + " and " + ke(l[M][ue]) + "." : V === 1 ? "Swap " + ke(ne) + " for " + ke(_) + ". No play powers fire." : V === 7 ? "Show your hand and give up one card." : V === 8 ? "Play the Rally. Winner takes a card from the loser’s team." : V === 9 ? "Give " + ke(te) + " if you have it. Otherwise choose another card to give." : V === 11 ? "Replace " + ke(ne) + " with " + ke(_) + ". No play power fires." : "Discard " + ke(ne) + ".";
    ve.push({ block: "pass", label: "Let it through", desc: Be });
    let qe = yield* m(M, "block", V === 22 ? "Block the Riff Off?" : V === 8 ? "Block the Rally?" : O == null ? "Protect your hand?" : "Defend " + ke(ne) + "?", V === 1 ? t[w] + " attacks with Remix." : t[w] + (w === i ? " want to " : " wants to ") + ge + ".", ve, { c: V, j: M, slot: O, attacker: w, gift: _, request: te, ...xe ? { swapIn: xe } : {}, ...V === 21 ? { second: ue } : {}, ...V === 1 ? { trade: true } : {} });
    if (qe.block === "pass") return v(M, "let the attack through."), false;
    let Me = qe.slot, _e = l[M][Me], Te = xe && e.rules >= 33, Oe = Te ? [] : Wt(_e), De = s[M].indexOf(5);
    g(M, Me), Te && d.push(...C(_e)), s[M].splice(De, 1, ...Oe), l[M][Me] = 5;
    let je = Te ? "playing Security and discarding " + ke(_e) : xe ? "swapping Security for " + ke(_e) : "playing Security";
    return v(M, "blocked " + ke(V) + " by " + je + ".", 5, Oe.length - 1, { blocked: V, attacker: w, slot: Me, old: _e, targetSlot: O, ...xe ? { hand: De } : {}, ...Oe.length ? { obtained: Oe[0] } : {} }), true;
  }
  let C = (w) => e.rules === 12 && (at(w) || w === dn) ? [dn] : Wt(w), q = (w) => Fn(l[w], e.rules);
  function H(w, M, V) {
    let O = [];
    for (let _ of b) _ !== w && (M == null || _ === M) && (V === 8 || V === 22 || q(_)) && l[_].forEach((J, te) => {
      J != null && (J !== 23 || (e.rules >= 46 && V === 12)) && (!n[V].blockable || !Zt(l[_], te)) && O.push({ id: J, slot: te, target: _, card: a(J), label: ke(J), desc: t[_] });
    });
    if (e.rules >= 49 && (V === 1 || V === 11))
      return O.filter(({target,slot}) => s[w].some(id => canJoinTeam(l[target],id,slot,e.rules)));
    return O;
  }
  // Record only public, consequential damage from a freely chosen target.
  // The state has no player types. Only the bot policy acts on a memory.
  function rememberHit(attacker,victim,slot,replacement,hadAlternative) {
    if (e.rules < 54) return {};
    const row = l[victim], lost = row[slot];
    const cost = o(row) - o(yt(row,slot,replacement));
    // Only a resolved hit with a net loss can pay back an earlier one.
    // This log marker never changes targeting, scoring or grudge duration.
    const prior = cost>0 && e.grudges.find(h=>h.victim===attacker && h.attacker===victim && e.round<=h.expires);
    const reply = prior ? {payback:prior.action} : {};
    if (!hadAlternative) return reply;
    const prize = Pe(lost) >= 3 || Ye(lost) >= 4 || ut(e.rules).localScore(row,slot) >= 6;
    if (cost < 6 && !(cost >= 3 && prize)) return reply;
    // Two chances to respond, including this round if still to play.
    const order = seat => (seat - e.first + b.length) % b.length;
    const expires = e.round + (order(victim) > order(attacker) ? 1 : 2);
    const grudge = {victim, attacker, round:e.round, expires, cost, action:e.log.length+1};
    e.grudges = [...e.grudges.filter(hit=>hit.victim !== victim), grudge];
    return {...reply,grudge};
  }
  function* N(w) {
    let M = H(w, null, 1);
    if (!M.length || !s[w].length) return;
    let V = s[w].map((Be, qe) => ({ ...r(Be), hand: qe })), O = { pass: true, label: "Skip attack" }, _, J;
    if (e.rules >= 7) {
      M.push(O);
      do {
        if (J = yield* m(w, "target", "Remix · Attack", "Choose 1 card to take.", M, { c: 1, trade: true, targetFirst: true }), J.pass) return;
        _ = yield* m(w, "tradeOut", "Take " + ke(J.id), "Choose 1 card to give.", V.filter(o => canJoinTeam(l[J.target],o.id,J.slot,e.rules)), { c: 1, targetFirst: true, target: J.target, slot: J.slot });
      } while (!_);
    } else {
      V.push(O);
      do {
        if (_ = yield* m(w, "tradeOut", "Remix · Attack", "Choose 1 card to give.", V, { c: 1 }), _.pass) return;
        J = yield* m(w, "target", "Give " + ke(_.id), "Choose 1 card to take.", M, { c: 1, gift: _.id, hand: _.hand, trade: true });
      } while (!J);
    }
    let { id: te, hand: ue } = _, { target: ne, slot: ge, id: xe } = J;
    if (yield* k(w, ne, 1, ge, { gift: te })) return;
    const hit = rememberHit(w,ne,ge,te,M.some(opt=>opt.target!=null && opt.target!==ne));
    g(ne, ge);
    let ve = C(xe);
    s[w].splice(ue, 1, ...ve), l[ne][ge] = te, v(w, "put " + ke(te) + " on " + c(ne) + " team and took " + ke(xe) + " into " + c(w) + " hand.", void 0, ve.length - 1, { ...hit, trade: true, target: ne, slot: ge, hand: ue, gift: te, removed: xe, obtained: ze(xe) });
  }
  function* exchange(winner, loser, targets, ask, release, log, move, title) {
    const options = [], home = l[winner], away = l[loser];
    for (const { slot: slot2, id: id2 } of targets) home.forEach((src2, own2) => {
      if (src2 == null) return;
      const mine = home.slice(), theirs = away.slice();
      mine[own2] = move(id2);
      theirs[slot2] = move(src2);
      const option = { own: own2, slot: slot2, label: title(src2) + " ↔ " + title(id2) };
      Object.defineProperties(option, { gain: { value: o(mine) - o(home) }, loss: { value: o(away) - o(theirs) } });
      options.push(option);
    });
    if (!options.length) {
      log(winner, "had no teammates to exchange.");
      return;
    }
    const { own, slot } = yield* ask(winner, "rallySwap", "You won the Rally!", "Choose 1 teammate from each team.", options, { j: loser, c: 8 });
    const src = home[own], id = away[slot];
    release(winner, own);
    release(loser, slot);
    home[own] = move(id);
    away[slot] = move(src);
    log(winner, "swapped " + title(src) + " for " + title(id) + ".", void 0, 0, { target: loser, slot, targetSlot: own, exchange: { given: src, received: id } });
  }
  function* W(w, M, V, riffPrize=false, choseRival=false) {
    let O = M === 8 || M === 12, _ = M === 11, J = O ? "Steal" : _ ? "Replace" : "Remove", te = H(w, V, M);
    if (M === 8 && e.rules >= 38 && e.rules < 40) return yield* exchange(w, V, te, m, g, v, (id) => at(id) ? 9 : Ye(id) ? 19 : id, ke);
    if (!te.length) {
      v(w, "had no rival Des to target.");
      return;
    }
    if (_ && !s[w].length) {
      v(w, "had no card left to give.");
      return;
    }
    let ue = O ? "Take the target into your hand for a later play." : _ ? "Choose a rival Des to discard. Then select its replacement." : "Send the target to the discard pile.", { target: ne, slot: ge, id: xe } = yield* m(w, "target", J + " a rival Des", ue, te, _ ? { c: M } : { c: M, j: V, ...(riffPrize?{riffPrize:true}:{}) }), ve, Be;
    if (_) {
      let Me = yield* m(w, "gift", "On the House", "Choose a card from your hand to replace " + ke(xe) + " on " + c(ne) + " team.", s[w].map((_e, Te) => ({ ...r(_e), hand: Te, label: "Give " + ke(_e) })).filter(o => canJoinTeam(l[ne],o.id,ge,e.rules)), { c: M, j: ne, slot: ge });
      ve = Me.id, Be = Me.hand;
    }
    if (v(w, "targeted " + c(ne) + " " + ke(xe) + (_ ? " with " + ke(ve) : "") + "."), M !== 8 && n[M].blockable && (yield* k(w, ne, M, ge, { gift: ve, verb: J }))) return;
    // Investor checks every eligible rival. A Rally or Riff Off victim
    // defending against an incoming challenge never chose their opponent.
    const hit = rememberHit(w,ne,ge,ve ?? null,choseRival || (M !== 12 && te.some(opt=>opt.target!==ne)));
    l[ne][ge] = ve ?? null, g(ne, ge);
    let qe = C(xe);
    if (O ? s[w].push(...qe) : d.push(...qe), _) s[w].splice(Be, 1), v(w, "replaced " + c(ne) + " " + ke(xe) + " with " + ke(ve) + ". " + ke(xe) + " goes to discard." + (ve === 5 ? " Security now guards adjacent teammates." : ""), ve, -1, { ...hit, gift: ve, removed: xe, target: ne, slot: ge, hand: Be }), e.rules >= 29 && A(w, 1);
    else {
      let Me = O ? " into " + c(w) + " hand." : " to the discard pile.";
      v(w, (O ? "stole " : "removed ") + ke(xe) + " from " + c(ne) + " team" + Me, xe, O ? qe.length : 0, { ...hit, target: ne, slot: ge });
    }
  }
  function* riff(attacker){
    const rivals=b.filter(j=>j!==attacker && q(j) && H(attacker,j,22).length)
    if(!rivals.length){v(attacker,"found no eligible rival for a Riff Off.");return}
    const {target:rival}=yield* m(attacker,"rival","Riff Off","Choose a rival.",rivals.map(target=>({target,label:t[target]})),{c:22})
    if(yield* k(attacker,rival,22))return
    if(e.rules>=55)v(attacker,'challenged '+t[rival]+' to a Riff Off.',undefined,0,{riffChallenge:rival})
    const options=[{label:'Harmony'},{label:'Solo'}]
    const picks=[]
    for(const [i,j] of [[attacker,rival],[rival,attacker]]){
      const pick=yield* m(i,"riff","Riff Off","Choose secretly.",options,{j,c:22})
      picks.push(pick.label)
    }
    const [a,bChoice]=picks
    const result=a!==bChoice?'steal':a==='Solo'?'discard':e.rules>=55?'moves':'draw'
    v(attacker,'chose '+a+'. '+t[rival]+' chose '+bChoice+'.',undefined,0,{riff:result,duet:rival,solo:a==='Solo'})
    if(result==='moves'){
      // Finish powers (even a nested Riff Off) before the next free move.
      // Keep the outer turn's bookkeeping. Only the challenger is on their
      // actual turn, so the rival cannot spend the challenger's free actions.
      const owner=e.turn
      yield* P(attacker,false,false,null,true)
      const flags=[R,G,j]
      e.turn=rival
      R=G=j=false
      yield* P(rival,false,false,null,true)
      ;[R,G,j]=flags
      e.turn=owner
      return
    }
    if(result==='draw'){A(attacker,1);A(rival,1);return}
    if(result==='steal'){
      const won=a==='Solo'?attacker:rival
      yield* W(won,8,won===attacker?rival:attacker,true,won===attacker && rivals.length>1)
      return
    }
    // Lock both targets before either team changes. Security is checked at challenge time.
    const removals=[]
    for(const [i,j] of [[attacker,rival],[rival,attacker]]){
      const targets=H(i,j,22)
      if(!targets.length){v(i,'had no eligible rival teammate to discard.');continue}
      const pick=yield* m(i,'target','Both Solo','Discard 1 rival teammate.',targets,{c:22,j})
      removals.push({i,j,...pick})
    }
    for(const {i,j,id,slot} of removals){
      const hit = rememberHit(i,j,slot,null,i===attacker && rivals.length>1)
      g(j,slot);l[j][slot]=null;d.push(...C(id))
      v(i,'removed '+ke(id)+' from '+c(j)+' team to the discard pile.',id,0,{...hit,target:j,slot})
    }
  }
  function* F(w, M, choseRival) {
    let V = ["Rock", "Paper", "Scissors"].map((te) => ({ label: te, throw: te })), O = [0, 0];
    for (; Math.max(...O) < 2; ) {
      let te = [];
      for (let xe of [w, M]) {
        let ve = xe === w ? M : w, Be = xe === w ? O.slice() : O.slice().reverse(), qe = yield* m(xe, "rps", "Rally · " + Be.join("–"), "Win two throws to take a card from your rival’s team.", V, { j: ve, c: 8, wins: Be });
        te.push(V.indexOf(qe));
      }
      let [ue, ne] = te, ge = ue === ne ? null : (ue - ne + 3) % 3 === 1 ? 0 : 1;
      ge != null && O[ge]++, v(w, "threw " + V[ue].label + " against " + c(M) + " " + V[ne].label + ". " + (ge == null ? "Tie." : t[[w, M][ge]] + " won the point.") + " " + (M === i ? O.slice().reverse() : O).join("–") + ".", void 0, 0, { point: { opponent: M, throws: te, wins: O.slice() } });
    }
    let _ = O[0] === 2 ? w : M, J = (e.round - 1) * b.length + (e.turn - e.first + b.length) % b.length;
    v(_, "won the Rally.", void 0, 0, { rally: { at: J, pair: [w, M] } }), yield* W(_, 8, _ === w ? M : w, false, _ === w && choseRival);
  }
  function* y(w, M) {
    let V = b.filter((te) => te !== w && q(te) && (M !== 8 || e.rules < 38 || l[te].some((x2) => x2 != null)) && (M === 8 || s[te].length)).map((te) => ({ target: te, label: t[te] }));
    if (!V.length) {
      v(w, M === 9 ? "found no rival with a card to give." : "found no cards to inspect.");
      return;
    }
    let { target: O } = yield* m(w, "rival", n[M].power, M === 7 ? "Choose a hand to inspect." : M === 8 ? "Challenge a rival to a Rally." : "Choose a rival. Ask for a specific Des from their hand.", V, { c: M });
    if (M !== 9 && (yield* k(w, O, M))) return;
    if (M === 8) {
      yield* F(w, O, V.some(opt=>opt.target!==O && H(w,opt.target,8).length));
      return;
    }
    if (M === 7) {
      let { k: te } = yield* m(w, "inspect", c(O) + " hand", "Take one card into your hand.", s[O].map((ue, ne) => ({ ...r(ue), k: ne })), { c: M, j: O });
      s[w].push(s[O].splice(te, 1)[0]), v(O, "lost a hand card to Home Inspection.", void 0, -1), v(w, "inspected " + c(O) + " hand and took a card into " + c(w) + " hand.", void 0, 1);
      return;
    }
    let { id: _ } = yield* m(w, "request", "Gluten-free Menu", "Name the Des you want. If they don’t have it, they choose a card to give you.", n.map((te) => r(te.id)), { c: M, j: O });
    if (yield* k(w, O, M, null, { request: _ })) return;
    let J = s[O].indexOf(_);
    if (J < 0) {
      let te = s[O].map((ne, ge) => ({ ...r(ne), hand: ge, label: "Give " + ke(ne) })), ue = yield* m(O, "offer", "Gluten-free Menu", "No " + ke(_) + " in hand. Choose one card to give instead.", te, { c: M, j: w, request: _ });
      s[w].push(s[O].splice(ue.hand, 1)[0]), v(O, "gave a card to " + f(w) + ".", void 0, -1, { offer: true, hand: ue.hand }), v(w, "asked for " + ke(_) + " and received " + ke(ue.id) + " from " + f(O) + ".", ue.id, 1, { offer: true });
      return;
    }
    s[w].push(s[O].splice(J, 1)[0]), v(O, "gave up one hand card.", void 0, -1), v(w, "asked for " + ke(_) + " and took it from " + f(O) + " into " + c(w) + " hand.", _, 1);
  }
  function* x(w) {
    let M = b.filter((O) => O !== w && s[O].length).map((O) => ({ target: O, label: t[O] }));
    if (!M.length) {
      v(w, "found no player with a card to give.");
      return;
    }
    let { target: V } = yield* m(w, "rival", "Christmas Spirit", "Choose a player. They pick a card from their hand to give you." + (e.rules >= 31 ? " They draw 1 replacement." : ""), M, { c: zt });
    if (rn.santa === "blind") {
      let O = Math.floor(e.rand() * s[V].length), _ = s[V][O];
      s[w].push(s[V].splice(O, 1)[0]), v(V, "gave a card to " + f(w) + ".", void 0, -1), v(w, "drew a Christmas gift from " + c(V) + " hand.", void 0, 1);
    } else {
      let O = s[V].map((J, te) => ({ ...r(J), hand: te, label: "Give " + ke(J) })), _ = yield* m(V, "offer", "Christmas Spirit", t[w] + (w === i ? " get" : " gets") + " a gift. Choose one card from your hand to give." + (e.rules >= 31 ? " Then draw 1 card." : ""), O, { c: zt, j: w });
      s[w].push(s[V].splice(_.hand, 1)[0]), v(V, "gave a card to " + f(w) + ".", void 0, -1, { offer: true, hand: _.hand }), v(w, "received " + ke(_.id) + " from " + f(V) + " as a Christmas gift.", _.id, 1, { offer: true, giftFrom: V });
    }
    e.rules >= 31 && A(V, 1);
  }
  function L(w) {
    let M = oe(w);
    if (e.rules >= 28 && !e.closing && s[w].length) {
      let V = l[w];
      V.forEach((O, _) => {
        Pe(O) && V.forEach((J, te) => {
          if (_ === te || !Pe(J)) return;
          let ue = Ht(V);
          ue[_] = null, ue[te] = It(Pe(O) + Pe(J)), M.push({ mergeFrom: _, mergeTo: te, row: ue, label: "Stack Chef " + Xt[_] + " onto " + Xt[te] });
        });
      });
    }
    return e.rules === 12 && !e.closing && l[w].forEach((V, O) => {
      let _ = Ct(l[w], O, void 0, e.rules);
      _ && M.push(_);
    }), M;
  }
  function E(w, M) {
    if (M.mergeFrom != null) {
      let { row: V, mergeTo: O } = M;
      l[w] = V, j = true, v(w, "combined Chefs into a stack of " + Pe(V[O]) + ".", void 0, 0, { slot: O, placed: V[O] });
      return;
    }
    if (M.mow != null) return K(w, M);
    R = true, p(w, M);
  }
  function p(w, { eat: M, food: V, meal: O, mealBonus: _, row: J }) {
    let te = e.tucked[w][M];
    for (let ne of V) {
      let ge = l[w][ne];
      (Ye(ge) || e.rules >= 14 && at(ge)) && g(w, ne), te.push(...C(ge), ...e.tucked[w][ne].splice(0));
    }
    l[w] = J;
    let ue = e.rules === 12 ? " at the Buffet" : "";
    v(w, "consumed " + O + " card" + (O === 1 ? "" : "s") + ue + " (+" + _ + "★).", void 0, 0, { eat: M, meal: O, ...e.rules >= 14 ? { food: V, mealBonus: _ } : {} });
  }
  let R = false, G = false, j = false;
  function oe(w) {
    if (e.rules < 4 || e.closing || G) return [];
    let M = l[w], V = [];
    return M.forEach((O, _) => {
      ze(O) !== ot || (e.rules === 4 || e.rules >= 15) && Ye(O) >= Hn || (s[w].forEach((J, te) => V.push({ mow: _, reserve: te, id: J, label: ke(J) })), !(e.rules >= 6) && M.forEach((J, te) => {
        if (J == null || te === _) return;
        let ue = Pe(J) > 1 ? It(Pe(J) - 1) : null, ne = ["top left", "top middle", "top right", "bottom left", "bottom middle", "bottom right"][te];
        V.push({ mow: _, from: te, left: ue, id: ze(J), label: (ue == null ? ke(J) : "1 Chef") + " · " + ne });
      }));
    }), V;
  }
  function K(w, { mow: M, reserve: V, from: O, left: _, id: J }) {
    G = true, O == null ? s[w].splice(V, 1) : (g(w, O), l[w][O] = _);
    let te = e.tucked[w][M].push(J);
    l[w][M] = sn(te), v(w, "tucked a card face down under Lawn Care (" + te + " tucked).", void 0, O == null ? -1 : 0, { hand: V, mowed: M, from: O }), e.rules >= 29 && A(w, 1);
  }
  function* z(w) {
    let M = l[w].flatMap((_, J) => ze(_) === ot ? [J] : []);
    if (!M.length) return;
    let V = M.filter((_) => Ye(l[w][_]) < rn.lawnMax), O = false;
    if (s[w].length && V.length) {
      let _ = [];
      s[w].forEach((te, ue) => V.forEach((ne) => _.push({ ...r(te), hand: ue, slot: ne, label: "Discard " + ke(te) + " to mow" }))), _.push({ pass: true, label: "Skip mowing" });
      let J = yield* m(w, "mow", "Curb Appeal", "Discard a card to grow Lawn Care +" + rn.lawnStep + "★, or skip and he wilts 1★.", _, { c: ot });
      if (!J.pass) {
        let { hand: te, slot: ue, id: ne } = J;
        s[w].splice(te, 1), d.push(ne), l[w][ue] = sn(Math.min(rn.lawnMax, Ye(l[w][ue]) + rn.lawnStep)), v(w, "discarded " + ke(ne) + " to mow. Lawn Care grows to +" + Ye(l[w][ue]) + "★.", ne, -1, { hand: te, mowed: ue }), O = true;
      }
    }
    if (!(O || !rn.lawnWilt || M.every((_) => !Ye(l[w][_])))) {
      for (let _ of M) Ye(l[w][_]) && (l[w][_] = sn(Ye(l[w][_]) - 1));
      v(w, "skipped the mowing. Lawn Care wilts 1★.");
    }
  }
  function* S(w) {
    let V = (i === null ? b.slice(w + 1).concat(b.slice(0, w)) : b.filter((te) => te !== w)).filter(q), O = [], _ = e.handLimit ?? n.reduce((te, ue) => te + ue.count, 0), J = Array.from({ length: _ + 1 }, (te, ue) => ({ n: ue, label: String(ue) }));
    for (let [te, ue] of V.entries()) {
      let { n: ne } = yield* m(w, "guess", n[12].power + " · " + t[ue], "How many cards are in " + c(ue) + " hand?", J, { c: 12, target: ue, ...e.rules >= 9 ? { guessNumber: te + 1, guessCount: V.length } : {} });
      e.rules >= 8 ? yield* B(w, [ue], [ne]) : O.push(ne);
    }
    e.rules < 8 && (yield* B(w, V, O));
  }
  function* B(w, M, V) {
    let O = M.map((ue) => s[ue].length), _ = M.filter((ue, ne) => V[ne] === O[ne]), J = _.filter((ue) => l[ue].some((ne) => ne != null)), te = M.map((ue, ne) => t[ue] + " " + V[ne] + " vs " + O[ne]).join(", ");
    v(w, "guessed " + _.length + " of " + M.length + " hand sizes correctly. Guesses vs actuals — " + te + ".", void 0, 0, { audit: { rivals: M, guess: V, actual: O }, eligible: J.length });
    for (let ue of J) yield* W(w, 12, ue);
  }
  function Z(w, { a: M, b: V, row: O }, _ = false, J = null) {
    let te = l[w], ue = e.tucked[w];
    for (let ne of [M, V]) xn(te[ne], e.rules) !== te[ne] && g(w, ne);
    [ue[M], ue[V]] = [ue[V], ue[M]], l[w] = Ht(O), v(w, "swapped " + ke(te[M]) + " and " + ke(te[V]) + ".", void 0, 0, { swap: [M, V], ...J != null ? { attacker: J } : {}, ..._ ? { optimize: true } : {} });
  }
  function ce(w, M, V) {
    let O = Pt(l[w], V, 13);
    s[w].splice(M, 1), l[w][V] = O, e.played = null, j = true, v(w, "played Chef Des (stack of " + Pe(O) + ").", 13, -1, { hand: M, slot: V, placed: O, count: 1 });
  }
  function* P(w, M = false, V = false, O = null, harmony = false) {
    let _ = s[w], J = e.rules >= 22 && !M && !e.closing && !l[w].includes(null);
    if (!_.length && (!J || e.rules >= 26) && !(harmony && J)) {
      if(harmony)v(w,"had no card for the free move.")
      return
    }
    let te = e.rules >= 2, ue = l[w], ne = _.flatMap((wt, Rt) => (wt === 5 && !e.closing && !te) || ((wt === 14 || wt === 20) && e.rules >= 49 && !jn(ue,wt,e.closing,e.rules).length) ? [] : [{ ...r(wt), hand: Rt, label: "Place " + ke(wt) }]), ge = !e.closing && _.every((wt) => wt === 5), xe = !M && !e.closing && (ge || !ue.includes(null));
    if(harmony && !J && !ne.length){v(w,"had no legal card for the free move.");return}
    if(harmony && !xe)ne.push({pass:true,label:"Pass"})
    M && ne.push({ pass: true, label: "Skip extra play" }), xe && ne.push({ pass: true, label: "Pass" }), J && ne.push(...or(ue, e.rules)), ne.push(...L(w));
    if (!ne.length) {
      v(w, "had no legal play and passed.");
      return;
    }
    if (!M && !xe && !e.closing && !ne.some(o => o.hand != null))
      ne.push({pass:true,label:"Pass"});
    let ve, Be, qe;
    do {
      e.played = null;
      let wt = J ? "Optimize your team" : e.closing ? "Fill one empty spot" : M ? "FastPass · Extra play" : !ue.includes(null) && xe ? "Team full" : ge ? "Only Security cards" : "Add a Des to your team", Rt = J ? "Swap two or play from hand." : e.closing ? "Only scoring applies. Skip play powers and stacking." : M ? "Play a Des and use his power, then draw 1. Or skip both." : ge && !te ? "Security can only block an attack. Pass this turn." : ge && ue.includes(null) ? "Play Security now, or pass and keep him to block an attack." : V && xe ? "You already had 2+ cards, so you skipped the draw. Replace a teammate or pass." : xe ? "You drew 1 card. Replace a teammate or pass." : "", Yt = O ?? (yield* m(w, "play", harmony ? (J ? "Free move · Optimize" : "Free move") : wt, harmony ? (J ? "Swap two or play from hand." : "Play a card from hand. Powers apply.") : Rt, ne, { ...(harmony?{harmony:true}:{}), extra: M, skippedDraw: V, mowed: G, ...j ? { stacked: j } : {}, ...J ? { optimize: J } : {}, ...R ? { ate: R } : {} }));
      if (Yt.a != null) return Z(w, Yt, true);
      if (Yt.mow != null || Yt.eat != null || Yt.mergeFrom != null) return E(w, Yt), yield* P(w, M, V, null, harmony);
      if (Yt.pass) {
        v(w, M ? "skipped the extra play." : "passed and kept the team intact.");
        return;
      }
      ve = Yt.id, Be = Yt.hand, e.played = ve;
      let xo = ea(ue, ve, e.closing, M, Be, e.rules);
      qe = O ?? xo.options[yield { ...xo, i: w }];
    } while (!qe);
    let { slot: Me, point: _e } = qe, Te = ve === 13 && Pe(ue[Me]) > 0;
    if (Te && e.rules >= 26) return ce(w, Be, Me), O ? void 0 : yield* P(w, M, V, null, harmony);
    let Oe = Te ? null : ue[Me], De = o(ue), je = Pt(ue, Me, ve);
    Oe != null && (g(w, Me), d.push(...C(Oe))), _.splice(Be, 1);
    let Mt = l[w] = yt(ue, Me, je, _e);
    e.played = null;
    let Ot = Te ? "Chef Des (stack of " + Pe(je) + ")" : ke(ve), st = ve === Ie && e.rules >= 13 && !e.closing ? Ct(Mt, Me, qe.spare, e.rules) : null;
    v(w, "played " + Ot + (Oe != null ? ", replacing " + ke(Oe) : "") + " (" + $c(o(st?.row ?? Mt) - De) + ").", ve, -1, { old: Oe, slot: Me, hand: Be, count: 1, placed: je }), e.closing || (yield* Y(w, ve, Me, Oe, st)), M && A(w, 1);
  }
  function* Y(w, M, V, O, _) {
    _ ? p(w, _) : yield* le(w, M, O == null && !l[w].includes(null), V);
  }
  // Doctor and Gamemaster share the same placement, discard and power rules.
  function* playOrKeep(w,te,M) {
      const fromDeck = M===23
      let ue = [{ id: te, hand: true, label: "Keep in hand" }], ne = l[w], ge = e.rules >= 32;
      if (ge) {
        let qe = ea(ne, te, false, false, null, e.rules).options;
        ue.push(...qe.filter((Me) => te !== 0 || ne[Me.slot] !== 0));
      } else for (let qe of va(ne, e.rules)) ue.push({ id: te, slot: qe, label: ne[qe] == null ? "Add to team" : "Replace " + ke(ne[qe]) });
      let xe = ge && ue.length===1 && te===20 ? "No open column. Keep Parking in hand." : ge && ue.length===1 && te===14 ? "Only 1 Captain per team. Keep this card in hand." : ge ? "Play now with its power or keep in hand." : ue.length === 1 ? "Team full. Keep this card in your hand." : ne.includes(null) ? "Choose an empty spot or keep in hand. No play power fires." : "Replace a teammate or keep in hand.", { slot: ve, spare: Be } = yield* m(w, "recoverTo", (fromDeck?"Play ":"Recover ") + ke(te), xe, ue, { c: M, id: te });
      if (!fromDeck) d.splice(d.lastIndexOf(te),1)
      if (ve == null) {
        s[w].push(te)
        v(w,fromDeck?"kept "+ke(te)+" in hand.":"recovered " + ke(te) + " into " + c(w) + " hand.", te, 1)
      }
      else {
        let qe = ge && te === 13 && Pe(ne[ve]) > 0, Me = qe ? null : ne[ve];
        Me != null && (g(w, ve), d.push(...C(Me))), ne[ve] = ge ? Pt(ne, ve, te) : te;
        let _e = qe ? " onto the stack" : " onto " + c(w) + " team" + (Me == null ? "" : ", replacing " + ke(Me));
        v(w, (fromDeck?"played ":"recovered ") + ke(te) + _e + (ge ? "." : ". No play power fires."), te, 0, { ...(fromDeck?{count:1,fromDeck:true}:{recovered:true}), placed: ne[ve], slot: ve, old: Me }), ge && (yield* Y(w, te, ve, Me, te === Ie ? Ct(ne, ve, Be, e.rules) : null));
      }
  }
  function* Q(w) {
    let M = [...new Set(h)].filter((te) => e.rules >= 45 && e.rules < 48 ? te !== 23 : e.rules >= 38 || ![4, 14, 23].includes(te)).sort((te, ue) => te - ue);
    if (!M.length) {
      v(w, "found no eligible card in the deck.");
      return;
    }
    let { id: V } = yield* m(w, "search", "Bend the Rules", e.rules>=56?"Choose a card to reveal.":"Choose a card to add to your hand.", M.map(r), { c: 23, ...(e.rules>=56?{playNow:true}:{}) });
    h.splice(h.indexOf(V), 1), nr(h, e.rand);
    if(e.rules>=56){
      v(w,"revealed "+ke(V)+".",V,0,{revealed:true})
      return yield* playOrKeep(w,V,23)
    }
    if(e.rules>=46)v(w,"revealed "+ke(V)+" and added it to "+c(w)+" hand.",V,1,{revealed:true})
    else v(w, "took a card from the deck.", void 0, 1)
    s[w].push(V)
  }
  function* re(w, M, V) {
    let O = l[w], _ = (ne) => or(ne, e.rules).filter((ge) => ne[ge.a] != null && ne[ge.b] != null), J = _(O);
    if (e.rules < 37 && s[w].forEach((ne, ge) => O.forEach((xe, ve) => {
      if (xe == null || ve === M) return;
      if (e.rules >= 35 && ne === 13 && Pe(xe)) {
        J.push({ hand: ge, id: ne, slot: ve, stack: true, row: yt(O, ve, Pt(O, ve, ne)), label: "Stack Chef Des" });
        return;
      }
      let Be = { hand: ge, id: ne, slot: ve, row: yt(O, ve, ne), label: "Replace " + ke(xe) + " with " + ke(ne) }, qe = e.rules >= 34 && ne === Ie && !Ft(O, ve, e.rules) ? Lt(O, ve).filter((i2) => O[i2] !== 23) : [];
      if (qe.length === 3) for (let Me of qe) J.push({ ...Be, spare: Me, label: Be.label + " · Keep " + Xt[Me] });
      else J.push(Be);
    })), J.length) {
      let ne = yield* m(w, "floor", "Floor Plan", e.rules >= 37 ? "Swap two teammates." : "Swap or replace a teammate.", [{ pass: true, label: "Keep team" }, ...J], e.rules >= 37 ? { c: 21, optimize: true, swapOnly: true } : { c: 21 });
      if (ne.stack) return ce(w, ne.hand, ne.slot), yield* re(w, M, V);
      if (ne.hand != null) {
        let { hand: ge, id: xe, slot: ve, row: Be } = ne, qe = O[ve];
        g(w, ve), d.push(...C(qe)), s[w].splice(ge, 1), l[w] = Be;
        let Me = e.rules >= 34;
        v(w, "replaced " + ke(qe) + " with " + ke(xe) + (Me ? "." : ". No play power fires."), xe, -1, { hand: ge, slot: ve, old: qe, placed: xe, count: 1, ...Me ? {} : { noPower: true } }), Me && (yield* Y(w, xe, ve, qe, xe === Ie ? Ct(Be, ve, ne.spare, e.rules) : null));
      } else ne.pass || Z(w, ne);
    }
    if (V) return;
    let te = b.flatMap((ne) => {
      let ge = l[ne];
      return ne === w || !q(ne) ? [] : _(ge).filter((xe) => !Zt(ge, xe.a) && !Zt(ge, xe.b)).map((xe) => ({ ...xe, target: ne }));
    });
    if (!te.length) return;
    let ue = yield* m(w, "disrupt", "Floor Plan · Attack", "Swap 2 rival teammates.", [{ pass: true, label: "Skip attack" }, ...te], e.rules >= 37 ? { c: 21, swapOnly: true } : { c: 21 });
    ue.pass || (yield* k(w, ue.target, 21, ue.a, { second: ue.b })) || Z(ue.target, ue, false, w);
  }
  function* le(w, M, V, O) {
    let _ = e.peaceful && e.round <= po;
    if (M === 21 && e.rules<43) return yield* re(w, O, _);
    if (M === 23) return yield* Q(w);
    if (_ && M !== 1 && a(M).attack) {
      v(w, "played " + ke(M) + " for the stars only. No attack from this play.");
      return;
    }
    if(M===22 && e.rules>=43)return yield* riff(w)
    if (M === 0) {
      if (!d.length) {
        v(w, "found the discard pile empty.");
        return;
      }
      let J = [...new Set(d.slice().reverse())], { id: te } = yield* m(w, "recover", "Resuscitate", "Choose a discard for your hand or team.", J.map(r), { c: M });
      yield* playOrKeep(w,te,M)
    }
    if (M === 1) {
      let J = l[w], te = !_ && s[w].length > 0 && H(w, null, 1).length > 0, ue = yield* m(w, "remix", "Rearrange your team", "Move your teammates as often as you like.", mf(J, e.rules), { c: M, canTrade: te });
      if (e.rules >= 14) J.forEach((ne, ge) => {
        ne !== ue.row[ge] && g(w, ge);
      }), l[w] = On(ue.row, J, e.rules);
      else if (e.rules >= 6) {
        let ne = /* @__PURE__ */ new Map();
        J.forEach((ge, xe) => {
          at(ge) && ge !== ue.row[xe] ? (ne.has(ge) || ne.set(ge, []), ne.get(ge).push(e.tucked[w][xe]), e.tucked[w][xe] = []) : ge !== ue.row[xe] && g(w, xe);
        }), ue.row.forEach((ge, xe) => {
          at(ge) && ge !== J[xe] && (e.tucked[w][xe] = ne.get(ge).shift());
        }), l[w] = On(ue.row, J, e.rules);
      } else {
        let ne = /* @__PURE__ */ new Set();
        e.tucked[w] = ue.row.map((ge) => {
          let xe = J.findIndex((ve, Be) => ve === ge && !ne.has(Be));
          return ne.add(xe), e.tucked[w][xe];
        }), l[w] = Ht(ue.row);
      }
      v(w, ue.pass ? "kept the team." : "rearranged the team (" + $c(o(l[w]) - o(J)) + ")."), _ || (yield* N(w));
    }
    if (M === 2 && A(w, 2), !(M !== 1 && a(M).attack && !b.some((J) => J !== w && q(J))) && ((M === 7 || M === 8 || M === Ie && e.rules < 12) && (yield* y(w, M)), (M === 10 || M === 11) && (yield* W(w, M)), M === 12 && (yield* S(w)), M === zt && (yield* x(w)), M === 3)) if (e.rules === 24 && V) {
      let J = [{ pass: true, label: "Keep" }, ...or(l[w], e.rules)], te = yield* m(w, "play", "FastPass", "Swap two teammates or keep. Then draw 1.", J, { extra: true, optimize: true });
      te.pass || Z(w, te, true), A(w, 1);
    } else e.rules >= 19 && !s[w].length ? A(w, 1) : yield* P(w, true);
  }
  for (let w = 0; ; w++) {
    let M = (e.first + w) % b.length;
    if (e.closing) {
      if (!l[M].includes(null)) continue;
      // During exhaustion, find a playable card even with a restricted hand.
      const usable = id => e.rules >= 51 ? jn(l[M],id,true,e.rules).length > 0 : id !== 14;
      if ((e.rules >= 51 || (e.rules >= 49 && l[M].includes(14))) && !s[M].some(usable)) {
        if (!h.some(usable)) h.push(...nr(d.splice(0),e.rand));
        const next = h.findLastIndex(usable);
        if (next >= 0) h.push(...h.splice(next,1));
        else {
          const donor = b.find(i => s[i].some(usable));
          if (donor == null) { v(M,"no legal cards remain to fill the gaps."); break; }
          s[M].push(...s[donor].splice(s[donor].findIndex(usable),1));
          v(donor,"gave up a card to fill an empty spot.",void 0,-1);
          v(M,"received a card to fill an empty spot.",void 0,1);
        }
        if (next >= 0 && s[M].length) A(M,1);
      }
      if (!s[M].length && !h.length && h.push(...nr(d.splice(0), e.rand)), !s[M].length && !h.length) {
        let O = b.reduce((J, te) => s[te].length > s[J].length ? te : J);
        if (!s[O].length) {
          v(M, "no cards remain to fill the gaps. Move to Final Optimization.");
          break;
        }
        let _ = Math.floor(e.rand() * s[O].length);
        s[M].push(s[O].splice(_, 1)[0]), v(O, "gave up a random card from the largest hand.", void 0, -1), v(M, "received a card to fill an empty spot.", void 0, 1);
      }
    }
    e.turn = M, e.turnNumber = (e.turnNumber ?? 0) + 1, e.round = 1 + Math.floor(w / b.length);
    if (e.rules >= 54) e.grudges = e.grudges.filter(hit=>hit.expires >= e.round);
    let V = false;
    if (!s[M].length || !e.closing && (e.rules >= 22 || l[M].includes(null) || s[M].length < 2)) {
      let O = e.rules >= 27 && !e.closing && !s[M].length;
      A(M, O ? 2 : 1);
    } else V = !e.closing;
    for (!e.closing && e.rules < 4 && (yield* z(M)), R = G = j = false, yield* P(M, false, V); ; ) {
      let O = L(M);
      if (e.rules >= 26 && !e.closing && l[M].some(Pe) && s[M].forEach((J, te) => {
        J === 13 && O.push({ id: J, card: a(J), hand: te, label: "Stack Chef Des" });
      }), !O.length) break;
      let _ = yield* m(M, "endTurn", "Finish your turn", "Use an available card action or end your turn.", [{ pass: true, label: "End turn" }, ...O]);
      if (_.pass) break;
      if (_.hand != null) {
        e.played = 13;
        let J = ea(l[M], 13, false, false, _.hand, e.rules, true), te = J.options[yield { ...J, i: M }];
        e.played = null, te && ce(M, _.hand, te.slot);
        continue;
      }
      E(M, _);
    }
    if (l.every((O) => !O.includes(null))) break;
    if (!e.closing && e.handLimit === 6) for (let O of b) {
      let _ = (M + O) % b.length, J = s[_];
      for (; J.length > e.handLimit; ) {
        let te = J.length - e.handLimit, { id: ue, hand: ne } = yield* m(_, "trim", "Discard " + te + " card" + (te === 1 ? "" : "s"), "Choose a card to discard. Keep 6.", J.map((ge, xe) => ({ id: ge, card: a(ge), hand: xe, label: ke(ge) })));
        J.splice(ne, 1), d.push(ue), v(_, "discarded " + ke(ue) + ".", ue, -1, { hand: ne });
      }
    }
    T(), !e.closing && !h.length && (e.closing = true, v(M, "finished the last regular turn. Fill empty spots clockwise using scoring only."));
  }
  if (e.rules >= 54) e.grudges = [];
  let de = e.turn, I = [];
  for (let w of b) {
    let M = e.turn = (de + 1 + w) % b.length, V = l[M], O = Ic(V, s[M], e.rules);
    I[M] = { row: V.slice(), hand: s[M].slice() };
    let _ = yield* m(M, "finalSwap", "Final Optimization", e.rules >= 26 ? "Swap two teammates, replace one from hand or keep your team." : "Swap two teammates, replace one from hand, stack a Chef or keep your team.", O, { finalIndex: w });
    if (_.pass) {
      let J = _.row.filter((te) => te === gt).length;
      l[M] = Ht(_.row), v(M, "kept the team in place." + (J ? " Yoga holds the pose." : ""));
    } else if (_.stack) {
      let { prior: J, slot: te, hand: ue, id: ne } = _;
      s[M].splice(ue, 1), l[M] = Ht(_.row), v(M, "played Chef Des (stack of " + Pe(_.row[te]) + "). Scoring only.", ne, -1, { prior: J, slot: te, hand: ue, placed: _.row[te], final: true, stacked: true });
    } else if (_.hand != null) {
      let { old: J, slot: te, hand: ue, id: ne } = _;
      s[M].splice(ue, 1), g(M, te), d.push(...C(J)), l[M] = Ht(_.row), v(M, "replaced " + ke(J) + " with " + ke(ne) + ". " + ke(J) + " went to discard. Scoring only.", ne, -1, { old: J, slot: te, hand: ue, placed: ne, final: true });
    } else Z(M, _);
  }
  let me = b.map((w) => Dc(e, w));
  e.finalPositions = I.map((w, M) => ({ ...w, actual: me[M] })), e.winners = b.filter((w) => me[w] === Math.max(...me));
}
export { dn as SPENT_DINER, Ie as DINER, ot as LAWN, Hn as LAWN_CAP, po as PEACE_ROUNDS, ta as RULES, zt as SANTA, Ro as STILL, vt as YOGA, Lt as around, Fn as attackableTeam, ze as baseId, zn as blockSpots, Ii as bonuses, $s as bot, Ct as buffet, Pi as builds, ff as canCancel, Re as cards, Ht as clone, at as consumed, hf as create, Ft as diningFull, On as disturbed, $i as doubled, fo as doubles, Ri as echoes, $r as edges, Ei as gain, Ke as getCard, Ye as growth, Zt as isProtected, sn as lawnId, ka as layout, ba as legalSpots, Sa as localScore, pf as meta, wa as names, Po as neighbors, It as pancakeId, Pt as pile, ea as placePrompt, jn as places, bf as play, Ni as plus, Ai as positions, yt as put, gf as reviewFinal, Nc as rulesFor, xa as score, ut as scoringFor, Mi as seats, Xt as slots, Pe as stackSize, gt as stillId, Di as tally, Wt as unwrap, rn as variants, Ut as vertical, yf as view };
export const byCardName = (a, b) => a.name.localeCompare(b.name, "en"), CONCERT = 17;
export const chefStack = (n) => "Chef (stack of " + n + ")";
export function eventFor(e, seat) {
  if (e.giftFrom == null || seat === e.i || seat === e.giftFrom) return e;
  return { i: e.i, msg: "received a card as a Christmas gift.", delta: e.delta, offer: true };
}
export { xn as moved, Ic as finalMoves };
