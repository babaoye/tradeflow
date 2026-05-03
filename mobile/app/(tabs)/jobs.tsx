import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useCallback, useRef } from 'react';
import { Feather } from '@expo/vector-icons';
import { jobsApi, Job, JobFilters, Pagination } from '../../src/api/jobs';
import { useFocusEffect } from 'expo-router';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'unscheduled', label: 'Unscheduled' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE_COLORS: Record<string, { bg: string; text: string }> = {
  unscheduled: { bg: '#94a3b8', text: '#fff' },
  scheduled:   { bg: '#7c3aed', text: '#fff' },
  in_progress: { bg: '#2563eb', text: '#fff' },
  on_hold:     { bg: '#ea580c', text: '#fff' },
  completed:   { bg: '#16a34a', text: '#fff' },
  cancelled:   { bg: '#dc2626', text: '#fff' },
};

function formatStatus(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(dateStr?: string) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function JobsScreen() {
  const router = useRouter();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [search, setSearch] = useState('');
  const [activeStatus, setActiveStatus] = useState('');
  const [page, setPage] = useState(1);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buildFilters = useCallback(
    (overrides?: Partial<JobFilters>): JobFilters => ({
      page,
      limit: PAGE_SIZE,
      ...(activeStatus && { status: activeStatus }),
      ...(search && { search }),
      ...overrides,
    }),
    [page, activeStatus, search]
  );

  const fetchJobs = useCallback(async (filters: JobFilters, append = false) => {
    if (!append) setLoading(true);
    try {
      const res = await jobsApi.getJobs(filters);
      if (res.success) {
        setJobs((prev) => (append ? [...prev, ...res.data] : res.data));
        setPagination(res.pagination);
      }
    } catch (e) {
      console.log('Error fetching jobs', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  // Refresh on tab focus
  useFocusEffect(
    useCallback(() => {
      const filters = buildFilters({ page: 1 });
      setPage(1);
      fetchJobs(filters);
    }, []) // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Pull-to-refresh
  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchJobs(buildFilters({ page: 1 }));
  };

  // Status chip press
  const handleStatusChange = (status: string) => {
    setActiveStatus(status);
    setPage(1);
    fetchJobs(buildFilters({ status: status || undefined, page: 1 }));
  };

  // Debounced search
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      fetchJobs(buildFilters({ search: value || undefined, page: 1 }));
    }, 300);
  };

  // Load more
  const handleLoadMore = () => {
    if (loadingMore || page >= pagination.totalPages) return;
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    fetchJobs(buildFilters({ page: nextPage }), true);
  };

  const hasActiveFilters = Boolean(search || activeStatus);

  const renderItem = ({ item }: { item: Job }) => {
    const badge = STATUS_BADGE_COLORS[item.status] ?? { bg: '#94a3b8', text: '#fff' };
    const scheduledDate = formatDate(item.scheduledStart);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/jobs/${item.id}`)}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={`Job: ${item.title}`}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.text }]}>
              {formatStatus(item.status)}
            </Text>
          </View>
        </View>

        {item.customer && (
          <Text style={styles.cardMeta}>
            <Text style={styles.cardMetaLabel}>Customer: </Text>
            {item.customer.firstName} {item.customer.lastName}
          </Text>
        )}

        {item.jobType && (
          <Text style={styles.cardMeta}>
            <Text style={styles.cardMetaLabel}>Type: </Text>
            {item.jobType}
          </Text>
        )}

        {scheduledDate && (
          <Text style={styles.cardMeta}>
            <Text style={styles.cardMetaLabel}>Scheduled: </Text>
            {scheduledDate}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="briefcase" size={48} color="#94a3b8" style={styles.emptyIcon} />
      <Text style={styles.emptyTitle}>No jobs found</Text>
      <Text style={styles.emptyText}>
        {hasActiveFilters
          ? 'Try adjusting your search or filters.'
          : 'Create your first job to get started.'}
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color="#6366f1" />
        </View>
      );
    }

    if (pagination.total > 0) {
      const showing = Math.min(page * PAGE_SIZE, pagination.total);
      return (
        <View style={styles.footer}>
          <Text style={styles.footerCount}>
            Showing {showing} of {pagination.total} jobs
          </Text>
          {page < pagination.totalPages && (
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={handleLoadMore}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Load more jobs"
            >
              <Text style={styles.loadMoreText}>Load more</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return null;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.toolbar}>
        <Text style={styles.toolbarTitle}>Jobs</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/jobs/new')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Create new job"
        >
          <Text style={styles.addButtonText}>+ New Job</Text>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        <Feather name="search" size={18} color="#9ca3af" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search jobs..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={handleSearchChange}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search jobs"
        />
      </View>

      {/* Status filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        {STATUS_FILTERS.map((filter) => {
          const isActive = activeStatus === filter.value;
          return (
            <TouchableOpacity
              key={filter.value}
              style={[styles.chip, isActive ? styles.chipActive : styles.chipInactive]}
              onPress={() => handleStatusChange(filter.value)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`Filter by ${filter.label}`}
            >
              <Text style={[styles.chipText, isActive ? styles.chipTextActive : styles.chipTextInactive]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Job list */}
      {loading ? (
        <View style={styles.loaderArea}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, jobs.length === 0 && styles.listContentEmpty]}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#6366f1"
              colors={['#6366f1']}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  toolbarTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  addButton: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    height: 44,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: '#111827',
  },
  chipsScroll: {
    flexGrow: 0,
    marginTop: 12,
  },
  chipsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#6366f1',
  },
  chipInactive: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#fff',
  },
  chipTextInactive: {
    color: '#6b7280',
  },
  loaderArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingTop: 12,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  cardMeta: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 3,
  },
  cardMetaLabel: {
    fontWeight: '600',
    color: '#4b5563',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    marginTop: 60,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 12,
  },
  footerCount: {
    fontSize: 13,
    color: '#6b7280',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  loadMoreButton: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  loadMoreText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
