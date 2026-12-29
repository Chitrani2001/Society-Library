export type Resident = { id: string; name: string; flat: string; color: string; verified: boolean; since: number; lent: number; borrowed: number; onTime: number };
export type Condition = 'Like new' | 'Good' | 'Fair';
export type Item = {
  id: string; owner: string; category: string; name: string; about: string; parts: string[]; deposit: number; condition: Condition;
  maxDays: number; instant: boolean; gate: boolean; rating: number; loans: number; paused: boolean; blocked: number[]; photo: string;
};
export type Angle = 'front' | 'side' | 'parts' | 'close';
/** `uri` is a real photo. Without it the item's sample photo is shown, cropped for the angle. */
export type Shot = { angle: Angle; uri?: string; damage?: boolean };
export type Status =
  | 'REQUESTED' | 'APPROVED' | 'AT_GATE' | 'PICKUP_CHECK' | 'ON_LOAN' | 'RETURN_GATE' | 'INSPECT' | 'PROBLEM'
  | 'CLOSED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';
export type Problem = {
  kind: 'damaged' | 'parts' | 'broken' | 'late' | 'lost'; angle?: Angle; pin?: { x: number; y: number }; amount: number; note: string;
  stage: 'borrower' | 'owner' | 'committee'; reply?: string; since: number;
};
export type Loan = {
  id: string; itemId: string; owner: string; borrower: string; from: number; to: number; handover: 'door' | 'gate'; slot: string; pay: string;
  deposit: number; taken: number; released: number; status: Status; since: number; code: string; note: string;
  out: Shot[]; back: Shot[]; marks: string; atGate: boolean; extend: { to: number } | null; problem: Problem | null; verdict: { amount: number; reason: string; by: string } | null;
  rated: number; reminded: string[]; history: { at: number; text: string }[];
};
export type Alert = { id: number; to: string; at: number; title: string; text: string; link: string; read: boolean };
export type Filters = { q: string; categories: string[]; from: number | null; to: number | null; walk: number; deposit: number; conditions: string[]; instant: boolean; gate: boolean; rating: number; sort: 'near' | 'deposit' | 'rating' };
export type State = { now: number; seq: number; items: Item[]; loans: Loan[]; alerts: Alert[]; saved: Record<string, string[]>; residents: Resident[]; failNext: boolean };
