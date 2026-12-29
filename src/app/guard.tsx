import { useState } from 'react';
import { View } from 'react-native';
import { GUARD, SOCIETY } from '../../engine/data.ts';
import { dayOf, getItem, guard, resident } from '../../engine/engine.ts';
import type { Loan, State } from '../../engine/types.ts';
import { Button, C, Card, Empty, Icon, Page, Photo, Row, Sheet, T, Tap, useAct, useToast, type IconName } from '@/components/ui';
import { change, fmtDay, fmtTime, useApp } from '@/lib/store';

type Job = { l: Loan; action: 'receive' | 'give' | 'takeBack' | 'giveBack'; button: string; line: string; code: boolean; wait?: string };
function jobs(s: State): { at: Job[]; coming: Job[] } {
  const at: Job[] = []; const coming: Job[] = []; const today = dayOf(s.now);
  for (const l of s.loans.filter((x) => x.handover === 'gate')) {
    const o = resident(s, l.owner); const b = resident(s, l.borrower);
    if (l.status === 'AT_GATE') at.push({ l, action: 'give', button: `Give to ${b.name.split(' ')[0]}`, line: `For ${b.name}, ${b.flat}`, code: true, wait: l.from > today ? `Pickup on ${fmtDay(l.from)}` : l.out.length ? undefined : 'Resident must take photos first' });
    if (l.status === 'INSPECT' && l.atGate) at.push({ l, action: 'giveBack', button: `Give back to ${o.name.split(' ')[0]}`, line: `Owner ${o.name}, ${o.flat}`, code: false });
    if (l.status === 'RETURN_GATE') coming.push({ l, action: 'takeBack', button: 'Receive return', line: `From ${b.name}, ${b.flat}`, code: true });
    if (l.status === 'APPROVED' && l.from <= today + 1) coming.push({ l, action: 'receive', button: 'Receive from owner', line: `From ${o.name}, ${o.flat}`, code: false });
  }
  return { at, coming };
}
const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

function JobCard({ j, run }: { j: Job; run: (j: Job) => void }) {
  const s = useApp(); const i = getItem(s, j.l.itemId);
  return (
    <Card><Row gap={12}><Photo photo={i.photo} style={{ width: 76, height: 76, borderRadius: 14 }} /><View style={{ flex: 1, gap: 2 }}><T w={600} size={17}>{i.name}</T><T size={15}>{j.line}</T><T size={13} c={C.soft}>{i.parts.join(', ')}</T></View></Row>
      {j.wait ? <Row style={{ minHeight: 48, justifyContent: 'center', backgroundColor: C.pale, borderRadius: 14 }}><Icon name="timer-sand" size={20} color={C.soft} /><T w={600} c="#4B5152">{j.wait}</T></Row> : <Button label={j.button} onPress={() => run(j)} icon={j.code ? 'dialpad' : 'check'} />}</Card>
  );
}
export default function Guard() {
  const s = useApp(); const act = useAct(); const toast = useToast(); const { at, coming } = jobs(s); const [tab, setTab] = useState<'at' | 'coming'>('at'); const [job, setJob] = useState<Job | null>(null); const [code, setCode] = useState(''); const [bad, setBad] = useState('');
  const run = (j: Job) => { if (j.code) { setJob(j); setCode(''); setBad(''); } else act((x) => guard(x, j.l.id, j.action), j.action === 'receive' ? 'Received. The borrower knows' : 'Given back to the owner'); };
  const press = (k: string) => {
    if (!job) return; if (k === 'back') { setCode(code.slice(0, -1)); return; }
    const next = (code + k).slice(0, 4); setCode(next); setBad('');
    if (next.length === 4) { try { change((x) => guard(x, job.l.id, job.action, next)); setJob(null); toast(job.action === 'give' ? 'Correct. Hand it over' : 'Correct. Keep it for the owner'); } catch (e) { setBad((e as Error).message); setCode(''); } }
  };
  const list = tab === 'at' ? at : coming;
  return (
    <>
      <Page title="Gate" header={<Row style={{ paddingHorizontal: 16, minHeight: 64 }}><View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="shield-home-outline" size={25} color={C.yellow} /></View><View style={{ flex: 1 }}><T head w={700} size={18}>{GUARD.post}</T><T size={13} c={C.soft}>{GUARD.name} · {SOCIETY.name}</T></View><T w={600} size={16} c={C.ink}>{fmtTime(s.now)}</T></Row>}>
        <Row gap={10}>{([['at', 'Kept here', at.length, 'package-variant-closed'], ['coming', 'Coming in', coming.length, 'tray-arrow-down']] as [typeof tab, string, number, IconName][]).map(([v, t, n, icon]) => <Tap key={v} role="tab" label={`${t}, ${n}`} selected={tab === v} onPress={() => setTab(v)} style={{ flex: 1, borderRadius: 18, padding: 14, backgroundColor: tab === v ? C.ink : C.white }}><Row style={{ justifyContent: 'space-between' }}><Icon name={icon} size={26} color={tab === v ? C.yellow : C.ink} /><T w={700} size={26} c={tab === v ? C.white : C.text}>{n}</T></Row><T w={600} size={15} c={tab === v ? C.white : C.text}>{t}</T></Tap>)}</Row>
        {list.map((j) => <JobCard key={j.l.id + j.action} j={j} run={run} />)}
        {list.length ? null : <Empty icon="check-circle-outline" title={tab === 'at' ? 'Nothing kept here' : 'Nothing on its way'} text="New items show up on their own." />}
      </Page>
      <Sheet open={!!job} close={() => setJob(null)} title={job ? `Ask ${resident(s, job.l.borrower).name.split(' ')[0]} for the code` : ''}>
        {job ? <><Row style={{ justifyContent: 'center' }} gap={12}>{[0, 1, 2, 3].map((n) => <View key={n} style={{ width: 54, height: 62, borderRadius: 14, borderWidth: 2, borderColor: bad ? C.red : code.length === n ? C.ink : '#CFCAC1', alignItems: 'center', justifyContent: 'center' }}><T w={700} size={26}>{code[n] ?? ''}</T></View>)}</Row>
          <View style={{ minHeight: 40, justifyContent: 'center' }}>{bad ? <T w={600} c={C.red} style={{ textAlign: 'center' }}>{bad}</T> : <T c={C.soft} style={{ textAlign: 'center' }}>It is on the booking in their phone</T>}</View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, justifyContent: 'space-between' }}>{PAD.map((k, n) => k ? <Tap key={n} label={k === 'back' ? 'Delete digit' : k} onPress={() => press(k)} style={{ width: '31.5%', height: 58, borderRadius: 14, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }}>{k === 'back' ? <Icon name="backspace-outline" size={24} color={C.ink} /> : <T w={600} size={24}>{k}</T>}</Tap> : <View key={n} style={{ width: '31.5%' }} />)}</View></> : null}
      </Sheet>
    </>
  );
}
