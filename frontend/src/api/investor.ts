import { useMutation, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { queryClient } from '@/lib/queryClient';
import { keys } from './keys';
import type {
  ActivityItem,
  CompletedTerm,
  EarningsSummary,
  Investment,
  InvestorProfile,
  OnboardingAnswers,
  PayoutAccount,
  MyPayout,
  Page,
  PaymentMethod,
  PaymentOptions,
  Portfolio,
  SubscriptionResult,
  Withdrawal,
} from '@/types/api';

// ---------------------------------------------------------------- portfolio

export function usePortfolio() {
  return useQuery({ queryKey: keys.portfolio, queryFn: async () => (await http.get<Portfolio>('/portfolio')).data });
}

export function useActivity() {
  return useQuery({ queryKey: keys.activity, queryFn: async () => (await http.get<ActivityItem[]>('/activity')).data });
}

export function useEarnings() {
  return useQuery({
    queryKey: keys.earnings,
    queryFn: async () => (await http.get<EarningsSummary>('/earnings')).data,
    // Pick up the nightly credit without a reload.
    refetchInterval: 10 * 60_000,
  });
}

export function useMyWithdrawals() {
  return useQuery({
    queryKey: keys.withdrawals,
    queryFn: async () => (await http.get<Page<Withdrawal>>('/earnings/withdrawals', { params: { size: 50 } })).data,
  });
}

/** `null` until the investor adds the bank account withdrawals are paid to. */
export function usePayoutAccount() {
  return useQuery({
    queryKey: keys.payoutAccount,
    queryFn: async () => {
      const response = await http.get<PayoutAccount>('/earnings/payout-account');
      return response.status === 204 ? null : response.data;
    },
  });
}

export function useSavePayoutAccount() {
  return useMutation({
    mutationFn: async (input: { accountHolder: string; accountNumber: string; ifsc: string }) =>
      (await http.put<PayoutAccount>('/earnings/payout-account', input)).data,
    onSuccess: (account) => queryClient.setQueryData(keys.payoutAccount, account),
  });
}

export function useRequestWithdrawal() {
  return useMutation({
    mutationFn: async (amount: number) => (await http.post<Withdrawal>('/earnings/withdrawals', { amount })).data,
    onSuccess: () => ['earnings', 'portfolio', 'activity'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })),
  });
}

export function useCancelWithdrawal() {
  return useMutation({
    mutationFn: async (id: string) => (await http.post<Withdrawal>(`/earnings/withdrawals/${id}/cancel`)).data,
    onSuccess: () => ['earnings', 'portfolio', 'activity'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })),
  });
}

export function useCompletedTerms() {
  return useQuery({ queryKey: keys.completedTerms, queryFn: async () => (await http.get<CompletedTerm[]>('/earnings/completed')).data });
}

/** Takes a whole running investment out before its term ends (manager + admin approval). */
export function useRequestEarlyExit() {
  return useMutation({
    mutationFn: async (holdingId: string) => (await http.post<Withdrawal>(`/earnings/investments/${holdingId}/early-exit`)).data,
    onSuccess: () => ['earnings', 'portfolio', 'activity'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] })),
  });
}

/** Exit proceeds (sale distributions). */
export function useMyPayouts() {
  return useQuery({ queryKey: keys.payouts, queryFn: async () => (await http.get<Page<MyPayout>>('/payouts', { params: { size: 50 } })).data });
}

// ---------------------------------------------------------------- subscriptions

function invalidateInvestorViews() {
  ['investments', 'portfolio', 'activity', 'earnings', 'properties', 'property', 'exchange'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
}

export function useMyInvestments() {
  return useQuery({ queryKey: keys.myInvestments, queryFn: async () => (await http.get<Page<Investment>>('/investments', { params: { size: 50 } })).data });
}

export function usePaymentOptions() {
  return useQuery({ queryKey: keys.paymentOptions, queryFn: async () => (await http.get<PaymentOptions>('/payments/options')).data, staleTime: Infinity });
}

export function useSubscribe() {
  return useMutation({
    mutationFn: async (input: { propertyId: string; units: number; paymentMethod: PaymentMethod }) =>
      (await http.post<SubscriptionResult>('/investments', input)).data,
    onSuccess: invalidateInvestorViews,
  });
}

export function useSubmitPaymentReference() {
  return useMutation({
    mutationFn: async ({ id, paymentReference }: { id: string; paymentReference: string }) =>
      (await http.post<Investment>(`/investments/${id}/payment`, { paymentReference })).data,
    onSuccess: invalidateInvestorViews,
  });
}

export function useVerifyGatewayPayment() {
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) =>
      (await http.post<Investment>(`/investments/${id}/gateway/verify`, body)).data,
    onSuccess: invalidateInvestorViews,
  });
}

export function useCancelInvestment() {
  return useMutation({
    mutationFn: async (id: string) => (await http.post<Investment>(`/investments/${id}/cancel`)).data,
    onSuccess: invalidateInvestorViews,
  });
}

// ---------------------------------------------------------------- onboarding

export function useOnboarding(enabled = true) {
  return useQuery({ queryKey: keys.onboarding, queryFn: async () => (await http.get<InvestorProfile>('/onboarding')).data, enabled });
}

export function useCompleteOnboarding() {
  return useMutation({
    mutationFn: async (answers: OnboardingAnswers) => (await http.put<InvestorProfile>('/onboarding', answers)).data,
    onSuccess: (profile) => queryClient.setQueryData(keys.onboarding, profile),
  });
}
