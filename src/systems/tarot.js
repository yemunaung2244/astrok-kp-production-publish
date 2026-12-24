// The Offline build aliases kp-access.js to offline/access.js, so this is the
// signed-in account wallet online and the activated Plan Key wallet offline.
import { currentWallet } from '../kp-access.js';
import { offlineEdition } from '../offline/ui.js';
import { authClient, apiOrigin, publishableKey } from '../auth.js';
import { escHtml } from './script-loader.js';
import { renderSystemPlansOnly, bindMultiSystemPlans, hasSystemPremiumAccess } from './plans-wallet.js';

let bridgeBound = false;
let tarotPlansModalOpen = false;
let tarotRerenderCb = null;

// Drawing cards is free. Every Tarot reading needs the ပညာရှင်အဆင့် (Premium) plan.
export function hasTarotReadingAccess(wallet) {
  return hasSystemPremiumAccess(wallet, 'tarot');
}

function tarotWallet() {
  return currentWallet();
}

function openTarotPlans() {
  tarotPlansModalOpen = true;
  tarotRerenderCb?.();
}

async function planRequiredMessage() {
  if (offlineEdition) return 'အဟောဖတ်ရန် တားရော့ ပညာရှင်အဆင့် Plan Key ဖြည့်ပါခင်ဗျာ။ ကတ်ဆွဲခြင်းကိုတော့ အခမဲ့ အသုံးပြုနိုင်ပါတယ်။';
  try {
    const { data: { session } } = await authClient.auth.getSession();
    if (!session?.access_token) return 'အဟောဖတ်ရန် အကောင့်ဝင်ပြီး တားရော့ ပညာရှင်အဆင့် Plan ဝယ်ယူပါခင်ဗျာ။ ကတ်ဆွဲခြင်းကိုတော့ အခမဲ့ အသုံးပြုနိုင်ပါတယ်။';
  } catch {}
  return 'အဟောဖတ်ရန် တားရော့ ပညာရှင်အဆင့် Plan လိုအပ်ပါတယ်ခင်ဗျာ။ ကတ်ဆွဲခြင်းကိုတော့ အခမဲ့ အသုံးပြုနိုင်ပါတယ်။';
}

async function authorizeTarotReading(event, data) {
  const respond = (ok, fields = {}) => event.source.postMessage({
    type: 'astrok-tarot-access-result', id: data.id, ok, ...fields,
  }, event.origin);
  if (hasTarotReadingAccess(tarotWallet())) {
    respond(true);
    return;
  }
  respond(false, { message: await planRequiredMessage() });
}

async function requestServerReading(target, id, payload) {
  const reply = fields => target?.postMessage({ type: 'astrok-tarot-result', id, ...fields }, window.location.origin);
  try {
    const { data: { session } } = await authClient.auth.getSession();
    if (!session?.access_token) {
      reply({ ok: false, planRequired: true, message: await planRequiredMessage() });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(`${apiOrigin}/functions/v1/tarot-answer`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload || {})
    });
    clearTimeout(timer);
    const body = await res.json().catch(() => ({}));
    const text = body?.answer || body?.reading || body?.text || '';
    if (res.ok && text) {
      reply({ ok: true, message: text });
    } else if (body?.error === 'TAROT_PLAN_REQUIRED' || res.status === 401 || res.status === 402 || res.status === 403) {
      reply({ ok: false, planRequired: true, message: await planRequiredMessage() });
    } else {
      reply({ ok: false, message: '' });
    }
  } catch {
    reply({ ok: false, message: '' });
  }
}

function ensureTarotBridge() {
  if (bridgeBound) return;
  bridgeBound = true;
  window.addEventListener('message', async event => {
    const data = event?.data;
    if (!data || event.source !== document.querySelector('#tarot-iframe')?.contentWindow ||
        event.origin !== window.location.origin) return;
    if (data.type === 'astrok-tarot-access') {
      await authorizeTarotReading(event, data);
      return;
    }
    if (data.type === 'astrok-tarot-plan') {
      openTarotPlans();
      return;
    }
    if (offlineEdition || data.type !== 'astrok-tarot-reading') return;
    // Defense in depth: never call the reading service without the Premium plan.
    if (!hasTarotReadingAccess(tarotWallet())) {
      event.source.postMessage({ type: 'astrok-tarot-result', id: data.id, ok: false, planRequired: true,
        message: await planRequiredMessage() }, window.location.origin);
      return;
    }
    await requestServerReading(event.source, data.id, data.payload);
  });
}

export function renderTarotScreen(appHeader, english, base, wallet) {
  const t = (mm, en) => (english ? en : mm);
  const query = new URLSearchParams();
  if (offlineEdition) query.set('offline', '1');
  if (hasTarotReadingAccess(wallet)) query.set('premium', '1');
  const search = query.toString() ? `?${query}` : '';
  return `
    ${appHeader(t('တားရော့', 'Tarot'), true)}
    <main class="ak-tarot-wrap">
      <iframe
        id="tarot-iframe"
        src="${escHtml(base)}tarot/index.html${escHtml(search)}"
        title="${t('AstroK Pro တားရော့', 'AstroK Pro Tarot')}"
        class="ak-tarot-frame"
      ></iframe>
    </main>
    ${tarotPlansModalOpen ? `
      <div class="ios-modal-backdrop" id="tarot-plans-backdrop">
        <section class="ios-modal-sheet" role="dialog" aria-modal="true" style="max-height:85vh;overflow:auto">
          <header class="ios-modal-head">
            <strong>${t('တားရော့ ပညာရှင်အဆင့်', 'Tarot ပညာရှင်အဆင့်')}</strong>
            <button type="button" id="tarot-plans-close">×</button>
          </header>
          <div style="margin-top:12px">
            ${renderSystemPlansOnly('tarot', english, wallet)}
          </div>
        </section>
      </div>
    ` : ''}
  `;
}

export function bindTarotScreen(rerender, onRefreshWallet) {
  tarotRerenderCb = rerender;
  ensureTarotBridge();
  if (tarotPlansModalOpen) {
    bindMultiSystemPlans(rerender, onRefreshWallet);
    const close = () => {
      tarotPlansModalOpen = false;
      rerender();
    };
    document.querySelector('#tarot-plans-close')?.addEventListener('click', close);
    document.querySelector('#tarot-plans-backdrop')?.addEventListener('click', e => {
      if (e.target.id === 'tarot-plans-backdrop') close();
    });
  }
}
