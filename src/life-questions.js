import { kpFocus } from './kp-life-focus.js';
import { dashaTimeline } from './kp-dasha.js';
import { planetSignifications } from './kp-analysis.js';

// Question, English heading, practical reading, English reading, house themes, timing.
const rows = [
['အသက်ဘယ်လောက်ရှည်မလဲ','Lifespan','သက်တမ်းကို နှစ်နဲ့ဖြတ်မပြောနိုင်ပါဘူး။ ကိုယ့်မိသားစုရဲ့ ကျန်းမာရေးရာဇဝင်ကို သိထားပြီး အသက်အရွယ်နဲ့ကိုက်တဲ့ စစ်ဆေးမှုတွေကို ဆရာဝန်နဲ့ တိုင်ပင်ပါ။','A chart cannot determine lifespan. Discuss family history and routine screening with a clinician.'],
['နာတာရှည်ရောဂါ ဖြစ်နိုင်သလား','Chronic illness','ရောဂါရှိမရှိကို ဇာတာနဲ့ မသတ်မှတ်နိုင်ပါဘူး။ မကြာခဏပြန်ဖြစ်တဲ့ လက္ခဏာရှိရင် ဘယ်အချိန်မှာ စဖြစ်တယ်၊ ဘယ်လောက်ကြာတယ်ဆိုတာ မှတ်ထားပြီး ဆရာဝန်ကို ပြောပြပါ။','Track recurring symptoms and discuss them with a clinician. A chart cannot diagnose illness.'],
['ပြင်းထန်တဲ့ မတော်တဆမှု ကြုံရနိုင်လား','Serious accidents','ပြင်းထန်တဲ့ထိခိုက်မှုကို ကြိုမသိနိုင်ပါဘူး။ ခရီးရှည်မောင်းတဲ့အခါ အိပ်ရေးပျက်နေသလား၊ လုပ်ငန်းခွင်မှာ အကာအကွယ်ပစ္စည်း စုံသလားဆိုတာ အရင်စစ်ပါ။','Accidents cannot be foretold. Check fatigue before driving and protective equipment at work.'],
['ဥပစ္ဆေဒကကံနဲ့ အသက်ဆုံးနိုင်လား','Sudden death','သေဆုံးပုံကို ဇာတာနဲ့ အတည်ပြုလို့မရပါဘူး။ ဒသာတစ်ခုကြောင့် အန္တရာယ်မလွဲမသွေကြုံမယ်လို့ စိုးရိမ်မနေပါနဲ့။','A planetary period cannot establish a cause or date of death.'],
['ကိုယ့်ကိုယ်ကို ထိခိုက်မယ့်ကံ ရှိသလား','Personal safety','ဒါဟာ ကံကြမ္မာက သတ်မှတ်ထားတဲ့အရာ မဟုတ်ပါဘူး။ အခု ကိုယ့်ကိုယ်ကို ထိခိုက်ချင်စိတ်ရှိနေရင် တစ်ယောက်တည်းမနေဘဲ ယုံကြည်ရသူကို ချက်ချင်းပြောပါ။ အန္တရာယ်နီးနေရင် အနီးဆုံးအရေးပေါ်ဌာနကို သွားပါ။','Self-harm is not fate. If you feel at risk, stay with someone you trust and seek immediate emergency care if in danger.'],
['ဝတ်ဖြူစင်ကြယ်နဲ့ တရားအားထုတ်ဖြစ်မလား','Spiritual practice','တရားရိပ်သာဝင်ဖို့ စိတ်ကူးထားရင် ရက်တိုကနေ စကြည့်ပါ။ နေ့စဉ်အကျင့်ဖြစ်လာမှ ရက်ရှည်ဝင်ဖို့ အချိန်ပိုပေးနိုင်ပါလိမ့်မယ်။','Try a short retreat before committing to a longer one.',[9,12,5]],
['နိုင်ငံရေးနဲ့ လူထုအကျိုးဆောင်အလုပ် သင့်လား','Public life','ရပ်ရွာကိစ္စတစ်ခုကို တာဝန်ယူကြည့်ပါ။ လူတွေကြားက သဘောထားကွဲလွဲမှုကို ညှိပေးနိုင်တာက လူထုရှေ့ထွက်ပြောနိုင်တာလောက်ပဲ အရေးကြီးပါတယ်။','Test public service through a community project that requires negotiation.',[10,11,3,6]],
['ဘယ်လောက်အထိ ကြွယ်ဝနိုင်မလဲ','Wealth potential','ဝင်ငွေကောင်းတာနဲ့ ဥစ္စာတည်တာ ကွာပါတယ်။ လစဉ်ဝင်ငွေထဲက ဘယ်လောက်ကို ပိုင်ဆိုင်မှုအဖြစ် ပြောင်းထားနိုင်လဲ ကြည့်ပါ။ ငွေပမာဏကို ဇာတာနဲ့ မသတ်မှတ်နိုင်ပါဘူး။','Compare earnings with retained assets. A chart cannot put a figure on future wealth.',[2,11,10]],
['ဝန်ထမ်းနဲ့ ကိုယ်ပိုင်အလုပ် ဘယ်ဟာပိုသင့်လဲ','Employment or self-employment','လက်ရှိဝင်ငွေကို ဆက်ထားပြီး ကိုယ်ပိုင်လုပ်ငန်းအတွက် ဖောက်သည်မှန်ရနိုင်မရနိုင် အရင်စမ်းကြည့်ပါ။','Test repeat demand before leaving a steady income.',[10,6,7]],
['မြေ၊ အိမ်၊ အဆောက်အအုံနဲ့ ကား ပိုင်နိုင်မလား','Property and vehicles','အိမ်မြေဝယ်ဖို့ဆို ပိုင်ဆိုင်မှုစာရွက်စာတမ်းကို အရင်စစ်ပါ။ ကားအတွက်တော့ ဝယ်ဈေးအပြင် လစဉ်ပြုပြင်ထိန်းသိမ်းစရိတ်ပါ ထည့်တွက်ပါ။','Verify property ownership and budget for vehicle maintenance.',[4,2,11],true],
['ကျောင်းပြီးပြီး ဘွဲ့ရနိုင်မလား','Graduation','သင်တန်းစတက်တာထက် နောက်ဆုံးစာမေးပွဲနဲ့ စာတမ်းပြီးဖို့ အချိန်သီးသန့်ဖယ်ထားနိုင်တာက ဘွဲ့ရဖို့ အဓိကပါ။','Reserve time for final exams and the dissertation.',[4,9,11]],
['သားသမီးရနိုင်လား၊ ဘယ်နှယောက်လဲ','Children and family size','သားသမီးရမရနဲ့ အရေအတွက်ကို အတိအကျ မတွက်နိုင်ပါဘူး။ နှစ်ဦးစလုံးရဲ့ ဆန္ဒ၊ ကျန်းမာရေးနဲ့ ကလေးစောင့်ရှောက်မယ့်အချိန်ကို တိုင်ပင်ကြည့်ပါ။','A chart cannot determine fertility or family size. Discuss care, health and shared preferences.'],
['လောင်းကစား အကျိုးပေးမလား','Gambling','အနိုင်သေချာတဲ့ ဇာတာမျိုး မရှိပါဘူး။ အရှုံးကိုပြန်ရဖို့ ထပ်မထိုးပါနဲ့။ အိမ်စရိတ်နဲ့ ချေးငွေကို မသုံးပါနဲ့။','No chart guarantees wins. Avoid chasing losses or gambling with borrowed money.'],
['အရက်စွဲနိုင်သလား','Alcohol dependence','ဇာတာထက် သောက်သုံးမှုကို ထိန်းရခက်လာသလား၊ အလုပ်နဲ့မိသားစုကို ထိခိုက်လာသလားဆိုတာ ကြည့်ပါ။ စိုးရိမ်ရင် ကျန်းမာရေးဝန်ထမ်းနဲ့ ဆွေးနွေးပါ။','If drinking becomes difficult to control or affects daily life, seek professional support.'],
['ရှင်ပြု၊ နားသ အလှူကြီးပေးဖြစ်မလား','Family ceremonies','မိသားစုစုံတဲ့အချိန်နဲ့ ငွေစုထားပြီးတဲ့အချိန် တိုက်ဆိုင်အောင် ညှိပါ။ ဧည့်သည်အရေအတွက်ကနေ စရိတ်ပြန်တွက်ရင် ပိုလွယ်ပါတယ်။','Match family availability with savings and estimate costs from the guest list.',[2,5,9,11],true],
['အိမ်ထောင်ဖက်အသက်၊ နောက်ခံနဲ့ အိမ်ထောင်သာယာရေး','Marriage and compatibility','ကြီးသူ၊ ငယ်သူ၊ ရွယ်တူဆိုတာနဲ့ လူမျိုး၊ ဘာသာကို ဇာတာနဲ့ မခွဲနိုင်ပါဘူး။ အယူအဆမတူရင် မင်္ဂလာပွဲ၊ မိဘနှစ်ဖက်နဲ့ နေထိုင်ရေး၊ ကလေးပြုစုပုံကို ကြိုညှိထားတာက ရေရှည်အေးချမ်းဖို့ အရေးကြီးပါတယ်။','Age, ethnicity and religion cannot be inferred. Discuss family traditions, living arrangements and parenting.',[7,2,11],true],
['ဆေးရုံတက် ခွဲစိတ်ရနိုင်လား','Hospital care','ဘာရောဂါနဲ့ ဘယ်အသက်မှာ ခွဲစိတ်ရမယ်ဆိုတာ မဟောနိုင်ပါဘူး။ ခွဲစိတ်ဖို့ အကြံပြုထားရင် လိုအပ်ချက်နဲ့ အခြားကုသနည်းတွေကို ဆရာဝန်နဲ့ ဆွေးနွေးပါ။','Only medical evaluation can establish whether and when surgery is needed.'],
['ဒုတိယအိမ်ထောင် ပြုဖြစ်မလား','Remarriage','လက်ရှိအိမ်ထောင် ကွဲမယ်လို့ မယူပါနဲ့။ နောက်တစ်ကြိမ် အိမ်ထောင်ပြုဖို့ စဉ်းစားနေသူဆိုရင် အရင်က မပြေလည်ခဲ့တဲ့ ငွေကြေးနဲ့ မိသားစုတာဝန်တွေကို အရင်ရှင်းထားပါ။','This does not predict separation. Resolve prior commitments before remarrying.',[7,9,2]],
['ထူးချွန်ဆု၊ ဂုဏ်ထူးဆောင်ဆု ရနိုင်လား','Awards and honours','လုပ်ခဲ့တဲ့အလုပ်ကို သက်သေနဲ့တကွ စုထားပါ။ ကိုယ့်ကို အဆိုပြုပေးနိုင်မယ့်သူနဲ့ ဆုလျှောက်ရက်ကို ကြိုသိထားရင် အခွင့်အရေးမလွတ်တော့ပါဘူး။','Document achievements and check nomination deadlines.',[10,11,5,9],true],
['ကိုယ်ပိုင်လုပ်ငန်းနဲ့ ကြီးပွားနိုင်မလား','Growing a business','အရောင်းတက်ပေမယ့် ငွေမကျန်ရင် ကုန်ကျစရိတ်နဲ့ အကြွေးရောင်းထားတာကို ပြန်ကြည့်ပါ။ အမြတ်တကယ်ကျန်တဲ့ အမျိုးအစားကို အရင်ချဲ့ပါ။','Expand the profitable line after checking costs and unpaid invoices.',[7,10,2,11],true],
['စပ်တူရှယ်ယာလုပ်ငန်း အကျိုးပေးမလား','Business partnerships','တစ်ယောက်က အရင်းထည့်ပြီး တစ်ယောက်က လုပ်အားထည့်ရင် လစာနဲ့ အမြတ်ခွဲဝေပုံကို သီးခြားညှိပါ။ ခွဲထွက်ရင် ဘယ်လိုရှင်းမလဲပါ ရေးထားပါ။','Agree on pay, profit shares and exit terms before pooling capital.',[7,8,11,2],true],
['အမှုအခင်းနဲ့ အခွန်ကိစ္စ ဘာသတိထားရမလဲ','Disputes and taxes','အမှုဖြစ်မယ့်အသက်ကို မသတ်မှတ်နိုင်ပါဘူး။ လက်ခံငွေ၊ ပေးချေငွေနဲ့ ပြေစာတွေကို လစဉ်တိုက်စစ်ပြီး မရှင်းတာကို ကျွမ်းကျင်သူနဲ့ တိုင်ပင်ပါ။','Reconcile records monthly. A chart cannot predict litigation or tax issues.'],
['ဘယ်လိုလူတွေက ကူညီပေးနိုင်လဲ','Sources of support','အကူအညီလိုတဲ့အခါ ဘာကို ကူညီစေချင်တယ်ဆိုတာ တိတိကျကျပြောပါ။ အလုပ်မိတ်ဆက်ပေးတာနဲ့ လမ်းညွှန်ပေးတာကလည်း အထောက်အပံ့ပါပဲ။','Ask for a specific introduction, practical help or mentoring.',[11,9,3]],
['နိုင်ငံခြားသွားဖြစ်မလား','Foreign travel','ခရီးတိုသွားမှာလား၊ အလုပ်နဲ့ ရေရှည်နေမှာလား အရင်ခွဲပါ။ သက်တမ်းရှိတဲ့စာရွက်စာတမ်းနဲ့ နေထိုင်စရိတ်ကို ကြိုပြင်ထားပါ။','Distinguish a short trip from relocation and prepare documents and living costs.',[9,12,3],true],
['ထောင်ကျမယ့်ကံ ရှိသလား','Imprisonment','ဇာတာနဲ့ ပြစ်မှုရှိမရှိ၊ ထောင်ကျမယ့်အသက်ကို မဆုံးဖြတ်နိုင်ပါဘူး။ အမှုရင်ဆိုင်နေရင် တရားဝင်စာရွက်စာတမ်းတွေယူပြီး ရှေ့နေနဲ့ တိုင်ပင်ပါ။','A chart cannot establish guilt or imprisonment. Seek legal counsel for an actual case.'],
['ဂုဏ်သတင်း ဘယ်လိုထိန်းသိမ်းရမလဲ','Reputation','နာမည်ပျက်မယ့်နှစ်လို့ မသတ်မှတ်ပါဘူး။ လူသိများလာချိန်မှာ ကိုယ်မစစ်ရသေးတဲ့သတင်းကို မဖြန့်မိဖို့နဲ့ ပေးထားတဲ့ကတိကို တည်ဖို့ အထူးဂရုစိုက်ပါ။','Use periods of visibility to check public claims and keep commitments. They do not predict disgrace.',[10,3,11],true],
['ရောဂါကြီး ဖြစ်နိုင်သလား','Major illness','ဘယ်အရွယ်မှာ ရောဂါကြီးဖြစ်မယ်လို့ ဇာတာနဲ့ မပြောနိုင်ပါဘူး။ လက္ခဏာအသစ်ဖြစ်လာရင် ဒသာကောင်းမယ့်အချိန်ကို မစောင့်ဘဲ စစ်ဆေးပါ။','Do not wait for a particular period to have new symptoms assessed.'],
['ကိုယ်အင်္ဂါထိခိုက်မှုနဲ့ စိတ်ကျန်းမာရေး','Physical and mental wellbeing','ကိုယ်အင်္ဂါဆုံးရှုံးမှုနဲ့ စိတ်ကျန်းမာရေးပြဿနာကို ဇာတာက မသတ်မှတ်ပါဘူး။ ပြင်းထန်တဲ့ဒဏ်ရာရရင် အရေးပေါ်ကုသမှုခံယူပါ။ စိတ်ပင်ပန်းမှုက နေ့စဉ်ဘဝကို ထိခိုက်လာရင် အကူအညီတောင်းပါ။','Serious injury needs urgent care. Seek support when distress disrupts daily life. Neither is foretold.'],
['တစ်ဦးတည်း ဘုရားတည်၊ ကျောင်းဆောက်လှူနိုင်မလား','Building a religious donation','ဆောက်လုပ်စရိတ်အပြင် မြေနေရာနဲ့ နောက်ပိုင်းထိန်းသိမ်းမယ့်သူကိုပါ ကြိုစီစဉ်ပါ။ ကိုယ့်အင်အားနဲ့ကိုက်တဲ့ အပိုင်းကနေ စလှူလို့ရပါတယ်။','Plan the site and ongoing maintenance as well as construction costs.',[9,4,12,2],true],
['အစိုးရထီ ဘယ်အသက်မှာ ပေါက်မလဲ','State lottery','ထီဖွင့်ရလဒ်က ကျပန်းဖြစ်လို့ ပေါက်မယ့်အသက်ကို မတွက်နိုင်ပါဘူး။ ထီဆုကို မျှော်ပြီး ကြိုတင်ငွေသုံးတာမျိုး ရှောင်ပါ။','Random draws have no predictable winning age. Avoid spending anticipated winnings.'],
['ဘယ်လုပ်ငန်းမျိုးနဲ့ တိုးတက်နိုင်မလဲ','Business opportunities','ကိုယ်တတ်တဲ့အရာကို ဘယ်သူက ထပ်ခါထပ်ခါ ဝယ်မလဲဆိုတာ စမ်းကြည့်ပါ။','Test whether customers would pay repeatedly for your skills.',[2,7,11]],
['အသက်မွေးဝမ်းကျောင်းအတွက် ဘာအလုပ်ရွေးမလဲ','Career direction','အလုပ်အမည်တစ်ခုတည်းကို ပုံသေမယူပါနဲ့။ လက်တွေ့လုပ်ကြည့်ပြီး ကိုယ့်အားသာချက်နဲ့ ကိုက်မကိုက် ပြန်ချိန်ပါ။','Try the daily tasks before settling on a profession.',[10,6,5]]
];

