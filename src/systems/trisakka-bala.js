import { normalize, SIGN_MM } from '../kp-core.js';
import { escHtml, toMyDigits } from './script-loader.js';

const PLANET_MM = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];
const PLANET_EN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const PLANET_SYM_MM = ['၁', '၂', '၃', '၄', '၅', '၆', '၀'];
const PLANET_SYM_EN = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];
const WAVE_PALETTE = ['#0e9488', '#0891b2', '#0e74b8', '#d99112', '#2563eb', '#4f46e5', '#7c5bdb'];

const MEAN_TABLES = [
  [], [],
  [[0,0,0,0],[0.524,52.40,164.02,200.19],[1.048,104.80,328.04,40.39],[1.572,157.21,132.06,240.58],[2.096,209.61,296.08,80.78],[2.620,262.01,100.10,280.97],[3.144,314.41,264.12,121.16],[3.668,6.81,68.14,321.36],[4.192,59.22,232.15,161.55],[4.716,111.62,36.17,1.74]],
  [[0,0,0,0,0],[4.09,40.92,49.23,132.32,243.18],[8.18,81.84,98.46,264.64,126.36],[12.28,122.77,147.70,36.95,9.54],[16.37,163.69,196.93,169.27,252.72],[20.46,204.62,246.16,301.59,135.90],[24.55,245.54,295.39,73.91,19.08],[28.65,286.46,344.62,206.23,262.26],[32.74,327.38,33.85,338.54,145.44],[36.83,8.31,83.09,110.86,28.63]],
  [[0,0,0,0,0],[0.08,0.83,8.31,83.1,110.96],[0.17,1.66,16.62,166.19,221.93],[0.25,2.49,24.93,249.29,332.89],[0.33,3.32,33.24,332.39,83.85],[0.41,4.15,41.55,55.48,194.82],[0.50,4.99,49.86,138.58,305.78],[0.58,5.82,58.17,221.67,56.74],[0.66,6.65,66.48,304.77,167.71],[0.75,7.48,74.79,27.87,278.67]],
  [[0,0,0,0,0],[1.60,16.02,160.21,162.15,181.46],[3.20,32.04,320.43,324.29,2.93],[4.81,48.06,120.64,126.44,184.39],[6.41,64.09,280.86,288.59,5.86],[8.01,80.11,81.07,90.73,187.32],[9.61,96.13,241.29,252.88,8.78],[11.21,112.15,41.50,55.02,190.25],[12.82,128.17,201.72,217.17,11.71],[14.42,144.19,1.93,19.32,193.18]],
  [[0,0,0,0,0],[0.03,0.33,3.34,33.44,334.39],[0.07,0.67,6.69,66.88,308.79],[0.10,1,10.03,100.32,283.18],[0.13,1.34,13.38,133.76,257.57],[0.17,1.67,16.72,167.20,231.97],[0.20,2.01,20.06,200.64,206.36],[0.23,2.34,23.41,234.08,180.75],[0.27,2.68,26.75,267.51,155.14],[0.30,3.01,30.10,300.95,129.54]]
];

