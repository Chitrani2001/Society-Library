import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { COMMITTEE } from '../../../engine/data.ts';
import { decide, getItem, resident, rupees } from '../../../engine/engine.ts';
import type { Angle } from '../../../engine/types.ts';
import { Compare } from '@/components/compare';
import { NotFound } from '@/components/lib';
import { Button, C, Card, Chip, Field, Note, Page, Person, Row, Stepper, T, useAct } from '@/components/ui';
import { fmtRange, useApp } from '@/lib/store';

const REASONS = ['The mark is not in the pickup photos', 'The mark was already there', 'Normal wear for an old item', 'Shared fault, so split the cost'];
export default function Case() {
  const { id } = useLocalSearchParams<{ id: string }>(); const s = useApp(); const act = useAct(); const l = s.loans.find((x) => x.id === id); const p = l?.problem;
  const [angle, setAngle] = useState<Angle>(p?.angle ?? 'front'); const [amount, setAmount] = useState(p?.amount ?? 0); const [reason, setReason] = useState('');
  if (!l || !p || (p.stage !== 'committee' && !l.verdict)) return <Page title="Case" back="/committee"><NotFound what="Case" /></Page>;
  const owner = resident(s, l.owner); const b = resident(s, l.borrower); const send = () => { if (act((x) => decide(x, l.id, amount, reason, COMMITTEE.name), 'Both residents have been told')) { if (router.canGoBack()) router.back(); else router.replace('/committee'); } };
  return (
    <Page title={getItem(s, l.itemId).name} back="/committee" footer={l.verdict ? undefined : <Button label={amount ? `Decide: ${rupees(amount)} to ${owner.name.split(' ')[0]}` : `Decide: full refund to ${b.name.split(' ')[0]}`} disabled={reason.trim().length < 5} onPress={send} />}>
      {l.verdict ? <Note tone="green" icon="gavel">{`Decided: ${rupees(l.verdict.amount)}. ${l.verdict.reason}`}</Note> : null}
      {l.back.length ? <Compare loan={l} photo={getItem(s, l.itemId).photo} angle={angle} setAngle={setAngle} pin={angle === p.angle ? p.pin : undefined} /> : <Note tone="red" icon="clock-alert-outline">The item was not returned, so there are no return photos.</Note>}
      <Card><Person who={owner} extra={`Owner · ${owner.lent} lent`} /><T size={15}>“{p.note}”</T><T c={C.soft}>Asks for {rupees(p.amount)} of the {rupees(l.deposit)} deposit</T></Card>
      <Card><Person who={b} extra={`Borrower · ${b.onTime}% on time`} /><T size={15}>{p.reply ? `“${p.reply}”` : 'Did not answer within 48 hours.'}</T>{l.marks ? <T><T w={600}>Noted at pickup: </T>{l.marks}</T> : <T c={C.soft}>No marks were noted at pickup</T>}</Card>
      {l.verdict ? null : <Card><T head w={600} size={16}>Your decision</T><Stepper label={`To ${owner.name.split(' ')[0]}`} value={amount} set={setAmount} min={0} max={p.amount} step={50} show={rupees} />
        <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: C.green }}><View style={{ width: `${(amount / l.deposit) * 100}%`, backgroundColor: '#D5293D' }} /></View><Row style={{ justifyContent: 'space-between' }}><T size={13}>{rupees(amount)} to the owner</T><T size={13}>{rupees(l.deposit - amount)} back to the borrower</T></Row>
        <T w={600}>Reason</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>{REASONS.map((r) => <Chip key={r} label={r} on={reason === r} onPress={() => setReason(r)} />)}</View><Field label="Or write your own" value={reason} onChangeText={setReason} maxLength={200} hint="Both residents see this." /></Card>}
      <T size={13} c={C.soft} style={{ textAlign: 'center' }}>Loan: {fmtRange(l.from, l.to)}</T>
    </Page>
  );
}
