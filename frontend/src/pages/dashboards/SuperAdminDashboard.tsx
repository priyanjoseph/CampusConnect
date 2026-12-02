import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { SuperAdminDashboardData, Campus } from '../../types';
import { 
  Building2, 
  Users, 
  GraduationCap, 
  DollarSign, 
  ShieldCheck, 
  Plus, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight 
} from 'lucide-react';

export const SuperAdminDashboard: React.FC = () => {
  const [data, setData] = useState<SuperAdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCampus, setNewCampus] = useState({
    name: '',
    code: '',
    city: '',
    state: '',
    address: '',
    phone: '',
    email: '',
    timezone: 'America/New_York'
  });
  const [createMsg, setCreateMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const res = await api.getSuperAdminDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load super admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCampus(newCampus);
      setCreateMsg('Campus branch created successfully!');
      setShowAddModal(false);
      setNewCampus({
        name: '',
        code: '',
        city: '',
        state: '',
        address: '',
        phone: '',
        email: '',
        timezone: 'America/New_York'
      });
      loadData();
    } catch (err: any) {
      setCreateMsg(`Failed: ${err.message}`);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#1D2B20] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-[#E9DDCC] shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-900 border border-purple-200">
              Super Admin Executive Governance
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1D2B20] mt-1">Multi-Campus Command Center</h1>
          <p className="text-xs text-gray-500">Cross-branch metrics, governance controls, and live security audits.</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#1D2B20] hover:bg-[#283B2C] text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Provision New Campus</span>
        </button>
      </div>

      {createMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center justify-between">
          <span>{createMsg}</span>
          <button onClick={() => setCreateMsg(null)} className="font-bold">×</button>
        </div>
      )}

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active Campuses</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.total_campuses}</div>
          <div className="flex items-center space-x-1 text-[11px] text-emerald-600 mt-1 font-medium">
            <span>● 100% Operational Status</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Enrolled Students</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.total_students.toLocaleString()}</div>
          <div className="text-[11px] text-gray-500 mt-1">Across all branches</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Faculty & Staff</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.total_faculty.toLocaleString()}</div>
          <div className="text-[11px] text-gray-500 mt-1">Certified educators & admin</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Fee Collection YTD</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">
            ${((data?.total_revenue_ytd || 0) / 1000000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">+8.4% vs last term</div>
        </div>
      </div>

      {/* Campuses Multi-Branch Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#1D2B20] flex items-center space-x-2">
          <Building2 className="w-4 h-4 text-emerald-800" />
          <span>Operational Branch Performance</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {data?.campuses.map((c) => (
            <div key={c.id} className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs hover:border-[#1D2B20] transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {c.code}
                  </span>
                  <h3 className="font-bold text-sm text-[#1D2B20] mt-1.5">{c.name}</h3>
                  <p className="text-xs text-gray-500">{c.city}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  {c.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 my-4 py-3 border-y border-gray-100 text-center">
                <div>
                  <div className="text-xs font-bold text-gray-900">{c.student_count}</div>
                  <div className="text-[10px] text-gray-500 uppercase">Students</div>
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900">{c.staff_count}</div>
                  <div className="text-[10px] text-gray-500 uppercase">Faculty</div>
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-700">{c.collection_rate_pct}%</div>
                  <div className="text-[10px] text-gray-500 uppercase">Collection</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
                <span className="text-[11px] text-gray-500">Dual-Mode Ready</span>
                <span className="inline-flex items-center space-x-1 hover:underline cursor-pointer">
                  <span>Branch Hub</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Audit Feed */}
      <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-purple-700" />
            <h2 className="text-sm font-bold text-[#1D2B20]">System Security & Audit Activity Trail</h2>
          </div>
          <span className="text-xs text-gray-500">Immutable Audit Logs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E9DDCC] text-gray-500 font-semibold uppercase tracking-wider">
                <th className="pb-3">Action</th>
                <th className="pb-3">Entity Scope</th>
                <th className="pb-3">IP Origin</th>
                <th className="pb-3">Timestamp</th>
                <th className="pb-3 text-right">Integrity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.recent_audits.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF7F0] transition-colors">
                  <td className="py-3 font-semibold text-gray-900">
                    <span className="px-2 py-0.5 rounded bg-gray-100 font-mono text-[11px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 text-gray-600">{log.entity_type}</td>
                  <td className="py-3 text-gray-500 font-mono text-[11px]">{log.ip_address || '—'}</td>
                  <td className="py-3 text-gray-500">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center text-emerald-700 space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="text-[11px] font-medium">Logged</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phase 3: Multi-Campus Benchmark & Governance Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-[#E9DDCC] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#1D2B20]">Multi-Campus Performance Benchmarks</h3>
              <p className="text-xs text-gray-500">Comparative cross-campus academic, attendance, and fee realization metrics.</p>
            </div>
            <span className="text-[11px] bg-indigo-50 text-indigo-700 font-semibold px-2.5 py-1 rounded-full">
              Term 1 Evaluated
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E9DDCC] text-gray-500 uppercase">
                <tr>
                  <th className="py-2.5">Campus Branch</th>
                  <th className="py-2.5 text-center">Attendance %</th>
                  <th className="py-2.5 text-center">Academic Avg</th>
                  <th className="py-2.5 text-center">Fee Realization</th>
                  <th className="py-2.5 text-center">Teacher Ratio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr className="hover:bg-gray-50/50">
                  <td className="py-2.5 font-bold text-gray-900">Main Academy (Downtown)</td>
                  <td className="py-2.5 text-center text-emerald-600 font-semibold">94.8%</td>
                  <td className="py-2.5 text-center font-medium">78.2%</td>
                  <td className="py-2.5 text-center text-emerald-600 font-semibold">91.4%</td>
                  <td className="py-2.5 text-center text-gray-600">1:14</td>
                </tr>
                <tr className="hover:bg-gray-50/50">
                  <td className="py-2.5 font-bold text-gray-900">North Campus (West End)</td>
                  <td className="py-2.5 text-center text-emerald-600 font-semibold">92.1%</td>
                  <td className="py-2.5 text-center font-medium">74.5%</td>
                  <td className="py-2.5 text-center text-emerald-600 font-semibold">88.2%</td>
                  <td className="py-2.5 text-center text-gray-600">1:16</td>
                </tr>
                <tr className="hover:bg-gray-50/50">
                  <td className="py-2.5 font-bold text-gray-900">East Valley Preparatory</td>
                  <td className="py-2.5 text-center text-emerald-600 font-semibold">93.5%</td>
                  <td className="py-2.5 text-center font-medium">76.0%</td>
                  <td className="py-2.5 text-center text-emerald-600 font-semibold">89.5%</td>
                  <td className="py-2.5 text-center text-gray-600">1:15</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-[#1D2B20] text-white p-6 rounded-3xl shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Governance & Intelligence</span>
            <h3 className="text-base font-bold mt-1">Enterprise Automation Hub</h3>
            <p className="text-xs text-gray-300 mt-2 leading-relaxed">
              Real-time multi-stage approval queue, omnichannel announcements, and AI risk monitoring are active across all branches.
            </p>
          </div>
          <div className="space-y-2 mt-4 pt-4 border-t border-white/10">
            <a
              href="/approvals"
              className="block w-full py-2 px-3 bg-white/10 hover:bg-white/20 text-center rounded-xl text-xs font-semibold transition"
            >
              Open Multi-Stage Approval Queue →
            </a>
            <a
              href="/ai-hub"
              className="block w-full py-2 px-3 bg-emerald-500 hover:bg-emerald-600 text-slate-900 text-center rounded-xl text-xs font-bold transition"
            >
              Launch AI Cognitive Hub →
            </a>
          </div>
        </div>
      </div>

      {/* Add Campus Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[#E9DDCC] shadow-2xl">
            <h3 className="text-base font-bold text-[#1D2B20] mb-1">Provision New School Campus</h3>
            <p className="text-xs text-gray-500 mb-4">Register a new physical branch in the multi-campus hierarchy.</p>

            <form onSubmit={handleCreateCampus} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Campus Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CampusConnect West End Preparatory"
                  value={newCampus.name}
                  onChange={(e) => setNewCampus({ ...newCampus, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Branch Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CAMPUS-WE"
                    value={newCampus.code}
                    onChange={(e) => setNewCampus({ ...newCampus, code: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Austin"
                    value={newCampus.city}
                    onChange={(e) => setNewCampus({ ...newCampus, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">State *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Texas"
                    value={newCampus.state}
                    onChange={(e) => setNewCampus({ ...newCampus, state: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="westend@campusconnect.edu"
                    value={newCampus.email}
                    onChange={(e) => setNewCampus({ ...newCampus, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Physical Address *</label>
                <input
                  type="text"
                  required
                  placeholder="500 Academy Way"
                  value={newCampus.address}
                  onChange={(e) => setNewCampus({ ...newCampus, address: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="+1 (555) 012-3456"
                  value={newCampus.phone}
                  onChange={(e) => setNewCampus({ ...newCampus, phone: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E9DDCC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D2B20]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1D2B20] text-white text-xs font-bold rounded-xl shadow-xs hover:bg-[#283B2C]"
                >
                  Confirm Provisioning
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