const PLANET_TOPICS_MM = [
  ['မိမိကိုယ်ကို ယုံကြည်မှုနဲ့ ဦးဆောင်ဆုံးဖြတ်နိုင်စွမ်းကို တဖြည်းဖြည်း တည်ဆောက်ရမည့်အခြေအနေရှိပါတယ်။ တာဝန်ကြီးလာတိုင်း အလျင်မလိုဘဲ ကိုယ်တိုင်သေချာပြင်ဆင်ပြီး လုပ်ဆောင်ရင် အောင်မြင်မှုရနိုင်ပါတယ်။', 'ကိုယ့်အရည်အချင်းကို အခြေအနေလိုက် ထုတ်သုံးနိုင်ပါတယ်။ စနစ်တကျကြိုးစားပြီး တာဝန်ယူလုပ်ဆောင်တဲ့အခါ ရာထူး၊ ဂုဏ်သတင်းနဲ့ ဦးဆောင်ခွင့်တွေ တဖြည်းဖြည်းတိုးလာနိုင်ပါတယ်။', 'ကိုယ့်ကိုယ်ကို ယုံကြည်မှု၊ ဦးဆောင်နိုင်စွမ်းနဲ့ ထင်ရှားလိုစိတ် အားကောင်းပါတယ်။ ရာထူးတာဝန်၊ အာဏာပိုင်အဖွဲ့အစည်းနဲ့ ဖခင်ဘက်ဆိုင်ရာ ပံ့ပိုးမှုတွေက ဘဝတိုးတက်ရေးအတွက် အရေးပါတဲ့အင်အားဖြစ်လာနိုင်ပါတယ်။', 'ဒီအင်အားဟာ ကိုယ့်ဘဝကို ကိုယ်တိုင်ဦးဆောင်နိုင်မှု၊ ကိုယ့်ဆုံးဖြတ်ချက်ကို တာဝန်ယူနိုင်မှု၊ လူအများရှေ့မှာ ယုံကြည်ချက်ရှိရှိ ရပ်တည်နိုင်မှုတို့နဲ့ အဓိကဆက်စပ်ပါတယ်။'],
  ['စိတ်ခံစားချက် အတက်အကျနဲ့ စိုးရိမ်တွေးတောမှုတွေ ဖြစ်လွယ်ပါတယ်။ အိပ်ရေးနဲ့ အနားယူချိန်ကို ပုံမှန်ထားပြီး စိတ်အေးချမ်းစေတဲ့ပတ်ဝန်းကျင်ကို ရွေးချယ်နိုင်ရင် ဆုံးဖြတ်ချက်တွေ ပိုတည်ငြိမ်လာနိုင်ပါတယ်။', 'စိတ်ပိုင်းဆိုင်ရာကို အခြေအနေလိုက် ထိန်းညှိနိုင်ပါတယ်။ နီးစပ်သူတွေရဲ့ နားလည်မှုနဲ့ မိသားစုအထောက်အပံ့ရတဲ့အခါ အတွေးအမြင်၊ လူမှုဆက်ဆံရေးနဲ့ ဆုံးဖြတ်ချက်တွေ ပိုကောင်းလာနိုင်ပါတယ်။', 'စိတ်တည်ငြိမ်မှု၊ မှတ်ဉာဏ်နဲ့ လူတွေရဲ့ခံစားချက်ကို နားလည်ပေးနိုင်စွမ်း အားကောင်းပါတယ်။ မိသားစု၊ မိခင်နဲ့ လူမှုဆက်ဆံရေးကနေ အားပေးကူညီမှုရပြီး လူချစ်လူခင်များနိုင်ပါတယ်။', 'ဒီအင်အားဟာ စိတ်ခံစားချက်၊ မိသားစုအပေါ် သံယောဇဉ်၊ အိမ်တွင်းအေးချမ်းမှုနဲ့ လူတွေရဲ့ခံစားချက်ကို နားလည်ပေးနိုင်မှုတို့ကို ပိုပြီးထင်ဟပ်စေပါတယ်။'],
  ['လုပ်ရဲကိုင်ရဲစိတ်ရှိပေမယ့် တစ်ခါတလေ အားမရမှုနဲ့ ဒေါသက လုပ်ဆောင်ချက်ကို အနှောင့်အယှက်ဖြစ်စေနိုင်ပါတယ်။ အားကစားနဲ့ လက်တွေ့အလုပ်တွေကနေ စွမ်းအင်ကို စနစ်တကျထုတ်သုံးရင် ပိုကောင်းပါတယ်။', 'လိုအပ်တဲ့အချိန်မှာ သတ္တိနဲ့ လုပ်အားကို ထုတ်သုံးနိုင်ပါတယ်။ ပန်းတိုင်ရှင်းလင်းပြီး အားပေးသူရှိတဲ့အခါ ပြိုင်ဆိုင်မှု၊ စက်မှုနဲ့ မြေယာဆိုင်ရာကိစ္စတွေမှာ တိုးတက်နိုင်ပါတယ်။', 'သတ္တိ၊ လုပ်အားနဲ့ အခက်အခဲကို ရင်ဆိုင်ဖြေရှင်းနိုင်စွမ်း အားကောင်းပါတယ်။ ပြိုင်ဆိုင်မှုရှိတဲ့လုပ်ငန်း၊ စက်မှုနည်းပညာနဲ့ အိမ်ခြံမြေဆိုင်ရာကဏ္ဍတွေမှာ အောင်မြင်မှုကို လက်တွေ့ဖန်တီးနိုင်ပါတယ်။', 'ဒီအင်အားဟာ စတင်လုပ်ဆောင်ရဲတဲ့သတ္တိ၊ ပြိုင်ဆိုင်မှုကို ရင်ဆိုင်နိုင်မှု၊ အခက်အခဲတွေ့ချိန်မှာ နောက်မဆုတ်ဘဲ ဖြေရှင်းနိုင်မှုတို့နဲ့ သက်ဆိုင်ပါတယ်။'],
  ['စကားပြောရာမှာ နားလည်မှုလွဲခြင်းနဲ့ စာရွက်စာတမ်းအမှားတွေ ဖြစ်လွယ်ပါတယ်။ အရေးကြီးတဲ့အချက်တွေကို ပြန်စစ်ပြီး တစ်ဆင့်ချင်းလေ့လာတဲ့အလေ့အကျင့်ထားရင် ပညာရေးနဲ့ စီးပွားရေးစွမ်းရည် တိုးလာနိုင်ပါတယ်။', 'သင်ယူနိုင်စွမ်းနဲ့ ဆက်သွယ်ပြောဆိုနိုင်စွမ်း အသင့်အတင့်ရှိပါတယ်။ အာရုံစိုက်ပြီး စနစ်တကျလေ့ကျင့်တဲ့အခါ စာပေ၊ စီးပွားရေး၊ နည်းပညာနဲ့ စာရင်းပိုင်းမှာ အောင်မြင်နိုင်ပါတယ်။', 'ဉာဏ်ရည်၊ သင်ယူနိုင်စွမ်း၊ စကားပြောနဲ့ စီးပွားရေးအမြင် အားကောင်းပါတယ်။ အချက်အလက်ကို မြန်မြန်နားလည်ပြီး လူတွေကို ရှင်းပြနိုင်တာကြောင့် ပညာရေး၊ ဆက်သွယ်ရေးနဲ့ ကုန်သွယ်ရေးမှာ ထင်ရှားနိုင်ပါတယ်။', 'ဒီအင်အားဟာ သင်ယူနိုင်မှု၊ စကားပြောဆိုဆက်သွယ်နိုင်မှု၊ စာရေးသားမှု၊ တွက်ချက်မှုနဲ့ စီးပွားရေးအမြင်တို့ကို ဖော်ပြပါတယ်။'],
  ['အခွင့်အရေးကို မှန်မှန်ကန်ကန် ခွဲခြားရွေးချယ်ဖို့ အချိန်ယူရနိုင်ပါတယ်။ ငွေကြေးနဲ့ အကြံဉာဏ်ပိုင်းမှာ ယုံကြည်ရသူနဲ့ တိုင်ပင်ပြီး စနစ်တကျလေ့လာရင် တိုးတက်မှုကို တည်ငြိမ်စွာရနိုင်ပါတယ်။', 'ပညာနဲ့ အတွေ့အကြုံကို ကြိုးစားမှုနဲ့ ပေါင်းစပ်တဲ့အခါ အခွင့်အရေးကောင်းတွေ ရလာနိုင်ပါတယ်။ ငွေကြေးစီမံမှုနဲ့ ရေရှည်ပန်းတိုင်ကို ရှင်းလင်းထားရင် တဖြည်းဖြည်း ချမ်းသာတိုးတက်နိုင်ပါတယ်။', 'ပညာဉာဏ်၊ အမြင်ကျယ်မှုနဲ့ ကောင်းမွန်တဲ့အခွင့်အရေးတွေကို ဆွဲဆောင်နိုင်စွမ်း အားကောင်းပါတယ်။ ဆရာကောင်း၊ ပညာရေး၊ ငွေကြေးနဲ့ လူမှုဂုဏ်သိက္ခာဘက်မှာ တိုးတက်ပြီး အခြားသူတွေကိုပါ လမ်းညွှန်ပေးနိုင်ပါတယ်။', 'ဒီအင်အားဟာ ပညာဗဟုသုတ၊ အမြင်ကျယ်မှု၊ အကြံပေးနိုင်မှု၊ ငွေကြေးကို ရေရှည်အတွက် စီမံနိုင်မှုနဲ့ လူမှုဂုဏ်သိက္ခာတို့ကို အဓိကဖော်ပြပါတယ်။'],
  ['အချစ်ရေးနဲ့ ငွေသုံးစွဲမှုမှာ စိတ်ကျေနပ်မှုမပြည့်ဝခြင်း သို့မဟုတ် ရွေးချယ်မှုလွဲခြင်းတွေ ဖြစ်လွယ်ပါတယ်။ ကိုယ့်တန်ဖိုးကို သိပြီး ဆက်ဆံရေးနဲ့ အသုံးစရိတ်ကို မျှတအောင်ထားရင် ဘဝအဆင်ပြေလာနိုင်ပါတယ်။', 'ပေါင်းသင်းဆက်ဆံရေး၊ အလှအပနဲ့ ငွေကြေးကိစ္စတွေကို မျှတစွာ ထိန်းညှိနိုင်ပါတယ်။ အရည်အချင်းကို ပုံမှန်လေ့ကျင့်ရင် အနုပညာ၊ ဝန်ဆောင်မှုနဲ့ လူမှုဆက်ဆံရေးကနေ အကျိုးရနိုင်ပါတယ်။', 'ဆွဲဆောင်မှု၊ အနုပညာအာရုံနဲ့ လူမှုဆက်ဆံရေး အားကောင်းပါတယ်။ အချစ်ရေး၊ အိမ်ထောင်ရေး၊ အလှအပနဲ့ ငွေဝင်လမ်းတွေမှာ အခွင့်အရေးကောင်းရပြီး သက်တောင့်သက်သာရှိတဲ့ဘဝကို တည်ဆောက်နိုင်ပါတယ်။', 'ဒီအင်အားဟာ ချစ်ခြင်းမေတ္တာ၊ အိမ်ထောင်ရေးသဟဇာတဖြစ်မှု၊ အနုပညာအာရုံ၊ လူမှုဆက်ဆံရေးနဲ့ သက်တောင့်သက်သာရှိတဲ့ဘဝကို ဖန်တီးနိုင်မှုတို့နဲ့ ဆက်စပ်ပါတယ်။'],
  ['တာဝန်တွေကြောင့် ပင်ပန်းနွမ်းနယ်ခြင်းနဲ့ အလုပ်နောက်ကျခြင်းတွေ ကြုံလွယ်ပါတယ်။ နေ့စဉ်စည်းကမ်းနဲ့ အလုပ်အသေးလေးတွေကို မပျက်မကွက်လုပ်နိုင်ရင် နှေးပေမယ့် ခိုင်မာတဲ့တိုးတက်မှုရနိုင်ပါတယ်။', 'တာဝန်ယူမှုနဲ့ သည်းခံနိုင်စွမ်း အသင့်အတင့်ရှိပါတယ်။ အနှောင့်အယှက်တွေကြားမှာ ဇွဲမလျှော့ဘဲ ဆက်လုပ်တဲ့အခါ အလုပ်အကိုင်နဲ့ ရေရှည်ပိုင်ဆိုင်မှုတွေ တည်ငြိမ်လာနိုင်ပါတယ်။', 'စည်းကမ်း၊ တာဝန်ယူမှုနဲ့ ရေရှည်သည်းခံလုပ်ကိုင်နိုင်စွမ်း အားကောင်းပါတယ်။ ရလဒ်ရဖို့ အချိန်ယူရနိုင်ပေမယ့် တည်ငြိမ်တဲ့အလုပ်အကိုင်၊ ပိုင်ဆိုင်မှုနဲ့ လူမှုရပ်တည်မှုကို ခိုင်မာစွာတည်ဆောက်နိုင်ပါတယ်။', 'ဒီအင်အားဟာ စည်းကမ်းရှိမှု၊ အချိန်ကြာကြာ သည်းခံလုပ်ကိုင်နိုင်မှု၊ တာဝန်ပျက်ကွက်မသွားဘဲ ရေရှည်ပန်းတိုင်ကို ဆက်လက်ထိန်းသိမ်းနိုင်မှုတို့ကို ဖော်ပြပါတယ်။']
];

