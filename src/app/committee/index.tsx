import { router } from 'expo-router';
import { View } from 'react-native';
import { COMMITTEE, SOCIETY } from '../../../engine/data.ts';
import { getItem, isLate, OPEN, resident, rupees } from '../../../engine/engine.ts';
import { Avatar, C, Card, Empty, Icon, Page, Photo, Pill, Row, shadow, T, Tap } from '@/components/ui';
import { fmtDay, useApp } from '@/lib/store';

export default function Committee() {
  const s = useApp(); const cases = s.loans.filter((l) => l.status === 'PROBLEM' && l.problem?.stage === 'committee'); const decided = s.loans.filter((l) => l.verdict); const late = s.loans.filter((l) => isLate(s, l));
  const facts = [[s.loans.filter((l) => OPEN.includes(l.status)).length, 'open bookings'], [s.items.filter((i) => !i.paused).length, 'items to share'], [late.length, 'late now']] as const;
  return (
    <Page title="Committee" header={<Row style={{ paddingHorizontal: 16, minHeight: 64 }}><Avatar who={{ name: COMMITTEE.name, color: C.blue }} size={42} /><View style={{ flex: 1 }}><Row gap={6}><T head w={700} size={18}>{COMMITTEE.name}</T><Pill tone="blue">Admin</Pill></Row><T size={13} c={C.soft}>{COMMITTEE.post} · {SOCIETY.name}</T></View></Row>}>
      <Card style={{ flexDirection: 'row' }}>{facts.map(([n, t]) => <View key={t} style={{ flex: 1, alignItems: 'center' }}><T w={700} size={24} c={t === 'late now' && n ? C.red : C.text}>{n}</T><T size={13} c={C.soft}>{t}</T></View>)}</Card>
      <T head w={600} size={17}>Needs a decision</T>
      {cases.map((l) => <Tap key={l.id} role="link" label={`Case: ${getItem(s, l.itemId).name}`} onPress={() => router.push(`/committee/${l.id}`)} style={[{ backgroundColor: C.white, borderRadius: 18, padding: 12 }, shadow]}><Row gap={12}><Photo photo={getItem(s, l.itemId).photo} style={{ width: 72, height: 72, borderRadius: 14 }} /><View style={{ flex: 1, gap: 3 }}><Pill tone="amber">{`${rupees(l.problem!.amount)} asked`}</Pill><T w={600} size={15}>{getItem(s, l.itemId).name}</T><T size={13} c={C.soft}>{resident(s, l.owner).name} and {resident(s, l.borrower).name}</T></View><Icon name="chevron-right" size={22} color={C.ink} /></Row></Tap>)}
      {cases.length ? null : <Empty icon="gavel" title="No open cases" text="Neighbours are sorting things out themselves." />}
      {decided.length ? <><T head w={600} size={17}>Decided</T>{decided.map((l) => <Card key={l.id}><Row style={{ justifyContent: 'space-between' }}><T w={600} size={15}>{getItem(s, l.itemId).name}</T><T w={600}>{rupees(l.verdict!.amount)}</T></Row><T>{l.verdict!.reason}</T><T size={13} c={C.soft}>{resident(s, l.owner).name} and {resident(s, l.borrower).name}</T></Card>)}</> : null}
      {late.length ? <><T head w={600} size={17}>Late now</T>{late.map((l) => <Card key={l.id}><Row><Photo photo={getItem(s, l.itemId).photo} style={{ width: 48, height: 48, borderRadius: 12 }} /><View style={{ flex: 1 }}><T w={600}>{getItem(s, l.itemId).name}</T><T size={13} c={C.soft}>{resident(s, l.borrower).name}, due {fmtDay(l.to)}</T></View></Row></Card>)}</> : null}
    </Page>
  );
}
