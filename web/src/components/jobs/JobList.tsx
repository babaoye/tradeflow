import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Job, JobFilters, Pagination, jobsApi } from '../../api/jobs';

interface Props {
  onSelectJob: (id: string) => void;
  onNewJob: () => void;
}

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'unscheduled', label: 'Unscheduled' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE: Record<string, string> = {
  unscheduled: 'bg-slate-100 text-slate-700',
  scheduled: 'bg-purple-100 text-purple-800',
  in_progress: 'bg-blue-100 text-blue-800',
  on_hold: 'bg-orange-100 text-orange-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

const PAGE_SIZE = 20;

function formatStatus(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function JobList({ onSelectJob, onNewJob }: Props) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Filter state
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [jobType, setJobType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Debounce ref for search
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchJobs = useCallback(
    async (filters: JobFilters) => {
      setLoading(true);
      try {
        const res = await jobsApi.getJobs(filters);
        if (res.success) {
          setJobs(res.data);
          setPagination(res.pagination);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Fetch whenever filters or page change (search is debounced separately)
  useEffect(() => {
    const filters: JobFilters = {
      page,
      limit: PAGE_SIZE,
      ...(status && { status }),
      ...(jobType && { job_type: jobType }),
      ...(dateFrom && { date_from: new Date(dateFrom).toISOString() }),
      ...(dateTo && { date_to: new Date(dateTo).toISOString() }),
      ...(search && { search }),
    };
    fetchJobs(filters);
  }, [status, jobType, dateFrom, dateTo, page, fetchJobs]);

  // Debounce search input — triggers fetch after 300ms
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      const filters: JobFilters = {
        page: 1,
        limit: PAGE_SIZE,
        ...(status && { status }),
        ...(jobType && { job_type: jobType }),
        ...(dateFrom && { date_from: new Date(dateFrom).toISOString() }),
        ...(dateTo && { date_to: new Date(dateTo).toISOString() }),
        ...(value && { search: value }),
      };
      fetchJobs(filters);
    }, 300);
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatus('');
    setJobType('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const hasActiveFilters = search || status || jobType || dateFrom || dateTo;

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.page * pagination.limit, pagination.total);

  const pageNumbers = Array.from({ length: pagination.totalPages }, (_, i) => i + 1);
  // Show at most 7 page buttons: first, last, current ±2, and ellipsis
  const visiblePages = pageNumbers.filter(
    (p) =>
      p === 1 ||
      p === pagination.totalPages ||
      Math.abs(p - pagination.page) <= 2
  );

  return (
    <div className="glass-card rounded-2xl p-6 animate-slide-up shadow-xl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Jobs</h2>
        <div className="flex items-center gap-3">
          {/* Mobile filter toggle */}
          <button
            type="button"
            className="sm:hidden btn-secondary px-3 py-2 text-sm flex items-center gap-1"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-controls="job-filters"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
            </svg>
            Filters
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" aria-label="Active filters" />
            )}
          </button>
          <button onClick={onNewJob} className="btn-primary">
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Job
          </button>
        </div>
      </div>

      {/* Filter bar — always visible on desktop, collapsible on mobile */}
      <div
        id="job-filters"
        className={`mb-6 ${filtersOpen ? 'block' : 'hidden'} sm:block`}
      >
        <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-start sm:items-end">
          {/* Search */}
          <div className="input-floating-wrapper flex-1 min-w-[180px]">
            <input
              type="text"
              className="input-floating w-full"
              placeholder="Search title or description..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label="Search jobs"
            />
            <label className="input-floating-label">Search Jobs</label>
          </div>

          {/* Status */}
          <div className="sm:w-44">
            <select
              className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              aria-label="Filter by status"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Job type */}
          <div className="input-floating-wrapper sm:w-40">
            <input
              type="text"
              className="input-floating w-full"
              placeholder="Job type..."
              value={jobType}
              onChange={(e) => { setJobType(e.target.value); setPage(1); }}
              aria-label="Filter by job type"
            />
            <label className="input-floating-label">Job Type</label>
          </div>

          {/* Date from */}
          <div className="sm:w-40">
            <label className="block text-xs font-medium text-slate-500 mb-1 ml-1">From</label>
            <input
              type="date"
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              aria-label="Filter from date"
            />
          </div>

          {/* Date to */}
          <div className="sm:w-40">
            <label className="block text-xs font-medium text-slate-500 mb-1 ml-1">To</label>
            <input
              type="date"
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              aria-label="Filter to date"
            />
          </div>

          {/* Clear filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-secondary px-4 py-2.5 text-sm self-end"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-8 h-8 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin-slow" role="status" aria-label="Loading jobs" />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase text-xs tracking-wider">
                  <th className="p-4">Title</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Job Type</th>
                  <th className="p-4">Scheduled</th>
                  <th className="p-4">Assigned To</th>
                </tr>
              </thead>
              <tbody>
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <span className="font-medium text-slate-500">No jobs found</span>
                        <span className="text-sm">
                          {hasActiveFilters
                            ? 'Try adjusting your filters or clearing them.'
                            : 'Create your first job to get started.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr
                      key={job.id}
                      onClick={() => onSelectJob(job.id)}
                      className="border-b border-slate-50 hover:bg-indigo-50/50 cursor-pointer transition-colors"
                    >
                      <td className="p-4 font-medium text-slate-800 max-w-[200px] truncate">
                        {job.title}
                      </td>
                      <td className="p-4 text-slate-600 text-sm">
                        {job.customer
                          ? `${job.customer.firstName} ${job.customer.lastName}`
                          : '—'}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${STATUS_BADGE[job.status] ?? 'bg-slate-100 text-slate-700'}`}
                        >
                          {formatStatus(job.status)}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600 text-sm">{job.jobType || '—'}</td>
                      <td className="p-4 text-slate-600 text-sm">{formatDate(job.scheduledStart)}</td>
                      <td className="p-4 text-slate-600 text-sm">
                        {job.assignee
                          ? `${job.assignee.firstName} ${job.assignee.lastName}`
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden grid gap-3">
            {jobs.length === 0 ? (
              <div className="text-center p-8 text-slate-400 bg-slate-50/50 rounded-xl border border-slate-100">
                <div className="flex flex-col items-center gap-2">
                  <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <span className="font-medium text-slate-500">No jobs found</span>
                  <span className="text-sm">
                    {hasActiveFilters
                      ? 'Try adjusting your filters or clearing them.'
                      : 'Create your first job to get started.'}
                  </span>
                </div>
              </div>
            ) : (
              jobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => onSelectJob(job.id)}
                  className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md hover:border-indigo-200 cursor-pointer transition-all group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-base text-slate-800 group-hover:text-indigo-600 transition-colors flex-1 mr-2">
                      {job.title}
                    </h3>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex-shrink-0 ${STATUS_BADGE[job.status] ?? 'bg-slate-100 text-slate-700'}`}
                    >
                      {formatStatus(job.status)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
                    {job.customer && (
                      <span>
                        <span className="font-medium text-slate-600">Customer:</span>{' '}
                        {job.customer.firstName} {job.customer.lastName}
                      </span>
                    )}
                    {job.jobType && (
                      <span>
                        <span className="font-medium text-slate-600">Type:</span> {job.jobType}
                      </span>
                    )}
                    {job.scheduledStart && (
                      <span>
                        <span className="font-medium text-slate-600">Scheduled:</span>{' '}
                        {formatDate(job.scheduledStart)}
                      </span>
                    )}
                    {job.assignee && (
                      <span>
                        <span className="font-medium text-slate-600">Assigned:</span>{' '}
                        {job.assignee.firstName} {job.assignee.lastName}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {pagination.total > 0 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-slate-500">
                Showing <span className="font-semibold text-slate-700">{rangeStart}–{rangeEnd}</span> of{' '}
                <span className="font-semibold text-slate-700">{pagination.total}</span> jobs
              </p>

              <div className="flex items-center gap-1">
                {/* Previous */}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="Previous page"
                >
                  ‹ Prev
                </button>

                {/* Page numbers */}
                {visiblePages.map((p, idx) => {
                  const prev = visiblePages[idx - 1];
                  const showEllipsis = prev !== undefined && p - prev > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsis && (
                        <span className="px-2 py-2 text-slate-400 text-sm select-none">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                          p === pagination.page
                            ? 'bg-indigo-500 text-white shadow-sm'
                            : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        aria-label={`Page ${p}`}
                        aria-current={p === pagination.page ? 'page' : undefined}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}

                {/* Next */}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="Next page"
                >
                  Next ›
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
