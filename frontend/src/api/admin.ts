import { useMutation, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { queryClient } from '@/lib/queryClient';
import { keys } from './keys';
import type {
  AdminForm,
  AdminOverview,
  FormContent,
  FormResponse,
  FormStatus,
  FormSummary,
  AuditEvent,
  BackupConnectionCheck,
  FestivalSettings,
  BackupOverview,
  BackupRun,
  BackupSettings,
  Page,
  ReceivingAccount,
  ReceivingAccountState,
  Role,
  SiteContent,
  User,
  UserStatus,
} from '@/types/api';

export function useAdminOverview() {
  return useQuery({ queryKey: keys.admin.overview, queryFn: async () => (await http.get<AdminOverview>('/admin/overview')).data });
}

export function useUsers(params: { role?: Role; q?: string; page: number }) {
  return useQuery({
    queryKey: keys.admin.users(params),
    queryFn: async () => (await http.get<Page<User>>('/admin/users', { params: { ...params, size: 25 } })).data,
    placeholderData: (previous) => previous,
  });
}

export function useCreateManager() {
  return useMutation({
    mutationFn: async (input: { fullName: string; email: string; phone?: string; password: string }) =>
      (await http.post<User>('/admin/users/managers', { ...input, phone: input.phone || undefined })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export function useChangeUserStatus() {
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: UserStatus }) => (await http.patch<User>(`/admin/users/${id}/status`, { status })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export function useAudit(page: number) {
  return useQuery({
    queryKey: keys.admin.audit(page),
    queryFn: async () => (await http.get<Page<AuditEvent>>('/admin/audit', { params: { page, size: 30 } })).data,
    placeholderData: (previous) => previous,
  });
}

export function useSaveSiteContent() {
  return useMutation({
    mutationFn: async (content: SiteContent) => (await http.put<SiteContent>('/admin/site', content)).data,
    onSuccess: (saved) => {
      queryClient.setQueryData(keys.site, saved);
    },
  });
}

/** Uploads a PDF for a footer link; used once content that points at it is published. */
export function useUploadSiteDocument() {
  return useMutation({
    mutationFn: async ({ file, onProgress }: { file: File; onProgress?: (fraction: number) => void }) => {
      const form = new FormData();
      form.append('file', file);
      const response = await http.post<{ url: string; name: string; sizeBytes: number }>('/admin/site/documents', form, {
        onUploadProgress: (e) => e.total && onProgress?.(e.loaded / e.total),
      });
      return response.data;
    },
  });
}

/** Uploads a site image (logo, favicon, hero photo); the returned URL is used once content is published. */
export function useUploadSiteAsset() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await http.post<{ url: string }>('/admin/site/assets', form)).data.url;
    },
  });
}

// ------------------------------------------------------------------ backups

/** The backup console; follows a running backup closely, otherwise refreshes now and then (scheduled runs). */
export function useBackups() {
  return useQuery({
    queryKey: keys.admin.backups,
    queryFn: async () => (await http.get<BackupOverview>('/admin/backups')).data,
    refetchInterval: (query) => (query.state.data?.runs.some((r) => r.status === 'RUNNING') ? 1200 : 30_000),
  });
}

export function useRunBackup() {
  return useMutation({
    mutationFn: async () => (await http.post<BackupRun>('/admin/backups/run')).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.admin.backups }),
  });
}

export function useSaveBackupSettings() {
  return useMutation({
    mutationFn: async (settings: BackupSettings) => (await http.put<BackupSettings>('/admin/backups/settings', settings)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.admin.backups }),
  });
}

export function useTestBackupDestination() {
  return useMutation({
    mutationFn: async (target: { bucket: string; prefix: string }) => (await http.post<BackupConnectionCheck>('/admin/backups/test', target)).data,
  });
}

