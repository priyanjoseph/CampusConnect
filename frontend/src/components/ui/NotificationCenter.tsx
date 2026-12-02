import React, { useState } from 'react';
import { Bell, Check, Clock, ShieldAlert, DollarSign, BookOpen } from 'lucide-react';

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: 'ALL' | 'ACADEMIC' | 'FINANCE' | 'SECURITY';
  time: string;
  read: boolean;
}

export const NotificationCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACADEMIC' | 'FINANCE' | 'SECURITY'>('ALL');
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: '1',
      title: 'Term 2 Tuition Invoices Generated',
      description: 'Downtown Campus generated 420 term fee invoices for Grade 8 - 12.',
      category: 'FINANCE',
      time: '12m ago',
      read: false,
    },
    {
      id: '2',
      title: 'Science Practical Exam Schedule Released',
      description: 'Grade 10 physics laboratory evaluations posted to parent and teacher feeds.',
      category: 'ACADEMIC',
      time: '1h ago',
      read: false,
    },
    {
      id: '3',
      title: 'Privilege Elevation Notice',
      description: 'Super Admin granted Northfield Campus Principal role permissions.',
      category: 'SECURITY',
      time: '3h ago',
      read: true,
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications =
    activeTab === 'ALL'
      ? notifications
      : notifications.filter((n) => n.category === activeTab);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markSingleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'FINANCE':
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case 'ACADEMIC':
        return <BookOpen className="w-4 h-4 text-sky-600" />;
      case 'SECURITY':
        return <ShieldAlert className="w-4 h-4 text-amber-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-hidden"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</h4>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 rounded-full">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-[#1D2B20] dark:text-emerald-400 font-medium hover:underline flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {/* Category Filter Tabs */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 px-3 pt-2 gap-1 bg-white dark:bg-slate-900 text-xs">
              {(['ALL', 'ACADEMIC', 'FINANCE', 'SECURITY'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-2 px-2.5 font-medium border-b-2 transition-all ${
                    activeTab === tab
                      ? 'border-[#1D2B20] text-[#1D2B20] dark:border-emerald-400 dark:text-emerald-400'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            {/* Notification items */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredNotifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No notifications in this tab</div>
              ) : (
                filteredNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => markSingleRead(notif.id)}
                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                      notif.read ? 'hover:bg-slate-50 dark:hover:bg-slate-800/30' : 'bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                      {getCategoryIcon(notif.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className={`text-xs ${notif.read ? 'font-medium text-slate-700 dark:text-slate-300' : 'font-semibold text-slate-900 dark:text-white'}`}>
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {notif.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{notif.description}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

