const byId = id => document.getElementById(id);
const grid = byId('grid');
const status = byId('status');
const question = byId('question');
const answer = byId('ai-answer');
const retry = byId('retry');
const readSelected = byId('read-selected');
const shuffleButton = byId('reset');
const yatraSubmit = byId('yatra-submit');
const limits = {one: 1, three: 3, twelve: 12, question: 1, yatra: 1, ...tarotCalendarModes};
const positions = ['အတိတ်', 'လက်ရှိ', 'ရှေ့ဆက်စဉ်းစားရန်'];
let mode = 'one';
let calendarPeriod = null;
let drawn = [];
let requestId = 0;
let shuffleTimer;
let responseTimer;
let shuffling = false;
const planButton = byId('plan-cta');
const tarotParams = new URLSearchParams(location.search);
const appTarot = tarotParams.get('offline') === '1';
// Card drawing is free. Every reading (calendar, spreads, question and yatra)
// needs the Tarot ပညာရှင်အဆင့် plan, which the host app checks before we show it.
const embeddedTarot = Boolean(window.parent) && window.parent !== window;
const hostedTarot = /^(http:|https:)$/.test(location.protocol);
const planRequiredMessage = 'ကတ်ဆွဲခြင်းကို အခမဲ့ အသုံးပြုနိုင်ပါတယ်။ အဟောဖတ်ရန် တားရော့ ပညာရှင်အဆင့် Plan လိုအပ်ပါတယ်ခင်ဗျာ။';
let premiumTarot = tarotParams.get('premium') === '1';
let pendingAccess = false;

function updateReadingLabels() {
  const suffix = premiumTarot ? '' : ' · ပညာရှင်အဆင့်';
  readSelected.textContent = 'အဟောဖတ်ရန်' + suffix;
  if (yatraSubmit) yatraSubmit.textContent = 'ယတြာနှင့် အဆောင်ကတ် ကြည့်မည်' + suffix;
}
updateReadingLabels();

function setAccessPending(pending) {
  byId('result-home').disabled = pending;
  byId('selection-back').disabled = pending;
  retry.disabled = pending;
}

function show(page) {
  for (const id of ['menu', 'selection', 'result']) byId(id).hidden = id !== page;
  window.scrollTo(0, 0);
}

function cancelReading() {
  requestId++;
  pendingAccess = false;
  setAccessPending(false);
  if (planButton) planButton.hidden = true;
  clearTimeout(responseTimer);
}

function returnHome() {
  cancelReading();
  clearTimeout(shuffleTimer);
  shuffling = false;
  show('menu');
}

function updateSelection() {
  readSelected.hidden = mode === 'yatra' || shuffling || drawn.length !== limits[mode]
    || (mode === 'question' && !question.value.trim());
  if (mode === 'yatra') {
    grid.hidden = true;
    status.textContent = 'ပြဿနာကို ရေးပြီး ခလုတ်နှိပ်ပါ။';
    return;
  }
  const remaining = limits[mode] - drawn.length;
  const needsQuestion = mode === 'question' && !question.value.trim();
  grid.hidden = needsQuestion && !shuffling;
  if (shuffling) return;
  status.textContent = needsQuestion ? 'ကတ်မရွေးခင် မေးခွန်းရေးပါ။' : remaining
    ? `နောက်ထပ် ${remaining.toLocaleString('my')} ကတ် ရွေးပါ။`
    : 'ကတ်ရွေးပြီးပါပြီ။';
}

function position(index) {
  if (calendarPeriod) return calendarPeriod.segments[index].title;
  if (mode === 'three') return positions[index];
  if (mode === 'twelve') return `လ ${(index + 1).toLocaleString('my')}`;
  if (mode === 'question') return 'မေးခွန်းအတွက် ရွေးထားသောကတ်';
  if (mode === 'yatra') return 'အဆောင်တားရော့ကတ်';
  return 'ရွေးထားသောကတ်';
}

function cardPreview(id, index) {
  const [file, title] = deck[id];
  const figure = document.createElement('figure');
  const image = document.createElement('img');
  image.src = 'cards/' + file;
  image.alt = title;
  figure.setAttribute('aria-label', position(index) + ' · ' + title);
  figure.append(image);
  if (calendarPeriod) {
    const caption = document.createElement('figcaption');
    caption.textContent = position(index);
    figure.append(caption);
  }
  return figure;
}

