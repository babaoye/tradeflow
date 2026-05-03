import { useState } from 'react';
import JobList from '../../components/jobs/JobList';
import JobForm from '../../components/jobs/JobForm';
import JobDetailPage from './JobDetailPage';

export default function JobsPage() {
  const [view, setView] = useState<'list' | 'new' | 'edit' | 'detail'>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (view === 'new' || view === 'edit') {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <JobForm 
          job={undefined} // we'd normally pass the job if 'edit'
          onCancel={() => setView('list')}
          onComplete={() => setView('list')}
        />
      </div>
    );
  }

  if (view === 'detail' && selectedId) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <JobDetailPage 
          id={selectedId} 
          onBack={() => setView('list')} 
          onEdit={() => setView('edit')} 
        />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-screen">
      <JobList 
        onNewJob={() => setView('new')}
        onSelectJob={(id) => {
          setSelectedId(id);
          setView('detail');
        }}
      />
    </div>
  );
}
