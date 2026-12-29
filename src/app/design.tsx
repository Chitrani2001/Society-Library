import { View } from 'react-native';
import { C, Card, Icon, Page, Row, T, type IconName } from '@/components/ui';

const LINKS: { icon: IconName; here: string; bus: string; why: string }[] = [
  { icon: 'tune-variant', here: 'Filter sheet with a live count', bus: 'Bus list filters', why: 'The button says “Show 7 items”, so nobody lands on an empty list. If nothing matches, it names the one filter to drop.' },
  { icon: 'calendar-range', here: 'Date range with booked days', bus: 'Journey date and seat map', why: 'After the first tap, days that cannot work fade out. The error is prevented, not explained.' },
  { icon: 'lock-outline', here: 'Deposit held, ₹0 paid', bus: 'Fare summary and refunds', why: 'What is held and what is paid are on separate lines, next to when the money comes back.' },
  { icon: 'camera-outline', here: 'Four guided photos', bus: 'Boarding and ticket check', why: 'At return, the pickup photo shows faintly over the camera. Both sets line up, so they can be compared.' },
  { icon: 'clock-alert-outline', here: 'Late item warns the next person', bus: 'Delayed bus and rebooking', why: 'The next borrower hears early, keeps the booking, and sees similar items free on the same dates.' },
  { icon: 'gavel', here: 'Agree, or let the committee decide', bus: 'Cancellation and support', why: 'Every step has a time limit and a safe default, so silence never traps anyone’s money.' },
];
const CHOICES = [['No late fee', 'Borrowing is free, so a fine would feel like rent. Being late pauses borrowing, lowers the on-time score, and after 3 days the owner can ask for the deposit.'], ['The guard never judges', 'The guard only matches a code. Photos and people settle the condition.'], ['Silence helps the borrower', 'If the owner does not check a return within 24 hours, the deposit is released. It is 48 hours when the item is at the gate.']];
export default function Design() {
  return (
    <Page title="Design notes" back="/">
      <Card><T head w={700} size={21}>Same decisions as booking a bus</T><T size={15}>Choosing from limited stock, on a date, with money at stake. This is what each screen has in common with bus booking.</T></Card>
      {LINKS.map((l) => <Card key={l.here}><Row style={{ alignItems: 'flex-start' }}><View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon name={l.icon} size={24} color={C.ink} /></View><View style={{ flex: 1 }}><T w={600} size={16}>{l.here}</T><T size={13} c={C.blueInk} w={600}>On a bus app: {l.bus.toLowerCase()}</T></View></Row><T>{l.why}</T></Card>)}
      <T head w={600} size={18}>Choices worth asking about</T>
      {CHOICES.map(([a, b]) => <Card key={a} style={{ gap: 4 }}><T w={600} size={16}>{a}</T><T>{b}</T></Card>)}
    </Page>
  );
}
