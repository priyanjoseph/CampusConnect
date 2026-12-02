import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Plus, 
  FileText, 
  Search, 
  Sparkles,
  ChevronRight,
  Layers,
  GraduationCap
} from 'lucide-react';

interface LessonPlanItem {
  id: string;
  subject: string;
  grade: string;
  title: string;
  topic: string;
  learningObjectives: string[];
  scheduledDate: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'SCHEDULED';
  resources: string;
}

const INITIAL_PLANS: LessonPlanItem[] = [
  {
    id: 'lp-01',
    subject: 'Physics & Laboratory',
    grade: 'Grade 10 - Section A',
    title: 'Faraday’s Law of Induction & Solenoid Flux Dynamics',
    topic: 'Electromagnetism & Induced EMF',
    learningObjectives: [
      'Derive Faraday-Lenz equation with vector notation',
      'Conduct galvanometer experiment with copper solenoid',
      'Calculate instantaneous voltage under varying magnetic flux'
    ],
    scheduledDate: '2026-11-28',
    status: 'IN_PROGRESS',
    resources: 'Lab Workbench #3, Oscilloscope, Copper Solenoid Coils',
  },
  {
    id: 'lp-02',
    subject: 'Advanced Mathematics',
    grade: 'Grade 10 - Section A',
    title: 'Quadratic Optimization & Parabolic Boundary Conditions',
    topic: 'Calculus & Quadratic Equations',
    learningObjectives: [
      'Determine local extrema using vertex formula',
      'Model projectile motion trajectories',
      'Solve engineering optimization word problems'
    ],
    scheduledDate: '2026-12-02',
    status: 'SCHEDULED',
    resources: 'Digital Graphing Tablet, Workbook Ch. 8',
  },
  {
    id: 'lp-03',
    subject: 'Physics & Laboratory',
    grade: 'Grade 10 - Section A',
    title: 'Kinematics & Newton’s Third Law Experiments',
    topic: 'Classical Mechanics',
    learningObjectives: [
      'Measure friction coefficients on inclined planes',
      'Validate action-reaction forces via dynamic force sensors'
    ],
    scheduledDate: '2026-11-15',
    status: 'COMPLETED',
    resources: 'Force Sensors, Air Track Apparatus',
  },
];

export const LessonPlansPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [plans, setPlans] = useState<LessonPlanItem[]>(INITIAL_PLANS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlan, setNewPlan] = useState({
    subject: 'Physics & Laboratory',
    grade: 'Grade 10 - Section A',
    title: '',
    topic: '',
    learningObjectives: '',
    scheduledDate: '2026-12-05',
    resources: '',
  });

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlan.title || !newPlan.topic) {
      addToast('Please enter title and topic', 'error');
      return;
    }
    const item: LessonPlanItem = {
      id: `lp-${String(plans.length + 1).padStart(2, '0')}`,
      subject: newPlan.subject,
      grade: newPlan.grade,
      title: newPlan.title,
      topic: newPlan.topic,
      learningObjectives: newPlan.learningObjectives.split('\n').filter(Boolean),
      scheduledDate: newPlan.scheduledDate,
      status: 'SCHEDULED',
      resources: newPlan.resources || 'Digital Classroom Resources',
    };
    setPlans([item, ...plans]);
    setShowAddModal(false);
    setNewPlan({
      subject: 'Physics & Laboratory',
      grade: 'Grade 10 - Section A',
      title: '',
      topic: '',
      learningObjectives: '',
      scheduledDate: '2026-12-05',
      resources: '',
    });
    addToast('Lesson plan registered and synced with syllabus tracker', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
              Instructional Design
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Syllabus Coverage: 78.4%</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1 flex items-center space-x-2">
            <BookOpen className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <span>Lesson Plans & Curriculum Progress</span>
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Design structured unit plans, track curriculum pacing, and associate multimedia learning resources.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center space-x-2 shadow-sm transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Lesson Plan</span>
        </button>
      </div>

      {/* Plans List */}
      <div className="space-y-4">
        {plans.map((p) => (
          <div
            key={p.id}
            className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs hover:border-emerald-500/50 transition-all space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {p.grade}
                </span>
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{p.subject}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  p.status === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                    : p.status === 'IN_PROGRESS'
                    ? 'bg-blue-100 text-blue-900 border border-blue-200 animate-pulse'
                    : 'bg-amber-100 text-amber-900 border border-amber-200'
                }`}>
                  {p.status}
                </span>
                <span className="text-xs text-gray-400 flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{p.scheduledDate}</span>
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">{p.title}</h3>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">Topic: {p.topic}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300">Target Learning Objectives:</p>
              <ul className="list-disc list-inside space-y-1 text-xs text-gray-600 dark:text-gray-400">
                {p.learningObjectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
              <span>Resources: <strong className="text-gray-700 dark:text-gray-300">{p.resources}</strong></span>
              <span className="font-semibold text-emerald-600 hover:underline cursor-pointer flex items-center space-x-1">
                <span>View Full Syllabus Matrix</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: New Plan */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-gray-200 dark:border-slate-800 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create New Lesson Plan</h2>
            <form onSubmit={handleCreatePlan} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Subject</label>
                <input
                  type="text"
                  value={newPlan.subject}
                  onChange={(e) => setNewPlan({ ...newPlan, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Lesson Title</label>
                <input
                  type="text"
                  placeholder="e.g. Newton Laws of Motion"
                  value={newPlan.title}
                  onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Unit / Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Classical Mechanics Unit 2"
                  value={newPlan.topic}
                  onChange={(e) => setNewPlan({ ...newPlan, topic: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Learning Objectives (1 per line)</label>
                <textarea
                  rows={3}
                  placeholder="Understand force vectors&#10;Solve equilibrium equations"
                  value={newPlan.learningObjectives}
                  onChange={(e) => setNewPlan({ ...newPlan, learningObjectives: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white"
                >
                  Save Lesson Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
