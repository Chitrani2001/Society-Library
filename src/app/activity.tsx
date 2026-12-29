import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { needs, OPEN } from '../../engine/engine.ts';
import { Grid, LoanCard } from '@/components/lib';
import { Button, C, Empty, Icon, Page, Photo, Pill, Row, shadow, T, Tap } from '@/components/ui';
import { useApp, useSession } from '@/lib/store';

const TABS = [['borrowing', 'Borrowing'], ['lending', 'Lending'], ['items', 'My items'], ['saved', 'Saved']] as const;
export default function Activity() {
  const s = useApp(); const { me } = useSession(); const p = useLocalSearchParams<{ tab?: string }>(); const [tab, setTab] = useState(p.tab ?? (s.loans.some((l) => l.owner === me && needs(s, l, me)) && !s.loans.some((l) => l.borrower === me && needs(s, l, me)) ? 'lending' : 'borrowing'));
  const loans = s.loans.filter((l) => (tab === 'borrowing' ? l.borrower : l.owner) === me); const open = loans.filter((l) => OPEN.includes(l.status)).sort((a, b) => Number(!!needs(s, b, me)) - Number(!!needs(s, a, me)) || a.from - b.from); const past = loans.filter((l) => !OPEN.includes(l.status));
  const items = s.items.filter((i) => i.owner === me); const saved = s.items.filter((i) => s.saved[me]?.includes(i.id));
  return (
    <Page title="My library" back="/borrow">
      <Row gap={0} style={{ backgroundColor: '#DAD5CB', borderRadius: 14, padding: 4 }}>{TABS.map(([v, t]) => { const n = v === 'borrowing' || v === 'lending' ? s.loans.filter((l) => (v === 'borrowing' ? l.borrower : l.owner) === me && needs(s, l, me)).length : 0; return <Tap key={v} role="tab" label={n ? `${t}, ${n} need you` : t} selected={tab === v} onPress={() => setTab(v)} style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === v ? C.white : 'transparent' }}><Row gap={4}><T w={tab === v ? 600 : 500} size={13} c={C.ink}>{t}</T>{n ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#D5293D' }} /> : null}</Row></Tap>; })}</Row>
      {tab === 'items' ? <>{items.map((i) => { const now = s.loans.find((l) => l.itemId === i.id && ['ON_LOAN', 'RETURN_GATE'].includes(l.status)); return <Tap key={i.id} role="link" label={`Manage ${i.name}`} onPress={() => router.push(`/my-item/${i.id}`)} style={[{ backgroundColor: C.white, borderRadius: 18, padding: 12 }, shadow]}><Row gap={12}><Photo photo={i.photo} style={{ width: 64, height: 64, borderRadius: 14 }} /><View style={{ flex: 1, gap: 3 }}><T w={600} size={15}>{i.name}</T>{i.paused ? <Pill>Paused</Pill> : now ? <Pill tone="blue">Out on loan</Pill> : <Pill tone="green">With you</Pill>}</View><Icon name="chevron-right" size={22} color={C.ink} /></Row></Tap>; })}<Button icon="plus" label="Lend an item" onPress={() => router.push('/lend')} /></>
        : tab === 'saved' ? (saved.length ? <Grid items={saved} /> : <Empty icon="bookmark-outline" title="Nothing saved" text="Tap the bookmark on any item to keep it here." />)
          : <>{open.map((l) => <LoanCard key={l.id} loan={l} />)}{open.length ? null : <Empty icon={tab === 'borrowing' ? 'hand-heart-outline' : 'handshake-outline'} title={tab === 'borrowing' ? 'Nothing borrowed right now' : 'Nothing lent right now'} text={tab === 'borrowing' ? 'Find what you need from a neighbour.' : 'Requests from neighbours show up here.'}><Button label={tab === 'borrowing' ? 'Browse items' : 'Lend an item'} onPress={() => router.push(tab === 'borrowing' ? '/browse' : '/lend')} /></Empty>}
            {past.length ? <><T head w={600} size={16} style={{ marginTop: 6 }}>Earlier</T>{past.map((l) => <LoanCard key={l.id} loan={l} />)}</> : null}</>}
    </Page>
  );
}
