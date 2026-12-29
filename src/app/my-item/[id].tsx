import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { OPEN, pause, rupees, toggleBlock } from '../../../engine/engine.ts';
import { Calendar, LoanCard, NotFound } from '@/components/lib';
import { Button, C, Card, Page, Photo, Row, Stars, Switch, T, useAct } from '@/components/ui';
import { useApp, useSession } from '@/lib/store';

export default function MyItem() {
  const { id } = useLocalSearchParams<{ id: string }>(); const s = useApp(); const { me } = useSession(); const act = useAct(); const item = s.items.find((i) => i.id === id && i.owner === me);
  if (!item) return <Page title="My item" back="/activity?tab=items"><NotFound what="Item" /></Page>;
  const loans = s.loans.filter((l) => l.itemId === item.id && OPEN.includes(l.status));
  return (
    <Page title="Manage item" back="/activity?tab=items">
      <Card><Row gap={12}><Photo photo={item.photo} style={{ width: 76, height: 76, borderRadius: 16 }} /><View style={{ flex: 1, gap: 2 }}><T w={600} size={17}>{item.name}</T><T c={C.soft}>{rupees(item.deposit)} deposit</T><Row gap={6}><Stars n={item.rating} /><T size={13} c={C.soft}>{item.loans ? `${item.loans} loans` : 'New listing'}</T></Row></View></Row>
        <Switch label="Available to borrow" text={item.paused ? 'Hidden from your neighbours' : 'Neighbours can ask for it'} on={!item.paused} onPress={() => act((x) => pause(x, me, item.id, !item.paused))} /></Card>
      {loans.map((l) => <LoanCard key={l.id} loan={l} />)}
      <Card><T head w={600} size={16}>Need it yourself?</T><T c={C.soft}>Tap a free day to block it. Tap again to open it.</T><Calendar owner item={item} onDay={(d) => act((x) => toggleBlock(x, me, item.id, d))} /></Card>
      <Button kind="line" label="See it as a neighbour" onPress={() => router.push(`/item/${item.id}`)} />
    </Page>
  );
}