const PLANET_CLOSING_MM = [
  'အနှစ်ချုပ်ပြောရရင် ဒီဂြိုဟ်နဲ့ဆိုင်တဲ့ဘဝကဏ္ဍတွေမှာ ကိုယ်တိုင်သတိထားပြီး တည်ဆောက်ရမယ့်အပိုင်း ပိုများပါတယ်။ နေ့စဉ်အလေ့အကျင့်ကောင်း၊ စနစ်တကျကြိုးစားမှုနဲ့ မှန်ကန်တဲ့ပတ်ဝန်းကျင်ကို ရွေးချယ်နိုင်ရင် အားနည်းချက်ကို တည်ငြိမ်တဲ့အရည်အချင်းတစ်ခုအဖြစ် ပြောင်းလဲနိုင်ပါတယ်ခင်ဗျာ။',
  'အနှစ်ချုပ်ပြောရရင် ဒီဂြိုဟ်ရဲ့ကောင်းကျိုးကို အသုံးချနိုင်ပေမယ့် အခြေအနေနဲ့ ကြိုးစားအားထုတ်မှုအပေါ် မူတည်ပါတယ်။ ကိုယ့်အားသာချက်ကို မပျောက်စေဘဲ ပုံမှန်လေ့ကျင့်သွားရင် ပိုမိုတည်ငြိမ်တဲ့ရလဒ်ကို ရရှိလာပါလိမ့်မယ်ခင်ဗျာ။',
  'အနှစ်ချုပ်ပြောရရင် ဒီဂြိုဟ်ရဲ့အင်အားကို ယုံကြည်စိတ်ချစွာ အသုံးချနိုင်တဲ့အခြေအနေရှိပါတယ်။ အချိန်၊ နေရာနဲ့ လူပေါ်မူတည်ပြီး မျှတစွာအသုံးချနိုင်ရင် ဘဝတိုးတက်ရေးအတွက် အရေးပါတဲ့အားသာချက်ကြီးတစ်ခု ဖြစ်လာပါလိမ့်မယ်ခင်ဗျာ။'
];

const PLANET_TOPICS_EN = [
  ['Confidence grows through preparation and steady responsibility.', 'Leadership improves when effort is consistent.', 'Confidence, leadership and visibility are strong.', 'This strength describes leadership, responsibility, visibility and relations with authority.'],
  ['Emotional steadiness needs deliberate care.', 'Emotions are manageable with a supportive environment.', 'Emotional balance, memory and empathy are strong.', 'This strength describes emotional balance, memory, home life and empathy.'],
  ['Energy needs a calm and constructive outlet.', 'Courage becomes reliable with a clear goal.', 'Courage, initiative and problem-solving power are strong.', 'This strength describes courage, initiative, competition and practical action.'],
  ['Communication and documents need careful checking.', 'Learning and communication improve through practice.', 'Learning, communication and commercial intelligence are strong.', 'This strength describes learning, communication, analysis and commercial ability.'],
  ['Judgement grows through study and sound advice.', 'Knowledge supports gradual opportunity and prosperity.', 'Wisdom, opportunity and guidance are strong.', 'This strength describes wisdom, opportunity, finance, guidance and social standing.'],
  ['Relationships and spending need balance.', 'Art, relationships and finances are reasonably balanced.', 'Attraction, art, relationships and comforts are strong.', 'This strength describes relationships, art, comfort, attraction and balanced enjoyment.'],
  ['Routine and patient effort are essential.', 'Responsibility becomes dependable with persistence.', 'Discipline, endurance and long-term achievement are strong.', 'This strength describes discipline, endurance, duty and durable long-term achievement.']
];

const HOUSE_THEMES_MM = [
  'ကိုယ်ခံအား၊ မိမိကိုယ်ကိုယုံကြည်မှု၊ ဘဝဦးတည်ချက်နဲ့ ပြန်လည်စတင်နိုင်စွမ်း',
  'ဝင်ငွေ၊ စုဆောင်းငွေ၊ မိသားစုအထောက်အပံ့၊ စကားပြောဆိုမှုနဲ့ စုဆောင်းပိုင်ဆိုင်မှု',
  'သတ္တိ၊ ဆက်သွယ်ရေး၊ လက်တွေ့ကျွမ်းကျင်မှု၊ ခရီးတိုနဲ့ မောင်နှမဆက်ဆံရေး',
  'နေအိမ်၊ စိတ်လုံခြုံမှု၊ အိမ်ခြံမြေ၊ ပညာရေးနဲ့ စိတ်အေးချမ်းမှု',
  'အသိဉာဏ်၊ ဖန်တီးနိုင်စွမ်း၊ သားသမီး၊ ဆုံးဖြတ်နိုင်စွမ်းနဲ့ ကောင်းကျိုးရလဒ်',
  'ကျန်းမာရေးအလေ့အထ၊ ဝန်ဆောင်မှု၊ ယှဉ်ပြိုင်မှု၊ အကြွေးနဲ့ အခက်အခဲကျော်လွှားနိုင်စွမ်း',
  'အိမ်ထောင်ရေး၊ မိတ်ဖက်လုပ်ငန်း၊ သဘောတူစာချုပ်၊ ဖောက်သည်နဲ့ လူမှုဆက်ဆံရေး',
  'ဘဝပြောင်းလဲမှု၊ သက်တမ်း၊ အတူပိုင်ပစ္စည်း၊ သုတေသနနဲ့ လျှို့ဝှက်ကိစ္စများ',
  'အဆင့်မြင့်ပညာ၊ ဆရာသမား၊ ယုံကြည်ချက်၊ ခရီးဝေးနဲ့ ကံအထောက်အပံ့',
  'အလုပ်အကိုင်၊ တာဝန်ယူမှု၊ ဂုဏ်သတင်း၊ အာဏာနဲ့ ထင်ရှားသောအောင်မြင်မှု',
  'အမြတ်အစွန်း၊ ဆန္ဒပြည့်ဝမှု၊ မိတ်ဆွေ၊ လူမှုကွန်ရက်နဲ့ ရေရှည်ရည်မှန်းချက်',
  'အသုံးစရိတ်၊ အိပ်စက်အနားယူမှု၊ တစ်ကိုယ်တည်းနေခြင်း၊ နိုင်ငံခြားနဲ့ စိတ်ပိုင်းဆိုင်ရာလွတ်မြောက်မှု'
];

