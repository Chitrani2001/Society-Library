import { DAY, dayOf, dueAt, getItem, jump, resident } from '../../engine/engine.ts';
import { Button, C, Card, Page, Row, Switch, T, useAct, useToast } from '@/components/ui';
import { fmtDay, fmtTime, restart, useApp } from '@/lib/store';

export default function Events() {
  const s = useApp(); const act = useAct(); const toast = useToast(); const out = s.loans.filter((l) => l.status === 'ON_LOAN' && dueAt(l) >= s.now);
  return (
    <Page title="Time and events" back="/">
      <Card style={{ alignItems: 'center' }}><T c={C.soft}>The app thinks it is</T><T w={700} size={26}>{fmtDay(dayOf(s.now))}, {fmtTime(s.now)}</T><T c={C.soft} style={{ textAlign: 'center' }}>The clock moves only when you move it, so you can test deadlines.</T></Card>
      <Card><T head w={600} size={16}>Move the clock</T><Row><Button kind="line" style={{ flex: 1 }} label="+1 hour" onPress={() => act((x) => jump(x, 60))} /><Button kind="line" style={{ flex: 1 }} label="+6 hours" onPress={() => act((x) => jump(x, 360))} /><Button kind="line" style={{ flex: 1 }} label="+1 day" onPress={() => act((x) => jump(x, DAY))} /></Row></Card>
      {out.length ? <Card><T head w={600} size={16}>Make a loan late</T>{out.map((l) => <Button key={l.id} kind="line" label={`${resident(s, l.borrower).name.split(' ')[0]}'s ${getItem(s, l.itemId).name}`} onPress={() => act((x) => jump(x, dueAt(l) - x.now + 60), 'It is now late')} />)}</Card> : null}
      <Card><Switch label="Next deposit hold fails" text="The bank refuses once" on={s.failNext} onPress={() => act((x) => { x.failNext = !x.failNext; })} /></Card>
      <Button kind="red" label="Start again from the first day" onPress={() => { restart(); toast('Everything is back to the start'); }} />
    </Page>
  );
}
