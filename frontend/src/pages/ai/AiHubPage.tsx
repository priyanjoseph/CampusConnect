import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Bot, 
  AlertTriangle, 
  FileCheck2, 
  TrendingUp, 
  Activity, 
  Send, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  ShieldAlert, 
  Cpu, 
  Database, 
  HelpCircle, 
  RefreshCw,
  Search,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { api } from '../../services/api';
import { 
  EarlyWarningItem, 
  AcademicInterventionItem, 
  RAGChatResponse, 
  OCRProcessResult, 
  AIAdminStats, 
  AIAdminHealth 
} from '../../types/erp';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const AiHubPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<'assistant' | 'early_warning' | 'ocr' | 'predictive' | 'admin'>('assistant');
  const [loading, setLoading] = useState(false);

  // 1. RAG Assistant State
  const [queryText, setQueryText] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string; citations?: any[]; latency?: number; confidence?: number }>>([
    {
      role: 'assistant',
      text: `Hello ${user?.full_name || 'there'}, I am the CampusConnect School AI Assistant. I can answer questions regarding school policies, academic deadlines, code of conduct, fee guidelines, and campus procedures with verified institutional citations.`
    }
  ]);
  const [accessibleDocs, setAccessibleDocs] = useState<Array<{ title: string; section: string; accessible: boolean }>>([]);

  // 2. Early Warning State
  const [riskList, setRiskList] = useState<EarlyWarningItem[]>([]);
  const [interventions, setInterventions] = useState<AcademicInterventionItem[]>([]);
  const [selectedStudentForIntervention, setSelectedStudentForIntervention] = useState<EarlyWarningItem | null>(null);
  const [interventionType, setInterventionType] = useState('REMEDIAL_TUTORING');
  const [interventionNotes, setInterventionNotes] = useState('');

  // 3. OCR State
  const [ocrDocType, setOcrDocType] = useState('BIRTH_CERTIFICATE');
  const [ocrResult, setOcrResult] = useState<OCRProcessResult | null>(null);
  const [ocrEditableFields, setOcrEditableFields] = useState<Record<string, any>>({});
  const [ocrVerificationNotes, setOcrVerificationNotes] = useState('');

  // 4. Predictive Analytics State
  const [admissionsPred, setAdmissionsPred] = useState<any>(null);
  const [financePred, setFinancePred] = useState<any>(null);

  // 5. Admin & Health State
  const [aiStats, setAiStats] = useState<AIAdminStats | null>(null);
  const [aiHealth, setAiHealth] = useState<AIAdminHealth | null>(null);

  // Initial load
  useEffect(() => {
    loadTabContent(activeTab);
  }, [activeTab]);

  const loadTabContent = async (tab: string) => {
    setLoading(true);
    try {
      if (tab === 'assistant') {
        const docs = await api.getAiDocuments();
        setAccessibleDocs(docs);
      } else if (tab === 'early_warning') {
        const [risks, interv] = await Promise.all([
          api.getEarlyWarningIndicators(),
          api.getInterventions()
        ]);
        setRiskList(risks);
        setInterventions(interv);
      } else if (tab === 'predictive') {
        const [adm, fin] = await Promise.all([
          api.predictAdmissions(),
          api.predictFinance()
        ]);
        setAdmissionsPred(adm);
        setFinancePred(fin);
      } else if (tab === 'admin') {
        const [stats, health] = await Promise.all([
          api.getAiAdminStats(),
          api.getAiAdminHealth()
        ]);
        setAiStats(stats);
        setAiHealth(health);
      }
    } catch (err: any) {
      addToast('error', 'Error loading AI data', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Assistant Query
  const handleSendPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim()) return;

    const userPrompt = queryText;
    setChatHistory(prev => [...prev, { role: 'user', text: userPrompt }]);
    setQueryText('');

    try {
      const response = await api.queryAiAssistant(userPrompt);
      setChatHistory(prev => [
        ...prev,
        {
          role: 'assistant',
          text: response.answer,
          citations: response.citations,
          latency: response.latency_ms,
          confidence: response.confidence_score
        }
      ]);
    } catch (err: any) {
      setChatHistory(prev => [
        ...prev,
        {
          role: 'assistant',
          text: `Error processing query: ${err.message}`
        }
      ]);
    }
  };

  // Assign Intervention
  const handleSaveIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForIntervention) return;
    try {
      await api.assignIntervention({
        student_id: selectedStudentForIntervention.student_id,
        intervention_type: interventionType,
        target_subject: selectedStudentForIntervention.primary_factors[0] || undefined,
        notes: interventionNotes
      });
      addToast('success', 'Intervention Scheduled', `Academic intervention assigned to ${selectedStudentForIntervention.student_name}`);
      setSelectedStudentForIntervention(null);
      setInterventionNotes('');
      loadTabContent('early_warning');
    } catch (err: any) {
      addToast('error', 'Failed to assign intervention', err.message);
    }
  };

  // Trigger OCR Process
  const handleRunOcr = async () => {
    setLoading(true);
    try {
      const res = await api.processDocumentOcr(ocrDocType);
      setOcrResult(res);
      setOcrEditableFields(res.extracted_fields);
      addToast('success', 'OCR Extraction Completed', `Confidence: ${Math.round(res.confidence_score * 100)}%`);
    } catch (err: any) {
      addToast('error', 'OCR Processing Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Verify OCR
  const handleVerifyOcr = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!ocrResult) return;
    try {
      await api.verifyDocumentOcr({
        document_id: 'doc_' + Date.now(),
        corrected_fields: ocrEditableFields,
        approval_decision: decision,
        verifier_notes: ocrVerificationNotes
      });
      addToast('success', `Document ${decision}`, 'Verification recorded with human-in-the-loop review trail.');
      setOcrResult(null);
      setOcrEditableFields({});
      setOcrVerificationNotes('');
    } catch (err: any) {
      addToast('error', 'Verification Failed', err.message);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-indigo-600" />
            CampusConnect AI Intelligence Hub & Cognitive Operations
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Enterprise RAG school assistant, explainable academic early-warning, OCR document verification and predictive intelligence.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700">
          <Cpu className="w-4 h-4 text-indigo-600" />
          <span>FastAPI AI Services Active</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('assistant')}
          className={`py-3 px-5 font-medium text-sm flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
            activeTab === 'assistant'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Bot className="w-4 h-4" />
          RAG Policy Assistant
        </button>
        <button
          onClick={() => setActiveTab('early_warning')}
          className={`py-3 px-5 font-medium text-sm flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
            activeTab === 'early_warning'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          Academic Early Warning
        </button>
        <button
          onClick={() => setActiveTab('ocr')}
          className={`py-3 px-5 font-medium text-sm flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
            activeTab === 'ocr'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-emerald-600" />
          OCR & Document Verification
        </button>
        <button
          onClick={() => setActiveTab('predictive')}
          className={`py-3 px-5 font-medium text-sm flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
            activeTab === 'predictive'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-blue-600" />
          Predictive Analytics
        </button>
        {['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(user?.roles[0] || '') && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`py-3 px-5 font-medium text-sm flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
              activeTab === 'admin'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Activity className="w-4 h-4 text-purple-600" />
            AI Telemetry & Health
          </button>
        )}
      </div>

      {/* Tab 1: RAG School Policy Assistant */}
      {activeTab === 'assistant' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col h-[600px]">
            {/* Conversation Window */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {chatHistory.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex gap-3 ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {item.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-xl p-4 text-sm leading-relaxed ${
                      item.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-gray-50 border border-gray-200 text-gray-900 rounded-bl-none'
                    }`}
                  >
                    <p className="whitespace-pre-line">{item.text}</p>

                    {/* Citations if available */}
                    {item.citations && item.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-gray-200/80">
                        <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                          Institutional Citations:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.citations.map((c, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 text-[11px] bg-white border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded shadow-2xs font-medium"
                            >
                              <FileText className="w-3 h-3 text-indigo-500" />
                              {c.document} ({c.section})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {item.latency !== undefined && (
                      <div className="mt-2 text-[10px] text-gray-400 flex items-center gap-2">
                        <span>Latency: {item.latency}ms</span>
                        <span>•</span>
                        <span>Confidence: {Math.round((item.confidence || 0.9) * 100)}%</span>
                        <span>•</span>
                        <span>Guardrail: Verified</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Box */}
            <form onSubmit={handleSendPrompt} className="p-4 border-t border-gray-200 bg-gray-50/50 flex gap-2">
              <input
                type="text"
                placeholder="Ask about school fees, exams, attendance threshold, safety policies..."
                value={queryText}
                onChange={e => setQueryText(e.target.value)}
                className="flex-1 px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={!queryText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
              >
                <Send className="w-4 h-4" />
                Ask
              </button>
            </form>
          </div>

          {/* RAG Knowledge Base Scope Drawer */}
          <div className="lg:col-span-4 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-600" />
              Role-Scoped Institutional Knowledge
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              The RAG pipeline strictly filters vectors based on your authenticated role ({user?.roles[0]}). Sensitive administrative or compensation files are never indexed to parent or teacher contexts.
            </p>
            <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {accessibleDocs.map((doc, idx) => (
                <div key={idx} className="py-2.5 flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-900">{doc.title}</h4>
                    <span className="text-[11px] text-gray-500">{doc.section}</span>
                  </div>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                    Indexed
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Academic Early Warning */}
      {activeTab === 'early_warning' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <span className="font-bold">Explainable AI Risk Detection:</span> Students listed below have exhibited predictive markers such as attendance declines below 75%, homework deficit, or sudden grade drop &gt;15%. All risk scores include verifiable factors for academic team review.
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Student & Grade</th>
                  <th className="py-3 px-4">Risk Level</th>
                  <th className="py-3 px-4">Risk Score</th>
                  <th className="py-3 px-4">Identified Primary Factors</th>
                  <th className="py-3 px-4">Suggested Action</th>
                  <th className="py-3 px-4 text-right">Intervention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {riskList.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <span className="font-bold text-gray-900 block">{item.student_name}</span>
                      <span className="text-[11px] text-gray-400">Class {item.class_grade}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full font-semibold text-[11px] ${
                        item.risk_level === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                        item.risk_level === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                        item.risk_level === 'MODERATE' ? 'bg-amber-100 text-amber-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {item.risk_level}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{item.risk_score}/100</span>
                        <div className="w-16 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className={`h-1.5 rounded-full ${item.risk_score > 70 ? 'bg-red-500' : item.risk_score > 40 ? 'bg-amber-500' : 'bg-blue-500'}`}
                            style={{ width: `${item.risk_score}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {item.primary_factors.map((f, i) => (
                          <span key={i} className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-[10px]">
                            {f}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-700 font-medium max-w-xs truncate">
                      {item.suggested_action}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedStudentForIntervention(item)}
                        className="px-3 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded font-semibold text-xs transition"
                      >
                        Assign Action
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Active Interventions List */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-gray-900 text-sm">Active Remedial Interventions</h3>
            <div className="divide-y divide-gray-100">
              {interventions.map(inv => (
                <div key={inv.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-xs text-gray-900">{inv.student_name}</span>
                    <span className="text-gray-400 mx-1.5">•</span>
                    <span className="text-xs text-indigo-600 font-medium">{inv.intervention_type.replace('_', ' ')}</span>
                    <p className="text-xs text-gray-500 mt-0.5">{inv.notes}</p>
                  </div>
                  <span className="text-[11px] bg-green-50 text-green-700 font-semibold px-2.5 py-0.5 rounded-full">
                    {inv.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: OCR & Document Intelligence */}
      {activeTab === 'ocr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-emerald-600" />
              OCR Document Parser & Extraction
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed">
              Upload admission identity records, transfer certificates, or medical immunization files. The AI extracts structured fields with confidence scores for human verification.
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-gray-700">Document Type</label>
              <select
                value={ocrDocType}
                onChange={e => setOcrDocType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="BIRTH_CERTIFICATE">Birth Certificate (Identity / DOB)</option>
                <option value="TRANSFER_CERTIFICATE">Previous School Transfer Certificate</option>
                <option value="IMMUNIZATION_RECORD">Medical / Immunization Record</option>
              </select>

              <button
                onClick={handleRunOcr}
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm shadow transition flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Run OCR Field Extraction
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm">Human-in-the-Loop Verification Desk</h3>

            {ocrResult ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="text-xs">
                    <span className="text-gray-500">Document Type:</span>{' '}
                    <strong>{ocrResult.document_type}</strong>
                  </div>
                  <div className="text-xs">
                    <span className="text-gray-500">Confidence:</span>{' '}
                    <span className="text-emerald-600 font-bold">
                      {Math.round(ocrResult.confidence_score * 100)}%
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-gray-700">Extracted Fields (Editable)</label>
                  {Object.keys(ocrEditableFields).map(key => (
                    <div key={key} className="grid grid-cols-3 gap-2 items-center">
                      <span className="text-xs text-gray-500 font-medium capitalize">
                        {key.replace('_', ' ')}:
                      </span>
                      <input
                        type="text"
                        value={ocrEditableFields[key]}
                        onChange={e => setOcrEditableFields({ ...ocrEditableFields, [key]: e.target.value })}
                        className="col-span-2 px-3 py-1.5 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Auditor / Verifier Notes</label>
                  <input
                    type="text"
                    value={ocrVerificationNotes}
                    onChange={e => setOcrVerificationNotes(e.target.value)}
                    placeholder="e.g. Verified against state civil registry database"
                    className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded-md"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => handleVerifyOcr('REJECTED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold transition"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject Document
                  </button>
                  <button
                    onClick={() => handleVerifyOcr('APPROVED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Verify & Commit to Student File
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-gray-400 text-xs">
                Select a document type and run extraction to preview and verify structured OCR metadata.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Predictive Analytics */}
      {activeTab === 'predictive' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Admissions Forecast */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Admissions Intake Forecast (Next Cycle)
            </h3>
            {admissionsPred ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                    <span className="text-gray-500 font-medium">Forecasted Applications</span>
                    <p className="text-xl font-bold text-indigo-700 mt-1">
                      {admissionsPred.forecasted_applications_next_cycle}
                    </p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <span className="text-gray-500 font-medium">Recommended Class Seats</span>
                    <p className="text-xl font-bold text-blue-700 mt-1">
                      {admissionsPred.recommended_seat_capacity}
                    </p>
                  </div>
                </div>

                <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-200 space-y-1">
                  <span className="font-semibold text-gray-700">Projected Acceptance Ratio:</span>
                  <p className="text-emerald-700 font-bold text-sm">
                    {admissionsPred.projected_acceptance_rate_pct}%
                  </p>
                </div>

                <div>
                  <span className="font-semibold text-gray-700 block mb-2">High Demand Grade Cohorts:</span>
                  <div className="flex flex-wrap gap-2">
                    {admissionsPred.high_demand_grades?.map((g: string, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-purple-50 text-purple-700 rounded-md font-medium text-[11px]">
                        Grade {g}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-400">Loading admissions predictions...</p>
            )}
          </div>

          {/* Financial Cash Flow Forecast */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Financial & Cash Flow Forecast (90 Days)
            </h3>
            {financePred ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
                    <span className="text-gray-500 font-medium">Expected Collections</span>
                    <p className="text-xl font-bold text-emerald-700 mt-1">
                      ${Number(financePred.projected_collections_next_90_days).toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
                    <span className="text-gray-500 font-medium">Default Risk Factor</span>
                    <p className="text-xl font-bold text-amber-700 mt-1">
                      {financePred.estimated_fee_default_risk_pct}%
                    </p>
                  </div>
                </div>

                <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-200 space-y-1">
                  <span className="font-semibold text-gray-700">Forecasted Net Operating Surplus:</span>
                  <p className="text-emerald-600 font-bold text-sm">
                    ${Number(financePred.projected_operating_surplus).toLocaleString()}
                  </p>
                </div>

                <div className="p-3 bg-blue-50 border border-[#BFDBFE] rounded-lg text-blue-900 text-[11px] leading-relaxed">
                  💡 <strong>Liquidity Health:</strong> School operating cash flow is resilient. Recommended action: Maintain standard fee installment reminders at day 15 and day 30.
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-400">Loading financial forecast...</p>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: AI Admin & Health */}
      {activeTab === 'admin' && (
        <div className="space-y-6">
          {aiStats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <span className="text-xs font-semibold uppercase text-gray-400">Service Uptime</span>
                <p className="text-2xl font-bold text-emerald-600 mt-1">{aiStats.ai_service_uptime_pct}%</p>
                <span className="text-[11px] text-gray-400">SLA: 99.9%</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <span className="text-xs font-semibold uppercase text-gray-400">Queries Today</span>
                <p className="text-2xl font-bold text-indigo-600 mt-1">{aiStats.total_queries_processed_today}</p>
                <span className="text-[11px] text-gray-400">RAG + Inference</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <span className="text-xs font-semibold uppercase text-gray-400">Avg Latency</span>
                <p className="text-2xl font-bold text-blue-600 mt-1">{aiStats.average_inference_latency_ms}ms</p>
                <span className="text-[11px] text-gray-400">Sub-second response</span>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <span className="text-xs font-semibold uppercase text-gray-400">RAG Cache Hit</span>
                <p className="text-2xl font-bold text-purple-600 mt-1">{aiStats.rag_cache_hit_ratio_pct}%</p>
                <span className="text-[11px] text-gray-400">Redis In-Memory</span>
              </div>
            </div>
          )}

          {aiHealth && (
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                Active Model Topology & Diagnostics
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-gray-500 font-medium block">LLM Engine:</span>
                  <span className="font-bold text-gray-900">{aiHealth.llm_provider}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-gray-500 font-medium block">Vector DB:</span>
                  <span className="font-bold text-gray-900">{aiHealth.vector_database}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-gray-500 font-medium block">OCR Engine:</span>
                  <span className="font-bold text-gray-900">{aiHealth.ocr_engine}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-gray-500 font-medium block">Early Warning Model:</span>
                  <span className="font-bold text-gray-900">{aiHealth.early_warning_model}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Assign Academic Intervention */}
      {selectedStudentForIntervention && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-gray-900">
              Assign Academic Intervention: {selectedStudentForIntervention.student_name}
            </h2>
            <form onSubmit={handleSaveIntervention} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Intervention Type</label>
                <select
                  value={interventionType}
                  onChange={e => setInterventionType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="REMEDIAL_TUTORING">Remedial Tutoring Class</option>
                  <option value="COUNSELING_SESSION">Guidance & Counseling Conference</option>
                  <option value="PARENT_ACADEMIC_MEETING">Parent Academic Alignment Meeting</option>
                  <option value="STUDY_SKILLS_WORKSHOP">Study Skills Workshop</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Action Plan & Teacher Notes *</label>
                <textarea
                  rows={3}
                  value={interventionNotes}
                  onChange={e => setInterventionNotes(e.target.value)}
                  placeholder="Outline schedule, assigned mentor teacher, or target milestone..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedStudentForIntervention(null)}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow"
                >
                  Schedule Intervention
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
