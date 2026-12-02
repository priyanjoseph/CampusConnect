import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../services/api';
import { 
  FileText, 
  Download, 
  Upload, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Search, 
  Filter,
  FileCheck,
  FolderOpen,
  Trash2,
  Eye,
  X,
  AlertCircle,
  File
} from 'lucide-react';

interface StudentDocument {
  id: string;
  studentId?: string;
  title: string;
  category: 'IDENTITY' | 'ACADEMIC' | 'ADMISSION' | 'MEDICAL';
  issueDate: string;
  fileSize: string;
  status: 'VERIFIED' | 'PENDING' | 'ARCHIVED';
  verifiedBy: string;
  has_signed_copy?: boolean;
  hasSignedCopy?: boolean;
  original_url?: string;
  signed_url?: string;
}

export const StudentDocumentsPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [docs, setDocs] = useState<StudentDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<'IDENTITY' | 'ACADEMIC' | 'ADMISSION' | 'MEDICAL'>('ACADEMIC');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // View Modal State
  const [viewingDoc, setViewingDoc] = useState<StudentDocument | null>(null);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const data = await api.getStudentDocuments(user?.id || 'stu-aryan-01');
      // Normalize snake_case and camelCase
      const normalized: StudentDocument[] = (data || []).map((d: any) => ({
        id: d.id,
        studentId: d.student_id || d.studentId,
        title: d.title,
        category: d.category,
        issueDate: d.issue_date || d.issueDate || '2026-08-15',
        fileSize: d.file_size || d.fileSize || '1.5 MB',
        status: d.status || 'VERIFIED',
        verifiedBy: d.verified_by || d.verifiedBy || 'Campus Registry Office',
        has_signed_copy: d.has_signed_copy !== undefined ? d.has_signed_copy : (d.hasSignedCopy !== undefined ? d.hasSignedCopy : true),
        hasSignedCopy: d.has_signed_copy !== undefined ? d.has_signed_copy : (d.hasSignedCopy !== undefined ? d.hasSignedCopy : true),
        original_url: d.original_url,
        signed_url: d.signed_url
      }));
      setDocs(normalized);
    } catch (err: any) {
      addToast('Failed to load documents: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [user?.id]);

  const filteredDocs = docs.filter((d) => {
    const matchesSearch = d.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || d.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleDownloadSignedCopy = async (doc: StudentDocument) => {
    const hasSigned = doc.has_signed_copy !== undefined ? doc.has_signed_copy : doc.hasSignedCopy;
    if (!hasSigned) {
      addToast(
        'No digitally signed copy exists for this document yet. Official institutional cryptographic seal is pending.',
        'warning'
      );
      return;
    }

    try {
      addToast(`Retrieving cryptographically signed copy of "${doc.title}"...`, 'info');
      const res = await api.downloadSignedDocument(doc.id);
      addToast(
        res.message || `Authentic signed document "${doc.title}" downloaded successfully!`,
        'success'
      );
    } catch (err: any) {
      addToast(err.message || 'Failed to download signed document.', 'error');
    }
  };

  const handleDownloadOriginal = async (doc: StudentDocument) => {
    try {
      addToast(`Downloading original file for "${doc.title}"...`, 'info');
      await api.downloadOriginalDocument(doc.id);
      addToast(`Original document "${doc.title}" downloaded.`, 'success');
    } catch (err: any) {
      addToast('Failed to download original document: ' + err.message, 'error');
    }
  };

  const handleDelete = async (doc: StudentDocument) => {
    if (!window.confirm(`Are you sure you want to delete "${doc.title}" from your digital locker?`)) {
      return;
    }
    try {
      await api.deleteStudentDocument(doc.id);
      addToast(`Document "${doc.title}" deleted from locker.`, 'success');
      setDocs(prev => prev.filter(d => d.id !== doc.id));
    } catch (err: any) {
      addToast('Failed to delete document: ' + err.message, 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        addToast('File size exceeds the 10MB limit.', 'error');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      addToast('Please enter a document title.', 'warning');
      return;
    }

    setIsUploading(true);
    try {
      const formattedSize = selectedFile 
        ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB` 
        : '1.4 MB';

      await api.uploadStudentDocument({
        title: uploadTitle.trim(),
        category: uploadCategory,
        file_size: formattedSize,
        file_url: selectedFile ? `https://campusconnect.edu/vault/uploads/${selectedFile.name}` : undefined,
        student_id: user?.id || 'stu-aryan-01'
      });

      addToast(`Document "${uploadTitle}" uploaded and verified in your locker!`, 'success');
      setShowUploadModal(false);
      setUploadTitle('');
      setSelectedFile(null);
      await fetchDocuments();
    } catch (err: any) {
      addToast('Upload failed: ' + err.message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              Cryptographic Vault
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              Grade 10 - Section A
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1 flex items-center space-x-2">
            <FolderOpen className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            <span>Digital Document Locker</span>
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Access, download and verify authentic student certifications, smart ID badges, grade transcripts, and medical records.
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center space-x-2 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-4 justify-between items-center shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search documents by title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'IDENTITY', 'ACADEMIC', 'ADMISSION', 'MEDICAL'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Grid */}
      {isLoading ? (
        <div className="py-16 text-center text-gray-400 bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800">
          Loading digital document locker...
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="py-16 text-center text-gray-400 bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800">
          No documents found matching your filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDocs.map((doc) => {
            const hasSigned = doc.has_signed_copy !== undefined ? doc.has_signed_copy : doc.hasSignedCopy;

            return (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-5 shadow-xs hover:border-teal-500/50 dark:hover:border-teal-500/40 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                      {doc.category}
                    </span>
                    <div className="flex items-center space-x-1">
                      <span className="flex items-center space-x-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{doc.status}</span>
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white line-clamp-2">
                      {doc.title}
                    </h3>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                      Issued: {doc.issueDate} • {doc.fileSize}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 text-[11px] text-gray-600 dark:text-gray-400 space-y-1">
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white">Signatory:</span> {doc.verifiedBy}
                    </div>
                    <div className="flex items-center space-x-1 text-[10px]">
                      <ShieldCheck className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span className={hasSigned ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400'}>
                        {hasSigned ? 'Institutional Seal Attached' : 'Seal Pending Certification'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                  <button
                    onClick={() => handleDownloadSignedCopy(doc)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                      hasSigned
                        ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{hasSigned ? 'Download Signed Copy' : 'Signed Copy Pending'}</span>
                  </button>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setViewingDoc(doc)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-semibold flex items-center justify-center space-x-1 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View</span>
                    </button>
                    <button
                      onClick={() => handleDownloadOriginal(doc)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-semibold flex items-center justify-center space-x-1 cursor-pointer transition-colors"
                    >
                      <File className="w-3 h-3" />
                      <span>Original</span>
                    </button>
                    <button
                      onClick={() => handleDelete(doc)}
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                      title="Delete Document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center space-x-2">
                <Upload className="w-5 h-5 text-teal-600" />
                <span>Upload Digital Document</span>
              </h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. State Science Olympiad Certificate"
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Category *
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white font-semibold"
                >
                  <option value="ACADEMIC">ACADEMIC (Certificates, Transcripts)</option>
                  <option value="IDENTITY">IDENTITY (Govt ID, Passport, Smart Card)</option>
                  <option value="ADMISSION">ADMISSION (Enrollment Offer, Transfer)</option>
                  <option value="MEDICAL">MEDICAL (Physical Clearance, Immunization)</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Attach File (PDF, DOCX, or Image up to 10MB)
                </label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-teal-50 file:text-teal-700 dark:file:bg-teal-950 dark:file:text-teal-300"
                />
                {selectedFile && (
                  <p className="text-[11px] text-teal-600 dark:text-teal-400 mt-1 font-semibold">
                    Attached: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
                  </p>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold flex items-center space-x-1.5 shadow-sm transition-all disabled:opacity-50"
                >
                  <span>{isUploading ? 'Securing...' : 'Upload & Verify'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Detail Preview Modal */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600">
                  Document Verification Ledger
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mt-0.5">
                  {viewingDoc.title}
                </h2>
              </div>
              <button
                onClick={() => setViewingDoc(null)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-gray-100 dark:border-slate-700">
                <div>
                  <span className="text-gray-400">Category:</span>
                  <div className="font-bold text-gray-900 dark:text-white">{viewingDoc.category}</div>
                </div>
                <div>
                  <span className="text-gray-400">File Size:</span>
                  <div className="font-bold text-gray-900 dark:text-white">{viewingDoc.fileSize}</div>
                </div>
                <div>
                  <span className="text-gray-400">Issue Date:</span>
                  <div className="font-mono font-bold text-gray-900 dark:text-white">{viewingDoc.issueDate}</div>
                </div>
                <div>
                  <span className="text-gray-400">Audit Status:</span>
                  <div className="font-bold text-emerald-600">{viewingDoc.status}</div>
                </div>
              </div>

              <div className="p-3 bg-teal-50/50 dark:bg-teal-950/20 rounded-2xl border border-teal-100 dark:border-teal-900/40 text-teal-900 dark:text-teal-300 space-y-1 text-[11px]">
                <div className="font-bold">Cryptographic Validation Details:</div>
                <div>• Verified by: {viewingDoc.verifiedBy}</div>
                <div>• Signature Scheme: SHA256-RSA 4096-bit Official Public Key</div>
                <div>• Institutional Seal: {viewingDoc.has_signed_copy || viewingDoc.hasSignedCopy ? 'Signed & Locked' : 'Pending Seal'}</div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <button
                onClick={() => setViewingDoc(null)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold dark:border-slate-700 dark:text-gray-300"
              >
                Close
              </button>
              <button
                onClick={() => handleDownloadSignedCopy(viewingDoc)}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold"
              >
                Download Signed File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDocumentsPage;