const HOUSE_THEMES_EN = [
  'vitality, confidence, personal direction and the ability to begin again',
  'income, savings, family support, speech and accumulated resources',
  'courage, communication, practical skills, short journeys and sibling relations',
  'home, emotional security, property, education and inner peace',
  'intelligence, creativity, children, judgement and the results of past merit',
  'health routines, service, competition, debt and the ability to overcome obstacles',
  'marriage, partnership, agreements, clients and public relationships',
  'major change, longevity, shared assets, research and hidden matters',
  'higher learning, teachers, principles, long journeys and good fortune',
  'career, responsibility, reputation, authority and visible achievement',
  'profits, fulfilment, friendships, networks and long-term ambitions',
  'expenses, sleep, retreat, foreign residence, release and spiritual growth'
];

const rounded = v => Math.floor(v * 100 + 0.5) / 100;
const dist = (a, b) => {
  const d = Math.abs(normalize(a) - normalize(b));
  return Math.min(d, 360 - d);
};
const posMod = (n, d) => ((n % d) + d) % d;

export function trisakkaVargaLongitude(longitude, factor) {
  const value = normalize(longitude);
  const sign = Math.floor(value / 30);
  const degree = value % 30;
  if (factor <= 1) return value;
  if (factor === 9) {
    const seg = 30 / 9;
    const idx = Math.min(8, Math.floor(degree / seg));
    const start = sign % 3 === 0 ? sign : sign % 3 === 1 ? (sign + 8) % 12 : (sign + 4) % 12;
    return normalize(((start + idx) % 12) * 30 + (degree - idx * seg) * 9);
  }
  if (factor === 30) {
    const odd = sign % 2 === 0;
    const limits = odd ? [0, 5, 10, 18, 25, 30] : [0, 5, 12, 20, 25, 30];
    const signs = odd ? [0, 10, 8, 2, 6] : [1, 5, 11, 9, 7];
    let sec = 0;
    while (sec < 4 && degree >= limits[sec + 1]) sec++;
    const width = limits[sec + 1] - limits[sec];
    return normalize(signs[sec] * 30 + ((degree - limits[sec]) / width) * 30);
  }
  const part = Math.min(factor - 1, Math.floor(degree * factor / 30));
  const degInVarga = (degree * factor) % 30;
  const odd = sign % 2 === 0;
  const modStart = (m, f, d) => (sign % 3 === 0 ? m : sign % 3 === 1 ? f : d);
  let targetSign;
  switch (factor) {
    case 2: targetSign = odd ? (part === 0 ? 4 : 3) : (part === 0 ? 3 : 4); break;
    case 3: targetSign = sign + part * 4; break;
    case 4: targetSign = sign + part * 3; break;
    case 7: targetSign = (odd ? sign : sign + 6) + part; break;
    case 10: targetSign = (odd ? sign : sign + 8) + part; break;
    case 12: targetSign = sign + part; break;
    case 16: targetSign = modStart(0, 4, 8) + part; break;
    case 20: targetSign = modStart(0, 8, 4) + part; break;
    case 24: targetSign = (odd ? 4 : 3) + part; break;
    case 27: targetSign = (sign % 4) * 3 + part; break;
    case 40: targetSign = (odd ? 0 : 6) + part; break;
    case 45: targetSign = modStart(0, 4, 8) + part; break;
    default: targetSign = sign + part; break;
  }
  return normalize(posMod(targetSign, 12) * 30 + degInVarga);
}

function aspectVirupa(angle, source) {
  let v = 0;
  if (angle < 30 || angle >= 300) v = 0;
  else if (angle < 60) v = 0.5 * (angle - 30);
  else if (angle < 90) v = angle - 45;
  else if (angle < 120) v = 0.5 * (120 - angle) + 30;
  else if (angle < 150) v = 150 - angle;
  else if (angle < 180) v = 2 * (angle - 150);
  else v = 0.5 * (300 - angle);
  if (source === 6 && angle >= 60 && angle < 90) v += 45;
  if (source === 2 && angle >= 90 && angle < 120) v += 15;
  if (source === 4 && angle >= 120 && angle < 150) v += 30;
  if (source === 2 && angle >= 210 && angle < 240) v += 15;
  if (source === 4 && angle >= 240 && angle < 270) v += 30;
  if (source === 6 && angle >= 270 && angle < 300) v += 45;
  return v;
}

function houseAspect(p, a) {
  let v = 0;
  if (a < 30 || a >= 300) v = 0;
  else if (a < 60) v = 0.5 * (a - 30);
  else if (a < 90) v = a - 45;
  else if (a < 120) v = 0.5 * (120 - a) + 30;
  else if (a < 150) v = 150 - a;
  else if (a < 180) v = 2 * (a - 150);
  else v = 0.5 * (300 - a);
  if (p === 6) {
    if (a >= 30 && a < 60) v = 2 * (a - 30);
    else if (a >= 60 && a < 90) v = 45 + 0.5 * (90 - a);
    else if (a >= 270 && a < 300) v = 2 * (300 - a);
  } else if (p === 2 || p === 4) {
    if (a >= 90 && a < 120) v = 45 + 0.5 * (a - 90);
    else if (a >= 120 && a < 150) v = 2 * (150 - a);
    else if (a >= 210 && a < 240) v = p === 2 ? 270 - a : 45 + 0.5 * (a - 210);
  }
  return Math.max(0, Math.min(60, v));
}

function approxSunTimes(year, month, day, lat, lon, tz) {
  const start = new Date(Date.UTC(year, 0, 1));
  const cur = new Date(Date.UTC(year, month - 1, day));
  const doy = Math.floor((cur - start) / 86400000) + 1;
  const gamma = (2 * Math.PI / 365) * (doy - 1);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma);
  const latRad = lat * Math.PI / 180;
  const cosH = (Math.cos(90.833 * Math.PI / 180) / (Math.cos(latRad) * Math.cos(decl))) - Math.tan(latRad) * Math.tan(decl);
  const ha = Math.acos(Math.max(-0.99, Math.min(0.99, cosH))) * 180 / Math.PI;
  const sunrise = (720 - 4 * (lon + ha) - eqtime + tz * 60) / 60;
  const sunset = (720 - 4 * (lon - ha) - eqtime + tz * 60) / 60;
  return { sunrise: Math.max(3, Math.min(9, sunrise)), sunset: Math.max(15, Math.min(21, sunset)) };
}

