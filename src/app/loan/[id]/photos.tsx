import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ANGLES, getItem, photos } from '../../../../engine/engine.ts';
import type { Shot as ShotType } from '../../../../engine/types.ts';
import { first, NotFound } from '@/components/lib';
import { Button, C, Field, goBack, Icon, IconTap, Page, Photo, Row, Switch, T, Tap, useAct, useToast } from '@/components/ui';
import { pickPhoto } from '@/lib/pick';
import { useApp, useSession } from '@/lib/store';

/** Guided camera. At return, the pickup photo shows faintly so both sets line up. */
export default function Photos() {
  const { id } = useLocalSearchParams<{ id: string }>(); const s = useApp(); const { me } = useSession(); const act = useAct(); const toast = useToast(); const { top, bottom } = useSafeAreaInsets();
  const l = s.loans.find((x) => x.id === id && x.borrower === me); const [shots, setShots] = useState<ShotType[]>([]); const [at, setAt] = useState(0); const [review, setReview] = useState(false); const [marks, setMarks] = useState(''); const [damage, setDamage] = useState(false); const [ghost, setGhost] = useState(true);
  if (!l || !['APPROVED', 'AT_GATE', 'ON_LOAN', 'PROBLEM'].includes(l.status)) return <Page title="Photos" back="/activity"><NotFound what="Photo step" /></Page>;
  const item = getItem(s, l.itemId); const back = l.status === 'ON_LOAN' || l.status === 'PROBLEM'; const angle = ANGLES[at]; const done = (a: string) => shots.find((x) => x.angle === a);
  const add = (extra: Partial<ShotType>) => { const next = [...shots.filter((x) => x.angle !== angle.id), { angle: angle.id, ...extra }]; setShots(next); const left = ANGLES.findIndex((a) => !next.some((x) => x.angle === a.id)); if (left < 0) setReview(true); else setAt(left); };
  const real = async (camera: boolean) => { try { const uri = await pickPhoto(camera); if (uri) add({ uri }); } catch (e) { toast((e as Error).message); } };
  const finish = () => { if (act((x) => photos(x, me, l.id, shots, marks.trim()))) { if (router.canDismiss()) router.dismissTo(`/loan/${l.id}`); else router.replace(`/loan/${l.id}`); } };
  if (review) return (
    <Page title="Check your photos" back={`/loan/${l.id}`} footer={<Button label={back ? 'Return the item' : l.handover === 'gate' ? 'Save and show my code' : `Send to ${first(s, l.owner)}`} onPress={finish} />}>
      <T size={15}>{back ? `${first(s, l.owner)} compares these with your pickup photos.` : 'These protect you. Any mark you show now cannot be blamed on you later.'}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>{ANGLES.map((a, i) => <Tap key={a.id} label={`Retake ${a.name}`} onPress={() => { setAt(i); setReview(false); }} style={{ width: '48.5%', gap: 4 }}><Photo photo={item.photo} uri={done(a.id)?.uri} angle={a.id} damage={done(a.id)?.damage} style={{ aspectRatio: 1, borderRadius: 16 }} /><Row style={{ justifyContent: 'space-between' }}><T w={600}>{a.name}</T><T c={C.ink} w={600} size={13}>Retake</T></Row></Tap>)}</View>
      {back ? null : <Field label="Any marks already there? (optional)" value={marks} onChangeText={setMarks} maxLength={140} placeholder="Small scratch on the handle" />}
    </Page>
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#0B1719', paddingTop: top, paddingBottom: bottom }}>
      <Row style={{ paddingHorizontal: 4, minHeight: 56 }}><IconTap color={C.white} icon="close" label="Close camera" onPress={() => goBack(`/loan/${l.id}`)} /><View style={{ flex: 1, alignItems: 'center' }}><T head w={600} size={17} c={C.white}>{back ? 'Return photos' : 'Pickup photos'}</T><T size={13} c="#C5CFD0">{at + 1} of 4</T></View><View style={{ width: 44 }} /></Row>
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, gap: 14, justifyContent: 'center' }}>
        <View style={{ alignItems: 'center', gap: 2 }}><T w={700} size={21} c={C.white}>{angle.name}</T><T c="#C5CFD0" style={{ textAlign: 'center' }}>{back && ghost ? 'Line it up with your pickup photo' : angle.tip}</T></View>
        <View style={{ flexShrink: 1, aspectRatio: 1, alignSelf: 'center', width: '100%', maxHeight: 400, maxWidth: 400 }}>
          <Photo photo={item.photo} angle={angle.id} damage={damage && angle.id === 'close'} style={{ flex: 1, borderRadius: 22 }} />
          {back && ghost ? <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 22, overflow: 'hidden', pointerEvents: 'none' }}><View style={{ flex: 1, transform: [{ translateX: 6 }, { translateY: 6 }] }}><Photo faint photo={item.photo} uri={l.out.find((x) => x.angle === angle.id)?.uri} angle={angle.id} style={{ flex: 1, backgroundColor: 'transparent' }} /></View></View> : null}
          {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => <View key={`${x}${y}`} style={{ position: 'absolute', width: 34, height: 34, borderColor: C.yellow, [x ? 'right' : 'left']: 16, [y ? 'bottom' : 'top']: 16, [x ? 'borderRightWidth' : 'borderLeftWidth']: 4, [y ? 'borderBottomWidth' : 'borderTopWidth']: 4, [`border${y ? 'Bottom' : 'Top'}${x ? 'Right' : 'Left'}Radius`]: 10 }} />)}
        </View>
        <Row gap={8} style={{ justifyContent: 'center' }}>{ANGLES.map((a, i) => <Tap key={a.id} label={`${a.name}${done(a.id) ? ', taken' : ''}`} selected={i === at} onPress={() => setAt(i)} style={{ width: 58, height: 58, borderRadius: 14, borderWidth: 2, borderColor: i === at ? C.yellow : '#45585B', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>{done(a.id) ? <><Photo photo={item.photo} uri={done(a.id)?.uri} angle={a.id} damage={done(a.id)?.damage} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} /><View style={{ backgroundColor: C.green, borderRadius: 12 }}><Icon name="check" size={20} color={C.white} /></View></> : <T size={12} c={C.white} style={{ textAlign: 'center' }}>{a.name}</T>}</Tap>)}</Row>
      </View>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', padding: 16, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Tap label="Choose a photo" onPress={() => real(false)} style={{ width: 84, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2 }}><Icon name="image-outline" size={26} color={C.white} /><T size={12} c={C.white}>Gallery</T></Tap>
          <Tap label="Take photo" onPress={() => add(damage && angle.id === 'close' ? { damage: true } : {})} style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: C.white, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: C.yellow }} /></Tap>
          <Tap label="Use my camera" onPress={() => real(true)} style={{ width: 84, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2 }}><Icon name="camera-outline" size={26} color={C.white} /><T size={12} c={C.white}>My camera</T></Tap>
        </Row>
        <T size={12} c="#C5CFD0" style={{ textAlign: 'center' }}>The yellow button uses a sample photo.</T>
        {back ? <View style={{ backgroundColor: C.white, borderRadius: 14, paddingHorizontal: 14 }}><Switch label="Show pickup photo" on={ghost} onPress={() => setGhost(!ghost)} /><Switch label="Add a sample crack" on={damage} onPress={() => { setDamage(!damage); setShots(shots.filter((x) => x.angle !== 'close')); if (!damage) setAt(3); }} /></View> : null}
      </View>
    </View>
  );
}
