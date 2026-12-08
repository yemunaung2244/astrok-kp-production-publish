export const professionalPlanName = 'ပညာရှင်အဆင့်';

export function planDisplayName(level) {
  return /^(standard|premium)$/i.test(level) ? professionalPlanName : level;
}