export function calculateTrisakkaFullBala(r) {
  const planets7 = r.planets.slice(0, 7);
  if (planets7.length < 7 || r.cusps.length < 12) return null;
  const positions = planets7.map(p => normalize(p.longitude));
  const signs = positions.map(lon => Math.floor(lon / 30));
  const ascendant = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const debil = [190, 213, 118, 345, 275, 177, 20];
  const moola = [4, 1, 0, 5, 8, 6, 10];
  const own = [[4], [3], [0, 7], [2, 5], [8, 11], [1, 6], [9, 10]];
  const friends = [[1, 2, 4], [0, 3], [0, 1, 4], [0, 5], [0, 1, 2], [3, 6], [3, 5]];
  const enemies = [[5, 6], [], [3], [1], [3, 5], [0, 1], [0, 1, 2]];
  const lords = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];
  const powerless = [4, 10, 4, 7, 7, 10, 1];
  const natural = [60, 51.43, 17.14, 25.71, 34.29, 42.86, 8.57];
  const moonBenefic = dist(positions[0], positions[1]) > 90;

  const baseRows = planets7.map((pl, p) => {
    const lon = positions[p];
    const uchcha = dist(lon, debil[p]) / 3;
    let saptavargaja = 0;
    for (const factor of [1, 2, 3, 7, 9, 12, 30]) {
      const sign = Math.floor(trisakkaVargaLongitude(lon, factor) / 30);
      if (factor === 1 && sign === moola[p]) { saptavargaja += 45; continue; }
      if (own[p].includes(sign)) { saptavargaja += 30; continue; }
      const lord = lords[sign];
      const friend = friends[p].includes(lord);
      const enemy = enemies[p].includes(lord);
      const house = ((signs[lord] - signs[p] + 12) % 12) + 1;
      const tempFriend = [2, 3, 4, 10, 11, 12].includes(house);
      if (friend && tempFriend) saptavargaja += 22.5;
      else if ((friend && !tempFriend) || (!friend && !enemy && tempFriend)) saptavargaja += 15;
      else if (enemy && tempFriend) saptavargaja += 7.5;
      else if (!friend && !enemy && !tempFriend) saptavargaja += 3.75;
      else if (enemy) saptavargaja += 1.875;
      else saptavargaja += 7.5;
    }
    const feminine = p === 1 || p === 5;
    const navSign = Math.floor(trisakkaVargaLongitude(lon, 9) / 30);
    const oja = ((signs[p] % 2 === 1) === feminine ? 15 : 0) + ((navSign % 2 === 1) === feminine ? 15 : 0);
    const houseType = ((signs[p] - ascendant + 12) % 12) % 3;
    const kendradi = [60, 30, 15][houseType];
    const decan = Math.floor((lon % 30) / 10);
    const drekkana = [[0, 2, 4], [1, 5], [3, 6]][decan].includes(p) ? 15 : 0;
    const cuspLon = r.cusps[powerless[p] - 1].longitude;
    const dig = dist(lon, cuspLon) / 3;
    let aspect = 0;
    for (let o = 0; o < 7; o++) {
      if (o === p) continue;
      const angle = normalize(lon - positions[o]);
      const str = aspectVirupa(angle, o);
      const ben = [3, 4, 5].includes(o) || (o === 1 && moonBenefic);
      aspect += ben ? str : -str;
    }
    const components = [uchcha, saptavargaja, oja, kendradi, drekkana, dig, natural[p], aspect / 4];
    const positional = uchcha + saptavargaja + oja + kendradi + drekkana;
    return { id: p, components, positional, directional: dig };
  });

  const pr = r.profile || {};
  const year = Number(pr.year || 2000), month = Number(pr.month || 1), day = Number(pr.day || 1);
  const hour = Number(pr.hour || 12), minute = Number(pr.min || 0), second = Number(pr.sec || 0);
  const tz = Number(pr.tz ?? 6.5), lat = Number(pr.lat ?? 16.84), lon = Number(pr.lon ?? 96.17);
  const localHour = hour + minute / 60 + second / 3600;
  const jd = r.julianDay || (Date.UTC(year, month - 1, day, hour, minute, second) / 86400000 - tz / 24 + 2440587.5);
  const localJD = jd + tz / 24;
  const { sunrise, sunset } = approxSunTimes(year, month, day, lat, lon, tz);
  const oblRad = 23.4393 * Math.PI / 180;
  const declinations = positions.map(sidLon => {
    const tropRad = normalize(sidLon + (r.ayanamsa || 24)) * Math.PI / 180;
    return Math.asin(Math.sin(oblRad) * Math.sin(tropRad)) * 180 / Math.PI;
  });

  const temporal = Array.from({ length: 8 }, () => Array(7).fill(0));
  const noon = localHour < 12 ? localHour * 5 : (24 - localHour) * 5;
  for (const p of [0, 4, 5]) temporal[0][p] = noon;
  for (const p of [1, 2, 6]) temporal[0][p] = 60 - noon;
  temporal[0][3] = 60;
  const phase = dist(positions[0], positions[1]) / 3;
  for (let p = 0; p < 7; p++) {
    const ben = [3, 4, 5].includes(p) || (p === 1 && phase >= 30);
    temporal[1][p] = ben ? phase : 60 - phase;
  }
  temporal[1][1] = 2 * phase;
  temporal[2][4] = 60;
  const isDay = localHour >= sunrise && localHour < sunset;
  const len = isDay ? Math.max(1, sunset - sunrise) : 24 - Math.max(1, sunset - sunrise);
  const elapsedThird = isDay ? localHour - sunrise : (localHour >= sunset ? localHour - sunset : localHour + 24 - sunset);
  const third = Math.min(2, Math.max(0, Math.floor(elapsedThird / (len / 3))));
  temporal[2][(isDay ? [3, 0, 6] : [1, 5, 2])[third]] = 60;

  const isLeap = y => y % 400 === 0 || (y % 4 === 0 && y % 100 !== 0);
  const monthDays = [31, isLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const elapsed = day + monthDays.slice(0, month - 1).reduce((a, b) => a + b, 0);
  const baseDays = (base, init) => {
    let total = init;
    for (let y = base + 1; y < year; y++) total += isLeap(y) ? 366 : 365;
    return total;
  };
  const order = [2, 3, 4, 5, 6, 0, 1];
  const ahargana = baseDays(1951, 174) + elapsed;
  temporal[3][order[posMod(Math.floor(ahargana / 360) * 3 + 1, 7)]] = 15;
  temporal[4][order[posMod(Math.floor(ahargana / 30) * 2 + 1, 7)]] = 30;
  const vaara = baseDays(1827, 244) + elapsed - (localHour < sunrise ? 1 : 0);
  temporal[5][order[posMod(vaara, 7)]] = 45;
  let y = year, m = month;
  if (m < 3) { y -= 1; m += 12; }
  const k = y % 100, j = Math.floor(y / 100);
  let weekday = posMod((day + Math.floor(13 * (m + 1) / 5) + k + Math.floor(k / 4) + Math.floor(j / 4) + 5 * j) % 7 + 6, 7);
  let horaHour = localHour;
  if (horaHour < sunrise) { weekday = posMod(weekday + 6, 7); horaHour += 24; }
  temporal[6][[6, 4, 2, 0, 5, 3, 1][posMod(Math.floor(horaHour - sunrise) + weekday + 1, 7)]] = 60;
  for (let p = 0; p < 7; p++) temporal[7][p] = (24 + declinations[p]) * 1.25 * (p === 0 ? 2 : 1);

  const epoch = [257.4568, 0, 270.22, 164, 220.04, 328.51, 236.74];
  const corr = [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 6.67, -0.00133], [-1, 3.3, 0.0067], [-1, 5, 0.0001], [1, 5, 0.001]];
  const days = localJD - 2415020.5 + (76 - lon) / 360;
  const sunMean = normalize(epoch[0] + days * 0.9856);
  const meanLon = p => {
    const tbl = MEAN_TABLES[p];
    const whole = Math.max(0, Math.floor(days));
    const a = Math.floor(whole / 10000) % 10, b = Math.floor(whole / 1000) % 10, h = Math.floor(whole / 100) % 10;
    let val = tbl[a][tbl[a].length - 1] + tbl[b][tbl[b].length - 2] + tbl[h][tbl[h].length - 3];
    if (tbl[0].length === 5) val += tbl[Math.floor(whole / 10) % 10][1] + tbl[whole % 10][0];
    else val += tbl[Math.floor((whole % 100) / 10)][0] * 10;
    val += tbl[1][0] * (days - Math.floor(days));
    val += epoch[p] + corr[p][0] * (corr[p][1] + corr[p][2] * (year - 1900));
    return normalize(val);
  };

  const motion = Array(7).fill(0);
  motion[0] = temporal[7][0] / 2;
  motion[1] = Math.min(60, temporal[1][1] / 2);
  for (let p = 2; p < 7; p++) {
    const mean = meanLon(p);
    const outer = [2, 4, 6].includes(p);
    motion[p] = dist(outer ? sunMean : mean, (positions[p] + (outer ? mean : sunMean)) / 2) / 3;
  }

  const war = Array(7).fill(0);
  for (let f = 2; f < 6; f++) {
    for (let s = f + 1; s <= 6; s++) {
      if (dist(positions[f], positions[s]) <= 1) {
        const base = p => baseRows[p].positional + baseRows[p].directional + [0, 1, 2, 6].reduce((acc, idx) => acc + temporal[idx][p], 0);
        const a = base(f), b = base(s);
        const transfer = Math.min(60, Math.abs(a - b) / 4);
        if (a >= b) { war[f] += transfer; war[s] -= transfer; }
        else { war[s] += transfer; war[f] -= transfer; }
      }
    }
  }

  const factors = [0.85826, 0.99238, 1.09230, 1.10240, 0.99476, 0.96407, 0.90364];
  const minimum = [5, 6, 5, 7, 6.5, 5.5, 5];
  const planets = baseRows.map(row => {
    const p = row.id;
    const kala = rounded(temporal.reduce((acc, arr) => acc + arr[p], 0) + war[p]);
    const sthana = rounded(row.positional);
    const total = rounded((sthana + rounded(row.directional) + kala + rounded(motion[p]) + rounded(row.components[6]) + rounded(row.components[7])) * factors[p]);
    const rupa = rounded(total / 60);
    return {
      id: p,
      components: row.components.map(rounded),
      temporal: temporal.map(arr => rounded(arr[p])),
      kala,
      war: rounded(war[p]),
      motion: rounded(motion[p]),
      total,
      rupa,
      ratio: rounded(rupa / minimum[p]),
      ishta: rounded(Math.sqrt(Math.max(0, rounded(row.components[0]) * rounded(motion[p])))),
      kashta: rounded(Math.sqrt(Math.max(0, (60 - rounded(row.components[0])) * (60 - rounded(motion[p]))))),
      rank: 0
    };
  });
  [...planets].sort((a, b) => b.ratio - a.ratio).forEach((pl, i) => { pl.rank = i + 1; });

  const adhipati = [0.948293400861, 1.123902498926, 0.829326077702, 0.879352623835, 0.851826649088, 0.876645768025, 1.059270738910];
  const digArr = [30, 20, 10, 30, 50, 20, 0, 10, 40, 30, 50, 50];
  const ref = [58.37, 90.70, 36.57, -0.40, -3.84, -4.41, -7.23, -1.37, 26.34, 62.47, 29.15, 43.37];
  const rawRef = [22.66, 36.24, 42.58, -44.76, -46.42, 119.67, 29.07, -36.98, 9.31, 7.14, -28.02, 14.76];
  const houses = [...r.cusps].sort((a, b) => a.number - b.number).map(cusp => {
    const idx = cusp.number - 1;
    const lord = lords[Math.floor(normalize(cusp.longitude - 30) / 30)];
    const aspect = positions.reduce((sum, pLon, p) => {
      const val = houseAspect(p, normalize(cusp.longitude - pLon));
      return sum + ([1, 3, 4, 5].includes(p) ? val : -val);
    }, 0);
    const lordBala = rounded(planets[lord].total * adhipati[lord]);
    const drig = rounded(ref[idx] + aspect - rawRef[idx]);
    const total = rounded(Math.max(0, lordBala + digArr[idx] + drig));
    return { id: cusp.number, lord, lordBala, dig: digArr[idx], drig, total, rank: 0 };
  });
  [...houses].sort((a, b) => b.total - a.total).forEach((h, i) => { h.rank = i + 1; });

  return { planets, houses };
}

