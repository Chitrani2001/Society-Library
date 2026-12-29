import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { accept, daysLate, getItem, report, rupees } from '../../../../engine/engine.ts';
import type { Angle, Problem } from '../../../../engine/types.ts';
import { Compare } from '@/components/compare';
import { first, NotFound } from '@/components/lib';
import { Button, C, Card, Choice, Field, Icon, Note, Page, Row, Stepper, T, useAct } from '@/components/ui';
import { days, useApp, useSession } from '@/lib/store';

/** The owner's check. Everything is fine, or a problem with a marked photo and an amount. */
export default function Check() {
  const p = useLocalSearchParams<{ id: string; late?: string }>(); const s = useApp(); const { me } = useSession(); const act = useAct(); const l = s.loans.find((x) => x.id === p.id && x.owner === me);
  const [bad, setBad] = useState(false); const [angle, setAngle] = useState<Angle>('front'); const [kind, setKind] = useState<Problem['kind']>('damaged'); const [pin, setPin] = useState<{ x: number; y: number }>(); const [amount, setAmount] = useState<number>(); const [note, setNote] = useState('');
  const claim = !!p.late;
  if (!l || (claim ? l.status !== 'ON_LOAN' : l.status !== 'INSPECT')) return <Page title="Compare photos" back="/activity"><NotFound what="Check" /></Page>;
  const item = getItem(s, l.itemId); const b = first(s, l.borrower); const value = amount ?? (claim ? l.deposit : Math.max(100, Math.round((l.deposit * 0.3) / 100) * 100)); const back = () => (router.canDismiss() ? router.dismissTo(`/loan/${l.id}`) : router.replace(`/loan/${l.id}`));
  const send = () => { if (act((x) => report(x, me, l.id, { kind: claim ? 'late' : kind, angle: claim ? undefined : angle, pin: claim ? undefined : pin, amount: value, note }))) back(); };
  const form = claim || bad;
  return (
    <Page title={claim ? 'Ask for the deposit' : bad ? 'Report a problem' : 'Compare photos'} back={`/loan/${l.id}`} footer={form
      ? <Row>{claim ? null : <Button kind="line" label="Back" onPress={() => { setBad(false); setPin(undefined); }} />}<Button style={{ flex: 1 }} label={`Ask ${b} for ${rupees(value)}`} onPress={send} /></Row>
      : <Row><Button style={{ flex: 1 }} kind="red" label="Something is wrong" onPress={() => setBad(true)} /><Button style={{ flex: 1 }} label="All good" icon="check" onPress={() => { if (act((x) => accept(x, me, l.id), `${rupees(l.deposit)} released to ${b}`)) back(); }} /></Row>}>
      {claim ? <Note tone="red" icon="clock-alert-outline">{`${b} is ${days(daysLate(s, l))} late with your ${item.name}. They can still return it, and that stops this claim.`}</Note> : (
        <><T size={15}>{bad ? 'Tap the spot on the return photo.' : 'Drag the line across each photo. Look for new marks and missing parts.'}</T>
          <Compare key={bad ? 'mark' : 'look'} loan={l} photo={item.photo} angle={angle} setAngle={(a) => { setAngle(a); setPin(undefined); }} pin={bad ? pin : undefined} onPin={bad ? setPin : undefined} />
          {l.marks ? <Note tone="amber" icon="information-outline">{`${b} noted at pickup: ${l.marks}`}</Note> : null}</>)}
      {form ? <>
        {claim ? null : <Card><T head w={600} size={16}>What is wrong?</T>{([['damaged', 'Damaged', 'A new mark, crack or stain'], ['parts', 'Missing parts', 'Something did not come back'], ['broken', 'Not working', 'It looks fine but does not run']] as const).map(([k, t, x]) => <Choice key={k} title={t} text={x} on={kind === k} onPress={() => setKind(k)} />)}</Card>}
        <Card><Stepper label="Amount" value={value} set={setAmount} min={100} max={l.deposit} step={100} show={rupees} /><T size={13} c={C.soft}>Up to the {rupees(l.deposit)} deposit. Ask for the repair cost, not a new one.</T><Field label="What should they know?" value={note} onChangeText={setNote} multiline maxLength={300} placeholder={claim ? 'I have called twice this week' : 'New crack on the side'} style={{ minHeight: 88, textAlignVertical: 'top' }} /></Card>
        <Card>{[`${b} has 48 hours to agree or explain.`, 'If you disagree, the committee decides.', 'The whole deposit stays on hold until then.'].map((t) => <Row key={t}><Icon name="check" size={19} color={C.green} /><T style={{ flex: 1 }}>{t}</T></Row>)}</Card></> : <View><T size={13} c={C.soft} style={{ textAlign: 'center' }}>If you do nothing for 24 hours, the deposit is released.</T></View>}
    </Page>
  );
}
