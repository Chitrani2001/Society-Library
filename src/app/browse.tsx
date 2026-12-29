import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { CATEGORIES } from '../../engine/data.ts';
import { activeFilters, browse, clearFilter, NO_FILTERS, relax, rupees, type FilterKey } from '../../engine/engine.ts';
import type { Filters } from '../../engine/types.ts';
import { Calendar, Grid, useRange } from '@/components/lib';
import { Button, C, Chip, Empty, Icon, IconTap, Page, goBack, Row, Sheet, Stepper, Switch, T, type IconName } from '@/components/ui';
import { days, fmtRange, useApp, useSession } from '@/lib/store';

const WALK = [[0, 'Any'], [1, 'My tower'], [3, '3 min walk'], [5, '5 min walk']] as const;
const SORT = [['near', 'Nearest first'], ['deposit', 'Lowest deposit'], ['rating', 'Best rated']] as const;
const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;
const nameOf = (f: Filters, k: FilterKey): string => ({ q: `“${f.q}”`, categories: f.categories.map((c) => CATEGORIES.find((x) => x.id === c)?.name).join(', '), dates: f.from !== null ? fmtRange(f.from, f.to ?? f.from) : '', walk: WALK.find(([v]) => v === f.walk)?.[1] ?? '', deposit: `Up to ${rupees(f.deposit)}`, conditions: f.conditions.join(', '), instant: 'Instant approval', gate: 'Gate pickup', rating: `${f.rating}+ stars` })[k];

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <View style={{ gap: 8 }}><T head w={600} size={16}>{title}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>{children}</View></View>;

