import { ITEMS, RESIDENTS, TOWERS } from './data.ts';
import type { Angle, Filters, Item, Loan, Problem, Shot, State } from './types.ts';

export const DAY = 1440;
export const RULES = {
  ahead: 30,          // days ahead that can be booked. A UPI hold lasts up to 60 days, so ahead + loan stays inside it
  due: 21 * 60,       // items are due back by 9 PM
  answer: DAY,        // the owner has 24 hours to answer a request
  inspect: DAY,       // the owner has 24 hours to check a returned item, 48 when it waits at the gate
  reply: 2 * DAY,     // the borrower has 48 hours to answer a damage report
  noShow: DAY,        // a booking not collected by the end of the next day is released
  claimAfter: 3,      // days late before the owner can ask for the deposit
  extend: 7,          // the most days one extension can add
};
export const SLOTS = ['8 to 10 AM', '6 to 8 PM', '8 to 9:30 PM'];
export const PAY = ['UPI', 'Credit card'];
export const ANGLES: { id: Angle; name: string; tip: string }[] = [
  { id: 'front', name: 'Front', tip: 'Fit the whole item inside the frame' },
  { id: 'side', name: 'Side', tip: 'Turn it and show the other side' },
  { id: 'parts', name: 'Parts', tip: 'Lay out everything that comes with it' },
  { id: 'close', name: 'Close-up', tip: 'Show the area that wears the most' },
];
export const OPEN = ['REQUESTED', 'APPROVED', 'AT_GATE', 'PICKUP_CHECK', 'ON_LOAN', 'RETURN_GATE', 'INSPECT', 'PROBLEM'];
/** While in one of these, the booked dates belong to the borrower. */
const HOLDS = ['REQUESTED', 'APPROVED', 'AT_GATE', 'PICKUP_CHECK', 'ON_LOAN', 'RETURN_GATE'];
export const NO_FILTERS: Filters = { q: '', categories: [], from: null, to: null, walk: 0, deposit: 0, conditions: [], instant: false, gate: false, rating: 0, sort: 'near' };

const fail = (text: string): never => { throw new Error(text); };
export const dayOf = (now: number) => Math.floor(now / DAY);
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

// Reading -------------------------------------------------------------------

export const resident = (s: State, id: string) => s.residents.find((r) => r.id === id) ?? fail('Resident not found');
export const getItem = (s: State, id: string) => s.items.find((i) => i.id === id) ?? fail('Item not found');
export const getLoan = (s: State, id: string) => s.loans.find((l) => l.id === id) ?? fail('Booking not found');
export const walk = (s: State, a: string, b: string) => {
  const [p, q] = [a, b].map((id) => TOWERS[resident(s, id).flat[0]]);
  return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);
};
export const walkText = (m: number) => (m === 0 ? 'Your tower' : `${m} min walk`);
export const dueAt = (l: Loan) => l.to * DAY + RULES.due;
export const isLate = (s: State, l: Loan) => (l.status === 'ON_LOAN' || (l.status === 'PROBLEM' && l.problem?.kind === 'late')) && s.now > dueAt(l);
export const daysLate = (s: State, l: Loan) => (isLate(s, l) ? Math.max(1, dayOf(s.now) - l.to) : 0);

export type DayState = 'free' | 'booked' | 'blocked' | 'past' | 'far';
export function dayState(s: State, item: Item, day: number, except?: string): DayState {
  const today = dayOf(s.now);
  if (day < today) return 'past';
  if (day > today + RULES.ahead) return 'far';
  if (item.blocked.includes(day)) return 'blocked';
  return s.loans.some((l) => l.itemId === item.id && l.id !== except && (HOLDS.includes(l.status) || (l.status === 'PROBLEM' && l.problem?.kind === 'late')) && day >= l.from && day <= (isLate(s, l) ? Math.max(l.to, today) : l.to)) ? 'booked' : 'free';
}
/** Why a date range cannot be booked, or null when it can. */
export function rangeProblem(s: State, item: Item, from: number, to: number, except?: string): string | null {
  if (to < from) return 'The return day is before the pickup day';
  if (to - from + 1 > item.maxDays) return `This item can be borrowed for up to ${item.maxDays} days`;
  for (let d = from; d <= to; d++) if (dayState(s, item, d, except) !== 'free') return 'Some of these days are not free';
  return null;
}
export function nextFree(s: State, item: Item) {
  for (let d = dayOf(s.now); d <= dayOf(s.now) + RULES.ahead; d++) if (dayState(s, item, d) === 'free') return d;
  return null;
}

