export const learnerPlanName = 'လေ့လာသူအဆင့်';
export const professionalPlanName = 'ပညာရှင်အဆင့်';

export function planDisplayName(level) {
  if (/^standard$/i.test(level)) return learnerPlanName;
  return /^premium$/i.test(level) ? professionalPlanName : level;
}