function fmtNum(v, decimals, english) {
  const s = Number(v).toFixed(decimals);
  return english ? s : toMyDigits(s);
}

function renderWaveSVG(values, ranks, labels, standard, english) {
  const width = 560, height = 270;
  const left = standard == null ? 24 : 42;
  const right = width - 12, top = 28, bottom = height - 42;
  const h = bottom - top;
  const maxVal = Math.max(...values, 1);
  const maximum = standard == null ? Math.max(1, maxVal * 1.15) : Math.min(3, Math.max(2, Math.ceil(maxVal * 10) / 10));
  const slot = (right - left) / values.length;

  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const y = bottom - h * (i / 4);
    grid += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#cbd5e1" stroke-opacity="0.5" stroke-width="1"/>`;
  }

  let defs = '<defs>';
  let waves = '';
  let badges = '';
  values.forEach((val, i) => {
    const cx = left + slot * (i + 0.5);
    const peak = bottom - h * (Math.min(maximum, Math.max(0, val)) / maximum);
    const start = Math.max(left, cx - slot * 0.82);
    const end = Math.min(right, cx + slot * 0.82);
    const color = standard != null && val < 0.8 ? '#c04b51' : standard != null && val < 1 ? '#d08a16' : WAVE_PALETTE[i % WAVE_PALETTE.length];
    defs += `<linearGradient id="triw-${i}-${standard == null ? 'h' : 'p'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.88"/><stop offset="100%" stop-color="${color}" stop-opacity="0.55"/></linearGradient>`;
    const d = `M ${start} ${bottom} C ${cx - slot * 0.56} ${bottom}, ${cx - slot * 0.43} ${peak}, ${cx} ${peak} C ${cx + slot * 0.43} ${peak}, ${cx + slot * 0.56} ${bottom}, ${end} ${bottom} Z`;
    waves += `<path d="${d}" fill="url(#triw-${i}-${standard == null ? 'h' : 'p'})" stroke="${color}" stroke-width="1.3"/>`;
    const valStr = fmtNum(val, 2, english);
    const rankStr = english ? String(ranks[i]) : toMyDigits(ranks[i]);
    badges += `<text x="${cx}" y="${Math.max(top + 8, peak - 8)}" text-anchor="middle" font-size="${values.length > 7 ? 10 : 12}" font-weight="700" fill="${color}">${escHtml(valStr)}</text>`;
    badges += `<circle cx="${cx}" cy="${bottom - 14}" r="10" fill="#ffffff" fill-opacity="0.32"/>`;
    badges += `<text x="${cx}" y="${bottom - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">${escHtml(rankStr)}</text>`;
    badges += `<text x="${cx}" y="${bottom + 24}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">${escHtml(labels[i])}</text>`;
  });
  defs += '</defs>';

  let stdLine = '';
  if (standard != null) {
    const sy = bottom - h * (standard / maximum);
    stdLine = `<line x1="${left}" y1="${sy}" x2="${right}" y2="${sy}" stroke="#4f46e5" stroke-width="1.5"/>
      <text x="${left - 5}" y="${sy + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#4f46e5">${escHtml(fmtNum(standard, 2, english))}</text>`;
  }

  return `<svg class="tri-bala-wave" viewBox="0 0 ${width} ${height}" role="img">${defs}${grid}${waves}${stdLine}${badges}</svg>`;
}

