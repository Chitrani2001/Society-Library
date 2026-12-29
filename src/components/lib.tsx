import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ANGLES, dayOf, dayState, daysLate, dueAt, getItem, needs, nextFree, resident, RULES, rupees, save, waitingOn, walk, walkText, type DayState } from '../../engine/engine.ts';
import type { Angle, Item, Loan, State } from '../../engine/types.ts';
import { days, dateNo, fmtDay, fmtMonth, fmtShort, monthStart, useApp, useSession, weekday } from '@/lib/store';
import { Button, C, Card, Icon, IconTap, Photo, Pill, Row, shadow, Stars, T, Tap, useAct, type IconName, type Tone } from './ui';

export const first = (s: State, id: string) => resident(s, id).name.split(' ')[0];

/** Two-across listing card, like Mygate's Marketplace. */
export function ItemCard({ item, wide }: { item: Item; wide?: boolean }) {
  const s = useApp(); const { me } = useSession(); const act = useAct();
  const free = nextFree(s, item); const today = dayOf(s.now); const saved = s.saved[me]?.includes(item.id);
  return (
    <View style={{ width: wide ? 168 : '48.5%' }}>
      <Tap role="link" label={`${item.name}, ${walkText(walk(s, me, item.owner))}, ${rupees(item.deposit)} deposit`} onPress={() => router.push(`/item/${item.id}`)} style={{ gap: 6 }}>
        <Photo photo={item.photo} style={{ aspectRatio: 1, borderRadius: 16 }} />
        <T w={600} size={14} lines={1}>{item.name}</T>
        <Row gap={6}><Stars n={item.rating} /><T size={13} c={C.soft} lines={1} style={{ flex: 1 }}>{walkText(walk(s, me, item.owner))}</T></Row>
        <T size={13} c={C.soft} lines={1}>{rupees(item.deposit)} deposit</T>
      </Tap>
      <View style={{ position: 'absolute', left: 8, top: 8, pointerEvents: 'none' }}>{free === today ? <Pill tone="yellow">Free today</Pill> : <Pill>{free ? `From ${fmtShort(free)}` : 'Fully booked'}</Pill>}</View>
      <Tap label={`${saved ? 'Unsave' : 'Save'} ${item.name}`} selected={saved} onPress={() => act((x) => save(x, me, item.id))} style={{ position: 'absolute', right: 0, top: 0, width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><Icon name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={C.ink} /></View></Tap>
    </View>
  );
}
export const Grid = ({ items }: { items: Item[] }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18 }}>{items.map((i) => <ItemCard key={i.id} item={i} />)}</View>;

/** What a booking means for this person right now, in one line and one sentence. */
export function describe(s: State, l: Loan, me: string): { tone: Tone; tag: string; title: string; text: string; icon: IconName } {
  const mine = l.borrower === me; const o = first(s, l.owner); const b = first(s, l.borrower); const oFlat = resident(s, l.owner).flat; const today = dayOf(s.now); const late = daysLate(s, l);
  const money = rupees(l.deposit);
  if (waitingOn(s, l)) return { tone: 'amber', tag: 'May be delayed', icon: 'clock-alert-outline', title: 'The last borrower is late', text: mine ? 'Your booking is safe. Wait for it, or pick another item below.' : 'We have warned the next borrower.' };
  switch (l.status) {
    case 'REQUESTED': return { tone: 'amber', tag: 'Waiting', icon: 'clock-outline', title: mine ? `Waiting for ${o}` : `${b} wants to borrow it`, text: mine ? `${o} has 24 hours to answer. No answer means your ${money} is released.` : l.note ? `“${l.note}”` : 'Answer within 24 hours.' };
    case 'APPROVED': return l.handover === 'gate'
      ? { tone: 'green', tag: 'Booked', icon: 'boom-gate-outline', title: mine ? 'Booked. Collect it at the gate' : l.from <= today ? 'Drop it at the main gate today' : `Drop it at the gate on ${fmtDay(l.from)}`, text: mine ? `We will tell you when ${o} drops it off.` : 'The guard marks it as received. You do not have to meet.' }
      : { tone: 'green', tag: 'Booked', icon: 'door-open', title: mine ? `Collect it from ${oFlat}` : `${b} will collect it from you`, text: `${fmtDay(l.from)}, ${l.slot}` };
    case 'AT_GATE': return { tone: 'blue', tag: 'At the gate', icon: 'boom-gate-outline', title: mine ? 'It is waiting at the main gate' : `Waiting for ${b} at the gate`, text: mine ? (l.out.length ? 'Show this code to the guard.' : 'Take four photos before you carry it home.') : `${b} takes photos before collecting it.` };
    case 'PICKUP_CHECK': return { tone: 'blue', tag: 'Pickup', icon: 'camera-outline', title: mine ? `Ask ${o} to confirm the photos` : 'Do these photos look right?', text: mine ? 'Once confirmed, the item is with you.' : `${b} took them just now. Confirm before you hand it over.` };
    case 'ON_LOAN': return late ? { tone: 'red', tag: `${days(late)} late`, icon: 'clock-alert-outline', title: mine ? 'Return it now' : `${b} is late`, text: mine ? 'You cannot borrow anything else until it is back.' : late >= RULES.claimAfter ? 'You can now ask for the deposit.' : `You can ask for the deposit after ${days(RULES.claimAfter)}.` }
      : { tone: l.to === today ? 'amber' : 'green', tag: l.to === today ? 'Due today' : 'On loan', icon: 'hand-heart-outline', title: mine ? `Due ${l.to === today ? 'today' : fmtDay(l.to)} by 9 PM` : `With ${b} until ${fmtDay(l.to)}`, text: mine ? 'Take the same four photos when you return it.' : `The ${money} deposit is on hold.` };
    case 'RETURN_GATE': return { tone: 'blue', tag: 'Returning', icon: 'boom-gate-outline', title: mine ? 'Hand it to the guard' : `${b} is returning it to the gate`, text: mine ? 'Show this code at the main gate.' : 'We will tell you when it arrives.' };
    case 'INSPECT': return { tone: 'blue', tag: 'Checking', icon: 'image-search-outline', title: mine ? `${o} is checking it` : l.atGate ? 'Collect it from the main gate' : 'Is everything all right?', text: mine ? `No reply in ${l.atGate ? 48 : 24} hours means your ${money} is released.` : l.atGate ? 'Compare the photos once you have it.' : 'Compare the pickup and return photos within 24 hours.' };
    case 'PROBLEM': {
      const p = l.problem!; const ask = rupees(p.amount);
      if (p.stage === 'committee') return { tone: 'amber', tag: 'With committee', icon: 'gavel', title: 'The committee is deciding', text: `Your society committee sees the photos and both sides. ${rupees(l.deposit)} stays on hold.` };
      if (p.stage === 'owner') return { tone: 'red', tag: 'Lost', icon: 'help-circle-outline', title: mine ? `Waiting for ${o}` : `${b} says it is lost`, text: mine ? `${o} decides whether to take the deposit.` : `Take the ${money} deposit, or settle it between you.` };
      return { tone: 'red', tag: p.kind === 'late' ? 'Deposit claimed' : 'Problem reported', icon: 'alert-circle-outline', title: mine ? `${o} asks for ${ask}` : `Waiting for ${b}`, text: mine ? 'Agree, or tell the committee your side.' : `${b} has 48 hours to answer. Then it goes to the committee.` };
    }
    case 'CLOSED': return { tone: 'green', tag: 'Closed', icon: 'check-circle-outline', title: l.taken ? (mine ? `${rupees(l.released)} released` : `${rupees(l.taken)} paid to you`) : mine ? 'Deposit released in full' : 'Returned safely', text: l.taken ? (mine ? `${rupees(l.taken)} went to ${o}.` : `${rupees(l.released)} went back to ${b}.`) : mine ? `${money} is free in your account again.` : `${b}'s ${money} hold was released.` };
    default: return { tone: 'grey', tag: { DECLINED: 'Declined', CANCELLED: 'Cancelled', EXPIRED: 'Expired' }[l.status] ?? '', icon: 'close-circle-outline', title: { DECLINED: `${o} could not lend it`, CANCELLED: 'Booking cancelled', EXPIRED: 'This booking expired' }[l.status] ?? '', text: mine ? `Your ${money} hold was released.` : 'Your item is free on those days.' };
  }
}
export function LoanCard({ loan }: { loan: Loan }) {
  const s = useApp(); const { me } = useSession(); const i = getItem(s, loan.itemId); const d = describe(s, loan, me); const todo = needs(s, loan, me);
  return (
    <Tap role="link" label={`${i.name}: ${d.title}`} onPress={() => router.push(`/loan/${loan.id}`)} style={[{ backgroundColor: C.white, borderRadius: 18, padding: 12 }, shadow]}>
      <Row gap={12}><Photo photo={i.photo} style={{ width: 72, height: 72, borderRadius: 14 }} /><View style={{ flex: 1, gap: 3 }}><Pill tone={d.tone}>{d.tag}</Pill><T w={600} size={15} lines={2}>{d.title}</T><T size={13} c={C.soft} lines={1}>{i.name}</T></View><Icon name="chevron-right" size={22} color={C.ink} /></Row>
      {todo ? <View style={{ marginTop: 10, borderTopWidth: 1, borderColor: C.line, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#D5293D' }} /><T w={600} size={14} c={C.ink}>{todo}</T></View> : null}
    </Tap>
  );
}
export const todos = (s: State, me: string) => s.loans.filter((l) => needs(s, l, me)).sort((a, b) => dueAt(a) - dueAt(b));

// Calendar ------------------------------------------------------------------
const LOOK: Record<DayState, { bg: string; ink: string; word: string }> = {
  free: { bg: C.white, ink: C.text, word: 'free' }, booked: { bg: '#E3DED5', ink: '#6E7273', word: 'booked' }, blocked: { bg: '#E3DED5', ink: '#6E7273', word: 'not lent' }, past: { bg: 'transparent', ink: '#8B9091', word: 'past' }, far: { bg: 'transparent', ink: '#8B9091', word: 'too far ahead' },
};
/** Month grid for picking a range, or for an owner to block days. */
export function Calendar({ item, from, to, onDay, except, owner, max }: { item: Item | null; from?: number | null; to?: number | null; onDay: (day: number) => void; except?: string; owner?: boolean; max?: number }) {
  const s = useApp(); const today = dayOf(s.now); const last = today + RULES.ahead; const limit = max ?? item?.maxDays ?? 14;
  const months: number[] = []; for (let m = monthStart(today); m <= last; m = monthStart(m + 32)) months.push(m);
  // After the first day is picked, only days that make one unbroken loan stay open.
  let wall = last; const picking = !owner && from != null && to == null;
  if (picking) { wall = Math.min(last, from + limit - 1); if (item) for (let d = from; d <= wall; d++) if (dayState(s, item, d, except) !== 'free') { wall = d - 1; break; } }
  return (
    <View style={{ gap: 20 }}>
      {months.map((m) => {
        const end0 = monthStart(m + 32); const start = Math.max(m, today - ((weekday(today) + 6) % 7)); const count = end0 - start; const pad = (weekday(start) + 6) % 7; // weeks that are fully past are left out
        return (
          <View key={m} style={{ gap: 8 }}>
            <T head w={600} size={16}>{fmtMonth(m)}</T>
            <Row gap={0}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <T key={d} size={12} w={500} c={C.soft} style={{ width: `${100 / 7}%`, textAlign: 'center' }}>{d}</T>)}</Row>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>
              {Array.from({ length: pad }, (_, i) => <View key={`p${i}`} style={{ width: `${100 / 7}%` }} />)}
              {Array.from({ length: count }, (_, i) => {
                const day = start + i; const st = item ? dayState(s, item, day, except) : day < today ? 'past' : day > last ? 'far' : 'free'; const end = to ?? from;
                const inRange = !owner && from != null && day >= from && day <= end!; const edge = !owner && (day === from || day === to);
                const reach = picking && day > from && day <= wall; const dim = picking && day > wall && st === 'free';
                const off = owner ? st !== 'free' && st !== 'blocked' : st !== 'free'; const look = LOOK[st];
                return (
                  <View key={day} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
                    {inRange && from !== end ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: day === from ? '50%' : 0, right: day === end ? '50%' : 0, backgroundColor: '#FFF3A3' }} /> : null}
                    <Tap testID="ui:Calendar day" label={`${fmtDay(day)}, ${edge ? 'selected' : dim ? 'too long a loan' : look.word}`} disabled={off} selected={edge} onPress={() => onDay(day)}
                      style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: edge ? C.ink : inRange ? 'transparent' : reach ? C.white : dim ? 'transparent' : look.bg, borderWidth: day === today && !edge ? 1.5 : reach ? 1 : 0, borderColor: day === today ? C.ink : '#D9BE00' }}>
                      <T w={edge ? 700 : 500} size={15} c={edge ? C.white : dim ? '#8B9091' : look.ink} style={st === 'booked' ? { textDecorationLine: 'line-through' } : undefined}>{dateNo(day)}</T>
                      {st === 'blocked' ? <View style={{ position: 'absolute', bottom: 4 }}><Icon name="lock" size={10} color="#6E7273" /></View> : null}
                    </Tap>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }}>
        {[['Free', C.white, null], ['Booked', '#E3DED5', null], [owner ? 'You blocked' : 'Not lent', '#E3DED5', 'lock']].map(([t, bg, ic]) => <Row key={t} gap={6}><View style={{ width: 18, height: 18, borderRadius: 6, backgroundColor: bg!, borderWidth: 1, borderColor: '#CFCAC1', alignItems: 'center', justifyContent: 'center' }}>{ic ? <Icon name="lock" size={10} color="#6E7273" /> : t === 'Booked' ? <View style={{ width: 10, height: 1.5, backgroundColor: '#6E7273' }} /> : null}</View><T size={13} c={C.soft}>{t!}</T></Row>)}
      </View>
    </View>
  );
}
/** One tap starts a range, the next one ends it. A tap outside the reach starts again. */
export function useRange(initial: [number | null, number | null], check: (from: number, to: number) => string | null) {
  const [range, set] = useState(initial); const [from, to] = range;
  const pick = (day: number) => set(from === null || to !== null || day < from || check(from, day) ? [day, null] : [from, day]);
  return { from, to, pick, clear: () => set([null, null]), set };
}

/** Shown to people whose flat is not verified yet. */
export const Unverified = () => (
  <Card style={{ backgroundColor: C.amberBg }}><Row style={{ alignItems: 'flex-start' }}><Icon name="shield-account-outline" size={26} color={C.amberInk} /><View style={{ flex: 1, gap: 4 }}><T w={600} size={15}>Your flat is being verified</T><T c={C.amberInk}>The society office usually checks within a day. You can look around now, and borrow or lend after that.</T></View></Row></Card>
);
export function HeadIcons() {
  const s = useApp(); const { me } = useSession();
  return <><IconTap icon="bookmark-outline" label="Saved items" onPress={() => router.push('/activity?tab=saved')} /><IconTap icon="clipboard-text-clock-outline" label="My bookings" badge={todos(s, me).length} onPress={() => router.push('/activity')} /></>;
}
export const NotFound = ({ what }: { what: string }) => <Card><T w={600} size={16}>{what} not found</T><T c={C.soft}>It may have been removed.</T><Button label="Go to the library" onPress={() => router.replace('/borrow')} /></Card>;

/** One condition photo from a booking, with the owner's mark when there is one. */
export function Shot({ l, which, photo, angle, pin }: { l: Loan; which: 'out' | 'back'; photo: string; angle: Angle; pin?: { x: number; y: number } }) {
  const x = l[which].find((q) => q.angle === angle); const name = ANGLES.find((a) => a.id === angle)!.name;
  return <View><Photo photo={photo} uri={x?.uri} angle={angle} damage={x?.damage} label={`${name}, ${which === 'out' ? 'at pickup' : 'at return'}`} style={{ aspectRatio: 1, borderRadius: 12 }} />{pin ? <View style={{ position: 'absolute', left: `${pin.x * 100}%`, top: `${pin.y * 100}%`, width: 34, height: 34, marginLeft: -17, marginTop: -17, borderRadius: 17, borderWidth: 3, borderColor: '#FF3B50' }} /> : null}</View>;
}
