import { getReferralsForCompany, type Referral } from '../lib/referrals.js';

export interface ReferralsInput {
  company: string;
}

export interface ReferralsResult {
  company: string;
  referrals: Referral[];
}

/**
 * Lambda: getReferrals
 * Returns real engineers at the given company, sourced from public GitHub org
 * members. Falls back to a LinkedIn people-search entry when GitHub has nothing.
 */
export async function getReferrals(input: ReferralsInput): Promise<ReferralsResult> {
  const referrals = await getReferralsForCompany(input.company);
  return { company: input.company, referrals };
}
