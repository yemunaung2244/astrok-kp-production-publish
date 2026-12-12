import { escHtml, toMyDigits } from './script-loader.js';

export const FONT_SCALE_KEY = 'astrok.web.fontScale.v1';

export const FONT_SCALE_STEPS = [0.85, 0.92, 1, 1.08, 1.16, 1.24];

const FONT_PRESETS = [
  { scale: 0.85, mm: 'သေး', en: 'Small' },
  { scale: 1, mm: 'ပုံမှန်', en: 'Normal' },
  { scale: 1.08, mm: 'ကြီး', en: 'Large' },
  { scale: 1.24, mm: 'အကြီးဆုံး', en: 'XL' }
];

function clampScale(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(1.24, Math.max(0.85, Math.round(n * 100) / 100));
}

export function getSavedFontScale() {
  try {
    const raw = localStorage.getItem(FONT_SCALE_KEY);
    if (!raw) return 1;
    return clampScale(raw);
  } catch {
    return 1;
  }
}

export function applyFontScale(scale) {
  const next = clampScale(scale);
  try {
    localStorage.setItem(FONT_SCALE_KEY, String(next));
  } catch {}
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--ak-font-scale', String(next));
    document.documentElement.style.zoom = next === 1 ? '' : String(next);
  }
  return next;
}

export function initFontScale() {
  return applyFontScale(getSavedFontScale());
}

export function stepFontScale(direction) {
  const current = getSavedFontScale();
  if (direction > 0) {
    const next = FONT_SCALE_STEPS.find(s => s > current + 0.001) ?? FONT_SCALE_STEPS[FONT_SCALE_STEPS.length - 1];
    return applyFontScale(next);
  }
  const prev = [...FONT_SCALE_STEPS].reverse().find(s => s < current - 0.001) ?? FONT_SCALE_STEPS[0];
  return applyFontScale(prev);
}

export function renderFontSizeControls(english, { showPreview = true } = {}) {
  const t = (mm, en) => (english ? en : mm);
  const current = getSavedFontScale();
  const pct = Math.round(current * 100);
  const pctLabel = english ? `${pct}%` : `${toMyDigits(pct)}%`;
  const atMin = current <= FONT_SCALE_STEPS[0] + 0.001;
  const atMax = current >= FONT_SCALE_STEPS[FONT_SCALE_STEPS.length - 1] - 0.001;

  return `
    <div class="ios-font-control-wrap">
      <div class="ios-font-stepper">
        <button type="button" class="ios-font-step-btn" data-font-step="-1" ${atMin ? 'disabled' : ''} aria-label="${t('စာလုံးသေးမည်', 'Decrease text size')}">A−</button>
        <div class="ios-font-value">
          <strong>${escHtml(pctLabel)}</strong>
          <small>${current === 1 ? t('ပုံမှန်', 'Default') : (current < 1 ? t('အသေး', 'Smaller') : t('အကြီး', 'Larger'))}</small>
        </div>
        <button type="button" class="ios-font-step-btn" data-font-step="1" ${atMax ? 'disabled' : ''} aria-label="${t('စာလုံးကြီးမည်', 'Increase text size')}">A+</button>
      </div>
      <div class="ios-font-presets" role="group" aria-label="${t('စာလုံးအရွယ်အစား', 'Text size presets')}">
        ${FONT_PRESETS.map(p => {
          const active = Math.abs(current - p.scale) < 0.015;
          return `<button type="button" class="ios-font-preset-btn ${active ? 'selected' : ''}" data-font-preset="${p.scale}">${escHtml(english ? p.en : p.mm)}</button>`;
        }).join('')}
      </div>
      ${showPreview ? `
        <p class="ios-font-preview">${t('နမူနာ — AstroK Pro ဗေဒင်ဟောကိန်းများကို သက်တောင့်သက်သာ ဖတ်ရှုနိုင်ပါသည်။', 'Preview — Read AstroK Pro astrology readings comfortably at your preferred size.')}</p>
      ` : ''}
    </div>
  `;
}

export function bindFontSizeControls(rerender) {
  document.querySelectorAll('[data-font-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      stepFontScale(Number(btn.dataset.fontStep));
      rerender();
    });
  });
  document.querySelectorAll('[data-font-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyFontScale(Number(btn.dataset.fontPreset));
      rerender();
    });
  });
}
