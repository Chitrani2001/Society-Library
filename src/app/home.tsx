import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SOCIETY } from '../../engine/data.ts';
import { resident } from '../../engine/engine.ts';
import { LoanCard, todos } from '@/components/lib';
import { Avatar, C, Card, Icon, IconTap, Page, Person, Photo, Pill, Row, shadow, Sheet, T, Tap, useToast, type IconName } from '@/components/ui';
import { frame, useApp, useSession } from '@/lib/store';

const TILES: { icon: IconName; name: string; on?: boolean }[] = [{ icon: 'hand-heart-outline', name: 'Borrow & Lend', on: true }, { icon: 'calendar-check-outline', name: 'Home Planner' }, { icon: 'receipt-text-outline', name: 'Helpdesk' }, { icon: 'car-outline', name: 'Rent a Parking' }, { icon: 'credit-card-outline', name: 'Payments' }, { icon: 'card-account-phone-outline', name: 'Directory' }];

const Post = ({ name, flat, color, text, reply, item }: { name: string; flat: string; color: string; text: string; reply: string; item: string }) => (
  <Card style={{ borderRadius: 22 }}>
    <Row><Avatar who={{ name, color }} /><View style={{ flex: 1 }}><T w={600} size={15}>{name}</T><T size={13} c={C.soft}>{flat} · 1 hr</T></View><Icon name="lock-outline" size={16} color={C.soft} /></Row>
    <T size={15}>{text}</T>
    <View style={{ gap: 2 }}><T size={13} c={C.soft} w={600}>Meera Iyer</T><T>{reply}</T></View>
    <Tap role="link" label="Aluminium stepladder" onPress={() => router.push(`/item/${item}`)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 8 }}><Row><Photo photo={item} style={{ width: 48, height: 48, borderRadius: 10 }} /><View style={{ flex: 1 }}><T w={600}>Aluminium stepladder</T><T size={13} c={C.soft}>Free to borrow</T></View><Icon name="chevron-right" size={22} color={C.ink} /></Row></Tap>
  </Card>
);

