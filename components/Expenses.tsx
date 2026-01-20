import React, { useState } from 'react';
import { Expense, Budget, FamilyMember, UserRole } from '../types';
import { DollarSign, Plus as PlusIcon, Filter } from 'lucide-react';

interface ExpensesProps {
  expenses: Expense[];
  budgets: Budget[];
  members: FamilyMember[];
  onAddExpense: (expense: Expense) => void;
  currentUser: FamilyMember;
}

const formatIDR = (value: number) => 
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const getWeekNumber = (d: Date) => {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  var weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return weekNo;
}

export const Expenses: React.FC<ExpensesProps> = ({ expenses, budgets, members, onAddExpense, currentUser }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Filter State
  const [viewMode, setViewMode] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterWeek, setFilterWeek] = useState(getWeekNumber(new Date()));

  // New Expense State
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(budgets[0]?.category || 'General');
  const [description, setDescription] = useState('');
  const [memberId, setMemberId] = useState(currentUser.id);
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) return;
    onAddExpense({
      id: crypto.randomUUID(),
      date: expenseDate,
      amount: parseFloat(amount),
      category,
      description,
      memberId
    });
    setAmount('');
    setDescription('');
    setShowAddModal(false);
  };

  const visibleExpenses = currentUser.role === UserRole.PARENT 
    ? expenses 
    : expenses.filter(e => e.memberId === currentUser.id);

  const filteredExpenses = visibleExpenses.filter(e => {
    const d = new Date(e.date);
    if (viewMode === 'DAILY') return e.date === selectedDate;
    if (viewMode === 'WEEKLY') return getWeekNumber(d) === filterWeek && d.getFullYear() === filterYear;
    if (viewMode === 'MONTHLY') return d.getMonth() === filterMonth && d.getFullYear() === filterYear;
    if (viewMode === 'YEARLY') return d.getFullYear() === filterYear;
    return false;
  });

  return (
    <div className="space-y-8">
      {/* High Contrast Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-slate-900 p-8 rounded-2xl shadow-xl border-l-8 border-emerald-500 text-white">
        <div>
            <h2 className="text-3xl font-black flex items-center gap-3">
            <DollarSign className="text-emerald-400" size={32} />
            Expenses & Budget
            </h2>
            <p className="text-emerald-100 font-medium mt-1">
                Overview for {
                  viewMode === 'DAILY' ? `Day ${selectedDate}` :
                  viewMode === 'WEEKLY' ? `Week ${filterWeek}, ${filterYear}` : 
                  viewMode === 'MONTHLY' ? `${MONTHS[filterMonth]} ${filterYear}` : 
                  `Year ${filterYear}`
                }
            </p>
        </div>

        <div className="flex flex-wrap gap-3 bg-slate-800 p-2 rounded-xl border border-slate-700">
             <div className="flex rounded-lg overflow-hidden border border-slate-600 bg-slate-900">
                {['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map(mode => (
                    <button 
                        key={mode}
                        onClick={() => setViewMode(mode as any)}
                        className={`px-3 py-2 text-xs font-bold uppercase tracking-wider transition-all ${viewMode === mode ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                    >
                        {mode.slice(0,1) + mode.slice(1,4).toLowerCase()}
                    </button>
                ))}
            </div>

            {viewMode === 'DAILY' && (
               <input 
                 type="date"
                 value={selectedDate}
                 onChange={(e) => setSelectedDate(e.target.value)}
                 className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2 text-sm font-bold text-white outline-none w-32"
               />
            )}

            {viewMode === 'WEEKLY' && (
                <select 
                    value={filterWeek}
                    onChange={(e) => setFilterWeek(parseInt(e.target.value))}
                    className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2 text-sm font-bold text-white outline-none"
                >
                    {Array.from({length: 52}, (_, i) => i + 1).map(w => <option key={w} value={w}>W{w}</option>)}
                </select>
            )}

            {(viewMode === 'MONTHLY') && (
                <select 
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(parseInt(e.target.value))}
                    className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2 text-sm font-bold text-white outline-none"
                >
                    {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
            )}
            
            {(viewMode !== 'DAILY') && (
                <select 
                    value={filterYear}
                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                    className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2 text-sm font-bold text-white outline-none"
                >
                    {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
            )}
            
            <button 
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors shadow-lg flex items-center gap-2 font-bold"
            >
            <PlusIcon size={18} />
            <span className="hidden md:inline">Add</span>
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Budget Overview Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-md border border-slate-200 p-8">
          <h3 className="text-xl font-black text-slate-900 mb-8 flex items-center gap-2">
            <span className="w-2 h-6 bg-slate-900 rounded-full"></span>
            Adherence ({viewMode})
          </h3>
          <div className="space-y-8">
            {budgets.map(budget => {
              const spent = filteredExpenses
                .filter(e => e.category === budget.category)
                .reduce((sum, e) => sum + e.amount, 0);
              
              let effectiveLimit = budget.limit;
              if (viewMode === 'DAILY') effectiveLimit = budget.limit / 30;
              if (viewMode === 'WEEKLY') effectiveLimit = budget.limit / 4;
              if (viewMode === 'YEARLY') effectiveLimit = budget.limit * 12;

              const percentage = Math.min((spent / effectiveLimit) * 100, 100);
              const isOver = spent > effectiveLimit;

              return (
                <div key={budget.category}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-bold text-slate-800 text-base">{budget.category}</span>
                    <span className={`font-bold font-mono ${isOver ? 'text-rose-600' : 'text-slate-600'}`}>
                      {formatIDR(spent)} <span className="text-slate-400 font-normal">/ {formatIDR(effectiveLimit)}</span>
                    </span>
                  </div>
                  <div className="h-5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div 
                      className={`h-full transition-all duration-700 ease-out flex items-center justify-end px-2 ${isOver ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${percentage}%` }}
                    >
                        {percentage > 20 && <span className="text-[10px] font-bold text-white opacity-90">{Math.round(percentage)}%</span>}
                    </div>
                  </div>
                </div>
              );
            })}
             {filteredExpenses.length === 0 && (
                <p className="text-center text-slate-400 py-8 font-medium">No expenses recorded for this period.</p>
             )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-1 bg-white rounded-2xl shadow-md border border-slate-200 p-6 flex flex-col h-[600px]">
          <h3 className="text-xl font-black text-slate-900 mb-6 border-b border-slate-100 pb-4">Transactions</h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
             {filteredExpenses.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(expense => {
               const member = members.find(m => m.id === expense.memberId);
               return (
                 <div key={expense.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                   <div>
                     <p className="font-bold text-slate-800 text-sm mb-1">{expense.description}</p>
                     <div className="flex items-center gap-2">
                       <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-500">{expense.category}</span>
                       <span className="text-xs text-slate-400 font-medium">{new Date(expense.date).toLocaleDateString()}</span>
                     </div>
                   </div>
                   <div className="text-right">
                     <p className="font-black text-slate-900 text-sm font-mono">{formatIDR(expense.amount)}</p>
                     <p className="text-xs text-slate-500 font-medium">{member?.name}</p>
                   </div>
                 </div>
               );
             })}
             {filteredExpenses.length === 0 && (
                 <div className="h-full flex items-center justify-center text-slate-400 font-medium italic">No transactions found</div>
             )}
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-2xl">
            <h3 className="text-2xl font-black text-slate-900 mb-6 border-b pb-4 border-slate-100">Add New Expense</h3>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Date</label>
                <input 
                  type="date" 
                  required
                  value={expenseDate}
                  onChange={e => setExpenseDate(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-300 p-2.5 font-medium focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Amount (Rp)</label>
                <input 
                  type="number" 
                  step="1000" 
                  required
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-300 p-2.5 font-medium focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="e.g. 50000"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
                <input 
                  type="text" 
                  required
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-300 p-2.5 font-medium focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="e.g. Weekly Groceries"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Category</label>
                <select 
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-300 p-2.5 font-medium focus:ring-emerald-500 focus:border-emerald-500"
                >
                  {budgets.map(b => (
                    <option key={b.category} value={b.category}>{b.category}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Who Spent It?</label>
                <select 
                  value={memberId}
                  onChange={e => setMemberId(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-300 p-2.5 font-medium focus:ring-emerald-500 focus:border-emerald-500"
                >
                  {members.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4 pt-6">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 border-2 border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 font-bold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-bold shadow-lg transition-colors"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