export function browse(s: State, me: string, f: Filters): Item[] {
  const q = f.q.trim().toLowerCase();
  const list = s.items.filter((i) => {
    if (i.owner === me || i.paused) return false;
    if (q && !`${i.name} ${i.about} ${i.category} ${i.parts.join(' ')}`.toLowerCase().includes(q)) return false;
    if (f.categories.length && !f.categories.includes(i.category)) return false;
    if (f.walk && walk(s, me, i.owner) > (f.walk === 1 ? 0 : f.walk)) return false;
    if (f.deposit && i.deposit > f.deposit) return false;
    if (f.conditions.length && !f.conditions.includes(i.condition)) return false;
    if ((f.instant && !i.instant) || (f.gate && !i.gate) || i.rating < f.rating) return false;
    if (f.from !== null && rangeProblem(s, i, f.from, f.to ?? f.from)) return false;
    return true;
  });
  const by = { near: (i: Item) => walk(s, me, i.owner), deposit: (i: Item) => i.deposit, rating: (i: Item) => -i.rating }[f.sort];
  return list.sort((a, b) => by(a) - by(b) || b.loans - a.loans);
}

export type FilterKey = 'q' | 'categories' | 'dates' | 'walk' | 'deposit' | 'conditions' | 'instant' | 'gate' | 'rating';
export const clearFilter = (f: Filters, key: FilterKey): Filters => (key === 'dates' ? { ...f, from: null, to: null } : { ...f, [key]: NO_FILTERS[key] });
export const activeFilters = (f: Filters): FilterKey[] => (['q', 'categories', 'dates', 'walk', 'deposit', 'conditions', 'instant', 'gate', 'rating'] as FilterKey[])
  .filter((k) => (k === 'dates' ? f.from !== null : Array.isArray(f[k]) ? (f[k] as string[]).length > 0 : !!f[k]));
/** With no results, find which single filter to drop, and how many items that brings back. */
export const relax = (s: State, me: string, f: Filters) =>
  activeFilters(f).map((key) => ({ key, count: browse(s, me, clearFilter(f, key)).length })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count);
export const similar = (s: State, me: string, item: Item, from?: number, to?: number) =>
  browse(s, me, { ...NO_FILTERS, categories: [item.category], from: from ?? null, to: to ?? null }).filter((i) => i.id !== item.id);

/** The late loan that is keeping this booking waiting, if any. */
export const waitingOn = (s: State, l: Loan) =>
  (['REQUESTED', 'APPROVED'].includes(l.status) ? s.loans.find((x) => x.itemId === l.itemId && x.id !== l.id && isLate(s, x) && l.from <= dayOf(s.now) + 1) : undefined);

/** Whether someone has something to do on this loan right now. */
export function needs(s: State, l: Loan, who: string): string | null {
  const mine = l.borrower === who; const owner = l.owner === who; const today = dayOf(s.now);
  if (owner && l.status === 'REQUESTED') return 'Answer request';
  if (owner && l.status === 'PICKUP_CHECK') return 'Confirm pickup photos';
  if (owner && l.status === 'APPROVED' && l.handover === 'gate' && l.from <= today) return 'Drop at the gate';
  if (owner && l.status === 'INSPECT') return l.atGate ? 'Collect from the gate' : 'Check returned item';
  if (owner && l.extend) return 'Answer extra days';
  if (owner && l.status === 'PROBLEM' && l.problem?.stage === 'owner') return 'Settle deposit';
  if (mine && l.status === 'APPROVED' && l.handover === 'door' && l.from <= today) return 'Collect it';
  if (mine && l.status === 'AT_GATE') return 'Collect from the gate';
  if (mine && l.status === 'RETURN_GATE') return 'Hand it to the guard';
  if (mine && isLate(s, l)) return 'Return it now';
  if (mine && l.status === 'ON_LOAN' && l.to <= today) return 'Return today';
  if (mine && l.status === 'PROBLEM' && l.problem?.stage === 'borrower') return 'Answer damage report';
  return null;
}
export const suggestDeposit = (value: number) => Math.min(5000, Math.max(200, Math.round((value * 0.2) / 100) * 100));

