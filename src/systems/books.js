import { loadJson, escHtml } from './script-loader.js';
import { nadiEbookOffer } from '../nadi-ebook-offer.js';
import { isBankVaultActive } from './plans-wallet.js';
import { offlineEdition } from '../offline/ui.js';
import { offlineWalletAction } from '../offline/access.js';
import { recordLocalBillingNotification } from './notifications.js';

const BOT_USERNAME = 'AstroKpro_bot';

const CATEGORIES = [
  { id: 'all', mm: 'အားလုံး', en: 'All' },
  { id: 'kp', mm: 'KP', en: 'KP' },
  { id: 'course', mm: 'သင်တန်းမူ', en: 'Course Notes' },
  { id: 'reference', mm: 'အခြားကျမ်းများ', en: 'Other Books' }
];

const BOOKS_SVG = `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h2A1.5 1.5 0 0 1 9 5.5v13A1.5 1.5 0 0 1 7.5 20h-2A1.5 1.5 0 0 1 4 18.5v-13zm6.5 0A1.5 1.5 0 0 1 12 4h2a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 14 20h-2a1.5 1.5 0 0 1-1.5-1.5v-13zm6.26.42a1.5 1.5 0 0 1 1.84-1.06l1.93.52a1.5 1.5 0 0 1 1.06 1.84l-3.1 11.58a1.5 1.5 0 0 1-1.84 1.06l-1.93-.52a1.5 1.5 0 0 1-1.06-1.84l3.1-11.58z"/></svg>`;
const DOWNLOAD_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8m0 0-3-3m3 3 3-3"/></svg>`;
const TELEGRAM_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M21.426 3.574a1.25 1.25 0 0 0-1.3-.21L2.95 10.22a1.25 1.25 0 0 0 .08 2.34l4.46 1.49 1.72 5.45a1.2 1.2 0 0 0 2.02.45l2.58-2.67 4.44 3.25a1.25 1.25 0 0 0 1.96-.76l2.54-14.9a1.25 1.25 0 0 0-.324-1.296ZM9.62 13.7l8.15-5.6-6.56 7.05-.24 2.79-1.35-4.24Z"/></svg>`;
const EXT_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5h5v5m0-5-9 9M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/></svg>`;

const OWNED_BOOKS_KEY = 'astrok.offline.owned-books.v1';

function readOwnedBooks() {
  try {
    const raw = JSON.parse(localStorage.getItem(OWNED_BOOKS_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function saveOwnedBook(bookId, claimCode) {
  try {
    const map = readOwnedBooks();
    map[bookId] = claimCode;
    localStorage.setItem(OWNED_BOOKS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage failures.
  }
}

const booksState = {
  books: null,
  onlineSources: null,
  coverFiles: {},
  coverPack: {},
  loading: false,
  buyingId: '',
  error: '',
  search: '',
  tab: 'premium',
  category: 'all'
};

function bookCategoryOf(id) {
  const s = String(id || '');
  if (s.startsWith('mahabote-course-level-') || s.startsWith('modern-maha')) return 'course';
  if (s.startsWith('kp-') || s === 'horary-astrology' || s === 'ruling-planets' || s === nadiEbookOffer.id) return 'kp';
  return 'reference';
}

function formatKyatIOS(value, english) {
  const formatted = Number(value || 0).toLocaleString('en-US');
  return `${formatted} ${english ? 'Kyat' : 'ကျပ်'}`;
}

function packedCoverUrl(coverName) {
  const b64 = coverName ? booksState.coverPack?.[coverName] : '';
  return b64 ? `data:image/jpeg;base64,${b64}` : '';
}

function coverUrl(book) {
  const base = import.meta.env?.BASE_URL || './';
  if (book?.coverPath) return `${base}${book.coverPath}`;
  const packed = packedCoverUrl(book?.coverName);
  if (packed) return packed;
  const file = booksState.coverFiles?.[book?.coverName];
  if (!file) return '';
  return `${base}book-covers/${encodeURIComponent(file)}`;
}

function onlineCoverUrl(coverName) {
  const packed = packedCoverUrl(coverName);
  if (packed) return packed;
  const file = booksState.coverFiles?.[coverName];
  if (!file) return '';
  const base = import.meta.env?.BASE_URL || './';
  return `${base}book-covers/${encodeURIComponent(file)}`;
}

function telegramBookUrl(book, hasVault = false) {
  if (hasVault && Number(book.priceKyat || 0) > 0) {
    return `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(`vbook_${book.id}`)}`;
  }
  const startParam = book.id === nadiEbookOffer.id
    ? nadiEbookOffer.id
    : `book_${book.id}`;
  return `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(startParam)}`;
}

export function renderBooksScreen(appHeader, english, wallet = null) {
  const t = (mm, en) => (english ? en : mm);
  const items = booksState.books || [];
  const onlineItems = booksState.onlineSources || [];
  const q = booksState.search.trim().toLowerCase();
  const isPremiumTab = booksState.tab !== 'free';
  const hasVault = isBankVaultActive(wallet);

  const premiumCount = items.filter(b => Number(b.priceKyat || 0) > 0).length;
  const freeCount = items.filter(b => Number(b.priceKyat || 0) === 0).length + onlineItems.length;

  const filteredBooks = items.filter(book => {
    const price = Number(book.priceKyat || 0);
    if (isPremiumTab ? price <= 0 : price > 0) return false;
    if (booksState.category !== 'all' && book.categoryKey !== booksState.category) return false;
    if (!q) return true;
    return `${book.title} ${book.titleEn} ${book.description} ${book.descriptionEn}`.toLowerCase().includes(q);
  });

  const filteredOnline = isPremiumTab ? [] : onlineItems.filter(src => {
    const catOk = booksState.category === 'all' || src.category === booksState.category;
    if (!catOk) return false;
    if (!q) return true;
    return `${src.title} ${src.topicMm} ${src.topicEn} ${src.publisher}`.toLowerCase().includes(q);
  });

  return `
    ${appHeader(t('စာအုပ်ဖိုင်များ', 'Astrology Books'), true)}
    <main class="ak-sys-main ios-books-main">
      <section class="ios-books-intro">
        <div class="ios-books-intro-icon">${BOOKS_SVG}</div>
        <div class="ios-books-intro-copy">
          <h2>${t('AstroK စာအုပ်ဖိုင်များ', 'AstroK Ebook Library')}</h2>
          <p>${t('အခမဲ့စာအုပ်များကို နှိပ်လိုက်ရုံဖြင့် Telegram Bot မှ PDF ဖိုင် တိုက်ရိုက်ပို့ပေးပါမည်။ အရောင်းစာအုပ်များကိုလည်း Telegram Bot မှတစ်ဆင့် လွယ်ကူစွာ ဝယ်ယူရယူနိုင်ပါသည်။', 'Tap any free book to receive the PDF directly from our Telegram Bot, or purchase paid ebooks through the same Bot.')}</p>
        </div>
      </section>

      <div class="ios-books-tabs" role="tablist" aria-label="${t('စာအုပ်အမျိုးအစား', 'Book tier')}">
        <button type="button" role="tab" aria-selected="${isPremiumTab ? 'true' : 'false'}" data-book-tab="premium" class="ios-books-tab-btn ${isPremiumTab ? 'selected' : ''}">
          <span>Premium</span>
          ${booksState.books ? `<span class="ios-books-tab-count">${premiumCount}</span>` : ''}
        </button>
        <button type="button" role="tab" aria-selected="${!isPremiumTab ? 'true' : 'false'}" data-book-tab="free" class="ios-books-tab-btn ${!isPremiumTab ? 'selected' : ''}">
          <span>Free</span>
          ${booksState.books ? `<span class="ios-books-tab-count">${freeCount}</span>` : ''}
        </button>
      </div>

      ${isPremiumTab && hasVault ? `
        <div class="ios-books-vault-banner">
          <span>👑</span>
          <p>${t('ဘဏ်တိုက် User အထူးအခွင့်အရေး — Premium စာအုပ်ဖိုင်အားလုံးကို ဝယ်စရာမလိုဘဲ Telegram Bot မှ အခမဲ့ရယူနိုင်ပါသည်။', 'Bank Vault Perk — All Premium ebooks are free for you via Telegram Bot.')}</p>
        </div>
      ` : ''}

      <div class="ios-books-search-wrap">
        <span class="ios-books-search-icon" aria-hidden="true">🔍</span>
        <input id="book-search" class="ios-books-search-input" type="search" value="${escHtml(booksState.search)}" placeholder="${t('စာအုပ်အမည်ရှာရန်', 'Search books')}">
      </div>

      <nav class="ios-books-cats" aria-label="${t('စာအုပ်အမျိုးအစားများ', 'Book categories')}">
        ${CATEGORIES.map(cat => `
          <button type="button" data-book-cat="${cat.id}" class="ios-books-cat-btn ${booksState.category === cat.id ? 'selected' : ''}">
            ${escHtml(english ? cat.en : cat.mm)}
          </button>
        `).join('')}
      </nav>

      ${booksState.error ? `<p class="ios-notice-banner error">${escHtml(booksState.error)}</p>` : ''}

      ${booksState.loading ? `<div class="chart-pending">${t('စာအုပ်စာရင်း ဖတ်နေပါသည်…', 'Loading books catalog…')}</div>` : `
        <div class="ios-books-list">
          ${(() => {
            const ownedBooks = readOwnedBooks();
            const kyatBalance = Number(wallet?.kyatBalance ?? 0);
            return filteredBooks.map(book => {
              const price = Number(book.priceKyat || 0);
              const isFree = price === 0;
              const isVaultFree = !isFree && hasVault;
              const ownedClaim = !isFree && !isVaultFree ? ownedBooks[book.id] : '';
              const freeAccess = isFree || isVaultFree;
              const canAutoKyat = !freeAccess && !ownedClaim && offlineEdition && kyatBalance >= price;
              const isBuying = booksState.buyingId === book.id;
              const titleText = english ? (book.titleEn || book.title) : book.title;
              const descText = english ? (book.descriptionEn || book.description) : book.description;
              const metaText = english ? (book.metaEn || book.meta) : book.meta;
              const imgSrc = coverUrl(book);
              const botHref = ownedClaim
                ? `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(`kbook_${ownedClaim}`)}`
                : telegramBookUrl(book, hasVault);
              return `
                <article class="ios-book-row">
                  <div class="ios-book-row-top">
                    <div class="ios-book-cover-wrap">
                      ${imgSrc
                        ? `<img class="ios-book-cover" src="${escHtml(imgSrc)}" alt="${escHtml(titleText)}" loading="lazy" decoding="async">`
                        : `<div class="ios-book-cover-fallback">${BOOKS_SVG}</div>`}
                    </div>
                    <div class="ios-book-info">
                      <h3>${escHtml(titleText)}</h3>
                      ${descText ? `<p class="ios-book-desc">${escHtml(descText)}</p>` : ''}
                      ${metaText ? `<p class="ios-book-meta">${escHtml(metaText)}</p>` : ''}
                      <p class="ios-book-price ${isVaultFree || ownedClaim ? 'vault' : (isFree ? 'free' : 'paid')}">
                        ${isVaultFree
                          ? `<del class="ios-book-price-old">${escHtml(formatKyatIOS(price, english))}</del> <span>👑 ${t('ဘဏ်တိုက် User အခမဲ့', 'Free for Vault')}</span>`
                          : ownedClaim
                            ? `<span>✓ ${t('ဝယ်ယူပြီးသား', 'Purchased')}</span>`
                            : (isFree ? t('အခမဲ့', 'Free') : escHtml(formatKyatIOS(price, english)))}
                      </p>
                    </div>
                  </div>
                  <div class="ios-online-btn-row">
                    ${canAutoKyat
                      ? `<button type="button" data-book-kyat-buy="${escHtml(book.id)}" class="ios-book-action-btn" ${booksState.buyingId ? 'disabled' : ''}>
                          ${TELEGRAM_SVG}<span>${isBuying ? t('ဝယ်ယူနေပါသည်…', 'Purchasing…') : t('ဝယ်ယူမည်', 'Buy')}</span>
                        </button>`
                      : `<a href="${escHtml(botHref)}" target="_blank" rel="noopener noreferrer" class="ios-book-action-btn ${freeAccess || ownedClaim ? 'ready' : ''}" style="text-decoration:none">
                          ${TELEGRAM_SVG}<span>${freeAccess || ownedClaim
                            ? t('အခမဲ့ရယူမည်', 'Get Free')
                            : t('ဝယ်ယူမည်', 'Buy')}</span>
                        </a>`}
                  </div>
                </article>
              `;
            }).join('');
          })()}
        </div>

        ${filteredOnline.length ? `
          <section class="ios-online-books-section">
            <div class="ios-online-books-intro">
              <h2>${t('အွန်လိုင်းအခမဲ့စာတမ်းများ', 'Free online astrology texts')}</h2>
              <p>${t('အခမဲ့ အင်္ဂလိပ် PDF များကို မူရင်းစာကြည့်တိုက်တွင် ဖွင့်နိုင်ပါသည်။', 'Open free English PDFs from their original libraries.')}</p>
            </div>
            <div class="ios-books-list">
              ${filteredOnline.map(src => {
                const isCommons = String(src.id || '').startsWith('commons-');
                const imgSrc = isCommons ? '' : onlineCoverUrl(src.coverName);
                const topic = english ? src.topicEn : src.topicMm;
                const detail = english ? src.detailEn : src.detailMm;
                return `
                  <article class="ios-book-row">
                    <div class="ios-book-row-top">
                      <div class="ios-online-cover-wrap">
                        ${imgSrc
                          ? `<img class="ios-online-cover" src="${escHtml(imgSrc)}" alt="${escHtml(src.title)}" loading="lazy" decoding="async">`
                          : `<div class="ios-online-cover-icon">${BOOKS_SVG}</div>`}
                      </div>
                      <div class="ios-book-info">
                        <h3>${escHtml(src.title)}</h3>
                        <p class="ios-book-desc">${escHtml(detail)}</p>
                        <p class="ios-online-meta">${escHtml(`${topic} • English PDF • ${src.publisher}`)}</p>
                      </div>
                    </div>
                    <div class="ios-online-btn-row">
                      <a href="${escHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="ios-book-action-btn" style="text-decoration:none">
                        ${DOWNLOAD_SVG}<span>${t('အခမဲ့ PDF Download ဆွဲရန်', 'Download free PDF')}</span>
                      </a>
                      <a href="${escHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="ios-online-ext-btn" aria-label="${t('မူရင်းရင်းမြစ်ဖွင့်ရန်', 'Open original source')}">
                        ${EXT_SVG}
                      </a>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}

        ${!filteredBooks.length && !filteredOnline.length ? `<p class="ios-books-empty">${t('ကိုက်ညီသောစာအုပ် မတွေ့ပါ။', 'No matching books found.')}</p>` : ''}

        <p class="ios-books-footer-note">
          ${t('စာအုပ်ဖိုင်အားလုံးကို @AstroKpro_bot Telegram Bot မှတစ်ဆင့် တိုက်ရိုက်ပေးပို့ပါသည်။', 'All ebooks are delivered directly through the @AstroKpro_bot Telegram Bot.')}
        </p>
      `}
    </main>
  `;
}

function normalizeBooks(coreList, importedRaw) {
  const featuredNadi = {
    id: nadiEbookOffer.id,
    title: nadiEbookOffer.title,
    titleEn: 'Advanced Nadi Astrology',
    description: 'ဆရာထွန်းလင်း၏ ဒုတိယမြောက် အဆင့်မြင့်နဒီနက္ခတ်ဗေဒင် Ebook စာအုပ်',
    descriptionEn: "Saya Htun Linn's second Advanced Nadi Astrology Ebook.",
    meta: 'PDF • ၇.၃ MB • မြန်မာ',
    metaEn: 'PDF • 7.3 MB • Burmese',
    priceKyat: Number(nadiEbookOffer.price || 10000),
    coverPath: 'ios-assets/nadi-ebook-offer.jpg',
    coverName: '',
    categoryKey: 'kp'
  };

  const core = (Array.isArray(coreList) ? coreList : []).map(b => ({
    id: b.id,
    title: b.title || '',
    titleEn: b.titleEn || b.title || '',
    description: b.description || '',
    descriptionEn: b.descriptionEn || b.description || '',
    meta: b.meta || '',
    metaEn: b.metaEn || b.meta || '',
    priceKyat: Number(b.priceKyat || 0),
    coverName: b.coverName || '',
    categoryKey: bookCategoryOf(b.id)
  }));

  const impList = Array.isArray(importedRaw) ? importedRaw : (importedRaw?.books || []);
  const seen = new Set([featuredNadi.id, ...core.map(b => b.id)]);
  const imported = impList
    .filter(b => b?.bookId && !seen.has(b.bookId))
    .map(b => {
      const sizeMB = Math.max(1, Math.round(Number(b.bytes || 0) / 1_000_000));
      const pages = Number(b.pages || 0);
      return {
        id: b.bookId,
        title: b.titleMyanmar || b.titleEnglish || b.bookId,
        titleEn: b.titleEnglish || b.titleMyanmar || b.bookId,
        description: 'အခမဲ့ PDF စာအုပ်',
        descriptionEn: 'Free PDF book',
        meta: `PDF • ${pages} မျက်နှာ • ${sizeMB} MB • မြန်မာ`,
        metaEn: `PDF • ${pages} pages • ${sizeMB} MB • Burmese`,
        priceKyat: 0,
        coverName: b.coverName || '',
        categoryKey: bookCategoryOf(b.bookId)
      };
    });

  return [featuredNadi, ...core, ...imported];
}

export function bindBooksScreen(rerender, english = false, wallet = null) {
  if (!booksState.books && !booksState.loading) {
    booksState.loading = true;
    rerender();
    Promise.allSettled([
      loadJson('data/core_books.json'),
      loadJson('data/imported_free_catalog.json'),
      loadJson('data/online_astrology_sources.json'),
      loadJson('data/book_covers.json'),
      loadJson('data/book_covers_pack.json')
    ])
      .then(([coreRes, freeRes, onlineRes, coversRes, packRes]) => {
        booksState.books = normalizeBooks(
          coreRes.status === 'fulfilled' ? coreRes.value : [],
          freeRes.status === 'fulfilled' ? freeRes.value : []
        );
        booksState.onlineSources = onlineRes.status === 'fulfilled' && Array.isArray(onlineRes.value) ? onlineRes.value : [];
        booksState.coverFiles = coversRes.status === 'fulfilled' && coversRes.value ? coversRes.value : {};
        booksState.coverPack = packRes.status === 'fulfilled' && packRes.value ? packRes.value : {};
      })
      .catch(err => { booksState.error = err?.message || 'Could not load books'; })
      .finally(() => { booksState.loading = false; rerender(); });
  }

  document.querySelector('#book-search')?.addEventListener('input', e => {
    booksState.search = e.target.value;
    rerender();
    const el = document.querySelector('#book-search');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });

  document.querySelectorAll('[data-book-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextTab = btn.dataset.bookTab === 'free' ? 'free' : 'premium';
      if (booksState.tab === nextTab) return;
      booksState.tab = nextTab;
      booksState.category = 'all';
      rerender();
    });
  });

  document.querySelectorAll('[data-book-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      booksState.category = btn.dataset.bookCat;
      rerender();
    });
  });

  document.querySelectorAll('[data-book-kyat-buy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (booksState.buyingId) return;
      const bookId = btn.dataset.bookKyatBuy;
      const book = (booksState.books || []).find(b => b.id === bookId);
      if (!book) return;
      const price = Number(book.priceKyat || 0);
      const t = (mm, en) => (english ? en : mm);
      if (navigator.onLine === false) {
        booksState.error = t('ကျပ်ငွေဖြင့် ဝယ်ယူရန် အင်တာနက်ချိတ်ပေးပါ။', 'Connect to the internet to buy with your Kyat balance.');
        rerender();
        return;
      }
      booksState.buyingId = book.id;
      booksState.error = '';
      rerender();
      try {
        const result = await offlineWalletAction('purchaseBook', { bookId: book.id, price });
        if (!result?.claimCode) throw new Error('NETWORK_REQUIRED');
        saveOwnedBook(book.id, result.claimCode);
        if (result.charged > 0) {
          const fmtPriceMm = `${Number(result.charged).toLocaleString('en-US')} ကျပ်`;
          const fmtPriceEn = `MMK ${Number(result.charged).toLocaleString('en-US')}`;
          recordLocalBillingNotification({
            type: 'purchase',
            titleMm: `စာအုပ်ဝယ်ယူပြီးပါပြီ · ${book.title}`,
            titleEn: `Book Purchased · ${book.titleEn || book.title}`,
            bodyMm: `လက်ကျန်ကျပ်ငွေမှ ${fmtPriceMm} နုတ်ယူပြီးပါပြီ။`,
            bodyEn: `Deducted ${fmtPriceEn} from your Kyat balance.`,
            actionTab: 'books',
            dedupeKey: `book:${book.id}:${result.claimCode}`,
          });
        }
        booksState.buyingId = '';
        rerender();
        window.location.href = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(`kbook_${result.claimCode}`)}`;
      } catch (err) {
        booksState.buyingId = '';
        if (err?.message === 'INSUFFICIENT_FUNDS') {
          rerender();
          window.location.href = telegramBookUrl(book, isBankVaultActive(wallet));
          return;
        }
        booksState.error = err?.message === 'PRICE_CHANGED'
          ? t('စာအုပ်ဈေးနှုန်း ပြောင်းလဲသွားပါသည်။ စာမျက်နှာပြန်ဖွင့်ပေးပါ။', 'Book price changed. Please reload.')
          : t('ကျပ်ငွေစနစ် ချိတ်မရသေးပါ။ အင်တာနက်စစ်ပြီး ထပ်စမ်းပါ။', 'Could not connect to wallet server. Check your internet and try again.');
        rerender();
      }
    });
  });
}
