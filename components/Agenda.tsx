import React, { useState } from 'react';
import { FamilyMember, Activity, UserRole } from '../types';
import { Plus, Trash2, Calendar, ChevronLeft, ChevronRight, List } from 'lucide-react';

interface AgendaProps {
  members: FamilyMember[];
  activities: Activity[];
  onAddActivity: (activity: Activity) => void;
  onDeleteActivity: (id: string) => void;
  onToggleActivity: (id: string) => void;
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

export const Agenda: React.FC<AgendaProps> = ({ members, activities, onAddActivity, onDeleteActivity, onToggleActivity, currentUser }) => {
  const [viewMode, setViewMode] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('DAILY');
  
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterWeek, setFilterWeek] = useState(getWeekNumber(new Date()));
  
  const [showForm, setShowForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newMemberId, setNewMemberId] = useState(currentUser.id);

  // Filter Logic: Parents see all, Children see specific to them
  const visibleActivities = currentUser.role === UserRole.PARENT 
    ? activities 
    : activities.filter(a => a.memberId === currentUser.id);

  const filteredActivities = visibleActivities.filter(a => {
    const d = new Date(a.date);
    if (viewMode === 'DAILY') return a.date === selectedDate;
    if (viewMode === 'WEEKLY') return getWeekNumber(d) === filterWeek && d.getFullYear() === filterYear;
    if (viewMode === 'MONTHLY') return d.getMonth() === filterMonth && d.getFullYear() === filterYear;
    if (viewMode === 'YEARLY') return d.getFullYear() === filterYear;
    return false;
  }).sort((a, b) => new Date(a.date + 'T' + a.time).getTime() - new Date(b.date + 'T' + b.time).getTime());

