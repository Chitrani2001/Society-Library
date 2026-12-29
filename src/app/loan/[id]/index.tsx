import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ANGLES, answer, answerExtend, askExtend, cancel, confirmPickup, dayOf, dayState, daysLate, getItem, isLate, lost, rate, remind, reply, resident, RULES, rupees, settleLost, similar, waitingOn } from '../../../../engine/engine.ts';
import type { State } from '../../../../engine/types.ts';
import { describe, first, ItemCard, NotFound, Shot } from '@/components/lib';
import { Button, C, Card, Field, Icon, Note, Page, Person, Pill, Row, Sheet, T, Tap, Title, TONES, useAct } from '@/components/ui';
import { days, fmtDay, fmtRange, fmtWhen, useApp, useSession } from '@/lib/store';

const STEPS = ['Booked', 'Collected', 'Returned', 'Deposit back'];
const KIND = { damaged: 'Damaged', parts: 'Missing parts', broken: 'Not working', late: 'Not returned', lost: 'Lost' };

export default function Booking() {
  const p = useLocalSearchParams<{ id: string; new?: string }>(); const s = useApp(); const { me } = useSession(); const act = useAct(); const [sheet, setSheet] = useState<'cancel' | 'extend' | 'lost' | 'disagree' | 'agree' | null>(null); const [side, setSide] = useState('');
  const l = s.loans.find((x) => x.id === p.id);
  if (!l || (l.borrower !== me && l.owner !== me)) return <Page title="Booking" back="/activity"><NotFound what="Booking" /></Page>;
  const item = getItem(s, l.itemId); const mine = l.borrower === me; const d = describe(s, l, me); const other = resident(s, mine ? l.owner : l.borrower); const today = dayOf(s.now); const late = isLate(s, l); const money = rupees(l.deposit); const path = `/loan/${l.id}` as const;
  const dead = ['DECLINED', 'CANCELLED', 'EXPIRED'].includes(l.status); const step = l.status === 'CLOSED' ? 4 : ['INSPECT', 'PROBLEM'].includes(l.status) && l.back.length ? 3 : ['ON_LOAN', 'RETURN_GATE', 'PROBLEM'].includes(l.status) ? 2 : l.status === 'REQUESTED' ? 0 : 1;
  const act2 = (run: (x: State) => unknown, done?: string) => { if (act(run, done)) setSheet(null); };
  const spare: number[] = []; for (let x = l.to + 1; x <= l.to + RULES.extend && dayState(s, item, x, l.id) === 'free'; x++) spare.push(x);
  const showCode = mine && ((l.status === 'AT_GATE' && l.out.length > 0) || l.status === 'RETURN_GATE'); const waiting = waitingOn(s, l); const others = waiting && mine ? similar(s, me, item, l.from, l.to) : []; const prob = l.problem;
  const buttons = mine ? (
    l.status === 'APPROVED' && l.handover === 'door' ? <Button icon="camera-outline" disabled={l.from > today || !!waiting} label={l.from > today ? `Pickup opens ${fmtDay(l.from)}` : 'Take pickup photos'} onPress={() => router.push(`${path}/photos`)} />
      : l.status === 'AT_GATE' && !l.out.length ? <Button icon="camera-outline" disabled={l.from > today} label={l.from > today ? `Pickup opens ${fmtDay(l.from)}` : 'Take pickup photos'} onPress={() => router.push(`${path}/photos`)} />
        : l.status === 'ON_LOAN' ? <Row><Button style={{ flex: 1.4 }} icon="camera-outline" label="Return it" onPress={() => router.push(`${path}/photos`)} />{late ? null : <Button kind="line" style={{ flex: 1 }} label={l.extend ? 'Extra days asked' : 'Need more days'} disabled={!!l.extend} onPress={() => setSheet('extend')} />}</Row>
          : l.status === 'PROBLEM' && prob?.stage === 'borrower' ? <>{prob.kind === 'late' ? <Button icon="camera-outline" label="Return it now" onPress={() => router.push(`${path}/photos`)} /> : null}<Row><Button style={{ flex: 1 }} kind={prob.kind === 'late' ? 'line' : 'main'} label={`Agree to ${rupees(prob.amount)}`} onPress={() => setSheet('agree')} /><Button style={{ flex: 1 }} kind="line" label="I disagree" onPress={() => setSheet('disagree')} /></Row></>
            : null
  ) : (
    l.status === 'REQUESTED' ? <Row><Button style={{ flex: 1 }} kind="line" label="Decline" onPress={() => act((x) => answer(x, me, l.id, false), 'Declined. Their deposit is released')} /><Button style={{ flex: 1.4 }} label="Approve" onPress={() => act((x) => answer(x, me, l.id, true), 'Approved')} /></Row>
      : l.status === 'PICKUP_CHECK' ? <Button label="Photos look right" onPress={() => act((x) => confirmPickup(x, me, l.id), 'Pickup confirmed')} />
        : l.status === 'INSPECT' ? <Button disabled={l.atGate} icon="image-search-outline" label={l.atGate ? 'Collect it from the gate first' : 'Compare photos'} onPress={() => router.push(`${path}/check`)} />
          : l.extend ? <><Note tone="amber" icon="calendar-plus">{first(s, l.borrower)} asks to keep it until {fmtDay(l.extend.to)}. Nobody has booked those days.</Note><Row><Button style={{ flex: 1 }} kind="line" label="No, on time" onPress={() => act((x) => answerExtend(x, me, l.id, false))} /><Button style={{ flex: 1 }} label="Allow" onPress={() => act((x) => answerExtend(x, me, l.id, true), 'Extra days approved')} /></Row></>
            : l.status === 'ON_LOAN' && late ? <Row><Button style={{ flex: 1 }} label="Send a reminder" onPress={() => act((x) => remind(x, me, l.id), 'Reminder sent')} /><Button style={{ flex: 1 }} kind="line" disabled={daysLate(s, l) < RULES.claimAfter} label="Ask for deposit" onPress={() => router.push(`${path}/check?late=1`)} /></Row>
              : l.status === 'PROBLEM' && prob?.stage === 'owner' ? <Row><Button style={{ flex: 1 }} kind="line" label="We settled it" onPress={() => act((x) => settleLost(x, me, l.id, false), 'Deposit released')} /><Button style={{ flex: 1 }} label={`Take ${money}`} onPress={() => act((x) => settleLost(x, me, l.id, true), 'Deposit on its way')} /></Row>
                : null);
  return (
    <>
      <Page title={item.name} back="/activity" footer={buttons ?? undefined}>
        {p.new && l.status !== 'CLOSED' ? <Note tone="green" icon="check-circle-outline">{l.status === 'REQUESTED' ? `Request sent. ${money} is on hold and nothing was charged.` : `Booked. ${money} is on hold and nothing was charged.`}</Note> : null}
        <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
          <View style={{ width: 62, height: 62, borderRadius: 20, backgroundColor: TONES[d.tone][0], alignItems: 'center', justifyContent: 'center' }}><Icon name={d.icon} size={32} color={TONES[d.tone][1]} /></View>
          <View><Pill tone={d.tone}>{d.tag}</Pill></View><T head w={700} size={21} style={{ textAlign: 'center' }}>{d.title}</T><T c={C.soft} size={15} style={{ textAlign: 'center' }}>{d.text}</T>
          {showCode ? <View style={{ alignItems: 'center', gap: 4, backgroundColor: '#FFF6C2', borderRadius: 16, padding: 14, alignSelf: 'stretch' }}><T c={C.amberInk}>Code for the guard</T><T w={700} size={36} c={C.ink} style={{ letterSpacing: 10, paddingLeft: 10 }}>{l.code}</T></View> : null}
          {dead ? null : <Row gap={6} style={{ alignSelf: 'stretch', marginTop: 6 }}>{STEPS.map((t, i) => <View key={t} style={{ flex: 1, gap: 5 }}><View style={{ height: 5, borderRadius: 3, backgroundColor: i < step ? C.green : i === step ? C.yellow : '#E4E0D9' }} /><T size={12} w={i === step ? 600 : 400} c={i <= step ? C.text : C.soft} style={{ textAlign: 'center' }}>{t}</T></View>)}</Row>}
        </Card>
        {waiting && mine ? <Card><T w={600} size={16}>Need it on {fmtDay(l.from)}?</T><T>{others.length ? 'These similar items are free on your dates. Cancel this booking first, and its hold is released.' : 'Nothing similar is free on your dates.'}</T>{others.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{others.map((i) => <ItemCard key={i.id} item={i} wide />)}</ScrollView> : null}</Card> : null}
        {prob && ['PROBLEM', 'CLOSED'].includes(l.status) ? (
          <Card><Row style={{ justifyContent: 'space-between' }}><T head w={600} size={16}>{KIND[prob.kind]}</T><T w={700} size={16}>{rupees(prob.amount)}</T></Row>
            {prob.angle && l.back.length ? <Row><View style={{ flex: 1, gap: 4 }}><Shot l={l} which="out" photo={item.photo} angle={prob.angle} /><T size={13} c={C.soft}>At pickup</T></View><View style={{ flex: 1, gap: 4 }}><Shot l={l} which="back" photo={item.photo} angle={prob.angle} pin={prob.pin} /><T size={13} c={C.soft}>At return</T></View></Row> : null}
            <T><T w={600}>{first(s, l.owner)}: </T>{prob.note}</T>{prob.reply ? <T><T w={600}>{first(s, l.borrower)}: </T>{prob.reply}</T> : null}
            {l.verdict ? <Note tone="green" icon="gavel">{`Committee: ${rupees(l.verdict.amount)}. ${l.verdict.reason}`}</Note> : null}</Card>) : null}
        <Card><Person who={other} extra={mine ? 'Owner' : `${other.onTime}% on time`} /><View style={{ height: 1, backgroundColor: C.line }} />
          {[['Dates', fmtRange(l.from, l.to)], ['Pickup', l.handover === 'gate' ? 'Main gate' : `Flat ${resident(s, l.owner).flat}`], ['Time', l.slot], ...(l.note && !(l.status === 'REQUESTED' && !mine) ? [['Message', l.note]] : [])].map(([a, b]) => <Row key={a} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}><T c={C.soft}>{a}</T><T w={600} style={{ flex: 1, textAlign: 'right' }}>{b}</T></Row>)}</Card>
        <Card><T head w={600} size={16}>Deposit</T>
          <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: '#E4E0D9' }}>{l.taken + l.released ? <><View style={{ flex: l.released, backgroundColor: C.green }} /><View style={{ flex: l.taken, backgroundColor: '#D5293D' }} /></> : <View style={{ flex: 1, backgroundColor: C.yellow }} />}</View>
          {l.taken + l.released ? <><Row style={{ justifyContent: 'space-between' }}><T>Released to {mine ? 'you' : first(s, l.borrower)}</T><T w={600} c="#136628">{rupees(l.released)}</T></Row>{l.taken ? <Row style={{ justifyContent: 'space-between' }}><T>Paid to {mine ? first(s, l.owner) : 'you'}</T><T w={600} c={C.red}>{rupees(l.taken)}</T></Row> : null}</> : <Row style={{ justifyContent: 'space-between' }}><T>On hold on {l.pay}</T><T w={600}>{money}</T></Row>}</Card>
        {l.out.length ? <Card><T head w={600} size={16}>Condition photos</T>{(['out', 'back'] as const).map((w) => l[w].length ? <View key={w} style={{ gap: 6 }}><T c={C.soft}>{w === 'out' ? 'At pickup' : 'At return'}</T><Row gap={8}>{ANGLES.map((a) => <View key={a.id} style={{ flex: 1 }}><Shot l={l} which={w} photo={item.photo} angle={a.id} /></View>)}</Row></View> : null)}{l.marks ? <T><T w={600}>Marks noted at pickup: </T>{l.marks}</T> : null}</Card> : null}
        {mine && l.status === 'CLOSED' && !l.rated ? <Card style={{ alignItems: 'center' }}><T w={600} size={16}>How was the {item.name.split(',')[0].toLowerCase()}?</T><Row gap={0}>{[1, 2, 3, 4, 5].map((n) => <Tap key={n} label={`${n} ${n === 1 ? 'star' : 'stars'}`} onPress={() => act((x) => rate(x, me, l.id, n), 'Thanks for rating')} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="star-outline" size={32} color="#B56400" /></Tap>)}</Row></Card> : null}
        <Card><T head w={600} size={16}>History</T>{[...l.history].reverse().map((h, i) => <Row key={i} style={{ alignItems: 'flex-start' }}><View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: i ? '#C9C4BA' : C.green }} /><View style={{ flex: 1 }}><T>{h.text}</T><T size={13} c={C.soft}>{fmtWhen(h.at, s.now)}</T></View></Row>)}</Card>
        {['REQUESTED', 'APPROVED', 'AT_GATE'].includes(l.status) && (mine || l.status !== 'REQUESTED') ? <Button kind="red" label="Cancel booking" onPress={() => setSheet('cancel')} /> : null}
        {mine && l.status === 'ON_LOAN' ? <Button kind="plain" label="I lost it" onPress={() => setSheet('lost')} /> : null}
        {dead && mine ? <><Title>Try one of these</Title><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12 }}>{similar(s, me, item).map((i) => <ItemCard key={i.id} item={i} wide />)}</ScrollView></> : null}
      </Page>
      <Sheet open={sheet === 'cancel'} close={() => setSheet(null)} title="Cancel this booking?"><T size={15}>{mine ? `Your ${money} hold is released now.` : `${first(s, l.borrower)} gets the ${money} hold back and will need another item.`}</T><Button kind="red" label="Yes, cancel it" onPress={() => act2((x) => cancel(x, me, l.id), 'Booking cancelled')} /><Button kind="line" label="Keep it" onPress={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'extend'} close={() => setSheet(null)} title="Keep it until">{spare.length ? <>{spare.map((x) => <Button key={x} kind="line" label={`${fmtDay(x)} (${days(x - l.to)} more)`} onPress={() => act2((y) => askExtend(y, me, l.id, x), `Asked ${first(s, l.owner)}`)} />)}</> : <Note tone="amber" icon="calendar-remove-outline">A neighbour has booked it right after you, so it has to go back on {fmtDay(l.to)}.</Note>}</Sheet>
      <Sheet open={sheet === 'lost'} close={() => setSheet(null)} title="Lost it?"><T size={15}>{first(s, l.owner)} can take your {money} deposit, or settle it with you.</T><Button kind="red" label="Yes, it is lost" onPress={() => act2((x) => lost(x, me, l.id))} /><Button kind="line" label="Keep looking" onPress={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'agree'} close={() => setSheet(null)} title={`Agree to ${rupees(prob?.amount ?? 0)}?`}><T size={15}>{rupees(prob?.amount ?? 0)} goes to {first(s, l.owner)}. {rupees(l.deposit - (prob?.amount ?? 0))} is released to you. This cannot be changed later.</T><Button label={`Pay ${rupees(prob?.amount ?? 0)}`} onPress={() => act2((x) => reply(x, me, l.id, true))} /><Button kind="line" label="Go back" onPress={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === 'disagree'} close={() => setSheet(null)} title="Tell your side" footer={<Button label="Send to the committee" onPress={() => act2((x) => reply(x, me, l.id, false, side), 'Sent to the committee')} />}><T>The committee sees both sets of photos and what you write here.</T><Field label="What happened?" value={side} onChangeText={setSide} multiline maxLength={300} style={{ minHeight: 100, textAlignVertical: 'top' }} /></Sheet>
    </>
  );
}