export default function Home() {
  const s = useApp(); const { me, setMe } = useSession(); const toast = useToast(); const [who, setWho] = useState(false); const [plus, setPlus] = useState(false);
  const r = resident(s, me); const waiting = todos(s, me); const unread = s.alerts.filter((a) => a.to === me && !a.read).length;
  const other = (n: string) => () => toast(`${n} is a Mygate feature. This concept covers Borrow & Lend`);
  return (
    <View style={{ flex: 1 }}>
      <Page title="Home" header={
        <Row gap={0} style={{ paddingLeft: 16, paddingRight: 8, minHeight: 54 }}>
          <Tap label={`Flat ${r.flat}. Change resident`} onPress={() => (frame ? undefined : setWho(true))} style={{ minHeight: 44, justifyContent: 'center' }}><Row gap={4}><T w={700} size={17}>{r.flat.replace('-', ' ')}</T><Icon name="chevron-down" size={20} color={C.ink} /></Row></Tap>
          <View style={{ flex: 1 }} /><IconTap icon="magnify" label="Search items" onPress={() => router.push('/browse')} /><IconTap icon="bell-outline" label="Updates" badge={unread} onPress={() => router.push('/alerts')} /><IconTap icon="chat-processing-outline" label="Chats" onPress={other('Chat')} />
          <Tap label="Your bookings" onPress={() => router.push('/activity')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Avatar who={r} size={32} /></Tap>
        </Row>}>
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, gap: 0 }}>
          {([['account-outline', 'Pre-approve'], ['truck-outline', 'Delivery'], ['tools', 'Visiting Help'], ['account-tie-woman', 'Daily Help'], ['chevron-right', 'View All']] as [IconName, string][]).map(([icon, n]) => (
            <Tap key={n} label={n} onPress={other(n)} style={{ width: '19%', alignItems: 'center', gap: 5 }}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: n === 'View All' ? C.blue : C.tile, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={22} color={C.ink} /></View><T size={12} style={{ textAlign: 'center' }}>{n}</T></Tap>
          ))}
        </Card>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 14, paddingBottom: 6 }}>
          {TILES.map((t) => (
            <Tap key={t.name} label={t.name} onPress={t.on ? () => router.push('/borrow') : other(t.name)} style={{ width: 70, alignItems: 'center', gap: 6 }}>
              <View style={[{ width: 66, height: 66, borderRadius: 18, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, shadow]}>{t.on ? <View style={{ position: 'absolute', top: 0, backgroundColor: C.yellow, paddingHorizontal: 8, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 }}><T w={700} size={11} c={C.ink}>NEW</T></View> : null}<Icon name={t.icon} size={29} color={C.ink} style={t.on ? { marginTop: 8 } : undefined} /></View>
              <T size={12} w={t.on ? 600 : 400} style={{ textAlign: 'center' }}>{t.name}</T>
            </Tap>
          ))}
        </ScrollView>
        {waiting.length ? <LoanCard loan={waiting[0]} /> : null}
        <Card style={{ borderRadius: 22, padding: 0, gap: 0, overflow: 'hidden' }}>
          <Row style={{ padding: 16 }}><View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#FFF0A0', alignItems: 'center', justifyContent: 'center' }}><Icon name="clipboard-text-outline" size={24} color={C.ink} /></View><View style={{ flex: 1 }}><T w={600} size={15}>Notice</T><T size={13} c={C.soft}>Society office · 2 hr</T></View></Row>
          <View style={{ height: 2, backgroundColor: C.yellow }} />
          <View style={{ padding: 16, gap: 8 }}><T w={600} size={15}>The {SOCIETY.name} library is open</T><T>Borrow drills, ladders, tents and games from your neighbours for free. The deposit is only held, and comes back when the item does.</T><Tap role="link" label="Open the library" onPress={() => router.push('/borrow')} style={{ minHeight: 44, justifyContent: 'center' }}><T w={600} c={C.ink}>Open the library ›</T></Tap></View>
        </Card>
        <Post name="Nikhil Bose" flat="E-206" color="#CDE8CF" text="Does anyone have a ladder? I need to change a fan this week." reply="Mine is in the library. Book it for the day you need." item="ladder" />
      </Page>
      <Tap label="Create" onPress={() => setPlus(true)} style={[{ position: 'absolute', right: 18, bottom: 26, width: 58, height: 58, borderRadius: 29, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }, shadow]}><Icon name="plus" size={30} color={C.ink} /></Tap>
      <Sheet open={plus} close={() => setPlus(false)} title="Create post">
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {([['hand-heart-outline', 'Lend an item'], ['text-box-outline', 'Create Post'], ['poll', 'Start Poll'], ['tag-outline', 'Sell or Giveaway'], ['calendar-star', 'Host Event']] as [IconName, string][]).map(([icon, n], i) => <Tap key={n} label={n} onPress={() => { setPlus(false); if (i === 0) router.push('/lend'); else other(n)(); }} style={{ width: '19%', alignItems: 'center', gap: 6 }}><View style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: i ? C.tile : C.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={25} color={C.ink} /></View><T size={12} style={{ textAlign: 'center' }}>{n}</T></Tap>)}
        </Row>
      </Sheet>
      <Sheet open={who} close={() => setWho(false)} title="View as">
        {s.residents.map((x) => <Tap key={x.id} role="radio" selected={x.id === me} label={`${x.name}, ${x.flat}`} onPress={() => { setMe(x.id); setWho(false); }}><Person who={x} extra={x.verified ? `${s.items.filter((i) => i.owner === x.id).length} items` : 'Not verified yet'} right={x.id === me ? <Icon name="check" size={24} color={C.green} /> : x.verified ? undefined : <Pill tone="amber">New</Pill>} /></Tap>)}
      </Sheet>
    </View>
  );
}