function renderDeck() {
  const order = deck.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  grid.classList.add('wheel');
  grid.replaceChildren();
  const outerRing = document.createElement('div');
  outerRing.className = 'wheel-ring outer';
  const innerRing = document.createElement('div');
  innerRing.className = 'wheel-ring inner';
  const makeLogoImg = () => {
    const img = document.createElement('img');
    img.src = 'astrok_card_logo.png';
    img.alt = '';
    return img;
  };
  const center = document.createElement('div');
  center.className = 'wheel-center';
  center.setAttribute('aria-hidden', 'true');
  center.append(makeLogoImg());

  const outerCount = 48;
  const innerCount = order.length - outerCount;
  const wheelSize = Math.min(window.innerWidth * 0.94, 380);
  const outerRadius = Math.round(wheelSize * 0.415);
  const innerRadius = Math.round(wheelSize * 0.245);
  const buttons = [];

  order.forEach((id, index) => {
    const isOuter = index < outerCount;
    const ringIndex = isOuter ? index : index - outerCount;
    const totalInRing = isOuter ? outerCount : innerCount;
    const angle = (ringIndex / totalInRing) * 360;
    const radius = isOuter ? outerRadius : innerRadius;

    const button = document.createElement('button');
    button.className = 'back';
    button.type = 'button';
    button.append(makeLogoImg());
    button.style.transform = `translate(-50%, -50%) rotate(${angle}deg) translateY(-${radius}px)`;
    button.setAttribute('aria-label', `ကတ် ${(index + 1).toLocaleString('my')} ရွေးရန်`);
    button.onclick = () => {
      if (button.disabled || drawn.length >= limits[mode] || (mode === 'question' && !question.value.trim())) return;
      button.disabled = true;
      drawn.push(id);
      byId('picked').append(cardPreview(id, drawn.length - 1));
      if (drawn.length === limits[mode]) {
        for (const choice of buttons) choice.disabled = true;
      }
      updateSelection();
    };
    buttons.push(button);
    (isOuter ? outerRing : innerRing).append(button);
  });

  grid.append(outerRing, innerRing, center);
  updateSelection();
}

function shuffle() {
  if (shuffling) return;
  cancelReading();
  shuffling = true;
  readSelected.hidden = true;
  drawn = [];
  byId('picked').replaceChildren();
  grid.classList.remove('wheel');
  grid.replaceChildren();
  shuffleButton.disabled = true;
  grid.hidden = false;
  status.textContent = 'ကတ်များ မွှေနေပါသည်…';
  const stage = document.createElement('div');
  stage.className = 'shuffle-stage';
  stage.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 16; index++) {
    const card = document.createElement('span');
    card.className = 'shuffle-card';
    const logo = document.createElement('img');
    logo.src = 'astrok_card_logo.png';
    logo.alt = '';
    card.append(logo);
    card.style.setProperty('--side', index % 2 === 0 ? '-1' : '1');
    card.style.setProperty('--depth', String(index));
    card.style.setProperty('--delay', `${index * 46}ms`);
    stage.append(card);
  }
  grid.append(stage);
  shuffleTimer = setTimeout(() => {
    shuffling = false;
    shuffleButton.disabled = false;
    renderDeck();
  }, 3000);
}

function offlineReading(activeMode, cards, questionText) {
  return localTarotReading(activeMode, cards, questionText, calendarPeriod);
}

