import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { readAlerts } from '../../engine/engine.ts';
import { Button, C, Empty, Icon, Page, Row, shadow, T, Tap, useAct } from '@/components/ui';
import { fmtWhen, useApp, useSession } from '@/lib/store';

export default function Alerts() {
  const s = useApp(); const { me } = useSession(); const act = useAct(); const list = s.alerts.filter((a) => a.to === me); const unread = list.some((a) => !a.read);
  return (
    <Page title="Updates" back="/home" right={unread ? <Button kind="plain" label="Mark all read" onPress={() => act((x) => readAlerts(x, me))} /> : undefined}>
      {list.length ? list.map((a) => <Tap key={a.id} role="link" label={a.title} onPress={() => { act((x) => { x.alerts.find((y) => y.id === a.id)!.read = true; }); router.push(a.link as Href); }} style={[{ backgroundColor: C.white, borderRadius: 16, padding: 14 }, shadow]}><Row style={{ alignItems: 'flex-start' }}><View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: a.read ? 'transparent' : '#D5293D' }} /><View style={{ flex: 1, gap: 2 }}><T w={600} size={15}>{a.title}</T><T>{a.text}</T><T size={13} c={C.soft}>{fmtWhen(a.at, s.now)}</T></View><Icon name="chevron-right" size={22} color={C.ink} /></Row></Tap>) : <Empty icon="bell-outline" title="No updates" text="Requests, returns and deposits show up here." />}
    </Page>
  );
}