// Changing ------------------------------------------------------------------

const tell = (s: State, to: string, title: string, text: string, link: string) => { s.alerts.unshift({ id: s.seq++, to, at: s.now, title, text, link, read: false }); };
const move = (s: State, l: Loan, status: Loan['status'], text: string) => { l.status = status; l.since = s.now; l.history.push({ at: s.now, text }); };
const link = (l: Loan) => `/loan/${l.id}`;
const settle = (s: State, l: Loan, taken: number, status: Loan['status'], text: string) => {
  l.taken = taken; l.released = l.deposit - taken; l.atGate = false; l.extend = null; move(s, l, status, text);
};
const name = (s: State, id: string) => resident(s, id).name.split(' ')[0];
const thing = (s: State, l: Loan) => getItem(s, l.itemId).name;
const only = (l: Loan, ...states: Loan['status'][]) => { if (!states.includes(l.status)) fail('This booking has moved on. Check its latest status'); };
const as = (who: string, id: string) => { if (who !== id) fail('Only the right person can do this'); };
const shotsOk = (shots: Shot[]) => { if (ANGLES.some((a) => !shots.some((x) => x.angle === a.id))) fail('Take all four photos first'); };

export function borrow(s: State, me: string, input: { itemId: string; from: number; to: number; handover: 'door' | 'gate'; slot: string; pay: string; note?: string }) {
  const i = getItem(s, input.itemId); const r = resident(s, me);
  if (!r.verified) fail('The society office is still checking your flat. You can borrow once you are verified');
  if (i.owner === me) fail('This is your own item');
  if (i.paused) fail('The owner has paused this item');
  if (s.loans.some((l) => l.borrower === me && isLate(s, l))) fail('Return your late item first. Then you can borrow again');
  const bad = rangeProblem(s, i, input.from, input.to);
  if (bad) fail(bad === 'Some of these days are not free' ? 'Someone just booked these days. Pick other dates' : bad);
  if (input.handover === 'gate' && !i.gate) fail('This item can only be collected from the owner');
  if (!SLOTS.includes(input.slot)) fail('Choose a pickup time');
  if (!PAY.includes(input.pay)) fail('Choose how to hold the deposit');
  if (s.failNext) { s.failNext = false; fail('Your bank did not approve the hold. No money was blocked. Try again or use another method'); }
  const l: Loan = { id: `L${s.seq++}`, itemId: i.id, owner: i.owner, borrower: me, from: input.from, to: input.to, handover: input.handover, slot: input.slot, pay: input.pay, deposit: i.deposit, taken: 0, released: 0,
    status: 'REQUESTED', since: s.now, code: String(1000 + ((s.seq * 7919) % 9000)), note: input.note ?? '', out: [], back: [], marks: '', atGate: false, extend: null, problem: null, verdict: null, rated: 0, reminded: [], history: [{ at: s.now, text: `${rupees(i.deposit)} held on ${input.pay}` }] };
  s.loans.unshift(l);
  if (i.instant) { move(s, l, 'APPROVED', 'Approved instantly'); tell(s, i.owner, `${name(s, me)} booked your ${i.name}`, 'You approve bookings for this item automatically.', link(l)); }
  else { l.history.push({ at: s.now, text: `Request sent to ${name(s, i.owner)}` }); tell(s, i.owner, `${name(s, me)} wants to borrow your ${i.name}`, 'Answer within 24 hours.', link(l)); }
  return l;
}

