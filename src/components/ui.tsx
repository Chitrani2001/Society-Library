import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, Stack, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import type { Angle, Resident, State } from '../../engine/types.ts';
import { change, frame } from '@/lib/store';
import { photoOf } from '@/lib/photos';

export const Icon = MaterialCommunityIcons;
export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Colours read from Mygate's own store screenshots, 29 Dec 2026.
export const C = {
  bg: '#E9E5DE', card: '#FFFFFF', yellow: '#FFDF00', ink: '#062D33', text: '#1B1B1B', soft: '#5C6163', line: '#E4E0D9', tile: '#E9E5DE', pale: '#F4F2EE',
  green: '#1C8A37', greenBg: '#E3F5E7', red: '#C62A3C', redBg: '#FDE9EB', blue: '#B9E0F2', blueBg: '#E6F4FB', blueInk: '#0E5A7D', amberBg: '#FFF6C2', amberInk: '#6B5700', white: '#FFFFFF',
};
export const shadow: ViewStyle = { boxShadow: '0px 2px 8px rgba(6,45,51,0.08)' };

type Weight = 400 | 500 | 600 | 700;
const FACE = { 400: 'Archivo_400Regular', 500: 'Archivo_500Medium', 600: 'Archivo_600SemiBold', 700: 'Archivo_700Bold' } as const;
export function T({ children, w = 400, size = 14, c = C.text, style, lines, head }: { children: ReactNode; w?: Weight; size?: number; c?: string; style?: StyleProp<TextStyle>; lines?: number; head?: boolean }) {
  return <Text role={head ? 'heading' : undefined} numberOfLines={lines} style={[{ fontFamily: FACE[w], fontSize: size, lineHeight: Math.round(size * 1.35), color: c }, style]}>{children}</Text>;
}
export const Row = ({ children, style, gap = 10, testID }: { testID?: string; children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View testID={testID} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;

export function Tap({ children, label, onPress, style, disabled, selected, testID, role = 'button' }: { testID?: string; children: ReactNode; label: string; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; selected?: boolean; role?: 'button' | 'tab' | 'radio' | 'checkbox' | 'switch' | 'link' }) {
  return (
    <Pressable testID={testID} role={role} accessibilityLabel={label} aria-disabled={disabled} disabled={disabled} onPress={onPress}
      aria-checked={role === 'radio' || role === 'checkbox' || role === 'switch' ? !!selected : undefined} aria-selected={role === 'tab' ? !!selected : undefined} aria-pressed={role === 'button' ? selected : undefined}
      style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>{children}</Pressable>
  );
}
export function Button({ label, onPress, kind = 'main', disabled, icon, style }: { label: string; onPress?: () => void; kind?: 'main' | 'line' | 'red' | 'green' | 'plain'; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const look = { main: [C.yellow, C.ink, C.yellow], line: [C.white, C.ink, '#9AA5A6'], red: [C.white, C.red, C.red], green: ['#1C8A37', C.white, '#1C8A37'], plain: ['transparent', C.ink, 'transparent'] }[kind];
  return (
    <Tap testID="ui:Button" label={label} onPress={onPress} disabled={disabled} style={[{ minHeight: 48, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 8, backgroundColor: disabled ? '#E4E1DB' : look[0], borderWidth: 1, borderColor: disabled ? '#E4E1DB' : look[2], flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }, style]}>
      {icon ? <Icon name={icon} size={20} color={disabled ? '#6E7273' : look[1]} /> : null}<T w={600} size={15} c={disabled ? '#6E7273' : look[1]} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</T>
    </Tap>
  );
}
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ backgroundColor: C.card, borderRadius: 18, padding: 16, gap: 12 }, shadow, style]}>{children}</View>;
export const Title = ({ children, action, onPress }: { children: string; action?: string; onPress?: () => void }) => (
  <Row style={{ justifyContent: 'space-between', minHeight: 32 }}><T head w={600} size={17}>{children}</T>{action ? <Tap label={`${action}: ${children}`} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}><Row gap={4}><T w={600} c={C.ink}>{action}</T><View style={{ backgroundColor: C.yellow, borderRadius: 10 }}><Icon name="chevron-right" size={18} color={C.ink} /></View></Row></Tap> : null}</Row>
);
export function Pill({ children, tone = 'grey', icon }: { children: string; tone?: Tone; icon?: IconName }) {
  const [bg, ink] = TONES[tone];
  return <Row testID="ui:Tag" gap={4} style={{ backgroundColor: bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' }}>{icon ? <Icon name={icon} size={14} color={ink} /> : null}<T w={600} size={12} c={ink}>{children}</T></Row>;
}
export type Tone = 'grey' | 'green' | 'red' | 'blue' | 'amber' | 'yellow';
export const TONES: Record<Tone, [string, string]> = { grey: [C.pale, '#4B5152'], green: [C.greenBg, '#136628'], red: [C.redBg, '#A81D2E'], blue: [C.blueBg, C.blueInk], amber: [C.amberBg, C.amberInk], yellow: [C.yellow, C.ink] };
export function Note({ children, tone = 'blue', icon = 'information-outline' }: { children: ReactNode; tone?: Tone; icon?: IconName }) {
  return <Row testID="ui:Note" style={{ backgroundColor: TONES[tone][0], borderRadius: 12, padding: 12, alignItems: 'flex-start' }}><Icon name={icon} size={20} color={TONES[tone][1]} /><T c={TONES[tone][1]} style={{ flex: 1 }}>{children}</T></Row>;
}
export function Chip({ label, on, onPress, icon, count }: { label: string; on?: boolean; onPress: () => void; icon?: IconName; count?: number }) {
  return (
    <Tap testID="ui:Chip" label={label} selected={on} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Row gap={6} style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: on ? C.ink : C.white, borderWidth: 1, borderColor: on ? C.ink : '#D3CEC5' }}>{icon ? <Icon name={icon} size={17} color={on ? C.white : C.ink} /> : null}<T w={500} size={13} c={on ? C.white : C.ink}>{label}</T>{count ? <View style={{ backgroundColor: C.yellow, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}><T w={700} size={11} c={C.ink}>{count}</T></View> : null}</Row>
    </Tap>
  );
}
export function Choice({ title, text, on, onPress, disabled, icon }: { title: string; text?: string; on: boolean; onPress: () => void; disabled?: boolean; icon?: IconName }) {
  return (
    <Tap testID="ui:Option" role="radio" label={title} selected={on} disabled={disabled} onPress={onPress} style={{ borderWidth: on ? 2 : 1, borderColor: on ? C.ink : '#D3CEC5', borderRadius: 14, padding: on ? 12 : 13, backgroundColor: disabled ? C.pale : C.white }}>
      <Row>{icon ? <Icon name={icon} size={24} color={disabled ? '#8B9091' : C.ink} /> : null}<View style={{ flex: 1 }}><T w={600} size={15} c={disabled ? C.soft : C.text}>{title}</T>{text ? <T size={13} c={C.soft}>{text}</T> : null}</View><Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={on ? C.ink : '#8B9091'} /></Row>
    </Tap>
  );
}
export const Field = ({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) => (
  <View style={{ gap: 6 }}><T w={600}>{label}</T><TextInput accessibilityLabel={label} placeholderTextColor="#6E7273" {...props} style={[{ minHeight: 48, borderWidth: 1, borderColor: '#B9B4AB', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: FACE[400], fontSize: 15, color: C.text, backgroundColor: C.white }, style]} />{hint ? <T size={13} c={C.soft}>{hint}</T> : null}</View>
);
export function Stepper({ label, value, set, min, max, step = 1, show }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step?: number; show: (n: number) => string }) {
  const b = (d: number, icon: IconName, word: string) => { const off = d < 0 ? value <= min : value >= max; return <Tap label={`${word} ${label.toLowerCase()}`} disabled={off} onPress={() => set(Math.min(max, Math.max(min, value + d)))} style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: off ? C.pale : C.tile, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={22} color={off ? '#9A9E9F' : C.ink} /></Tap>; };
  return <Row style={{ justifyContent: 'space-between' }}><T w={600} style={{ flex: 1 }}>{label}</T>{b(-step, 'minus', 'Less')}<T w={600} size={16} style={{ minWidth: 70, textAlign: 'center' }}>{show(value)}</T>{b(step, 'plus', 'More')}</Row>;
}
export function Switch({ label, text, on, onPress }: { label: string; text?: string; on: boolean; onPress: () => void }) {
  return <Tap role="switch" label={label} selected={on} onPress={onPress} style={{ minHeight: 48, justifyContent: 'center' }}><Row><View style={{ flex: 1 }}><T w={600}>{label}</T>{text ? <T size={13} c={C.soft}>{text}</T> : null}</View><View testID="ui:Switch" style={{ width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? C.green : '#8B9091', alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.white }} /></View></Row></Tap>;
}
export const Avatar = ({ who, size = 40 }: { who: Pick<Resident, 'name' | 'color'>; size?: number }) => (
  <View testID="ui:Avatar" aria-hidden style={{ width: size, height: size, borderRadius: size, backgroundColor: who.color, alignItems: 'center', justifyContent: 'center' }}><T w={600} size={Math.round(size * 0.36)} c={C.ink}>{who.name.split(' ').map((x) => x[0]).join('')}</T></View>
);
export const Person = ({ who, extra, right }: { who: Resident; extra?: string; right?: ReactNode }) => (
  <Row><Avatar who={who} /><View style={{ flex: 1 }}><Row gap={5}><T w={600} size={15}>{who.name}</T>{who.verified ? <Icon name="check-decagram" size={16} color={C.green} accessibilityLabel="Verified resident" /> : null}</Row><T size={13} c={C.soft}>{who.flat}{extra ? ` · ${extra}` : ''}</T></View>{right}</Row>
);
export const Stars = ({ n }: { n: number }) => <Row testID="ui:Rating" gap={3}><Icon name="star" size={14} color="#D97A00" /><T w={600} size={13}>{n.toFixed(1)}</T></Row>;

// Photos --------------------------------------------------------------------
const CROP: Record<Angle, ViewStyle['transform']> = { front: [], side: [{ scale: 1.5 }, { translateX: '14%' }], parts: [{ scale: 1.7 }, { translateX: '-16%' }, { translateY: '-14%' }], close: [{ scale: 2.2 }, { translateX: '-9%' }, { translateY: '13%' }] };
/** A real photo when there is one, or the item's sample photo framed for this angle. */
export function Photo({ photo, uri, angle = 'front', damage, style, label, faint }: { photo: string; uri?: string; angle?: Angle; damage?: boolean; style?: StyleProp<ViewStyle>; label?: string; faint?: boolean }) {
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: '#DDD8CF' }, style]}>
      <Image source={uri ? { uri } : photoOf(photo)} contentFit="cover" accessibilityLabel={label} style={[StyleSheet.absoluteFill, { opacity: faint ? 0.45 : 1 }, uri ? null : { transform: CROP[angle] }]} />
      {damage ? <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><Path d="M38 34l9 10-3 7 11 6 2 10 9 5M47 44l9-4 6 3M55 57l10-3M44 51l-9 3" stroke="#160E08" strokeWidth={1.7} fill="none" strokeLinejoin="round" /><Path d="M39 33.500l9 10-3 7 11 6 2 10 9 5" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={0.5} fill="none" /></Svg> : null}
    </View>
  );
}

