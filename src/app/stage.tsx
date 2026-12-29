import { router } from 'expo-router';
import { createElement, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import * as E from '../../engine/engine.ts';
import type { Shot, State } from '../../engine/types.ts';
import { Button, C, Icon, Page, Row, T, Tap, useToast } from '@/components/ui';
import { change, fmtDay, fmtTime, restart, useApp } from '@/lib/store';

type Paths = Partial<Record<'kiran' | 'meera' | 'guard' | 'committee', string>>;
type Step = { title: string; text: string; run?: (s: State, id: string) => void; go?: (id: string) => Paths };
const shots = (crack = false): Shot[] => E.ANGLES.map((a) => ({ angle: a.id, ...(crack && a.id === 'close' ? { damage: true } : {}) }));
const book = (s: State) => { const d = E.dayOf(s.now); return E.borrow(s, 'kiran', { itemId: 'drill', from: d, to: d + 1, handover: 'gate', slot: E.SLOTS[1], pay: 'UPI', note: 'Putting up two shelves' }).id; };
const collect = (s: State, id: string) => { E.answer(s, 'meera', id, true); E.guard(s, id, 'receive'); E.photos(s, 'kiran', id, shots()); E.guard(s, id, 'give', E.getLoan(s, id).code); };
const both = (id: string): Paths => ({ kiran: `/loan/${id}`, meera: `/loan/${id}` });
const HOME: Paths = { kiran: '/borrow', meera: '/home', guard: '/guard', committee: '/committee' };

const STORIES: { name: string; steps: Step[] }[] = [
  { name: 'A good loan', steps: [
    { title: 'Kiran needs a drill', text: 'A new section inside Mygate, only for verified residents.' },
    { title: 'Pick free dates', text: 'Booked and blocked days cannot be tapped.', go: () => ({ kiran: '/item/drill/dates' }) },
    { title: 'Deposit held, nothing paid', text: 'Meera gets the request with 24 hours to answer.', go: both },
    { title: 'Meera approves', text: 'She will drop it with the guard, so they do not have to meet.', run: (s, id) => E.answer(s, 'meera', id, true) },
    { title: 'The guard receives it', text: 'Kiran is told it is waiting at the gate.', run: (s, id) => E.guard(s, id, 'receive') },
    { title: 'Four photos, one code', text: 'The photos protect Kiran. The code protects Meera.', run: (s, id) => E.photos(s, 'kiran', id, shots()) },
    { title: 'Kiran has the drill', text: 'It is due back tomorrow by 9 PM.', run: (s, id) => E.guard(s, id, 'give', E.getLoan(s, id).code) },
    { title: 'Back at the gate', text: 'The same four photos, then the guard takes it.', run: (s, id) => { E.jump(s, E.DAY); E.photos(s, 'kiran', id, shots()); E.guard(s, id, 'takeBack', E.getLoan(s, id).code); } },
    { title: 'Meera compares the photos', text: 'She drags the line to see pickup against return.', run: (s, id) => E.guard(s, id, 'giveBack'), go: (id) => ({ meera: `/loan/${id}/check` }) },
    { title: 'Deposit released in full', text: '₹1,500 is free again, and both records improve.', run: (s, id) => E.accept(s, 'meera', id), go: both },
  ] },
  { name: 'Late and damaged', steps: [
    { title: 'Kiran has the drill', text: 'It is due back tomorrow by 9 PM.', run: collect, go: both },
    { title: 'It is late', text: 'Kiran cannot borrow anything else. Meera can send a reminder.', run: (s, id) => E.jump(s, E.dueAt(E.getLoan(s, id)) - s.now + 60) },
    { title: 'Returned, with a crack', text: 'The return photos show it.', run: (s, id) => { E.photos(s, 'kiran', id, shots(true)); E.guard(s, id, 'takeBack', E.getLoan(s, id).code); E.guard(s, id, 'giveBack'); }, go: (id) => ({ meera: `/loan/${id}/check` }) },
    { title: 'Meera reports it', text: 'She marks the spot and asks for ₹500, not the whole deposit.', run: (s, id) => E.report(s, 'meera', id, { kind: 'damaged', angle: 'close', pin: { x: 0.5, y: 0.5 }, amount: 500, note: 'New crack on the drill body' }), go: both },
    { title: 'Kiran disagrees', text: 'The case goes to the society committee.', run: (s, id) => E.reply(s, 'kiran', id, false, 'It was already loose when I collected it'), go: (id) => ({ committee: `/committee/${id}` }) },
    { title: 'Farida decides', text: '₹300 to Meera and ₹1,200 back to Kiran, with a reason both can read.', run: (s, id) => E.decide(s, id, 300, 'The mark is not in the pickup photos, but the drill is old', 'Farida Khan'), go: () => ({ committee: '/committee' }) },
  ] },
];
const PHONES = [['kiran', 'Kiran, borrower'], ['meera', 'Meera, owner'], ['guard', 'Gate guard'], ['committee', 'Committee']] as const;

function Phone({ who, name, path, tick, w, h }: { who: string; name: string; path: string; tick: number; w: number; h: number }) {
  const ref = useRef<HTMLIFrameElement | null>(null); const [first] = useState(path); const scale = w / 390;
  useEffect(() => { ref.current?.contentWindow?.postMessage({ go: path }, window.location.origin); }, [path, tick]);
  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <View style={{ width: w + 14, height: h + 14, borderRadius: 38, borderWidth: 7, borderColor: '#26235F', overflow: 'hidden', backgroundColor: C.bg }}>
        {createElement('iframe', { ref, name: `phone-${who}`, title: name, src: first, style: { border: 0, flexShrink: 0, width: 390, height: h / scale, transform: `scale(${scale})`, transformOrigin: '0 0' }, onLoad: () => ref.current?.contentWindow?.postMessage({ go: path }, window.location.origin) })}
      </View>
      <T w={600} size={15} c={C.white}>{name}</T>
    </View>
  );
}
export default function Stage() {
  const s = useApp(); const toast = useToast(); const { width, height } = useWindowDimensions(); const [story, setStory] = useState(0); const [at, setAt] = useState(0); const [loan, setLoan] = useState(''); const [paths, setPaths] = useState<Paths>(HOME); const [tick, setTick] = useState(0);
  if (Platform.OS !== 'web') return <Page title="All together" back="/"><T>Open the website on a laptop to see this.</T></Page>;
  const { steps } = STORIES[story]; const step = steps[at]; const last = at === steps.length - 1;
  const begin = (n: number) => {
    restart(); setStory(n); setAt(0); let id = ''; const first = STORIES[n].steps[0];
    if (first.run) change((x) => { id = book(x); first.run!(x, id); });
    setLoan(id); setPaths({ ...HOME, ...first.go?.(id) }); setTick(tick + 1);
  };
  const next = () => {
    if (at === 0 && story === 0) restart();
    try { const n = steps[at + 1]; let id = loan; change((x) => { if (!id && at + 1 >= 2) id = book(x); n.run?.(x, id); }); setLoan(id); setPaths({ ...paths, ...n.go?.(id) }); setAt(at + 1); setTick(tick + 1); } catch (e) { toast(`${(e as Error).message}. Press Restart to begin again`); }
  };
  const w = Math.min(320, Math.max(250, (width - 48 - 3 * 26 - 56) / 4)); const h = Math.max(480, Math.min(w * 2.1, height - 300));
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 18 }}>
        <Row style={{ flexWrap: 'wrap' }}><Tap label="Back" onPress={() => router.replace('/')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="arrow-left" size={24} color={C.white} /></Tap>
          {STORIES.map((x, i) => <Tap key={x.name} role="tab" selected={story === i} label={x.name} onPress={() => begin(i)} style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: story === i ? C.yellow : '#1C444B' }}><T w={600} c={story === i ? C.ink : C.white}>{x.name}</T></Tap>)}
          <View style={{ flex: 1 }} /><T w={600} size={16} c={C.white}>{fmtDay(E.dayOf(s.now))}, {fmtTime(s.now)}</T></Row>
        <Row style={{ flexWrap: 'wrap' }}><View style={{ flex: 1, minWidth: 260 }}><T head w={700} size={27} c={C.white}>{step.title}</T><T size={17} c="#C9DADC">{step.text}</T>{at === 0 ? <T size={13} c="#C9DADC">A story starts the library again from the first day.</T> : null}</View><Button kind="line" label="Restart" onPress={() => begin(story)} /><Button label={last ? (story ? 'Finished' : 'Next story') : 'Next step'} disabled={last && story === 1} onPress={() => (last ? begin(1) : next())} style={{ minWidth: 130 }} /></Row>
        <Row gap={5}>{steps.map((x, i) => <View key={x.title} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= at ? C.yellow : '#2A535A' }} />)}</Row>
        <ScrollView horizontal contentContainerStyle={{ gap: 26, flexGrow: 1, justifyContent: 'center' }}>{PHONES.map(([who, name]) => <Phone key={who} who={who} name={name} path={paths[who] ?? HOME[who]!} tick={tick} w={w} h={h} />)}</ScrollView>
      </ScrollView>
    </View>
  );
}
