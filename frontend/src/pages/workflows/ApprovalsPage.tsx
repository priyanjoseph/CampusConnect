import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ApprovalRequestItem } from '../../types/erp';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Filter, 
  Search, 
  ArrowUpRight, 
  ShieldCheck, 
  MessageSquare,
  Sparkles,
  Layers,
  Check,
  X,
  User,
  Calendar,
  FileText
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';

export const ApprovalsPage: React.FC = () => {
  const { addToast } = useToast();
  const { user } = useAuth();
  const isAccountant = Boolean(
    user?.roles?.includes('ACCOUNTANT') && 
    !user?.roles?.includes('SUPER_ADMIN') && 
    !user?.roles?.includes('SCHOOL_ADMIN')
  );
  const FINANCIAL_WORKFLOWS = ['INVOICE', 'CONCESSION', 'REFUND', 'EXPENSE', 'PAYROLL', 'FINANCIAL'];

  const [requests, setRequests] = useState<ApprovalRequestItem[]>([]);
  const [activeTab, setActiveTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Action Dialog State
  const [activeRequest, setActiveRequest] = useState<ApprovalRequestItem | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | 'ESCALATE'>('APPROVE');
  const [actionComments, setActionComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPendingApprovals();
      setRequests(data);
    } catch (err: any) {
      addToast('error', 'Failed to load approvals: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await api.executeApprovalAction(
        activeRequest.id,
        actionType,
        actionComments,
        rejectionReason
      );
      addToast('success', `Approval request ${actionType.toLowerCase()}d successfully`);
      setActiveRequest(null);
      setActionComments('');
      setRejectionReason('');
      await loadData();
    } catch (err: any) {
      addToast('error', 'Action failed: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const matchesFilter = (r: ApprovalRequestItem) => {
    // If accountant, never match non-financial workflows (e.g. LEAVE, ADMISSION)
    if (isAccountant && !FINANCIAL_WORKFLOWS.includes(r.workflow_type)) {
      return false;
    }
    const matchesType = selectedType === 'ALL' || r.workflow_type === selectedType;
    const matchesSearch = 
      r.entity_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.applicant_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  };

  const pendingRequests = requests.filter(r => r.status === 'PENDING' && matchesFilter(r));
  const approvedRequests = requests.filter(r => r.status === 'APPROVED' && matchesFilter(r));
  const rejectedRequests = requests.filter(r => r.status === 'REJECTED' && matchesFilter(r));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              {isAccountant ? 'Financial Governance' : 'Enterprise Governance'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isAccountant ? 'Financial Multi-Stage Approvals & Audit Trail' : 'Multi-Stage Approvals & Audit Trail'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isAccountant
              ? 'Audited financial governance: Invoices, Fee Adjustments & Concessions, Operational Expenses, Refunds & Payroll.'
              : 'Transaction-safe multi-stage approvals: Admissions, Leave, Invoices, Fee Concessions, Expenses & Payroll.'}
          </p>
        </div>

        {/* Status Counters */}
        <div className="flex items-center gap-2 flex-wrap">
          <button 
            onClick={() => setActiveTab('PENDING')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition-all ${
              activeTab === 'PENDING'
                ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700'
                : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-600" />
            <span>{requests.filter(r => r.status === 'PENDING').length} Pending</span>
          </button>
          <button 
            onClick={() => setActiveTab('APPROVED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition-all ${
              activeTab === 'APPROVED'
                ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-700'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{requests.filter(r => r.status === 'APPROVED').length} Approved</span>
          </button>
          <button 
            onClick={() => setActiveTab('REJECTED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 border transition-all ${
              activeTab === 'REJECTED'
                ? 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-700'
                : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
            }`}
          >
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>{requests.filter(r => r.status === 'REJECTED').length} Rejected</span>
          </button>
        </div>
      </div>

      {/* Separation of Duties Banner */}
      <div className="bg-blue-50 dark:bg-blue-950/20 border border-[#BFDBFE] dark:border-blue-900/40 p-4 rounded-2xl flex items-center justify-between text-xs text-blue-950 dark:text-blue-300">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <span>
            <strong>Separation of Duties Enforced:</strong> Applicants cannot approve their own requests. Multi-stage approvals require distinct executive sign-offs.
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-white dark:bg-slate-900 rounded border border-blue-300 dark:border-blue-800">
          Audit Trail Active
        </span>
      </div>

      {/* Filter and View Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab
                  ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab === 'ALL' ? 'All Sections' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 focus:outline-hidden"
          >
            {isAccountant ? (
              <>
                <option value="ALL">All Financial Workflows</option>
                <option value="INVOICE">INVOICE</option>
                <option value="CONCESSION">FEE CONCESSION / ADJUSTMENT</option>
                <option value="EXPENSE">OPERATIONAL EXPENSE</option>
                <option value="PAYROLL">PAYROLL</option>
                <option value="REFUND">REFUND</option>
              </>
            ) : (
              <>
                <option value="ALL">All Workflow Types</option>
                <option value="INVOICE">INVOICE</option>
                <option value="ADMISSION">ADMISSION</option>
                <option value="LEAVE">LEAVE</option>
                <option value="CONCESSION">CONCESSION</option>
                <option value="EXPENSE">EXPENSE</option>
                <option value="PAYROLL">PAYROLL</option>
                <option value="REFUND">REFUND</option>
              </>
            )}
          </select>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search requests..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden dark:text-white"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <div className="w-8 h-8 border-3 border-[#0B3D91] dark:border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs text-gray-500 dark:text-gray-400">Loading approval ledger...</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* SECTION 1: PENDING REQUESTS */}
          {(activeTab === 'ALL' || activeTab === 'PENDING') && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">Pending Requests Queue</h2>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">Items requiring administrative decision or review</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  {pendingRequests.length} pending
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Ref #</th>
                      <th className="py-3 px-4">Workflow Type</th>
                      <th className="py-3 px-4">Item Details / Title</th>
                      <th className="py-3 px-4">Applicant</th>
                      <th className="py-3 px-4">Stage</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {pendingRequests.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">
                          No pending approval requests in this view.
                        </td>
                      </tr>
                    ) : (
                      pendingRequests.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{r.id}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              {r.workflow_type}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">{r.entity_title}</div>
                            {r.comments && <div className="text-[11px] text-gray-400 mt-0.5">"{r.comments}"</div>}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-gray-700 dark:text-gray-300">{r.applicant_name}</td>
                          <td className="py-3.5 px-4 font-mono">
                            Stage {r.current_stage} / {r.total_stages}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              PENDING
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {r.applicant_id === user?.id ? (
                              <span className="text-[10px] text-gray-500 font-semibold px-2 py-1 bg-gray-100 dark:bg-slate-800 rounded-lg">
                                Your Request (Self-Approval Prohibited)
                              </span>
                            ) : isAccountant && r.approver_role !== 'ACCOUNTANT' ? (
                              <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold px-2 py-1 bg-amber-50 dark:bg-amber-950/40 rounded-lg border border-amber-200 dark:border-amber-800">
                                Awaiting Admin Review
                              </span>
                            ) : (
                              <div className="flex items-center justify-end space-x-1.5">
                                <button
                                  onClick={() => {
                                    setActiveRequest(r);
                                    setActionType('APPROVE');
                                  }}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => {
                                    setActiveRequest(r);
                                    setActionType('REJECT');
                                  }}
                                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 2: APPROVED REQUESTS */}
          {(activeTab === 'ALL' || activeTab === 'APPROVED') && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">Approved Requests</h2>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">Requests successfully ratified with logged approver identity</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {approvedRequests.length} approved
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Ref #</th>
                      <th className="py-3 px-4">Workflow Type</th>
                      <th className="py-3 px-4">Item Details / Title</th>
                      <th className="py-3 px-4">Applicant</th>
                      <th className="py-3 px-4">Decided By</th>
                      <th className="py-3 px-4">Approval Date</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {approvedRequests.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">
                          No approved requests logged yet.
                        </td>
                      </tr>
                    ) : (
                      approvedRequests.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{r.id}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              {r.workflow_type}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">{r.entity_title}</div>
                            {r.comments && <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">"{r.comments}"</div>}
                          </td>
                          <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">{r.applicant_name}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-gray-800 dark:text-gray-200">
                              {r.approver_name || 'Super Administrator'}
                            </div>
                            {r.approver_id && (
                              <div className="font-mono text-[10px] text-gray-400">{r.approver_id}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-gray-500">
                            {r.approval_timestamp ? new Date(r.approval_timestamp).toLocaleString() : (r.decided_at ? new Date(r.decided_at).toLocaleString() : 'Recently')}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <Check className="w-3 h-3 mr-1" /> APPROVED
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 3: REJECTED REQUESTS */}
          {(activeTab === 'ALL' || activeTab === 'REJECTED') && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center text-rose-600">
                    <XCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">Rejected Requests</h2>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">Declined requests with mandatory stated rejection justifications</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                  {rejectedRequests.length} rejected
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Ref #</th>
                      <th className="py-3 px-4">Workflow Type</th>
                      <th className="py-3 px-4">Item Details / Title</th>
                      <th className="py-3 px-4">Applicant</th>
                      <th className="py-3 px-4">Rejected By</th>
                      <th className="py-3 px-4">Rejection Reason</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {rejectedRequests.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">
                          No rejected requests recorded.
                        </td>
                      </tr>
                    ) : (
                      rejectedRequests.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{r.id}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              {r.workflow_type}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">{r.entity_title}</div>
                            {r.comments && <div className="text-[11px] text-gray-400 mt-0.5">"{r.comments}"</div>}
                          </td>
                          <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">{r.applicant_name}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-gray-800 dark:text-gray-200">
                              {r.approver_name || 'Super Administrator'}
                            </div>
                            <div className="font-mono text-[10px] text-gray-400">
                              {r.rejection_timestamp ? new Date(r.rejection_timestamp).toLocaleDateString() : 'Decided'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-rose-600 dark:text-rose-400 font-medium">
                              {r.rejection_reason || 'Administrative rejection'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                              <X className="w-3 h-3 mr-1" /> REJECTED
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Dialog Modal */}
      {activeRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {actionType === 'APPROVE' ? 'Confirm Approval' : 'Decline Request'}
            </h2>
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs space-y-1">
              <div className="font-bold text-gray-900 dark:text-white">{activeRequest.entity_title}</div>
              <div className="text-gray-500">Applicant: {activeRequest.applicant_name}</div>
            </div>

            <form onSubmit={handleAction} className="space-y-3 text-xs">
              {actionType === 'REJECT' && (
                <div>
                  <label className="block text-rose-600 dark:text-rose-400 font-bold mb-1">
                    Mandatory Rejection Reason *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full px-3 py-2 border border-rose-300 rounded-xl dark:bg-slate-800 dark:border-rose-700 dark:text-white"
                    placeholder="State reason for non-compliance..."
                  />
                </div>
              )}

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">
                  Executive Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  value={actionComments}
                  onChange={(e) => setActionComments(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="Optional review remarks..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setActiveRequest(null)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-4 py-2 text-white rounded-xl font-bold transition-opacity ${
                    actionType === 'APPROVE' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  } ${isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {isSubmitting ? 'Processing...' : `Confirm ${actionType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ApprovalsPage;