  const handleDateChange = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newTime) return;
    onAddActivity({
      id: crypto.randomUUID(),
      title: newTitle,
      time: newTime,
      memberId: newMemberId,
      date: selectedDate,
      completed: false
    });
    setNewTitle('');
    setNewTime('');
    setShowForm(false);
  };

  const getDayName = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* High Contrast Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 p-6 rounded-2xl shadow-lg border-l-8 border-indigo-500 text-white">
        <h2 className="text-3xl font-black flex items-center gap-3">
          <Calendar className="text-indigo-400" size={32} />
          Agenda
        </h2>
        
        <div className="flex items-center gap-2 bg-slate-800 p-1.5 rounded-xl border border-slate-700">
            {['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map(mode => (
                <button 
                    key={mode}
                    onClick={() => setViewMode(mode as any)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${viewMode === mode ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                >
                    {mode.charAt(0) + mode.slice(1,4).toLowerCase()}
                </button>
            ))}
        </div>

        {viewMode === 'DAILY' && (
            <div className="flex items-center gap-2">
                <button onClick={() => handleDateChange(-1)} className="p-2 bg-slate-800 text-white border border-slate-700 rounded-lg hover:bg-slate-700">
                    <ChevronLeft size={20} />
                </button>
                <input 
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="p-2 border border-slate-700 rounded-lg bg-slate-800 text-white font-bold focus:ring-2 focus:ring-indigo-500 outline-none w-36"
                />
                <button onClick={() => handleDateChange(1)} className="p-2 bg-slate-800 text-white border border-slate-700 rounded-lg hover:bg-slate-700">
                    <ChevronRight size={20} />
                </button>
                 <button 
                    onClick={() => setShowForm(!showForm)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-lg ml-2 font-bold"
                 >
                    <Plus size={18} />
                </button>
            </div>
        )}

        {viewMode === 'WEEKLY' && (
            <div className="flex gap-2">
                 <select 
                    value={filterWeek}
                    onChange={(e) => setFilterWeek(parseInt(e.target.value))}
                    className="p-2 border border-slate-600 rounded-lg bg-slate-800 text-white font-bold outline-none"
                >
                    {Array.from({length: 52}, (_, i) => i + 1).map(w => <option key={w} value={w}>Week {w}</option>)}
                </select>
                <select 
                    value={filterYear}
                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                    className="p-2 border border-slate-600 rounded-lg bg-slate-800 text-white font-bold outline-none"
                >
                    {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
            </div>
        )}

        {(viewMode === 'MONTHLY' || viewMode === 'YEARLY') && (
             <div className="flex gap-2">
                {viewMode === 'MONTHLY' && (
                    <select 
                        value={filterMonth}
                        onChange={(e) => setFilterMonth(parseInt(e.target.value))}
                        className="p-2 border border-slate-600 rounded-lg bg-slate-800 text-white font-bold outline-none"
                    >
                        {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                    </select>
                )}
                <select 
                    value={filterYear}
                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                    className="p-2 border border-slate-600 rounded-lg bg-slate-800 text-white font-bold outline-none"
                >
                    {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
            </div>
        )}
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Activity List */}
        <div className="md:col-span-2 space-y-4 overflow-y-auto pr-2 max-h-[600px] custom-scrollbar">
          
          <div className="bg-indigo-50 p-4 rounded-xl border-2 border-indigo-100 text-indigo-900 font-black text-lg text-center shadow-sm">
             {viewMode === 'DAILY' ? getDayName(selectedDate) :
              viewMode === 'WEEKLY' ? `Week ${filterWeek}, ${filterYear}` :
              viewMode === 'MONTHLY' ? `${MONTHS[filterMonth]} ${filterYear}` :
              `Year ${filterYear}`}
              <span className="block text-sm font-normal text-indigo-600 mt-1">{filteredActivities.length} Events Found</span>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-slate-300 shadow-sm">
              <p className="text-slate-400 font-bold text-lg">No activities found.</p>
            </div>
          ) : (
            filteredActivities.map(activity => {
              const member = members.find(m => m.id === activity.memberId);
              return (
                <div 
                  key={activity.id} 
                  className={`bg-white p-5 rounded-xl shadow-md border border-slate-200 flex items-center gap-5 transition-all hover:border-slate-400 ${activity.completed ? 'opacity-60 grayscale bg-slate-50' : ''}`}
                >
                  <div className="w-1.5 self-stretch rounded-full" style={{ backgroundColor: member?.avatarColor || '#cbd5e1' }} />
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs font-black text-slate-600 bg-slate-200 px-2 py-1 rounded">
                          {new Date(activity.date).toLocaleDateString()}
                      </span>
                      <span className="text-sm font-black uppercase tracking-wider text-slate-500">{activity.time}</span>
                      <span 
                        className="text-xs font-bold px-2.5 py-1 rounded-full text-white shadow-sm"
                        style={{ backgroundColor: member?.avatarColor }}
                      >
                        {member?.name}
                      </span>
                    </div>
                    <h3 className={`font-bold text-lg text-slate-900 ${activity.completed ? 'line-through decoration-slate-400' : ''}`}>
                      {activity.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox"
                      checked={activity.completed}
                      onChange={() => onToggleActivity(activity.id)}
                      className="w-6 h-6 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <button 
                      onClick={() => onDeleteActivity(activity.id)}
                      className="text-slate-400 hover:text-rose-600 p-2 rounded-full hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Add Form (Only visible in Daily Mode) */}
        {viewMode === 'DAILY' && showForm && (
          <div className="md:col-span-1 bg-white p-6 rounded-2xl shadow-xl border border-slate-200 h-fit sticky top-4">
            <h3 className="text-xl font-black mb-6 text-slate-900 border-b pb-4 border-slate-100">New Activity</h3>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Date</label>
                <div className="text-sm text-slate-600 font-bold bg-slate-100 p-3 rounded-lg border border-slate-200">
                    {selectedDate}
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Who is this for?</label>
                <div className="flex flex-wrap gap-2">
                  {members.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setNewMemberId(m.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all border-2 ${
                        newMemberId === m.id 
                          ? 'bg-indigo-50 border-indigo-600 ring-1 ring-indigo-600' 
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: m.avatarColor }} />
                      <span className={`font-bold ${newMemberId === m.id ? 'text-indigo-900' : 'text-slate-600'}`}>{m.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Time</label>
                <input 
                  type="time" 
                  required
                  value={newTime}
                  onChange={e => setNewTime(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-200 p-2.5 font-medium focus:border-indigo-500 focus:ring-0 text-slate-800"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Activity Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Piano Lesson"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-200 p-2.5 font-medium focus:border-indigo-500 focus:ring-0 text-slate-800 placeholder:text-slate-400"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-3 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors shadow-lg"
                >
                  Save Activity
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
