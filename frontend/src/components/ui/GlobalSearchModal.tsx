import React, { useState, useEffect } from 'react';
import { Search, Building, Users, BookOpen, ShieldCheck, ArrowRight, CornerDownLeft, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchResult {
  id: string;
  title: string;
  category: 'Navigation' | 'Module' | 'Campus' | 'Audit';
  path: string;
  icon: React.ReactNode;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const searchableItems: SearchResult[] = [
    { id: '1', title: 'Downtown Campus Details', category: 'Campus', path: '/campuses', icon: <Building className="w-4 h-4 text-emerald-600" /> },
    { id: '2', title: 'Northfield Campus Details', category: 'Campus', path: '/campuses', icon: <Building className="w-4 h-4 text-emerald-600" /> },
    { id: '3', title: 'System Audit Logs', category: 'Audit', path: '/audit-logs', icon: <ShieldCheck className="w-4 h-4 text-sky-600" /> },
    { id: '4', title: 'Super Admin Governance', category: 'Navigation', path: '/dashboard/super-admin', icon: <Users className="w-4 h-4 text-indigo-600" /> },
    { id: '5', title: 'School Principal Dashboard', category: 'Navigation', path: '/dashboard/school-admin', icon: <Users className="w-4 h-4 text-purple-600" /> },
    { id: '6', title: 'Teacher Classroom & Attendance', category: 'Navigation', path: '/dashboard/teacher', icon: <BookOpen className="w-4 h-4 text-amber-600" /> },
    { id: '7', title: 'Parent Portal & Student View', category: 'Navigation', path: '/dashboard/parent', icon: <Users className="w-4 h-4 text-pink-600" /> },
    { id: '8', title: 'Accounts & Fee Ledger', category: 'Navigation', path: '/dashboard/finance', icon: <Building className="w-4 h-4 text-emerald-600" /> },
  ];

  const filtered = query.trim()
    ? searchableItems.filter(
        (item) =>
          item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.category.toLowerCase().includes(query.toLowerCase())
      )
    : searchableItems;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, campus, or dashboard..."
            className="w-full py-4 text-sm text-slate-900 dark:text-white placeholder-slate-400 bg-transparent focus:outline-hidden"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  navigate(item.path);
                  onClose();
                }}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/60 cursor-pointer transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100 group-hover:text-[#1D2B20] dark:group-hover:text-emerald-400 transition-colors">
                      {item.title}
                    </p>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                      {item.category}
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-colors" />
              </div>
            ))
          )}
        </div>

        {/* Footer Shortcut Helper */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span>Navigation hint:</span>
            <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono">
              ESC
            </kbd>
            <span>to close</span>
          </div>
          <div className="flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" />
            <span>Select</span>
          </div>
        </div>
      </div>
    </div>
  );
};

