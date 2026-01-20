import React, { useState, useMemo, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { Sparkles, TrendingUp, Calendar, ShoppingCart, StickyNote, CheckCircle, Database, RefreshCw, UserCircle, Clock, Users, ChevronDown } from 'lucide-react';
import { Expense, Budget, AIAnalysisResult, Activity, GroceryItem, Note, AnalysisHistory, FamilyMember, UserRole } from '../types';
import { analyzeFamilyOverview } from '../services/geminiService';

interface DashboardProps {
  expenses: Expense[];
  budgets: Budget[];
  activities: Activity[];
  groceries: GroceryItem[];
  notes: Note[];
  analysisHistory: AnalysisHistory;
  onUpdateHistory: (key: string, result: AIAnalysisResult) => void;
  currentUser: FamilyMember;
  members?: FamilyMember[]; // Needed for Parent dropdown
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

export const Dashboard: React.FC<DashboardProps> = ({ 
    expenses, budgets, activities, groceries, notes, analysisHistory, onUpdateHistory, currentUser, members = []
}) => {
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  
  // View Control
  const [periodType, setPeriodType] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedWeek, setSelectedWeek] = useState(getWeekNumber(new Date()));

  // Analysis Context (Only for Parents)
  const [analysisTarget, setAnalysisTarget] = useState<string>('FAMILY');
  const isParent = currentUser.role === UserRole.PARENT;

  useEffect(() => {
    if (!isParent) {
        setAnalysisTarget(currentUser.id);
    }
  }, [isParent, currentUser.id]);

  const effectiveTargetId = isParent ? analysisTarget : currentUser.id;

  // --- Filtering Data for Visuals & Analysis ---
  const filterData = <T extends { date?: string; updatedAt?: string; purchasedAt?: string; memberId?: string; addedBy?: string; authorId?: string }>(items: T[]) => {
      return items.filter(item => {
          // 1. Time Filter
          const dateStr = item.date || item.updatedAt || item.purchasedAt;
          if (!dateStr) return false;
          const d = new Date(dateStr);
          
          let timeMatch = false;
          if (periodType === 'DAILY') timeMatch = dateStr.startsWith(selectedDate);
          else if (periodType === 'WEEKLY') timeMatch = d.getFullYear() === selectedYear && getWeekNumber(d) === selectedWeek;
          else if (periodType === 'MONTHLY') timeMatch = d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
          else if (periodType === 'YEARLY') timeMatch = d.getFullYear() === selectedYear;
          
          if (!timeMatch) return false;

          // 2. Role/Target Filter
          if (effectiveTargetId === 'FAMILY') return true; 
          const ownerId = item.memberId || item.addedBy || item.authorId;
          return ownerId === effectiveTargetId;
      });
  };

  const filteredExpenses = useMemo(() => filterData(expenses), [expenses, periodType, selectedDate, selectedYear, selectedMonth, selectedWeek, effectiveTargetId]);
  const filteredActivities = useMemo(() => filterData(activities), [activities, periodType, selectedDate, selectedYear, selectedMonth, selectedWeek, effectiveTargetId]);
  const filteredGroceries = useMemo(() => filterData(groceries.filter(g => g.purchasedAt)), [groceries, periodType, selectedDate, selectedYear, selectedMonth, selectedWeek, effectiveTargetId]);
  const filteredNotes = useMemo(() => filterData(notes), [notes, periodType, selectedDate, selectedYear, selectedMonth, selectedWeek, effectiveTargetId]);

  // --- Automatic Analysis Effect ---
  useEffect(() => {
    const triggerAnalysis = async () => {
        let periodKey = '';
        let periodContext = '';

        if (periodType === 'DAILY') {
            periodKey = `D-${selectedDate}`;
            periodContext = `Day ${selectedDate}`;
        } else if (periodType === 'WEEKLY') {
            periodKey = `W-${selectedYear}-${selectedWeek}`;
            periodContext = `Week ${selectedWeek}, ${selectedYear}`;
        } else if (periodType === 'MONTHLY') {
            periodKey = `M-${selectedYear}-${selectedMonth}`;
            periodContext = `${MONTHS[selectedMonth]} ${selectedYear}`;
        } else {
            periodKey = `Y-${selectedYear}`;
            periodContext = `Year ${selectedYear}`;
        }
        
        const cacheKey = `${periodKey}-${effectiveTargetId}`;

        if (analysisHistory[cacheKey]) {
            setAnalysis(analysisHistory[cacheKey]);
            return;
        }

        setLoading(true);
        
        try {
            let targetProfile: FamilyMember | 'FAMILY' = 'FAMILY';
            if (effectiveTargetId !== 'FAMILY') {
                targetProfile = members.find(m => m.id === effectiveTargetId) || currentUser;
            }

            const result = await analyzeFamilyOverview(
                filteredExpenses, 
                budgets, 
                filteredActivities, 
                filteredGroceries, 
                filteredNotes,
                periodContext,
                targetProfile
            );
            
            const resultWithTimestamp = {
                ...result,
                generatedAt: new Date().toISOString()
            };

            setAnalysis(resultWithTimestamp);
            onUpdateHistory(cacheKey, resultWithTimestamp);
        } catch (e) {
            console.error("Auto-analysis failed", e);
        } finally {
            setLoading(false);
        }
    };

    const timer = setTimeout(triggerAnalysis, 800);
    return () => clearTimeout(timer);

  }, [periodType, selectedDate, selectedYear, selectedMonth, selectedWeek, analysisHistory, effectiveTargetId]); 

  // --- Trend/Chart Data ---
  const chartData = useMemo(() => {
    if (periodType === 'DAILY') {
        // For Daily: Show Spending by Category (Bar Chart)
        const categories = [...new Set(expenses.map(e => e.category))];
        return categories.map(cat => ({
            name: cat,
            Amount: filteredExpenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0)
        })).filter(d => d.Amount > 0);
    } 
    else if (periodType === 'WEEKLY') {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const data = days.map(d => ({ name: d, Amount: 0 }));
        filteredExpenses.forEach(e => {
            const d = new Date(e.date).getDay();
            data[d].Amount += e.amount;
        });
        return data;
    }
    else if (periodType === 'MONTHLY') {
      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const data = new Array(daysInMonth).fill(0).map((_, i) => ({ name: `${i + 1}`, Amount: 0 }));
      filteredExpenses.forEach(e => {
        const d = new Date(e.date).getDate() - 1;
        if (d >= 0 && d < daysInMonth) data[d].Amount += e.amount;
      });
      return data;
    } 
    else { // YEARLY
      const data = new Array(12).fill(0).map((_, i) => ({ name: MONTHS[i], Amount: 0 }));
      filteredExpenses.forEach(e => {
        const m = new Date(e.date).getMonth();
        data[m].Amount += e.amount;
      });
      return data;
    }
  }, [filteredExpenses, periodType, selectedDate, selectedYear, selectedMonth, selectedWeek, expenses]);

  const totalSpentInPeriod = filteredExpenses.reduce((sum, item) => sum + item.amount, 0);
  const totalBudgetBase = budgets.reduce((sum, item) => sum + item.limit, 0);
  
  let effectiveBudget = totalBudgetBase;
  if (periodType === 'YEARLY') effectiveBudget = totalBudgetBase * 12;
  if (periodType === 'WEEKLY') effectiveBudget = totalBudgetBase / 4;
  if (periodType === 'DAILY') effectiveBudget = totalBudgetBase / 30;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* High Contrast Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 bg-slate-900 p-8 rounded-2xl shadow-xl border-l-8 border-indigo-600">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tight">Dashboard</h2>
          <div className="mt-3 flex flex-col gap-1">
             <div className="flex items-center gap-2 text-indigo-200 font-medium">
                <UserCircle size={20} />
                <span>Hello, {currentUser.name} ({currentUser.role})</span>
             </div>
             
             {isParent && (
                 <div className="flex items-center gap-2 mt-2 bg-slate-800 p-1.5 rounded-lg w-fit border border-slate-700">
                    <span className="text-xs text-slate-400 uppercase font-bold pl-2">View As:</span>
                    <select 
                        value={analysisTarget}
                        onChange={(e) => setAnalysisTarget(e.target.value)}
                        className="bg-slate-900 text-white text-sm font-bold border border-slate-600 rounded-md py-1 px-2 outline-none focus:border-indigo-500"
                    >
                        <option value="FAMILY">Whole Family (Overview)</option>
                        <option disabled>──────────</option>
                        {members.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                    </select>
                 </div>
             )}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3 items-center bg-slate-800 p-2 rounded-xl border border-slate-700 shadow-inner">
           <div className="flex rounded-lg overflow-hidden border border-slate-600 bg-slate-900">
                <button 
                    onClick={() => setPeriodType('DAILY')}
                    className={`px-3 py-3 text-xs md:text-sm font-bold uppercase tracking-wider transition-all ${periodType === 'DAILY' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                >
                    Day
                </button>
                <button 
                    onClick={() => setPeriodType('WEEKLY')}
                    className={`px-3 py-3 text-xs md:text-sm font-bold uppercase tracking-wider transition-all border-l border-slate-700 ${periodType === 'WEEKLY' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                >
                    Week
                </button>
                <button 
                    onClick={() => setPeriodType('MONTHLY')}
                    className={`px-3 py-3 text-xs md:text-sm font-bold uppercase tracking-wider transition-all border-l border-slate-700 ${periodType === 'MONTHLY' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                >
                    Month
                </button>
                <button 
                    onClick={() => setPeriodType('YEARLY')}
                    className={`px-3 py-3 text-xs md:text-sm font-bold uppercase tracking-wider transition-all border-l border-slate-700 ${periodType === 'YEARLY' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                >
                    Year
                </button>
           </div>

           {/* Dynamic Filter Inputs */}
           {periodType === 'DAILY' && (
              <input 
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-sm font-bold text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
           )}

           {periodType === 'WEEKLY' && (
               <select 
               value={selectedWeek} 
               onChange={(e) => setSelectedWeek(parseInt(e.target.value))}
               className="px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-sm font-bold text-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:bg-slate-800"
             >
               {Array.from({length: 52}, (_, i) => i + 1).map(w => <option key={w} value={w}>Week {w}</option>)}
             </select>
           )}

           {periodType === 'MONTHLY' && (
             <select 
               value={selectedMonth} 
               onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
               className="px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-sm font-bold text-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:bg-slate-800"
             >
               {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
             </select>
           )}

           {(periodType === 'MONTHLY' || periodType === 'YEARLY' || periodType === 'WEEKLY') && (
            <select 
                value={selectedYear} 
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-sm font-bold text-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:bg-slate-800"
            >
                {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
           )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
            { title: 'Total Spending', icon: TrendingUp, val: formatIDR(totalSpentInPeriod), color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { title: 'Activities', icon: Calendar, val: filteredActivities.length, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { title: 'Groceries', icon: ShoppingCart, val: filteredGroceries.length, color: 'text-rose-600', bg: 'bg-rose-50' },
            { title: 'Notes', icon: StickyNote, val: filteredNotes.length, color: 'text-amber-600', bg: 'bg-amber-50' }
        ].map((card, idx) => (
            <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between hover:scale-[1.02] transition-transform">
                <div className="flex items-center gap-2 mb-2">
                    <div className={`p-2 rounded-lg ${card.bg} ${card.color}`}>
                        <card.icon size={18} />
                    </div>
                    <span className="text-xs font-bold text-slate-500 uppercase">{card.title}</span>
                </div>
                <div>
                   <p className="text-lg font-black text-slate-800">{card.val}</p>
                   {idx === 0 && (
                      <p className="text-[10px] text-slate-400 font-medium mt-1">
                          Limit: {formatIDR(effectiveBudget)}
                      </p>
                   )}
                </div>
            </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Trend Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-md border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
               <div className="w-2 h-6 bg-indigo-600 rounded-full"></div>
               {periodType === 'DAILY' ? 'Spending Breakdown (Category)' : 'Spending Trend'}
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {periodType === 'DAILY' ? (
                   <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 12, fontWeight: 600}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 12, fontWeight: 600}} tickFormatter={(val) => `${(val/1000).toFixed(0)}k`} />
                      <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} formatter={(value: number) => [formatIDR(value), 'Spent']} />
                      <Bar dataKey="Amount" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                   </BarChart>
                ) : (
                   <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 12, fontWeight: 600}} interval={periodType === 'MONTHLY' ? 2 : 0} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 12, fontWeight: 600}} tickFormatter={(val) => `${(val/1000000).toFixed(0)}M`} />
                      <Tooltip cursor={{stroke: '#4f46e5', strokeWidth: 2}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} formatter={(value: number) => [formatIDR(value), 'Spending']} />
                      <Area type="monotone" dataKey="Amount" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                   </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
        </div>

        {/* AI Advisor */}
        <div className="lg:col-span-1 bg-slate-900 text-white p-6 rounded-2xl shadow-xl border-t-8 border-indigo-500 flex flex-col h-fit sticky top-6">
          <div className="mb-6 flex justify-between items-start border-b border-slate-700 pb-4">
             <div>
                <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="text-indigo-400" fill="currentColor" />
                    <h3 className="text-xl font-bold">
                        {effectiveTargetId === 'FAMILY' ? 'Family Advisor' : 'Personal Advisor'}
                    </h3>
                </div>
                <p className="text-sm text-slate-400">
                   {periodType === 'DAILY' ? `Day: ${selectedDate}` : 
                    periodType === 'WEEKLY' ? `Week ${selectedWeek}` :
                    periodType === 'MONTHLY' ? `${MONTHS[selectedMonth]} ${selectedYear}` :
                    `Year ${selectedYear}`}
                </p>
             </div>
             {loading && <RefreshCw className="animate-spin text-indigo-400" />}
          </div>
          
          <div className="flex-1">
            {loading ? (
                 <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <div className="w-10 h-10 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
                    <p className="text-sm text-indigo-300 font-medium animate-pulse">Analyzing Data...</p>
                 </div>
            ) : !analysis ? (
              <div className="bg-slate-800 rounded-xl p-8 text-center border-2 border-dashed border-slate-700">
                <p className="text-slate-400 text-sm font-medium">Waiting for data...</p>
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 shadow-inner">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold text-slate-300 uppercase tracking-wide">
                        {effectiveTargetId === 'FAMILY' ? 'Household Score' : 'Personal Score'}
                    </span>
                    <span className={`text-3xl font-black ${analysis.score >= 80 ? 'text-emerald-400' : analysis.score >= 60 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {analysis.score}
                    </span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${analysis.score >= 80 ? 'bg-emerald-500' : analysis.score >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`} 
                      style={{ width: `${analysis.score}%` }}
                    />
                  </div>
                </div>
                <div className="text-slate-300 text-sm leading-relaxed bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-sm">
                  <p className="mb-2 font-semibold text-white">{analysis.summary}</p>
                  <p className="text-slate-400 border-t border-slate-700 pt-2 mt-2 italic">"{analysis.feedback}"</p>
                </div>
                <ul className="space-y-2">
                     {analysis.actionItems.slice(0, 3).map((item, idx) => (
                       <li key={idx} className="flex items-start space-x-2 text-xs text-slate-200 bg-slate-800 p-2.5 rounded-lg border border-slate-700">
                         <CheckCircle size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                         <span>{item}</span>
                       </li>
                     ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
