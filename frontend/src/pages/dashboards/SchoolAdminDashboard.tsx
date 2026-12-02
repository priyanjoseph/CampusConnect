import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { SchoolAdminDashboardData } from '../../types';
import { 
  Activity, 
  GraduationCap, 
  Users, 
  Clock, 
  AlertTriangle, 
  Bell, 
  Calendar, 
  CheckCircle2, 
  FileText, 
  TrendingUp 
} from 'lucide-react';

export const SchoolAdminDashboard: React.FC = () => {
  const { activeCampus } = useAuth();
  const [data, setData] = useState<SchoolAdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await api.getSchoolAdminDashboard();
        setData(res);
      } catch (err) {
        console.error('Failed to load school admin dashboard:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [activeCampus?.id]);

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#1D2B20] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-[#E9DDCC] shadow-xs">
        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-900 border border-blue-200">
            Principal / Campus Executive
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1D2B20] mt-1">School Overview & Campus Executive</h1>
        <p className="text-xs text-gray-500">Live operational oversight, attendance performance, and academic coordination for {data?.campus_name}.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Campus Students</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.student_count}</div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">● Active Enrolled</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Staff On Duty</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">
            {data?.staff_on_duty} / {data?.staff_count}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">94% Present today</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Today's Attendance</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.today_attendance_pct}%</div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">+0.8% above target</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pending Admissions</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.pending_admissions}</div>
          <div className="text-[11px] text-purple-700 mt-1 font-medium">Awaiting document review</div>
        </div>
      </div>

      {/* Operational Highlights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend Bar Graph */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-800" />
              <h2 className="text-sm font-bold text-[#1D2B20]">Daily Attendance Trend (Past 5 Days)</h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700">Average: 96.5%</span>
          </div>

          <div className="space-y-3 pt-2">
            {data?.attendance_trends.map((item) => (
              <div key={item.day} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-gray-700">{item.day}</span>
                  <span className="text-gray-900 font-bold">{item.rate}%</span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1D2B20] rounded-full transition-all duration-500"
                    style={{ width: `${item.rate}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>Threshold Alert: 90%</span>
            <span className="font-semibold text-emerald-800">Status: Optimal Attendance Rate</span>
          </div>
        </div>

        {/* Urgent Alerts Card */}
        <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-[#1D2B20]">Urgent Operational Notices</h2>
            </div>

            <div className="space-y-3">
              {data?.urgent_alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-2xl border text-xs ${
                    alert.type === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-blue-50 border-blue-200 text-blue-900'
                  }`}
                >
                  <p className="font-semibold">{alert.message}</p>
                  <span className="text-[10px] opacity-75 mt-1 block">Priority Action Required</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-gray-100 space-y-2">
            <a
              href="/communication"
              className="block w-full text-center py-2 bg-[#FAF7F0] hover:bg-[#EFE9DD] border border-[#E4D8C5] rounded-xl text-xs font-bold text-[#1D2B20] transition"
            >
              Broadcast Campus Circular
            </a>
            <a
              href="/approvals"
              className="block w-full text-center py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
            >
              Review Pending Approvals (Leaves & Budgets)
            </a>
            <a
              href="/ai-hub"
              className="block w-full text-center py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-xs transition"
            >
              Review Academic Early Warning List →
            </a>
          </div>
        </div>
      </div>

      {/* Announcements */}
      <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs">
        <div className="flex items-center space-x-2 mb-4">
          <Bell className="w-4 h-4 text-emerald-800" />
          <h2 className="text-sm font-bold text-[#1D2B20]">Campus Announcements & Circulars</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data?.announcements.map((item) => (
            <div key={item.id} className="p-4 rounded-2xl border border-gray-100 bg-[#FAF7F0] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-white px-2 py-0.5 rounded border border-gray-200">
                  {item.priority} Priority
                </span>
                <span className="text-[10px] text-gray-500">{item.date}</span>
              </div>
              <h4 className="text-xs font-bold text-[#1D2B20]">{item.title}</h4>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

