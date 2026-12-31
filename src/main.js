import './community.css';
import {shareChart,community} from './community.js';
import { chargeReading, usageError } from './offline/paid-usage.js';
import { bindOfflineWallet, initOfflineWalletConnection, kyatKeyFromInput, redeemOfflineKyatKey, renderOfflineTopUp, showOfflineKyatKeyResult } from './offline/wallet-ui.js';
import './style.css';
import { offlineEdition, offlinePlanPanel, setOfflineKeyBusy, refreshPurchasedPlans, showOfflineKeyResult, dismissOfflineKeyResult } from './offline/ui.js';
import './systems/systems.css';
import './kp-ios-ui.css';
import { planCards } from './kp-plan-ui.js';
import { calculate, SIGN_MM, normalize, LORDS, transitLongitudeAt, lordsFor } from './kp-core.js';
import { CHART_STYLES, CHART_THEMES, renderKPChart, renderKPOverlayChart } from './chart-renderers.js';
import { rulingItems, planetSignifications, houseSignifications, METHODS, methodSignifications, aspectRows, fortuna } from './kp-analysis.js';
import { TIMING_BODIES, currentTimingLords, findNextTiming } from './kp-timing.js';
import { dashaTimeline } from './kp-dasha.js';
import { FAVORITE_CITIES, displayCity, searchCities, loadCityCatalog, offsetForCity } from './city-catalog.js';
import { SIGN_EN, planetLabel, degreeLabel, houseLabel, rulingLabel, methodLabel, relationLabel, aspectTargetLabel, errorLabel } from './locale.js';
import { NATAL_CATEGORIES, natalReading, formatReadingPeriod } from './kp-natal-readings.js';
import { iosCareerFocusedTiming } from './kp-ios-career-timing.js';
import { iosForeignTravelTiming } from './kp-ios-foreign-timing.js';
import { iosForeignTravelReading } from './kp-ios-foreign-reading.js';
import { RECTIFICATION_EVENTS, RECTIFICATION_APPEARANCE, rectifyBirthTime, rectificationLordName } from './kp-rectification.js';
import { horaryReading } from './kp-horary-readings.js';
import { tspReading } from './kp-tsp-reading.js';
import { hasKPAccess, verifyKPKey, restoreKPAccess, clearKPAccess, currentKPPlan, currentWallet } from './kp-access.js';
import { renderHomeScreen, bindHomeScreen, renderIOSFloatingTabBar } from './systems/home.js';
import { renderProfileScreen, bindProfileScreen, enterPasswordRecoveryMode, setAuthErrorBanner, loadCloudProfile, clearCachedProfile, syncProfileFromStorage, getSavedProfileName } from './systems/profile.js';
import { renderNotificationsScreen, bindNotificationsScreen, refreshUnreadNotifications, recordLocalBillingNotification } from './systems/notifications.js';
import { initFontScale } from './systems/font-size.js';
import { initAutoBackup } from './systems/auto-backup.js';
import { renderNumerologyScreen, bindNumerologyScreen } from './systems/numerology.js';
import { renderGypsyScreen, bindGypsyScreen } from './systems/gypsy.js';
import { renderTrisakkaScreen, bindTrisakkaScreen } from './systems/trisakka.js';
import { renderThawuthtiScreen, thawuthtiTier } from './systems/thawuthti.js';
import { renderMSannScreen, bindMSannScreen } from './systems/msann.js';
import { prepareUpdate, resumeUpdate } from './offline/android-update.js';
import { renderMuhuratScreen, bindMuhuratScreen, snapshotMuhurat, restoreMuhurat } from './systems/muhurat.js';
import { renderTarotScreen, bindTarotScreen } from './systems/tarot.js';
import { renderVargasScreen, bindVargasScreen } from './systems/vargas.js';
import { renderBooksScreen, bindBooksScreen } from './systems/books.js';
import { renderCoursesScreen, bindCoursesScreen } from './systems/courses.js';
import { renderGuideScreen, bindGuideScreen } from './systems/guide.js';
import { renderMultiSystemPlans, bindMultiSystemPlans, renderKyatTopUpScreen, bindKyatTopUpScreen, renderSystemPlansOnly, hasSystemPremiumAccess } from './systems/plans-wallet.js';
import { authClient, emailSignIn, emailSignUp, signOut, completeAuthCallbackFromUrl } from './auth.js';
import { kpEbookPDF, rectificationEbookPDF } from './kp-pdf.js';
import { exportChartTwo } from './chart-two-jpeg.js';
import { renderIOSChartTwo } from './chart-two.js';
import { renderIOSDashaTab, renderIOSRulingTab, renderIOSSignificatorTab, renderIOSMethodsTab, renderIOSAspectTab } from './ios-advanced-tabs.js';
import { chartKey, mergeKPCharts, fetchSavedKPCharts, writeSavedKPCharts } from './chart-sync.js';
import { isPlayStoreBuild, hasAndroidBridge, sharePdfViaAndroidBridge } from './systems/play-mode.js';

const STORAGE_KEY = 'astrok.kp.web.charts.v2';
const CHART_DISPLAY_KEY = 'astrok.kp.web.chart.display.v1';
function savedChartDisplay(){try{const value=JSON.parse(localStorage.getItem(CHART_DISPLAY_KEY)||'{}');return{style:CHART_STYLES.includes(value.style)?value.style:CHART_STYLES[0],theme:CHART_THEMES.includes(value.theme)?value.theme:'Classic',layer:value.layer==='overlay'?'overlay':'natal',house:Number.isInteger(value.house)&&value.house>=1&&value.house<=12?value.house:1};}catch{return{style:CHART_STYLES[0],theme:'Classic',layer:'natal',house:1};}}
const today = new Date();
const pad = value => String(value).padStart(2, '0');
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cities=FAVORITE_CITIES;
const resultTabs = [
  ['chart','ဇာတာ ၁','Chart 1'],['chartData','ဇာတာ ၂','Chart 2'],['planets','ဂြိုဟ်','Planets'],['cusps','ဘာဝ','Cusps'],['dasha','ဒသာ','Dasha'],
  ['ruling','စိုးမိုးဂြိုဟ်','Ruling'],['planetSig','ဂြိုဟ်အကျိုးဆောင်','Planet Sig.'],
  ['houseSig','ဘာဝအကျိုးဆောင်','House Sig.'],['methods','နည်းစနစ်များ','Methods'],
  ['eastAspect','ဂြိုဟ်မြင် (အရှေ့)','Aspects East'],['westAspect','ဂြိုဟ်မြင် (အနောက်)','Aspects West'],
  ['misc','ကံလဂ်','Fortuna']
];
const supplementalQuestions = [
  ['အိမ်ရာနှင့် နေထိုင်မှု','Housing and living','ပျက်သွားတဲ့ လျှပ်စစ်မီး ဘယ်အချိန်ပြန်လာမလဲ?','When will the electricity come back after the outage?'],
  ['ဒစ်ဂျစ်တယ်နည်းပညာ','Digital technology','Google Play Developer အကောင့်အသစ်သို့ လွှဲထားတဲ့ App ဘယ်တော့ ပြီးမြောက်မလဲ?','When will my app transfer to the new Google Play developer account complete?'],
  ['မိသားစုနှင့် ဆက်ဆံရေး','Family and relationships','ပြတ်သွားတဲ့ ရည်းစားဟောင်းနဲ့ပြန်အဆင်ပြေမလား?','Will I reconcile with my former partner?'],
  ['မိသားစုနှင့် ဆက်ဆံရေး','Family and relationships','သူမ ကျွန်တော့်ကိုချစ်ခဲ့ဖူးလား?','Did she ever love me?'],
  ['ငွေကြေး','Finance','ချေးပေးထားတဲ့အကြွေး ပြန်ရနိုင်မလား၊ ဘယ်တော့ပြန်ရနိုင်မလဲ?','Will the money I lent be repaid, and when?'],
  ['ပစ္စည်းအရောင်းအဝယ်','Asset sales','မိမိတိုက်ခန်း အရောင်းထွက်မလား၊ ဘယ်တော့ရောင်းထွက်မလဲ?','Will my apartment sell, and when will the sale complete?'],
  ['ပစ္စည်းအရောင်းအဝယ်','Asset sales','မိမိဆိုင်ကယ် အရောင်းထွက်မလား၊ ဘယ်တော့ရောင်းထွက်မလဲ?','Will my motorcycle sell, and when?'],
  ['ပစ္စည်းအရောင်းအဝယ်','Asset sales','မိမိကား အရောင်းထွက်မလား၊ ဘယ်တော့ရောင်းထွက်မလဲ?','Will my car sell, and when?'],
  ['ကျန်းမာရေး','Health','ပါးစပ်ကင်ဆာဖြစ်နိုင်လား?','Could this be mouth cancer?']
].map(([groupMm,groupEn,titleMm,titleEn])=>({groupMm,groupEn,titleMm,titleEn}));