const rulers = [2,5,3,1,0,3,5,2,4,6,6,4];
const themes = {
  6:['တရားအားထုတ်ဖို့ အချိန်ပေးနိုင်မယ့်ဘက်','spiritual practice'],
  7:['လူထုရှေ့က တာဝန်ယူရမယ့်ဘက်','public leadership'],
  8:['ဝင်ငွေကို ဥစ္စာအဖြစ် စုဆောင်းနိုင်မယ့်ဘက်','building savings'],
  10:['အိမ်မြေနဲ့ ယာဉ်ပိုင်ဆိုင်ရေး','asset ownership'],
  11:['အတန်းပညာကို အဆုံးထိသင်ယူနိုင်မယ့်ဘက်','completing a degree'],
  15:['မိသားစုနဲ့ အလှူကြီးပေးဖို့','family ceremonies'],
  16:['အိမ်ထောင်တည်ထောင်ရေး','marriage'],
  18:['အိမ်ထောင်သစ်တစ်ခု တည်ဆောက်ဖို့','remarriage'],
  19:['ကိုယ့်လက်ရာကို လူသိပြီး ဆုရဖို့','recognition'],
  20:['ကိုယ်ပိုင်လုပ်ငန်းကနေ အမြတ်တိုးဖို့','independent business growth'],
  21:['စပ်တူလုပ်ကိုင်ပြီး အကျိုးရဖို့','partnership gains'],
  23:['မိတ်ဆွေတွေရဲ့ အကူအညီရဖို့','social support'],
  24:['အရပ်ဝေးကို ထွက်ခွာဖို့','overseas travel'],
  26:['လူသိများလာဖို့','public visibility'],
  29:['သာသနိကအဆောက်အအုံ လှူဒါန်းဖို့','religious giving']
};
const jobs = [
  ['စီမံခန့်ခွဲရေး၊ အဖွဲ့ခေါင်းဆောင်','management and team leadership'],
  ['ဧည့်ဝန်ဆောင်မှု၊ စားသောက်ကုန်','hospitality and food services'],
  ['အင်ဂျင်နီယာ၊ စက်ပြင်','engineering and mechanical work'],
  ['အရောင်း၊ စာရင်းနဲ့ ဆက်သွယ်ရေး','sales, accounting and communications'],
  ['သင်ကြားရေး၊ အကြံပေး','teaching and consulting'],
  ['ဒီဇိုင်း၊ အလှအပနဲ့ အနုပညာ','design, beauty and arts'],
  ['ဆောက်လုပ်ရေး၊ ကုန်ထုတ်လုပ်ရေး','construction and manufacturing'],
  ['နည်းပညာ၊ နိုင်ငံတကာကုန်သွယ်ရေး','technology and international trade'],
  ['သုတေသန၊ အထူးကျွမ်းကျင်မှု','research and specialist work']
];
const digits = n => String(n).replace(/\d/g,d=>'၀၁၂၃၄၅၆၇၈၉'[d]);
const sign = x => Math.floor(((x%360)+360)%360/30);

