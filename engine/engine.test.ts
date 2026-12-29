import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './engine.ts';
import type { Loan, Shot, State } from './types.ts';

const T0 = 20000; const fresh = () => E.fresh(T0);
const shots = (): Shot[] => E.ANGLES.map((a) => ({ angle: a.id }));
const ask = (s: State, over = {}) => E.borrow(s, 'kiran', { itemId: 'drill', from: T0, to: T0 + 1, handover: 'door', slot: E.SLOTS[1], pay: 'UPI', ...over });
const onLoan = (s: State, over = {}): Loan => { const l = ask(s, over); E.answer(s, 'meera', l.id, true); E.photos(s, 'kiran', l.id, shots()); E.confirmPickup(s, 'meera', l.id); return l; };
const returned = (s: State) => { const l = onLoan(s); E.photos(s, 'kiran', l.id, shots()); return l; };
const adds = (l: Loan) => assert.equal(l.taken + l.released, l.deposit);

test('a good loan at the door releases the whole deposit', () => {
  const s = fresh(); const l = returned(s); assert.equal(l.status, 'INSPECT'); assert.equal(l.released, 0);
  E.accept(s, 'meera', l.id); assert.equal(l.status, 'CLOSED'); assert.equal(l.released, 1500); adds(l);
  E.rate(s, 'kiran', l.id, 5); assert.throws(() => E.rate(s, 'kiran', l.id, 5), /already rated/);
});
test('the guard needs photos and the right code both ways', () => {
  const s = fresh(); const l = ask(s, { handover: 'gate' }); E.answer(s, 'meera', l.id, true); E.guard(s, l.id, 'receive');
  assert.throws(() => E.guard(s, l.id, 'give', l.code), /photos first/); E.photos(s, 'kiran', l.id, shots());
  assert.throws(() => E.guard(s, l.id, 'give', '0000'), /does not match/); E.guard(s, l.id, 'give', l.code); assert.equal(l.status, 'ON_LOAN');
  E.photos(s, 'kiran', l.id, shots()); E.guard(s, l.id, 'takeBack', l.code); assert.throws(() => E.accept(s, 'meera', l.id), /gate first/);
  E.guard(s, l.id, 'giveBack'); E.accept(s, 'meera', l.id); assert.equal(l.status, 'CLOSED');
});
test('dates: taken, blocked, too long and too far are refused', () => {
  const s = fresh(); ask(s);
  assert.throws(() => E.borrow(s, 'arjun', { itemId: 'drill', from: T0 + 1, to: T0 + 2, handover: 'door', slot: E.SLOTS[0], pay: 'UPI' }), /just booked/);
  const d = E.getItem(s, 'drill'); assert.equal(E.dayState(s, d, T0 + 7), 'booked'); assert.equal(E.dayState(s, d, T0 + 12), 'blocked'); assert.equal(E.dayState(s, d, T0 - 1), 'past'); assert.equal(E.dayState(s, d, T0 + 31), 'far');
  assert.match(E.rangeProblem(s, d, T0 + 14, T0 + 18)!, /up to 4 days/); assert.match(E.rangeProblem(s, d, T0 + 5, T0 + 6)!, /not free/); assert.equal(E.rangeProblem(s, d, T0 + 2, T0 + 5), null);
});
test('who may borrow', () => {
  const s = fresh(); assert.throws(() => E.borrow(s, 'rohan', { itemId: 'chess', from: T0, to: T0, handover: 'door', slot: E.SLOTS[0], pay: 'UPI' }), /still checking/);
  assert.throws(() => E.borrow(s, 'meera', { itemId: 'chess', from: T0, to: T0, handover: 'door', slot: E.SLOTS[0], pay: 'UPI' }), /own item/);
  assert.throws(() => ask(s, { itemId: 'ladder', from: T0 + 5, to: T0 + 5, handover: 'gate' }), /from the owner/);
});
test('a refused bank hold leaves nothing behind', () => {
  const s = fresh(); const n = s.loans.length; s.failNext = true; assert.throws(() => ask(s), /No money was blocked/); assert.equal(s.loans.length, n); assert.equal(ask(s).status, 'REQUESTED');
});
test('decline, cancel, no answer and no show all release the hold', () => {
  for (const run of [(s: State, l: Loan) => E.answer(s, 'meera', l.id, false), (s: State, l: Loan) => E.cancel(s, 'kiran', l.id), (s: State) => E.jump(s, E.DAY), (s: State, l: Loan) => { E.answer(s, 'meera', l.id, true); E.jump(s, 3 * E.DAY); }]) {
    const s = fresh(); const l = ask(s); run(s, l); assert.ok(!E.OPEN.includes(l.status), l.status); assert.equal(l.released, 1500); adds(l); assert.equal(E.dayState(s, E.getItem(s, 'drill'), T0 + 4), 'free');
  }
});
test('damage: agree, disagree, and no reply', () => {
  const bad = { kind: 'damaged' as const, amount: 400, note: 'Cracked handle' };
  let s = fresh(); let l = returned(s); assert.throws(() => E.report(s, 'meera', l.id, { ...bad, amount: 1501 }), /up to ₹1,500/); E.report(s, 'meera', l.id, bad); E.reply(s, 'kiran', l.id, true); assert.equal(l.taken, 400); adds(l);
  s = fresh(); l = returned(s); E.report(s, 'meera', l.id, bad); assert.throws(() => E.decide(s, l.id, 100, 'Normal wear', 'F'), /not answered/); E.reply(s, 'kiran', l.id, false, 'It was like that');
  assert.throws(() => E.decide(s, l.id, 500, 'Too much', 'F'), /up to ₹400/); E.decide(s, l.id, 150, 'Shared cost, old part', 'F'); assert.equal(l.taken, 150); assert.equal(l.released, 1350); adds(l);
  s = fresh(); l = returned(s); E.report(s, 'meera', l.id, bad); E.jump(s, 2 * E.DAY); assert.equal(l.problem!.stage, 'committee'); assert.equal(l.status, 'PROBLEM');
});
test('late: reminders once, no new loans, claim after three days, returning clears it', () => {
  const s = fresh(); const l = onLoan(s); E.jump(s, E.dueAt(l) - s.now); assert.equal(E.isLate(s, l), false); E.jump(s, 60); assert.equal(E.isLate(s, l), true);
  assert.throws(() => ask(s, { itemId: 'chess', from: T0 + 3, to: T0 + 3 }), /late item first/);
  assert.throws(() => E.report(s, 'meera', l.id, { kind: 'late', amount: 1500, note: 'Not returned' }), /after 3 days/);
  E.remind(s, 'meera', l.id); assert.throws(() => E.remind(s, 'meera', l.id), /already sent/); E.jump(s, 3 * E.DAY);
  assert.equal(s.alerts.filter((a) => a.to === 'kiran' && a.title.endsWith('is late') && a.link.endsWith(l.id)).length, 1);
  E.report(s, 'meera', l.id, { kind: 'late', amount: 1500, note: 'Not returned' }); E.photos(s, 'kiran', l.id, shots()); assert.equal(l.status, 'INSPECT'); assert.equal(l.problem, null); assert.ok(E.resident(s, 'kiran').onTime < 100);
});
test('a late item warns the next borrower and does not cancel their booking', () => {
  const s = fresh(); const l = onLoan(s, { from: T0, to: T0 + 3 }); const next = E.borrow(s, 'arjun', { itemId: 'drill', from: T0 + 4, to: T0 + 5, handover: 'door', slot: E.SLOTS[1], pay: 'UPI' }); E.answer(s, 'meera', next.id, true);
  E.jump(s, 3 * E.DAY + 12 * 60); assert.equal(E.waitingOn(s, next)?.id, l.id); assert.ok(s.alerts.some((a) => a.to === 'arjun' && /delayed/.test(a.title)));
  E.jump(s, 3 * E.DAY); assert.equal(next.status, 'APPROVED');
});
test('extra days only when nobody is waiting', () => {
  const s = fresh(); const l = onLoan(s); assert.throws(() => E.askExtend(s, 'kiran', l.id, T0 + 6), /booked it after/); E.askExtend(s, 'kiran', l.id, T0 + 3); E.answerExtend(s, 'meera', l.id, true); assert.equal(l.to, T0 + 3);
});
test('silent owner: the deposit is released on its own', () => { const s = fresh(); const l = returned(s); E.jump(s, E.DAY); assert.equal(l.status, 'CLOSED'); assert.equal(l.released, 1500); });
test('lost item', () => { const s = fresh(); const l = onLoan(s); E.lost(s, 'kiran', l.id); E.settleLost(s, 'meera', l.id, true); assert.equal(l.taken, 1500); adds(l); assert.equal(E.getItem(s, 'drill').paused, true); });
test('only the right person can act', () => { const s = fresh(); const l = ask(s); assert.throws(() => E.answer(s, 'kiran', l.id, true), /right person/); assert.throws(() => E.cancel(s, 'priya', l.id), /right person/); });
test('filters narrow, and an empty result says what to drop', () => {
  const s = fresh(); const f = E.NO_FILTERS; assert.ok(E.browse(s, 'kiran', f).every((i) => i.owner !== 'kiran'));
  assert.ok(E.browse(s, 'kiran', { ...f, walk: 1 }).every((i) => E.resident(s, i.owner).flat[0] === 'H')); assert.ok(!E.browse(s, 'kiran', { ...f, from: T0 + 7, to: T0 + 7 }).some((i) => i.id === 'drill'));
  const none = { ...f, categories: ['tools'], walk: 1 }; assert.equal(E.browse(s, 'kiran', none).length, 0); assert.deepEqual(E.relax(s, 'kiran', none).map((x) => x.key).sort(), ['categories', 'walk']);
});
test('lending: a new item can be listed, blocked and borrowed', () => {
  const s = fresh(); const i = E.addItem(s, 'kiran', { name: 'Toaster', category: 'kitchen', about: '', parts: ['Toaster'], deposit: 300, condition: 'Good', maxDays: 3, instant: true, gate: true, photo: 'waffle' });
  E.toggleBlock(s, 'kiran', i.id, T0 + 2); assert.equal(E.dayState(s, i, T0 + 2), 'blocked'); assert.equal(E.borrow(s, 'meera', { itemId: i.id, from: T0, to: T0 + 1, handover: 'gate', slot: E.SLOTS[0], pay: 'UPI' }).status, 'APPROVED'); assert.throws(() => E.toggleBlock(s, 'kiran', i.id, T0), /booked this day/);
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(s))), JSON.stringify(s));
});