export function renderTrisakkaBalaPanel(r, output, housesMode, english) {
  if (!output) return '';
  const nameOf = p => (english ? PLANET_EN[p] : PLANET_MM[p]);
  const accentOf = ratio => (ratio >= 1 ? '#0f8a78' : ratio >= 0.8 ? '#d08a16' : '#c04b51');

  const title = housesMode
    ? (english ? 'House Strength (Bhava Bala)' : 'ဘာဝများ၏အင်အား (ဘာဝဗလ)')
    : (english ? 'Planet Strength (Graha Bala)' : 'ဂြိုဟ်များ၏အင်အား (ဂြဟဗလ)');

  const intro = housesMode
    ? (english ? 'House strength combines lord strength, directional strength and planetary aspects. Values are shown in Virupa and Rupa.'
      : 'ဘာဝတစ်ခုချင်းစီ၏အင်အားကို ဘာဝသခင်အင်အား၊ ဒိဂ်ဗလနှင့် ဘာဝအပေါ်သက်ရောက်သော ဂြိုဟ်မြင်အားတို့ ပေါင်းစပ်တွက်ချက်ထားပါတယ်ခင်ဗျာ။ ရလဒ်ကို Virupa နဲ့ Rupa နှစ်မျိုးလုံး ဖော်ပြထားပါတယ်။')
    : (english ? 'Each ratio compares total strength with the traditional minimum. 1.00 or more is strong, 0.80–0.99 is moderate, and below 0.80 needs support.'
      : 'ဂြိုဟ်တစ်လုံးချင်းစီ၏ စုစုပေါင်းအင်အားကို သတ်မှတ်အနည်းဆုံးအင်အားနှင့် နှိုင်းယှဉ်ပြထားပါသည်။ ၁.၀၀ နှင့်အထက်ကို အားကောင်း၊ ၀.၈၀ မှ ၀.၉၉ ကို အသင့်အတင့်၊ ၀.၈၀ အောက်ကို အားနည်းဟု ဖတ်ရှုနိုင်ပါသည်။');

  let summaryHtml = '';
  if (!housesMode) {
    const strongest = output.planets.reduce((a, b) => (b.ratio > a.ratio ? b : a));
    const weakest = output.planets.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    const avg = output.planets.reduce((s, p) => s + p.ratio, 0) / output.planets.length;
    summaryHtml = `<div class="tri-bala-summary">
      <div class="tri-bala-sum-card"><strong style="color:#0d9488">${escHtml(nameOf(strongest.id))}</strong><span>${english ? 'Strongest' : 'အကောင်းဆုံး'}</span></div>
      <div class="tri-bala-sum-card"><strong style="color:#4f46e5">${escHtml(fmtNum(avg, 2, english))}</strong><span>${english ? 'Average' : 'ပျမ်းမျှ'}</span></div>
      <div class="tri-bala-sum-card"><strong style="color:#ea580c">${escHtml(nameOf(weakest.id))}</strong><span>${english ? 'Needs support' : 'အားဖြည့်ရန်'}</span></div>
    </div>`;
  }

  const waveSvg = housesMode
    ? renderWaveSVG(output.houses.map(h => h.total / 60), output.houses.map(h => h.rank), output.houses.map(h => english ? String(h.id) : toMyDigits(h.id)), null, english)
    : renderWaveSVG(output.planets.map(p => p.ratio), output.planets.map(p => p.rank), output.planets.map(p => english ? PLANET_SYM_EN[p.id] : PLANET_SYM_MM[p.id]), 1, english);

  let tableHtml = '';
  if (housesMode) {
    const headers = english
      ? ['Bhava', 'Bhava Bala', 'In Rupas', 'Bhava Cusp', 'Lord', 'Lord Bala', 'Dig Bala', 'Drig Bala', 'Rank']
      : ['ဘာဝ', 'ဘာဝဗလ', 'Rupa', 'ဘာဝရာသီ', 'သခင်', 'သခင်ဗလ', 'ဒိဂ်ဗလ', 'ဒြိဂ်ဗလ', 'အဆင့်'];
    tableHtml = `<table class="tri-bala-table"><thead><tr>${headers.map(h => `<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>
      ${output.houses.map(h => {
        const cusp = r.cusps.find(c => c.number === h.id);
        const sign = Math.floor(normalize((cusp?.longitude || 0) - 30) / 30);
        const cells = [
          english ? String(h.id) : toMyDigits(h.id), fmtNum(h.total, 2, english), fmtNum(h.total / 60, 2, english),
          SIGN_MM[sign], nameOf(h.lord), fmtNum(h.lordBala, 2, english), fmtNum(h.dig, 2, english),
          fmtNum(h.drig, 2, english), english ? String(h.rank) : toMyDigits(h.rank)
        ];
        return `<tr>${cells.map(c => `<td>${escHtml(c)}</td>`).join('')}</tr>`;
      }).join('')}
    </tbody></table>`;
  } else {
    const enRows = ['Uchcha','Saptavargaja','Oja-Yugma','Kendradi','Drekkana','Sthana Bala','Dig Bala',
      'Natonnata','Paksha','Tribhaga','Abda','Maasa','Vaara','Hora','Ayana','Yuddha','Kaala Bala',
      'Cheshta Bala','Naisargika Bala','Drig Bala','Shadbala','In Rupas','Minimum','Strength','Rank','Ishta Phala','Kashta Phala'];
    const mmRows = ['ဥစ္စာ','သတ္တဝဂ္ဂဇ','အောဇယုဂ္မ','ကေန္ဒြာဒိ','ဒြေက္ကာဏ','ဌာနဗလ','ဒိဂ်ဗလ',
      'နတောန္နတ','ပက္ခ','တြိဘာဂ','အဗ္ဒ','မာသ','ဝါရ','ဟောရာ','အယန','ယုဒ္ဓ','ကာလဗလ',
      'စေဋ္ဌာဗလ','နိုင်သဂ္ဂိကဗလ','ဒြိဂ်ဗလ','ရှဍ်ဗလ','ရူပ','အနည်းဆုံး','အားအချိုး','အဆင့်','ဣဋ္ဌဖလ','ကဋ္ဌဖလ'];
    const mins = [5, 6, 5, 7, 6.5, 5.5, 5];
    const emph = new Set([5, 6, 16, 17, 18, 19, 20, 23]);
    const valOf = (v, i) => {
      if (i <= 4) return v.components[i];
      if (i === 5) return rounded(v.components.slice(0, 5).reduce((a, b) => a + b, 0));
      if (i === 6) return v.components[5];
      if (i <= 14) return v.temporal[i - 7];
      if (i === 15) return v.war;
      if (i === 16) return v.kala;
      if (i === 17) return v.motion;
      if (i === 18) return v.components[6];
      if (i === 19) return v.components[7];
      if (i === 20) return v.total;
      if (i === 21) return v.rupa;
      if (i === 22) return mins[v.id];
      if (i === 23) return v.ratio;
      if (i === 24) return v.rank;
      if (i === 25) return v.ishta;
      return v.kashta;
    };
    tableHtml = `<table class="tri-bala-table"><thead><tr><th>${english ? 'Bala' : 'အားအမျိုးအစား'}</th>${output.planets.map(p => `<th>${escHtml(nameOf(p.id))}</th>`).join('')}</tr></thead><tbody>
      ${enRows.map((_, i) => `<tr class="${emph.has(i) ? 'emph' : ''}"><td>${escHtml(english ? enRows[i] : mmRows[i])}</td>${output.planets.map(p => `<td>${escHtml(fmtNum(valOf(p, i), i === 24 ? 0 : 2, english))}</td>`).join('')}</tr>`).join('')}
    </tbody></table>`;
  }

  let cardsHtml = '';
  if (housesMode) {
    cardsHtml = output.houses.map(h => {
      const rupa = h.total / 60;
      const lvl = rupa >= 7.5 ? 2 : rupa >= 6 ? 1 : 0;
      const rankStr = english ? String(h.rank) : toMyDigits(h.rank);
      const body = english
        ? `${['This house is comparatively delicate and may develop through patience and experience.', 'This house has workable, moderate strength.', 'This house carries clear and dependable strength.'][lvl]} It chiefly describes ${HOUSE_THEMES_EN[h.id - 1]}. Its current rank among the twelve houses is ${rankStr}.`
        : `${['ဒီဘာဝဟာ အခြားဘာဝတွေနဲ့နှိုင်းယှဉ်ရင် အင်အားနူးညံ့တဲ့အတွက် အချိန်ယူပြီး တည်ငြိမ်စွာဖော်ဆောင်ရမယ့် အခြေအနေရှိပါတယ်ခင်ဗျာ။', 'ဒီဘာဝဟာ အသင့်အတင့်ကောင်းမွန်တဲ့အင်အားရှိပြီး ကြိုးစားမှုနဲ့အတူ ရလဒ်ကောင်းတွေ ဖော်ဆောင်နိုင်ပါတယ်ခင်ဗျာ။', 'ဒီဘာဝဟာ ဇာတာထဲမှာ အင်အားကောင်းပြီး အားကိုးရတဲ့အခြေအနေရှိပါတယ်ခင်ဗျာ။'][lvl]} အဓိကအားဖြင့် ${HOUSE_THEMES_MM[h.id - 1]}တို့ကို ဖော်ပြပေးနေပါတယ်။ ဘာဝ ၁၂ တန့်အနက် အင်အားအဆင့် ${rankStr} မှာ ရပ်တည်နေပါတယ်။`;
      return `<div class="tri-bala-card">
        <h4 style="color:#0d9488;margin:0 0 8px">${english ? 'House' : 'ဘာဝ'} ${english ? h.id : toMyDigits(h.id)} &nbsp;•&nbsp; ${escHtml(fmtNum(rupa, 2, english))} Rupa</h4>
        <div class="tri-bala-reading-box">${escHtml(body)}</div>
      </div>`;
    }).join('');
  } else {
    const miniLabels = english
      ? ['Position', 'Direction', 'Time', 'Motion', 'Natural', 'Aspect']
      : ['တည်နေရာ', 'အရပ်မျက်နှာ', 'အချိန်', 'အသွားအလာ', 'မူလသဘာဝ', 'အမြင်အယှဉ်'];
    cardsHtml = output.planets.map(p => {
      const color = accentOf(p.ratio);
      const lvl = p.ratio >= 1 ? 2 : p.ratio >= 0.8 ? 1 : 0;
      const status = english ? ['Needs support', 'Moderate', 'Strong'][lvl] : ['အားနည်း', 'အသင့်အတင့်', 'အားကောင်း'][lvl];
      const vals = [p.components.slice(0, 5).reduce((a, b) => a + b, 0), p.components[5], p.kala, p.motion, p.components[6], p.components[7]];
      const pct = Math.min(100, Math.max(0, (p.ratio / 1.4) * 100));
      const text = english
        ? `${PLANET_TOPICS_EN[p.id][lvl]}\n\n${PLANET_TOPICS_EN[p.id][3]}`
        : `${PLANET_TOPICS_MM[p.id][lvl]}\n\n${PLANET_TOPICS_MM[p.id][3]}\n\n${PLANET_CLOSING_MM[lvl]}`;
      return `<div class="tri-bala-card">
        <div class="tri-bala-planet-head">
          <div class="tri-bala-badge" style="background:${color}">${escHtml(fmtNum(p.ratio, 2, english))}</div>
          <div>
            <strong>${escHtml(nameOf(p.id))}</strong>
            <span style="color:${color}">${escHtml(status)} &nbsp;•&nbsp; ${escHtml(fmtNum(p.rupa, 2, english))} Rupa</span>
          </div>
        </div>
        <div class="tri-bala-progress"><div style="width:${pct.toFixed(1)}%;background:${color}"></div></div>
        <div class="tri-bala-mini-grid">
          ${miniLabels.map((lbl, idx) => `<div><small>${escHtml(lbl)}</small><b>${escHtml(fmtNum(vals[idx], 1, english))}</b></div>`).join('')}
        </div>
        <div class="tri-bala-reading-box">${escHtml(text).replace(/\n/g, '<br>')}</div>
      </div>`;
    }).join('');
  }

  return `<div class="tri-bala-panel">
    <h3 class="tri-bala-title">${escHtml(title)}</h3>
    <p class="tri-bala-intro">${escHtml(intro)}</p>
    ${summaryHtml}
    <div class="tri-bala-card">
      <h4 class="tri-bala-subhead">${housesMode ? (english ? 'Bhava Bala (In Rupas)' : 'ဘာဝဗလ (Rupa ဖြင့်)') : (english ? 'Shadbala Strength' : 'ဂြိုဟ်အင်အား နှိုင်းယှဉ်ချက်')}</h4>
      ${!housesMode ? `<p class="tri-bala-caption">${english ? 'Ratio = total Virupa / traditional minimum. The indigo line marks 1.00.' : 'အချိုး = စုစုပေါင်း Virupa ÷ သတ်မှတ်အနည်းဆုံးအင်အား ဖြစ်ပြီး ခရမ်းပြာမျဉ်းသည် ၁.၀၀ စံအင်အားကို ပြထားပါသည်။'}</p>` : ''}
      ${waveSvg}
      ${!housesMode ? `<p class="tri-bala-caption">${english ? 'Wave height: strength ratio · Amber/Red: below minimum · Circle: rank' : 'လှိုင်းအမြင့် = အင်အားအချိုး · ပယင်း/အနီ = စံအောက် · စက်ဝိုင်းအတွင်း = အဆင့်'}</p>` : ''}
    </div>
    <h4 class="tri-bala-subhead" style="margin:4px 0">${housesMode ? (english ? 'Detailed Bhava Bala Calculation' : 'ဘာဝဗလ အသေးစိတ်တွက်ချက်မှု') : (english ? 'Detailed Shadbala Calculation' : 'ဂြဟဗလ အသေးစိတ်တွက်ချက်မှု')}</h4>
    <div class="tri-bala-table-wrap">${tableHtml}</div>
    <p class="tri-bala-caption">${english ? 'Swipe left or right to inspect every column. Values are in Virupa except Rupa, ratios and ranks.' : 'တန်ဖိုးအားလုံးကို အပြည့်အစုံကြည့်ရန် ဇယားကို ဘယ်ညာဆွဲနိုင်ပါသည်။ ရူပ၊ အားအချိုးနှင့် အဆင့်တန်းမှလွဲ၍ ကျန်တန်ဖိုးများကို Virupa ဖြင့် ဖော်ပြထားပါသည်။'}</p>
    ${cardsHtml}
  </div>`;
}
