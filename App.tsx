import React, { useState, useEffect, useMemo } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { Agenda } from './components/Agenda';
import { Expenses } from './components/Expenses';
import { Groceries } from './components/Groceries';
import { Notes } from './components/Notes';
import { 
  View, UserRole, FamilyMember, Expense, Budget, Activity, GroceryItem, Note, AnalysisHistory, AIAnalysisResult, Notification
} from './types';

// Helper to get today/yesterday ISO string for mock data
const today = new Date().toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
const lastMonth = new Date(Date.now() - 86400000 * 30).toISOString().split('T')[0];

const INITIAL_MEMBERS: FamilyMember[] = [
  { id: 'u1', name: 'Dad', role: UserRole.PARENT, avatarColor: '#3b82f6', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix' },
  { id: 'u2', name: 'Mom', role: UserRole.PARENT, avatarColor: '#ec4899', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka' },
  { id: 'u3', name: 'Emma (12)', role: UserRole.CHILD, avatarColor: '#8b5cf6', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Willow' },
  { id: 'u4', name: 'Noah (8)', role: UserRole.CHILD, avatarColor: '#10b981', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver' },
  { id: 'u5', name: 'Liam (5)', role: UserRole.CHILD, avatarColor: '#f59e0b', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Leo' },
];

const INITIAL_BUDGETS: Budget[] = [
  { category: 'Groceries', limit: 8000000 },
  { category: 'Utilities', limit: 3000000 },
  { category: 'Entertainment', limit: 2500000 },
  { category: 'Transport', limit: 2000000 },
  { category: 'Education', limit: 5000000 },
];

const INITIAL_EXPENSES: Expense[] = [
  { id: 'e1', date: today, category: 'Groceries', amount: 1200000, description: 'Weekly Supermarket Run', memberId: 'u2' },
  { id: 'e2', date: today, category: 'Utilities', amount: 850000, description: 'Listrik Bill (PLN)', memberId: 'u1' },
  { id: 'e3', date: yesterday, category: 'Entertainment', amount: 450000, description: 'Cinema & Snacks', memberId: 'u1' },
  { id: 'e4', date: lastMonth, category: 'Groceries', amount: 3500000, description: 'Monthly Stock Up', memberId: 'u2' },
  { id: 'e5', date: lastMonth, category: 'Education', amount: 1200000, description: 'Piano Lessons', memberId: 'u2' },
];

const INITIAL_ACTIVITIES: Activity[] = [
  { id: 'a1', memberId: 'u3', date: today, time: '16:00', title: 'Piano Lesson', completed: false },
  { id: 'a2', memberId: 'u4', date: today, time: '17:00', title: 'Soccer Practice', completed: false },
  { id: 'a3', memberId: 'u2', date: yesterday, time: '18:00', title: 'Yoga Class', completed: true },
  { id: 'a4', memberId: 'u1', date: today, time: '19:00', title: 'Family Dinner', completed: false },
];

const INITIAL_GROCERIES: GroceryItem[] = [
  { id: 'g1', name: 'Rice (5kg)', quantity: '2 Bags', completed: false, addedBy: 'u2', createdAt: today },
  { id: 'g2', name: 'Eggs', quantity: '1 Tray', completed: true, addedBy: 'u2', createdAt: yesterday, purchasedAt: today },
  { id: 'g3', name: 'Tropical Fruits', quantity: '2 kg', completed: false, addedBy: 'u3', createdAt: today },
];

const INITIAL_NOTES: Note[] = [
  { id: 'n1', title: 'Bali Holiday Ideas', content: '1. Seminyak Villa\n2. Monkey Forest\n3. Beach Club sunset\n\nBudget target: 15 Million IDR', updatedAt: today, authorId: 'u1' },
  { id: 'n2', title: 'Wifi Password', content: 'RumahKeluarga123', updatedAt: yesterday, authorId: 'u1' },
];

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  
  // Application State
  const [members] = useState<FamilyMember[]>(INITIAL_MEMBERS);
  const [currentUser, setCurrentUser] = useState<FamilyMember>(INITIAL_MEMBERS[0]); // Default to Dad
  
  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [groceries, setGroceries] = useState<GroceryItem[]>(INITIAL_GROCERIES);
  const [notes, setNotes] = useState<Note[]>(INITIAL_NOTES);
  const [budgets] = useState<Budget[]>(INITIAL_BUDGETS);
  
  // Analysis History (Recap Database)
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisHistory>({});

  // Handlers
  const handleAddExpense = (expense: Expense) => setExpenses([...expenses, expense]);
  
  const handleAddActivity = (activity: Activity) => setActivities([...activities, activity]);
  const handleDeleteActivity = (id: string) => setActivities(activities.filter(a => a.id !== id));
  const handleToggleActivity = (id: string) => setActivities(activities.map(a => a.id === id ? { ...a, completed: !a.completed } : a));

  const handleAddItem = (item: GroceryItem) => setGroceries([...groceries, item]);
  const handleToggleItem = (id: string) => setGroceries(groceries.map(g => {
    if (g.id === id) {
      const isCompleting = !g.completed;
      return { 
        ...g, 
        completed: isCompleting, 
        purchasedAt: isCompleting ? new Date().toISOString() : undefined 
      };
    }
    return g;
  }));
  const handleDeleteItem = (id: string) => setGroceries(groceries.filter(g => g.id !== id));

  const handleAddNote = (note: Note) => setNotes([...notes, note]);
  const handleUpdateNote = (note: Note) => setNotes(notes.map(n => n.id === note.id ? note : n));

  const handleUpdateHistory = (key: string, result: AIAnalysisResult) => {
    setAnalysisHistory(prev => ({...prev, [key]: result}));
  };

  // --- Automatic Notification System ---
  const notifications = useMemo(() => {
    const alerts: Notification[] = [];

    // 1. Budget Alerts
    budgets.forEach(budget => {
        // Simple monthly check
        const currentMonth = new Date().getMonth();
        const spent = expenses
            .filter(e => e.category === budget.category && new Date(e.date).getMonth() === currentMonth)
            .reduce((sum, e) => sum + e.amount, 0);
        
        if (spent > budget.limit) {
            alerts.push({
                id: `budget-${budget.category}`,
                type: 'ALERT',
                title: 'Budget Exceeded',
                message: `Spending for ${budget.category} has exceeded the limit of IDR ${budget.limit.toLocaleString()}.`,
                linkTo: View.EXPENSES
            });
        }
    });

    // 2. Activity Reminders (Today)
    const todayStr = new Date().toISOString().split('T')[0];
    const todayActivities = activities.filter(a => a.date === todayStr && !a.completed);
    if (todayActivities.length > 0) {
        alerts.push({
            id: 'activities-today',
            type: 'REMINDER',
            title: 'Agenda Today',
            message: `You have ${todayActivities.length} pending activities today.`,
            linkTo: View.AGENDA
        });
    }

    // 3. Grocery Reminders
    const pendingGroceries = groceries.filter(g => !g.completed);
    if (pendingGroceries.length > 0) {
        alerts.push({
            id: 'groceries-pending',
            type: 'INFO',
            title: 'Shopping List',
            message: `${pendingGroceries.length} items are waiting to be purchased.`,
            linkTo: View.GROCERIES
        });
    }

    return alerts;
  }, [expenses, budgets, activities, groceries]);

  return (
    <Layout 
      currentView={currentView} 
      onChangeView={setCurrentView}
      currentUser={currentUser}
      members={members}
      onSwitchUser={setCurrentUser}
      notifications={notifications}
    >
      {currentView === View.DASHBOARD && (
        <Dashboard 
          expenses={expenses} 
          budgets={budgets}
          activities={activities}
          groceries={groceries}
          notes={notes}
          analysisHistory={analysisHistory}
          onUpdateHistory={handleUpdateHistory}
          currentUser={currentUser}
          members={members}
        />
      )}
      {currentView === View.AGENDA && (
        <Agenda 
          members={members} 
          activities={activities} 
          currentUser={currentUser}
          onAddActivity={handleAddActivity}
          onDeleteActivity={handleDeleteActivity}
          onToggleActivity={handleToggleActivity}
        />
      )}
      {currentView === View.EXPENSES && (
        <Expenses 
          expenses={expenses} 
          budgets={budgets} 
          members={members}
          currentUser={currentUser}
          onAddExpense={handleAddExpense}
        />
      )}
      {currentView === View.GROCERIES && (
        <Groceries 
          items={groceries}
          members={members}
          currentUser={currentUser}
          onAddItem={handleAddItem}
          onToggleItem={handleToggleItem}
          onDeleteItem={handleDeleteItem}
        />
      )}
      {currentView === View.NOTES && (
        <Notes 
          notes={notes}
          members={members}
          currentUser={currentUser}
          onAddNote={handleAddNote}
          onUpdateNote={handleUpdateNote}
        />
      )}
    </Layout>
  );
};

export default App;