export function answer(s: State, who: string, id: string, yes: boolean) {
  const l = getLoan(s, id); as(who, l.owner); only(l, 'REQUESTED');
  if (yes) { move(s, l, 'APPROVED', `${name(s, who)} approved`); tell(s, l.borrower, `${thing(s, l)} is yours to borrow`, l.handover === 'gate' ? 'We will tell you when it reaches the gate.' : `Collect it from ${resident(s, l.owner).flat}.`, link(l)); }
  else { settle(s, l, 0, 'DECLINED', `${name(s, who)} could not lend it`); tell(s, l.borrower, `${name(s, who)} can't lend the ${thing(s, l)} now`, `Your ${rupees(l.deposit)} hold is released.`, link(l)); }
}

export function cancel(s: State, who: string, id: string) {
  const l = getLoan(s, id); only(l, 'REQUESTED', 'APPROVED', 'AT_GATE');
  if (who !== l.borrower && who !== l.owner) fail('Only the right person can do this');
  const other = who === l.owner ? l.borrower : l.owner; const back = l.status === 'AT_GATE';
  settle(s, l, 0, 'CANCELLED', `Cancelled by ${name(s, who)}`);
  tell(s, other, `${name(s, who)} cancelled the ${thing(s, l)} booking`, other === l.borrower ? `Your ${rupees(l.deposit)} hold is released.` : back ? 'Your item is at the main gate.' : 'Your item is free on those days again.', link(l));
}

/** The borrower's four photos, at pickup or at return. */
export function photos(s: State, who: string, id: string, shots: Shot[], marks = '') {
  const l = getLoan(s, id); as(who, l.borrower); shotsOk(shots);
  if (l.status === 'APPROVED' && l.handover === 'door') {
    if (dayOf(s.now) < l.from) fail('Pickup starts on the first day you booked');
    l.out = shots; l.marks = marks; move(s, l, 'PICKUP_CHECK', 'Pickup photos taken'); tell(s, l.owner, `${name(s, who)} is collecting your ${thing(s, l)}`, 'Check the photos and confirm.', link(l));
  } else if (l.status === 'AT_GATE') { l.out = shots; l.marks = marks; l.history.push({ at: s.now, text: 'Pickup photos taken' }); }
  else if (l.status === 'ON_LOAN' || (l.status === 'PROBLEM' && l.problem?.kind === 'late' && l.problem.stage !== 'committee')) {
    l.back = shots; l.problem = null; l.extend = null;
    if (l.handover === 'gate') move(s, l, 'RETURN_GATE', 'Return photos taken');
    else { finishReturn(s, l); move(s, l, 'INSPECT', 'Returned to the owner'); tell(s, l.owner, `Your ${thing(s, l)} is back`, 'Compare the photos within 24 hours.', link(l)); }
  } else fail('Photos are not needed at this step');
}
/** Keeps the borrower's on-time record honest, once per return. */
function finishReturn(s: State, l: Loan) {
  const r = resident(s, l.borrower); const late = s.now > dueAt(l);
  r.onTime = Math.round((r.onTime * r.borrowed + (late ? 0 : 100)) / (r.borrowed + 1)); r.borrowed += 1;
}
export function confirmPickup(s: State, who: string, id: string) {
  const l = getLoan(s, id); as(who, l.owner); only(l, 'PICKUP_CHECK'); move(s, l, 'ON_LOAN', 'Pickup confirmed by both');
  tell(s, l.borrower, `Enjoy the ${thing(s, l)}`, 'Bring it back by 9 PM on the return day.', link(l));
}

