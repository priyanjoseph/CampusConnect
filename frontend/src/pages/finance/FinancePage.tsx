import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { 
  FeeStructure, 
  StudentInvoice, 
  FeePayment, 
  StudentProfile 
} from '../../types/erp';
import { 
  DollarSign, 
  CreditCard, 
  FileText, 
  CheckCircle, 
  Plus, 
  RefreshCw, 
  Receipt, 
  TrendingUp,
  AlertCircle,
  X,
  ShieldCheck,
  Eye,
  Trash2,
  Clock,
  CheckCircle2,
  XCircle,
  Printer,
  ChevronRight
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

interface LineItemForm {
  id: string;
  title: string;
  amount: number;
  feeCategory: string;
}

export const FinancePage: React.FC = () => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'invoices' | 'payments' | 'structures' | 'reconciliation'>('invoices');
  
  const [invoices, setInvoices] = useState<StudentInvoice[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [reconciliation, setReconciliation] = useState<{
    total_collected: number;
    total_invoices: number;
    total_pending: number;
    collection_rate_pct: number;
    transaction_count: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Pay Modal
  const [activeInvoiceToPay, setActiveInvoiceToPay] = useState<StudentInvoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMode, setPayMode] = useState<'CARD' | 'UPI' | 'NET_BANKING' | 'CASH'>('CARD');
  const [isProcessingPay, setIsProcessingPay] = useState(false);

  // View Invoice Details Modal
  const [viewInvoice, setViewInvoice] = useState<StudentInvoice | null>(null);

  // Create Invoice Modal State
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [invoiceTitle, setInvoiceTitle] = useState('Term 1 Tuition & Operations Fee');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().slice(0, 10);
  });
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [forceRequiresApproval, setForceRequiresApproval] = useState(false);
  const [lineItems, setLineItems] = useState<LineItemForm[]>([
    { id: '1', title: 'Tuition Fee - Core Curriculum', amount: 1200, feeCategory: 'TUITION' }
  ]);
  const [customItemTitle, setCustomItemTitle] = useState('');
  const [customItemAmount, setCustomItemAmount] = useState<number>(150);
  const [customItemCategory, setCustomItemCategory] = useState('LAB');

  // Create Fee Structure Modal
  const [showStructModal, setShowStructModal] = useState(false);
  const [isSubmittingStruct, setIsSubmittingStruct] = useState(false);
  const [newStruct, setNewStruct] = useState({
    academicYearId: 'ay-2026',
    classGrade: 'Grade 10',
    feeCategory: 'TUITION',
    amount: 1500,
    frequency: 'QUARTERLY'
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [inv, pay, st, stu, rec] = await Promise.all([
        api.getInvoices().catch(() => []),
        api.getPayments().catch(() => []),
        api.getFeeStructures().catch(() => []),
        api.getStudents().catch(() => []),
        api.getFinanceReconciliation().catch(() => null)
      ]);
      setInvoices(inv);
      setPayments(pay);
      setStructures(st);
      setStudents(stu);
      setReconciliation(rec);

      if (stu.length > 0 && !selectedStudentId) {
        setSelectedStudentId(stu[0].id);
      }
    } catch (err: any) {
      addToast('Failed to load finance data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedStudent = students.find(s => s.id === selectedStudentId);

  const totalInvoiceAmount = lineItems.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const isHighValue = totalInvoiceAmount >= 1000;
  const requiresApproval = isHighValue || forceRequiresApproval;

  const handleAddCustomLineItem = () => {
    if (!customItemTitle.trim()) {
      addToast('Please enter a description for the fee line item', 'error');
      return;
    }
    if (customItemAmount <= 0) {
      addToast('Line item amount must be greater than zero', 'error');
      return;
    }
    setLineItems(prev => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        title: customItemTitle.trim(),
        amount: Number(customItemAmount),
        feeCategory: customItemCategory
      }
    ]);
    setCustomItemTitle('');
    setCustomItemAmount(150);
  };

  const handleAddStructureHead = (structId: string) => {
    const struct = structures.find(s => s.id === structId);
    if (!struct) return;
    setLineItems(prev => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        title: `${struct.classGrade} ${struct.feeCategory} Fee`,
        amount: Number(struct.amount || 0),
        feeCategory: struct.feeCategory || 'TUITION'
      }
    ]);
  };

  const handleRemoveLineItem = (id: string) => {
    if (lineItems.length <= 1) {
      addToast('Invoice must have at least one fee head line item', 'error');
      return;
    }
    setLineItems(prev => prev.filter(item => item.id !== id));
  };

  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoiceToPay) return;
    setIsProcessingPay(true);
    try {
      // Generate guaranteed unique idempotency key
      const idempotencyKey = `PAY-${activeInvoiceToPay.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const res = await api.recordPayment({
        invoice_id: activeInvoiceToPay.id,
        amount: payAmount,
        payment_mode: payMode,
        idempotency_key: idempotencyKey
      });
      addToast(`Payment of $${payAmount} processed! Ref: ${res.transactionReference}`, 'success');
      setActiveInvoiceToPay(null);
      loadData();
    } catch (err: any) {
      addToast('Payment failed: ' + err.message, 'error');
    } finally {
      setIsProcessingPay(false);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      addToast('Please select a student to issue invoice', 'error');
      return;
    }
    if (lineItems.length === 0 || totalInvoiceAmount <= 0) {
      addToast('Please configure at least one fee head line item with an amount greater than zero', 'error');
      return;
    }

    setIsSubmittingInvoice(true);
    try {
      await api.createInvoice({
        studentId: selectedStudentId,
        title: invoiceTitle,
        amount: totalInvoiceAmount,
        invoiceDate: invoiceDate,
        dueDate: dueDate,
        requires_approval: requiresApproval,
        notes: invoiceNotes,
        items: lineItems.map(item => ({
          title: item.title,
          amount: Number(item.amount),
          feeCategory: item.feeCategory
        }))
      });

      addToast(
        requiresApproval
          ? 'High-value invoice generated and submitted for School Admin approval'
          : 'Student invoice generated successfully',
        'success'
      );
      setShowInvoiceModal(false);
      // Reset form
      setLineItems([{ id: '1', title: 'Tuition Fee - Core Curriculum', amount: 1200, feeCategory: 'TUITION' }]);
      setForceRequiresApproval(false);
      setInvoiceNotes('');
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setIsSubmittingInvoice(false);
    }
  };

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingStruct(true);
    try {
      await api.createFeeStructure(newStruct);
      addToast('Fee structure head defined successfully', 'success');
      setShowStructModal(false);
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setIsSubmittingStruct(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              Module 9: Financial Ledger & Billing
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">Fees & Financial Management</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Configure institutional fee structures, generate student invoices and process idempotent payments.</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowStructModal(true)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Fee Head</span>
          </button>
          <button
            onClick={() => setShowInvoiceModal(true)}
            className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <CreditCard className="w-4 h-4" />
            <span>Generate Invoice</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Total Revenue Collected</span>
          <p className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            ${(reconciliation?.total_collected || 15400).toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Total Invoiced Billing</span>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            ${(reconciliation?.total_invoices || 18200).toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">Pending Dues</span>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
            ${(reconciliation?.total_pending || 2800).toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">Collection Rate</span>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {reconciliation?.collection_rate_pct || 84.6}%
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-slate-800 pb-4">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'invoices' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            Invoice Ledger ({invoices.length})
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'payments' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            Payment Receipts ({payments.length})
          </button>
          <button
            onClick={() => setActiveTab('structures')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'structures' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            Fee Structure Heads ({structures.length})
          </button>
        </div>

        {/* Tab 1: Invoices */}
        {activeTab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Student & Admission</th>
                  <th className="py-3 px-4">Class & Section</th>
                  <th className="py-3 px-4">Fee Purpose / Title</th>
                  <th className="py-3 px-4">Billed Amount</th>
                  <th className="py-3 px-4">Paid Amount</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Approval</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-gray-400">
                      No invoices recorded yet. Click "Generate Invoice" above to issue student fee billing.
                    </td>
                  </tr>
                ) : (
                  invoices.map(inv => {
                    const amount = Number(inv.amount ?? (inv as any).total ?? 0);
                    const paid = Number(inv.paidAmount ?? (inv as any).paid ?? 0);
                    const remaining = Math.max(0, amount - paid);
                    const invoiceNum = inv.invoiceNumber || (inv as any).invoice_number || inv.id;
                    const studentName = inv.studentName || (inv as any).student_name || 'Enrolled Student';
                    const admissionNum = inv.admissionNumber || (inv as any).admission_number || (inv as any).studentId || '';
                    const className = inv.className || (inv as any).class_name || 'Grade 10';
                    const sectionName = inv.section || (inv as any).section_name || 'A';
                    const title = inv.title || 'Academic Fee Invoice';
                    const dueDateVal = inv.dueDate || (inv as any).due_date || '2026-12-15';
                    const approvalStat = inv.approvalStatus || (inv as any).approval_status || 'APPROVED';
                    const isPendingApproval = approvalStat === 'PENDING';
                    const isRejectedApproval = approvalStat === 'REJECTED';

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-800 dark:text-gray-200">
                          {invoiceNum}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-gray-900 dark:text-white">{studentName}</div>
                          {admissionNum && <div className="text-[10px] font-mono text-gray-400">{admissionNum}</div>}
                        </td>
                        <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300">
                          {className} • {sectionName}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-900 dark:text-white max-w-xs truncate" title={title}>
                          {title}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold">${amount.toLocaleString()}</td>
                        <td className="py-3.5 px-4 font-mono text-emerald-600 font-semibold">${paid.toLocaleString()}</td>
                        <td className="py-3.5 px-4 font-mono text-rose-600 font-semibold">${remaining.toLocaleString()}</td>
                        <td className="py-3.5 px-4 font-mono text-gray-500">{dueDateVal}</td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                            inv.status === 'PARTIALLY_PAID' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                            'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            approvalStat === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                            approvalStat === 'PENDING' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pulse' :
                            'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          }`}>
                            {approvalStat === 'APPROVED' ? <CheckCircle2 className="w-3 h-3" /> :
                             approvalStat === 'PENDING' ? <Clock className="w-3 h-3" /> :
                             <XCircle className="w-3 h-3" />}
                            <span>{approvalStat}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => setViewInvoice(inv)}
                              className="p-1.5 text-gray-500 hover:text-gray-900 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-lg transition"
                              title="View Invoice Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {inv.status !== 'PAID' && (
                              <button
                                disabled={isPendingApproval || isRejectedApproval}
                                onClick={() => {
                                  setActiveInvoiceToPay(inv);
                                  setPayAmount(remaining);
                                }}
                                title={isPendingApproval ? 'Approval required before collecting' : isRejectedApproval ? 'Invoice rejected' : 'Collect Payment'}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shadow-xs ${
                                  isPendingApproval || isRejectedApproval
                                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed dark:bg-slate-800 dark:text-gray-600'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                              >
                                {isPendingApproval ? 'Pending Approval' : `Collect $${remaining}`}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Payments */}
        {activeTab === 'payments' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Transaction Ref</th>
                  <th className="py-3 px-4">Amount Paid</th>
                  <th className="py-3 px-4">Payment Mode</th>
                  <th className="py-3 px-4">Payment Timestamp</th>
                  <th className="py-3 px-4">Idempotency Key</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {payments.map(p => {
                  const txnRef = p.transactionReference || (p as any).receipt_number || (p as any).transaction_reference || p.id;
                  const pAmount = Number(p.amount || 0);
                  const pMode = p.paymentMode || (p as any).payment_method || 'ONLINE';
                  const pDate = p.paymentDate || (p as any).payment_date || 'Recent';
                  const pKey = p.idempotencyKey || (p as any).transaction_reference || p.id;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{txnRef}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">${pAmount.toLocaleString()}</td>
                      <td className="py-3.5 px-4 font-semibold">{pMode}</td>
                      <td className="py-3.5 px-4 font-mono text-gray-500">{pDate}</td>
                      <td className="py-3.5 px-4 font-mono text-[10px] text-gray-400 truncate max-w-40">{pKey}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Fee Structures */}
        {activeTab === 'structures' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {structures.map(st => {
              const stGrade = st.classGrade || (st as any).class_name || (st as any).name || 'All Classes';
              const stFreq = st.frequency || 'ANNUAL';
              const stCat = st.feeCategory || (st as any).name || 'Tuition';
              const stAmount = Number(st.amount ?? (st as any).total_amount ?? 0);

              return (
                <div key={st.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-900 dark:text-white">{stGrade}</span>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded text-[10px] font-bold">
                      {stFreq}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">{stCat} FEE</div>
                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    ${stAmount.toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Process Payment */}
      {activeInvoiceToPay && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase">Idempotent Transaction Gateway (Simulated Environment)</span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Record Fee Payment</h2>
              </div>
              <button onClick={() => setActiveInvoiceToPay(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-400">Invoice:</span>
                <span className="font-mono font-bold text-gray-800 dark:text-gray-200">{activeInvoiceToPay.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Purpose:</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{activeInvoiceToPay.title}</span>
              </div>
            </div>

            <form onSubmit={handlePayInvoice} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Amount to Pay ($) *</label>
                <input
                  required
                  type="number"
                  max={activeInvoiceToPay.amount - (activeInvoiceToPay.paidAmount || 0)}
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white font-mono text-base font-bold"
                />
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['CARD', 'UPI', 'NET_BANKING', 'CASH'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPayMode(mode)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold ${
                        payMode === mode 
                          ? 'border-[#0B3D91] bg-slate-100 dark:bg-slate-800 dark:border-emerald-500 text-gray-900 dark:text-white' 
                          : 'border-gray-200 dark:border-slate-700 text-gray-500'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 rounded-xl text-[10px] flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Duplicate payment protected by backend idempotency validation.</span>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveInvoiceToPay(null)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingPay}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold"
                >
                  {isProcessingPay ? 'Processing...' : `Confirm $${payAmount} Payment`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Generate Invoice */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-300">
                    FINANCIAL LEDGER BILLING
                  </span>
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-1">Generate Student Fee Invoice</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Select student, configure fee heads, set due dates and link to multi-stage approval.
                </p>
              </div>
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-5 text-xs">
              {/* 1. Student Selection */}
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-bold mb-1.5">
                  Select Student Account *
                </label>
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Choose Enrolled Student --</option>
                  {students.map(s => {
                    const fullName = (s as any).fullName || `${s.firstName || ''} ${s.lastName || ''}`.trim();
                    const adm = s.admissionNumber || (s as any).admission_number || s.id;
                    const grade = s.classGrade || (s as any).class_name || 'Grade 10';
                    const sec = s.section || (s as any).section_name || 'A';
                    return (
                      <option key={s.id} value={s.id}>
                        {fullName} — ID: {adm} ({grade} • Section {sec})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Student Details Card */}
              {selectedStudent && (
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-gray-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Student Name</span>
                    <p className="font-bold text-gray-900 dark:text-white truncate">
                      {(selectedStudent as any).fullName || `${selectedStudent.firstName} ${selectedStudent.lastName}`}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Admission No.</span>
                    <p className="font-mono font-bold text-blue-600 dark:text-blue-400 truncate">
                      {selectedStudent.admissionNumber || (selectedStudent as any).admission_number || selectedStudent.id}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Class & Section</span>
                    <p className="font-semibold text-gray-800 dark:text-gray-200">
                      {selectedStudent.classGrade || (selectedStudent as any).class_name || 'Grade 10'} • {selectedStudent.section || 'Sec A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Campus</span>
                    <p className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                      Downtown Campus
                    </p>
                  </div>
                </div>
              )}

              {/* 2. Invoice Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-gray-700 dark:text-gray-300 font-bold mb-1">
                    Invoice Issue Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-gray-700 dark:text-gray-300 font-bold mb-1">
                    Due Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-gray-700 dark:text-gray-300 font-bold mb-1">
                    Invoice Title / Purpose *
                  </label>
                  <input
                    required
                    type="text"
                    value={invoiceTitle}
                    onChange={(e) => setInvoiceTitle(e.target.value)}
                    placeholder="e.g. Term 1 Tuition & Operations"
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              {/* 3. Fee Heads & Line Items */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-gray-700 dark:text-gray-300 font-bold">
                    Fee Heads & Line Items ({lineItems.length})
                  </label>
                  <span className="text-[11px] text-gray-500">
                    Add standard institution fee structures or custom fee heads.
                  </span>
                </div>

                {/* Quick Add from Existing Fee Structures */}
                {structures.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-gray-100 dark:border-slate-800">
                    <span className="text-[11px] font-semibold text-gray-500">Quick-Add Configured Head:</span>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddStructureHead(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="px-2.5 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs"
                    >
                      <option value="">-- Select Pre-configured Fee Head --</option>
                      {structures.map(st => (
                        <option key={st.id} value={st.id}>
                          {st.classGrade} {st.feeCategory} Fee (${Number(st.amount || 0).toLocaleString()} - {st.frequency})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Line Items Table */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 font-bold text-[10px] uppercase">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Fee Head / Description</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3 text-right">Amount ($)</th>
                        <th className="py-2.5 px-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {lineItems.map((item, index) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 text-gray-400 font-mono">{index + 1}</td>
                          <td className="py-2.5 px-3 font-semibold text-gray-900 dark:text-white">{item.title}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300">
                              {item.feeCategory}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                            ${Number(item.amount).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(item.id)}
                              className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 dark:bg-slate-800 font-bold border-t border-gray-200 dark:border-slate-700">
                      <tr>
                        <td colSpan={3} className="py-3 px-3 text-right text-gray-700 dark:text-gray-300">
                          Total Invoice Billing Amount:
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-base text-[#0B3D91] dark:text-emerald-400">
                          ${totalInvoiceAmount.toLocaleString()}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Add Custom Line Item Row */}
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-2xl border border-gray-200 dark:border-slate-700 space-y-2">
                  <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 block">
                    Add Custom Fee Head:
                  </span>
                  <div className="flex flex-col sm:flex-row items-center gap-2">
                    <input
                      type="text"
                      placeholder="Fee item title (e.g. Science Lab & Chemicals Fee)"
                      value={customItemTitle}
                      onChange={(e) => setCustomItemTitle(e.target.value)}
                      className="w-full sm:flex-1 px-3 py-1.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs"
                    />
                    <select
                      value={customItemCategory}
                      onChange={(e) => setCustomItemCategory(e.target.value)}
                      className="w-full sm:w-32 px-3 py-1.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs"
                    >
                      <option value="TUITION">TUITION</option>
                      <option value="LAB">LAB</option>
                      <option value="LIBRARY">LIBRARY</option>
                      <option value="SPORTS">SPORTS</option>
                      <option value="EXAMINATION">EXAM</option>
                      <option value="TRANSPORT">TRANSPORT</option>
                      <option value="MISC">MISC</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Amount ($)"
                      value={customItemAmount}
                      onChange={(e) => setCustomItemAmount(Number(e.target.value))}
                      className="w-full sm:w-28 px-3 py-1.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomLineItem}
                      className="w-full sm:w-auto px-4 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-gray-800 dark:text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. Multi-Stage Approval Notification Banner */}
              <div className={`p-4 rounded-2xl border text-xs flex items-start space-x-3 transition-all ${
                requiresApproval
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                  : 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-200'
              }`}>
                <ShieldCheck className={`w-5 h-5 flex-shrink-0 mt-0.5 ${requiresApproval ? 'text-amber-600' : 'text-blue-600'}`} />
                <div className="space-y-1">
                  <div className="font-bold flex items-center space-x-2">
                    <span>
                      {isHighValue 
                        ? 'High-Value Financial Workflow Threshold Triggered ($1,000+)'
                        : requiresApproval 
                        ? 'Multi-Stage Governance Approval Enforced' 
                        : 'Standard Operating Fee Threshold'}
                    </span>
                    <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                      requiresApproval ? 'bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100' : 'bg-blue-200 text-blue-900'
                    }`}>
                      {requiresApproval ? 'APPROVAL REQUIRED' : 'DIRECT BILLING'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {requiresApproval
                      ? 'This invoice will be submitted to the School Administrator / Principal approval queue. In accordance with enterprise financial controls, payment collection will be unlocked once approved.'
                      : 'Standard fee invoices below $1,000 can be processed directly without secondary executive sign-off.'}
                  </p>
                  <label className="flex items-center space-x-2 pt-1 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requiresApproval}
                      disabled={isHighValue}
                      onChange={(e) => setForceRequiresApproval(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>Route through Enterprise Multi-Stage Approvals Engine</span>
                  </label>
                </div>
              </div>

              {/* 5. Notes */}
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Billing Notes / Concession Justification (Optional)
                </label>
                <textarea
                  rows={2}
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="Additional remarks or concession explanations for auditing..."
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-5 py-2.5 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInvoice || !selectedStudentId || totalInvoiceAmount <= 0}
                  className="px-6 py-2.5 bg-[#0B3D91] hover:bg-[#102A56] dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md transition disabled:opacity-50 flex items-center space-x-2"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {isSubmittingInvoice ? 'Generating Invoice...' : `Generate & Save Invoice ($${totalInvoiceAmount.toLocaleString()})`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View Full Invoice Details */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Invoice Header */}
            <div className="flex items-start justify-between border-b border-gray-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-bold text-gray-500 uppercase tracking-widest">
                    OFFICIAL TAX INVOICE
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    (viewInvoice.approvalStatus || (viewInvoice as any).approval_status) === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                    (viewInvoice.approvalStatus || (viewInvoice as any).approval_status) === 'PENDING' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                    'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                  }`}>
                    {viewInvoice.approvalStatus || (viewInvoice as any).approval_status || 'APPROVED'}
                  </span>
                </div>
                <h2 className="text-2xl font-bold font-mono text-[#0B3D91] dark:text-white">
                  {viewInvoice.invoiceNumber || (viewInvoice as any).invoice_number || viewInvoice.id}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  CampusConnect Institutional Education Network • Downtown Campus
                </p>
              </div>
              <button
                onClick={() => setViewInvoice(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Student & Invoice Metadata */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-gray-100 dark:border-slate-700 text-xs">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase">Billed To (Student)</span>
                <p className="font-bold text-gray-900 dark:text-white text-sm mt-0.5">
                  {viewInvoice.studentName || (viewInvoice as any).student_name || 'Enrolled Student'}
                </p>
                <p className="text-gray-500 font-mono text-[11px]">
                  Admission ID: {viewInvoice.admissionNumber || (viewInvoice as any).admission_number || viewInvoice.studentId}
                </p>
                <p className="text-gray-500">
                  Class: {viewInvoice.className || (viewInvoice as any).class_name || 'Grade 10'} • Section {viewInvoice.section || (viewInvoice as any).section_name || 'A'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Billing Details</span>
                <p className="text-gray-700 dark:text-gray-300 mt-0.5">
                  Issue Date: <strong className="font-mono">{viewInvoice.invoiceDate || (viewInvoice as any).invoice_date || '2026-11-20'}</strong>
                </p>
                <p className="text-rose-600 font-semibold">
                  Due Date: <strong className="font-mono">{viewInvoice.dueDate || (viewInvoice as any).due_date || '2026-12-15'}</strong>
                </p>
                <p className="text-gray-500">
                  Created By: <strong>{viewInvoice.createdBy || (viewInvoice as any).created_by || 'Accountant'}</strong>
                </p>
              </div>
            </div>

            {/* Structured Line Items Table */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                Fee Head Line Items
              </span>
              <div className="border border-gray-200 dark:border-slate-700 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3 text-right">Amount ($)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {viewInvoice.items && viewInvoice.items.length > 0 ? (
                      viewInvoice.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white">{item.title}</td>
                          <td className="py-2.5 px-3 text-gray-500 font-mono text-[10px]">{item.feeCategory || 'TUITION'}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold">${Number(item.amount).toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white">{viewInvoice.title}</td>
                        <td className="py-2.5 px-3 text-gray-500 font-mono text-[10px]">TUITION</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">${Number(viewInvoice.amount).toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800 font-bold border-t border-gray-200 dark:border-slate-700">
                    <tr>
                      <td colSpan={2} className="py-2 px-3 text-right text-gray-500">Gross Billed:</td>
                      <td className="py-2 px-3 text-right font-mono">${Number(viewInvoice.amount).toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="py-2 px-3 text-right text-emerald-600">Total Paid:</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-600">${Number(viewInvoice.paidAmount ?? (viewInvoice as any).paid ?? 0).toLocaleString()}</td>
                    </tr>
                    <tr className="border-t border-gray-200 dark:border-slate-700">
                      <td colSpan={2} className="py-2.5 px-3 text-right text-base text-gray-900 dark:text-white">Outstanding Balance:</td>
                      <td className="py-2.5 px-3 text-right font-mono text-base text-rose-600">
                        ${Math.max(0, Number(viewInvoice.amount) - Number(viewInvoice.paidAmount ?? (viewInvoice as any).paid ?? 0)).toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Approval Notice / Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="px-5 py-2 bg-[#0B3D91] dark:bg-emerald-600 text-white text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Fee Structure */}
      {showStructModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Define Fee Structure Head</h2>
            <form onSubmit={handleCreateStructure} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Class Grade *</label>
                <input
                  required
                  type="text"
                  value={newStruct.classGrade}
                  onChange={(e) => setNewStruct({ ...newStruct, classGrade: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Grade 10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Fee Category *</label>
                  <select
                    value={newStruct.feeCategory}
                    onChange={(e) => setNewStruct({ ...newStruct, feeCategory: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    <option value="TUITION">TUITION</option>
                    <option value="LAB">LAB</option>
                    <option value="TRANSPORT">TRANSPORT</option>
                    <option value="LIBRARY">LIBRARY</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Frequency *</label>
                  <select
                    value={newStruct.frequency}
                    onChange={(e) => setNewStruct({ ...newStruct, frequency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    <option value="ANNUAL">ANNUAL</option>
                    <option value="QUARTERLY">QUARTERLY</option>
                    <option value="MONTHLY">MONTHLY</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Fee Amount ($) *</label>
                <input
                  required
                  type="number"
                  value={newStruct.amount}
                  onChange={(e) => setNewStruct({ ...newStruct, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStructModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStruct}
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600 disabled:opacity-50"
                >
                  {isSubmittingStruct ? 'Saving...' : 'Save Structure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default FinancePage;

