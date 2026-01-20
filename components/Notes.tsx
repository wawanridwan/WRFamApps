import React, { useState } from 'react';
import { Note, FamilyMember, UserRole } from '../types';
import { StickyNote, Plus, Clock, Filter, Edit3 } from 'lucide-react';

interface NotesProps {
  notes: Note[];
  members: FamilyMember[];
  onAddNote: (note: Note) => void;
  onUpdateNote: (note: Note) => void;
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

export const Notes: React.FC<NotesProps> = ({ notes, members, onAddNote, onUpdateNote, currentUser }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [filterType, setFilterType] = useState<'ALL' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterWeek, setFilterWeek] = useState(getWeekNumber(new Date()));

  const handleCreateNew = () => {
    const newId = crypto.randomUUID();
    const newNote: Note = {
      id: newId,
      title: 'New Note',
      content: '',
      updatedAt: new Date().toISOString(),
      authorId: currentUser.id
    };
    onAddNote(newNote);
    setEditingId(newId);
    setTitle('New Note');
    setContent('');
  };

  const handleEdit = (note: Note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
  };

  const handleSave = () => {
    if (!editingId) return;
    const existing = notes.find(n => n.id === editingId);
    if (existing) {
      onUpdateNote({
        ...existing,
        title,
        content,
        updatedAt: new Date().toISOString()
      });
    }
    setEditingId(null);
  };

  // Visibility Filter: Parents see all, Children see specific to them
  const visibleNotes = currentUser.role === UserRole.PARENT 
    ? notes 
    : notes.filter(n => n.authorId === currentUser.id);

  const filteredNotes = visibleNotes.filter(n => {
    if (filterType === 'ALL') return true;
    const d = new Date(n.updatedAt);
    if (filterType === 'DAILY') return n.updatedAt.startsWith(selectedDate);
    if (filterType === 'WEEKLY') return getWeekNumber(d) === filterWeek && d.getFullYear() === filterYear;
    if (filterType === 'MONTHLY') return d.getFullYear() === filterYear && d.getMonth() === filterMonth;
    if (filterType === 'YEARLY') return d.getFullYear() === filterYear;
    return true;
  });

  return (
    <div className="h-full flex flex-col space-y-8">
      {/* High Contrast Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-6 bg-slate-900 p-8 rounded-2xl shadow-xl border-l-8 border-amber-500 text-white">
        <h2 className="text-3xl font-black flex items-center gap-3">
          <StickyNote className="text-amber-400" size={32} />
          Family Notes
        </h2>
        <div className="flex flex-wrap gap-3 items-center">
           
           <div className="flex bg-slate-800 rounded-xl p-1.5 border border-slate-700">
             {['ALL', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map((type) => (
                 <button 
                    key={type}
                    onClick={() => setFilterType(type as any)}
                    className={`px-3 py-2 text-xs font-bold rounded-lg transition-all ${filterType === type ? 'bg-amber-500 text-slate-900 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                 >
                    {type === 'ALL' ? 'ALL' : type.slice(0,1)}
                 </button>
             ))}
           </div>

           {filterType !== 'ALL' && (
             <div className="flex gap-2">
                {filterType === 'DAILY' && (
                     <input 
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none w-32"
                     />
                )}
                {filterType === 'WEEKLY' && (
                     <select 
                        value={filterWeek}
                        onChange={e => setFilterWeek(parseInt(e.target.value))}
                        className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none"
                     >
                        {Array.from({length: 52}, (_, i) => i + 1).map(w => <option key={w} value={w}>W{w}</option>)}
                     </select>
                )}
                {filterType === 'MONTHLY' && (
                  <select 
                    value={filterMonth}
                    onChange={e => setFilterMonth(parseInt(e.target.value))}
                    className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                  </select>
                )}
                {filterType !== 'DAILY' && (
                    <select 
                    value={filterYear}
                    onChange={e => setFilterYear(parseInt(e.target.value))}
                    className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:ring-2 focus:ring-amber-500"
                    >
                        {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                )}
             </div>
           )}

           <button 
            onClick={handleCreateNew}
            className="bg-amber-500 text-slate-900 px-5 py-2.5 rounded-lg hover:bg-amber-400 transition-colors flex items-center gap-2 shadow-lg ml-2 font-black"
            >
            <Plus size={20} />
            <span className="hidden md:inline">New Note</span>
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 flex-1 overflow-y-auto pb-4 custom-scrollbar">
        {filteredNotes.length === 0 && (
            <div className="col-span-full text-center text-slate-400 py-16 border-2 border-dashed border-slate-300 rounded-2xl bg-white">
                <p className="font-bold text-lg">No notes found for this filter.</p>
            </div>
        )}
        {filteredNotes.map(note => {
          const author = members.find(m => m.id === note.authorId);
          const isEditing = editingId === note.id;

          if (isEditing) {
            return (
              <div key={note.id} className="bg-amber-50 p-6 rounded-2xl shadow-xl border-4 border-amber-300 flex flex-col h-80 transition-all transform scale-[1.02]">
                <input 
                  type="text" 
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="bg-transparent text-xl font-black text-slate-900 mb-4 border-b-2 border-amber-200 pb-2 focus:outline-none focus:border-amber-500 placeholder-amber-800/50"
                  placeholder="Note Title"
                  autoFocus
                />
                <textarea 
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  className="flex-1 bg-transparent resize-none text-slate-800 leading-relaxed focus:outline-none font-medium text-sm placeholder-amber-800/50"
                  placeholder="Type details here..."
                />
                <div className="flex justify-end pt-4 mt-2 border-t-2 border-amber-200">
                  <button onClick={handleSave} className="bg-amber-500 text-slate-900 px-6 py-2 rounded-lg text-sm font-bold hover:bg-amber-400 shadow-md">
                    Done
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div 
              key={note.id} 
              onClick={() => handleEdit(note)}
              className="bg-white p-6 rounded-2xl shadow-md border-2 border-slate-200 hover:shadow-xl hover:border-amber-400 cursor-pointer flex flex-col h-80 transition-all group"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-black text-slate-900 truncate pr-2 group-hover:text-amber-600 transition-colors">{note.title}</h3>
                <Edit3 size={16} className="text-slate-300 group-hover:text-amber-500 opacity-0 group-hover:opacity-100 transition-all" />
              </div>
              
              <p className="flex-1 text-slate-600 text-sm overflow-hidden text-ellipsis line-clamp-[8] whitespace-pre-wrap leading-relaxed font-medium">
                {note.content || <span className="text-slate-400 italic font-normal">Empty note...</span>}
              </p>
              
              <div className="pt-4 mt-4 flex items-center justify-between text-xs font-bold text-slate-400 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] text-white shadow-sm" style={{backgroundColor: author?.avatarColor || '#ccc'}}>
                     {author?.name.charAt(0)}
                  </div>
                  <span className="text-slate-600">{author?.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock size={14} />
                  {new Date(note.updatedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
