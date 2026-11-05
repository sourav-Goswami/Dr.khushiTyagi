import { useMutation, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { queryClient } from '@/lib/queryClient';
import { keys } from './keys';
import type {
  CapTableEntry,
  DistributionDetail,
  DistributionSummary,
  Investment,
  InvestmentStatus,
  InvestorRow,
  Lead,
  LeadChannel,
  LeadOutcome,
  LeadStatus,
  ManagerQueues,
  Page,
  PropertyDetail,
  PropertyStatus,
  PropertySummary,
  PropertyUpsert,
  Withdrawal,
  WithdrawalStatus,
} from '@/types/api';

const invalidate = (...roots: string[]) => roots.forEach((r) => queryClient.invalidateQueries({ queryKey: [r] }));

export function useManagerOverview(enabled = true) {
  return useQuery({
    queryKey: keys.manage.overview,
    queryFn: async () => (await http.get<ManagerQueues>('/manage/overview')).data,
    refetchInterval: 60_000,
    enabled,
  });
}

// ---------------------------------------------------------------- properties

export function useManagedProperties(params: { status?: PropertyStatus; q?: string } = {}) {
  return useQuery({
    queryKey: keys.manage.properties(params),
    queryFn: async () => (await http.get<Page<PropertySummary>>('/manage/properties', { params: { size: 100, ...params } })).data,
  });
}

export function useManagedProperty(id?: string) {
  return useQuery({
    queryKey: keys.manage.property(id ?? ''),
    queryFn: async () => (await http.get<PropertyDetail>(`/manage/properties/${id}`)).data,
    enabled: !!id,
  });
}

export function useCapTable(id: string) {
  return useQuery({ queryKey: keys.manage.capTable(id), queryFn: async () => (await http.get<CapTableEntry[]>(`/manage/properties/${id}/cap-table`)).data });
}

function onPropertyChanged(detail: PropertyDetail) {
  queryClient.setQueryData(keys.manage.property(detail.summary.id), detail);
  invalidate('manage', 'properties', 'property');
}

export function useSaveProperty() {
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: PropertyUpsert }) =>
      (id ? await http.put<PropertyDetail>(`/manage/properties/${id}`, body) : await http.post<PropertyDetail>('/manage/properties', body)).data,
    onSuccess: onPropertyChanged,
  });
}

export function useChangePropertyStatus() {
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: PropertyStatus }) =>
      (await http.patch<PropertyDetail>(`/manage/properties/${id}/status`, { status })).data,
    onSuccess: onPropertyChanged,
  });
}

export function usePropertyMedia(id: string) {
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await http.post<PropertyDetail>(`/manage/properties/${id}/images`, form)).data;
    },
    onSuccess: onPropertyChanged,
  });
  const addUrl = useMutation({
    mutationFn: async (url: string) => (await http.post<PropertyDetail>(`/manage/properties/${id}/images/url`, { url })).data,
    onSuccess: onPropertyChanged,
  });
  const remove = useMutation({
    mutationFn: async (imageId: string) => (await http.delete<PropertyDetail>(`/manage/properties/${id}/images/${imageId}`)).data,
    onSuccess: onPropertyChanged,
  });
  const makeCover = useMutation({
    mutationFn: async (imageId: string) => (await http.post<PropertyDetail>(`/manage/properties/${id}/images/${imageId}/cover`)).data,
    onSuccess: onPropertyChanged,
  });
  const uploadDocument = useMutation({
    mutationFn: async ({ title, file }: { title: string; file: File }) => {
      const form = new FormData();
      form.append('title', title);
      form.append('file', file);
      return (await http.post<PropertyDetail>(`/manage/properties/${id}/documents`, form)).data;
    },
    onSuccess: onPropertyChanged,
  });
  const removeDocument = useMutation({
    mutationFn: async (documentId: string) => (await http.delete<PropertyDetail>(`/manage/properties/${id}/documents/${documentId}`)).data,
    onSuccess: onPropertyChanged,
  });
  return { upload, addUrl, remove, makeCover, uploadDocument, removeDocument };
}

export function useRecordValuation(id: string) {
  return useMutation({
    mutationFn: async (body: { valuation: number; valuedOn: string; note?: string }) =>
      (await http.post<PropertyDetail>(`/manage/properties/${id}/valuations`, body)).data,
    onSuccess: onPropertyChanged,
  });
}

