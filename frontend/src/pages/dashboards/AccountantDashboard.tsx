import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { AccountantDashboardData } from '../../types';
import { 
  DollarSign, 
  CreditCard, 
  TrendingUp, 
  FileText, 
  Users, 
  CheckCircle2, 
  ArrowUpRight 
} from 'lucide-react';

export const AccountantDashboard: React.FC = () => {
  const { activeCampus } = useAuth();
  const [data, setData] = useState<AccountantDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await api.getAccountantDashboard();
        setData(res);
      } catch (err) {
        console.error('Failed to load finance dashboard:', err);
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
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-100 text-teal-900 border border-teal-200">
            Accounts & Human Resources
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1D2B20] mt-1">Finance & Payroll Control Center</h1>
        <p className="text-xs text-gray-500">Fee collections, cash receipts reconciliation, and staff payroll approvals for {data?.campus_name}.</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Fee Collection MTD</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">
            ${data?.total_fee_collected_mtd.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">92.6% of monthly quota</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pending Student Dues</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-800 mt-2">
            ${data?.total_pending_dues.toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">42 open invoices</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Collection Efficiency</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">{data?.collection_rate_pct}%</div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">+2.1% YoY performance</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E9DDCC] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Staff Payroll Status</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] mt-2">{data?.staff_payroll_processed_pct}%</div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">Next run: {data?.upcoming_payroll_date}</div>
        </div>
      </div>

      {/* Fee Category Progress & Monthly Expense Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1D2B20]">Fee Heads Target vs Realization</h2>
            <span className="text-xs text-gray-500">Term 2 Status</span>
          </div>

          <div className="space-y-3.5">
            {data?.fee_heads_summary.map((head) => {
              const pct = Math.round((head.collected / head.target) * 100);
              return (
                <div key={head.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-gray-800">{head.category}</span>
                    <span className="text-gray-600">
                      <strong>${head.collected.toLocaleString()}</strong> / ${head.target.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#1D2B20]">Campus Expense & Cost Centers</h2>
              <span className="text-xs font-semibold text-emerald-700">Under Budget</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-gray-100 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Allocated Monthly Budget:</span>
                <span className="font-bold text-gray-900">${data?.expense_summary.monthly_budget.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Actual Disbursed:</span>
                <span className="font-bold text-emerald-800">${data?.expense_summary.actual_spent.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-gray-200">
                <span className="text-gray-500">Favorable Variance:</span>
                <span className="font-bold text-emerald-700">+${data?.expense_summary.variance.toLocaleString()}</span>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 mt-3">
              Major operational cost: <strong>{data?.expense_summary.major_cost_center}</strong>.
            </p>
          </div>

          <div className="pt-4 border-t border-gray-100 flex gap-2">
            <button className="flex-1 py-2 bg-[#1D2B20] text-white rounded-xl text-xs font-bold hover:bg-[#283B2C] shadow-xs">
              Generate Trial Balance
            </button>
            <button className="flex-1 py-2 bg-[#FAF7F0] border border-[#E4D8C5] text-[#1D2B20] rounded-xl text-xs font-bold hover:bg-[#EFE9DD]">
              Approve Payroll
            </button>
          </div>
        </div>
      </div>

      {/* Recent Transactions Ledger */}
      <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-emerald-800" />
            <h2 className="text-sm font-bold text-[#1D2B20]">Recent Student Payment Ledger (Direct Receipts)</h2>
          </div>
          <span className="text-xs text-emerald-800 font-semibold flex items-center space-x-1 cursor-pointer hover:underline">
            <span>Export CSV</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E9DDCC] text-gray-500 font-semibold uppercase tracking-wider">
                <th className="pb-3">Receipt No</th>
                <th className="pb-3">Student Name</th>
                <th className="pb-3">Admission No</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Payment Mode</th>
                <th className="pb-3">Date</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.recent_transactions.map((tx) => (
                <tr key={tx.receipt_no} className="hover:bg-[#FAF7F0] transition-colors">
                  <td className="py-3 font-mono font-semibold text-gray-900">{tx.receipt_no}</td>
                  <td className="py-3 font-medium text-[#1D2B20]">{tx.student_name}</td>
                  <td className="py-3 font-mono text-[11px] text-gray-500">{tx.admission_no}</td>
                  <td className="py-3 font-bold text-gray-900">${tx.amount.toLocaleString()}</td>
                  <td className="py-3 text-gray-600">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-semibold">
                      {tx.payment_mode}
                    </span>
                  </td>
                  <td className="py-3 text-gray-500">{tx.date}</td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center text-emerald-700 font-semibold space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tx.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phase 3: Financial Governance & Fee Concessions Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1D2B20]">Fee Concessions & Scholarships</h3>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">
              $14,200 Granted
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Merit-based scholarships, sibling discounts, and need-based financial assistance are logged with separation-of-duties audit controls.
          </p>
          <div className="pt-2">
            <a
              href="/approvals"
              className="inline-flex items-center space-x-1.5 text-xs font-bold text-teal-800 hover:underline"
            >
              <span>View Pending Fee Concession Requests (3)</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#E9DDCC] p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1D2B20]">Multi-Year Ledger & BI Reports</h3>
            <span className="text-xs bg-indigo-100 text-indigo-800 font-bold px-2.5 py-0.5 rounded-full">
              Full Ledger Ready
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Export comprehensive institutional balance sheets, expense variance charts, and cash-flow projections.
          </p>
          <div className="pt-2">
            <a
              href="/reports"
              className="inline-flex items-center space-x-1.5 text-xs font-bold text-indigo-700 hover:underline"
            >
              <span>Open Financial BI Reporting Center</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

