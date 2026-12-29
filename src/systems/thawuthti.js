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

export function renderThawuthtiScreen(appHeader, english, wallet, base) {
  const title = english ? THAWUTHTI_SYSTEM.titleEn : THAWUTHTI_SYSTEM.titleMm;
  return appHeader(title, true) +
    '<iframe class="thawuthti-frame" title="' + title + '" src="' +
    base + 'thawuthti-sann/index.html" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"></iframe>';
}
