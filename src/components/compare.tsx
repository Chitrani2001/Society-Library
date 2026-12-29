import { useState } from 'react';
import { PanResponder, View } from 'react-native';
import { ANGLES } from '../../engine/engine.ts';
import type { Angle, Loan } from '../../engine/types.ts';
import { C, Chip, Icon, Photo, Row, T, Tap } from './ui';

type Pin = { x: number; y: number };
/** Pickup and return photos in one frame. Drag the line to compare; tap to mark a spot when asked. */
export function Compare({ loan, photo, angle, setAngle, pin, onPin }: { loan: Loan; photo: string; angle: Angle; setAngle: (a: Angle) => void; pin?: Pin; onPin?: (p: Pin) => void }) {
  const [cut, setCut] = useState(0.5); const [size, setSize] = useState(0);
  const at = (x: number) => { if (size) setCut(Math.min(1, Math.max(0, x / size))); };
  const pan = PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const { locationX, locationY } = e.nativeEvent; if (onPin && size) { onPin({ x: locationX / size, y: locationY / size }); setCut(0); } else at(locationX); },
    onPanResponderMove: (e) => { if (!onPin) at(e.nativeEvent.locationX); } });
  const get = (w: 'out' | 'back') => loan[w].find((x) => x.angle === angle);
  return (
    <View style={{ gap: 10 }}>
      <View onLayout={(e) => setSize(e.nativeEvent.layout.width)} accessible accessibilityLabel={`${ANGLES.find((a) => a.id === angle)!.name}. Pickup on the left, return on the right`} style={{ aspectRatio: 1, borderRadius: 20, overflow: 'hidden' }}>
        <View style={{ flex: 1, pointerEvents: 'none' }}>
          <Photo photo={photo} uri={get('back')?.uri} angle={angle} damage={get('back')?.damage} style={{ flex: 1 }} />
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${cut * 100}%`, overflow: 'hidden' }}><Photo photo={photo} uri={get('out')?.uri} angle={angle} damage={get('out')?.damage} style={{ width: size, height: size }} /></View>
          {cut > 0.2 ? <Tag side="left">Pickup</Tag> : null}{cut < 0.8 ? <Tag side="right">Return</Tag> : null}
          {cut > 0 && cut < 1 ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${cut * 100}%`, width: 3, marginLeft: -1.5, backgroundColor: C.white, justifyContent: 'flex-end', paddingBottom: 18, alignItems: 'center' }}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon name="arrow-left-right" size={22} color={C.ink} /></View></View> : null}
          {pin ? <View style={{ position: 'absolute', left: `${pin.x * 100}%`, top: `${pin.y * 100}%`, width: 56, height: 56, marginLeft: -28, marginTop: -28, borderRadius: 28, borderWidth: 4, borderColor: '#FF3B50' }} /> : null}
        </View>
        <View {...pan.panHandlers} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, cursor: 'pointer', touchAction: 'none' } as object} />
      </View>
      <Row gap={8} style={{ justifyContent: 'center' }}><Chip label="Pickup" on={cut === 1} onPress={() => setCut(1)} /><Chip label="Both" on={cut === 0.5} onPress={() => setCut(0.5)} /><Chip label="Return" on={cut === 0} onPress={() => setCut(0)} /></Row>
      <Row gap={8}>{ANGLES.map((a) => <Tap key={a.id} role="tab" label={a.name} selected={a.id === angle} onPress={() => { setAngle(a.id); }} style={{ flex: 1, gap: 4 }}><Photo photo={photo} uri={loan.back.find((x) => x.angle === a.id)?.uri} angle={a.id} damage={loan.back.find((x) => x.angle === a.id)?.damage} style={{ aspectRatio: 1, borderRadius: 12, borderWidth: 3, borderColor: a.id === angle ? C.ink : 'transparent' }} /><T size={12} w={a.id === angle ? 600 : 400} style={{ textAlign: 'center' }}>{a.name}</T></Tap>)}</Row>
    </View>
  );
}
const Tag = ({ children, side }: { children: string; side: 'left' | 'right' }) => <View style={{ position: 'absolute', [side]: 12, top: 12, backgroundColor: 'rgba(6,45,51,0.85)', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 }}><T w={600} size={13} c={C.white}>{children}</T></View>;
