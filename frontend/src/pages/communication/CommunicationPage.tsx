import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Send, 
  MessageSquare, 
  Search, 
  Plus, 
  User, 
  Calendar, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Filter,
  RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { SchoolAnnouncementItem, DirectMessageItem } from '../../types/erp';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const CommunicationPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const isTeacher = user?.roles[0] === 'TEACHER';
  const hideDirectMessages = user?.roles.some(r => ['TEACHER', 'SCHOOL_ADMIN', 'ADMIN', 'STUDENT', 'ACCOUNTANT'].includes(r));
  const [activeTab, setActiveTab] = useState<'announcements' | 'messages' | 'notifications'>('announcements');

  useEffect(() => {
    if (hideDirectMessages && activeTab === 'messages') {
      setActiveTab('announcements');
    }
  }, [hideDirectMessages, activeTab]);
  const [announcements, setAnnouncements] = useState<SchoolAnnouncementItem[]>([]);
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [notifications, setNotifications] = useState<Array<{ id: string; category: string; title: string; message: string; is_read: boolean; timestamp: string }>>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Announcement filter and modal
  const [announcementFilter, setAnnouncementFilter] = useState<'ALL' | 'URGENT' | 'NORMAL'>('ALL');
  const [isAnnounceModalOpen, setIsAnnounceModalOpen] = useState(false);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceContent, setAnnounceContent] = useState('');
  const [announceRole, setAnnounceRole] = useState('ALL');
  const [announcePriority, setAnnouncePriority] = useState('NORMAL');
  const [announceDate, setAnnounceDate] = useState(new Date().toISOString().split('T')[0]);

  // Message compose modal and selected thread
  const [selectedMessage, setSelectedMessage] = useState<DirectMessageItem | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);
  const [composeRecipient, setComposeRecipient] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeStudentId, setComposeStudentId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [annData, msgData, notifData] = await Promise.all([
        api.getAnnouncements(),
        api.getMessages(),
        api.getInAppNotifications()
      ]);
      setAnnouncements(annData);
      setMessages(msgData);
      setNotifications(notifData);
      if (msgData.length > 0 && !selectedMessage) {
        setSelectedMessage(msgData[0]);
      }
    } catch (err: any) {
      addToast('error', 'Error loading communication data', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announceTitle || !announceContent) {
      addToast('warning', 'Missing required fields', 'Please enter title and content');
      return;
    }
    try {
      await api.publishAnnouncement({
        title: announceTitle,
        content: announceContent,
        target_role: announceRole,
        priority: announcePriority,
        published_date: announceDate
      });
      addToast('success', 'Announcement Published', 'All designated recipients will receive this broadcast.');
      setIsAnnounceModalOpen(false);
      setAnnounceTitle('');
      setAnnounceContent('');
      loadData();
    } catch (err: any) {
      addToast('error', 'Failed to publish announcement', err.message);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeRecipient || !composeSubject || !composeBody) {
      addToast('warning', 'Incomplete Message', 'Recipient, subject and message body are required.');
      return;
    }
    try {
      await api.sendMessage({
        recipient_id: composeRecipient,
        subject: composeSubject,
        body: composeBody,
        student_id: composeStudentId || undefined
      });
      addToast('success', 'Message Sent', 'Direct message delivered to recipient.');
      setIsComposeModalOpen(false);
      setComposeRecipient('');
      setComposeSubject('');
      setComposeBody('');
      setComposeStudentId('');
      loadData();
    } catch (err: any) {
      addToast('error', 'Send Failed', err.message);
    }
  };

  const handleSendReply = async () => {
    if (!selectedMessage || !replyBody.trim()) return;
    try {
      await api.sendMessage({
        recipient_id: selectedMessage.sender_id,
        subject: selectedMessage.subject.startsWith('Re:') ? selectedMessage.subject : `Re: ${selectedMessage.subject}`,
        body: replyBody,
        student_id: selectedMessage.student_id
      });
      addToast('success', 'Reply Sent', 'Your response has been delivered.');
      setReplyBody('');
      loadData();
    } catch (err: any) {
      addToast('error', 'Failed to send reply', err.message);
    }
  };

  const filteredAnnouncements = announcements.filter(a => {
    if (announcementFilter === 'ALL') return true;
    return a.priority === announcementFilter;
  });

  const filteredMessages = messages.filter(m => {
    const matchesSearch = 
      m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.sender_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.body.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-7 h-7 text-indigo-600" />
            Omnichannel Communication & Messages
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time multi-campus bulletin announcements, direct parent-teacher communications and notification hub.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-gray-600 hover:text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {user?.roles.some(r => ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'TEACHER'].includes(r as any)) && (
            <button
              onClick={() => setIsAnnounceModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg shadow hover:bg-indigo-700 transition"
            >
              <Bell className="w-4 h-4" />
              <span>Announce</span>
            </button>
          )}
          {!hideDirectMessages && (
            <button
              onClick={() => setIsComposeModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg shadow-sm hover:bg-gray-50 transition"
            >
              <Send className="w-4 h-4 text-indigo-600" />
              Compose Message
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('announcements')}
          className={`py-3 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${
            activeTab === 'announcements'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Bell className="w-4 h-4" />
          Announcements & Bulletin
          <span className="ml-1.5 px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-600">
            {announcements.length}
          </span>
        </button>
        {!hideDirectMessages && (
          <button
            onClick={() => setActiveTab('messages')}
            className={`py-3 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${
              activeTab === 'messages'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Direct Parent-Teacher Messages
            <span className="ml-1.5 px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-600">
              {messages.length}
            </span>
          </button>
        )}
        <button
          onClick={() => setActiveTab('notifications')}
          className={`py-3 px-6 font-medium text-sm flex items-center gap-2 border-b-2 transition ${
            activeTab === 'notifications'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <AlertCircle className="w-4 h-4" />
          In-App Notifications
          <span className="ml-1.5 px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-600">
            {notifications.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Announcements */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Filter className="w-4 h-4 text-gray-400" />
              <span>Priority:</span>
              {(['ALL', 'URGENT', 'NORMAL'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setAnnouncementFilter(p)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    announcementFilter === p
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <span className="text-xs text-gray-400">
              Showing {filteredAnnouncements.length} broadcasts
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAnnouncements.map(item => (
              <div 
                key={item.id}
                className={`bg-white border rounded-xl p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                  item.priority === 'URGENT' ? 'border-red-200 bg-red-50/20' : 'border-gray-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      item.priority === 'URGENT' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {item.priority}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.created_at || item.published_date).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-base mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed whitespace-pre-line">
                    {item.content}
                  </p>
                </div>
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-gray-400" />
                    By: {item.author_name || item.published_by}
                  </span>
                  <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-medium">
                    Audience: {item.target_role}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {filteredAnnouncements.length === 0 && !loading && (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No announcements found matching filter</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Direct Parent-Teacher Messages */}
      {!hideDirectMessages && activeTab === 'messages' && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[580px]">
          {/* Thread List */}
          <div className="md:col-span-5 border-r border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200 bg-gray-50/50">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search sender, subject, message..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
              {filteredMessages.map(msg => (
                <div
                  key={msg.id}
                  onClick={() => setSelectedMessage(msg)}
                  className={`p-4 cursor-pointer transition flex items-start gap-3 ${
                    selectedMessage?.id === msg.id ? 'bg-indigo-50/80 border-l-4 border-indigo-600' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex items-center justify-center shrink-0">
                    {msg.sender_name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-sm text-gray-900 truncate">
                        {msg.sender_name}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(msg.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-gray-700 truncate mb-0.5">{msg.subject}</p>
                    <p className="text-xs text-gray-500 truncate">{msg.body}</p>
                    {msg.student_id && (
                      <span className="inline-block mt-1 text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-medium">
                        Student Ref: {msg.student_id}
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {filteredMessages.length === 0 && (
                <div className="p-8 text-center text-gray-400 text-sm">
                  No messages found.
                </div>
              )}
            </div>
          </div>

          {/* Message Reading & Reply Pane */}
          <div className="md:col-span-7 flex flex-col justify-between p-6">
            {selectedMessage ? (
              <>
                <div className="space-y-4">
                  <div className="border-b border-gray-100 pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-lg font-bold text-gray-900">{selectedMessage.subject}</h2>
                      <span className="text-xs text-gray-400">
                        {new Date(selectedMessage.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-600">
                      <span><strong>From:</strong> {selectedMessage.sender_name} ({selectedMessage.sender_role})</span>
                      <span>•</span>
                      <span><strong>To:</strong> {selectedMessage.recipient_name}</span>
                    </div>
                    {selectedMessage.student_id && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 text-xs rounded-md">
                        <FileText className="w-3.5 h-3.5" />
                        Academic Student Context: {selectedMessage.student_id}
                      </div>
                    )}
                  </div>

                  <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-line py-2">
                    {selectedMessage.body}
                  </div>
                </div>

                {/* Reply Box */}
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <label className="block text-xs font-semibold text-gray-700 mb-2">
                    Quick Reply to {selectedMessage.sender_name}:
                  </label>
                  <div className="relative">
                    <textarea
                      rows={3}
                      value={replyBody}
                      onChange={e => setReplyBody(e.target.value)}
                      placeholder="Write your response..."
                      className="w-full p-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      onClick={handleSendReply}
                      disabled={!replyBody.trim()}
                      className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send Response
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <MessageSquare className="w-12 h-12 mb-2 stroke-1" />
                <p className="text-sm">Select a message from the list to view</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Notifications */}
      {activeTab === 'notifications' && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900 text-sm">System & Academic Alerts</h3>
            <span className="text-xs text-gray-400">Real-time event feed</span>
          </div>
          <div className="divide-y divide-gray-100">
            {notifications.map(n => (
              <div key={n.id} className="py-3.5 flex items-start gap-3">
                <div className={`p-2 rounded-lg shrink-0 ${
                  n.category === 'ACADEMIC' ? 'bg-blue-50 text-blue-600' :
                  n.category === 'WORKFLOW' ? 'bg-purple-50 text-purple-600' :
                  n.category === 'FINANCE' ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-600'
                }`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900">{n.title}</span>
                    <span className="text-[11px] text-gray-400">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">{n.message}</p>
                </div>
              </div>
            ))}
            {notifications.length === 0 && (
              <p className="text-center py-6 text-sm text-gray-400">No active alerts</p>
            )}
          </div>
        </div>
      )}

      {/* Modal: Publish Announcement */}
      {isAnnounceModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Broadcast Campus Announcement</h2>
            <form onSubmit={handlePublishAnnouncement} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Headline / Title *</label>
                <input
                  type="text"
                  value={announceTitle}
                  onChange={e => setAnnounceTitle(e.target.value)}
                  placeholder="e.g. Annual Sports Day Rescheduled"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Target Audience</label>
                  <select
                    value={announceRole}
                    onChange={e => setAnnounceRole(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="ALL">All Stakeholders</option>
                    <option value="ALL_STAFF_TEACHERS">All Staff & Teachers</option>
                    <option value="TEACHER">Teaching Staff</option>
                    <option value="STAFF">Administrative & Support Staff</option>
                    <option value="PARENT">Parents & Guardians</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Priority</label>
                  <select
                    value={announcePriority}
                    onChange={e => setAnnouncePriority(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="IMPORTANT">Important</option>
                    <option value="URGENT">Urgent / Alert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Publish Date</label>
                  <input
                    type="date"
                    value={announceDate}
                    onChange={e => setAnnounceDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Announcement Body *</label>
                <textarea
                  rows={4}
                  value={announceContent}
                  onChange={e => setAnnounceContent(e.target.value)}
                  placeholder="Provide complete event details, dates, and instructions..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAnnounceModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow"
                >
                  Publish Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Compose Direct Message */}
      {!hideDirectMessages && isComposeModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Compose Direct Message</h2>
            <form onSubmit={handleSendMessage} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Recipient Name or Role *</label>
                <input
                  type="text"
                  value={composeRecipient}
                  onChange={e => setComposeRecipient(e.target.value)}
                  placeholder="e.g. Sarah Jenkins (Grade 5 Teacher) or parent_1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Student Context (Optional)</label>
                <input
                  type="text"
                  value={composeStudentId}
                  onChange={e => setComposeStudentId(e.target.value)}
                  placeholder="Student ID / Admission No (e.g. STU-2025-001)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject *</label>
                <input
                  type="text"
                  value={composeSubject}
                  onChange={e => setComposeSubject(e.target.value)}
                  placeholder="Subject of conversation"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Message Content *</label>
                <textarea
                  rows={4}
                  value={composeBody}
                  onChange={e => setComposeBody(e.target.value)}
                  placeholder="Type your message here..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsComposeModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow"
                >
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
