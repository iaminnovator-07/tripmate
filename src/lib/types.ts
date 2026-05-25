import type { Timestamp } from "firebase/firestore";

export interface AppUser {
  uid: string;
  fullName: string;
  email: string;
  photoURL?: string;
  upiId?: string;
  createdAt?: Timestamp;
}

export interface TripMember {
  uid: string;
  fullName: string;
  email: string;
  photoURL?: string;
  upiId?: string;
}

export interface Trip {
  id: string;
  name: string;
  description?: string;
  imageURL?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
  joinCode: string;
  ownerId: string;
  memberIds: string[];
  members: Record<string, TripMember>;
  createdAt?: Timestamp;
}

export interface ExpenseSplit {
  uid: string;
  share: number; // amount this person owes for this expense
}

export interface Expense {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  category: string;
  paidBy: string; // uid
  splits: ExpenseSplit[]; // sum must equal amount
  receiptURL?: string;
  note?: string;
  createdAt?: Timestamp;
  createdBy: string;
}

export interface ChatMessage {
  id: string;
  tripId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  text?: string;
  imageURL?: string;
  createdAt?: Timestamp;
  readBy?: string[];
}

export interface UserSettings {
  notificationEnabled?: boolean;
  smartSettlement?: boolean;
  publicProfile?: boolean;
  theme?: "dark" | "light";
  showBadges?: boolean;
  compactView?: boolean;
}

export interface AppUser {
  uid: string;
  fullName: string;
  email: string;
  photoURL?: string;
  upiId?: string;
  createdAt?: Timestamp;
  settings?: UserSettings;
}

export interface Memory {
  id: string;
  tripId: string;
  imageURL: string;
  caption?: string;
  uploaderId: string;
  uploaderName: string;
  createdAt?: Timestamp;
}

export interface SettlementRecord {
  id: string;
  tripId: string;
  fromUid: string;
  toUid: string;
  amount: number;
  status: "pending" | "paid";
  createdAt?: Timestamp;
  paidAt?: Timestamp;
}

export const EXPENSE_CATEGORIES = [
  "Food",
  "Travel",
  "Stay",
  "Activities",
  "Shopping",
  "Other",
] as const;