function standardProfile(){return{name:'',question:'',year:String(today.getFullYear()),month:String(today.getMonth()+1),day:String(today.getDate()),hour:String(today.getHours()),min:String(today.getMinutes()),sec:'0',lat:'16.8409',lon:'96.1735',tz:'6.5',cityName:'Yangon, Myanmar',ayanamsaIndex:0,horaryNumber:'1',horaryNumberSystem:249,isHorary:false,isTSPHorary:false};}
function localCharts(){try{const v=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');return Array.isArray(v)?v:[];}catch{return[];}}
const accountChartsKey=userId=>`${STORAGE_KEY}.user.${userId}`;
const deletedChartsKey=userId=>`${STORAGE_KEY}.deleted.${userId}`;
function storedArray(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch{return[];}}
function deletedCharts(userId){return storedArray(deletedChartsKey(userId));}
let chartSyncQueue=Promise.resolve();
function queueChartSync(userId){
  chartSyncQueue=chartSyncQueue.catch(()=>{}).then(async()=>{
    if(account.user?.id!==userId)return;
    const remote=await fetchSavedKPCharts(userId);
    if(account.user?.id!==userId)return;
    const deleted=deletedCharts(userId);
    const local=storedArray(accountChartsKey(userId));
    const merged=mergeKPCharts(local,remote,deleted);
    if(JSON.stringify(merged)!==JSON.stringify(remote))await writeSavedKPCharts(userId,merged);
    if(account.user?.id!==userId)return;
    localStorage.setItem(accountChartsKey(userId),JSON.stringify(merged));
    state.saved=merged;
    if(state.screen==='saved')render();
  }).catch(error=>{
    if(account.user?.id===userId){account.notice=title('ဇာတာ Cloud Sync မအောင်မြင်သေးပါ။ ပြန်ဝင်သည့်အခါ ထပ်စမ်းပါမည်။','Chart cloud sync failed. It will retry on your next sign-in.');if(account.open)render();}
    console.warn('KP chart sync failed',error);
  });
  return chartSyncQueue;
}
function persistSavedCharts(){
  const userId=account.user?.id;
  localStorage.setItem(userId?accountChartsKey(userId):STORAGE_KEY,JSON.stringify(state.saved));
  if(userId)void queueChartSync(userId);
}
function restoreAccountCharts(userId){
  const accountLocal=storedArray(accountChartsKey(userId));
  const guest=localCharts();
  state.saved=mergeKPCharts(accountLocal,guest,deletedCharts(userId));
  localStorage.setItem(accountChartsKey(userId),JSON.stringify(state.saved));
  if(guest.length)localStorage.removeItem(STORAGE_KEY);
  void queueChartSync(userId);
}
const state={desktopDashaSelection:null,screen:'entry',mode:'natal',english:localStorage.getItem('astrok.kp.web.lang')==='en',draft:standardProfile(),result:null,resultTab:'chart',readingCategory:null,horaryResult:null,horaryBusy:false,horaryError:'',horaryRequest:0,ebookBusy:false,ebookError:'',ebookColor:localStorage.getItem('astrok.kp.ebook.color')||'#5B1B77',ebookAuthorChoice:false,ebookUrl:null,ebookPages:[],ebookBlob:null,ebookNotice:'',rectEvents:[{type:'marriage',date:''},{type:'firstJob',date:''}],rectRange:15,rectAppearance:{height:'unknown',build:'unknown',complexion:'unknown',face:'unknown',eyes:'unknown'},rectResult:null,rectBusy:false,rectProgress:'',rectError:'',chartDisplay:savedChartDisplay(),transitResult:null,transitDate:'',transitTime:'',transitError:'',transitRequest:0,moonRows:[],timingBody:'လဂ်',timingLords:null,timingResult:null,timingError:'',timingSearching:false,selectedMethod:'fourStep',saved:localCharts(),questions:[],questionSearch:'',customTSPQuestion:'',selectedQuestion:'အလုပ်ရမလား၊ ဘယ်တော့လဲ?',cityQuery:'',cityLoading:false,cityError:'',unlockOpen:false,unlockBusy:false,unlockError:'',unlockTarget:'',kpAuthorized:false};
const app=document.querySelector('#app');
const account={user:null,open:false,mode:'login',busy:false,error:'',notice:''};
let channelInviteOpen=false;
const kpAccessActive=()=>state.kpAuthorized&&hasKPAccess();
const degreeText=value=>degreeLabel(value,state.english);
const pn=value=>safe(planetLabel(value,state.english));
const hn=value=>safe(houseLabel(value,state.english));

async function loadQuestions(){
  try{
    const response=await fetch(`${import.meta.env?.BASE_URL || './'}horary_questions.bilingual.json`);if(!response.ok)throw new Error('Question data unavailable');
    const items=await response.json();
    supplementalQuestions.forEach(question=>{if(!items.some(q=>q.titleMm===question.titleMm))items.push(question);});state.questions=items;
  }catch{state.questions=supplementalQuestions;}
}
const title=(mm,en)=>state.english?en:mm;
const questionTitle=mm=>{const row=state.questions.find(q=>q.titleMm===mm||q.titleEn===mm);return state.english?(row?.titleEn||mm):(row?.titleMm||mm);};
function icon(name){const p={back:'<path d="M15 18l-6-6 6-6"/><path d="M9 12h10"/>',lock:'<path d="M7 10V7a5 5 0 0110 0v3"/><rect x=4 y=10 width=16 height=12 rx=2.5/><circle cx="12" cy="15" r="1"/><path d="M12 16v2"/>',doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 12h6M9 16h6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>',location:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1116 0z"/><circle cx="12" cy="10" r="2.5"/>',chevron:'<path d="M9 18l6-6-6-6"/>',book:'<path d="M4 5a3 3 0 013-3h5v18H7a3 3 0 00-3 3zM20 5a3 3 0 00-3-3h-5v18h5a3 3 0 013 3z"/>'};return`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${p[name]||''}</svg>`;}
function navigate(screen,push=true){if(state.screen===screen)return;state.screen=screen;if(push)history.pushState({screen},'',`#${screen}`);render();}
function goBack(){if(!history.state?.resumed&&history.state?.screen&&history.state.screen!=='home')history.back();else{state.screen='home';history.replaceState({screen:'home'},'','#home');render();}}
function canApplyWebUpdate() {
  return prepareUpdate(state,snapshotMuhurat);
}
window.__astrokCanApplyWebUpdate = canApplyWebUpdate;
if(typeof window!=='undefined'){window.__astrokGoBack=()=>{const triEbook=document.querySelector('#tri-ebook-preview[open]');if(triEbook){triEbook.close();return true;}if(offlineEdition&&dismissOfflineKeyResult())return true;if(state.screen!=='home'){goBack();return true;}return false;};}
window.addEventListener('popstate',event=>{state.screen=event.state?.screen||'home';render();});
function appHeader(subtitle='',back=true){return`<header class="ios-header">${back?`<button class="round-button" data-back>${icon('back')}</button>`:'<span></span>'}<div class="header-title"><strong><img class="header-brand-mark" src="${import.meta.env?.BASE_URL || './'}icons/astrok-pro-mark-192.png" alt="">AstroK Pro</strong>${subtitle?`<small>${safe(subtitle)}</small>`:''}</div>${offlineEdition?`<button type="button" class="account-header-button" data-entry-tab="key">Key</button>`:`<button type="button" class="account-header-button" id="account-button" aria-label="${title('အကောင့်','Account')}">${account.user?safe((account.user.email||'A').slice(0,1).toUpperCase()) :title('ဝင်ရန်','Log in')}</button>`}</header>`;}
function accountDialog(){return`<div class="account-backdrop"><section class="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-heading"><button type="button" class="account-close" id="account-close" aria-label="${title('ပိတ်ရန်','Close')}">×</button>${account.user?`<h2 id="account-heading">${title('ကျွန်ုပ်၏အကောင့်','My account')}</h2><p class="account-email">${safe(account.user.email||'')}</p><p>${kpAccessActive()?title('KP Plan ကို ဤအကောင့်နှင့် ချိတ်ထားပြီးပါပြီ။','Your KP plan is linked to this account.'):title('KP Plan Key ထည့်ပြီး ဤအကောင့်နှင့် ချိတ်နိုင်ပါသည်။','Enter a KP plan key to link it to this account.')}</p><button type="button" class="account-submit" id="account-signout">${title('အကောင့်မှထွက်ရန်','Sign out')}</button>`:`<h2 id="account-heading">${title(account.mode==='login'?'အကောင့်ဝင်ရန်':'အကောင့်ဖွင့်ရန်',account.mode==='login'?'Log in':'Sign up')}</h2><p>${title('App ထဲက ဇာတာနှင့် Plan များပြန်ရရန် AstroK Pro App မှာ အသုံးပြုထားသော Email အကောင့်ဖြင့် ဝင်ပါ။','Sign in with the same AstroK Pro account used in the app to restore charts and plans.')}</p><div class="account-tabs"><button type="button" data-account-mode="login" class="${account.mode==='login'?'selected':''}">${title('ဝင်ရန်','Log in')}</button><button type="button" data-account-mode="signup" class="${account.mode==='signup'?'selected':''}">${title('အကောင့်ဖွင့်ရန်','Sign up')}</button></div><form id="account-form"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>${title('စကားဝှက်','Password')}<input name="password" type="password" autocomplete="${account.mode==='login'?'current-password':'new-password'}" minlength="6" required></label>${account.mode==='signup'?`<label>${title('စကားဝှက် ထပ်ရိုက်ရန်','Confirm password')}<input name="confirm" type="password" autocomplete="new-password" minlength="6" required></label>`:''}<button type="submit" class="account-submit" ${account.busy?'disabled':''}>${account.busy?title('လုပ်ဆောင်နေပါသည်…','Please wait…'):title(account.mode==='login'?'ဝင်ရန်':'အကောင့်ဖွင့်ရန်',account.mode==='login'?'Log in':'Sign up')}</button></form>`}${account.error?`<p class="form-error" role="alert">${safe(account.error)}</p>`:''}${account.notice?`<p class="account-notice" role="status">${safe(account.notice)}</p>`:''}</section></div>`;}
function channelInviteDialog(){return `<div class="channel-invite-backdrop" id="channel-invite-backdrop"><section class="channel-invite-dialog" role="dialog" aria-modal="true" aria-labelledby="channel-invite-heading" aria-describedby="channel-invite-message"><button type="button" class="channel-invite-close" id="channel-invite-close" aria-label="${title('ပိတ်ရန်','Close')}">×</button><div class="channel-invite-orbit" aria-hidden="true"><span>✦</span><span>☾</span><span>✧</span></div><div class="channel-invite-kicker">ASTROK PRO · KP ASTROLOGY</div><h2 id="channel-invite-heading">${title('KP နက္ခတ်ဗေဒင်ပညာ','KP Astrology')}</h2><p id="channel-invite-message">${title('KP နက္ခတ်ဗေဒင်ပညာနဲ့ပတ်သက်ပြီး ပိုမိုလေ့လာချင်ပါက ကျွန်တော့်ရဲ့ Channel ကို Join ပေးပါခင်ဗျာ','If you would like to learn more about KP astrology, please join my Telegram channel.')}</p><a class="channel-invite-link" href="https://t.me/sayahtunlinnAstroK718" target="_blank" rel="noopener noreferrer">${title('Telegram Channel ကို Join မည်','Join Telegram Channel')} <span aria-hidden="true">↗</span></a><button type="button" class="channel-invite-later" id="channel-invite-later">${title('နောက်မှ ကြည့်မည်','Maybe later')}</button></section></div>`;}
function field(name,label,value,attributes=''){return`<label class="ios-field"><span>${safe(label)}</span><input name="${name}" value="${safe(value)}" ${attributes}></label>`;}
function lockedFeature(target,label){return`<section class="kp-locked-card"><div class="kp-locked-icon">${icon('lock')}</div><h2>${safe(label)}</h2><p>${title('KP Plan Key ဖြင့် ဖွင့်နိုင်ပါသည်။','Unlock with a KP plan key.')}</p><button type="button" data-kp-unlock="${target}">${icon('lock')}${title('Key ထည့်ရန်','Enter key')}</button></section>`;}
function openKPUnlock(target){state.unlockTarget=target;state.unlockError='';if(!offlineEdition&&!account.user){account.open=true;account.notice=title('Key ထည့်ရန် အကောင့်ဝင်ပါ။','Log in before entering a key.');render();return;}state.unlockOpen=true;render();document.querySelector('#kp-key')?.focus();}
function unlockDialog(){if(offlineEdition)return `<div class="kp-unlock-backdrop"><section class="kp-unlock-dialog" role="dialog" aria-modal="true" aria-label="Plan Key"><button type="button" id="kp-unlock-close" class="kp-unlock-close" aria-label="Close">×</button>${offlinePlanPanel(state.english, state.unlockError, state.unlockBusy, currentWallet())}</section></div>`;return`<div class="kp-unlock-backdrop" role="presentation"><section class="kp-unlock-dialog" role="dialog" aria-modal="true" aria-labelledby="kp-unlock-heading"><button type="button" class="kp-unlock-close" id="kp-unlock-close" aria-label="${title('ပိတ်ရန်','Close')}">×</button><div class="kp-locked-icon">${icon('lock')}</div><h2 id="kp-unlock-heading">${title('KP Plan Key ထည့်ရန်','Enter KP plan key')}</h2><p>${title('KP စနစ်အတွက် Plan Key ကို ထည့်ပါ။ Key ကို လက်ရှိဝင်ထားသော Email အကောင့်နှင့် ချိတ်မှတ်ထားပြီး နောက်တစ်ကြိမ်ထပ်ထည့်ရန် မလိုပါ။','Enter a KP plan key. It will be linked to this email account and remembered across devices.')}</p><form id="kp-unlock-form"><label>${title('KP Plan Key','KP Plan Key')}<input id="kp-key" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>${state.unlockError?`<p class="form-error" role="alert">${safe(state.unlockError)}</p>`:''}<button type="submit" ${state.unlockBusy?'disabled':''}>${state.unlockBusy?title('စစ်ဆေးနေပါသည်…','Checking…'):title('Key စစ်ပြီး ဖွင့်ရန်','Verify key and unlock')}</button></form>${isPlayStoreBuild?'':`<a class="kp-unlock-telegram" href="https://t.me/htoomyatastro2635" target="_blank" rel="noopener noreferrer">${title('KP Plan ဝယ်ယူရန် Telegram မှ ဆက်သွယ်မည်','Contact on Telegram to buy a KP plan')}</a>`}</section></div>`;}
function decorateResultTables(){document.querySelectorAll('.result-body .table-scroll table').forEach(table=>{const labels=[...table.querySelectorAll('thead th')].map(cell=>cell.textContent.trim());table.querySelectorAll('tbody tr').forEach(row=>{[...row.children].forEach((cell,index)=>{if(cell.tagName==='TD'&&labels[index])cell.dataset.label=labels[index];});});});}
function clearEbook(){
  if(state.ebookUrl)URL.revokeObjectURL(state.ebookUrl);
  for(const url of state.ebookPages||[])URL.revokeObjectURL(url);
  state.ebookUrl=null;state.ebookPages=[];state.ebookBlob=null;state.ebookKind=null;state.ebookReadingId=null;
}
function ebookCard(){
  const isRect=state.readingCategory==='birthRectification',isHorary=state.result?.profile.isHorary, premium=currentKPPlan()==='premium';
  return `<section class="ios-ebook-card" aria-label="${title('Ebook ဟောစာတမ်း','Ebook report')}"><h3>${isRect?title('မွေးချိန်မှန်ရှာဖွေခြင်း Ebook','Birth Time Rectification Ebook'):title(isHorary?'KP ဟူးရားဇာတာ ဟောစာတမ်း Ebook':'KP မူလဇာတာ ဟောစာတမ်း Ebook',isHorary?'KP Horary Ebook Report':'KP Natal Ebook Report')}</h3><p>${isRect?title('မွေးချိန်မှန်ရှာဖွေသုံးသပ်ချက်နှင့် အနှစ်ချုပ် ပါဝင်ပါမယ်။','Includes the birth-time analysis and conclusion.'):title('ဇာတာပုံ၊ ဂြိုဟ်ဇယား၊ ဘာဝဇယားနဲ့ အဟောအပြည့်အစုံ ပါဝင်ပါမယ်။','The report includes the chart, planet and cusp tables, and the complete reading.')}</p><label class="ios-ebook-color"><span>🎨 ${title('စာအုပ်အဖုံးအရောင်','Ebook cover color')}</span><input id="ebook-cover-color" type="color" value="${safe(state.ebookColor)}" aria-label="${title('စာအုပ်အဖုံးအရောင်','Ebook cover color')}"></label>${state.ebookUrl&&state.ebookKind!=='Individual'?`<button type="button" id="ebook-read" class="ios-ebook-action">▤ &nbsp;${title('Ebook ဖတ်ရန်','Read Ebook')}</button><button type="button" id="ebook-share" class="ios-ebook-action">⇧ &nbsp;${title('Ebook သိမ်းရန် / မျှဝေရန်','Save or Share Ebook')}</button>`:`<button type="button" id="ebook-create" class="ios-ebook-action" ${state.ebookBusy||(isRect&&!state.rectResult)?'disabled':''}>${premium?'▣':'🔒'} &nbsp;${isRect?title('မွေးချိန်မှန်ရှာဖွေခြင်း Ebook ထုတ်ရန်','Export Rectification Ebook'):title(isHorary?'ဟူးရားဇာတာ ဟောစာတမ်းထုတ်ရန်':'မူလဇာတာ ဟောစာတမ်းထုတ်ရန်',isHorary?'Export Horary Ebook':'Export Natal Ebook')}</button>`}${state.ebookError?`<p class="form-error" role="alert">${safe(state.ebookError)}</p>`:''}</section>`;
}
function chooseTrisakkaAuthor(onSelect) {
  state.ebookAuthorChoice = onSelect;
  render();
}

function ebookAuthorDialog(){const profileName=getSavedProfileName(account.user);return `<div class="ios-ebook-overlay" id="ebook-author-backdrop"><section class="ios-ebook-dialog" role="dialog" aria-modal="true" aria-labelledby="ebook-author-title"><h2 id="ebook-author-title">${title('စာအုပ်အဖုံးအမည် ရွေးချယ်ရန်','Choose the cover name')}</h2><p>${title('စာအုပ်အဖုံးမှာ ဖော်ပြလိုသောအမည်ကို ရွေးချယ်ပါ။ ကျပ်ငွေ နုတ်ယူမည် မဟုတ်ပါ။','Choose the name to show on the cover; no Kyat will be deducted.')}</p><button type="button" data-ebook-author="teacher">${title('ဆရာထွန်းလင်းအမည်','Saya Htun Linn')}</button><label class="ios-ebook-author-field">${title('မိမိအမည်','My name')}<input id="ebook-profile-name" value="${safe(profileName)}" placeholder="${title('အမည်ရေးပါ','Enter your name')}"></label><button type="button" data-ebook-author="profile">${title('မိမိ Profile အမည်','My profile name')}</button><button type="button" id="ebook-author-cancel">${title('မလုပ်တော့ပါ','Cancel')}</button></section></div>`;}
function ebookReader(){return `<section class="ios-ebook-reader" role="dialog" aria-modal="true" aria-label="${title('KP Ebook ဖတ်ရန်','Read KP Ebook')}"><header><button id="ebook-reader-close" type="button">${title('ပိတ်ရန်','Close')}</button><strong>${state.ebookKind==='Rectification'?title('မွေးချိန်မှန်ရှာဖွေခြင်း Ebook','Birth Time Rectification Ebook'):title(state.result.profile.isHorary?'KP ဟူးရားဇာတာ Ebook':'KP မူလဇာတာ Ebook',state.result.profile.isHorary?'KP Horary Ebook':'KP Natal Ebook')}</strong><button id="ebook-reader-share" type="button" aria-label="${title('သိမ်းရန် / မျှဝေရန်','Save or share')}">⇧</button></header><div class="ios-ebook-pages" aria-label="${title('Ebook စာမျက်နှာများ','Ebook pages')}">${(state.ebookPages||[]).map((url,index)=>`<img src="${safe(url)}" alt="${title('စာမျက်နှာ','Page')} ${index+1}" loading="${index===0?'eager':'lazy'}" decoding="async">`).join('')}</div></section>`;}
async function createReadingEbook(author){
  if(!state.result||state.ebookBusy||currentKPPlan()!=='premium')return;
  state.ebookBusy=true;state.ebookError='';state.ebookAuthorChoice=false;render();
  try{
    let horary=state.horaryResult;const chart=state.result;
    if(chart.profile.isHorary&&!horary)horary=await calculateHoraryReport(chart,state.english);
    const isRect=state.readingCategory==='birthRectification';
    const readingId=state.ebookTargetReadingId||null;
    let pdf;
    if(isRect){
      if(!state.rectResult)throw new Error(title('မွေးချိန်စစ်ဆေးမှုကို အရင်တွက်ပါ။','Complete the birth-time comparison first.'));
      const displayed=document.querySelector('.rectification-results');
      const prediction=displayed?.querySelector('p')?.textContent||'';
      const analysis=[...displayed.querySelectorAll('p,.rectification-candidate')].slice(1).map(el=>el.matches('.rectification-candidate')?[...el.children].map(child=>child.textContent).join(' · '):el.textContent).join('\n\n');
      pdf=await rectificationEbookPDF(chart.profile,{analysis,prediction,english:state.english,coverColor:state.ebookColor});
    }else {
      const category=readingId&&NATAL_CATEGORIES.find(([id])=>id===state.readingCategory);
      const reading=category?natalReading(chart,category[0],state.english):null;
      const item=reading?.sections.find(section=>section.id===readingId);
      if(readingId&&!item)throw new Error(title('ရွေးထားသောအဟော မတွေ့ပါ။','Selected reading not found.'));
      const selectedSections=item?[{title:title(item.mm,item.en),body:[item.analysisNarrative||item.analysis||'',item.prediction||'',item.periods?.length?item.periods.map(period=>formatReadingPeriod(period,chart.profile,state.english)).join('\n'):''].filter(Boolean).join('\n\n')}]:null;
      pdf=await kpEbookPDF(chart,{english:state.english,horary,coverColor:state.ebookColor,author,selectedSections,readingTitle:item?title(item.mm,item.en):''});
    }
    if(state.result!==chart)return;
    clearEbook();
    state.ebookKind=isRect?'Rectification':chart.profile.isHorary?'Horary':readingId?'Individual':'Natal';state.ebookReadingId=readingId;
    state.ebookBlob=pdf;state.ebookUrl=URL.createObjectURL(pdf);
    state.ebookPages=pdf.previewPages.map(bytes=>URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'})));
    if(state.screen==='result'&&state.result===chart){
      navigate('ebookReader');
    }else state.ebookNotice=title('Ebook ထုတ်ပြီးပါပြီ။ App ထဲမှာ ဖတ်နိုင်သလို သိမ်းရန်/မျှဝေရန်လည်း နှိပ်နိုင်ပါသည်။','The Ebook is ready. Read it here or save and share it.');
  }catch(error){state.ebookError=errorLabel(error,state.english);}finally{state.ebookBusy=false;render();}
}
async function shareReadingEbook(){
  if(!state.ebookBlob)return;
  const profile=state.result?.profile||{},stem=String(profile.name||'AstroK').replace(/[\\/:*?"<>|]/g,'_').slice(0,60);
  const filename=state.ebookKind==='Rectification'?`Birth_Time_Rectification_${stem}.pdf`:`${stem}_KP_${state.ebookKind||'Natal'}_Report.pdf`;
  if(hasAndroidBridge()){await sharePdfViaAndroidBridge(state.ebookBlob,filename);return;}
  const file=new File([state.ebookBlob],filename,{type:'application/pdf'});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:filename});return;}catch(error){if(error?.name==='AbortError')return;}}
  const anchor=document.createElement('a');anchor.href=state.ebookUrl;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();
}
function homeScreen(){return renderHomeScreen({english:state.english,user:account.user,wallet:currentWallet(),base:import.meta.env?.BASE_URL || './'});}
function bindHome(){bindHomeScreen(render);document.querySelectorAll('[data-set-lang]').forEach(btn=>btn.addEventListener('click',()=>{state.english=btn.dataset.setLang==='en';localStorage.setItem('astrok.kp.web.lang',state.english?'en':'my');render();}));document.querySelectorAll('[data-open-system]').forEach(btn=>btn.addEventListener('click',()=>navigate(btn.dataset.openSystem)));}
const refreshWallet=async()=>{state.kpAuthorized=await restoreKPAccess();render();};
// The embedded calculator asks the parent for current verified access at each action.
// A directly opened copy (without this parent) exposes free calculation only.
window.astrokThawuthtiTier = caller => {
  const frame = state.screen === 'thawuthti' ? '.thawuthti-frame' :
    state.screen === 'msann' ? '.msann-lost-frame' : null;
  if (!frame || document.querySelector(frame)?.contentWindow !== caller) return 'free';
  return thawuthtiTier(currentWallet());
};

function vargasScreen(wallet){
  if(offlineEdition||hasSystemPremiumAccess(wallet,'vargas'))return renderVargasScreen(appHeader,state.english);
  const heading=title('ဝဂ္ဂစက်များ','Varga Charts');
  return `${appHeader(heading,true)}<main class="ak-sys-main">${renderSystemPlansOnly('vargas',state.english,wallet)}</main>`;
}
function bindVargas(wallet){
  if(offlineEdition||hasSystemPremiumAccess(wallet,'vargas'))bindVargasScreen(render,state.english);
  else bindMultiSystemPlans(render,refreshWallet);
}

function render(){if(state.screen==='thawuthti' && document.querySelector('.ios-app[data-screen="thawuthti"] .thawuthti-frame'))return;document.documentElement.lang=state.english?'en':'my';const base=import.meta.env?.BASE_URL || './';const w=currentWallet();const screens={home:homeScreen,
community:()=>appHeader('Community')+community(state.english),consultation:()=>`<iframe class="consultation-frame" title="${title('ဗေဒင်မေးရန်','Ask Saya Tun Lin')}" src="${base}consultation/index.html"></iframe>`,
wallet:()=>offlineEdition?renderOfflineTopUp(appHeader,state.english):renderKyatTopUpScreen(appHeader,state.english,w,base),profile:()=>renderProfileScreen({english:state.english,user:account.user,base}),notifications:()=>renderNotificationsScreen(appHeader,state.english,w),entry:entryScreen,plans:plansScreen,key:keyScreen,questions:questionScreen,saved:savedScreen,calculating:calculatingScreen,result:resultScreen,readings:readingsScreen,ebookReader:()=>'',location:locationScreen,numerology:()=>renderNumerologyScreen(appHeader,state.english),gypsy:()=>renderGypsyScreen(appHeader,state.english),trisakka:()=>renderTrisakkaScreen(appHeader,state.english,w),msann:()=>renderMSannScreen(state.english,w,account.user?.id ?? null),thawuthti:()=>renderThawuthtiScreen(appHeader,state.english,w,base),muhurat:()=>renderMuhuratScreen(appHeader,state.english),tarot:()=>renderTarotScreen(appHeader,state.english,base,w),'destiny-matrix':()=>`${appHeader('Destiny Matrix')}<iframe class="destiny-matrix-frame" title="Destiny Matrix" src="${base}destiny-matrix/index.html" sandbox="allow-scripts allow-forms allow-downloads allow-modals"></iframe>`,vargas:()=>vargasScreen(w),books:()=>renderBooksScreen(appHeader,state.english,w),courses:()=>renderCoursesScreen(appHeader,state.english,w),guide:()=>renderGuideScreen(appHeader,state.english)};const bottomNav=['home','plans','consultation','community','key','guide','profile','entry'].includes(state.screen)?renderIOSFloatingTabBar(state.screen,state.english):'';app.innerHTML=`<div class="web-stage"><div class="ios-app screen-enter" data-screen="${state.screen}">${(screens[state.screen]||homeScreen)()}${bottomNav}</div></div>${state.unlockOpen?unlockDialog():''}${account.open?accountDialog():''}${channelInviteOpen?channelInviteDialog():''}${state.ebookAuthorChoice?ebookAuthorDialog():''}${state.ebookNotice?`<div class="ios-ebook-overlay"><section class="ios-ebook-dialog" role="alertdialog" aria-modal="true"><h2>${title('Ebook ဟောစာတမ်း','Ebook report')}</h2><p>${safe(state.ebookNotice)}</p><button type="button" id="ebook-notice-ok">OK</button></section></div>`:''}${state.screen==='ebookReader'?ebookReader():''}`;if(state.screen==='result')decorateResultTables();bindCommon();document.querySelector('#channel-invite-close')?.addEventListener('click',closeChannelInvite);document.querySelector('#channel-invite-later')?.addEventListener('click',closeChannelInvite);document.querySelector('#channel-invite-backdrop')?.addEventListener('click',event=>{if(event.target.id==='channel-invite-backdrop')closeChannelInvite();});document.querySelector('#ebook-notice-ok')?.addEventListener('click',()=>{state.ebookNotice='';render();});({home:bindHome,wallet:()=>bindKyatTopUpScreen(render,refreshWallet,state.english),profile:()=>bindProfileScreen(render,()=>{account.user=null;clearKPAccess();state.kpAuthorized=false;render();},state.english,()=>{syncProfileFromStorage();state.saved=localCharts();state.chartDisplay=savedChartDisplay();initFontScale();void refreshWallet();}),notifications:()=>bindNotificationsScreen(render,w),entry:bindEntry,plans:()=>bindMultiSystemPlans(render,refreshWallet),questions:bindQuestions,saved:bindSaved,result:bindResult,readings:bindReadings,ebookReader:bindEbookReader,location:bindLocation,numerology:()=>bindNumerologyScreen(render),gypsy:()=>bindGypsyScreen(render),trisakka:()=>bindTrisakkaScreen(render,refreshWallet,state.english,w,chooseTrisakkaAuthor),msann:()=>bindMSannScreen(render,refreshWallet),muhurat:()=>bindMuhuratScreen(render),tarot:()=>bindTarotScreen(render,refreshWallet),vargas:()=>bindVargas(w),books:()=>bindBooksScreen(render,state.english,w),courses:()=>bindCoursesScreen(render),guide:bindGuideScreen}[state.screen]||(()=>{}))();}

function plansScreen(){if(offlineEdition)return `${appHeader(title('အစီအစဉ်များ','Plans'),false)}<main class="kp-entry-panel kp-plans" style="padding-bottom:96px">${renderMultiSystemPlans(state.english,currentWallet())}</main>`;const base=import.meta.env?.BASE_URL || './';return `${appHeader(title('အစီအစဉ်များနှင့် ငွေဖြည့်ရန်','Plans & Top Up'),false)}<main class="kp-entry-panel kp-plans" style="padding-bottom:96px">${renderMultiSystemPlans(state.english,currentWallet(),base)}</main><dialog id="plan-contact-dialog"><h2>${title('Plan ဝယ်ယူရန်ဆက်သွယ်နိုင်ပါတယ်ခင်ဗျာ','Contact us to purchase a plan')}</h2><a href="https://t.me/htoomyatastro2635" target="_blank" rel="noopener noreferrer">${title('ဆက်သွယ်ရန်','Contact')}</a><button type="button" id="plan-contact-close">${title('ပိတ်ရန်','Close')}</button></dialog>`;}
function keyScreen(){if(offlineEdition)return `${appHeader()}<main class="entry-content">${offlinePlanPanel(state.english, state.unlockError, state.unlockBusy, currentWallet())}</main>`;return `${appHeader(title('Key ထည့်ရန်','Enter Key'),true)}<main class="ak-sys-main" style="padding-bottom:96px"><section class="ios-key-hero"><div class="ios-key-hero-top"><span class="ios-key-badge" aria-hidden="true">🔑</span><h2>${title('KP Plan / ဘဏ်တိုက် Key','KP Plan / Bank Vault Key')}</h2><span style="font-size:22px;color:#D6991F">✦</span></div><p>${title('ဝယ်ယူထားသော Plan Key ကို ထည့်သွင်းပါ။ Key ကို သင့် Email အကောင့်နှင့် ချိတ်မှတ်ထားပြီး စက်အားလုံးတွင် ပြန်သုံးနိုင်ပါမည်။','Enter your purchased Plan Key. It will be linked to your email account and synced across devices.')}</p></section>${account.user?`<form id="kp-unlock-form"><div class="ios-key-input-card"><span class="ios-key-input-icon" aria-hidden="true">🔑</span><input id="kp-key" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="ASTROK-… / VAULT-…"></div><button type="submit" class="ios-key-activate-btn" ${state.unlockBusy?'disabled':''}><span>✓ ${state.unlockBusy?title('စစ်ဆေးနေပါသည်…','Checking…'):title('Key ဖြည့်မည်','Activate key')}</span><span>›</span></button></form>`:`<button type="button" id="key-login" class="ios-key-activate-btn"><span>🔑 ${title('Key ဖြည့်ရန် အကောင့်ဝင်မည်','Log in to activate your key')}</span><span>›</span></button>`}${state.unlockError?`<p class="ios-notice-banner error" style="margin-top:12px" role="alert">${safe(state.unlockError)}</p>`:''}${kpAccessActive()?`<div class="ios-key-active-banner"><span style="font-size:22px;color:#1CB35C">✓</span><span style="flex:1">${title('KP Plan ကို ဤအကောင့်တွင် အသုံးပြုနိုင်ပါပြီ။','Your KP plan is active on this account.')}</span><span style="font-size:22px">👑</span></div>`:''}<button class="ios-soft-action-btn" style="margin-top:16px;width:100%" type="button" data-entry-tab="plans"><span>💎 ${title('Plans များကြည့်ရန်','View plans')}</span><span>›</span></button></main>`;}
function inLawOwnerField(owner){
  const label=title('အိမ်ပိုင်ရှင် ရွေးပါ','Choose the owner');
  return `<label class="compact-select"><select name="inLawOwner" aria-label="${label}" required>
    <option value="">${label}</option>
    <option value="mother" ${owner==='mother'?'selected':''}>${title('ယောက္ခမမ','Mother-in-law')}</option>
    <option value="father" ${owner==='father'?'selected':''}>${title('ယောက္ခမထီး','Father-in-law')}</option>
  </select></label>`;
}
function entryScreen(){const p=state.draft,h=state.mode==='horary';return`${appHeader('',true)}<main class="entry-content desktop-entry-content"><div class="desktop-entry-form">
  <section class="mode-row"><div class="segmented"><button data-mode="natal" class="${h?'':'selected'}">${title('မူလဇာတာ','Natal Chart')}</button><button data-mode="horary" class="${h?'selected':''}">${title('ဟူးရားဇာတာ','Horary Chart')}</button></div><label class="language-toggle"><b>${state.english?'EN':'MM'}</b><input id="language" type="checkbox" ${state.english?'checked':''}><i></i></label></section>
  <form id="chart-form" class="entry-form"><section class="identity-stack"><div class="identity-row">${h ? (p.isTSPHorary
    ? field('tspQuestion',title('TSP မေးခွန်း ရိုက်ထည့်ပါ','Enter a TSP question'),state.customTSPQuestion,'required maxlength="500"')
    : `<button type="button" id="question-picker" class="picker-field">${icon('search')}<span>${safe(questionTitle(state.selectedQuestion))}</span>${icon('chevron')}</button>`)
    : field('name',title('အမည်ထည့်ပါ','Enter name'),p.name,'required maxlength="100"')}<button type="button" id="saved-button" class="doc-button">${icon('doc')}</button></div>
  ${h?`<div class="horary-settings"><div class="inline-setting"><span>${title('TSP မေးခွန်း','Custom TSP question')}</span><label class="mini-toggle"><input name="isTSPHorary" type="checkbox" aria-label="${title('TSP မေးခွန်း','Custom TSP question')}" ${p.isTSPHorary?'checked':''}><i></i></label><select name="horaryNumberSystem"><option value="249">KP ${title('၁–၂၄၉','1–249')}</option><option value="2193" ${Number(p.horaryNumberSystem)===2193?'selected':''}>KP ${title('၁–၂၁၉၃','1–2193')}</option></select></div>${field('horaryNumber',title('ဆန္ဒနက္ခတ်','Horary number'),p.horaryNumber,'type="number" min="1" max="2193" required')}</div>`:''}
  ${h&&!p.isTSPHorary&&state.questions.some(q=>q.titleMm===state.selectedQuestion&&q.kind==='in_law_sale')?inLawOwnerField(p.inLawOwner):''}
  <div class="date-row">${field('day',title('ရက်','Day'),p.day,'inputmode="numeric" maxlength="2" required')}${field('month',title('လ','Month'),p.month,'inputmode="numeric" maxlength="2" required')}${field('year',title('နှစ်','Year'),p.year,'inputmode="numeric" maxlength="4" required')}</div><label class="time-field"><span>${title('အချိန်','Time')}</span><input name="time" type="time" step="1" value="${pad(p.hour)}:${pad(p.min)}:${pad(p.sec)}" required></label></section>
  <section class="setting-row"><label class="compact-select"><select name="ayanamsaIndex"><option value="0">KP New</option><option value="1" ${Number(p.ayanamsaIndex)===1?'selected':''}>Lahiri</option><option value="2" ${Number(p.ayanamsaIndex)===2?'selected':''}>KP Old</option><option value="3" ${Number(p.ayanamsaIndex)===3?'selected':''}>Raman</option></select></label><button id="location-button" type="button" class="location-field">${icon('search')}<span>${safe(p.cityName)}</span>${icon('chevron')}</button></section>
  <section class="coordinate-row">${coordinateField('lat',p.lat,Number(p.lat)<0?'S':'N')}${coordinateField('lon',p.lon,Number(p.lon)<0?'W':'E')}${coordinateField('tz',p.tz,'TZ',false)}</section><div id="form-error" class="form-error" hidden></div><button class="calculate-button" type="submit">${title(h?'ဟူးရားဇာတာတွက်မည်':'ဇာတာတွက်မည်',h?'Calculate Horary Chart':'Calculate Chart')}</button></form></div></main>`;}
function coordinateField(name,value,suffix,toggle=true){return`<label class="coordinate-field"><input name="${name}" value="${safe(value)}" inputmode="decimal" required><button type="button" ${toggle?`data-hemi="${name}"`:'disabled'}>${suffix}</button></label>`;}
function questionScreen(){const query=state.questionSearch.trim().toLowerCase(),filtered=state.questions.filter(q=>!query||`${q.groupMm} ${q.groupEn} ${q.titleMm} ${q.titleEn}`.toLowerCase().includes(query)),groups=new Map();filtered.forEach(q=>{const group=title(q.groupMm,q.groupEn);groups.set(group,[...(groups.get(group)||[]),q]);});return`${appHeader(title('ဟူးရားမေးခွန်းများ','Horary Questions'))}<main class="list-screen"><div class="search-box">${icon('search')}<input id="question-search" value="${safe(state.questionSearch)}" placeholder="${title('မေးခွန်းကို ရိုက်ရှာပါ','Search questions')}"></div><p class="list-count">${title(`မေးခွန်း ${filtered.length} ခု`,`${filtered.length} questions`)}</p>${[...groups].map(([g,items])=>`<section class="question-group"><h2>${safe(g)}</h2>${items.map(item=>`<button class="question-row" data-question="${safe(item.titleMm)}"><span>${safe(title(item.titleMm,item.titleEn))}</span>${icon('chevron')}</button>`).join('')}</section>`).join('')||`<div class="empty-card">${title('ကိုက်ညီသောမေးခွန်း မတွေ့ပါ။','No matching question.')}</div>`}</main>`;}
function profileID(p){return chartKey(p);}
function savedScreen(){const wanted=state.mode==='horary',rows=state.saved.filter(p=>Boolean(p.isHorary)===wanted);return`${appHeader(title(wanted?'သိမ်းထားသောဟူးရားဇာတာများ':'သိမ်းထားသောမူလဇာတာများ',wanted?'Saved Horary Charts':'Saved Natal Charts'))}<main class="list-screen">${rows.length?rows.map(p=>`<article class="saved-row"><div class="avatar">${safe((p.name||'A').slice(0,1))}</div><button data-open-saved="${safe(profileID(p))}"><strong>${safe(questionTitle(p.name)||title('အမည်မရှိ','Untitled'))}</strong><span>${safe(p.day)}/${safe(p.month)}/${safe(p.year)} · ${safe(p.cityName)}</span></button><button class="delete-button" data-delete-saved="${safe(profileID(p))}">×</button></article>`).join(''):`<div class="empty-card">${title(wanted?'သိမ်းထားသောဟူးရားဇာတာ မရှိသေးပါ':'သိမ်းထားသောမူလဇာတာ မရှိသေးပါ','No saved charts yet')}</div>`}</main>`;}
function calculatingScreen(){return`${appHeader(title('ဇာတာရလဒ်','Chart Results'))}<main class="calculating"><div class="spinner"></div><h2>${title('Swiss Ephemeris ဖြင့် ဇာတာတွက်နေပါသည်…','Calculating with Swiss Ephemeris…')}</h2><p>${safe(questionTitle(state.draft.name||state.selectedQuestion))}</p></main>`;}
const paidKPReadings = new WeakMap();
const canReadKP = kind => kpAccessActive() || paidKPReadings.get(state.result)?.has(kind) === true;
function recordPaidKPReading(chart, kind){
  const readings=paidKPReadings.get(chart)||new Set();
  readings.add(kind);
  paidKPReadings.set(chart,readings);
}
async function openPaidKPHorary(){
  const chart=state.result;
  if(!offlineEdition||!chart?.profile.isHorary||state.kpUsageBusy||canReadKP('horary'))return;
  state.kpUsageBusy=true;
  state.kpUsageError='';
  render();
  try{
    const reading=await calculateHoraryReport(chart,state.english);
    if(state.result!==chart||!['result','readings'].includes(state.screen))return;
    if(!await chargeReading('kpHorary',profileID(chart.profile),state.english))return;
    recordPaidKPReading(chart,'horary');
    if(state.result===chart)state.horaryResult=reading;
  }catch(error){
    if(state.result===chart)state.kpUsageError=['INSUFFICIENT_FUNDS','NETWORK_REQUIRED','OFFLINE_CREDIT_REQUIRED'].includes(error?.message)
      ?usageError(error,state.english):errorLabel(error,state.english);
  }finally{
    state.kpUsageBusy=false;
    if(state.result===chart&&['result','readings'].includes(state.screen))render();
  }
}
function kpHoraryPayment(){
  return `<button type="button" data-kp-paid-horary ${state.kpUsageBusy?'disabled':''}>${state.kpUsageBusy?title('စစ်ဆေးနေပါတယ်…','Checking…'):title('ဟူးရားအဖြေဖွင့်ရန် · ၅၀၀ ကျပ်','Open horary reading · 500 MMK')}</button>${state.kpUsageError?`<p class="form-error" role="alert">${safe(state.kpUsageError)}</p>`:''}`;
}

function horarySummaryMarkup(profile) {
  if(!canReadKP('horary')&&offlineEdition)return kpHoraryPayment();
  if(!canReadKP('horary'))return `<p>${title('ဟူးရားအဖြေနဲ့ အကြောင်းပြချက်ကို KP Plan ဖွင့်ပြီး ကြည့်နိုင်ပါတယ်။','Unlock a KP plan to see the horary answer and reasoning.')}</p>`;
  if(state.horaryError&&!state.horaryResult)return `<p class="form-error" role="alert">${safe(state.horaryError)}</p><button type="button" id="retry-horary-summary">${title('ထပ်တွက်ရန်','Try again')}</button>`;
  const answer=state.horaryResult;
  if(!answer)return `<p role="status">${title('ဟူးရားအဖြေ စစ်ဆေးနေပါတယ်ခင်ဗျာ…','Calculating the horary answer…')}</p>`;
  const timing=answer.period
    ? title(`${answer.period} ကာလကို အဓိကကြည့်ပေးပါခင်ဗျာ။`,`The indicated window is ${answer.period}.`)
    : profile.isTSPHorary
      ? title('ဒီ TSP စည်းမျဉ်းနဲ့တော့ ဖြစ်မယ့်ရက်ကို မသတ်မှတ်နိုင်ပါဘူးခင်ဗျာ။','These TSP rules do not provide an event date.')
      : title('အချိန်ကာလကို သီးသန့် အတည်မပြုနိုင်သေးပါဘူးခင်ဗျာ။','No distinct event window was identified.');
  return `<dl class="kp-result-facts">
    <div><dt>${title('အဖြေ','Answer')}</dt><dd><b>${safe(answer.answer||title('ဇာတာသုံးသပ်ချက်','Chart assessment'))}</b></dd></div>
    <div><dt>${title('ဘာကြောင့်လဲ','Why')}</dt><dd>${formattedReadingText(answer.summaryReason||answer.prediction)}</dd></div>
    <div><dt>${title('အချိန်ကာလ','Timing')}</dt><dd>${safe(timing)}</dd></div>
  </dl>`;
}

function resultActions(chart) {
  const saved=state.saved.some(item=>profileID(item)===profileID(chart.profile));
  return `<section>
    <div class="kp-result-actions">
      <button type="button" id="kp-save-result">${saved?title('ဇာတာသိမ်းပြီး ✓','Chart saved ✓'):title('ဇာတာသိမ်းရန်','Save chart')}</button>
      ${(!offlineEdition||kpAccessActive())?`<button type="button" id="kp-result-pdf" ${state.ebookBusy?'disabled':''}>${currentKPPlan()==='premium'?icon('doc'):icon('lock')}${state.ebookBusy?title('PDF ထုတ်နေပါတယ်…','Creating PDF…'):title('PDF ထုတ်ရန်','Export PDF')}</button>`:''}
    </div>
    ${state.chartSaveNotice?`<p role="status">${safe(state.chartSaveNotice)}</p>`:''}
    ${state.ebookError?`<p class="form-error" role="alert">${safe(state.ebookError)}</p>`:''}
  </section>`;
}

function resultScreen(){if(!state.result)return calculatingScreen();const desktop=false;return`${appHeader('Chart Results')}${desktop?'':`<nav class="result-tabs">${resultTabs.map(([key,mm,en])=>`<button data-tab="${key}" class="${state.resultTab===key?'selected':''}">${title(mm,en)}</button>`).join('')}</nav>`}<main class="result-body ${desktop?'desktop-result-body':''}">${resultActions(state.result)}${desktop?desktopResult(state.result):renderResultTab()}</main><button id="readings-button" class="floating-report">${kpAccessActive()?icon('book'):icon('lock')}<span>${title(state.result.profile.isHorary?'ဟူးရားဇာတာအဟောများကြည့်ရန်':'မူလဇာတာအဟောများကြည့်ရန်',state.result.profile.isHorary?'View Horary Readings':'View Natal Readings')}</span></button>`;}
function renderResultTab(){const r=state.result;switch(state.resultTab){case'chart':return chartTab(r);case'chartData':return chartDataTab(r);case'planets':return`<section class="ios-table-card"><div class="table-scroll">${planetTable(r,true)}</div></section>`;case'cusps':return`<section class="ios-table-card"><div class="table-scroll">${cuspTable(r,true)}</div></section>`;case'dasha':return dashaTab(r);case'ruling':return rulingTab(r);case'planetSig':return significatorTab(r,false);case'houseSig':return significatorTab(r,true);case'methods':return methodsTab(r);case'eastAspect':return aspectTab(r,true);case'westAspect':return aspectTab(r,false);case'misc':return miscTab(r);case'transit':return transitTab(r);default:return'';}}
function chartLockButton(target,label){return `<button type="button" class="ios-chart-lock" data-kp-unlock="${target}">${icon('lock')}<span>${safe(label)}</span>${icon('chevron')}</button>`;}
function chartTab(r){
  const p=r.profile,d=state.chartDisplay,style=d.style,theme=d.theme,active=kpAccessActive();
  const house=active?d.house:1,transit=state.transitResult;
  const overlay=active&&d.layer==='overlay'&&!p.isHorary&&(style==='East Indian'||style==='Bengali');
  const accents={Classic:'#ab3829',Midnight:'#99b8ff',Lavender:'#6133c7',Emerald:'#05784f'};
  const chartTitle=(mm,en)=>`<h2 class="chart-section-title">${title(mm,en)}</h2>`;
  return `<div class="ios-chart-one" style="--chart-heading-color:${accents[theme]||accents.Classic}">
    <section class="chart-summary"><div class="chart-summary-head"><div class="avatar large">${safe((p.name||'A').slice(0,1))}</div><div><h2>${safe(questionTitle(p.name)||title('အမည်မရှိ','Untitled'))}</h2><p>${pad(p.day)}/${pad(p.month)}/${p.year} ${pad(p.hour)}:${pad(p.min)}:${pad(p.sec)}</p>${p.isHorary?`<b>${title('ဟူးရားနံပါတ်','Horary number')} · ${safe(p.horaryNumber)}</b>`:''}</div></div><div class="chart-summary-details"><p>♧ ${safe(p.cityName)} · UTC${Number(p.tz)>=0?'+':''}${safe(p.tz)}</p><p>↗ ${title('လဂ်','Ascendant')} ${safe(degreeText(r.cusps[0].longitude))}</p><p>◎ ${title('အယနံသ','Ayanamsa')} ${r.ayanamsa.toFixed(4)}°</p></div></section>
    <section class="chart-selectors"><div class="chart-controls"><label><select id="chart-style" aria-label="Chart style">${CHART_STYLES.map(item=>`<option value="${item}" ${style===item?'selected':''}>${item}</option>`).join('')}</select></label><label><select id="chart-theme" aria-label="Chart theme">${CHART_THEMES.map(item=>`<option value="${item}" ${theme===item?'selected':''}>${item}</option>`).join('')}</select></label></div>
    ${active?`<select id="chart-layer" aria-label="Chart layer" ${p.isHorary?'disabled':''}><option value="natal" ${d.layer==='natal'?'selected':''}>${title('ပုံမှန်အနေအထား','Natal and transit')}</option><option value="overlay" ${d.layer==='overlay'?'selected':''}>${title('မူလ + ကောဇာ','Natal + Transit')}</option></select>`:chartLockButton('transit',title('မူလ + ကောဇာ ထပ်ပြစနစ်','Natal + Transit overlay'))}
    ${active?`<select id="chart-house" aria-label="Display house">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${house===i+1?'selected':''}>${state.english?i+1:myDigits(i+1)} ${title('တန့်ဘာဝ','House')}</option>`).join('')}</select>`:chartLockButton('house',title('ဘာဝလှည့်စနစ်','House rotation'))}</section>
    <div id="chart-visuals">${overlay?`${chartTitle('မူလဇာတာ + ကောဇာ','Natal + Transit')}<p class="overlay-legend"><span>● ${title('မူလ','Natal')}</span><span>● ${title('ကောဇာ','Transit')}</span></p>${transit?renderKPOverlayChart(r,transit,theme,house,state.english)+shareChart('kp',state.english):`<div class="chart-pending">${safe(state.transitError||title('ကောဇာတွက်နေပါသည်…','Calculating transit…'))}</div>`}`:`${chartTitle(p.isHorary?'ဟူးရားဇာတာ':'မူလဇာတာ',p.isHorary?'Horary chart':'Natal chart')}${renderKPChart(r,style,theme,house,state.english)+shareChart('kp',state.english)}<p class="chart-legend"><span>● ${title('လ · လဂ်','L · Ascendant')}</span><span>↶ ${title('R · နောက်ပြန်','R · Retrograde')}</span></p>${(active||!p.isHorary)?`<div class="ios-transit-chart"><hr>${chartTitle('ကောဇာဇာတာ','Transit chart')}${p.isHorary?`<p class="chart-pending">${title('ဟူးရားဇာတာတွင် သီးခြားကောဇာဇာတာ မပြပါ။','A separate transit chart is not shown for horary.')}</p>`:transit?renderKPChart(transit,style,theme,house,state.english)+shareChart('kp',state.english):`<div class="chart-pending">${safe(state.transitError||title('ကောဇာတွက်နေပါသည်…','Calculating transit…'))}</div>`}</div>`:''}`}</div>
    ${p.isHorary?'':transitTimingSection(transit)}</div>`;
}
function chartDataTab(r) {
  return renderIOSChartTwo(r,state.english) + shareChart('kp',state.english) + `
    <div class="kp-result-actions">
      <button type="button" id="chart-two-jpg">${title('ပုံအဖြစ်ထုတ်ရန်','Export as image')}</button>
    </div>
    <p role="status" id="chart-two-status"></p>`;
}
function transitTimingSection(transit){if(currentKPPlan()!=='premium')return chartLockButton('timing',title('အချိန်ရှာစနစ်','Timing Search'));const l=state.timingLords||{signLord:'အင်္ဂါ',starLord:'ကိတ်',subLord:'ကိတ်'},pick=(id,value,values)=>`<select id="${id}">${values.map(x=>`<option value="${safe(x)}" ${value===x?'selected':''}>${pn(x)}</option>`).join('')}</select>`,localTime=date=>{const d=new Date(date.getTime()+Number(state.result.profile.tz)*3600000);return`${d.toISOString().slice(0,10)} ${d.toISOString().slice(11,19)}`;};return`<section class="transit-timing-card"><h2>◷ ${title('ကောဇာ ရာသီ/နက္ခတ်/ဘုတ္တိ အချိန်ရှာရန်','Transit sign/star/sub timing')}</h2><p>${title('ရွေးထားသည့်ဂြိုဟ်က ရာသီ၊ နက္ခတ်နှင့် ဘုတ္တိအပိုင်းထဲ နောက်တစ်ကြိမ်ဝင်မည့်အချိန်ကို ရှာပါ။','Find the next time a body enters the selected sign, star and sub division.')}</p><label class="timing-body">${title('ဂြိုဟ်','Body')}${pick('timing-body',state.timingBody,TIMING_BODIES)}</label><div class="transit-time-inputs"><label>${title('စတင်ရက်စွဲ','Start date')}<input id="transit-date" type="date" value="${safe(state.transitDate)}"></label><label>${title('စတင်အချိန်','Start time')}<input id="transit-time" type="time" value="${safe(state.transitTime)}"></label></div><div class="timing-lords"><label>${title('ရာသီသခင်','Sign lord')}${pick('timing-sign',l.signLord,['အင်္ဂါ','သောကြာ','ဗုဒ္ဓဟူး','တနင်္လာ','တနင်္ဂနွေ','ကြာသပတေး','စနေ'])}</label><label>${title('နက္ခတ်သခင်','Star lord')}${pick('timing-star',l.starLord,LORDS)}</label><label>${title('ဘုတ္တိသခင်','Sub lord')}${pick('timing-sub',l.subLord,LORDS)}</label></div><button id="transit-calculate" type="button" ${state.timingSearching?'disabled':''}>◷ ${title(state.timingSearching?'အချိန်ရှာနေပါသည်…':'အချိန်ရှာမည်',state.timingSearching?'Searching…':'Find exact time')}</button>${state.timingError?`<p class="form-error">${safe(state.timingError)}</p>`:''}${state.timingResult?`<div class="timing-answer"><b>${title('အနီးဆုံးတွေ့ရှိသည့်အချိန်','Next exact entry')}</b><strong>${safe(localTime(state.timingResult.arrivalDate))} ${Number(state.result.profile.tz)>=0?'+':''}${safe(state.result.profile.tz)} TZ</strong><span>${pn(state.timingResult.body)} · ${safe(degreeText(state.timingResult.targetLongitude))}</span><span>${pn(state.timingResult.signLord)} / ${pn(state.timingResult.starLord)} / ${pn(state.timingResult.subLord)}</span></div>`:''}${transit?`<div class="transit-result"><strong>${title('စတင်ချိန် စန်းတည်နေရာ','Moon at start time')}</strong><span>${safe(degreeText(transit.planets[1].longitude))}</span></div>`:''}</section>`;}
function tableCard(cardTitle,content){return`<section class="table-card"><h2>${safe(cardTitle)}</h2><div class="table-scroll">${content}</div></section>`;}
function desktopRulingTable(result,label){if(!result)return`<div class="chart-pending">${title('ကောဇာတွက်နေပါသည်…','Calculating transit…')}</div>`;return`<div class="starone-ruling"><h3>${label}</h3><table><tbody>${rulingItems(result).map(([key,planet])=>`<tr><th>${safe(rulingLabel(key,state.english))}</th><td>${pn(planet)}</td></tr>`).join('')}</tbody></table></div>`;}
function desktopAspectCard(r,eastern,byHouse){const label=title(eastern?(byHouse?'အရှေ့တိုင်းဂြိုဟ်မှ ဘာဝများသို့မြင်':'အရှေ့တိုင်း ဂြိုဟ်အချင်းချင်းမြင်'):(byHouse?'အနောက်တိုင်းဂြိုဟ်မှ ဘာဝများသို့မြင်':'အနောက်တိုင်း ဂြိုဟ်အချင်းချင်းမြင်'),`${eastern?'Eastern':'Western'} planet-to-${byHouse?'house':'planet'} aspects`);return`<section class="starone-aspect-card"><h2>${label}</h2><table><thead><tr><th>${title('ဂြိုဟ်','Planet')}</th><th>${title(byHouse?'မြင်သောဘာဝများ':'မြင်သောဂြိုဟ်များ',byHouse?'Houses aspected':'Planets aspected')}</th></tr></thead><tbody>${aspectRows(r,eastern,byHouse).map(row=>`<tr><th>${pn(row.planet)}</th><td>${row.targets.map(target=>safe(aspectTargetLabel(target,state.english))).join(state.english?', ':'၊ ')||'—'}</td></tr>`).join('')}</tbody></table></section>`;}
function dashaPeriodActive(period,instant){return period&&Date.parse(period.start)<=instant&&instant<Date.parse(period.end);}
function dashaPeriodTime(value,zone){const shifted=new Date(Date.parse(value)+zone*3600000);return shifted.toISOString().slice(0,16).replace('T',' ');}
function desktopDashaPanel(r){const now=Date.now(),timeline=dashaTimeline(r.planets[1].longitude,r.utc),zone=Number(r.profile.tz)||0,selection=state.desktopDashaSelection||[],labels=[title('ထူလဒသာ','Maha Dasha'),title('ဘုတ္တိဒသာ','Bhukti Dasha'),title('အန္တရဒသာ','Antara Dasha'),title('သုခုမဒသာ','Sukshma Dasha')];let items=timeline;const cards=labels.map((label,level)=>{const current=items.findIndex(period=>dashaPeriodActive(period,now)),chosen=Number.isInteger(selection[level])&&selection[level]>=0&&selection[level]<items.length?selection[level]:(current>=0?current:0),selected=items[chosen],rows=items.map((period,index)=>`<button type="button" class="starone-dasha-period ${index===chosen?'selected':''} ${dashaPeriodActive(period,now)?'current':''}" data-dasha-level="${level}" data-dasha-index="${index}" aria-pressed="${index===chosen}"><span class="starone-dasha-name">${pn(period.lord)}${dashaPeriodActive(period,now)?`<em>${title('လက်ရှိ','Now')}</em>`:''}</span><span class="starone-dasha-dates">${dashaPeriodTime(period.start,zone)}<br>→ ${dashaPeriodTime(period.end,zone)}</span></button>`).join('');items=selected?.children||[];return`<section class="starone-dasha-card"><h2>${label}</h2><div class="starone-dasha-periods">${rows||`<p>${title('ကာလမရှိပါ','No periods')}</p>`}</div></section>`;});return`<section class="starone-dasha-section"><div class="starone-dasha-heading"><h2>${title('ဒသာအချိန်ကာလ အပြည့်အစုံ','Complete Dasha Periods')}</h2><button type="button" id="dashboard-dasha-current">${title('လက်ရှိဒသာသို့','Go to current periods')}</button></div><div class="starone-dasha-row">${cards.join('')}</div></section>`;}
function staroneDetailTable(r,byHouse){const data=byHouse?houseSignifications(r):planetSignifications(r),items=byHouse?r.cusps:r.planets;return`<section class="starone-details"><h2>${title(byHouse?'ဘာဝ အသေးစိတ်နှင့် အကျိုးဆောင်ဂြိုဟ်များ':'ဂြိုဟ် အသေးစိတ်နှင့် အကျိုးဆောင်ဘာဝများ',byHouse?'Cusps and KP Significators':'Planets and KP Significators')}</h2><div class="table-scroll"><table class="starone-table"><thead><tr><th>${title(byHouse?'ဘာဝ':'ဂြိုဟ်',byHouse?'Cusp':'Planet')}</th><th>${title('အံသာ','Degrees')}</th><th>${title('ရာသီသခင်','Sign Lord')}</th><th>${title('နက္ခတ်သခင်','Star Lord')}</th><th>${title('ဘုတ္တိသခင်','Sub Lord')}</th><th>${title('ဝိဘုတ္တိသခင်','Sub-sub')}</th><th>L1</th><th>L2</th><th>L3</th><th>L4</th></tr></thead><tbody>${items.map((item,index)=>{const levels=data[index]?.levels||[];return`<tr><th class="${!byHouse&&item.speed<0?'kp-retro-row':''}">${byHouse?hn(item.number):pn(item.name)}${!byHouse&&item.speed<0?' (R)':''}</th><td>${safe(degreeText(item.longitude))}</td><td class="starone-lord sign">${pn(item.lords.signLord)}</td><td class="starone-lord star">${pn(item.lords.starLord)}</td><td class="starone-lord sub">${pn(item.lords.subLord)}</td><td class="starone-lord subsub">${pn(item.lords.subSubLord)}</td>${Array.from({length:4},(_,level)=>`<td>${byHouse?(levels[level]||[]).map(pn).join(state.english?', ':'၊ ')||'—':houseList(levels[level]||[])}</td>`).join('')}</tr>`;}).join('')}</tbody></table></div></section>`;}
function desktopResult(r){const p=r.profile,d=state.chartDisplay,house=kpAccessActive()?d.house:1,transit=state.transitResult;return`<div class="desktop-dashboard starone-workspace"><div class="starone-top"><section class="starone-birth starone-panel"><h2>${title('ဇာတာရှင် အချက်အလက်','Birth Chart')}</h2><div class="chart-summary-head"><div class="avatar large">${safe((p.name||'A').slice(0,1))}</div><div><h2>${safe(questionTitle(p.name)||title('အမည်မရှိ','Untitled'))}</h2><p>${pad(p.day)}/${pad(p.month)}/${p.year} ${pad(p.hour)}:${pad(p.min)}:${pad(p.sec)}</p>${p.isHorary?`<b>${title('ဟူးရားနံပါတ်','Horary number')} · ${safe(p.horaryNumber)}</b>`:''}</div></div><div class="chart-summary-details"><p>♧ ${safe(p.cityName)} · UTC${Number(p.tz)>=0?'+':''}${safe(p.tz)}</p><p>↗ ${title('လဂ်','Ascendant')} ${safe(degreeText(r.cusps[0].longitude))}</p><p>◎ ${title('အယနံသ','Ayanamsa')} ${r.ayanamsa.toFixed(4)}°</p></div><div class="dashboard-controls"><label>${title('ဇာတာပုံစံ','Chart style')}<select id="chart-style">${CHART_STYLES.map(item=>`<option value="${item}" ${d.style===item?'selected':''}>${item}</option>`).join('')}</select></label><label>${title('အရောင်','Theme')}<select id="chart-theme">${CHART_THEMES.map(item=>`<option value="${item}" ${d.theme===item?'selected':''}>${item}</option>`).join('')}</select></label>${kpAccessActive()?`<label>${title('ဘာဝ','House')}<select id="chart-house">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${house===i+1?'selected':''}>${i+1} ${title('တန့်ဘာဝ','House')}</option>`).join('')}</select></label>`:`<button type="button" class="locked-selector" data-kp-unlock="house">${icon('lock')}${title('ဘာဝလှည့်စနစ် ဖွင့်ရန်','Unlock house rotation')}</button>`}</div><div class="starone-fortuna">${miscTab(r)}</div></section><section class="starone-panel starone-chart"><h2>${title(p.isHorary?'ဟူးရားဇာတာ':'မူလဇာတာ',p.isHorary?'Horary Chart':'Natal Chart')}</h2>${renderKPChart(r,d.style,d.theme,house,state.english)}${desktopRulingTable(r,title('မူလစိုးမိုးဂြိုဟ်','Natal ruling planets'))}</section><section class="starone-panel starone-chart starone-transit"><h2>${title('ကောဇာဇာတာ','Transit Chart')}</h2>${transit?renderKPChart(transit,d.style,d.theme,house,state.english):`<div class="chart-pending">${safe(state.transitError||title('ကောဇာတွက်နေပါသည်…','Calculating transit…'))}</div>`}${desktopRulingTable(transit,title('ကောဇာစိုးမိုးဂြိုဟ်','Transit ruling planets'))}</section></div><div class="starone-tables">${staroneDetailTable(r,false)}${staroneDetailTable(r,true)}</div><div class="starone-aspect-row">${desktopAspectCard(r,true,false)}${desktopAspectCard(r,true,true)}${desktopAspectCard(r,false,false)}${desktopAspectCard(r,false,true)}</div>${p.isHorary?'':transitTimingSection(transit)}${desktopDashaPanel(r)}</div>`;}
const shortPlanetNames={'တနင်္ဂနွေ':'၁ နေ','တနင်္လာ':'၂ လ','အင်္ဂါ':'၃ ဂါ','ဗုဒ္ဓဟူး':'၄ ဟူး','ကြာသပတေး':'၅ ပူး','သောကြာ':'၆ ကြာ','စနေ':'၀ နေ','ရာဟု':'၈ ရာဟု','ကိတ်':'၉ ကိတ်'};
const houseShortPlanetNames={...shortPlanetNames,'တနင်္ဂနွေ':'၁ နွေ','တနင်္လာ':'၂ င်္လာ','အင်္ဂါ':'၃ င်္ဂါ','ကြာသပတေး':'၅ တေး'};
const myDigits=value=>String(value).replace(/[0-9]/g,d=>'၀၁၂၃၄၅၆၇၈၉'[Number(d)]);
function compactPlanet(value,byHouse=false){const names=byHouse?houseShortPlanetNames:shortPlanetNames;return state.english?pn(value):safe(names[value]||value);}
function compactDegree(value){const angle=normalize(value)%30,degree=Math.floor(angle),minute=Math.floor((angle-degree)*60);return safe(`${state.english?degree:myDigits(degree)}° ${state.english?String(minute).padStart(2,'0'):myDigits(String(minute).padStart(2,'0'))}′`);}
function compactKPTable(r,byHouse){const formatPlanet=value=>compactPlanet(value,byHouse);const items=byHouse?r.cusps:r.planets,first=title(byHouse?'ဘာဝ':'ဂြိုဟ်',byHouse?'House':'Planet');return`<table class="kp-ios-table"><colgroup><col style="width:18%"><col style="width:21%"><col style="width:15%"><col style="width:16%"><col style="width:15%"><col style="width:15%"></colgroup><thead><tr><th>${first}</th><th>${title('အံသာ/မိနစ်','Degree/min')}</th><th>${title('ရာသီ','Sign')}</th><th>${title('နက္ခတ်','Star')}</th><th>${title('ဘုတ္တိ','Sub')}</th><th>${title('ဝိဘုတ္တိ','Sub-sub')}</th></tr></thead><tbody>${items.map(item=>`<tr><th class="${!byHouse&&item.speed<0?'kp-retro-row':''}">${byHouse?`${state.english?item.number:myDigits(item.number)} ${title('တန့်','House')}`:formatPlanet(item.name)}${!byHouse&&item.speed<0?` ${title('(ဝ)','(R)')}`:''}</th><td>${compactDegree(item.longitude)}</td><td>${formatPlanet(item.lords.signLord)}</td><td>${formatPlanet(item.lords.starLord)}</td><td>${formatPlanet(item.lords.subLord)}</td><td>${formatPlanet(item.lords.subSubLord)}</td></tr>`).join('')}</tbody></table>`;}
function planetTable(r,compact=false){if(compact)return compactKPTable(r,false);return`<table><thead><tr><th>${title('ဂြိုဟ်','Planet')}</th><th>${title('တည်နေရာ','Position')}</th><th>${title('ရာသီ','Sign')}</th><th>${title('နက္ခတ်','Star')}</th><th>${title('ဘုတ္တိ','Sub')}</th><th>${title('ဝိဘုတ္တိ','Sub-sub')}</th></tr></thead><tbody>${r.planets.map(p=>`<tr><th>${pn(p.name)}${p.speed<0?' <i class="retro">R</i>':''}</th><td>${safe(degreeText(p.longitude))}</td><td>${pn(p.lords.signLord)}</td><td>${pn(p.lords.starLord)}</td><td>${pn(p.lords.subLord)}</td><td>${pn(p.lords.subSubLord)}</td></tr>`).join('')}</tbody></table>`;}
function cuspTable(r,compact=false){if(compact)return compactKPTable(r,true);return`<table><thead><tr><th>${title('ဘာဝ','House')}</th><th>${title('တည်နေရာ','Position')}</th><th>${title('ရာသီ','Sign')}</th><th>${title('နက္ခတ်','Star')}</th><th>${title('ဘုတ္တိ','Sub')}</th><th>${title('ဝိဘုတ္တိ','Sub-sub')}</th></tr></thead><tbody>${r.cusps.map(c=>`<tr><th>${hn(c.number)}</th><td>${safe(degreeText(c.longitude))}</td><td>${pn(c.lords.signLord)}</td><td>${pn(c.lords.starLord)}</td><td>${pn(c.lords.subLord)}</td><td>${pn(c.lords.subSubLord)}</td></tr>`).join('')}</tbody></table>`;}
function dashaTab(r){return renderIOSDashaTab(r,state.english);}
function rulingPlanets(r){return[...new Set(rulingItems(r).map(row=>row[1]))];}
function rulingTab(r){return renderIOSRulingTab(r,state.transitResult,state.transitError,state.english);}
const houseList=houses=>houses.map(hn).join(state.english?', ':'၊ ')||'—';
function significatorTab(r,byHouse){return renderIOSSignificatorTab(r,byHouse,state.english);}
function methodsTab(r){return renderIOSMethodsTab(r,state.selectedMethod,state.english);}
function aspectTab(r,eastern){return renderIOSAspectTab(r,eastern,state.english);}
function miscTab(r){const f=fortuna(r);return`<section class="section-card"><h2>${title('ကံလဂ် (Fortuna)','Part of Fortune')}</h2><div class="info-grid"><div><small>${title('တည်နေရာ','Position')}</small><b>${safe(degreeText(f.longitude))}</b></div><div><small>${title('ရာသီသခင်','Sign lord')}</small><b>${pn(f.lords.signLord)}</b></div><div><small>${title('နက္ခတ်သခင်','Star lord')}</small><b>${pn(f.lords.starLord)}</b></div><div><small>${title('ဘုတ္တိသခင်','Sub lord')}</small><b>${pn(f.lords.subLord)}</b></div><div><small>${title('ဝိဘုတ္တိသခင်','Sub-sub lord')}</small><b>${pn(f.lords.subSubLord)}</b></div></div></section>`;}
function transitTab(r){const t=state.transitResult;return`<section class="section-card"><h2>${title('ဂြိုဟ်သွား','Transit')}</h2><label class="transit-date"><span>${title('ဂြိုဟ်သွားရက်စွဲ','Transit date')}</span><input id="transit-tab-date" type="date" value="${safe(state.transitDate)}"></label><p class="helper-text">${safe(state.transitDate)} · ${title('အာယနံသ','Ayanamsa')} ${t?t.ayanamsa.toFixed(4)+'°':'—'}</p>${state.transitError?`<p class="form-error">${safe(state.transitError)}</p>`:''}</section>${t?tableCard(title('ကောဇာဂြိုဟ်တည်နေရာများ','Transit planet positions'),planetTable(t)):`<div class="chart-pending">${title('ဂြိုဟ်သွားတွက်နေပါသည်…','Calculating transit…')}</div>`}${state.moonRows.length?tableCard(title('လသွားဇယား (Moon Transit)','Moon Transit'),`<table><thead><tr><th>${title('အချိန်','Time')}</th><th>${title('တည်နေရာ','Position')}</th><th>${title('ရာသီ','Sign')}</th><th>${title('နက္ခတ်','Star')}</th><th>${title('ဘုတ္တိ','Sub')}</th></tr></thead><tbody>${state.moonRows.map(row=>`<tr><th>${pad(row.hour)}:00</th><td>${safe(degreeText(row.longitude))}</td><td>${pn(row.lords.signLord)}</td><td>${pn(row.lords.starLord)}</td><td>${pn(row.lords.subLord)}</td></tr>`).join('')}</tbody></table>`):''}`;}
function formattedReadingText(value){return String(value??'').split('\n').map(line=>{const trimmed=line.trim();const markdown=trimmed.match(/^\*\*(.+?)\*\*:?$/);const subheading=trimmed.match(/^#{1,3}\s+(.+)$/)?.[1]||markdown?.[1]||(/^[^။.!?\n]{2,64}[:：]$/.test(trimmed)?trimmed:null);return subheading?`<strong class="reading-subheading">${safe(subheading)}</strong>`:safe(line);}).join('<br>');}
function readingsScreen(){const p=state.result?.profile;if(!p)return entryScreen();if(!offlineEdition&&!kpAccessActive())return`${appHeader(title('အဟောများ','Readings'))}<main class="readings-list">${lockedFeature('readings',title('အဟောပိုင်း','Readings'))}</main>`;if(p.isHorary){if(!canReadKP('horary'))return `${appHeader(title('ဟူးရားဇာတာအဟောများ','Horary Readings'))}<main class="readings-list"><section class="kp-result-summary">${kpHoraryPayment()}</section></main>`;const question=state.questions.find(q=>q.titleMm===(p.question||p.name)||q.titleEn===(p.question||p.name));const answer=state.horaryResult;return`${appHeader(p.isTSPHorary?title('TSP အဖြေ','TSP Answer'):title('ဟူးရားဇာတာအဟောများ','Horary Readings'))}<main class="readings-list"><section class="reading-intro"><div class="reading-icon">✦</div><div><h2>${safe(p.isTSPHorary?(p.question||p.name):questionTitle(p.question||p.name))}</h2><p>${title('ရွေးထားသောမေးခွန်း၏ အဟောနှင့် ဇာတာသုံးသပ်ချက်','Prediction and chart analysis for the selected question')}</p></div></section>${answer?`<section class="kp-result-summary">${horarySummaryMarkup(p)}</section>`:''}${state.horaryBusy?`<div class="chart-pending">${p.isTSPHorary?title('TSP အဖြေ တွက်နေပါသည်…','Calculating TSP answer…'):title('ဒသာ၊ ကောဇာနှင့် စိုးမိုးဂြိုဟ်များကို စစ်ဆေးနေပါသည်…','Checking Dasha, transits and ruling planets…')}</div>`:state.horaryError?`<p class="form-error">${safe(state.horaryError)}</p>`:answer?`<section class="natal-reading-result"><h2>${safe(p.isTSPHorary?(p.question||p.name):questionTitle(p.question||p.name))}</h2><article class="natal-reading-section"><div class="reading-prediction"><strong>${title('အဟော','Prediction')}</strong><p>${formattedReadingText(answer.prediction)}</p></div>${answer.analysis?`<details class="reading-analysis"><summary>${title('ဇာတာသုံးသပ်ချက်','Chart Analysis')}</summary><p>${formattedReadingText(answer.analysis)}</p></details>`:''}</article></section>`:`<div class="chart-pending">${title('အဟောတွက်ချက်ရန် စောင့်နေပါသည်…','Preparing the reading…')}</div>`}${(!offlineEdition||kpAccessActive())?ebookCard():''}</main>`;}
  const selected=state.readingCategory&&NATAL_CATEGORIES.some(([id])=>id===state.readingCategory)?state.readingCategory:null;
  let reading=null,error='';if(selected&&canReadKP(selected)&&!state.wealthTransitBusy){try{reading=natalReading(state.result,selected,state.english);}catch(e){error=errorLabel(e,state.english);}}
  const intro=`<section class="reading-intro"><div class="reading-icon">✦</div><div><h2>${title('KP မူလဇာတာအဟောများ','KP Natal Readings')}</h2><p>${safe(p.name)} · ${title('အဟောခေါင်းစဉ်ကိုရွေး၍ အဟောနှင့် ဇာတာသုံးသပ်ချက်ကို ဖတ်ပါ။','Choose a topic to view its prediction and chart analysis.')}</p></div></section>`;
  const picker=`<label class="reading-picker"><span>${title('ကြည့်လိုသော အဟောအမျိုးအစားကို ရွေးပါ','Select a reading category')}</span><select id="natal-reading-category" ${state.kpUsageBusy?'disabled':''}><option value="">${title('အဟောအမျိုးအစားရွေးရန်','Choose a category')}</option>${NATAL_CATEGORIES.filter(([id])=>id!=='birthRectification'||kpAccessActive()).map(([id,mm,en])=>`<option value="${id}" ${selected===id?'selected':''}>${safe(title(mm,en))}${canReadKP(id)?'':title(' · ၂၀၀ ကျပ်',' · 200 MMK')}</option>`).join('')}</select></label>`;
  const output=reading?`<section class="natal-reading-result"><h2>${safe(title(NATAL_CATEGORIES.find(([id])=>id===selected)[1],NATAL_CATEGORIES.find(([id])=>id===selected)[2]))}</h2>${selected==='birthRectification'?rectificationForm():''}${reading.sections.map(section=>`<article class="natal-reading-section"><h3>${safe(title(section.mm,section.en))}</h3><div class="reading-prediction"><strong>${title('အဟော','Prediction')}</strong><p>${formattedReadingText(section.prediction)}</p>${section.periods?.length?`<div class="reading-periods"><h4>${title('ဆိုင်ရာအချိန်ကာလများ','Relevant periods')}</h4>${section.periods.map(period=>`<p><b>${safe(formatReadingPeriod(period,p,state.english))}</b>${period.kind?` · ${safe(period.kind==='risk'?title('သတိထားရန်','Caution'):period.kind==='recovery'?title('နာလန်ထူရန်','Recovery'):title('ပြန်လည်ဆပ်နိုင်ရန်','Repayment'))}`:''}</p>`).join('')}</div>`:''}</div>${section.analysis?`<details class="reading-analysis"><summary>${title('ဇာတာသုံးသပ်ချက်','Chart Analysis')}</summary><p>${formattedReadingText(section.analysisNarrative || section.analysis)}</p></details>`:''}${(!offlineEdition||kpAccessActive())?`<button type="button" class="ios-ebook-action" data-reading-ebook="${safe(section.id)}">${currentKPPlan()==='premium'?'▣':'🔒'} &nbsp;${title('ဤအဟောကို Ebook ထုတ်ရန်','Export this reading as Ebook')}</button>`:''}${state.ebookReadingId===section.id&&state.ebookUrl?`<div class="ios-reading-ebook-actions"><button type="button" class="ios-ebook-action" id="individual-ebook-read">${title('Ebook ဖတ်ရန်','Read Ebook')}</button><button type="button" class="ios-ebook-action" id="individual-ebook-share">${title('Ebook သိမ်းရန် / မျှဝေရန်','Save or Share Ebook')}</button></div>`:''}</article>`).join('')}</section>`:state.wealthTransitBusy?`<div class="chart-pending">${title('လက်ရှိကောဇာတွက်နေပါသည်…','Calculating current transits…')}</div>`:error?`<p class="form-error">${safe(error)}</p>`:'';
  return`${appHeader(title('KP မူလဇာတာအဟောများ','KP Natal Readings'))}<main class="readings-list">${intro}${picker}${state.kpUsageError?`<p class="form-error" role="alert">${safe(state.kpUsageError)}</p>`:''}${output}${(!offlineEdition||kpAccessActive())?ebookCard():''}${selected==='wealth'&&state.careerTimingBusy?`<div class="chart-pending">${title('အလုပ်အကိုင်ကာလများအတွက် ဒသာနှင့်ကောဇာကို စစ်ဆေးနေပါသည်…','Checking Dasha and transits for career periods…')}</div>`:''}</main>`;
}
function rectificationForm(){const row=(event,index)=>`<div class="rectification-event"><select data-rect-type="${index}" aria-label="${title('ဖြစ်ရပ်အမျိုးအစား','Event type')}">${RECTIFICATION_EVENTS.map(([id,mm,en])=>`<option value="${id}" ${event.type===id?'selected':''}>${safe(title(mm,en))}</option>`).join('')}</select><input data-rect-date="${index}" type="date" value="${safe(event.date)}" aria-label="${title('ဖြစ်ရပ်ရက်စွဲ','Event date')}"><button type="button" data-rect-remove="${index}" aria-label="${title('ဖြစ်ရပ်ဖျက်ရန်','Remove event')}">×</button></div>`;const result=state.rectResult;return`<section class="rectification-card"><div class="rectification-panel"><small>Current recorded birth time</small><strong>${pad(state.result.profile.day)}/${pad(state.result.profile.month)}/${state.result.profile.year} ${pad(state.result.profile.hour)}:${pad(state.result.profile.min)}:${pad(state.result.profile.sec)}</strong><label>Search range<select id="rect-range">${[5,10,15,30].map(n=>`<option value="${n}" ${state.rectRange===n?'selected':''}>+/- ${n} minutes</option>`).join('')}</select></label></div><h3>${title('ဖြစ်ပြီးသား ဘဝဖြစ်ရပ်ရက်စွဲများ','Dated life events')}</h3><p>${title('ရက်စွဲမတူသော ဖြစ်ရပ်အနည်းဆုံးနှစ်ခုထည့်ပြီး မွေးချိန်အနီးဝန်းကျင်ကို စစ်ဆေးပါ။','Enter at least two life events on different dates to compare nearby birth times.')}</p>${state.rectEvents.map(row).join('')}<div class="rectification-panel"><h3>Appearance evidence (optional)</h3>${Object.entries(RECTIFICATION_APPEARANCE).map(([key,options])=>`<label class="rectification-appearance-row"><span>${safe(key)}</span><select data-rect-appearance="${key}">${options.map(([id,mm,en])=>`<option value="${id}" ${state.rectAppearance[key]===id?'selected':''}>${safe(title(mm,en))}</option>`).join('')}</select></label>`).join('')}</div><div class="rectification-actions"><button type="button" id="rect-add">+ ${title('ဖြစ်ရပ်ထပ်ထည့်ရန်','Add event')}</button><button type="button" id="rect-search" ${state.rectBusy?'disabled':''}>${state.rectBusy?title('စစ်ဆေးနေပါသည်…','Checking…'):title('မွေးချိန်များစစ်ဆေးမည်','Compare birth times')}</button></div>${state.rectProgress?`<p class="rectification-progress">${safe(state.rectProgress)}</p>`:''}${state.rectError?`<p class="form-error">${safe(state.rectError)}</p>`:''}${result?`<div class="rectification-results"><h4>${title('စစ်ဆေးမှုရလဒ်','Comparison results')}</h4><p>${result.reliable?title('ဖြစ်ရပ်နှစ်ခုနှင့် အနည်းဆုံးကိုက်ညီသည့် မွေးချိန်များကို အောက်တွင်ပြထားပါသည်။','The times below have at least two supported event matches.'):title('ဖြစ်ရပ်နှစ်ခုကို အပြည့်အဝကိုက်ညီသည့် မွေးချိန်မတွေ့ရသေးပါ။ နောက်ထပ်ဖြစ်ရပ်ရက်စွဲများထည့်၍ စစ်ဆေးနိုင်ပါသည်။','No time has two sufficiently supported event matches yet. Add more dated events and compare again.')}</p>${result.reliable?result.candidates[0].matches.map(m=>`<p>${safe(RECTIFICATION_EVENTS.find(x=>x[0]===m.event.type)?.[state.english?2:1])} · ${safe(m.event.date)} · ${m.promise} · DBA ${[m.maha,m.bhukti,m.antara].map(x=>rectificationLordName(x,state.english)).join(' / ')} · ${m.score}%</p>`).join(''):''}${result.candidates.slice(0,5).map(candidate=>`<div class="rectification-candidate"><b>${safe(pad(candidate.profile.day))}/${safe(pad(candidate.profile.month))}/${safe(candidate.profile.year)} ${safe(pad(candidate.profile.hour))}:${safe(pad(candidate.profile.min))}</b><span>${title('ကိုက်ညီသောဖြစ်ရပ်','Supported events')}: ${candidate.supportedEventCount}/${result.usableEventCount} · ${candidate.confidence}%</span></div>`).join('')}</div>`:''}</section>`;}
function locationScreen(){return`${appHeader(title('တည်နေရာရွေးရန်','Choose Location'))}<main class="list-screen city-picker"><div class="search-box">${icon('search')}<input id="city-search" value="${safe(state.cityQuery)}" autocomplete="off" placeholder="${title('မြို့၊ မြို့နယ်၊ တိုင်း/ပြည်နယ် သို့မဟုတ် နိုင်ငံရှာရန်','Search city, township, region or country')}"><button id="city-clear" type="button" aria-label="Clear search" ${state.cityQuery?'':'hidden'}>×</button></div><p class="city-hint">${title('မြို့ရွေးလိုက်ပါက Lat, Long နှင့် မွေးသက္ကရာဇ်အလိုက် TZ ကို အလိုအလျောက်ဖြည့်ပါမည်။','Selecting a city fills latitude, longitude and the date-specific time zone.')}</p><div id="city-results" class="question-group" aria-live="polite">${cityResultsMarkup()}</div><details class="manual-city"><summary>${title('စာရင်းထဲမရှိသောမြို့ကို ကိုယ်တိုင်ထည့်ရန်','Enter a city manually')}</summary><form id="manual-city-form"><label>${title('မြို့အမည်','City name')}<input name="cityName" required maxlength="120" placeholder="${title('မြို့အမည်','City name')}"></label><div class="manual-coordinates"><label>Lat<input name="lat" type="number" step="any" min="-66" max="66" required value="${safe(state.draft.lat)}"></label><label>Long<input name="lon" type="number" step="any" min="-180" max="180" required value="${safe(state.draft.lon)}"></label><label>TZ<input name="tz" type="number" step="any" min="-12" max="14" required value="${safe(state.draft.tz)}"></label></div><button type="submit">${title('တည်နေရာသုံးမည်','Use this location')}</button></form></details><p class="city-credit"><a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">City data © GeoNames · CC BY 4.0</a></p></main>`;}
function cityResultsMarkup(){const rows=searchCities(cities,state.cityQuery),hasAll=cities.length>FAVORITE_CITIES.length;return`<h2>${safe(state.cityQuery?title(`ရှာဖွေမှုရလဒ် ${rows.length} ခုအထိ`,`Up to ${rows.length} results`):title('အကြိုက်ဆုံးနှင့် လူသုံးများသောမြို့များ','Favorite and popular cities'))}</h2>${rows.map(city=>{const index=cities.indexOf(city);return`<button class="question-row city-row" data-city="${index}"><span><b>${safe(displayCity(city))}</b><small>${Number(city.lat).toFixed(4)}, ${Number(city.lon).toFixed(4)} · UTC${Number(city.tz)>=0?'+':''}${safe(city.tz)}</small></span>${icon('chevron')}</button>`;}).join('')||`<div class="empty-card">${title('ကိုက်ညီသောမြို့ မတွေ့ပါ။ အောက်တွင် ကိုယ်တိုင်ထည့်နိုင်ပါသည်။','No matching city. Enter it manually below.')}</div>`}${state.cityLoading?`<p class="city-status">${title('မြို့စာရင်းအပြည့်အစုံ ဖတ်နေပါသည်…','Loading the full city catalog…')}</p>`:''}${state.cityError?`<p class="city-status city-error">${safe(state.cityError)} <button id="retry-city" type="button">${title('ပြန်ကြိုးစားမည်','Retry')}</button></p>`:''}${!hasAll&&!state.cityLoading&&!state.cityError?`<p class="city-status">${title('မြို့အပြည့်အစုံ ဖတ်ရန် ခဏစောင့်ပါ…','Preparing the full catalog…')}</p>`:''}`;}

function closeChannelInvite(){channelInviteOpen=false;render();}
function bindCommon(){
  document.querySelectorAll('[data-kp-paid-horary]').forEach(button=>button.addEventListener('click',()=>void openPaidKPHorary()));
  document.querySelectorAll('[data-ebook-author]').forEach(button => button.addEventListener('click', () => {
    const input = document.querySelector('#ebook-profile-name');
    const author = button.dataset.ebookAuthor === 'teacher'
      ? title('ဆရာထွန်းလင်း', 'Saya Htun Linn') : input.value.trim();
    if (!author) return input.focus();
    const choice = state.ebookAuthorChoice;
    state.ebookAuthorChoice = false;
    if (typeof choice === 'function') {
      render();
      if (state.screen === 'trisakka') void choice(author);
    } else if (choice) {
      void createReadingEbook(author);
    }
  }));
  document.querySelector('#ebook-author-cancel')?.addEventListener('click',()=>{state.ebookAuthorChoice=false;render();});

  if(offlineEdition)bindOfflineWallet(state.english, render);
  document.querySelectorAll('[data-entry-tab]').forEach(button=>button.addEventListener('click',()=>{
    if(state.screen==='entry')state.draft=readProfile(false);
    state.unlockError='';state.unlockTarget='';navigate(button.dataset.entryTab);
  }));
  document.querySelector('#key-login')?.addEventListener('click',()=>{account.open=true;account.error='';account.notice='';render();});
  document.querySelectorAll('[data-buy-plan]').forEach(button=>button.addEventListener('click',()=>document.querySelector('#plan-contact-dialog')?.showModal()));
  document.querySelector('#plan-contact-close')?.addEventListener('click',()=>document.querySelector('#plan-contact-dialog')?.close());

  document.querySelector('#account-button')?.addEventListener('click',()=>{account.open=true;account.error='';account.notice='';render();});
  document.querySelector('#account-close')?.addEventListener('click',()=>{account.open=false;render();});
  document.querySelectorAll('[data-account-mode]').forEach(button=>button.addEventListener('click',()=>{account.mode=button.dataset.accountMode;account.error='';account.notice='';render();}));
  document.querySelector('#account-signout')?.addEventListener('click',async()=>{try{await signOut();account.user=null;account.open=false;clearKPAccess();state.kpAuthorized=false;render();}catch(error){account.error=error.message;render();}});
  document.querySelector('#account-form')?.addEventListener('submit',async event=>{event.preventDefault();if(account.busy)return;const data=new FormData(event.currentTarget),email=String(data.get('email')||'').trim(),password=String(data.get('password')||'');if(account.mode==='signup'&&password!==String(data.get('confirm')||'')){account.error=title('စကားဝှက်နှစ်ခု မတူပါ။','Passwords do not match.');render();return;}account.busy=true;account.error='';try{const result=account.mode==='signup'?await emailSignUp(email,password):await emailSignIn(email,password);account.user=result.session?.user||null;if(result.session){account.open=false;}else{account.notice=title('Email မှ အတည်ပြုလင့်ခ်ကို စစ်ဆေးပါ။','Check your email for the confirmation link.');}render();}catch(error){account.error=error.message||title('အကောင့်ဝင်၍မရပါ။','Authentication failed.');render();}finally{account.busy=false;}});
  document.querySelector('[data-back]')?.addEventListener('click',goBack);
  document.querySelectorAll('[data-kp-unlock]').forEach(button=>button.addEventListener('click',()=>openKPUnlock(button.dataset.kpUnlock)));
  document.querySelector('#kp-unlock-close')?.addEventListener('click',()=>{state.unlockOpen=false;state.unlockError='';render();});
  document.querySelector('#kp-unlock-form')?.addEventListener('submit',async event=>{
    event.preventDefault();
    if(state.unlockBusy)return;
    const data=new FormData(event.currentTarget),code=String(data.get('code')||'').trim();
    const kyatKey=offlineEdition?kyatKeyFromInput(code):null;
    state.unlockBusy=true;state.unlockError='';
    const form=event.currentTarget;
    if(offlineEdition){setOfflineKeyBusy(form,true);form.querySelector('.key-error')?.remove();}
    else form.querySelector('button[type="submit"]').disabled=true;
    try{
      if(kyatKey!==null){
        const result=await redeemOfflineKyatKey(kyatKey);
        if(!result.recovered && result.credited){
          const fmtMm=new Intl.NumberFormat('my-MM-u-nu-mymr').format(result.credited)+' ကျပ်';
          const fmtEn='MMK '+new Intl.NumberFormat('en-US').format(result.credited);
          const balMm=new Intl.NumberFormat('my-MM-u-nu-mymr').format(result.balance)+' ကျပ်';
          const balEn='MMK '+new Intl.NumberFormat('en-US').format(result.balance);
          recordLocalBillingNotification({type:'topup',titleMm:`ငွေဖြည့်ပြီးပါပြီ · ${fmtMm}`,titleEn:`Top-Up Successful · ${fmtEn}`,bodyMm:`လက်ကျန်ကျပ်ငွေ ${balMm} ရှိပါပြီ။`,bodyEn:`Current Kyat balance: ${balEn}.`,actionTab:'wallet'});
        }
        state.unlockOpen=false;state.unlockBusy=false;
        if(state.screen==='wallet')render();
        else navigate('wallet');
        showOfflineKyatKeyResult(state.english,result);
        return;
      }
      const license=await verifyKPKey(code);
      if(license){
        const sys=String(license.system||'kp').toUpperCase();
        recordLocalBillingNotification({type:'key',titleMm:`${sys} Plan Key ဖွင့်ပြီးပါပြီ`,titleEn:`${sys} Plan Key Activated`,bodyMm:license.lifetime?'တစ်သက်တာ အသုံးပြုခွင့် ဖွင့်လှစ်ပြီးပါပြီ။':'Plan Key ကို စက်ထဲတွင် အောင်မြင်စွာ ဖွင့်လှစ်ပြီးပါပြီ။',bodyEn:license.lifetime?'Lifetime access has been activated on this device.':'Plan Key has been activated on this device.',actionTab:'plans'});
      }
      state.kpAuthorized=offlineEdition?hasKPAccess():true;state.unlockOpen=false;state.unlockError='';
      const target=state.unlockTarget;state.unlockBusy=false;render();
      if(target==='readings'&&state.kpAuthorized){navigate('readings');if(state.result?.profile.isHorary&&!state.horaryResult)void refreshHoraryReading();}
      if(offlineEdition)showOfflineKeyResult(state.english,{ license });
    }catch(error){
      if(kyatKey!==null){
        setOfflineKeyBusy(form,false);
        showOfflineKyatKeyResult(state.english,null,error);
        return;
      }
      const code=String(error.message||'');
      state.unlockError=offlineEdition ? '' :code==='ALREADY_CLAIMED'?title('ဤ Key ကို အခြားအကောင့်နှင့် ချိတ်ထားပြီးပါပြီ။','This key is already linked to another account.'):code==='LOGIN_REQUIRED'?title('အရင် အကောင့်ဝင်ပါ။','Log in first.'):['INVALID_OR_EXPIRED_KEY','INVALID_CODE','EXPIRED','KEY_PLAN_MISMATCH','CODE_USED_OR_INVALID','INVALID_PLAN_SELECTION'].includes(code)?title('Plan Key မမှန်ပါ၊ အသုံးပြုပြီးသားဖြစ်ပါသည်၊ သို့မဟုတ် သက်တမ်းကုန်နေပါပြီ။','The plan key is invalid, already used, or expired.'):title('Key စစ်ဆေးမှု မအောင်မြင်ပါ။ အင်တာနက်ကိုစစ်ပြီး ထပ်စမ်းပါ။','Key verification failed. Check your connection and try again.');
      state.unlockBusy=false;
      render();
      const input=document.querySelector('#kp-key');
      if(offlineEdition){
        if(input)input.value=String(data.get('code')||'').trim();
        showOfflineKeyResult(state.english,{ error:code });
      }
    }finally{state.unlockBusy=false;const submit=document.querySelector('#kp-unlock-form button[type="submit"]');if(submit)submit.disabled=false;}
  });
}
function bindEntry(){
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{state.draft=readProfile(false);state.mode=b.dataset.mode;state.draft.isHorary=state.mode==='horary';render();}));
  document.querySelector('#language')?.addEventListener('change',e=>{state.english=e.target.checked;localStorage.setItem('astrok.kp.web.lang',state.english?'en':'my');render();});
  document.querySelector('#question-picker')?.addEventListener('click',()=>{
    state.draft=readProfile(false);
    navigate('questions');
  });
  document.querySelector('[name="tspQuestion"]')?.addEventListener('input',event=>{
    state.customTSPQuestion=event.target.value;
  });
  document.querySelector('[name="isTSPHorary"]')?.addEventListener('change',event=>{
    const enabled=event.target.checked;
    state.draft=readProfile(false);
    render();
    document.querySelector(enabled?'[name="tspQuestion"]':'[name="isTSPHorary"]')?.focus({preventScroll:true});
  });
  document.querySelector('#saved-button')?.addEventListener('click',()=>navigate('saved'));
  document.querySelector('#location-button')?.addEventListener('click',()=>{state.draft=readProfile(false);navigate('location');});
  document.querySelectorAll('[data-hemi]').forEach(b=>b.addEventListener('click',()=>{const input=document.querySelector(`[name="${b.dataset.hemi}"]`);input.value=String(Number(input.value||0)*-1);b.textContent=input.name==='lat'?(Number(input.value)<0?'S':'N'):(Number(input.value)<0?'W':'E');}));
  document.querySelector('#chart-form')?.addEventListener('submit',async e=>{e.preventDefault();try{state.draft=readProfile(true);const owner=account.user?.id;navigate('calculating');state.result=await calculate(state.draft);state.resultOwner=owner;clearEbook();state.ebookNotice='';state.ebookError='';state.desktopDashaSelection=null;state.wealthTransitBusy=false;state.careerTimingBusy=false;state.resultTab='chart';state.readingCategory=null;state.horaryResult=null;state.horaryError='';state.horaryBusy=false;state.horaryRequest++;state.chartSaveNotice='';state.kpUsageError='';state.transitResult=null;state.transitError='';state.timingLords=null;state.timingResult=null;state.timingError='';const localNow=new Date(Date.now()+Number(state.draft.tz)*3600000);state.transitDate=localNow.toISOString().slice(0,10);state.transitTime=localNow.toISOString().slice(11,16);state.screen='result';history.replaceState({screen:'result'},'','#result');render();if(!state.draft.isHorary){void updateTransit();void refreshTimingLords();}}catch(error){state.screen='entry';render();const box=document.querySelector('#form-error');if(box){box.textContent=errorLabel(error,state.english);box.hidden=false;}}});
}
function readProfile(validate=true){
  const form=document.querySelector('#chart-form');
  if(!form)return state.draft;
  const d=Object.fromEntries(new FormData(form).entries());
  const [hour='0',min='0',sec='0']=String(d.time||'00:00:00').split(':');
  const isHorary=state.mode==='horary';
  const isTSPHorary=isHorary&&d.isTSPHorary==='on';
  const question=isHorary
    ? (isTSPHorary?String(d.tspQuestion??state.customTSPQuestion).trim():state.selectedQuestion)
    : '';
  const name=isHorary
    ? (isTSPHorary?question:questionTitle(question))
    : String(d.name||'').trim();
  if(validate&&!name)throw new Error(isTSPHorary
    ? title('TSP မေးခွန်း ရိုက်ထည့်ပါ။','Enter a TSP question.')
    : title('အမည်ထည့်ပါ။','Enter a name.'));
  return {...state.draft,name,question,inLawOwner:d.inLawOwner??(validate?'':state.draft.inLawOwner),day:d.day,month:d.month,year:d.year,hour,min,sec,lat:d.lat,lon:d.lon,tz:d.tz,
    ayanamsaIndex:Number(d.ayanamsaIndex),horaryNumber:d.horaryNumber||'1',horaryNumberSystem:Number(d.horaryNumberSystem)||249,isHorary,isTSPHorary};
}
function bindQuestions(){const s=document.querySelector('#question-search');s?.addEventListener('input',e=>{state.questionSearch=e.target.value;render();requestAnimationFrame(()=>{const n=document.querySelector('#question-search');n?.focus();n?.setSelectionRange(n.value.length,n.value.length);});});document.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',()=>{state.selectedQuestion=b.dataset.question;state.draft.name=questionTitle(state.selectedQuestion);state.draft.question=state.selectedQuestion;history.back();}));}
function bindSaved(){document.querySelectorAll('[data-open-saved]').forEach(b=>b.addEventListener('click',()=>{const p=state.saved.find(x=>profileID(x)===b.dataset.openSaved);if(!p)return;state.draft={...p};state.mode=p.isHorary?'horary':'natal';if(p.isTSPHorary){state.customTSPQuestion=p.question||p.name||'';}
    else if(p.isHorary){state.selectedQuestion=p.question||p.name;}
    state.screen='entry';history.pushState({screen:'entry'},'','#entry');render();}));document.querySelectorAll('[data-delete-saved]').forEach(b=>b.addEventListener('click',()=>{const removed=state.saved.find(p=>profileID(p)===b.dataset.deleteSaved);state.saved=state.saved.filter(p=>profileID(p)!==b.dataset.deleteSaved);if(removed&&account.user){const uid=account.user.id;localStorage.setItem(deletedChartsKey(uid),JSON.stringify([...new Set([...deletedCharts(uid),chartKey(removed)])]));}persistSavedCharts();render();}));}
function saveResultChart(){
  const p=state.result?.profile;
  if(!p||state.saved.some(item=>profileID(item)===profileID(p)))return true;
  const previous=state.saved;
  try{
    const userId=account.user?.id;
    if(userId)localStorage.setItem(deletedChartsKey(userId),JSON.stringify(deletedCharts(userId).filter(key=>key!==chartKey(p))));
    state.saved=[p,...previous];
    persistSavedCharts();
    return true;
  }catch{
    state.saved=previous;
    return false;
  }
}
function bindResultActions(){
  document.querySelector('#chart-two-jpg')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    const status = document.querySelector('#chart-two-status');
    button.disabled = true;
    status.textContent = title('ပုံထုတ်နေပါတယ်…','Creating image…');
    try {
      const result = await exportChartTwo(document.querySelector('.ios-chart-two'));
      const messages = {
        saved: title('Pictures/AstroK Pro ထဲမှာ JPG ပုံ သိမ်းပြီးပါပြီ။','JPG saved in Pictures/AstroK Pro.'),
        download: title('JPG ပုံကို ဒေါင်းလုဒ်လုပ်ပေးနေပါတယ်။','Downloading JPG.'),
        update: title('ပုံသိမ်းရန် Android App ကို Update လုပ်ပေးပါ။','Update the Android app to save images.'),
        permission: title('ဖိုင်သိမ်းခွင့်ပေးပြီး ထပ်နှိပ်ပါ။','Allow storage access and try again.')
      };
      if (!Object.hasOwn(messages, result)) throw new Error('Save failed');
      status.textContent = messages[result];
    } catch {
      status.textContent = title('ပုံသိမ်းမရသေးပါ။ ထပ်စမ်းပေးပါ။','Could not save the image. Please try again.');
    } finally {
      button.disabled = false;
    }
  });
  const p=state.result?.profile;
  if(!p)return;
  if(!saveResultChart())state.chartSaveNotice=title('ဇာတာသိမ်းမရသေးပါ။ ထပ်စမ်းပေးပါ။','Unable to save the chart. Please try again.');
  const saveButton=document.querySelector('#kp-save-result');
  if(state.saved.some(item=>profileID(item)===profileID(p))&&saveButton)saveButton.textContent=title('ဇာတာသိမ်းပြီး ✓','Chart saved ✓');
  saveButton?.addEventListener('click',()=>{
    state.chartSaveNotice=saveResultChart()
      ?title('သိမ်းထားသောဇာတာများထဲမှာ ပြန်ကြည့်နိုင်ပါတယ်။','Find this chart in Saved Charts.')
      :title('ဇာတာသိမ်းမရသေးပါ။ ထပ်စမ်းပေးပါ။','Unable to save the chart. Please try again.');
    render();
  });
  document.querySelector('#kp-result-pdf')?.addEventListener('click',()=>{
    if(currentKPPlan()!=='premium'){openKPUnlock('ebook');return;}
    state.readingCategory=null;
    state.ebookTargetReadingId=null;
    state.ebookAuthorChoice=true;
    render();
  });
  document.querySelector('#retry-horary-summary')?.addEventListener('click',()=>void refreshHoraryReading());
  if(p.isHorary&&kpAccessActive()&&!state.horaryBusy&&!state.horaryResult&&!state.horaryError){
    const chart=state.result;
    queueMicrotask(()=>{
      if(state.screen==='result'&&state.result===chart&&!state.horaryResult&&!state.horaryError)void refreshHoraryReading();
    });
  }
}

function bindResult(){bindResultActions();document.querySelector('#dashboard-dasha-current')?.addEventListener('click',()=>{state.desktopDashaSelection=null;const scroll=window.scrollY;render();window.scrollTo(0,scroll);});document.querySelectorAll('[data-dasha-level]').forEach(button=>button.addEventListener('click',()=>{const level=Number(button.dataset.dashaLevel),index=Number(button.dataset.dashaIndex);state.desktopDashaSelection=[...(state.desktopDashaSelection||[])].slice(0,level);state.desktopDashaSelection[level]=index;const scroll=window.scrollY;render();window.scrollTo(0,scroll);}));document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{state.resultTab=b.dataset.tab;render();requestAnimationFrame(()=>document.querySelector(`[data-tab="${state.resultTab}"]`)?.scrollIntoView({inline:'center',block:'nearest'}));}));for(const [id,key,allowed] of [['#chart-style','style',CHART_STYLES],['#chart-theme','theme',CHART_THEMES],['#chart-layer','layer',['natal','overlay']],['#chart-house','house',Array.from({length:12},(_,i)=>i+1)]])document.querySelector(id)?.addEventListener('change',event=>{const value=key==='house'?Number(event.target.value):event.target.value;if(!allowed.includes(value))return;state.chartDisplay[key]=value;localStorage.setItem(CHART_DISPLAY_KEY,JSON.stringify(state.chartDisplay));render();});document.querySelector('#method-select')?.addEventListener('change',event=>{state.selectedMethod=event.target.value;render();});document.querySelector('#transit-tab-date')?.addEventListener('change',event=>{state.transitDate=event.target.value;void updateTransit();});document.querySelector('#timing-body')?.addEventListener('change',event=>{state.timingBody=event.target.value;state.timingLords=null;state.timingResult=null;void refreshTimingLords();});for(const [id,key] of [['#timing-sign','signLord'],['#timing-star','starLord'],['#timing-sub','subLord']])document.querySelector(id)?.addEventListener('change',event=>{state.timingLords={...(state.timingLords||{}),[key]:event.target.value};state.timingResult=null;});for(const id of ['#transit-date','#transit-time'])document.querySelector(id)?.addEventListener('change',()=>{state.transitDate=document.querySelector('#transit-date')?.value||state.transitDate;state.transitTime=document.querySelector('#transit-time')?.value||state.transitTime;state.timingLords=null;state.timingResult=null;void refreshTimingLords();});document.querySelector('#transit-calculate')?.addEventListener('click',()=>{state.transitDate=document.querySelector('#transit-date')?.value||state.transitDate;state.transitTime=document.querySelector('#transit-time')?.value||state.transitTime;state.timingLords={signLord:document.querySelector('#timing-sign')?.value,starLord:document.querySelector('#timing-star')?.value,subLord:document.querySelector('#timing-sub')?.value};void searchTiming();});document.querySelector('#readings-button')?.addEventListener('click',()=>{if(!offlineEdition&&!kpAccessActive()){openKPUnlock('readings');return;}navigate('readings');if(state.result?.profile.isHorary&&canReadKP('horary')&&!state.horaryResult)void refreshHoraryReading();});}
function timingStart(){const [y,m,d]=state.transitDate.split('-').map(Number),[h,min]=state.transitTime.split(':').map(Number);return new Date(Date.UTC(y,m-1,d,h,min,0)-Number(state.result.profile.tz)*3600000);}
async function refreshTimingLords(){try{const body=state.timingBody,date=timingStart(),result=state.result;const lords=await currentTimingLords(body,date,result.profile);if(result!==state.result||body!==state.timingBody)return;state.timingLords=lords;if(state.screen==='result'&&(state.resultTab==='chart'||window.matchMedia('(min-width:900px)').matches))render();}catch(error){state.timingError=errorLabel(error,state.english);render();}}
async function searchTiming(){state.timingSearching=true;state.timingResult=null;state.timingError='';render();try{const l=state.timingLords;state.timingResult=await findNextTiming({body:state.timingBody,signLord:l.signLord,starLord:l.starLord,subLord:l.subLord,from:timingStart(),profile:state.result.profile});}catch(error){state.timingError=errorLabel(error,state.english);}finally{state.timingSearching=false;if(state.screen==='result'&&(state.resultTab==='chart'||window.matchMedia('(min-width:900px)').matches))render();}}
async function updateTransit(){const natal=state.result;if(!natal||natal.profile.isHorary||!state.transitDate)return;const request=++state.transitRequest,[year,month,day]=state.transitDate.split('-'),[hour,min]=state.transitTime.split(':');state.transitResult=null;state.moonRows=[];state.transitError='';if(state.screen==='result'&&(window.matchMedia('(min-width:900px)').matches||['chart','ruling'].includes(state.resultTab)))render();try{const transit=await calculate({...natal.profile,name:'ကောဇာ',year,month,day,hour,min,sec:'0',isHorary:false,isTSPHorary:false});if(state.result!==natal||request!==state.transitRequest)return;state.transitResult=transit;if(state.screen==='result'&&(window.matchMedia('(min-width:900px)').matches||['chart','ruling'].includes(state.resultTab)))render();const rows=[];for(let h=0;h<24;h++){const date=new Date(Date.UTC(Number(year),Number(month)-1,Number(day),h)-Number(natal.profile.tz)*3600000);const longitude=await transitLongitudeAt(date,natal.profile,'တနင်္လာ');rows.push({hour:h,longitude,lords:lordsFor(longitude)});}if(request!==state.transitRequest)return;state.moonRows=rows;if(state.screen==='result'&&window.matchMedia('(min-width:900px)').matches)render();}catch(error){if(request!==state.transitRequest)return;state.transitError=errorLabel(error,state.english);if(state.screen==='result'&&(window.matchMedia('(min-width:900px)').matches||['chart','ruling'].includes(state.resultTab)))render();}}
async function refreshWealthTransits(){
  const chart=state.result;if(!chart||state.wealthTransitBusy)return;
  const request=(state.wealthTransitRequest||0)+1;state.wealthTransitRequest=request;state.wealthTransitBusy=true;render();
  try{const date=new Date(),names=[[4,'ကြာသပတေး'],[6,'စနေ'],[7,'ရာဟု']];const entries=await Promise.all(names.map(async([index,name])=>[index,await transitLongitudeAt(date,chart.profile,name)]));if(state.result===chart&&state.wealthTransitRequest===request)chart.wealthTransitLongitudes=Object.fromEntries(entries);}
  catch(error){if(state.result===chart&&state.wealthTransitRequest===request)state.wealthTransitError=errorLabel(error,state.english);}
  finally{if(state.result===chart&&state.wealthTransitRequest===request){state.wealthTransitBusy=false;if(state.screen==='readings')render();}}
}
async function refreshCareerTiming(){
  const chart=state.result;if(!chart||chart.careerFocusedTiming||state.careerTimingBusy)return;
  const request=(state.careerTimingRequest||0)+1;state.careerTimingRequest=request;state.careerTimingBusy=true;
  try{const timing=await iosCareerFocusedTiming(chart,null);if(state.result===chart&&state.careerTimingRequest===request)chart.careerFocusedTiming=timing||{mm:null,en:null};}
  catch(error){if(state.result===chart&&state.careerTimingRequest===request)state.careerTimingError=errorLabel(error,state.english);}
  finally{if(state.result===chart&&state.careerTimingRequest===request){state.careerTimingBusy=false;if(state.screen==='readings'&&state.readingCategory==='wealth')render();}}
}
async function refreshForeignTravelTiming(){
  const chart=state.result;if(!chart||chart.foreignTravelTiming||state.foreignTravelTimingBusy)return;
  const profiles=planetSignifications(chart);
  if(iosForeignTravelReading(chart,profiles,false).score<55)return;
  const request=(state.foreignTravelTimingRequest||0)+1;state.foreignTravelTimingRequest=request;state.foreignTravelTimingBusy=true;
  try{const timing=await iosForeignTravelTiming(chart,profiles);if(state.result===chart&&state.foreignTravelTimingRequest===request)chart.foreignTravelTiming=timing;}
  catch(error){if(state.result===chart&&state.foreignTravelTimingRequest===request)state.foreignTravelTimingError=errorLabel(error,state.english);}
  finally{if(state.result===chart&&state.foreignTravelTimingRequest===request){state.foreignTravelTimingBusy=false;if(state.screen==='readings'&&state.readingCategory==='foreignTravel')render();}}
}
function calculateHoraryReport(chart,english) {
  if(chart.profile.isTSPHorary)return tspReading(chart,english);
  const question=chart.profile.question||chart.profile.name;
  const rule=state.questions.find(item=>item.titleMm===question||item.titleEn===question);
  if(!rule)throw new Error(title('မေးခွန်းကို စာရင်းထဲတွင် မတွေ့ပါ။','Question not found in the catalog.'));
  return horaryReading(chart,rule,english);
}