window.finishTarotReading = (id, message, ok, planRequired = false) => {
  if (id !== requestId) return;
  clearTimeout(responseTimer);
  answer.replaceChildren();
  let isOk = ok === true;
  let body = message;
  // A plan-required answer must never fall back to the free local reading.
  if (!isOk && !planRequired && !appTarot && ['one', 'three', 'twelve', 'question', 'yatra'].includes(mode)) {
    const fallback = offlineReading(mode, drawn, question.value.trim());
    if (fallback) {
      body = fallback;
      isOk = true;
    }
  }
  if (isOk && mode === 'yatra') {
    const yatra = tarotYatraResult(body, question.value.trim());
    if (yatra.cardId !== null) byId('result-cards').replaceChildren(cardPreview(yatra.cardId, 0));
    body = yatra.text;
  }
  if (!isOk) {
    answer.textContent = body;
  } else {
    const bold = /\*\*([^*\n]+)\*\*/g;
    let start = 0;
    for (const match of body.matchAll(bold)) {
      answer.append(document.createTextNode(body.slice(start, match.index)));
      const strong = document.createElement('strong');
      strong.textContent = match[1];
      answer.append(strong);
      start = match.index + match[0].length;
    }
    answer.append(document.createTextNode(body.slice(start)));
  }
  retry.hidden = isOk;
  if (planButton) planButton.hidden = isOk || !planRequired || !embeddedTarot;
};

function parentOrigin() {
  return hostedTarot ? location.origin : '*';
}

function requestReading() {
  if (pendingAccess || shuffling || drawn.length !== limits[mode] || ((mode === 'question' || mode === 'yatra') && !question.value.trim())) return;
  const id = ++requestId;
  retry.hidden = true;
  if (planButton) planButton.hidden = true;
  if (embeddedTarot) {
    // The host app owns the account/plan state. Ask it before showing any reading.
    pendingAccess = true;
    setAccessPending(true);
    answer.textContent = 'အဟောဖတ်ခွင့် စစ်နေပါတယ်ခင်ဗျာ…';
    responseTimer = setTimeout(() => {
      pendingAccess = false;
      setAccessPending(false);
      window.finishTarotReading(id, 'ချိတ်ဆက်မှု ကြာနေပါတယ်။ ဒီအဟောကိုပဲ ပြန်စမ်းနိုင်ပါတယ်ခင်ဗျာ။', false, true);
    }, 15000);
    window.parent.postMessage({ type: 'astrok-tarot-access', id }, parentOrigin());
    return;
  }
  if (hostedTarot) {
    window.finishTarotReading(id, 'AstroK Pro ထဲက တားရော့ကို ဖွင့်ပြီး ပြန်စမ်းပါခင်ဗျာ။', false, true);
    return;
  }
  deliverReading(id);
}

function deliverReading(id) {
  if (id !== requestId) return;
  const questionText = calendarPeriod ? '' : question.value.trim();
  if (appTarot || calendarPeriod) {
    let reading;
    try {
      reading = offlineReading(mode, drawn, questionText);
    } catch {
      reading = null;
    }
    window.finishTarotReading(id, reading || 'အဟော မရသေးပါ။ ပြန်စမ်းပေးပါခင်ဗျာ။', Boolean(reading));
    return;
  }
  const payloadObj = {
    mode, cards: drawn, question: (mode === 'question' || mode === 'yatra') ? question.value.trim() : ''
  };
  if (['one', 'three', 'twelve', 'question', 'yatra'].includes(mode) && typeof navigator !== 'undefined' && navigator.onLine === false) {
    const fallback = offlineReading(mode, drawn, questionText);
    if (fallback) {
      window.finishTarotReading(id, fallback, true);
      return;
    }
  }
  answer.textContent = mode === 'yatra'
    ? 'ပြဿနာနှင့် ကိုက်ညီသော တားရော့ယတြာနှင့် အဆောင်ကတ်ကို ရှာဖွေနေပါသည်…'
    : 'အဟော ရေးနေပါသည်…';
  clearTimeout(responseTimer);
  if (embeddedTarot) {
    responseTimer = setTimeout(() => {
      window.finishTarotReading(id, 'အဟော မရသေးပါ။', false);
    }, 15000);
    window.parent.postMessage({ type: 'astrok-tarot-reading', id, payload: payloadObj }, parentOrigin());
    return;
  }
  responseTimer = setTimeout(() => {
    window.finishTarotReading(id, 'အဟော မရသေးပါ။ ပြန်စမ်းနိုင်ပါတယ်။', false);
  }, 25000);
  const payload = encodeURIComponent(JSON.stringify(payloadObj));
  window.location.href = 'astrok-tarot://reading/' + id + '?payload=' + payload;
}

