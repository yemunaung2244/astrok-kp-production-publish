import { currentWallet, hasOfflineWallet } from '../offline/access.js';
import { payForReading } from '../offline/reading-credit.js';
import { usageError } from '../offline/paid-usage.js';
import { offlineEdition } from '../offline/ui.js';
import { authClient, apiOrigin, publishableKey } from '../auth.js';
import { escHtml } from './script-loader.js';
import { renderSystemPlansOnly, bindMultiSystemPlans, hasSystemPremiumAccess } from './plans-wallet.js';

let bridgeBound = false;
let tarotPlansModalOpen = false;
let tarotRerenderCb = null;
const tarotPrice = 50;

async function authorizeTarotReading(event, data) {
  if (!offlineEdition || event.origin !== window.location.origin ||
      typeof data.usageId !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(data.usageId)) return;
  const respond = (ok, fields = {}) => event.source.postMessage({
    type: 'astrok-tarot-access-result', id: data.id, ok, ...fields,
  }, event.origin);
  if (hasSystemPremiumAccess(currentWallet(), 'tarot')) {
    respond(true, { charged: 0 });
    return;
  }
  if (!hasOfflineWallet()) {
    respond(false, { message: 'တားရော့ ပညာရှင်အဆင့် Key ဖြည့်ပါ၊ သို့မဟုတ် လက်ကျန်ကျပ်ငွေ ၅၀ ဖြည့်ပြီး ပြန်စမ်းပါခင်ဗျာ။' });
    return;
  }
  try {
    const result = await payForReading('tarot', data.usageId);
    if (result.charged !== tarotPrice) throw new Error('NETWORK_REQUIRED');
    respond(true, { charged: tarotPrice, balance: result.offlineBalance ?? result.balance });
  } catch (error) {
    const message = error.message === 'INSUFFICIENT_FUNDS'
      ? 'လက်ကျန်ကျပ်ငွေ ၅၀ မပြည့်သေးပါခင်ဗျာ။ ငွေဖြည့်ပြီး ထပ်စမ်းပေးပါ။'
      : usageError(error, false);
    respond(false, { message });
  }
}

function ensureTarotBridge() {
  if (bridgeBound) return;
  bridgeBound = true;
  window.addEventListener('message', async event => {
    const data = event?.data;
    if (!data || event.source !== document.querySelector('#tarot-iframe')?.contentWindow) return;
    if (data.type === 'astrok-tarot-access') {
      await authorizeTarotReading(event, data);
      return;
    }
    if (offlineEdition && data.type === 'astrok-tarot-plan') {
      tarotPlansModalOpen = true;
      tarotRerenderCb?.();
      return;
    }
    if (offlineEdition || data.type !== 'astrok-tarot-reading') return;
    const target = event.source;
    const { id, payload } = data;
    try {
      const { data: { session } } = await authClient.auth.getSession();
      if (!session?.access_token) {
        target?.postMessage({ type: 'astrok-tarot-result', id, ok: false, message: 'အဟောဖတ်ရန် အကောင့် ပြန်ဝင်ပါ။' }, '*');
        tarotPlansModalOpen = true;
        if (tarotRerenderCb) tarotRerenderCb();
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
        target?.postMessage({ type: 'astrok-tarot-result', id, ok: true, message: text }, '*');
      } else if (body?.error === 'TAROT_PLAN_REQUIRED' || res.status === 402 || res.status === 403) {
        target?.postMessage({ type: 'astrok-tarot-result', id, ok: false, message: 'အဟောဖတ်ရန် တားရော့ ပညာရှင်အဆင့် Plan လိုအပ်ပါသည်။' }, '*');
        tarotPlansModalOpen = true;
        if (tarotRerenderCb) tarotRerenderCb();
      } else {
        target?.postMessage({ type: 'astrok-tarot-result', id, ok: false, message: '' }, '*');
      }
    } catch {
      target?.postMessage({ type: 'astrok-tarot-result', id, ok: false, message: '' }, '*');
    }
  });
}

export function renderTarotScreen(appHeader, english, base, wallet) {
  const t = (mm, en) => (english ? en : mm);
  return `
    ${appHeader(t('တားရော့', 'Tarot'), true)}
    <main class="ak-tarot-wrap">
      <iframe
        id="tarot-iframe"
        src="${escHtml(base)}tarot/index.html${offlineEdition ? (hasSystemPremiumAccess(wallet, 'tarot') ? '?offline=1&premium=1' : '?offline=1') : ''}"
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
      try {
        document.querySelector('#tarot-iframe')?.contentWindow?.resumeTarotReading?.();
      } catch {}
    };
    document.querySelector('#tarot-plans-close')?.addEventListener('click', close);
    document.querySelector('#tarot-plans-backdrop')?.addEventListener('click', e => {
      if (e.target.id === 'tarot-plans-backdrop') close();
    });
  }
}
