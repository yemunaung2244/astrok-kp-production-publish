import { hasSystemPremiumAccess, isBankVaultActive } from './plans-wallet.js';

// Reuse the existing entitlements; no new plan, price or wallet transaction.
export const THAWUTHTI_SYSTEM = {
  id: 'thawuthti', img: 'ThawuthtiSannCard.png',
  titleMm: 'ဆန်းပညာ', titleEn: 'Sann Astrology', bottomPad: 12
};

export function thawuthtiTier(wallet) {
  if (isBankVaultActive(wallet)) return 'vault';
  if (hasSystemPremiumAccess(wallet, 'myanmar')) return 'premium';
  return 'free';
}

// Use an asset path not present in older cache manifests; keep index.html for existing direct links.
export function sannCalculatorPath(base, lost = false) {
  const file = import.meta.env?.DEV ? 'index.html' : 'calculator-v3.html';
  return base + 'thawuthti-sann/' + file + (lost ? '?view=lost' : '');
}

export function renderThawuthtiScreen(appHeader, english, wallet, base) {
  const title = english ? THAWUTHTI_SYSTEM.titleEn : THAWUTHTI_SYSTEM.titleMm;
  return appHeader(title, true) +
    '<iframe class="thawuthti-frame" title="' + title + '" src="' +
    sannCalculatorPath(base) + '" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"></iframe>';
}
