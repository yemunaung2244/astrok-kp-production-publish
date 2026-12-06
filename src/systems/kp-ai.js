import { authClient } from '../auth.js';
import { NATAL_CATEGORIES, natalReading } from '../kp-natal-readings.js';
import { kpEbookPDF } from '../kp-pdf.js';
import { escHtml } from './script-loader.js';
import './kp-ai.css';

const topics = NATAL_CATEGORIES.filter(([id]) =>
  ['wealth', 'property', 'education', 'marriage', 'foreignTravel', 'lifeSuccess'].includes(id));

let session;
export function resetKpAi() {
  session = null;
}

function chartSession(chart, user) {
  if (!session || session.chart !== chart || session.userId !== user?.id) {
    session = { chart, userId: user?.id, topic: 'wealth', consent: false, busy: '', answer: null, status: '', error: '' };
  }
  return session;
}

export function renderKpAi({ english, user, chart, header, canRead }) {
  const t = (mm, en) => english ? en : mm;
  const ai = chartSession(chart, user);
  const ready = user && canRead && chart;
  return `${header('AstroK Pro AI', false)}
    <main class="kp-ai">
      <header class="kp-ai-hero">
        <p>AstroK Pro</p>
        <h1>${t('KP ဇာတာ AI', 'KP Natal AI')}</h1>
        <p>${t('မူလဇာတာဖွဲ့ပြီး သိချင်တဲ့အကြောင်းကို ရွေးပါ။ အဟောကို PDF နဲ့ သိမ်းထားနိုင်ပါတယ်။', 'Calculate a natal chart, choose a reading topic, and save the reading as a PDF.')}</p>
      </header>
      <section class="kp-ai-card">
        <h2>${t('မူလဇာတာ', 'Natal chart')}</h2>
        ${chart ? `<p><strong>${escHtml(chart.profile.name)}</strong> · ${escHtml(chart.profile.day)}/${escHtml(chart.profile.month)}/${escHtml(chart.profile.year)} · ${escHtml(chart.profile.cityName)}</p>` : ''}
        <div class="kp-ai-actions">
          <button type="button" id="ai-chart">${chart ? t('ဇာတာအသစ်ဖွဲ့မယ်', 'Calculate another chart') : t('မူလဇာတာဖွဲ့မယ်', 'Calculate natal chart')}</button>
          ${chart ? `<button type="button" class="secondary" id="ai-view-chart">${t('ဇာတာကြည့်မယ်', 'View chart')}</button>` : ''}
        </div>
      </section>
      <section class="kp-ai-card">
        <h2>${t('AI အဟော', 'AI reading')}</h2>
        ${!user ? `<button type="button" data-entry-tab="profile">${t('အကောင့်ဝင်မယ်', 'Sign in')}</button>` :
          !canRead ? `<button type="button" data-kp-unlock="ai">${t('KP အဟောဖွင့်မယ်', 'Unlock KP readings')}</button>` :
          !chart ? `<p>${t('မူလဇာတာကို အရင်ဖွဲ့ပါ။', 'Calculate a natal chart first.')}</p>` : ''}
        ${ready ? `<form id="ai-reading-form">
          <label for="ai-topic">${t('သိချင်တဲ့အကြောင်း', 'Reading topic')}</label>
          <select id="ai-topic" ${ai.busy ? 'disabled' : ''}>${topics.map(([id, mm, en]) =>
            `<option value="${id}" ${ai.topic === id ? 'selected' : ''}>${escHtml(t(mm, en))}</option>`).join('')}</select>
          <label class="kp-ai-consent"><input id="ai-consent" type="checkbox" ${ai.consent ? 'checked' : ''} required>
            <span>${t('အဟောရေးဖို့ တွက်ချက်ပြီးသား KP အချက်အလက်တွေကို Google Gemini ဆီ ပို့တာကို သဘောတူပါတယ်။ အမည်၊ မွေးရက်၊ မွေးချိန်နဲ့ မွေးနေရာကို ဒီတောင်းဆိုမှုမှာ မပို့ပါ။', 'I agree to send the derived KP chart data to Google Gemini for this reading. This request omits the name, birth date, birth time, and birthplace.')}</span>
          </label>
          <button type="submit" ${ai.busy ? 'disabled' : ''}>${ai.busy === 'reading' ? t('ရေးနေပါတယ်…', 'Writing…') : t('AI အဟောထုတ်မယ်', 'Generate AI reading')}</button>
        </form>` : ''}
        ${ready && ai.answer ? `<article class="kp-ai-answer">
          <h3>${escHtml(ai.answer.title)}</h3>
          <div>${escHtml(ai.answer.text)}</div>
          <div class="kp-ai-actions">
            <button type="button" id="ai-pdf" ${ai.busy ? 'disabled' : ''}>${ai.busy === 'pdf' ? t('PDF ထုတ်နေပါတယ်…', 'Creating PDF…') : t('ဟောစာတမ်း PDF သိမ်းမယ်', 'Save reading as PDF')}</button>
            <button type="button" id="ai-report" class="secondary" ${ai.busy || ai.answer.reported ? 'disabled' : ''}>${ai.answer.reported ? t('တိုင်ကြားပြီးပါပြီ', 'Reported') : t('ဒီအဟောကို တိုင်ကြားမယ်', 'Report this reading')}</button>
          </div>
        </article>` : ''}
        <p role="status">${escHtml(ai.status)}</p>
        ${ai.error ? `<p class="form-error" role="alert">${escHtml(ai.error)}</p>` : ''}
      </section>
    </main>`;
}

