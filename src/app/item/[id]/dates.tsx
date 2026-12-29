import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { rangeProblem } from '../../../../engine/engine.ts';
import { Calendar, NotFound, useRange } from '@/components/lib';
import { Button, C, Card, Page, Photo, Row, T } from '@/components/ui';
import { days, fmtDay, useApp } from '@/lib/store';

const Side = ({ label, day }: { label: string; day: number | null }) => <View style={{ flex: 1 }}><T size={13} c={C.soft}>{label}</T><T w={600} size={16} c={day === null ? '#6E7273' : C.text}>{day === null ? 'Tap a day' : fmtDay(day)}</T></View>;

export default function Dates() {
  const p = useLocalSearchParams<{ id: string; from?: string; to?: string }>(); const s = useApp(); const item = s.items.find((i) => i.id === p.id);
  const { from, to, pick, clear } = useRange([p.from ? Number(p.from) : null, p.to ? Number(p.to) : null], (a, b) => (item ? rangeProblem(s, item, a, b) : null));
  if (!item) return <Page title="Dates" back="/borrow"><NotFound what="Item" /></Page>;
  const end = to ?? from; const bad = from !== null ? rangeProblem(s, item, from, end!) : null;
  return (
    <Page title="Choose dates" back={`/item/${item.id}`} right={from !== null ? <Button kind="plain" label="Clear" onPress={clear} /> : undefined} footer={
      <><Row><Side label="Pickup" day={from} /><T c={C.soft} size={18}>→</T><Side label="Return by 9 PM" day={to ?? null} /></Row>
        <Button disabled={from === null || !!bad} label={from === null ? 'Choose a pickup day' : bad ?? `Continue with ${days(end! - from + 1)}`} onPress={() => router.push(`/item/${item.id}/confirm?from=${from}&to=${end}`)} />
        {from !== null && to === null ? <T size={13} c={C.soft} style={{ textAlign: 'center' }}>Only need it for one day? Continue now.</T> : null}</>}>
      <Row><Photo photo={item.photo} style={{ width: 52, height: 52, borderRadius: 12 }} /><View style={{ flex: 1 }}><T w={600} size={15}>{item.name}</T><T c={C.soft}>Up to {days(item.maxDays)} at a time</T></View></Row>
      <Card><Calendar item={item} from={from} to={to} onDay={pick} /></Card>
    </Page>
  );
}