// ---------------------------------------------------------------- subscriptions

export function useInvestmentQueue(status: InvestmentStatus | 'ALL') {
  return useQuery({
    queryKey: keys.manage.investments(status),
    queryFn: async () =>
      (await http.get<Page<Investment>>('/manage/investments', { params: { status: status === 'ALL' ? undefined : status, size: 100 } })).data,
  });
}

export function useDecideInvestment() {
  return useMutation({
    mutationFn: async ({ id, decision, reason }: { id: string; decision: 'confirm' | 'reject'; reason?: string }) =>
      (await http.post<Investment>(`/manage/investments/${id}/${decision}`, decision === 'reject' ? { reason } : undefined)).data,
    onSuccess: () => invalidate('manage', 'properties', 'property'),
  });
}

// ---------------------------------------------------------------- investors

export function useInvestors(query: string) {
  return useQuery({
    queryKey: keys.manage.investors(query),
    queryFn: async () => (await http.get<Page<InvestorRow>>('/manage/investors', { params: { query: query || undefined, size: 100 } })).data,
    placeholderData: (previous) => previous,
  });
}

// ---------------------------------------------------------------- distributions

export function useDistributions() {
  return useQuery({
    queryKey: keys.manage.distributions,
    queryFn: async () => (await http.get<Page<DistributionSummary>>('/manage/distributions', { params: { size: 100 } })).data,
  });
}

export function useDistribution(id?: string) {
  return useQuery({
    queryKey: keys.manage.distribution(id ?? ''),
    queryFn: async () => (await http.get<DistributionDetail>(`/manage/distributions/${id}`)).data,
    enabled: !!id,
  });
}

export function useDeclareExit() {
  return useMutation({
    mutationFn: async (body: { propertyId: string; salePrice: number; expenses: number; note?: string }) =>
      (await http.post<DistributionDetail>('/manage/distributions/exit', body)).data,
    onSuccess: () => invalidate('manage', 'properties', 'property'),
  });
}

export function useMarkDistributionPaid() {
  return useMutation({
    mutationFn: async (id: string) => (await http.post<DistributionDetail>(`/manage/distributions/${id}/mark-paid`)).data,
    onSuccess: () => invalidate('manage'),
  });
}

// ---------------------------------------------------------------- earnings withdrawals

/** `statuses` empty = all. */
export function useWithdrawalQueue(statuses: WithdrawalStatus[]) {
  const status = statuses.join(',');
  return useQuery({
    queryKey: keys.manage.withdrawals(status || 'ALL'),
    queryFn: async () => (await http.get<Page<Withdrawal>>('/manage/withdrawals', { params: { status: status || undefined, size: 100 } })).data,
  });
}

export function useDecideWithdrawal() {
  return useMutation({
    mutationFn: async ({
      id,
      decision,
      paymentReference,
      reason,
    }: {
      id: string;
      decision: 'approve' | 'mark-paid' | 'reject';
      paymentReference?: string;
      reason?: string;
    }) =>
      (
        await http.post<Withdrawal>(
          `/manage/withdrawals/${id}/${decision}`,
          decision === 'reject' ? { reason } : decision === 'mark-paid' ? { paymentReference } : undefined,
        )
      ).data,
    onSuccess: () => invalidate('manage'),
  });
}

// ---------------------------------------------------------------- leads

export function useLeads(status: LeadStatus | 'ALL') {
  return useQuery({
    queryKey: keys.manage.leads(status),
    queryFn: async () => (await http.get<Page<Lead>>('/manage/leads', { params: { status: status === 'ALL' ? undefined : status, size: 100 } })).data,
  });
}

export function useCloseLead() {
  return useMutation({
    mutationFn: async ({ id, ...report }: { id: string; outcome: LeadOutcome; channel: LeadChannel; note: string; followUpOn?: string }) =>
      (await http.put<Lead>(`/manage/leads/${id}/closing-report`, report)).data,
    onSuccess: () => invalidate('manage'),
  });
}

export function useUpdateLead() {
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: LeadStatus }) => (await http.patch<Lead>(`/manage/leads/${id}`, { status })).data,
    onSuccess: () => invalidate('manage'),
  });
}