export function guard(s: State, id: string, action: 'receive' | 'give' | 'takeBack' | 'giveBack', code?: string) {
  const l = getLoan(s, id);
  const check = () => { if (code !== l.code) fail('That code does not match. Ask the resident to open the booking'); };
  if (action === 'receive') {
    only(l, 'APPROVED'); if (l.handover !== 'gate') fail('This one is handed over at the flat');
    move(s, l, 'AT_GATE', 'Guard received it from the owner'); tell(s, l.borrower, `${thing(s, l)} is at the main gate`, 'Take four photos, then show your code.', link(l));
  } else if (action === 'give') {
    only(l, 'AT_GATE'); if (dayOf(s.now) < l.from) fail('Pickup starts on the first day booked');
    if (!l.out.length) fail('The borrower must take the pickup photos first'); check();
    move(s, l, 'ON_LOAN', 'Collected at the gate'); tell(s, l.owner, `${name(s, l.borrower)} collected your ${thing(s, l)}`, 'The pickup photos are saved.', link(l));
  } else if (action === 'takeBack') {
    only(l, 'RETURN_GATE'); check(); finishReturn(s, l); l.atGate = true; move(s, l, 'INSPECT', 'Returned at the gate');
    tell(s, l.owner, `Your ${thing(s, l)} is at the main gate`, 'Collect it and compare the photos within 48 hours.', link(l));
  } else { only(l, 'INSPECT'); if (!l.atGate) fail('The owner already has it'); l.atGate = false; l.since = s.now; l.history.push({ at: s.now, text: 'Owner collected it from the gate' }); }
}

export function accept(s: State, who: string, id: string) {
  const l = getLoan(s, id); as(who, l.owner); only(l, 'INSPECT'); if (l.atGate) fail('Collect it from the gate first'); close(s, l, 'Owner checked it. All good');
}
function close(s: State, l: Loan, text: string) {
  settle(s, l, 0, 'CLOSED', text); getItem(s, l.itemId).loans += 1; resident(s, l.owner).lent += 1;
  tell(s, l.borrower, `${rupees(l.deposit)} is released`, `${thing(s, l)} is closed. Thanks for taking care of it.`, link(l));
}

export function report(s: State, who: string, id: string, p: Pick<Problem, 'kind' | 'angle' | 'pin' | 'amount' | 'note'>) {
  const l = getLoan(s, id); as(who, l.owner);
  if (p.kind === 'late') { only(l, 'ON_LOAN'); if (daysLate(s, l) < RULES.claimAfter) fail(`You can ask for the deposit after ${RULES.claimAfter} days late`); }
  else { only(l, 'INSPECT'); if (l.atGate) fail('Collect it from the gate first'); }
  if (!Number.isInteger(p.amount) || p.amount < 1 || p.amount > l.deposit) fail(`Choose an amount up to ${rupees(l.deposit)}`);
  if (p.note.trim().length < 5) fail('Say what is wrong in a few words');
  l.problem = { ...p, stage: 'borrower', since: s.now };
  move(s, l, 'PROBLEM', p.kind === 'late' ? 'Owner asked for the deposit' : `Problem reported: ${rupees(p.amount)}`);
  tell(s, l.borrower, `${name(s, who)} reported a problem`, `${rupees(p.amount)} of your deposit is asked for. Answer within 48 hours.`, link(l));
}
export function reply(s: State, who: string, id: string, agree: boolean, text = '') {
  const l = getLoan(s, id); as(who, l.borrower); only(l, 'PROBLEM'); const p = l.problem!;
  if (p.stage !== 'borrower') fail('This is with the committee now');
  if (agree) { pay(s, l, p.amount, `${name(s, who)} agreed to ${rupees(p.amount)}`); return; }
  if (text.trim().length < 5) fail('Tell the committee your side in a few words');
  p.reply = text; escalate(s, l, `${name(s, who)} disagreed`);
}
function escalate(s: State, l: Loan, text: string) {
  l.problem!.stage = 'committee'; l.problem!.since = s.now; l.history.push({ at: s.now, text: `${text}. Sent to the committee` });
  tell(s, 'committee', `New case: ${thing(s, l)}`, `${name(s, l.owner)} and ${name(s, l.borrower)} need a decision.`, `/committee/${l.id}`);
}
function pay(s: State, l: Loan, amount: number, text: string) {
  settle(s, l, amount, 'CLOSED', text); getItem(s, l.itemId).loans += 1; resident(s, l.owner).lent += 1;
  tell(s, l.owner, amount ? `${rupees(amount)} is on its way to you` : 'The deposit was returned in full', `${thing(s, l)} is settled.`, link(l));
  tell(s, l.borrower, l.released ? `${rupees(l.released)} is released` : 'Your deposit was used', amount ? `${rupees(amount)} went to ${name(s, l.owner)}.` : 'Nothing was taken from your deposit.', link(l));
}
export function decide(s: State, id: string, amount: number, reason: string, by: string) {
  const l = getLoan(s, id); only(l, 'PROBLEM'); if (l.problem!.stage !== 'committee') fail('The borrower has not answered yet');
  if (!Number.isInteger(amount) || amount < 0 || amount > l.problem!.amount) fail(`Choose an amount up to ${rupees(l.problem!.amount)}`);
  if (reason.trim().length < 5) fail('Give both residents a short reason');
  l.verdict = { amount, reason, by }; pay(s, l, amount, `Committee decided ${rupees(amount)}`);
}
export function lost(s: State, who: string, id: string) {
  const l = getLoan(s, id); as(who, l.borrower); only(l, 'ON_LOAN');
  l.problem = { kind: 'lost', amount: l.deposit, note: 'The borrower says it is lost', stage: 'owner', since: s.now }; move(s, l, 'PROBLEM', 'Reported as lost');
  tell(s, l.owner, `${name(s, who)} lost your ${thing(s, l)}`, 'Take the deposit, or settle it between you.', link(l));
}
export function settleLost(s: State, who: string, id: string, take: boolean) {
  const l = getLoan(s, id); as(who, l.owner); only(l, 'PROBLEM'); if (l.problem!.kind !== 'lost') fail('This item is not lost');
  getItem(s, l.itemId).paused = true; pay(s, l, take ? l.deposit : 0, take ? 'Owner took the deposit' : 'Owner settled it privately');
}

