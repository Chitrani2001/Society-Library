import { router, type Href } from 'expo-router';
import { Platform, View } from 'react-native';
import { SOCIETY } from '../../engine/data.ts';
import { C, Icon, Page, Row, shadow, T, Tap, type IconName } from '@/components/ui';
import { useSession } from '@/lib/store';

const ROLES: { icon: IconName; name: string; text: string; to: Href; me?: string }[] = [
  { icon: 'account-search-outline', name: 'Borrower', text: 'Kiran, H-102. Finds and borrows', to: '/home', me: 'kiran' }, { icon: 'hand-heart-outline', name: 'Owner', text: 'Meera, B-704. Lends and checks returns', to: '/home', me: 'meera' },
  { icon: 'shield-home-outline', name: 'Gate guard', text: 'Suresh. Keeps items for neighbours', to: '/guard' }, { icon: 'gavel', name: 'Committee', text: 'Farida. Decides when neighbours disagree', to: '/committee' }, { icon: 'account-clock-outline', name: 'New resident', text: 'Rohan, C-305. Not verified yet', to: '/home', me: 'rohan' },
];
export default function Launcher() {
  const { setMe } = useSession();
  return (
    <Page title="Society Library" glow header={<View />}>
      <View style={{ paddingVertical: 22, gap: 8 }}><View style={{ width: 58, height: 58, borderRadius: 18, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon name="hand-heart-outline" size={33} color={C.ink} /></View><T head w={700} size={31} c={C.ink}>Society Library</T><T size={17} c={C.ink}>Borrow a drill from flat B-704, not from a stranger. A new section for Mygate, set in {SOCIETY.name}.</T></View>
      {Platform.OS === 'web' ? <Tap role="link" label="See all four together" onPress={() => router.push('/stage')} style={[{ backgroundColor: C.ink, borderRadius: 20, padding: 18 }, shadow]}><Row gap={14}><Icon name="cellphone-link" size={32} color={C.yellow} /><View style={{ flex: 1 }}><T w={700} size={18} c={C.white}>See all four together</T><T c="#C5CFD0">Two short stories on one screen. Best on a laptop</T></View><Icon name="chevron-right" size={24} color={C.white} /></Row></Tap> : null}
      {ROLES.map((r) => <Tap key={r.name} role="link" label={r.name} onPress={() => { if (r.me) setMe(r.me); router.push(r.to); }} style={[{ backgroundColor: C.white, borderRadius: 18, padding: 14 }, shadow]}><Row gap={14}><View style={{ width: 50, height: 50, borderRadius: 15, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }}><Icon name={r.icon} size={27} color={C.ink} /></View><View style={{ flex: 1 }}><T w={600} size={16}>{r.name}</T><T c={C.soft}>{r.text}</T></View><Icon name="chevron-right" size={22} color={C.ink} /></Row></Tap>)}
      <Row style={{ justifyContent: 'center' }}><Tap role="link" label="Time and events" onPress={() => router.push('/events')} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 10 }}><Row gap={6}><Icon name="clock-fast" size={20} color={C.ink} /><T w={600} c={C.ink}>Time and events</T></Row></Tap><Tap role="link" label="Design notes" onPress={() => router.push('/design')} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 10 }}><Row gap={6}><Icon name="lightbulb-outline" size={20} color={C.ink} /><T w={600} c={C.ink}>Design notes</T></Row></Tap></Row>
      <T size={13} c={C.soft} style={{ textAlign: 'center' }}>Sample people, items and payments. Made as a design concept, not by Mygate.</T>
    </Page>
  );
}
