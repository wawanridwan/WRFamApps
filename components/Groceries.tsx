import React, { useState } from 'react';
import { GroceryItem, FamilyMember, UserRole } from '../types';
import { ShoppingCart, Check, X, Trash2, History, List, Plus } from 'lucide-react';

interface GroceriesProps {
  items: GroceryItem[];
  members: FamilyMember[];
  onAddItem: (item: GroceryItem) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  currentUser: FamilyMember;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const getWeekNumber = (d: Date) => {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  var weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return weekNo;
}

export const Groceries: React.FC<GroceriesProps> = ({ items, members, onAddItem, onToggleItem, onDeleteItem, currentUser }) => {
  const [viewMode, setViewMode] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');

  // History Filter
  const [historyType, setHistoryType] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterWeek, setFilterWeek] = useState(getWeekNumber(new Date()));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName) return;

    onAddItem({
      id: crypto.randomUUID(),
      name: newItemName,
      quantity: newItemQty,
      completed: false,
      addedBy: currentUser.id,
      createdAt: new Date().toISOString()
    });
    setNewItemName('');
    setNewItemQty('1');
  };

  // Visibility Filter
  const visibleItems = currentUser.role === UserRole.PARENT 
    ? items 
    : items.filter(i => i.addedBy === currentUser.id);

  const pendingItems = visibleItems.filter(i => !i.completed);
  
  const historyItems = visibleItems.filter(i => {
    if (!i.completed || !i.purchasedAt) return false;
    const d = new Date(i.purchasedAt);
    if (historyType === 'DAILY') return i.purchasedAt.startsWith(selectedDate);
    if (historyType === 'WEEKLY') return getWeekNumber(d) === filterWeek && d.getFullYear() === filterYear;
    if (historyType === 'MONTHLY') return d.getMonth() === filterMonth && d.getFullYear() === filterYear;
    if (historyType === 'YEARLY') return d.getFullYear() === filterYear;
    return false;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* High Contrast Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-slate-900 p-8 rounded-2xl shadow-xl border-l-8 border-rose-500 text-white gap-4">
        <h2 className="text-3xl font-black flex items-center gap-3">
            <ShoppingCart className="text-rose-400" size={32} />
            Groceries
        </h2>
        <div className="flex gap-2 bg-slate-800 p-1.5 rounded-xl border border-slate-700">
            <button 
                onClick={() => setViewMode('ACTIVE')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${viewMode === 'ACTIVE' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
                <List size={18} /> Active List
            </button>
            <button 
                onClick={() => setViewMode('HISTORY')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${viewMode === 'HISTORY' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
                <History size={18} /> History
            </button>
        </div>
      </div>

      {viewMode === 'ACTIVE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 bg-white rounded-2xl p-6 shadow-md border border-slate-200 h-fit sticky top-4">
                <div className="bg-rose-50 rounded-xl p-6 mb-6 text-center border border-rose-100">
                    <ShoppingCart size={48} className="text-rose-400 mx-auto mb-3" />
                    <h3 className="text-xl font-black text-rose-900 mb-1">Add Items</h3>
                    <p className="text-rose-700 text-sm font-medium">What do we need to buy?</p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-3">
                <input 
                    type="text" 
                    placeholder="Item Name (e.g., Milk)"
                    className="w-full rounded-xl border-2 border-slate-300 py-3 px-4 text-slate-900 font-bold focus:ring-rose-500 focus:border-rose-500"
                    value={newItemName}
                    onChange={e => setNewItemName(e.target.value)}
                />
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        placeholder="Qty"
                        className="w-24 rounded-xl border-2 border-slate-300 py-3 px-4 text-slate-900 font-bold focus:ring-rose-500 focus:border-rose-500 text-center"
                        value={newItemQty}
                        onChange={e => setNewItemQty(e.target.value)}
                    />
                    <button 
                        type="submit"
                        className="flex-1 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition-colors shadow-lg flex items-center justify-center gap-2"
                    >
                        <Plus size={20} /> Add
                    </button>
                </div>
                </form>
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl shadow-md border border-slate-200 p-8">
                <h3 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-sm font-bold">{pendingItems.length}</div>
                    To Buy
                </h3>
                <div className="space-y-3">
                    {pendingItems.length === 0 && (
                        <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                            <p className="text-slate-400 font-bold">
                                {currentUser.role === UserRole.PARENT ? "Everything bought! Good job." : "You have no pending items."}
                            </p>
                        </div>
                    )}
                    {pendingItems.map(item => (
                    <div key={item.id} className="group flex items-center justify-between p-4 bg-white rounded-xl transition-all border-2 border-slate-100 hover:border-indigo-200 hover:shadow-md">
                        <div className="flex items-center gap-4">
                        <button 
                            onClick={() => onToggleItem(item.id)}
                            className="w-8 h-8 rounded-lg border-2 border-slate-300 flex items-center justify-center text-transparent hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-500 transition-all"
                        >
                            <Check size={18} strokeWidth={3} />
                        </button>
                        <div>
                            <span className="font-bold text-slate-800 text-lg block">{item.name}</span>
                            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold uppercase tracking-wider">{item.quantity}</span>
                        </div>
                        </div>
                        <button onClick={() => onDeleteItem(item.id)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all p-2 hover:bg-rose-50 rounded-lg">
                        <Trash2 size={20} />
                        </button>
                    </div>
                    ))}
                </div>
            </div>
        </div>
      )}

      {viewMode === 'HISTORY' && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-8">
              <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 border-b border-slate-100 pb-6">
                  <h3 className="text-2xl font-black text-slate-900">Purchase History</h3>
                  <div className="flex flex-wrap gap-2">
                    <div className="flex rounded-lg overflow-hidden border border-slate-200">
                        {['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map(mode => (
                             <button 
                                key={mode} 
                                onClick={() => setHistoryType(mode as any)}
                                className={`px-3 py-1 text-xs font-bold ${historyType === mode ? 'bg-rose-500 text-white' : 'bg-slate-50 text-slate-500'}`}
                             >
                                 {mode.slice(0,1)}
                             </button>
                        ))}
                    </div>

                    {historyType === 'DAILY' && (
                         <input 
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-slate-50 border-2 border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none w-32"
                         />
                    )}
                    
                    {historyType === 'WEEKLY' && (
                         <select 
                            value={filterWeek}
                            onChange={(e) => setFilterWeek(parseInt(e.target.value))}
                            className="bg-slate-50 border-2 border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none"
                         >
                            {Array.from({length: 52}, (_, i) => i + 1).map(w => <option key={w} value={w}>W{w}</option>)}
                         </select>
                    )}

                    {historyType === 'MONTHLY' && (
                        <select 
                            value={filterMonth}
                            onChange={(e) => setFilterMonth(parseInt(e.target.value))}
                            className="bg-slate-50 border-2 border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none focus:border-rose-500"
                        >
                            {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                        </select>
                    )}

                    {historyType !== 'DAILY' && (
                        <select 
                            value={filterYear}
                            onChange={(e) => setFilterYear(parseInt(e.target.value))}
                            className="bg-slate-50 border-2 border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 outline-none focus:border-rose-500"
                        >
                            {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    )}
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {historyItems.length === 0 && <p className="col-span-full text-center text-slate-400 py-12 font-medium bg-slate-50 rounded-xl">No purchases found for this period.</p>}
                 {historyItems.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <Check size={16} strokeWidth={3} />
                        </div>
                        <div>
                            <span className="font-bold text-slate-500 line-through block">{item.name}</span>
                            <span className="text-xs text-slate-400 font-medium">Bought: {item.purchasedAt ? new Date(item.purchasedAt).toLocaleDateString() : '-'}</span>
                        </div>
                        </div>
                        <span className="text-xs bg-white border border-slate-200 text-slate-600 px-3 py-1 rounded-full font-bold">{item.quantity}</span>
                    </div>
                 ))}
              </div>
          </div>
      )}
    </div>
  );
};