export function askExtend(s: State, who: string, id: string, to: number) {
  const l = getLoan(s, id); as(who, l.borrower); only(l, 'ON_LOAN'); if (isLate(s, l)) fail('It is already late. Please return it');
  if (to <= l.to || to > l.to + RULES.extend) fail(`You can add up to ${RULES.extend} days`);
  for (let d = l.to + 1; d <= to; d++) if (dayState(s, getItem(s, l.itemId), d, l.id) !== 'free') fail('Another neighbour has booked it after you');
  l.extend = { to }; tell(s, l.owner, `${name(s, who)} asks for ${to - l.to} more ${to - l.to === 1 ? 'day' : 'days'}`, thing(s, l), link(l));
}
export function answerExtend(s: State, who: string, id: string, yes: boolean) {
  const l = getLoan(s, id); as(who, l.owner); if (!l.extend) fail('There is no request to answer');
  const { to } = l.extend!; l.extend = null;
  if (yes) for (let d = l.to + 1; d <= to; d++) if (dayState(s, getItem(s, l.itemId), d, l.id) !== 'free') fail('Another neighbour has booked it after this');
  if (yes) { l.to = to; l.reminded = []; }
  l.history.push({ at: s.now, text: yes ? 'Extra days approved' : 'Extra days declined' });
  tell(s, l.borrower, yes ? 'You have more time' : `${name(s, who)} needs it back on time`, thing(s, l), link(l));
}
export function remind(s: State, who: string, id: string) {
  const l = getLoan(s, id); as(who, l.owner); if (!isLate(s, l)) fail('It is not late yet');
  const key = `owner-${dayOf(s.now)}`; if (l.reminded.includes(key)) fail('You already sent a reminder today');
  l.reminded.push(key); l.history.push({ at: s.now, text: 'Owner sent a reminder' }); tell(s, l.borrower, `${name(s, who)} is waiting for the ${thing(s, l)}`, 'Please return it today.', link(l));
}
export function rate(s: State, who: string, id: string, stars: number) {
  const l = getLoan(s, id); as(who, l.borrower); only(l, 'CLOSED'); if (l.rated) fail('You already rated this'); if (![1, 2, 3, 4, 5].includes(stars)) fail('Choose 1 to 5 stars');
  l.rated = stars; const i = getItem(s, l.itemId); i.rating = Math.round(((i.rating * i.loans + stars) / (i.loans + 1)) * 10) / 10;
}

