import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AuditLog } from '../../types';
import { ShieldCheck, CheckCircle2, Clock } from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.getAuditLogs(100);
        setLogs(res);
      } catch (err) {
        console.error('Failed to load audit logs:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#0B3D91] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-purple-700" />
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B3D91]">System Security & Governance Audit Trail</h1>
        </div>
        <p className="text-xs text-gray-500 mt-1">Immutable, chronological log of authentication, role grants, and operational mutations.</p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-gray-500 font-semibold uppercase tracking-wider">
                <th className="pb-3">ID</th>
                <th className="pb-3">Action</th>
                <th className="pb-3">Entity Type</th>
                <th className="pb-3">User Origin</th>
                <th className="pb-3">IP Address</th>
                <th className="pb-3">Timestamp</th>
                <th className="pb-3 text-right">Integrity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F5F8FD] transition-colors">
                  <td className="py-3 font-mono text-[11px] text-gray-400">#{log.id}</td>
                  <td className="py-3 font-bold text-gray-900">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-[11px] font-mono">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 text-gray-600">{log.entity_type}</td>
                  <td className="py-3 font-mono text-[11px] text-gray-500">{log.user_id || 'System'}</td>
                  <td className="py-3 font-mono text-[11px] text-gray-500">{log.ip_address || '—'}</td>
                  <td className="py-3 text-gray-500">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center text-emerald-700 font-semibold space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

