import { Link } from 'react-router-dom';
import { ClipboardEdit, Database, FlaskConical } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { canEditDepartmentData } from '../lib/roles.js';
import { Card } from './ui/Card.jsx';

export function DepartmentEmptyState({ section = 'this section' }) {
  const { user } = useAuth();
  const { setDataSource, departmentError } = useCampus();
  const canSubmit = canEditDepartmentData(user?.role);

  return (
    <Card className="p-8 text-center max-w-xl mx-auto border-emerald-500/25">
      <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center justify-center mx-auto mb-4">
        <Database className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-[#F8FAFC]">
        Abhi department data submit nahi hua
      </h3>
      <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
        {departmentError
          ? departmentError
          : `Department Data mode active hai, lekin abhi tak ${section} ke liye koi weekly department submission record nahi mila. DummySensor data ko yahan mix nahi kiya jata.`}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {canSubmit && (
          <Link
            to="/department-data"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 text-xs font-bold transition-colors"
          >
            <ClipboardEdit className="w-4 h-4" />
            Submit Weekly Department Data
          </Link>
        )}
        <button
          type="button"
          onClick={() => setDataSource('demo')}
          className="inline-flex items-center gap-2 rounded-xl border border-[#34344A] bg-[#0B0B14] hover:bg-[#1B1B30] text-[#E2E8F0] px-4 py-2 text-xs font-semibold transition-colors"
        >
          <FlaskConical className="w-4 h-4 text-[#D4AF37]" />
          Switch to DummySensor Data
        </button>
      </div>
    </Card>
  );
}