export function addItem(s: State, who: string, input: Omit<Item, 'id' | 'owner' | 'rating' | 'loans' | 'paused' | 'blocked'>) {
  if (!resident(s, who).verified) fail('You can lend once the society office verifies your flat');
  if (input.name.trim().length < 3) fail('Give your item a name');
  if (!input.parts.length) fail('List at least one part');
  if (!Number.isInteger(input.deposit) || input.deposit < 100 || input.deposit > 5000) fail('The deposit must be ₹100 to ₹5,000');
  if (!Number.isInteger(input.maxDays) || input.maxDays < 1 || input.maxDays > 14) fail('Lend for 1 to 14 days');
  const i: Item = { ...input, id: `I${s.seq++}`, owner: who, rating: 5, loans: 0, paused: false, blocked: [] }; s.items.unshift(i); return i;
}
export function toggleBlock(s: State, who: string, itemId: string, day: number) {
  const i = getItem(s, itemId); as(who, i.owner); const state = dayState(s, i, day);
  if (state === 'blocked') i.blocked = i.blocked.filter((d) => d !== day); else if (state === 'free') i.blocked.push(day); else fail(state === 'booked' ? 'A neighbour has booked this day' : 'This day cannot be changed');
}
export function pause(s: State, who: string, itemId: string, on: boolean) { const i = getItem(s, itemId); as(who, i.owner); i.paused = on; }
export function save(s: State, who: string, itemId: string) { const list = s.saved[who] ?? []; s.saved[who] = list.includes(itemId) ? list.filter((x) => x !== itemId) : [...list, itemId]; }
export function readAlerts(s: State, who: string) { s.alerts.forEach((a) => { if (a.to === who) a.read = true; }); }

// Time ----------------------------------------------------------------------

export function tick(s: State) {
  for (const l of s.loans) {
    const waited = s.now - l.since;
    if (l.status === 'REQUESTED' && (waited >= RULES.answer || s.now >= (l.from + 1) * DAY)) { settle(s, l, 0, 'EXPIRED', 'The owner did not answer'); tell(s, l.borrower, 'Your request ran out of time', `Your ${rupees(l.deposit)} hold is released.`, link(l)); }
    else if ((l.status === 'APPROVED' || l.status === 'AT_GATE') && s.now >= (l.from + 1) * DAY + RULES.noShow && !waitingOn(s, l)) { settle(s, l, 0, 'EXPIRED', 'Not collected'); tell(s, l.borrower, 'You did not collect it', `Your ${rupees(l.deposit)} hold is released.`, link(l)); tell(s, l.owner, `${name(s, l.borrower)} did not collect your ${thing(s, l)}`, 'It is free on those days again.', link(l)); }
    else if (l.status === 'PICKUP_CHECK' && waited >= DAY) move(s, l, 'ON_LOAN', 'Confirmed automatically after 24 hours');
    else if (l.status === 'INSPECT' && waited >= RULES.inspect * (l.atGate ? 2 : 1)) close(s, l, 'Closed automatically. No problem was reported');
    else if (l.status === 'PROBLEM' && l.problem!.stage === 'borrower' && s.now - l.problem!.since >= RULES.reply) escalate(s, l, 'No answer in 48 hours');
    if (l.status === 'ON_LOAN') {
      const once = (key: string, run: () => void) => { if (!l.reminded.includes(key)) { l.reminded.push(key); run(); } };
      if (s.now >= dueAt(l) - DAY && !isLate(s, l)) once('soon', () => tell(s, l.borrower, `${thing(s, l)} is due soon`, 'Return it by 9 PM on the return day.', link(l)));
      if (isLate(s, l)) once('late', () => {
        l.extend = null; l.history.push({ at: s.now, text: 'Not returned on time' });
        tell(s, l.borrower, `${thing(s, l)} is late`, 'Return it now. You cannot borrow until it is back.', link(l)); tell(s, l.owner, `${name(s, l.borrower)} is late with your ${thing(s, l)}`, 'We have reminded them.', link(l));
        s.loans.filter((x) => waitingOn(s, x)?.id === l.id).forEach((x) => tell(s, x.borrower, `${thing(s, x)} may be delayed`, 'The last borrower is late. Wait, or pick another.', link(x)));
      });
    }
  }
}
/** Moves the clock hour by hour, so no deadline is skipped. */
export function jump(s: State, minutes: number) {
  if (!(minutes > 0 && minutes <= 14 * DAY)) fail('Move the clock by up to 14 days');
  const target = s.now + minutes;
  while (s.now < target) { s.now = Math.min(target, s.now + 60); tick(s); }
}

