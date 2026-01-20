import React, { useState, useEffect } from 'react';
import { View, FamilyMember, Notification } from '../types';
import { LayoutDashboard, Calendar, DollarSign, ShoppingCart, StickyNote, Menu, X, Clock, ChevronDown, User, Bell, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface LayoutProps {
  currentView: View;
  onChangeView: (view: View) => void;
  children: React.ReactNode;
  currentUser: FamilyMember;
  members: FamilyMember[];
  onSwitchUser: (member: FamilyMember) => void;
  notifications: Notification[];
}

export const Layout: React.FC<LayoutProps> = ({ 
  currentView, onChangeView, children, currentUser, members, onSwitchUser, notifications 
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const menuItems = [
    { view: View.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { view: View.AGENDA, label: 'Agenda', icon: Calendar },
    { view: View.EXPENSES, label: 'Expenses', icon: DollarSign },
    { view: View.GROCERIES, label: 'Groceries', icon: ShoppingCart },
    { view: View.NOTES, label: 'Notes', icon: StickyNote },
  ];

  return (
    <div className="flex h-screen bg-white overflow-hidden font-sans">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/80 z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* High Contrast Sidebar */}
      <aside className={`
        fixed md:relative z-50 w-72 h-full bg-slate-900 text-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col border-r-4 border-slate-800
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Brand Header */}
        <div className="p-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-slate-900 font-black text-xl shadow-[0_0_15px_rgba(255,255,255,0.2)]">
              W
            </div>
            <div>
                <h1 className="text-xl font-black tracking-tight leading-none text-white">WRFamApps</h1>
                <span className="text-xs text-slate-400 font-medium">Family Organizer</span>
            </div>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        {/* Real-Time Clock */}
        <div className="px-6 py-6 bg-slate-900">
            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 flex items-center gap-4 shadow-inner">
                <Clock size={20} className="text-indigo-400" />
                <div>
                    <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-0.5">Local Time</p>
                    <p className="text-lg font-bold text-white font-mono leading-none">
                        {currentTime.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                        {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </p>
                </div>
            </div>
        </div>

        {/* Notification Bell (Sidebar for Desktop) */}
        <div className="px-6 pb-2 relative">
             <button 
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="w-full flex items-center gap-3 bg-slate-800 hover:bg-slate-700 p-3 rounded-xl border border-slate-700 transition-colors"
             >
                 <div className="relative">
                    <Bell size={20} className="text-white" />
                    {notifications.length > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold text-white animate-pulse">
                            {notifications.length}
                        </span>
                    )}
                 </div>
                 <span className="text-sm font-bold text-slate-300">Notifications</span>
                 {isNotifOpen ? <ChevronDown size={16} className="ml-auto rotate-180 transition-transform" /> : <ChevronDown size={16} className="ml-auto transition-transform" />}
             </button>

             {/* Notification Panel */}
             {isNotifOpen && (
                 <div className="absolute top-full left-6 right-6 mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50 text-slate-800">
                    <div className="p-3 bg-slate-100 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Alerts & Reminders
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="p-4 text-center text-sm text-slate-400">No new notifications</div>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif.id} 
                                    className={`p-3 border-b border-slate-100 hover:bg-slate-50 cursor-pointer ${notif.type === 'ALERT' ? 'bg-red-50/50' : ''}`}
                                    onClick={() => {
                                        if(notif.linkTo) {
                                            onChangeView(notif.linkTo);
                                            setIsNotifOpen(false);
                                        }
                                    }}
                                >
                                    <div className="flex items-start gap-3">
                                        {notif.type === 'ALERT' && <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />}
                                        {notif.type === 'REMINDER' && <Clock size={16} className="text-amber-500 shrink-0 mt-0.5" />}
                                        {notif.type === 'INFO' && <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />}
                                        <div>
                                            <p className={`text-xs font-bold uppercase ${notif.type === 'ALERT' ? 'text-red-600' : 'text-slate-700'}`}>{notif.title}</p>
                                            <p className="text-sm text-slate-600 leading-snug">{notif.message}</p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                 </div>
             )}
        </div>

        {/* Navigation */}
        <nav className="px-4 space-y-2 flex-1 overflow-y-auto mt-2">
          {menuItems.map(item => (
            <button
              key={item.view}
              onClick={() => {
                onChangeView(item.view);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl transition-all font-bold text-sm tracking-wide ${
                currentView === item.view 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50 border border-indigo-500 translate-x-1' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white border border-transparent'
              }`}
            >
              <item.icon size={22} className={currentView === item.view ? 'text-white' : 'text-slate-500'} />
              {item.label}
            </button>
          ))}
        </nav>
        
        {/* User Switcher Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 relative">
            <button 
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors group"
            >
                <div className="relative">
                    <img 
                        src={currentUser.avatarUrl || `https://ui-avatars.com/api/?name=${currentUser.name}&background=random`} 
                        alt={currentUser.name} 
                        className="w-12 h-12 rounded-full border-2 shadow-sm" 
                        style={{ borderColor: currentUser.avatarColor }}
                    />
                    <div className="absolute -bottom-1 -right-1 bg-green-500 w-4 h-4 rounded-full border-2 border-slate-900"></div>
                </div>
                <div className="flex-1 text-left">
                    <p className="text-xs text-slate-500 font-bold uppercase">Logged in as</p>
                    <p className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">{currentUser.name}</p>
                </div>
                <ChevronDown size={18} className="text-slate-500" />
            </button>

            {isUserMenuOpen && (
                <div className="absolute bottom-full left-4 right-4 mb-4 bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden z-50">
                    <div className="p-3 bg-slate-950 border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <User size={12} /> Switch Account
                    </div>
                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                        {members.map(member => (
                            <button
                                key={member.id}
                                onClick={() => {
                                    onSwitchUser(member);
                                    setIsUserMenuOpen(false);
                                }}
                                className={`w-full flex items-center gap-3 p-3 hover:bg-slate-800 transition-colors border-l-4 ${
                                    currentUser.id === member.id ? 'bg-slate-800 border-indigo-500' : 'border-transparent'
                                }`}
                            >
                                <div className="w-8 h-8 rounded-full border border-slate-600" style={{ backgroundColor: member.avatarColor }} />
                                <span className={`text-sm font-bold ${currentUser.id === member.id ? 'text-white' : 'text-slate-400'}`}>
                                    {member.name}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden w-full relative bg-slate-100">
        {/* Mobile Header */}
        <header className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-30 shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-900 font-bold text-lg">W</div>
            <h1 className="text-lg font-bold">WRFamApps</h1>
          </div>
          <div className="flex items-center gap-2">
             <button onClick={() => setIsNotifOpen(!isNotifOpen)} className="p-2 relative">
                <Bell size={24} className="text-slate-300" />
                {notifications.length > 0 && (
                     <span className="absolute top-1 right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                )}
             </button>
             <button onClick={() => setIsMobileMenuOpen(true)} className="text-slate-300 p-2">
               <Menu />
             </button>
          </div>
          
          {/* Mobile Notification Panel */}
          {isNotifOpen && (
             <div className="absolute top-16 left-4 right-4 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50 text-slate-800">
                <div className="p-3 bg-slate-100 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Notifications
                </div>
                <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                        <div className="p-4 text-center text-sm text-slate-400">No new notifications</div>
                    ) : (
                        notifications.map(notif => (
                            <div 
                                key={notif.id} 
                                className={`p-3 border-b border-slate-100 ${notif.type === 'ALERT' ? 'bg-red-50/50' : ''}`}
                                onClick={() => {
                                    if(notif.linkTo) {
                                        onChangeView(notif.linkTo);
                                        setIsNotifOpen(false);
                                    }
                                }}
                            >
                                <p className={`text-xs font-bold ${notif.type === 'ALERT' ? 'text-red-600' : 'text-slate-700'}`}>{notif.title}</p>
                                <p className="text-sm text-slate-600">{notif.message}</p>
                            </div>
                        ))
                    )}
                </div>
             </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 w-full max-w-screen-2xl mx-auto flex flex-col">
          <div className="flex-grow">
            {children}
          </div>
          <footer className="mt-8 py-4 text-center text-slate-400 text-xs font-medium">
            &copy; 2025 OneApps | <a href="https://linkedin.com/in/wawanridwan" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-500 transition-colors">linkedin.com/in/wawanridwan</a>
          </footer>
        </div>
      </main>
    </div>
  );
};
