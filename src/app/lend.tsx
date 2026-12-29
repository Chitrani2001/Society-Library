import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { CATEGORIES } from '../../engine/data.ts';
import { addItem, resident, rupees, suggestDeposit } from '../../engine/engine.ts';
import type { Condition } from '../../engine/types.ts';
import { Unverified } from '@/components/lib';
import { Button, C, Card, Chip, Field, Icon, Page, Photo, Row, Stepper, Switch, T, useToast, type IconName } from '@/components/ui';
import { pickPhoto } from '@/lib/pick';
import { change, days, useApp, useSession } from '@/lib/store';

export default function Lend() {
  const s = useApp(); const { me } = useSession(); const toast = useToast();
  const [photo, setPhoto] = useState(''); const [name, setName] = useState(''); const [category, setCategory] = useState('tools'); const [condition, setCondition] = useState<Condition>('Good'); const [parts, setParts] = useState(''); const [about, setAbout] = useState('');
  const [value, setValue] = useState(''); const [own, setOwn] = useState<number>(); const [maxDays, setMax] = useState(3); const [instant, setInstant] = useState(false); const [gate, setGate] = useState(true); const [error, setError] = useState('');
  const deposit = own ?? suggestDeposit(Number(value) || 0);
  if (!resident(s, me).verified) return <Page title="Lend an item" back="/borrow"><Unverified /></Page>;
  const pick = async (camera: boolean) => { try { const uri = await pickPhoto(camera); if (uri) setPhoto(uri); } catch (e) { toast((e as Error).message); } };
  const save = () => { if (!photo) { setError('Add a photo of your item'); return; } try { const i = change((x) => addItem(x, me, { name: name.trim(), category, condition, about: about.trim(), parts: parts.split(',').map((p) => p.trim()).filter(Boolean), deposit, maxDays, instant, gate, photo })); toast('Your item is in the library'); router.replace(`/my-item/${i.id}`); } catch (e) { setError((e as Error).message); } };
  return (
    <Page title="Lend an item" back="/borrow" footer={<>{error ? <T w={600} c={C.red}>{error}</T> : null}<Button label="Add to the library" onPress={save} /></>}>
      <Card>{photo ? <Photo photo={photo} label="Your item" style={{ aspectRatio: 1.3, borderRadius: 16 }} /> : <View style={{ aspectRatio: 1.8, borderRadius: 16, backgroundColor: C.pale, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#A9A49A', alignItems: 'center', justifyContent: 'center', gap: 4 }}><Icon name="camera-plus-outline" size={34} color={C.ink} /><T w={600}>Add a clear photo</T></View>}<Row><Button kind="line" style={{ flex: 1 }} icon="camera-outline" label="Camera" onPress={() => pick(true)} /><Button kind="line" style={{ flex: 1 }} icon="image-outline" label="Gallery" onPress={() => pick(false)} /></Row></Card>
      <Card><Field label="Name" value={name} onChangeText={setName} maxLength={50} placeholder="Hammer drill" /><T w={600}>Category</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>{CATEGORIES.map((c) => <Chip key={c.id} icon={c.icon as IconName} label={c.name} on={category === c.id} onPress={() => setCategory(c.id)} />)}</View>
        <T w={600}>Condition</T><Row gap={8}>{(['Like new', 'Good', 'Fair'] as const).map((c) => <Chip key={c} label={c} on={condition === c} onPress={() => setCondition(c)} />)}</Row>
        <Field label="What comes with it?" value={parts} onChangeText={setParts} maxLength={120} placeholder="Drill, chuck key, bit" hint="Separate with commas. Borrowers check this list." /><Field label="Anything to know? (optional)" value={about} onChangeText={setAbout} maxLength={160} placeholder="Use between 9 AM and 6 PM" /></Card>
      <Card><Field label="What would a new one cost?" keyboardType="number-pad" inputMode="numeric" value={value} onChangeText={(v) => { setValue(v.replace(/\D/g, '').slice(0, 6)); setOwn(undefined); }} placeholder="₹" hint="We suggest a deposit from this. Borrowers do not see it." /><Stepper label="Deposit" value={deposit} set={setOwn} min={100} max={5000} step={100} show={rupees} /></Card>
      <Card><Stepper label="Longest loan" value={maxDays} set={setMax} min={1} max={14} show={days} /><Switch label="Approve instantly" text="Skip answering each request" on={instant} onPress={() => setInstant(!instant)} /><Switch label="Allow gate pickup" text="Leave it with the guard" on={gate} onPress={() => setGate(!gate)} /></Card>
    </Page>
  );
}
