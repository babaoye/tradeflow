import { useState, useEffect } from 'react';
import { Job, jobsApi, Attachment, TimeEntry } from '../../api/jobs';
import { Card, Badge, Button, Input } from '@/components/ui';
import { 
  FiArrowLeft, FiClock, FiCheckSquare, FiPaperclip, 
  FiFileText, FiMapPin, FiUser, FiCalendar, FiPlus 
} from 'react-icons/fi';

interface Props {
  id: string;
  onBack: () => void;
  onEdit: () => void;
}

export default function JobDetailPage({ id, onBack, onEdit }: Props) {
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'summary' | 'checklist' | 'attachments' | 'history'>('summary');
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchJob();
  }, [id]);

  const fetchJob = async () => {
    setLoading(true);
    try {
      const res = await jobsApi.getJobById(id);
      if (res.success) setJob(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleChecklist = async (itemId: string, current: boolean) => {
    if (!job) return;
    try {
      await jobsApi.updateChecklistItem(job.id, itemId, !current);
      fetchJob(); // Refresh to get server state
    } catch (e) {
      console.error(e);
    }
  };

  const addChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistItem.trim() || !job) return;
    try {
      const updated = [...job.checklist, { id: `c-${Date.now()}`, description: newChecklistItem.trim(), completed: false }];
      await jobsApi.updateChecklist(job.id, updated);
      setNewChecklistItem('');
      fetchJob();
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !job) return;
    try {
      setIsUploading(true);
      await jobsApi.uploadAttachment(job.id, file);
      fetchJob();
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div></div>;
  if (!job) return <div className="p-8 text-center text-slate-500">Job not found</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Navigation */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-100">
        <Button variant="ghost" onClick={onBack} className="gap-2 text-slate-500">
          <FiArrowLeft /> Back to Jobs
        </Button>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onEdit}>Edit Details</Button>
          <Button className="bg-indigo-600 hover:bg-indigo-700">Dispatch Now</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-0 overflow-hidden border-slate-200">
             <div className="bg-slate-900 text-white p-8">
                <div className="flex justify-between items-start">
                   <div>
                      <Badge className="mb-2 bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
                        {job.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                      <h1 className="text-3xl font-bold">{job.title}</h1>
                      <div className="flex items-center gap-4 mt-4 text-slate-400 text-sm">
                        <span className="flex items-center gap-1"><FiMapPin /> {job.city}, {job.state}</span>
                        <span className="flex items-center gap-1"><FiCalendar /> Scheduled: {job.scheduledStart ? new Date(job.scheduledStart).toLocaleString() : 'Not set'}</span>
                      </div>
                   </div>
                   <div className="text-right">
                      <p className="text-xs text-slate-400 uppercase tracking-widest font-bold">Total Value</p>
                      <p className="text-3xl font-black text-white">${Number(job.totalCost || 0).toLocaleString()}</p>
                   </div>
                </div>
             </div>

             <div className="flex border-b border-slate-100 bg-white">
                <TabButton active={activeTab === 'summary'} onClick={() => setActiveTab('summary')} icon={<FiFileText />} label="Summary" />
                <TabButton active={activeTab === 'checklist'} onClick={() => setActiveTab('checklist')} icon={<FiCheckSquare />} label="Checklist" count={job.checklist?.length} />
                <TabButton active={activeTab === 'attachments'} onClick={() => setActiveTab('attachments')} icon={<FiPaperclip />} label="Attachments" count={job.attachments?.length} />
                <TabButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} icon={<FiClock />} label="Timeline" />
             </div>

             <div className="p-8 bg-white min-h-[400px]">
                {activeTab === 'summary' && (
                  <div className="space-y-8">
                    <section>
                      <h3 className="text-lg font-bold text-slate-900 mb-4">Job Description</h3>
                      <p className="text-slate-600 leading-relaxed bg-slate-50 p-6 rounded-2xl border border-slate-100 italic">
                        "{job.description || 'No description provided by the customer.'}"
                      </p>
                    </section>

                    <section className="grid grid-cols-2 gap-8">
                        <div>
                           <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Customer Details</h4>
                           <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                              <p className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                <FiUser className="text-indigo-500" /> {job.customer?.firstName} {job.customer?.lastName}
                              </p>
                              <p className="text-xs text-slate-500 pl-6">{job.address}, {job.city}</p>
                           </div>
                        </div>
                        <div>
                           <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Field Technician</h4>
                           <div className="bg-slate-50 p-4 rounded-xl flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs">
                                {job.assignee?.firstName?.charAt(0) || '?'}
                              </div>
                              <span className="text-sm font-semibold text-slate-700">{job.assignee ? `${job.assignee.firstName} ${job.assignee.lastName}` : 'Unassigned'}</span>
                           </div>
                        </div>
                    </section>

                    <section>
                       <h3 className="text-lg font-bold text-slate-900 mb-4">Field Notes</h3>
                       <textarea 
                         placeholder="Add professional notes for the technician or office..." 
                         className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm transition-all"
                         defaultValue={job.notes || ''}
                       />
                       <div className="flex justify-end mt-2">
                          <Button variant="secondary" size="sm">Save Notes</Button>
                       </div>
                    </section>
                  </div>
                )}

                {activeTab === 'checklist' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-bold text-slate-900">Task Completion</h3>
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                        {job.checklist?.filter(i => i.completed).length} / {job.checklist?.length} Tasks Done
                      </span>
                    </div>
                    <div className="space-y-3">
                      {job.checklist?.map(item => (
                        <div key={item.id} className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${item.completed ? 'bg-emerald-50/50 border-emerald-100 opacity-75' : 'bg-white border-slate-200 shadow-sm'}`}>
                           <input 
                             type="checkbox" 
                             checked={item.completed} 
                             onChange={() => toggleChecklist(item.id, item.completed)}
                             className="w-6 h-6 rounded-lg border-slate-300 text-indigo-600 cursor-pointer"
                           />
                           <span className={`text-sm font-medium ${item.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                             {item.description}
                           </span>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={addChecklistItem} className="flex gap-2 pt-4 mt-6 border-t border-slate-100">
                      <Input 
                        label=""
                        placeholder="Add new task..." 
                        value={newChecklistItem}
                        onChange={(e) => setNewChecklistItem(e.target.value)}
                        className="flex-1"
                      />
                      <Button type="submit" className="gap-2"><FiPlus /> Add Task</Button>
                    </form>
                  </div>
                )}

                {activeTab === 'attachments' && (
                  <div className="space-y-8">
                    <div className="flex justify-between items-center">
                       <h3 className="text-lg font-bold text-slate-900">Job Documentation</h3>
                       <label className={`cursor-pointer ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                          <input type="file" className="hidden" onChange={handleFileUpload} />
                          <div className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition">
                            <FiPaperclip /> {isUploading ? 'Uploading...' : 'Upload Media'}
                          </div>
                       </label>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                       {job.attachments?.map((att: Attachment) => (
                         <div key={att.id} className="group relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 cursor-pointer shadow-sm hover:shadow-md transition">
                            <img src={att.fileUrl} alt={att.fileName} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                               <FiPlus className="text-white text-2xl" />
                            </div>
                         </div>
                       ))}
                       {job.attachments?.length === 0 && (
                         <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-200 rounded-3xl text-slate-400">
                           No photos or documents attached to this job yet.
                         </div>
                       )}
                    </div>
                  </div>
                )}

                {activeTab === 'history' && (
                  <div className="space-y-8">
                     <h3 className="text-lg font-bold text-slate-900">Timeline & Sessions</h3>
                     <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                        {job.timeEntries?.map((entry: TimeEntry) => (
                           <div key={entry.id} className="relative pl-12">
                              <div className="absolute left-0 top-1 w-10 h-10 rounded-full bg-white border-2 border-indigo-500 flex items-center justify-center shadow-sm">
                                 <FiClock className="text-indigo-600" />
                              </div>
                              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                 <p className="text-sm font-bold text-slate-800">Field Session - {new Date(entry.clockIn).toLocaleDateString()}</p>
                                 <div className="font-mono text-xs text-slate-500 mt-2 space-x-4">
                                    <span>IN: {new Date(entry.clockIn).toLocaleTimeString()}</span>
                                    {entry.clockOut && <span>OUT: {new Date(entry.clockOut).toLocaleTimeString()}</span>}
                                    <span className="text-indigo-600 font-bold ml-4">{entry.totalMinutes ? `${entry.totalMinutes} minutes` : 'Active'}</span>
                                 </div>
                                 <p className="text-xs text-slate-400 mt-2">Technician: {entry.user?.firstName} {entry.user?.lastName}</p>
                              </div>
                           </div>
                        ))}
                        {job.timeEntries?.length === 0 && (
                          <div className="text-center py-10 text-slate-400 text-sm italic">No time tracking data recorded for this job.</div>
                        )}
                     </div>
                  </div>
                )}
             </div>
          </Card>
        </div>

        {/* Sidebar/Quick Actions Column */}
        <div className="space-y-6">
           <Card className="p-6 border-slate-200 bg-slate-900 text-white shadow-xl shadow-indigo-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Financial Status</h3>
              <div className="space-y-4">
                 <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                       <span>Profit Margin</span>
                       <span className="text-emerald-400">42%</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                       <div className="bg-emerald-500 h-full" style={{ width: '42%' }}></div>
                    </div>
                 </div>
                 <div className="pt-4 border-t border-slate-800 text-xs text-slate-400 flex justify-between items-center">
                    <span>Tax Estimate (15%)</span>
                    <span className="font-bold text-white">${(Number(job.totalCost || 0) * 0.15).toFixed(2)}</span>
                 </div>
              </div>
              <Button className="w-full mt-6 bg-white text-slate-900 hover:bg-slate-100 font-bold">Generate Invoice</Button>
           </Card>

           <Card className="p-6 border-slate-200">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Internal Workflow</h3>
              <div className="space-y-4">
                 <WorkflowStep title="Assign Technician" completed={!!job.assignedTo} />
                 <WorkflowStep title="Confirm Schedule" completed={!!job.scheduledStart} />
                 <WorkflowStep title="Parts Ordered" completed={false} />
                 <WorkflowStep title="Customer Notified" completed={true} />
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label, count }: any) {
  return (
    <button 
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-bold transition-all border-b-2 ${
        active 
          ? 'text-indigo-600 border-indigo-600 bg-white' 
          : 'text-slate-400 border-transparent hover:text-slate-600 hover:bg-slate-50'
      }`}
    >
      {icon}
      {label}
      {count !== undefined && (
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

function WorkflowStep({ title, completed }: { title: string, completed: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-2 h-2 rounded-full ${completed ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`}></div>
      <span className={`text-sm ${completed ? 'text-slate-900 font-medium' : 'text-slate-400 italic'}`}>{title}</span>
    </div>
  );
}
