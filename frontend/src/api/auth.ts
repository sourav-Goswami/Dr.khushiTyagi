import { useMutation } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { AnswerValues, AuthResponse, User } from '@/types/api';

export interface RegisterInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  /** Answers to the extra questions on the Sign up form (Admin → Forms). */
  answers?: AnswerValues;
  locale?: string;
}

function startSession(data: AuthResponse) {
  useAuthStore.getState().setSession(data.accessToken, data.user);
  return data.user;
}

export function useLogin() {
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => startSession((await http.post<AuthResponse>('/auth/login', input)).data),
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: RegisterInput) =>
      startSession((await http.post<AuthResponse>('/auth/register', { ...input, phone: input.phone || undefined })).data),
  });
}

export async function logout() {
  try {
    await http.post('/auth/logout');
  } finally {
    useAuthStore.getState().clear();
    queryClient.clear();
  }
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: async (input: { fullName: string; phone?: string }) => (await http.patch<User>('/me', { ...input, phone: input.phone || undefined })).data,
    onSuccess: (user) => useAuthStore.getState().setUser(user),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: { currentPassword: string; newPassword: string }) => {
      await http.post('/me/password', input);
    },
  });
}

/** Where each role lands after signing in. */
export function homeFor(user: User | null): string {
  switch (user?.role) {
    case 'ADMIN':
      return '/admin';
    case 'MANAGER':
      return '/manage';
    case 'INVESTOR':
      return '/app';
    default:
      return '/';
  }
}