export function useDeleteBackup() {
  return useMutation({
    mutationFn: async (name: string) => {
      await http.delete(`/admin/backups/files/${encodeURIComponent(name)}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.admin.backups }),
  });
}

/** Downloads a backup through the API (it needs the signed-in admin's token, so not a plain link). */
export async function downloadBackup(name: string) {
  const response = await http.get<Blob>(`/admin/backups/files/${encodeURIComponent(name)}`, { responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}

export function useAdminFestivals() {
  return useQuery({ queryKey: keys.admin.festivals, queryFn: async () => (await http.get<FestivalSettings>('/admin/festivals')).data });
}

export function useSaveFestivals() {
  return useMutation({
    mutationFn: async (settings: FestivalSettings) => (await http.put<FestivalSettings>('/admin/festivals', settings)).data,
    onSuccess: (saved) => {
      queryClient.setQueryData(keys.admin.festivals, saved);
      queryClient.setQueryData(keys.festivals, saved);
    },
  });
}

// ---------------------------------------------------------------- receiving account

export function useReceivingAccount() {
  return useQuery({
    queryKey: keys.admin.receivingAccount,
    queryFn: async () => (await http.get<ReceivingAccountState>('/admin/payments/account')).data,
  });
}

export function useSaveReceivingAccount() {
  return useMutation({
    mutationFn: async (input: { account: ReceivingAccount; confirmAccountNumber: string; basedOn: string }) =>
      (await http.put<ReceivingAccountState>('/admin/payments/account', input)).data,
    onSuccess: (saved) => {
      queryClient.setQueryData(keys.admin.receivingAccount, saved);
      // Anyone on this device who opens a bank-transfer step next sees the new account.
      queryClient.invalidateQueries({ queryKey: keys.paymentOptions });
    },
  });
}

// ---------------------------------------------------------------- forms

export function useAdminForms() {
  return useQuery({ queryKey: keys.admin.forms, queryFn: async () => (await http.get<FormSummary[]>('/admin/forms')).data });
}

export function useAdminForm(id: string) {
  return useQuery({ queryKey: keys.admin.form(id), queryFn: async () => (await http.get<AdminForm>(`/admin/forms/${id}`)).data });
}

/** The site's copy of a form is cached publicly for a minute; drop ours so a preview shows the change at once. */
function formChanged(form?: AdminForm) {
  if (form) queryClient.setQueryData(keys.admin.form(form.id), form);
  queryClient.invalidateQueries({ queryKey: keys.admin.forms });
  queryClient.invalidateQueries({ queryKey: ['public', 'form'] });
}

export function useCreateForm() {
  return useMutation({
    mutationFn: async (content: FormContent) => (await http.post<AdminForm>('/admin/forms', content)).data,
    onSuccess: formChanged,
  });
}

export function useSaveForm(id: string) {
  return useMutation({
    mutationFn: async (input: { version: number; slug?: string; status?: FormStatus; content: FormContent }) =>
      (await http.put<AdminForm>(`/admin/forms/${id}`, input)).data,
    onSuccess: formChanged,
  });
}

export function useDuplicateForm() {
  return useMutation({
    mutationFn: async (id: string) => (await http.post<AdminForm>(`/admin/forms/${id}/duplicate`)).data,
    onSuccess: formChanged,
  });
}

export function useDeleteForm() {
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/admin/forms/${id}`);
      return id;
    },
    onSuccess: (id) => {
      queryClient.removeQueries({ queryKey: keys.admin.form(id) });
      formChanged();
    },
  });
}

export function useFormResponses(id: string, enabled = true) {
  return useQuery({
    queryKey: keys.admin.formResponses(id),
    queryFn: async () => (await http.get<FormResponse[]>(`/admin/forms/${id}/responses`)).data,
    enabled,
  });
}

export function useDeleteFormResponse(formId: string) {
  return useMutation({
    mutationFn: async (responseId: string) => {
      await http.delete(`/admin/forms/${formId}/responses/${responseId}`);
      return responseId;
    },
    onSuccess: (responseId) => {
      queryClient.setQueryData<FormResponse[]>(keys.admin.formResponses(formId), (old) => old?.filter((r) => r.id !== responseId));
      queryClient.invalidateQueries({ queryKey: keys.admin.forms });
    },
  });
}