// Page ----------------------------------------------------------------------
/** The soft yellow and blue light behind Mygate's beige screens. */
const Glow = () => (
  <Svg style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="none">
    <Defs><RadialGradient id="gy"><Stop offset="0" stopColor="#FFE34D" stopOpacity={0.6} /><Stop offset="1" stopColor="#FFE34D" stopOpacity={0} /></RadialGradient><RadialGradient id="gb"><Stop offset="0" stopColor="#A9D8EE" stopOpacity={0.75} /><Stop offset="1" stopColor="#A9D8EE" stopOpacity={0} /></RadialGradient></Defs>
    <Ellipse cx={0} cy={58} rx={52} ry={44} fill="url(#gy)" /><Ellipse cx={100} cy={82} rx={58} ry={52} fill="url(#gb)" />
  </Svg>
);
const Toast = createContext<(text: string) => void>(() => {});
export const useToast = () => useContext(Toast);
/** Runs an engine action, and shows its message when it is refused. */
export function useAct() {
  const toast = useToast();
  return (run: (s: State) => unknown, done?: string) => { try { change(run); if (done) toast(done); return true; } catch (e) { toast((e as Error).message); return false; } };
}
export function ToastProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState(''); const { bottom } = useSafeAreaInsets();
  useEffect(() => { if (!text) return; const t = setTimeout(() => setText(''), 3600); return () => clearTimeout(t); }, [text]);
  return <Toast.Provider value={setText}>{children}{text ? <View style={{ pointerEvents: 'none', position: 'absolute', left: 16, right: 16, bottom: bottom + 92, alignItems: 'center' }}><View role="alert" style={{ backgroundColor: C.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 420 }}><T w={500} c={C.white}>{text}</T></View></View> : null}</Toast.Provider>;
}
export const goBack = (to: Href) => (router.canGoBack() ? router.back() : router.replace(to));
export const IconTap = ({ icon, label, onPress, badge, color = C.ink }: { icon: IconName; label: string; onPress?: () => void; badge?: number; color?: string }) => (
  <Tap label={badge ? `${label}, ${badge} new` : label} onPress={onPress} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={24} color={color} />{badge ? <View style={{ position: 'absolute', top: 5, right: 4, backgroundColor: '#D5293D', borderRadius: 9, minWidth: 17, height: 17, paddingHorizontal: 4, alignItems: 'center' }}><T w={700} size={11} c={C.white}>{badge}</T></View> : null}</Tap>
);
const NARROW: ViewStyle = { width: '100%', maxWidth: 560, alignSelf: 'center' };
export function Page({ children, title, back, right, footer, glow, header, pad = 16 }: { children: ReactNode; title?: string; back?: Href; right?: ReactNode; footer?: ReactNode; glow?: boolean; header?: ReactNode; pad?: number }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ headerShown: false, title: title ?? 'Society Library' }} /><StatusBar style="dark" />
      {glow ? <Glow /> : null}
      <View style={{ paddingTop: top + (frame ? 14 : 4) }}>
        <View style={NARROW}>{header ?? <Row style={{ minHeight: 52, paddingLeft: back ? 4 : 16, paddingRight: 8 }} gap={2}>{back ? <IconTap icon="arrow-left" label="Back" onPress={() => goBack(back)} /> : null}<T head w={600} size={18} lines={1} style={{ flex: 1 }}>{title}</T>{right}</Row>}</View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[NARROW, { padding: pad, paddingTop: 8, paddingBottom: 32 + (footer ? 0 : bottom), gap: 14 }]}>{children}</ScrollView>
      {footer ? <View style={{ backgroundColor: C.white, borderTopWidth: 1, borderColor: C.line, paddingBottom: bottom }}><View style={[NARROW, { padding: 12, paddingHorizontal: 16, gap: 10 }]}>{footer}</View></View> : null}
    </View>
  );
}
export function Sheet({ open, close, title, children, footer }: { open: boolean; close: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />
        <View role="dialog" aria-label={title} style={[NARROW, { backgroundColor: C.white, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '88%' }]}>
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: '#CFCBC4', alignSelf: 'center', marginTop: 8 }} />
          <Row style={{ paddingLeft: 18, paddingRight: 8, minHeight: 50 }}><T head w={600} size={18} style={{ flex: 1 }}>{title}</T><IconTap icon="close" label="Close" onPress={close} /></Row>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 18, paddingTop: 4, gap: 18 }}>{children}</ScrollView>
          {footer ? <View style={{ padding: 14, paddingBottom: 14 + bottom, borderTopWidth: 1, borderColor: C.line }}>{footer}</View> : <View style={{ height: bottom }} />}
        </View>
      </View>
    </Modal>
  );
}
export const Empty = ({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) => (
  <Card style={{ alignItems: 'center', paddingVertical: 28 }}><View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={32} color={C.ink} /></View><T w={600} size={17} style={{ textAlign: 'center' }}>{title}</T><T c={C.soft} style={{ textAlign: 'center' }}>{text}</T>{children}</Card>
);
