import { useMutation, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { queryClient } from '@/lib/queryClient';
import { keys } from './keys';
import type {
  AdminOverview,
  AuditEvent,
  BackupConnectionCheck,
  FestivalSettings,
  BackupOverview,
  BackupRun,
  BackupSettings,
  Page,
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