async function refreshHoraryReading(){
  const chart=state.result;
  if(!chart?.profile.isHorary||state.horaryBusy||!canReadKP('horary'))return;
  const request=++state.horaryRequest;
  state.horaryBusy=true;
  state.horaryResult=null;
  state.horaryError='';
  render();
  try {
    const reading=await calculateHoraryReport(chart,state.english);
    if(chart===state.result&&request===state.horaryRequest)state.horaryResult=reading;
  }catch(error){
    if(chart===state.result&&request===state.horaryRequest)state.horaryError=errorLabel(error,state.english);
  }finally{
    if(chart===state.result&&request===state.horaryRequest){
      state.horaryBusy=false;
      if(state.screen==='readings'||state.screen==='result')render();
    }
  }
}
function bindEbookReader(){document.querySelector('#ebook-reader-close')?.addEventListener('click',()=>goBack());document.querySelector('#ebook-reader-share')?.addEventListener('click',()=>void shareReadingEbook());}
function bindReadings(){
  document.querySelector('#ebook-cover-color')?.addEventListener('input',e=>{state.ebookColor=e.target.value;localStorage.setItem('astrok.kp.ebook.color',state.ebookColor);if(state.ebookUrl)clearEbook();});
  document.querySelector('#ebook-create')?.addEventListener('click',()=>{if(currentKPPlan()!=='premium'){openKPUnlock('ebook');return;}if(state.readingCategory==='birthRectification'){void createReadingEbook('');return;}state.ebookTargetReadingId=null;state.ebookAuthorChoice=true;render();});
  document.querySelectorAll('[data-reading-ebook]').forEach(button=>button.addEventListener('click',()=>{if(currentKPPlan()!=='premium'){openKPUnlock('ebook');return;}state.ebookTargetReadingId=button.dataset.readingEbook;state.ebookAuthorChoice=true;render();}));
  document.querySelector('#ebook-read')?.addEventListener('click',()=>navigate('ebookReader'));
  document.querySelector('#ebook-share')?.addEventListener('click',()=>void shareReadingEbook());
  document.querySelector('#individual-ebook-read')?.addEventListener('click',()=>navigate('ebookReader'));
  document.querySelector('#individual-ebook-share')?.addEventListener('click',()=>void shareReadingEbook());

  document.querySelector('#natal-reading-category')?.addEventListener('change',async event=>{
    if(state.kpUsageBusy)return;
    const category=event.target.value||null, chart=state.result;
    state.kpUsageError='';
    if(category&&!canReadKP(category)){
      if(!offlineEdition||category==='birthRectification'||!NATAL_CATEGORIES.some(([id])=>id===category))return;
      state.kpUsageBusy=true;
      render();
      try{
        const reading=natalReading(chart,category,state.english);
        if(!reading.sections.length)throw new Error(title('အဟောမရသေးပါခင်ဗျာ။','No reading is available.'));
        if(!await chargeReading('kpNatal',[profileID(chart.profile),category],state.english))return;
        recordPaidKPReading(chart,category);
      }catch(error){
        state.kpUsageError=['INSUFFICIENT_FUNDS','NETWORK_REQUIRED','WRONG_DEVICE','OFFLINE_CREDIT_REQUIRED'].includes(error?.message)
          ?usageError(error,state.english):errorLabel(error,state.english);
        return;
      }finally{
        state.kpUsageBusy=false;
        if(state.result===chart&&state.screen==='readings')render();
      }
    }
    if(state.result!==chart||state.screen!=='readings')return;
    clearEbook();
    state.readingCategory=category;
    state.rectResult=null;
    state.rectError='';
    render();
    if(category==='wealth'){void refreshWealthTransits();void refreshCareerTiming();}
    if(category==='foreignTravel')void refreshForeignTravelTiming();
  });
  document.querySelectorAll('[data-rect-type]').forEach(el=>el.addEventListener('change',event=>{state.rectEvents[Number(el.dataset.rectType)].type=event.target.value;clearEbook();state.rectResult=null;}));
  document.querySelectorAll('[data-rect-date]').forEach(el=>el.addEventListener('change',event=>{state.rectEvents[Number(el.dataset.rectDate)].date=event.target.value;clearEbook();state.rectResult=null;}));
  document.querySelectorAll('[data-rect-remove]').forEach(el=>el.addEventListener('click',()=>{if(state.rectEvents.length<=2)return;state.rectEvents.splice(Number(el.dataset.rectRemove),1);clearEbook();state.rectResult=null;render();}));
  document.querySelector('#rect-add')?.addEventListener('click',()=>{if(state.rectEvents.length<4)state.rectEvents.push({type:'education',date:''});render();});
  document.querySelector('#rect-range')?.addEventListener('change',e=>{state.rectRange=Number(e.target.value);});document.querySelectorAll('[data-rect-appearance]').forEach(el=>el.addEventListener('change',e=>{state.rectAppearance[e.target.dataset.rectAppearance]=e.target.value;}));document.querySelector('#rect-search')?.addEventListener('click',async()=>{clearEbook();state.rectBusy=true;state.rectError='';state.rectResult=null;state.rectProgress=title('မွေးချိန်များစစ်ဆေးနေပါသည်…','Comparing birth times…');render();try{state.rectResult=await rectifyBirthTime(state.result.profile,state.rectEvents,{rangeMinutes:state.rectRange,appearance:state.rectAppearance,onProgress:(done,total)=>{state.rectProgress=title(`မွေးချိန် ${done}/${total} စစ်ပြီး`,`Compared ${done}/${total} birth times`);}});}catch(error){state.rectError=errorLabel(error,state.english);}finally{state.rectBusy=false;state.rectProgress='';if(state.screen==='readings')render();}});
}
function bindLocation(){const results=document.querySelector('#city-results'),input=document.querySelector('#city-search');let searchTimer;const redraw=()=>{if(results)results.innerHTML=cityResultsMarkup();document.querySelector('#city-clear').hidden=!state.cityQuery;};const load=async()=>{if(cities.length>FAVORITE_CITIES.length||state.cityLoading)return;state.cityLoading=true;state.cityError='';redraw();try{cities=await loadCityCatalog();}catch(error){state.cityError=errorLabel(error,state.english);}finally{state.cityLoading=false;if(state.screen==='location')redraw();}};results?.addEventListener('click',event=>{const button=event.target.closest('[data-city]');if(button){const city=cities[Number(button.dataset.city)];if(!city)return;state.draft={...state.draft,cityName:displayCity(city),lat:String(city.lat),lon:String(city.lon),tz:String(offsetForCity(city,state.draft)),timeZoneId:city.timeZoneId||''};state.cityQuery='';history.back();return;}if(event.target.closest('#retry-city'))void load();});input?.addEventListener('input',event=>{state.cityQuery=event.target.value;clearTimeout(searchTimer);searchTimer=setTimeout(redraw,120);});document.querySelector('#city-clear')?.addEventListener('click',()=>{state.cityQuery='';input.value='';redraw();input.focus();});document.querySelector('#manual-city-form')?.addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;if(!form.reportValidity())return;const data=Object.fromEntries(new FormData(form).entries());state.draft={...state.draft,cityName:data.cityName.trim(),lat:data.lat,lon:data.lon,tz:data.tz,timeZoneId:''};state.cityQuery='';history.back();});void load();}
function formatDate(value){return new Intl.DateTimeFormat(state.english?'en-GB':'my-MM',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(value));}