function readingEvidence(chart, topic, english) {
  const reading = natalReading(chart, topic, english);
  const lords = ({ signLord, starLord, subLord }) => ({ signLord, starLord, subLord });
  return {
    cusps: chart.cusps.map(cusp => ({ house: cusp.number, ...lords(cusp.lords) })),
    planets: chart.planets.map(planet => ({ name: planet.name, house: planet.house, ...lords(planet.lords) })),
    sections: reading.sections.map(section => ({
      label: english ? section.en : section.mm,
      evidence: String(section.analysisNarrative || section.analysis || '').slice(0, 750),
      interpretation: String(section.prediction || '').slice(0, 450)
    }))
  };
}

export function bindKpAi({ english, user, chart, render, navigate, startChart, unlock, canRead, canExport }) {
  const t = (mm, en) => english ? en : mm;
  const ai = chartSession(chart, user);
  const update = () => {
    if (session === ai && location.hash === '#ai') render();
  };
  async function act(kind, work, errorMessage) {
    if (ai.busy) return;
    ai.busy = kind;
    ai.status = '';
    ai.error = '';
    update();
    try {
      await work();
    } catch {
      ai.error = errorMessage;
    } finally {
      ai.busy = '';
      update();
    }
  }

  document.querySelector('#ai-chart')?.addEventListener('click', startChart);
  document.querySelector('#ai-view-chart')?.addEventListener('click', () => navigate('result'));
  if (!chart || !user || !canRead) return;
  document.querySelector('#ai-topic')?.addEventListener('change', event => { ai.topic = event.target.value; });
  document.querySelector('#ai-consent')?.addEventListener('change', event => { ai.consent = event.target.checked; });
  document.querySelector('#ai-reading-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const topic = topics.find(([id]) => id === ai.topic);
    if (!topic || !ai.consent) return;
    void act('reading', async () => {
      const { data, error } = await authClient.functions.invoke('kp-natal-ai', { body: {
        language: english ? 'en' : 'my', topic: topic[0], context: readingEvidence(chart, topic[0], english)
      } });
      if (error || !data?.id || !data?.answer || !data?.receipt) throw new Error('AI response unavailable');
      ai.answer = { id: data.id, receipt: data.receipt, title: t(topic[1], topic[2]), text: data.answer, english };
    }, t('AI အဟော မရသေးပါ။ ခဏနေ ပြန်စမ်းပေးပါ။', 'The AI reading is unavailable. Please try again shortly.'));
  });
  document.querySelector('#ai-report')?.addEventListener('click', () => {
    const answer = ai.answer;
    void act('report', async () => {
      const { error } = await authClient.functions.invoke('kp-natal-ai', { body: {
        action: 'report', readingId: answer.id, answer: answer.text, receipt: answer.receipt
      } });
      if (error) throw error;
      answer.reported = true;
    }, t('တိုင်ကြားချက် ပို့လို့မရသေးပါ။ ထပ်စမ်းပေးပါ။', 'The report could not be sent. Please try again.'));
  });
  document.querySelector('#ai-pdf')?.addEventListener('click', () => {
    if (!canExport) return unlock('ebook');
    const answer = ai.answer;
    void act('pdf', async () => {
      const pdf = await kpEbookPDF(chart, {
        english: answer.english, author: 'AstroK Pro AI', readingTitle: answer.title,
        selectedSections: [{ title: answer.title, body: answer.text }]
      });
      if (session !== ai) return;
      const url = URL.createObjectURL(pdf);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'AstroK-Pro-KP-AI.pdf';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      ai.status = t('ဟောစာတမ်း PDF ထုတ်ပြီးပါပြီ။', 'Your PDF is ready.');
    }, t('PDF ထုတ်လို့မရသေးပါ။ ထပ်စမ်းပေးပါ။', 'The PDF could not be created. Please try again.'));
  });
}