export default function Browse() {
  const s = useApp(); const { me, filters: f, setFilters: set } = useSession(); const { open } = useLocalSearchParams<{ open?: string }>();
  const [sheet, setSheet] = useState<'all' | 'dates' | 'sort' | null>(open === 'dates' ? 'dates' : null);
  const [draft, setDraft] = useState(f); const [seen, setSeen] = useState(f);
  if (seen !== f) { setSeen(f); setDraft(f); }
  const list = browse(s, me, f); const on = activeFilters(f).filter((k) => k !== 'q'); const count = browse(s, me, draft).length;
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const range = useRange([f.from, f.to], (a, b) => (b - a > 13 ? 'long' : null)); const span = range.from !== null ? { from: range.from, to: range.to ?? range.from } : { from: null, to: null };
  const free = browse(s, me, { ...f, ...span }).length;
  const show = (x: typeof sheet) => { setDraft(f); if (x === 'dates') range.set([f.from, f.to]); setSheet(x); };
  return (
    <>
      <Page title="Browse" header={
        <View>
          <Row gap={2} style={{ paddingLeft: 4, paddingRight: 16 }}><IconTap icon="arrow-left" label="Back" onPress={() => goBack('/borrow')} />
            <Row style={{ flex: 1, backgroundColor: C.white, borderRadius: 14, height: 48, paddingLeft: 12 }} gap={8}><Icon name="magnify" size={22} color={C.ink} /><TextInput accessibilityLabel="Search items" value={f.q} onChangeText={(q) => set({ ...f, q })} placeholder="What do you need?" placeholderTextColor="#5C6163" style={{ flex: 1, minWidth: 0, height: 48, fontFamily: 'Archivo_400Regular', fontSize: 15, color: C.text }} />{f.q ? <IconTap icon="close" label="Clear search" onPress={() => set({ ...f, q: '' })} /> : null}</Row>
          </Row>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 6, gap: 8 }}>
            <Chip icon="tune-variant" label="Filters" count={on.length} onPress={() => show('all')} />
            <Chip icon="calendar-month-outline" label={f.from !== null ? nameOf(f, 'dates') : 'Any dates'} on={f.from !== null} onPress={() => show('dates')} />
            <Chip label="My tower" on={f.walk === 1} onPress={() => set({ ...f, walk: f.walk === 1 ? 0 : 1 })} /><Chip icon="lightning-bolt-outline" label="Instant" on={f.instant} onPress={() => set({ ...f, instant: !f.instant })} /><Chip icon="boom-gate-outline" label="Gate pickup" on={f.gate} onPress={() => set({ ...f, gate: !f.gate })} />
          </ScrollView>
        </View>}>
        <Row style={{ justifyContent: 'space-between' }}><T w={600} size={15}>{items(list.length)}{f.from !== null ? ' free on your dates' : ''}</T><Chip icon="sort" label={SORT.find(([v]) => v === f.sort)![1]} onPress={() => show('sort')} /></Row>
        {list.length ? <Grid items={list} /> : (
          <Empty icon="magnify-close" title="Nothing matches all of that" text={relax(s, me, f).length ? 'Drop one filter to see more:' : 'Try a different word or clear everything.'}>
            <View style={{ alignSelf: 'stretch', gap: 8 }}>{relax(s, me, f).slice(0, 3).map((x) => <Button key={x.key} kind="line" label={`Remove ${nameOf(f, x.key)} · ${items(x.count)}`} onPress={() => set(clearFilter(f, x.key))} />)}<Button kind="plain" label="Clear everything" onPress={() => set(NO_FILTERS)} /></View>
          </Empty>
        )}
      </Page>
      <Sheet open={sheet === 'all'} close={() => setSheet(null)} title="Filters" footer={<Row><Button kind="plain" label="Clear" onPress={() => setDraft({ ...NO_FILTERS, q: f.q, sort: f.sort })} /><Button style={{ flex: 1 }} label={count ? `Show ${items(count)}` : 'No items match'} disabled={!count} onPress={() => { set(draft); setSheet(null); }} /></Row>}>
        <Group title="Category">{CATEGORIES.map((c) => <Chip key={c.id} icon={c.icon as IconName} label={c.name} on={draft.categories.includes(c.id)} onPress={() => setDraft({ ...draft, categories: toggle(draft.categories, c.id) })} />)}</Group>
        <Group title="Distance">{WALK.map(([v, t]) => <Chip key={v} label={t} on={draft.walk === v} onPress={() => setDraft({ ...draft, walk: v })} />)}</Group>
        <View style={{ gap: 8 }}><T head w={600} size={16}>Deposit</T><Stepper label="Highest hold" value={draft.deposit || 4500} min={500} max={4500} step={500} show={(n) => (n >= 4500 ? 'Any' : rupees(n))} set={(n) => setDraft({ ...draft, deposit: n >= 4500 ? 0 : n })} /></View>
        <Group title="Condition">{['Like new', 'Good', 'Fair'].map((c) => <Chip key={c} label={c} on={draft.conditions.includes(c)} onPress={() => setDraft({ ...draft, conditions: toggle(draft.conditions, c) })} />)}</Group>
        <Group title="Rating">{[[0, 'Any'], [4.5, '4.5+ stars'], [4.8, '4.8+ stars']].map(([v, t]) => <Chip key={v} label={t as string} on={draft.rating === v} onPress={() => setDraft({ ...draft, rating: v as number })} />)}</Group>
        <Switch label="Instant approval" text="No waiting for the owner" on={draft.instant} onPress={() => setDraft({ ...draft, instant: !draft.instant })} />
        <Switch label="Gate pickup" text="The guard holds it for you" on={draft.gate} onPress={() => setDraft({ ...draft, gate: !draft.gate })} />
      </Sheet>
      <Sheet open={sheet === 'dates'} close={() => setSheet(null)} title="When do you need it?" footer={<Row><Button kind="plain" label="Any dates" onPress={() => { set({ ...f, from: null, to: null }); setSheet(null); }} /><Button style={{ flex: 1 }} disabled={range.from === null} label={range.from === null ? 'Pick a day' : `Show ${items(free)}`} onPress={() => { set({ ...f, ...span }); setSheet(null); }} /></Row>}>
        <T c={C.soft}>{range.from === null ? 'Tap the pickup day, then the return day.' : range.to === null ? `Pickup ${fmtRange(range.from, range.from)}. Now tap the return day.` : `${fmtRange(range.from, range.to)}, ${days(range.to - range.from + 1)}`}</T>
        <Calendar item={null} from={range.from} to={range.to} onDay={range.pick} />
      </Sheet>
      <Sheet open={sheet === 'sort'} close={() => setSheet(null)} title="Sort by"><View style={{ gap: 8 }}>{SORT.map(([v, t]) => <Button key={v} kind={f.sort === v ? 'main' : 'line'} label={t} onPress={() => { set({ ...f, sort: v }); setSheet(null); }} />)}</View></Sheet>
    </>
  );
}