function fromHost(event) {
  return embeddedTarot && event.source === window.parent && (!hostedTarot || event.origin === location.origin);
}

window.addEventListener('message', event => {
  const data = event?.data;
  if (data?.type === 'astrok-tarot-access-result') {
    if (!fromHost(event) || data.id !== requestId || !pendingAccess) return;
    clearTimeout(responseTimer);
    pendingAccess = false;
    setAccessPending(false);
    premiumTarot = data.ok === true;
    updateReadingLabels();
    if (premiumTarot) deliverReading(data.id);
    else window.finishTarotReading(data.id, data.message || planRequiredMessage, false, true);
    return;
  }
  if (data && data.type === 'astrok-tarot-result' && typeof window.finishTarotReading === 'function') {
    if (embeddedTarot && !fromHost(event)) return;
    window.finishTarotReading(data.id, data.message || '', data.ok === true, data.planRequired === true);
  }
});

if (planButton) {
  planButton.onclick = () => {
    if (embeddedTarot) window.parent.postMessage({ type: 'astrok-tarot-plan' }, parentOrigin());
  };
}

for (const button of document.querySelectorAll('[data-mode]')) {
  button.onclick = () => {
    mode = button.dataset.mode;
    byId('mode-title').textContent = button.textContent;
    refreshCalendarPeriod();
    byId('question-box').hidden = mode !== 'question' && mode !== 'yatra';
    if (yatraSubmit) yatraSubmit.hidden = mode !== 'yatra';
    shuffleButton.hidden = mode === 'yatra';
    byId('picked').hidden = mode === 'yatra';
    byId('selection-back').textContent = mode === 'yatra' ? 'ပြဿနာအသစ်မေးရန်' : 'ကတ်အသစ်ရွေးရန်';
    const qLabel = document.querySelector('label[for="question"]');
    if (qLabel) qLabel.textContent = mode === 'yatra'
      ? 'ဇာတာရှင်၏ ပြဿနာ / အခက်အခဲကို ရေးပါ'
      : 'သိချင်တဲ့အကြောင်း';
    question.value = '';
    show('selection');
    if (mode === 'yatra') {
      cancelReading();
      clearTimeout(shuffleTimer);
      shuffling = false;
      drawn = [];
      grid.replaceChildren();
      updateSelection();
    } else {
      shuffle();
    }
  };
}
if (yatraSubmit) {
  yatraSubmit.onclick = () => {
    if (!question.value.trim()) {
      status.textContent = 'ပြဿနာကို အရင်ရေးပေးပါ။';
      question.focus();
      return;
    }
    drawn = [0];
    openReading();
  };
}
byId('menu-back').onclick = returnHome;
byId('result-home').onclick = returnHome;
byId('selection-back').onclick = () => {
  show('selection');
  if (mode === 'yatra') {
    cancelReading();
    updateSelection();
  } else {
    shuffle();
  }
};
shuffleButton.onclick = shuffle;
question.oninput = updateSelection;
retry.onclick = requestReading;
readSelected.onclick = openReading;
window.resumeTarotReading = () => {
  if (!byId('result').hidden) requestReading();
};
function refreshCalendarPeriod() {
  calendarPeriod = tarotCalendarPeriod(mode);
  const label = calendarPeriod ? tarotDateRangeLabel(calendarPeriod) : '';
  for (const id of ['selection-period', 'result-period']) {
    const element = byId(id);
    element.textContent = label;
    element.hidden = !calendarPeriod;
  }
}

function openReading() {
  if (shuffling || drawn.length !== limits[mode] || ((mode === 'question' || mode === 'yatra') && !question.value.trim())) return;
  refreshCalendarPeriod();
  byId('result-title').textContent = calendarPeriod ? byId('mode-title').textContent : 'တားရော့အဟော';
  const resultQuestion = byId('result-question');
  resultQuestion.textContent = (mode === 'question' || mode === 'yatra') ? question.value.trim() : '';
  resultQuestion.hidden = !resultQuestion.textContent;
  if (mode === 'yatra') {
    byId('result-cards').replaceChildren();
  } else {
    byId('result-cards').replaceChildren(...drawn.map(cardPreview));
  }
  show('result');
  requestReading();
}
