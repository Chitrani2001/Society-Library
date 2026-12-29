import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { borrow, rangeProblem, resident, rupees, SLOTS } from '../../../../engine/engine.ts';
import { first, NotFound } from '@/components/lib';
import { Button, C, Card, Chip, Choice, Field, Icon, Note, Page, Photo, Row, T, Tap } from '@/components/ui';
import { change, days, fmtDay, useApp, useSession } from '@/lib/store';

const Line = ({ a, b, strong }: { a: string; b: string; strong?: boolean }) => <Row style={{ justifyContent: 'space-between' }}><T size={15} w={strong ? 600 : 400}>{a}</T><T size={15} w={600}>{b}</T></Row>;

export default function Confirm() {
  const p = useLocalSearchParams<{ id: string; from: string; to: string }>(); const s = useApp(); const { me } = useSession(); const item = s.items.find((i) => i.id === p.id);
  const [gate, setGate] = useState(!!item?.gate); const [slot, setSlot] = useState(SLOTS[1]); const [pay, setPay] = useState('UPI'); const [note, setNote] = useState(''); const [ok, setOk] = useState(false); const [error, setError] = useState('');
  const from = Number(p.from); const to = Number(p.to);
  if (!item || !from || !to) return <Page title="Confirm" back="/borrow"><NotFound what="Booking" /></Page>;
  const owner = resident(s, item.owner); const taken = rangeProblem(s, item, from, to); const money = rupees(item.deposit);
  const send = () => {
    try { const l = change((x) => borrow(x, me, { itemId: item.id, from, to, handover: gate ? 'gate' : 'door', slot, pay, note })); if (router.canDismiss()) router.dismissTo(`/item/${item.id}`); router.replace(`/loan/${l.id}?new=1`); } catch (e) { setError((e as Error).message); if (s.failNext) change((x) => { x.failNext = false; }); } // a refused action saves nothing, so the one-time refusal is cleared here
  };
  return (
    <Page title="Review and request" back={`/item/${item.id}/dates`} footer={
      <>{error || taken ? <Note tone="red" icon="alert-circle-outline">{taken ? 'Someone just booked these days. Pick other dates.' : error}</Note> : null}
        {taken ? <Button label="Pick other dates" onPress={() => router.replace(`/item/${item.id}/dates`)} /> : <Button disabled={!ok} label={item.instant ? `Hold ${money} and book` : `Hold ${money} and request`} onPress={send} />}</>}>
      <Card><Row><Photo photo={item.photo} style={{ width: 64, height: 64, borderRadius: 14 }} /><View style={{ flex: 1 }}><T w={600} size={16}>{item.name}</T><T c={C.soft}>{owner.name}, {owner.flat}</T></View></Row>
        <Row style={{ backgroundColor: C.pale, borderRadius: 12, padding: 12 }}><View style={{ flex: 1 }}><T size={13} c={C.soft}>Pickup</T><T w={600} size={15}>{fmtDay(from)}</T></View><View style={{ alignItems: 'center' }}><T size={12} c={C.soft}>{days(to - from + 1)}</T><Icon name="arrow-right" size={20} color={C.ink} /></View><View style={{ flex: 1, alignItems: 'flex-end' }}><T size={13} c={C.soft}>Return by 9 PM</T><T w={600} size={15}>{fmtDay(to)}</T></View></Row></Card>
      <Card><T head w={600} size={16}>How will you collect it?</T>
        <Choice icon="boom-gate-outline" title="At the main gate" text={item.gate ? 'The guard holds it. Go whenever you like.' : `${first(s, item.owner)} hands this item over in person`} disabled={!item.gate} on={gate} onPress={() => setGate(true)} />
        <Choice icon="door-open" title={`From flat ${owner.flat}`} text={`Meet ${first(s, item.owner)} and check it together`} on={!gate} onPress={() => setGate(false)} />
        <T w={600}>Pickup time</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>{SLOTS.map((x) => <Chip key={x} label={x} on={slot === x} onPress={() => setSlot(x)} />)}</View></Card>
      <Card><T head w={600} size={16}>Deposit</T><Line a="Borrowing" b="Free" /><Line a={`Held now on ${pay}`} b={money} /><View style={{ height: 1, backgroundColor: C.line }} /><Line strong a="You pay today" b="₹0" />
        <Note icon="lock-outline">{money} stays in your account but is blocked. It is released once {first(s, item.owner)} checks the item.</Note>
        <Row>{(['UPI', 'Credit card'] as const).map((x) => <View key={x} style={{ flex: 1 }}><Choice title={x} on={pay === x} onPress={() => { setPay(x); setError(''); }} /></View>)}</Row></Card>
      <Card><Field label={`Message for ${first(s, item.owner)} (optional)`} value={note} onChangeText={setNote} maxLength={120} placeholder="What will you use it for?" />
        <Tap role="checkbox" selected={ok} label="I agree to the borrowing rules" onPress={() => setOk(!ok)} style={{ minHeight: 48, justifyContent: 'center' }}><Row style={{ alignItems: 'flex-start' }}><Icon name={ok ? 'checkbox-marked' : 'checkbox-blank-outline'} size={25} color={C.ink} /><T style={{ flex: 1, paddingTop: 2 }}>I will return it on time and in the same condition. If I damage it, part of the deposit can be used.</T></Row></Tap></Card>
    </Page>
  );
}
