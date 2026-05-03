import { useState } from 'react';
import CustomerList from '../../components/customers/CustomerList';
import CustomerForm from '../../components/customers/CustomerForm';
import CustomerDetailPage from './CustomerDetailPage';


export default function CustomersPage() {
  const [view, setView] = useState<'list' | 'new' | 'edit' | 'detail'>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (view === 'new' || view === 'edit') {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <CustomerForm 
          onCancel={() => setView('list')}
          onComplete={() => setView('list')}
        />
      </div>
    );
  }

  if (view === 'detail' && selectedId) {
       return <CustomerDetailPage id={selectedId} onBack={() => setView('list')} onEdit={() => setView('edit')} />;
     }

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-screen">
      <CustomerList 
        onNewCustomer={() => setView('new')}
        onSelectCustomer={(id) => {
          setSelectedId(id);
          setView('detail');
        }}
      />
    </div>
  );
}