const hasAuthCallback=/[?&#](access_token|refresh_token|code|type=recovery|error_description)=/.test(location.href);
if(!offlineEdition)authClient.auth.onAuthStateChange((event,session)=>{const previousUser=account.user?.id;account.user=session?.user||null;account.busy=false;if(session)account.open=false;if(event==='PASSWORD_RECOVERY'){enterPasswordRecoveryMode();state.screen='profile';history.replaceState({screen:'profile'},'','#profile');}else if(event==='SIGNED_IN'&&/[?&#](access_token|code)=/.test(location.href)){history.replaceState({screen:state.screen},'',`${location.pathname}#${state.screen}`);}if(previousUser!==account.user?.id){clearKPAccess();state.kpAuthorized=false;if(account.user){const userId=account.user.id;restoreAccountCharts(userId);setTimeout(async()=>{const [active]=await Promise.all([restoreKPAccess(),loadCloudProfile(userId),refreshUnreadNotifications(userId)]);if(userId===account.user?.id){state.kpAuthorized=active;render();}},0);}else{clearCachedProfile();state.saved=localCharts();}}render();});
void initAutoBackup(()=>{syncProfileFromStorage();state.saved=localCharts();state.chartDisplay=savedChartDisplay();state.english=localStorage.getItem('astrok.kp.web.lang')==='en';initFontScale();void refreshWallet();});initFontScale();const initialHash=location.hash.slice(1);state.screen=['home','community','consultation','wallet','profile','notifications','entry','plans','key','guide','numerology','gypsy','trisakka','msann','thawuthti','muhurat','tarot','destiny-matrix','vargas','books','courses'].includes(initialHash)?initialHash:'home';channelInviteOpen=false;
const resumed=hasAndroidBridge() && resumeUpdate(restoreMuhurat);
if(resumed)state.screen=resumed;
if(offlineEdition||!hasAuthCallback)history.replaceState({screen:state.screen,resumed:!!resumed},'',`#${state.screen}`);render();
if(offlineEdition){
  initOfflineWalletConnection();
  void refreshWallet();
  const updateKeyPlans=()=>refreshPurchasedPlans(state.english,currentWallet());
  setInterval(updateKeyPlans,1000);
  document.addEventListener('visibilitychange',updateKeyPlans);
  window.addEventListener('storage',event=>{
    if(event.key==='astrok.offline.licenses.v1')void restoreKPAccess().then(active=>{
      state.kpAuthorized=active;
      updateKeyPlans();
    });
  });
}
else void (async()=>{try{const cb=await completeAuthCallbackFromUrl();if(cb?.error){setAuthErrorBanner(cb.error);state.screen='profile';}else if(cb?.recovery){enterPasswordRecoveryMode();state.screen='profile';}const {data:initialAuth}=await authClient.auth.getSession();const user=cb?.session?.user||initialAuth?.session?.user||null;if(user){const changed=user.id!==account.user?.id;if(changed){account.user=user;restoreAccountCharts(user.id);}const [active]=await Promise.all([restoreKPAccess(),loadCloudProfile(user.id),refreshUnreadNotifications(user.id)]);if(account.user?.id===user.id)state.kpAuthorized=active;}}catch{}finally{render();}})();
void loadQuestions().then(()=>{if(state.screen==='entry'&&state.mode==='horary')render();});
if ('serviceWorker' in navigator && !hasAndroidBridge()) window.addEventListener('load',()=>navigator.serviceWorker.register(`${import.meta.env?.BASE_URL || './'}sw.js`).catch(()=>{}));

window.matchMedia('(min-width:900px)').addEventListener('change',()=>{if(state.screen==='result')render();});