export function lifeQuestions(chart,english=false,system='kp',now=Date.now()){
  const {planets,cusps,utc}=chart;
  const tri=system==='tri';
  const sig=tri?[]:planetSignifications(chart);
  const asc=sign(cusps[0].longitude);
  const lord=h=>tri?planets[rulers[(asc+h-1)%12]]:planets.find(p=>p.name===cusps[h-1].lords.subLord);
  function weight(p,h){
    if(!p)return 0;
    if(tri)return Number(p===lord(h))+Number((sign(p.longitude)-asc+12)%12+1===h);
    const level=sig.find(x=>x.planet.name===p.name)?.levels.findIndex(a=>a.includes(h));
    return level>=0?4-level:0;
  }
  const periods=dashaTimeline(planets[1].longitude,utc);
  const year=365.2425*86400000, birth=Date.parse(utc);
  const from=Math.max(now,birth+18*year),until=from+12*year;
  const age=t=>Math.floor((t-birth)/year);
  function timing(houses){
    const score=name=>houses.reduce((v,h)=>v+weight(planets.find(p=>p.name===name),h),0);
    let best=0,range='';
    for(const major of periods){
      const a=score(major.lord);
      if(!a)continue;
      for(const sub of major.children){
        const start=Math.max(from,Date.parse(sub.start)),end=Math.min(until,Date.parse(sub.end));
        if(start>=end)continue;
        const b=score(sub.lord);
        if(!b||a+b<=best)continue;
        best=a+b;
        const lo=age(start),hi=age(end-1);
        range=lo===hi?String(lo):lo+'–'+hi;
      }
    }
    return range?(english?'Planning window (approximate age): '+range:'စီစဉ်ကြည့်ဖို့ကာလက အသက် '+digits(range)+' နှစ်ဝန်းကျင်ပါ။')
      :(english?'No clear timing window.':'ကာလအတိအကျ မရွေးနိုင်သေးပါဘူး။');
  }
  return rows.map(([mm,en,myText,enText,houses,timed],i)=>{
    const n=i+1,parts=[];
    if(!tri && n<=12){
      const focus=n===4||n===5?{}:kpFocus(chart,sig,periods,n,english,now);
      const practical=[1,2,3,4,5,7,8,10,12].includes(n)?(english?enText:myText):'';
      return {id:'lifeQ'+n,mm:digits(n)+'။ '+mm,en:n+'. '+en,
        prediction:[focus.prediction,practical,focus.timing].filter(Boolean).join('\n'),
        analysis:focus.analysis||'',periods:[]};
    }
    if(houses){
      const [main,...others]=houses,p=lord(main);
      const links=others.filter(h=>weight(p,h)>0);
      const t=(mm,en)=>english?en:mm;
      if(n===9){
        const diff=weight(p,6)-weight(p,7);
        parts.push(diff>0?t('အဖွဲ့အစည်းထဲမှာ တာဝန်ယူတဲ့ ဝန်ထမ်းဘက် ပိုအားသာပါတယ်။','Employment has stronger links.'):diff<0?t('ဖောက်သည်နဲ့ တိုက်ရိုက်ဆက်ဆံရတဲ့ ကိုယ်ပိုင်အလုပ်ဘက် ပိုအားသာပါတယ်။','Independent client work has stronger links.'):t('နှစ်ဘက်စလုံးမှာ တစ်ဘက်က သိသိသာသာ မသာသေးပါဘူး။','Neither route clearly dominates.'));
      }else if(n>=31&&p&&jobs[p.index]){
        parts.push(t('အရင်စမ်းကြည့်စေချင်တာက '+jobs[p.index][0]+' ဘက်ပါ။','Explore '+jobs[p.index][1]+'.'));
      }else if(n===23&&links.length){
        parts.push(links.includes(9)?t('ဆရာသမားနဲ့ အတွေ့အကြုံရှိသူဆီက လမ်းညွှန်မှုကို အရင်ရှာပါ။','Approach an experienced mentor first.'):t('မောင်နှမနဲ့ အနီးစပ်ဆုံးမိတ်ဆွေဆီက စမေးကြည့်ပါ။','Start with siblings or close contacts.'));
      }else{
        const [topic,meaning]=themes[n]||[mm,en];
        parts.push(links.length===others.length?t(topic+'အတွက် အားပေးချက် ထင်ရှားပါတယ်။','Strong links for '+meaning+'.'):links.length?t(topic+'အတွက် အခွင့်အလမ်း ရှိပေမယ့် အားပေးချက် မစုံသေးပါဘူး။','Mixed links for '+meaning+'.'):t(topic+'အတွက် အားပေးချက် မထင်ရှားသေးပါဘူး။','No clear links for '+meaning+'.'));
      }
      const source=t(digits(main)+' တန့်'+(tri?' ရာသီသခင်':' ဘာဝသန္ဓိသခင်'),(tri?'Sign ruler':'Cusp sub-lord')+' of house '+main);
      parts.push(source+(p&&!english?' ('+p.name+')':'')+(links.length?t('နဲ့ ဆက်စပ်တဲ့ဘာဝတွေက '+links.map(digits).join('၊ ')+' ပါ။',' links to '+links.join(', ')+'.'):t('နဲ့ '+others.map(digits).join('၊ ')+' တန့်တို့ရဲ့ ဆက်စပ်မှု မတွေ့ပါဘူး။',' has no link to '+others.join(', ')+'.')));
      if(timed&&links.length)parts.push(timing(houses));
    }
    parts.push(english?enText:myText);
    return {id:'lifeQ'+n,mm:digits(n)+'။ '+mm,en:n+'. '+en,prediction:parts.join('\n'),analysis:'',periods:[]};
  });
}
export const lifeIntro = english=>english?
  'Interpretive guidance only. Ages compare major and minor periods over 12 years from now or age 18, whichever is later. They are not guarantees.':
  'အသက်ပိုင်းတွေက လက်ရှိအသက်နဲ့ ၁၈ နှစ်ထဲက ပိုကြီးတဲ့အသက်ကစပြီး ၁၂ နှစ်အတွင်း ဒသာ၊ ဘုတ္တိကို နှိုင်းယှဉ်ထားတာပါ။ အဲဒီအရွယ်မှာ မုချဖြစ်မယ်လို့ မယူပါနဲ့။';
export function triQuestions(chart,english){
  const title=english?'32 life questions':'ဘဝမေးခွန်း ၃၂ ခု';
  const content=[lifeIntro(english),...lifeQuestions(chart,english,'tri').map(q=>(english?q.en:q.mm)+'\n'+q.prediction)].join('\n\n');
  return {id:12,title,subtitle:english?'Natal chart':'မူလဇာတာ',color:'#4338ca',content};
}
