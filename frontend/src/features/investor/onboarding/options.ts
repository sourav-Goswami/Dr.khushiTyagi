import type { InvestmentBudget, PreviousInvestment, ResidenceStatus } from '@/types/api';

/** Answer sets for the onboarding questions — must match the backend's `OnboardingOptions`. */
export const RESIDENCE: ResidenceStatus[] = ['INDIAN', 'NRI'];

export const CITIES = ['Delhi', 'Gurugram', 'Noida', 'Greater Noida', 'Faridabad', 'Ghaziabad'];

export const PREVIOUS_INVESTMENTS: PreviousInvestment[] = ['STOCKS', 'MUTUAL_FUNDS', 'GOLD', 'REAL_ESTATE', 'FIXED_DEPOSITS', 'CRYPTO', 'OTHER', 'NONE'];

/** Longest answer we keep for "Others". */
export const OTHER_MAX_LENGTH = 120;

export const BUDGETS: InvestmentBudget[] = ['BELOW_10L', 'FROM_10L_TO_20L', 'FROM_20L_TO_30L', 'FROM_30L_TO_40L', 'FROM_40L_TO_50L', 'ABOVE_50L'];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi (NCT)',
  'Jammu & Kashmir',
  'Ladakh',
  'Puducherry',
  'Chandigarh',
  'Andaman & Nicobar Islands',
];

/** Latest date of birth that makes someone 18 today, as YYYY-MM-DD. */
export function latestAdultBirthDate(today = new Date()): string {
  const d = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