const four = (damage = false): Shot[] => ANGLES.map((a) => (damage && a.id === 'close' ? { angle: a.id, damage } : { angle: a.id }));
/** A lived-in society: some items out, one request waiting, one case with the committee. */
export function fresh(today: number): State {
  const s: State = { now: today * DAY + 10 * 60, seq: 100, items: structuredClone(ITEMS), loans: [], alerts: [], saved: { kiran: ['projector', 'tent'] }, residents: structuredClone(RESIDENTS), failNext: false };
  const T = s.now;
  const seed = (id: string, itemId: string, borrower: string, from: number, to: number, status: Loan['status'], more: Partial<Loan> = {}) => {
    const i = getItem(s, itemId); const done = ['CLOSED'].includes(status);
    s.loans.push({ id, itemId, owner: i.owner, borrower, from: today + from, to: today + to, handover: i.gate ? 'gate' : 'door', slot: SLOTS[1], pay: 'UPI', deposit: i.deposit, taken: 0, released: done ? i.deposit : 0, status, since: T - 120, code: '4821', note: '',
      out: ['ON_LOAN', 'INSPECT', 'PROBLEM', 'CLOSED', 'RETURN_GATE'].includes(status) ? four() : [], back: ['INSPECT', 'PROBLEM', 'CLOSED', 'RETURN_GATE'].includes(status) ? four() : [], marks: '', atGate: false, extend: null, problem: null, verdict: null, rated: done ? 5 : 0, reminded: [], history: [{ at: (today + from) * DAY - 900, text: `${rupees(i.deposit)} held on UPI` }], ...more });
  };
  seed('L11', 'backpack', 'kiran', -2, 2, 'ON_LOAN', { since: T - 2 * DAY, code: '7306' });
  seed('L12', 'drill', 'priya', 6, 8, 'APPROVED');
  seed('L13', 'ladder', 'arjun', 1, 2, 'REQUESTED', { note: 'Changing two ceiling lights', since: T - 60 });
  seed('L14', 'carrom', 'priya', -6, -4, 'PROBLEM', { back: four(true), since: T - DAY, problem: { kind: 'damaged', angle: 'close', pin: { x: 0.55, y: 0.5 }, amount: 500, note: 'Deep crack near the corner pocket', stage: 'committee', reply: 'The crack was there when I collected it', since: T - DAY } });
  seed('L15', 'suitcase', 'arjun', 0, 5, 'AT_GATE', { code: '2958' });
  seed('L16', 'monopoly', 'dev', -3, 0, 'RETURN_GATE', { code: '6140' });
  seed('L17', 'tent', 'priya', 4, 6, 'APPROVED');
  seed('L18', 'projector', 'dev', 1, 1, 'APPROVED');
  seed('L19', 'scrabble', 'kiran', -20, -17, 'CLOSED', { since: T - 17 * DAY });
  getItem(s, 'drill').blocked = [today + 12, today + 13]; getItem(s, 'grill').blocked = [today + 1, today + 2, today + 3];
  tell(s, 'meera', 'Arjun wants to borrow your Aluminium stepladder', 'Answer within 24 hours.', '/loan/L13');
  tell(s, 'committee', 'New case: Carrom board, full size', 'Arjun and Priya need a decision.', '/committee/L14');
  tick(s); return s;
}
