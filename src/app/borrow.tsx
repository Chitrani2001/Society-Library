import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { CATEGORIES, SOCIETY } from '../../engine/data.ts';
import { browse, dayOf, NO_FILTERS, resident, walk } from '../../engine/engine.ts';
import type { Filters, Item } from '../../engine/types.ts';
import { HeadIcons, ItemCard, LoanCard, todos, Unverified } from '@/components/lib';
import { C, Card, Icon, Page, Row, shadow, T, Tap, Title, type IconName } from '@/components/ui';
import { dateNo, fmtShort, useApp, useSession, weekday } from '@/lib/store';

const When = ({ title, text, onPress }: { title: string; text: string; onPress: () => void }) => <Tap label={`${title}, ${text}`} onPress={onPress} style={{ flex: 1, minHeight: 60, borderRadius: 14, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', padding: 6 }}><T w={600} size={14} style={{ textAlign: 'center' }}>{title}</T><T size={12} c={C.soft} style={{ textAlign: 'center' }}>{text}</T></Tap>;

const Shelf = ({ title, items, onPress }: { title: string; items: Item[]; onPress: () => void }) => items.length ? <View style={{ gap: 8 }}><Title action="See all" onPress={onPress}>{title}</Title><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>{items.map((i) => <ItemCard key={i.id} item={i} wide />)}</ScrollView></View> : null;

export default function Library() {
  const s = useApp(); const { me, setFilters } = useSession(); const today = dayOf(s.now); const r = resident(s, me); const waiting = todos(s, me);
  const go = (f: Partial<Filters> = {}) => { setFilters({ ...NO_FILTERS, ...f }); router.push('/browse'); };
  const sat = today + ((6 - weekday(today) + 7) % 7); const near = browse(s, me, NO_FILTERS).filter((i) => walk(s, me, i.owner) <= 3).slice(0, 6); const top = browse(s, me, { ...NO_FILTERS, sort: 'rating' }).slice(0, 6);
  return (
    <Page title="Borrow & Lend" back="/home" glow right={<HeadIcons />}>
      <Row><T size={14} style={{ flex: 1 }}>Have something your neighbours could use?</T><Tap label="Lend an item" onPress={() => router.push('/lend')} style={[{ backgroundColor: C.yellow, borderRadius: 12, minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' }, shadow]}><Row gap={4}><Icon name="plus" size={18} color={C.ink} /><T w={600} c={C.ink}>Lend an item</T></Row></Tap></Row>
      <Tap role="link" label="Search items" onPress={() => go()} style={[{ backgroundColor: C.white, borderRadius: 14, minHeight: 50, paddingHorizontal: 14, justifyContent: 'center' }, shadow]}><Row><Icon name="magnify" size={23} color={C.ink} /><T size={15} c={C.soft}>What do you need?</T></Row></Tap>
      {r.verified ? null : <Unverified />}
      {waiting.length ? <View style={{ gap: 10 }}><Title action={waiting.length > 1 ? `All ${waiting.length}` : undefined} onPress={() => router.push('/activity')}>Needs you</Title><LoanCard loan={waiting[0]} /></View> : null}
      <Card style={{ gap: 10 }}><T head w={600} size={16}>When do you need it?</T><Row gap={8}><When title="Today" text={fmtShort(today)} onPress={() => go({ from: today, to: today })} /><When title="Weekend" text={dateNo(sat + 1) > 1 ? `${dateNo(sat)} to ${fmtShort(sat + 1)}` : `${fmtShort(sat)} to ${fmtShort(sat + 1)}`} onPress={() => go({ from: sat, to: sat + 1 })} /><When title="Pick dates" text="Up to 14 days" onPress={() => { setFilters(NO_FILTERS); router.push('/browse?open=dates'); }} /></Row></Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
        {CATEGORIES.map((c) => <Tap key={c.id} role="link" label={c.name} onPress={() => go({ categories: [c.id] })} style={{ width: '25%', alignItems: 'center', gap: 6 }}><View style={[{ width: 62, height: 62, borderRadius: 18, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }, shadow]}><Icon name={c.icon as IconName} size={29} color={C.ink} /></View><T size={13}>{c.name}</T></Tap>)}
      </View>
      <Shelf title="A short walk away" items={near} onPress={() => go({ walk: 3 })} />
      <Shelf title="Loved by neighbours" items={top} onPress={() => go({ sort: 'rating' })} />
      <Card>
        <T head w={600} size={16}>Why it is safe</T>
        {([['shield-home-outline', `Only verified residents of ${SOCIETY.name}`], ['lock-outline', 'The deposit is held, not charged, and released after return'], ['camera-outline', 'Four photos at pickup, the same four at return'], ['gavel', 'Your committee decides if you disagree']] as [IconName, string][]).map(([i, t]) => <Row key={t}><Icon name={i} size={22} color={C.ink} /><T style={{ flex: 1 }}>{t}</T></Row>)}
      </Card>
    </Page>
  );
}
