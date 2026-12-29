import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { dayOf, dayState, isLate, nextFree, rangeProblem, resident, rupees, save, similar, walk, walkText } from '../../../../engine/engine.ts';
import { first, ItemCard, NotFound, Unverified } from '@/components/lib';
import { Button, C, Card, Icon, IconTap, Note, Page, Person, Photo, Pill, Row, Stars, T, Tap, Title, useAct, type IconName } from '@/components/ui';
import { dateNo, days, fmtDay, fmtRange, useApp, useSession, weekday } from '@/lib/store';

export default function ItemPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const s = useApp(); const { me, filters } = useSession(); const act = useAct();
  const item = s.items.find((i) => i.id === id);
  if (!item) return <Page title="Item" back="/borrow"><NotFound what="Item" /></Page>;
  const owner = resident(s, item.owner); const mine = item.owner === me; const today = dayOf(s.now); const free = nextFree(s, item); const saved = s.saved[me]?.includes(item.id); const verified = resident(s, me).verified;
  const { from, to } = filters; const chosen = from !== null && !rangeProblem(s, item, from, to ?? from) ? { from, to: to ?? from } : null; const lateMine = s.loans.find((l) => l.borrower === me && isLate(s, l)); const others = similar(s, me, item);
  const open = () => router.push(`/item/${item.id}/dates${chosen ? `?from=${chosen.from}&to=${chosen.to}` : ''}`);
  const facts: [IconName, string, string][] = [['calendar-range', 'Lent for', `Up to ${days(item.maxDays)}`], ['star-check-outline', 'Condition', item.condition], ['swap-horizontal', 'Borrowed', item.loans ? `${item.loans} times` : 'New listing']];
  const footer = mine ? <Button label="Manage this item" onPress={() => router.push(`/my-item/${item.id}`)} /> : (
    <Row><View style={{ flex: 1 }}><T w={700} size={17} c={C.ink}>Free</T><T size={13} c={C.soft}>{rupees(item.deposit)} held, then released</T></View>
      <Button style={{ flex: 1.2 }} disabled={!verified || item.paused || !free || !!lateMine} label={item.paused ? 'Not available' : !free ? 'Fully booked' : chosen ? `Book ${fmtRange(chosen.from, chosen.to).replace(/ to .*/, chosen.to > chosen.from ? ` + ${days(chosen.to - chosen.from)}` : '')}` : 'Choose dates'} onPress={open} /></Row>);
  return (
    <Page title="Item" back="/borrow" right={mine ? undefined : <IconTap icon={saved ? 'bookmark' : 'bookmark-outline'} label={saved ? 'Unsave' : 'Save'} onPress={() => act((x) => save(x, me, item.id), saved ? 'Removed from saved' : 'Saved')} />} footer={footer}>
      <Photo photo={item.photo} label={item.name} style={{ aspectRatio: 1.15, borderRadius: 22 }} />
      <View style={{ gap: 6 }}><Row gap={6}>{item.instant ? <Pill tone="yellow" icon="lightning-bolt">Instant approval</Pill> : null}{item.gate ? <Pill tone="blue" icon="boom-gate-outline">Gate pickup</Pill> : <Pill>Pickup at flat only</Pill>}</Row><T head w={700} size={23}>{item.name}</T><T size={15}>{item.about}</T></View>
      {!verified && !mine ? <Unverified /> : null}
      {lateMine ? <Tap label="Open your late booking" onPress={() => router.push(`/loan/${lateMine.id}`)}><Note tone="red" icon="clock-alert-outline">Return your late item first. Then you can borrow again. Tap to open it.</Note></Tap> : null}
      <Card style={{ flexDirection: 'row', gap: 8 }}>{facts.map(([icon, a, b]) => <View key={a} style={{ flex: 1, alignItems: 'center', gap: 3 }}><Icon name={icon} size={24} color={C.ink} /><T size={12} c={C.soft}>{a}</T><T w={600} size={14} style={{ textAlign: 'center' }}>{b}</T></View>)}</Card>
      <Card><Title action="All dates" onPress={open}>{free === today ? 'Free today' : free ? `Free from ${fmtDay(free)}` : 'Fully booked'}</Title>
        <Row gap={4}>{Array.from({ length: 7 }, (_, i) => today + i).map((d) => { const ok = dayState(s, item, d) === 'free'; return <View key={d} accessible accessibilityLabel={`${fmtDay(d)}, ${ok ? 'free' : 'not free'}`} style={{ flex: 1, borderRadius: 12, paddingVertical: 8, alignItems: 'center', backgroundColor: ok ? C.greenBg : '#E3DED5' }}><T size={12} c={ok ? '#136628' : '#5F6364'}>{'SMTWTFS'[weekday(d)]}</T><T w={600} size={16} c={ok ? '#136628' : '#5F6364'} style={ok ? undefined : { textDecorationLine: 'line-through' }}>{dateNo(d)}</T></View>; })}</Row></Card>
      <Card><Person who={owner} extra={mine ? 'You' : walkText(walk(s, me, item.owner))} right={<Stars n={item.rating} />} /><Row style={{ justifyContent: 'space-around', backgroundColor: C.pale, borderRadius: 12, padding: 10 }}>{[[`${owner.lent}`, 'items lent'], [`${owner.onTime}%`, 'returns on time'], [`${owner.since}`, 'resident since']].map(([a, b]) => <View key={b} style={{ alignItems: 'center' }}><T w={600} size={16}>{a}</T><T size={12} c={C.soft}>{b}</T></View>)}</Row></Card>
      <Card><T head w={600} size={16}>What you get</T>{item.parts.map((p) => <Row key={p}><Icon name="check" size={20} color={C.green} /><T size={15}>{p}</T></Row>)}</Card>
      <Card><T head w={600} size={16}>How the deposit works</T>{[['1', `${rupees(item.deposit)} is held when you ask. It stays in your account.`], ['2', `${mine ? 'You' : first(s, item.owner)} and the borrower check the same four photos.`], ['3', 'All good? The hold is released in full.']].map(([n, t]) => <Row key={n} style={{ alignItems: 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }}><T w={700} size={13} c={C.ink}>{n}</T></View><T style={{ flex: 1, paddingTop: 2 }}>{t}</T></Row>)}</Card>
      {others.length && !mine ? <View style={{ gap: 8 }}><Title>Similar items</Title><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>{others.map((i) => <ItemCard key={i.id} item={i} wide />)}</ScrollView></View> : null}
    </Page>
  );
}
