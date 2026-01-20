export enum View {
  DASHBOARD = 'DASHBOARD',
  AGENDA = 'AGENDA',
  EXPENSES = 'EXPENSES',
  GROCERIES = 'GROCERIES',
  NOTES = 'NOTES'
}

export enum UserRole {
  PARENT = 'Parent',
  CHILD = 'Child'
}

export interface FamilyMember {
  id: string;
  name: string;
  role: UserRole;
  avatarColor: string;
  avatarUrl?: string; // Optional image URL
}

export interface Expense {
  id: string;
  date: string; // ISO String
  category: string;
  amount: number;
  description: string;
  memberId: string;
}

export interface Budget {
  category: string;
  limit: number;
}

export interface Activity {
  id: string;
  memberId: string;
  date: string; // ISO String YYYY-MM-DD
  time: string;
  title: string;
  completed: boolean;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  completed: boolean;
  addedBy: string;
  createdAt: string; // ISO String
  purchasedAt?: string; // ISO String, if completed
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string; // ISO String
  authorId: string;
}

export interface AIAnalysisResult {
  summary: string;
  feedback: string;
  score: number;
  actionItems: string[];
  generatedAt: string; // Timestamp of generation
}

export type AnalysisHistory = Record<string, AIAnalysisResult>;

export interface Notification {
  id: string;
  type: 'ALERT' | 'REMINDER' | 'INFO'; // ALERT = Red, REMINDER = Amber, INFO = Blue
  title: string;
  message: string;
  linkTo?: View;
}
