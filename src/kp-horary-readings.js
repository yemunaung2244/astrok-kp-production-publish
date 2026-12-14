import { horaryAnalysisNarrative } from './kp-ios-horary-narrative.js';
import { planetSignifications } from './kp-analysis.js';
import { dashaTimeline } from './kp-dasha.js';
import { calculate, transitLongitudeAt, normalize } from './kp-core.js';
import { planetLabel } from './locale.js';

// Question rules mirror KPHoraryQuestionCatalog.swift. The browser reads the
// generated catalog JSON, including each iOS key, cusp and house combination.
const CORE_RULES={
  0:[10,[2,6,10,11],[5,8,12],'timing'],1:[3,[3,9,11],[6,8,12],'news'],
  2:[6,[1,5,11],[6,8,12],'health'],3:[6,[1,5,11],[6,8,12],'health'],
  4:[6,[1,5,11],[6,8,12],'health'],5:[6,[1,5,11],[6,8,12],'health'],
  6:[12,[6,8,12],[1,5,11],'healthRisk'],7:[8,[6,8,12],[1,5,11],'healthRisk'],
  8:[8,[1,5,11],[6,8,12],'health'],9:[4,[2,4,11],[8,12],'health'],
  10:[11,[1,5,11],[6,8,12],'health'],11:[11,[1,5,11],[6,8,12],'health'],
  12:[8,[6,8,12],[1,5,11],'healthRisk'],13:[9,[1,5,11],[6,8,12],'health'],
  14:[9,[1,5,11],[6,8,12],'health'],15:[6,[6,8,12],[1,5,11],'healthRisk'],
  16:[1,[1,5,11],[6,8,12],'health'],17:[6,[1,5,11],[6,8,12],'health'],
  18:[7,[2,7,11],[1,6,10,12],'marriage'],19:[5,[5,7,11],[6,8,12],'love'],
  20:[7,[2,7,11],[1,6,10,12],'spouse'],21:[1,[1,5],[6,8,12],'appearance'],
  22:[5,[1,5],[6,8,12],'mind']
};
const DATE_MS=86400000;
const MM_DIGITS=['၀','၁','၂','၃','၄','၅','၆','၇','၈','၉'];
const mmNum=n=>String(n).replace(/\d/g,d=>MM_DIGITS[Number(d)]);
const houseText=(h,en)=>en?`house ${h}`:`${mmNum(h)} တန့်`;
const housesText=(list,en)=>list.length?list.map(h=>houseText(h,en)).join(en?', ':'၊ '):(en?'none':'မရှိပါ');
const uniqueHouses=p=>[...new Set((p?.levels||[]).flat())].sort((a,b)=>a-b);
const strength=(p,h)=>{const i=p?.levels.findIndex(level=>level.includes(h))??-1;return i<0?0:4-i;};
const sum=(p,houses)=>houses.reduce((n,h)=>n+strength(p,h),0);
const normalized=(p,houses)=>houses.length?Math.trunc(sum(p,houses)*10/houses.length):0;
const profileFor=(chart,sig,house)=>sig.find(p=>p.planet.name===chart.cusps[house-1]?.lords.subLord);
const countedFrom=(house,base)=>(base+house-2)%12+1;
const rulingEntries=(chart,stamp)=>{
  const weekday=['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ'][new Date(stamp+Number(chart.profile.tz)*3600000).getUTCDay()];
  const moon=chart.planets[1].lords,asc=chart.cusps[0].lords;
  return [
    ['နေ့သခင်','Day Lord',weekday],
    ['စန်းသခင်','Moon Sign Lord',moon.signLord],
    ['စန်းစီးနက္ခတ်သခင်','Moon Star Lord',moon.starLord],
    ['စန်းစီးဘုတ္တိသခင်','Moon Sub Lord',moon.subLord],
    ['လဂ်သခင်','Asc Sign Lord',asc.signLord],
    ['လဂ်စီးနက္ခတ်သခင်','Asc Star Lord',asc.starLord],
    ['လဂ်စီးဘုတ္တိသခင်','Asc Sub Lord',asc.subLord]
  ];
};
function activeDashaAt(chart,stamp){
  const timeline=dashaTimeline(chart.planets[1].longitude,chart.utc);
  for(const major of timeline){
    if(stamp<Date.parse(major.start)||stamp>=Date.parse(major.end))continue;
    for(const bhukti of major.children){
      if(stamp<Date.parse(bhukti.start)||stamp>=Date.parse(bhukti.end))continue;
      for(const antara of bhukti.children){
        if(stamp>=Date.parse(antara.start)&&stamp<Date.parse(antara.end))return [major.lord,bhukti.lord,antara.lord];
      }
    }
  }
  const first=timeline[0],b=first?.children?.[0],a=b?.children?.[0];
  return first&&b&&a?[first.lord,b.lord,a.lord]:[];
}

async function inLawSaleReading(chart, question, sig, english, options){
  const t=(my,en)=>english?en:my;
  const h=n=>houseText(n,english);
  const hs=list=>housesText(list,english);
  const name=value=>planetLabel(value,english);
  const byName=new Map(sig.map(p=>[p.planet.name,p]));
  const isMother=chart.profile.inLawOwner==='mother';
  if(!isMother&&chart.profile.inLawOwner!=='father'){
    throw new Error(t('အိမ်ပိုင်ရှင်က ယောက္ခမမလား၊ ယောက္ခမထီးလား ရွေးပေးပါ။','Select whether the owner is your mother-in-law or father-in-law.'));
  }
  const owner=countedFrom(isMother?4:9,7);
  const fromOwner=house=>countedFrom(house,owner);
  const q={...question,cusp:fromOwner(question.cusp),support:question.support.map(fromOwner),obstacle:question.obstacle.map(fromOwner),saleHouses:[3,5,10].map(fromOwner)};
  const primary=profileFor(chart,sig,q.cusp);
  if(!primary)throw new Error('Cusp sub-lord could not be determined.');
  const ownerHouse=fromOwner(4),buyerHouse=fromOwner(7);
  const seller3=fromOwner(3),seller5=fromOwner(5),seller10=fromOwner(10);
  const seller2=fromOwner(2),seller11=fromOwner(11);
  const delayHouses=[4,6,8,12].map(fromOwner);
  const gainHouses=[seller2,seller11];
  const allSupportHouses=[...new Set([...q.saleHouses,...gainHouses])];
  // KP Reader VI checks the buyer's property cusp (the seller's tenth) for
  // a link to the seller's third or tenth, and uses 3–5–10 for the sale periods.
  const linked=[seller3,seller10].filter(house=>strength(primary,house)>0);
  const star=chart.planets.find(planet=>planet.name===primary.planet.lords.starLord);
  const retroStar=Boolean(star&&star.index<7&&star.speed<0);
  const retroSub=primary.planet.index<7&&primary.planet.speed<0;
  const now=options.now??Date.parse(chart.utc);
  const window=linked.length&&!retroStar
    ? await horaryTiming(chart,{...q,waitForDirect:retroSub?primary.planet.name:null},sig,{...options,now})
    : null;
  const period=periodText(window,chart.profile,english);
  const soon=Boolean(window&&window.start<now+90*DATE_MS);
  const ownerName=isMother?t('ယောက္ခမမ','Mother-in-law'):t('ယောက္ခမထီး','Father-in-law');

  // Decisive prediction: clearly state whether it will sell or not, and when.
  const prediction=period
    ? (soon
      ? t(
          `${ownerName}အိမ် အမြန်ရောင်းထွက်ပါမယ်ခင်ဗျာ။ ရက် ၉၀ အတွင်း အရောင်းအဝယ်ပြီးမြောက်မယ့် အဓိကကာလက ${period} ဖြစ်ပါတယ်။`,
          `Your ${ownerName.toLowerCase()}’s house will sell soon. The qualifying period to complete the sale within 90 days is ${period}.`
        )
      : t(
          `လတ်တလော ရက် ၉၀ အတွင်း အမြန်အရောင်းမထွက်သေးပါဘူးခင်ဗျာ။ ဒါပေမဲ့ နောက်ပိုင်းတွင် ရောင်းထွက်ပါမယ် — အရောင်းအဝယ်ပြီးမြောက်မယ့် အဓိကကာလက ${period} ဖြစ်ပါတယ်။`,
          `Your ${ownerName.toLowerCase()}’s house will not sell quickly within 90 days, but it will sell later. The qualifying period to complete the sale is ${period}.`
        ))
    : !linked.length
      ? t(
          `လက်ရှိဟူးရားဇာတာအရ ${ownerName}အိမ် အရောင်းမထွက်သေးပါဘူးခင်ဗျာ။ အရောင်းဆုံးဖြတ်ဘာဝ (${h(q.cusp)}) ရဲ့ ဘုတ္တိသခင် ${name(primary.planet.name)} ဟာ အဓိကအရောင်းဘာဝများဖြစ်တဲ့ ${h(seller3)} နဲ့ ${h(seller10)} တို့ကို အကျိုးမဆောင်ထားလို့ အရောင်းအဝယ် မဖြစ်မြောက်သေးပါဘူး။`,
          `Your ${ownerName.toLowerCase()}’s house will not sell yet. The sub-lord of the decisive sale cusp (${h(q.cusp)}), ${name(primary.planet.name)}, does not signify either decisive sale house (${h(seller3)} or ${h(seller10)}).`
        )
      : retroStar
        ? t(
            `လက်ရှိဟူးရားဇာတာအရ ${ownerName}အိမ် အရောင်းမထွက်သေးပါဘူးခင်ဗျာ။ အရောင်းဆုံးဖြတ်ဘာဝ (${h(q.cusp)}) ရဲ့ ဘုတ္တိသခင် ${name(primary.planet.name)} စီးထားတဲ့ နက္ခတ်သခင် ${name(primary.planet.lords.starLord)} ဝ (နောက်ပြန်သွား) နေလို့ အရောင်းအဝယ် ပြီးမြောက်ဖို့ အားမပေးသေးပါဘူး။`,
            `Your ${ownerName.toLowerCase()}’s house will not sell yet. The sub-lord of the decisive sale cusp (${h(q.cusp)}), ${name(primary.planet.name)}, is in the star of retrograde ${name(primary.planet.lords.starLord)}, which denies completion.`
          )
        : t(
            `လက်ရှိဟူးရားဇာတာအရ ${ownerName}အိမ် အရောင်းမထွက်သေးပါဘူးခင်ဗျာ။ အရောင်းဘာဝဘုတ္တိသခင်က အရောင်းဘက်ကို ချိတ်ဆက်ထားပေမယ့် လာမယ့် ၂ နှစ်အတွင်း အရောင်းဘာဝ ၃ ခုလုံး (${hs(q.saleHouses)}) နဲ့ စိုးမိုးဂြိုဟ်များ ကိုက်ညီတဲ့ ဒသာ၊ ဘုတ္တိ၊ အန္တရ ကာလ မပေါ်သေးလို့ ရောင်းထွက်မယ့်ကာလ မသတ်မှတ်နိုင်သေးပါဘူး။`,
            `Your ${ownerName.toLowerCase()}’s house will not sell yet. Although the sale cusp sub-lord connects to a sale house, no Dasha, Bhukti, and Antara period within the next 2 years activates all three sale houses (${hs(q.saleHouses)}) together with the Ruling Planets.`
          );

  // 1. Derived Houses
  const relationStep=isMother
    ? t(`မေးသူ (${h(1)}) → အိမ်ထောင်ဖက် (${h(7)}) → အိမ်ထောင်ဖက်၏ မိခင်ဖြစ်သူ ${ownerName} (${h(7)} မှ ၄ တန့်မြောက် = ${h(owner)})`,
        `Querent (${h(1)}) → spouse (${h(7)}) → ${ownerName.toLowerCase()} (4th from 7th = radical ${h(owner)})`)
    : t(`မေးသူ (${h(1)}) → အိမ်ထောင်ဖက် (${h(7)}) → အိမ်ထောင်ဖက်၏ ဖခင်ဖြစ်သူ ${ownerName} (${h(7)} မှ ၉ တန့်မြောက် = ${h(owner)})`,
        `Querent (${h(1)}) → spouse (${h(7)}) → ${ownerName.toLowerCase()} (9th from 7th = radical ${h(owner)})`);
  const section1=t(
    `၁။ ဘာဝလှည့်သတ်မှတ်ချက်\n${relationStep} ကို မူတည်ပြီး ဘာဝများကို လှည့်ယူပါတယ်။\n• ပိုင်ရှင်၏အိမ် = ${h(ownerHouse)} ၊ ဝယ်သူ = ${h(buyerHouse)}\n• အဓိကအရောင်းဘာဝ ၃ ခု (ပိုင်ရှင်ဘက်မှ ၃၊ ၅၊ ၁၀) = ${h(seller3)} (အိမ်လက်လွှတ်ခြင်း/စာချုပ်)၊ ${h(seller5)} (ဝယ်သူဘက်မှ ဝယ်ယူအကျိုးရှိခြင်း)၊ ${h(seller10)} (ဝယ်သူလက်ထဲ အိမ်ရောက်ခြင်း — အရောင်းဆုံးဖြတ် အဓိကဘာဝ)\n• ရောင်းရငွေနှင့် အောင်မြင်မှုဘာဝ (ပိုင်ရှင်ဘက်မှ ၂၊ ၁၁) = ${h(seller2)} ၊ ${h(seller11)}\n• ကြန့်ကြာ/တားဆီးဘာဝ (ပိုင်ရှင်ဘက်မှ ၄၊ ၆၊ ၈၊ ၁၂) = ${hs(delayHouses)}`,
    `1. Derived House Mapping\nThe ${ownerName.toLowerCase()} is placed at radical house ${owner} (${relationStep}). The property is radical house ${ownerHouse} and the buyer is radical house ${buyerHouse}.\n• Decisive sale houses (seller’s 3rd, 5th, 10th): ${h(seller3)} (leaving property/agreement), ${h(seller5)} (buyer’s gain), ${h(seller10)} (buyer’s property — decisive sale cusp).\n• Proceeds & gain (seller’s 2nd, 11th): ${h(seller2)}, ${h(seller11)}.\n• Delay/obstacle houses (seller’s 4th, 6th, 8th, 12th): ${hs(delayHouses)}.`
  );

  // 2. Primary Decisive Sale Cusp Analysis
  const saleCuspLords=chart.cusps[q.cusp-1].lords;
  const primaryAll=uniqueHouses(primary);
  const primarySupport=allSupportHouses.filter(x=>primaryAll.includes(x));
  const primaryDelay=delayHouses.filter(x=>primaryAll.includes(x));
  const levelLabels=english?['L1 (Star occ)','L2 (Planet occ)','L3 (Star own)','L4 (Planet own)']:['အဆင့် ၁ (နက္ခတ်သခင်ရပ်)','အဆင့် ၂ (ဂြိုဟ်ရပ်)','အဆင့် ၃ (နက္ခတ်သခင်ပိုင်)','အဆင့် ၄ (ဂြိုဟ်ပိုင်)'];
  const levelSummary=primary.levels
    .map((lvl,i)=>lvl.length?`${levelLabels[i]}: ${hs(lvl)}`:null)
    .filter(Boolean)
    .join(english?'; ':' ၊ ');
  const retroNote=retroStar
    ? t(`နက္ခတ်သခင် ${name(primary.planet.lords.starLord)} ဝ (နောက်ပြန်သွား) နေသဖြင့် အရောင်းကတိကို ပျက်ပြယ်စေပါတယ်။`,
        `Star lord ${name(primary.planet.lords.starLord)} is retrograde, which denies the sale promise.`)
    : retroSub
      ? t(`ဘုတ္တိသခင် ${name(primary.planet.name)} ကိုယ်တိုင် ဝနေသဖြင့် လမ်းကြောင်းမှန် (Direct) ပြန်သွားမယ့်ကာလကို စောင့်ပြီးမှ အရောင်းအဝယ်ပြီးမြောက်နိုင်ပါတယ်။`,
          `Sub-lord ${name(primary.planet.name)} is retrograde, so completion waits until it turns direct.`)
      : t(`ဘုတ္တိသခင် ${name(primary.planet.name)} ရော၊ စီးနက္ခတ်သခင် ${name(primary.planet.lords.starLord)} ပါ ဝခြင်း (နောက်ပြန်သွားခြင်း) မရှိဘဲ ပုံမှန်သွားနေပါတယ်။`,
          `Both sub-lord ${name(primary.planet.name)} and its star lord ${name(primary.planet.lords.starLord)} are direct.`);
  const section2=t(
    `၂။ အရောင်းဆုံးဖြတ် အဓိကဘာဝ (${h(q.cusp)}) သုံးသပ်ချက်\n• ${h(q.cusp)} ၏ ရာသီသခင် = ${name(saleCuspLords.signLord)} ၊ နက္ခတ်သခင် = ${name(saleCuspLords.starLord)} ၊ ဘုတ္တိသခင် = ${name(primary.planet.name)}\n• ဘုတ္တိသခင် ${name(primary.planet.name)} သည် ${name(primary.planet.lords.starLord)} နက္ခတ်နှင့် ${name(primary.planet.lords.subLord)} ဘုတ္တိကို စီးထားပြီး စုစုပေါင်းအကျိုးဆောင်ဘာဝများ = ${hs(primaryAll)} (${levelSummary})\n• အရောင်းဘက် အကျိုးဆောင်မှု = ${primarySupport.length?`${hs(primarySupport)} (${linked.length?`အဓိကအရောင်းဘာဝ ${hs(linked)} နှင့် ချိတ်ဆက်ထားသည်`:`အဓိကအရောင်းဘာဝ ${h(seller3)}၊ ${h(seller10)} နှင့် မချိတ်ဆက်ပါ`})`:'အရောင်းဘာဝများနှင့် မချိတ်ဆက်ပါ'}\n• ကြန့်ကြာ/တားဆီးဘက် အကျိုးဆောင်မှု = ${hs(primaryDelay)}\n• ဂြိုဟ်သွားစစ်ဆေးချက် = ${retroNote}`,
    `2. Decisive Sale Cusp (${h(q.cusp)}) Analysis\n• Sign Lord: ${name(saleCuspLords.signLord)}, Star Lord: ${name(saleCuspLords.starLord)}, Sub-Lord: ${name(primary.planet.name)}.\n• Sub-lord ${name(primary.planet.name)} is in the star of ${name(primary.planet.lords.starLord)} and sub of ${name(primary.planet.lords.subLord)}, signifying ${hs(primaryAll)} (${levelSummary}).\n• Sale-supporting houses signified: ${primarySupport.length?`${hs(primarySupport)} (${linked.length?`linked to decisive ${hs(linked)}`:`not linked to decisive ${h(seller3)} or ${h(seller10)}`})`:'none'}.\n• Delay/obstacle houses signified: ${hs(primaryDelay)}.\n• Motion check: ${retroNote}`
  );

  // 3. Supporting Cusps Breakdown
  const cuspRoles=[
    [seller3,t('အိမ်လက်လွှတ်ခြင်း/စာချုပ် (ပိုင်ရှင်၏ ၃ တန့်)','Leaving property / contract (seller’s 3rd)')],
    [seller5,t('ဝယ်သူအကျိုးအမြတ် (ပိုင်ရှင်၏ ၅ တန့်)','Buyer’s gain (seller’s 5th)')],
    [seller2,t('ရောင်းရငွေလက်ခံမှု (ပိုင်ရှင်၏ ၂ တန့်)','Sale proceeds (seller’s 2nd)')],
    [seller11,t('အရောင်းအဝယ်အောင်မြင်မှု (ပိုင်ရှင်၏ ၁၁ တန့်)','Fulfilment of sale (seller’s 11th)')]
  ];
  const cuspLines=cuspRoles.map(([houseNum,role])=>{
    const prof=profileFor(chart,sig,houseNum);
    if(!prof)return null;
    const all=uniqueHouses(prof);
    const pos=allSupportHouses.filter(x=>all.includes(x));
    const neg=delayHouses.filter(x=>all.includes(x));
    return t(
      `• ${h(houseNum)} [${role}] — ဘုတ္တိသခင် ${name(prof.planet.name)} (${name(prof.planet.lords.starLord)} နက္ခတ်) သည် အရောင်းဘက် ${hs(pos)} ကို အကျိုးဆောင်ပြီး ကြန့်ကြာဘက် ${hs(neg)} နှင့် ချိတ်ဆက်ထားပါတယ်။`,
      `• ${h(houseNum)} [${role}] — Sub-lord ${name(prof.planet.name)} (in star of ${name(prof.planet.lords.starLord)}) signifies sale/gain ${hs(pos)} and delay ${hs(neg)}.`
    );
  }).filter(Boolean);
  const section3=t(
    `၃။ ပံ့ပိုးဘာဝများ၏ အကျိုးဆောင်မှု\n${cuspLines.join('\n')}`,
    `3. Supporting Cusps Breakdown\n${cuspLines.join('\n')}`
  );

  // 4. Dasha / Bhukti / Antara Analysis
  const formatLordLine=(label,lordName)=>{
    const prof=byName.get(lordName);
    const all=uniqueHouses(prof);
    const saleHit=q.saleHouses.filter(x=>all.includes(x));
    const gainHit=gainHouses.filter(x=>all.includes(x));
    const delayHit=delayHouses.filter(x=>all.includes(x));
    return t(
      `• ${label} ${name(lordName)} — အရောင်းဘာဝ ${hs(saleHit)} ၊ ငွေ/အောင်မြင်မှု ${hs(gainHit)} ၊ ကြန့်ကြာဘာဝ ${hs(delayHit)} ကို အကျိုးဆောင်ပါတယ်။`,
      `• ${label} ${name(lordName)} — signifies sale ${hs(saleHit)}, gain ${hs(gainHit)}, delay ${hs(delayHit)}.`
    );
  };
  const dbaLabels=english?['Mahadasha','Bhukti','Antara']:['မဟာဒသာသခင်','ဘုတ္တိသခင်','အန္တရသခင်'];
  let section4;
  if(window){
    const lordLines=window.lords.map((lord,i)=>formatLordLine(dbaLabels[i],lord));
    section4=t(
      `၄။ ဒသာ၊ ဘုတ္တိ၊ အန္တရ သုံးသပ်ချက် (${period})\nအရောင်းအားသာတဲ့ ဒသာ၊ ဘုတ္တိ၊ အန္တရ = ${window.lords.map(name).join(' → ')} ဖြစ်ပြီး အဓိကအရောင်းဘာဝ ၃ ခု (${hs(q.saleHouses)}) စလုံးကို စုပေါင်းအကျိုးဆောင်ပေးထားပါတယ်။\n${lordLines.join('\n')}`,
      `4. Dasha, Bhukti & Antara Analysis (${period})\nThe qualifying Dasha, Bhukti and Antara are ${window.lords.map(name).join(', ')}, jointly activating all three sale houses (${hs(q.saleHouses)}).\n${lordLines.join('\n')}`
    );
  }else{
    const currentLords=activeDashaAt(chart,now);
    const currentLines=currentLords.map((lord,i)=>formatLordLine(dbaLabels[i],lord));
    const missingNow=q.saleHouses.filter(houseNum=>!currentLords.some(lord=>strength(byName.get(lord),houseNum)>0));
    section4=t(
      `၄။ ဒသာ၊ ဘုတ္တိ၊ အန္တရ သုံးသပ်ချက်\nလက်ရှိလည်ပတ်နေသော ဒသာ၊ ဘုတ္တိ၊ အန္တရ = ${currentLords.length?currentLords.map(name).join(' → '):'မတွက်ချက်နိုင်ပါ'} ဖြစ်ပါတယ်။\n${currentLines.join('\n')}\n${!linked.length||retroStar?'အရောင်းဆုံးဖြတ်ဘာဝကိုယ်တိုင်က အရောင်းကတိ မပေးသေးသဖြင့် ဒသာကာလကို အတည်မပြုနိုင်သေးပါ။':missingNow.length?`လက်ရှိဒသာတွင် အဓိကအရောင်းဘာဝ ${hs(missingNow)} လိုအပ်နေပြီး လာမယ့် ၂ နှစ်အတွင်း အရောင်းဘာဝ ၃ ခုလုံးနှင့် စိုးမိုးဂြိုဟ်များ တစ်ပြိုင်နက်ကိုက်ညီတဲ့ ကာလ မပေါ်သေးပါ။`:'လာမယ့် ၂ နှစ်အတွင်း အရောင်းဘာဝ ၃ ခုလုံးနှင့် စိုးမိုးဂြိုဟ်များ တစ်ပြိုင်နက်ကိုက်ညီတဲ့ ကာလ မပေါ်သေးပါ။'}`,
      `4. Dasha, Bhukti & Antara Analysis\nCurrent Dasha, Bhukti, and Antara: ${currentLords.length?currentLords.map(name).join(', '):'unavailable'}.\n${currentLines.join('\n')}\n${!linked.length||retroStar?'Because the decisive cusp does not promise the sale, no Dasha period is confirmed.':'No Dasha, Bhukti, and Antara period within the next 2 years satisfies all three sale houses together with Ruling Planet confirmation.'}`
    );
  }

  // 5. Ruling Planets & Correlation
  const rpEntries=rulingEntries(chart,Date.parse(chart.utc));
  const rpSummary=rpEntries.map(([mm,en,lord])=>`${english?en:mm}: ${name(lord)}`).join(english?', ':' ၊ ');
  const uniqueHoraryRp=[...new Set(rpEntries.map(x=>x[2]))];
  const rpSaleSupporting=uniqueHoraryRp.filter(lord=>q.saleHouses.some(houseNum=>strength(byName.get(lord),houseNum)>0));
  let section5;
  if(window){
    const commonNames=(window.commonRulers||[]).map(name).join(english?', ':'၊ ');
    const matchedNames=(window.matchedLords||[]).map(name).join(english?', ':'၊ ');
    section5=t(
      `၅။ စိုးမိုးဂြိုဟ် (Ruling Planets) နှင့် ဒသာဆက်စပ်မှု\n• ဟူးရားမေးချိန် စိုးမိုးဂြိုဟ်များ — ${rpSummary}\n• အရောင်းကာလ ကောဇာစိုးမိုးဂြိုဟ်များနှင့် တိုက်ဆိုင်ကိုက်ညီသော စိုးမိုးဂြိုဟ်များ = ${commonNames||'မရှိပါ'}\n• ဒသာ၊ ဘုတ္တိ၊ အန္တရ သခင်များနှင့် တိုက်ရိုက်ချိတ်ဆက်ကိုက်ညီသော စိုးမိုးဂြိုဟ် = ${matchedNames||'မရှိပါ'} (စိုးမိုးဂြိုဟ် အတည်ပြုချက် ကိုက်ညီသဖြင့် ${period} ကာလကို အရောင်းပြီးမြောက်ကာလအဖြစ် သတ်မှတ်ပါတယ်)`,
      `5. Ruling Planets & Dasha Correlation\n• Horary Ruling Planets: ${rpSummary}.\n• Ruling Planets shared between horary moment and sale-window transit: ${commonNames||'none'}.\n• Qualifying Dasha/Bhukti/Antara lord(s) confirmed by Ruling Planets: ${matchedNames||'none'}, sealing ${period} as the sale window.`
    );
  }else{
    section5=t(
      `၅။ စိုးမိုးဂြိုဟ် (Ruling Planets) နှင့် ဒသာဆက်စပ်မှု\n• ဟူးရားမေးချိန် စိုးမိုးဂြိုဟ်များ — ${rpSummary}\n• အရောင်းဘာဝ (${hs(q.saleHouses)}) နှင့် ချိတ်ဆက်မှုရှိသော စိုးမိုးဂြိုဟ်များ = ${rpSaleSupporting.length?rpSaleSupporting.map(name).join('၊ '):'မရှိပါ'}\n• စိုးမိုးဂြိုဟ်များနှင့် ဒသာ၊ ဘုတ္တိ၊ အန္တရ တို့ တစ်ပြိုင်နက် ကိုက်ညီအတည်ပြုနိုင်တဲ့ ကာလ မပေါ်သေးသဖြင့် လက်ရှိတွင် အရောင်းမထွက်သေးကြောင်း သုံးသပ်ရပါတယ်။`,
      `5. Ruling Planets & Dasha Correlation\n• Horary Ruling Planets: ${rpSummary}.\n• Ruling Planets connected to sale houses (${hs(q.saleHouses)}): ${rpSaleSupporting.length?rpSaleSupporting.map(name).join(', '):'none'}.\n• Without both full sale-house Dasha activation and Ruling Planet confirmation, no sale period is confirmed yet.`
    );
  }

  return {
    question:q, prediction, analysis:[section1,section2,section3,section4,section5].join('\n\n'),
    period, window, balance:sum(primary,q.support)-sum(primary,q.obstacle),
    answer:soon?'Yes':'No', summaryReason:prediction,
  };
}
function ruleFor(q){if(q.kind!=='core')return q;const [cusp,support,obstacle,kind]=CORE_RULES[Number(q.key.split('_')[1])]||CORE_RULES[0];return{...q,cusp,support,obstacle,kind};}
function assessment(chart,q,sig){const primary=profileFor(chart,sig,q.key==='business_07_08'?12:q.kind==='foreign_return'?4:q.cusp);if(!primary)return null;const profile=h=>profileFor(chart,sig,h);let support,obstacle;
  if(q.key==='business_07_08'){
    support=sum(profile(12),[4,5,8,12])*4+sum(profile(2),[2,5,11])+sum(profile(11),[4,5,8,11,12]);
    obstacle=sum(profile(6),[6])*4+sum(profile(12),[6])+sum(profile(2),[6,8,12]);
  }else if(q.kind==='son_donation'){
    const houses=[5,1,4,3];support=sum(profile(5),houses)*3+sum(profile(1),houses)*2+sum(profile(4),houses)*2+sum(profile(3),houses)*2+sum(profile(6),[6,2])+sum(profile(2),[6,2]);
    obstacle=sum(profile(5),[8,10,12])*2+sum(profile(4),[8,10,12])+sum(profile(3),[8,10,12]);
  }else if(q.key.startsWith('business_')){
    support=sum(primary,q.support)*3+[2,10,11].reduce((n,h)=>n+sum(profile(h),q.support),0);
    obstacle=sum(primary,q.obstacle)*3+[2,10,11].reduce((n,h)=>n+sum(profile(h),q.obstacle),0);
  }else if(q.kind==='lottery'){
    support=sum(primary,q.support)*3+sum(profile(2),q.support)+sum(profile(11),q.support)*2+sum(profile(8),q.support);
    obstacle=sum(primary,q.obstacle)*3+[2,11,8].reduce((n,h)=>n+sum(profile(h),q.obstacle),0);
  }else if(q.kind==='modern'){
    const confirm=q.support.find(h=>h!==q.cusp&&h!==11)||q.cusp;
    support=normalized(primary,q.support)*3+normalized(profile(11),q.support)+normalized(profile(confirm),q.support);
    obstacle=normalized(primary,q.obstacle)*3+normalized(profile(11),q.obstacle)+normalized(profile(confirm),q.obstacle);
  }else if(q.kind.startsWith('foreign_')){
    const trip=[3,9,11,12];support=sum(profile(9),trip)*3+sum(profile(12),trip)*2+sum(profile(3),[3,9,11])+sum(profile(11),trip);
    obstacle=sum(profile(9),[4,6,8])*2+sum(profile(12),[4,6,8])+sum(profile(4),[4,6,8])*2;
    if(q.kind==='foreign_return'){support=sum(profile(4),[2,4,11])*3+sum(profile(3),[3,4,11])+sum(profile(11),[4,11]);obstacle=sum(profile(12),[9,12])*2+sum(profile(9),[9,12]);}
    if(q.kind==='foreign_settlement'){support+=sum(profile(12),[9,11,12])*2;obstacle+=sum(profile(4),[4,10])*2;}
    if(q.kind==='foreign_visa'){support+=sum(profile(3),[3,9,11])*2;obstacle+=sum(profile(3),[6,8,12]);}
    if(q.kind==='foreign_work'){support+=sum(profile(10),[2,6,10,11,12])*2+sum(profile(6),[2,6,10,11,12]);obstacle+=sum(profile(10),[5,8])+sum(profile(6),[5,8]);}
    if(q.kind==='foreign_study')support+=sum(profile(4),[4,9,11,12])+sum(profile(9),[4,9,11,12])*2;
  }else{support=sum(primary,q.support)*3+sum(profile(11),q.support);obstacle=sum(primary,q.obstacle)*3+sum(profile(11),q.obstacle);}
  return{primary,support,obstacle,balance:support-obstacle,profile};
}
function timingHouses(q){if(q.key==='business_07_08')return[[4,5,8,12],[6]];if(q.key==='modern_money_11')return[[2,6,11],[8,12]];const byKind={son_donation:[[5,1,4,3,6,2],[8,10,12]],foreign_return:[[2,3,4,11],[9,12]],foreign_settlement:[[9,11,12],[4,10]],foreign_work:[[2,6,9,10,11,12],[4,5,8]],foreign_study:[[4,9,11,12],[6,8]],foreign_visa:[[3,9,11],[6,8]]};return byKind[q.kind]||(q.kind.startsWith('foreign_')?[[3,9,11,12],[4,6,8]]:[q.support,q.obstacle]);}
function specialPromise(q,a){if(q.key==='modern_money_11'){const primary=a.primary,cash=a.profile(2),gain=a.profile(11),borrower=a.profile(7);return[2,6,11].every(h=>strength(primary,h)>0)&&sum(primary,[2,6,11])*3+sum(cash,[2,6,11])+sum(gain,[2,6,11])+sum(borrower,[2,6,11])>sum(primary,[8,12])*2+sum(borrower,[8,12]);}if(q.key==='modern_family_11'){const affection=sum(a.primary,[5]),reunion=sum(a.primary,[7,11]),fulfilment=a.profile(11),communication=a.profile(3),support=sum(fulfilment,[5,7,11]);return affection>0&&reunion>0&&support>0&&affection*2+reunion*2+support+sum(communication,[3,5,7,11])>sum(a.primary,[6,8,12])*2+sum(fulfilment,[6,8,12]);}if(q.kind==='property_sale'){const buyer=a.profile(7),disposal=sum(a.primary,[3,5,10]),response=sum(buyer,[3,7,10,11]),proceeds=sum(a.profile(2),[2,11])+sum(a.profile(11),[2,11]),delay=sum(a.primary,[4,6,8,12])+sum(buyer,[6,8,12]);return disposal>0&&response>0&&proceeds>0&&disposal*3+response+proceeds>delay;}return null;}
function localProfile(profile,stamp){const date=new Date(stamp+Number(profile.tz)*3600000);return{...profile,year:String(date.getUTCFullYear()),month:String(date.getUTCMonth()+1),day:String(date.getUTCDate()),hour:String(date.getUTCHours()),min:String(date.getUTCMinutes()),sec:String(date.getUTCSeconds()),isHorary:false};}
function rulers(chart,stamp){const weekday=['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ'][new Date(stamp+Number(chart.profile.tz)*3600000).getUTCDay()];const moon=chart.planets[1].lords,asc=chart.cusps[0].lords;return new Set([weekday,moon.signLord,moon.starLord,moon.subLord,asc.signLord,asc.starLord,asc.subLord]);}
export async function horaryTiming(chart,q,sig,{calculateAt=calculate,now=Date.now()}={}){const [support,obstacle]=timingHouses(q),timeline=dashaTimeline(chart.planets[1].longitude,chart.utc),byName=new Map(sig.map(p=>[p.planet.name,p]));let horizon=now+2*365*DATE_MS;if(q.kind==='foreign_settlement')horizon=now+10*365*DATE_MS;if(q.key==='business_03_02')horizon=now+183*DATE_MS;if(q.key==='business_08_01')horizon=now+93*DATE_MS;if(q.kind==='power_restore')horizon=now+7*DATE_MS;if(q.kind==='play_transfer')horizon=now+60*DATE_MS;let best=null;
  for(const major of timeline){for(const bhukti of major.children){for(const antara of bhukti.children){const start=Math.max(now,Date.parse(antara.start)),end=Math.min(horizon,Date.parse(antara.end));if(end<=start)continue;const dasha=[[major,4],[bhukti,3],[antara,2]].map(([period,weight])=>({profile:byName.get(period.lord),weight}));if(dasha.some(x=>!x.profile))continue;const fruitful=(q.kind==='modern'&&q.key!=='modern_money_11')||q.kind==='power_restore'||q.kind==='play_transfer';const signal=p=>fruitful?sum(p,support)*obstacle.length-sum(p,obstacle)*support.length:sum(p,support)-sum(p,obstacle);let score=dasha.reduce((n,x)=>n+x.weight*signal(x.profile),0);if(fruitful&&(score<=0||dasha.filter(x=>signal(x.profile)>0).length<2))continue;if(score<=0)continue;if(q.saleHouses&&!q.saleHouses.every(h=>dasha.some(x=>strength(x.profile,h)>0)))continue;if(q.key==='modern_money_11'&&![2,6,11].every(h=>dasha.some(x=>strength(x.profile,h)>0)))continue;let baseRulers,transitRulers,common,matchedLords=[];try{const transit=await calculateAt(localProfile(chart.profile,start));baseRulers=rulers(chart,Date.parse(chart.utc));transitRulers=rulers(transit,start);common=new Set([...baseRulers].filter(x=>transitRulers.has(x)));if(q.waitForDirect&&!(transit.planets.find(p=>p.name===q.waitForDirect)?.speed>0))continue;matchedLords=[...new Set(dasha.filter(x=>common.has(x.profile.planet.name)&&(!fruitful||signal(x.profile)>0)).map(x=>x.profile.planet.name))];const matches=dasha.filter(x=>common.has(x.profile.planet.name)&&(!fruitful||signal(x.profile)>0)).length;if((q.saleHouses||q.kind==='power_restore'||q.kind==='play_transfer'||q.key==='modern_family_11')&&!matches)continue;score+=matches*3;}catch{continue;}if(q.saleHouses)return {start,end,score,lords:[major.lord,bhukti.lord,antara.lord],horaryRulers:[...baseRulers],transitRulers:[...transitRulers],commonRulers:[...common],matchedLords};if(!best||score>best.score)best={start,end,score};}}}return best;}
function periodText(window,profile,en){if(!window)return null;const f=ms=>{const date=new Date(ms+Number(profile.tz)*3600000);return`${String(date.getUTCDate()).padStart(2,'0')}.${String(date.getUTCMonth()+1).padStart(2,'0')}.${date.getUTCFullYear()}`;};return`${f(window.start)} ${en?'to':'မှ'} ${f(window.end)}`;}
function momentText(stamp,profile,en){const date=new Date(stamp+Number(profile.tz)*3600000),day=String(date.getUTCDate()).padStart(2,'0'),month=String(date.getUTCMonth()+1).padStart(2,'0'),hour=date.getUTCHours(),clock=`${String(hour%12||12).padStart(2,'0')}:${String(date.getUTCMinutes()).padStart(2,'0')} ${hour<12?'AM':'PM'}`,zone=`UTC${Number(profile.tz)>=0?'+':''}${profile.tz}`;return en?`${day}.${month}.${date.getUTCFullYear()} ${clock} (${zone})`:`${day}.${month}.${date.getUTCFullYear()} ရက်နေ့ ${clock} နာရီ (${zone})`;}
async function sensitiveMoment(chart,window,{now=Date.now(),transitAt=transitLongitudeAt}={}){const point=chart.cusps[10].longitude,start=Math.max(window?.start||now,now),end=Math.min(window?.end||now+35*DATE_MS,start+(chart.profile.question?.includes('လျှပ်စစ်')?7:35)*DATE_MS),signed=x=>normalize(x-point+540)-180;async function scan(body,limit,step){let previous=start,prior=signed(await transitAt(new Date(start),chart.profile,body)),best=null,bestMatches=-1;for(let stamp=start+step;stamp<=limit;stamp+=step){const value=signed(await transitAt(new Date(stamp),chart.profile,body));if(prior<0&&value>=0&&value-prior<40){let left=previous,right=stamp;while(right-left>60000){const middle=(left+right)/2;if(signed(await transitAt(new Date(middle),chart.profile,body))<0)left=middle;else right=middle;}const candidate=Math.ceil(right/60000)*60000;try{const transit=await calculate(localProfile(chart.profile,candidate)),baseRulers=rulers(chart,Date.parse(chart.utc)),eventRulers=rulers(transit,candidate),matches=[...baseRulers].filter(x=>eventRulers.has(x)).length;if(matches>bestMatches){bestMatches=matches;best=candidate;}}catch{/* Keep the next valid crossing. */}}previous=stamp;prior=value;}return best;}const ascLimit=Math.min(end,start+(chart.profile.question?.includes('လျှပ်စစ်')?2:7)*DATE_MS);return await scan('လဂ်',ascLimit,chart.profile.question?.includes('လျှပ်စစ်')?20*60000:40*60000)||await scan('တနင်္လာ',end,3*3600000);}
function lotteryPrediction(q,a,period,en,chart){
  const names=['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ','ရာဟု','ကိတ်'],index=name=>Math.max(0,names.indexOf(name)),digit=['၀','၁','၂','၃','၄','၅','၆','၇','၈','၉'],letters=['က၊ ခ၊ ဂ','စ၊ ဆ၊ ဇ','ည၊ ဋ၊ ဌ','တ၊ ထ၊ ဒ','န၊ ပ၊ ဖ','ဗ၊ ဘ၊ မ','ယ၊ ရ၊ လ','ဝ၊ သ၊ ဟ'];
  const chance=a.profile(5),money=a.profile(2),gain=a.profile(11),windfall=a.profile(8),horary=Number(chart.profile.horaryNumber||chart.profile.number||0),seed=horary+index(chance?.planet.name)+index(gain?.planet.lords.starLord),numbers=Array.from({length:4},(_,i)=>digit[(seed+i*3)%10]).join('၊ '),letter=letters[(seed+index(money?.planet.name))%letters.length],rank=Array(10).fill(0);
  for(const [p,w,s] of [[chance,8,5],[money,6,4],[gain,7,5],[windfall,5,3]]){if(!p)continue;rank[[0,2,3,4,5,6,7,8,9][index(p.planet.name)]]+=w;rank[[0,2,3,4,5,6,7,8,9][index(p.planet.lords.starLord)]]+=s;}
  rank[horary%10]+=2;const strongest=Array.from({length:10},(_,i)=>i).sort((l,r)=>rank[r]-rank[l]||l-r).slice(0,6).map(i=>digit[i]).join('၊ '),good=a.balance>=3,mixed=a.balance>=-2,prefix=`မေးထားတဲ့ “${q.titleMm}” ဆိုတဲ့ကိစ္စကို ကြည့်ရသလောက် `;
  if(en){if(q.key==='lottery_numbers')return `Reference digits for a consistent personal selection: ${numbers}. They do not predict a random draw.`;if(q.key==='lottery_letters')return `Reference letters: ${letter}; digits: ${numbers}. They do not predict a random draw.`;if(q.key==='lottery_luck_timing_numbers')return good&&period?`The chance houses are stronger. Six ranked reference digits: ${strongest}; letters: ${letter}. A random draw is not guaranteed.`:'No clearly stronger lottery period is indicated by this chart.';return good?'The chance houses are stronger than the loss houses; a random draw remains unpredictable.':'The loss houses are as strong as or stronger than the chance houses.';}
  if(q.key==='lottery_luck_timing_numbers')return good&&period?prefix+`ထီပေါက်ကံ အားကောင်းတဲ့အခြေအနေ ရှိပါတယ်ခင်ဗျာ။ ကံစမ်းရန် အင်အားပိုကောင်းတဲ့ကာလက ${period} ဖြစ်ပါတယ်။ ဒီကာလအတွက် အင်အားစဉ်အလိုက် ရွေးထားတဲ့ ဂဏန်း ၆ လုံးက ${strongest} ဖြစ်ပြီး အားကောင်းတဲ့ မြန်မာအက္ခရာအုပ်စုက ${letter} ဖြစ်ပါတယ်။`:prefix+'လက်ရှိဟူးရားအဖြေအရ ထီပေါက်ကံ အားကောင်းတဲ့ကာလကို မခွဲထုတ်နိုင်သေးပါဘူးခင်ဗျာ။';
  if(q.key==='lottery_numbers')return prefix+`ယခုဟူးရားအတွက် အသုံးပြုလို့ရမယ့် ကိုယ်ပိုင်မှတ်သားနံပါတ်များက ${numbers} ဖြစ်ပါတယ်။ ဒီနံပါတ်တွေက ကျပန်းထီရလဒ်ကို မခန့်မှန်းနိုင်ပါဘူး။`;
  if(q.key==='lottery_letters')return prefix+`ကိုယ်ပိုင်မှတ်သားချက်အဖြစ် အသုံးပြုလို့ရမယ့် မြန်မာအက္ခရာအုပ်စုက ${letter} ဖြစ်ပြီး နံပါတ်အုပ်စုက ${numbers} ဖြစ်ပါတယ်ခင်ဗျာ။`;
  if(q.key==='lottery_timing')return good&&period?prefix+`${period} ဟာ ကံစမ်းလိုလျှင် အခြားကာလများထက် အားပိုကောင်းတဲ့ကာလဖြစ်ပါတယ်ခင်ဗျာ။ ထီပေါက်မယ်ဆိုတဲ့ အာမခံမဟုတ်ပါဘူး။`:prefix+'လာမယ့်တစ်နှစ်အတွင်း ထီကံအတွက် ထင်ရှားစွာအားကောင်းတဲ့ ကာလကို မခွဲထုတ်နိုင်သေးပါဘူးခင်ဗျာ။';
  if(q.key==='lottery_luck')return prefix+(good?'မမျှော်လင့်ထားတဲ့ အခွင့်အရေးတစ်ခုကနေ ငွေအနည်းငယ်ရလာနိုင်တဲ့ အလားအလာကောင်း ရှိပါတယ်ခင်ဗျာ။ ထီကတော့ ကျပန်းရွေးချယ်မှုဖြစ်လို့ ပေါက်မယ်လို့ အတည်မပြုနိုင်ပါဘူး။':mixed?'ကံစမ်းကြည့်နိုင်တဲ့အခြေအနေ ရှိပေမယ့် ပျော်ရွှင်မှုအတွက် သတ်မှတ်ငွေအနည်းငယ်နဲ့သာ ရွေးချယ်သင့်ပါတယ်။':'ယခုကာလမှာ ထီပေါက်မယ်လို့ မျှော်လင့်ပြီး ငွေကိုပိုသုံးသင့်တဲ့အခြေအနေ မဟုတ်သေးပါဘူးခင်ဗျာ။');
  return prefix+(good?'အနည်းငယ်ကံစမ်းတဲ့ပုံစံအတွက် ဆုံးရှုံးမှုဖိအားနည်းနိုင်ပါတယ်ခင်ဗျာ။ လောင်းကစားကို ဝင်ငွေလမ်းကြောင်းအဖြစ် မယူသင့်ပါဘူး။':'အကျိုးထက် ဆုံးရှုံးမှုဖိအား ပိုများနိုင်ပါတယ်ခင်ဗျာ။ အရှုံးပြန်လိုက်တာမျိုးကို ရှောင်သင့်ပါတယ်။');
}
function specialPrediction(q,a,period,en,chart){const b=a.balance,title=en?q.titleEn:q.titleMm;
  if(q.kind==='son_donation'){
    const possible=b>=-2,strong=b>=4,resources=sum(a.profile(6),[6,2])+sum(a.profile(2),[6,2])>0,action=sum(a.profile(1),[1,3,4,5])>0;
    if(en)return `${strong?'The planned donation is strongly indicated':possible?'The planned donation is possible after preparation':'The planned donation is not clearly indicated at present'}.${possible&&period?` Strongest indicated period: ${period}.`:''}`;
    if(!possible)return 'သားစီစဉ်ထားတဲ့အလှူကို လတ်တလောမှာ အတည်ပြုပြီး လုပ်ဖြစ်မယ့်အခြေအနေ မထင်ရှားသေးပါဘူးခင်ဗျာ။ အစီအစဉ်ပြောင်းလဲတာ၊ လိုအပ်တဲ့ပြင်ဆင်မှု မပြည့်စုံသေးတာ ဒါမှမဟုတ် အချိန်ကို ထပ်ရွှေ့ရတာမျိုး ဖြစ်နိုင်ပါတယ်။';
    return (strong?'သားစီစဉ်ထားတဲ့အလှူဟာ လက်တွေ့လုပ်ဖြစ်နိုင်တဲ့အခြေအနေ အားကောင်းနေပါတယ်ခင်ဗျာ။ ':'သားစီစဉ်ထားတဲ့အလှူကို လုပ်ဖြစ်နိုင်တဲ့အလားအလာ ရှိပါတယ်ခင်ဗျာ။ ')+(resources&&action?'လိုအပ်တဲ့ငွေကြေးနဲ့ လက်တွေ့ဆောင်ရွက်မယ့်အပိုင်းတို့ ပြည့်စုံလာနိုင်ပါတယ်။ ':'ရက်နဲ့ လုပ်ငန်းအစီအစဉ်ကို နောက်တစ်ဆင့် အတည်ပြုရနိုင်ပါတယ်။ ')+(period?`${period} ကာလအတွင်း အလှူရက်အတည်ပြုပြီး လုပ်ဖြစ်ဖို့ အားအကောင်းဆုံး ဖြစ်ပါတယ်ခင်ဗျာ။`:'လာမယ့်တစ်နှစ်အတွင်း အခြားကာလတွေထက် ပိုအားကောင်းတဲ့ရက်ကာလတစ်ခုကို ခွဲထုတ်မရသေးပါဘူးခင်ဗျာ။');
  }
  if(q.key==='business_07_08'){
    const instalments=sum(a.profile(6),[6,12])>sum(a.profile(2),[2,11]);
    if(en)return (b>=4?'The debt-release factors are strong; repayment looks achievable.':b>=-2?'Repayment looks possible in stages, with possible delay.':'The debt pressure exceeds the release factors at present.')+(period?` Strongest indicated period: ${period}.`:'');
    if(b< -2)return 'လက်ရှိအခြေအနေအတိုင်းဆိုရင် မကြာခင်ကာလအတွင်း အကြွေးအားလုံးကို ကျေအောင်ဆပ်နိုင်ဖို့ အားနည်းနေပါတယ်ခင်ဗျာ။ အကြွေးကင်းသွားမယ့်ရက်ကို အတည်မပြုနိုင်သေးပါဘူး။';
    return (b>=4?'လက်ရှိရှိနေတဲ့ အကြွေးဝန်ကို ကျေအောင်ပြန်ဆပ်နိုင်တဲ့ အလားအလာ အားကောင်းနေပါတယ်ခင်ဗျာ။ ':'အကြွေးကို ပြန်ဆပ်နိုင်တဲ့လမ်းကြောင်း ရှိပါတယ်ခင်ဗျာ။ ')+(instalments?'အကြိမ်အနည်းငယ် ခွဲပေးရနိုင်ပြီး နောက်ဆုံးအရစ်ကျပြီးမှ အပြည့်အဝပြေလည်လာနိုင်ပါတယ်။ ':'ငွေတစ်ရပ် လက်ခံရရှိပြီး တစ်ကြိမ်တည်း ရှင်းနိုင်တဲ့ဘက်က ပိုအားသာပါတယ်။ ')+(period?`အကြွေးဝန်ကို ရှင်းလင်းနိုင်ဖို့ အားအကောင်းဆုံးကာလက ${period} ဖြစ်ပါတယ်ခင်ဗျာ။`:'အကြွေးကင်းသွားမယ့် အချိန်အတိအကျကို မသတ်မှတ်နိုင်သေးပါဘူးခင်ဗျာ။');
  }
  if(q.kind==='lottery')return lotteryPrediction(q,a,period,en,chart);
  if(q.key==='modern_money_11'){
    const primary=a.primary,cash=a.profile(2),gain=a.profile(11),borrower=a.profile(7);
    const recovery=sum(primary,[2,6,11]),incoming=sum(cash,[2,6,11])+sum(gain,[2,6,11]),response=sum(borrower,[2,6,11]);
    const delay=sum(primary,[8,12])*2+sum(borrower,[8,12]);
    const promised=[2,6,11].every(h=>strength(primary,h)>0)&&recovery*3+incoming+response>delay;
    if(!promised)return en?'Repayment of the money you lent is not confirmed at present. The borrower may delay payment.':'ချေးပေးထားတဲ့အကြွေးကို လတ်တလော ပြန်ရမယ်လို့ အတည်မဟောနိုင်သေးပါခင်ဗျာ။ ချေးယူထားသူဘက်က ငွေပြန်ဆပ်မှု ကြန့်ကြာနိုင်ပါတယ်။';
    return period?(en?`Repayment of the money you lent is favoured. The strongest period to receive payment from the borrower is ${period}.`:`ချေးပေးထားတဲ့အကြွေး ပြန်ရနိုင်တဲ့ဘက်က အားသာပါတယ်ခင်ဗျာ။ ${period} ချေးယူထားသူထံမှ ငွေပြန်လက်ခံရဖို့ အခွင့်အလမ်းအကောင်းဆုံးကာလ ဖြစ်ပါတယ်။`):(en?'There are signs supporting repayment, but no date is confirmed yet. Repayment is not confirmed without a qualifying time period.':'ချေးပေးထားတဲ့အကြွေး ပြန်ရဖို့ အားပေးတဲ့အချက်တွေ ရှိပေမယ့် ဘယ်နေ့မှာ ပြန်ရမယ်ဆိုတာကို မသတ်မှတ်နိုင်သေးပါဘူးခင်ဗျာ။ အချိန်ကာလမပါဘဲ ပြန်ရမယ်လို့ အတည်မဟောသေးပါ။');
  }
  if(q.key==='modern_family_14'){
    const primary=a.primary,partner=a.profile(7),fulfilment=a.profile(11);
    const support=sum(primary,[5,7,11])*3+sum(partner,[5,7,11])*2+sum(fulfilment,[5,7,11]);
    const obstacle=sum(primary,[6,8,12])*3+sum(partner,[6,8,12])*2+sum(fulfilment,[6,8,12]);
    const loved=sum(primary,[5,7,11])>0&&support>obstacle;
    return en?(loved?'Yes, she loved you.':'No, she did not love you.'):(loved?'ချစ်ခဲ့ဖူးတယ်။':'မချစ်ခဲ့ဖူးဘူး။');
  }
  if(q.key==='modern_family_11'){
    const primary=a.primary,fulfilment=a.profile(11),communication=a.profile(3);
    const affection=sum(primary,[5]),reunion=sum(primary,[7,11]),fulfilmentSupport=sum(fulfilment,[5,7,11]),contact=sum(communication,[3,5,7,11]);
    const obstacles=sum(primary,[6,8,12])*2+sum(fulfilment,[6,8,12]);
    const promised=affection>0&&reunion>0&&fulfilmentSupport>0&&affection*2+reunion*2+fulfilmentSupport+contact>obstacles;
    if(!promised)return en?'Reconciliation with your former partner looks unlikely for now. You may get back in touch, but both of you may not yet agree to restart the relationship.':'ရည်းစားဟောင်းနဲ့ လတ်တလော ပြန်အဆင်ပြေနိုင်ခြေ အားနည်းနေပါတယ်ခင်ဗျာ။ ပြန်ဆက်သွယ်ဖြစ်နိုင်ပေမယ့် ဆက်ဆံရေးကို ပြန်စတင်ဖို့ နှစ်ဦးစလုံး သဘောတူညီမှု မရသေးနိုင်ပါ။';
    return period?(en?`Reconciliation with your former partner is possible. The most supportive period is ${period}. If you both speak openly about what went wrong, the relationship has its best chance to improve then.`:`ရည်းစားဟောင်းနဲ့ ပြန်အဆင်ပြေနိုင်ခြေရှိပါတယ်ခင်ဗျာ။ ${period} ကာလမှာ ပြန်ဆက်သွယ်ပြီး အရင်က မပြေလည်ခဲ့တဲ့ကိစ္စတွေကို ပွင့်ပွင့်လင်းလင်း ညှိနှိုင်းနိုင်ရင် ဆက်ဆံရေး ပြန်ကောင်းလာဖို့ အလားအလာအကောင်းဆုံး ဖြစ်ပါတယ်ခင်ဗျာ။`):(en?'There is some chance to reconnect, but no clear period supports reconciliation yet, so it is too early to say the relationship will resume.':'ရည်းစားဟောင်းနဲ့ ပြန်ဆက်သွယ်ပြီး ပြန်ညှိနိုင်ခြေရှိပေမယ့် ဖြစ်နိုင်မယ့်ကာလ မပြတ်သားသေးလို့ ပြန်အဆင်ပြေမယ်လို့ အတည်မဟောသေးပါခင်ဗျာ။');
  }
  if(q.kind==='oral_health'){const serious=sum(a.primary,[6,8,12])>0&&sum(a.profile(2),[6,8,12])>0;return en?(serious?'The chart points to a mouth-related illness that could become more serious. Take this seriously. ':'The chart does not show a strong indication of a serious mouth-related illness. ')+'If a mouth ulcer lasts more than three weeks, or you have a red or white patch, a lump, persistent pain or difficulty swallowing, see a doctor or dentist promptly.':(serious?'ဇာတာအရ ပါးစပ်နဲ့ဆိုင်တဲ့ ရောဂါဝေဒနာ ပြင်းထန်လာနိုင်တဲ့အရိပ်အယောင် ရှိနေပါတယ်ခင်ဗျာ။ ပေါ့မထားဘဲ သတိထားပါ။ ':'ဇာတာအရ ပါးစပ်နဲ့ဆိုင်တဲ့ ပြင်းထန်ရောဂါအရိပ်အယောင် မထင်ရှားပါဘူးခင်ဗျာ။ ')+'ပါးစပ်အနာ ၃ ပတ်ကျော် မပျောက်တာ၊ အနီ/အဖြူအကွက်၊ အလုံး၊ မပျောက်တဲ့နာကျင်မှု ဒါမှမဟုတ် မျိုချရခက်တာရှိရင် ဆရာဝန် သို့မဟုတ် သွားဆရာဝန်ဆီ မနှောင့်နှေးဘဲ သွားစစ်ပါ။';}
  if(q.kind==='property_sale'){const disposal=sum(a.primary,[3,5,10]),buyer=sum(a.profile(7),[3,7,10,11]),proceeds=sum(a.profile(2),[2,11])+sum(a.profile(11),[2,11]),delay=sum(a.primary,[4,6,8,12])+sum(a.profile(7),[6,8,12]),yes=disposal>0&&buyer>0&&proceeds>0&&disposal*3+buyer+proceeds>delay;return en?yes&&period?`The sale is supported. The strongest period for buyer agreement, contract completion and receiving the proceeds is ${period}.`:`A completed sale is not confirmed${period?'':' yet'}. Buyer negotiations, the contract or payment may be delayed.`:yes&&period?`မေးထားတဲ့ပစ္စည်း အရောင်းထွက်နိုင်တဲ့ဘက်က အားသာပါတယ်ခင်ဗျာ။ ${period} ကာလမှာ ဝယ်သူနဲ့ ဈေးနှုန်းညှိနှိုင်းမှု၊ အရောင်းစာချုပ်နဲ့ ရောင်းရငွေလက်ခံမှုတို့ ပြီးမြောက်နိုင်ပါတယ်။`:'မေးထားတဲ့ပစ္စည်းကို လတ်တလော အရောင်းအဝယ်ပြီးမြောက်မယ်လို့ အတည်မဟောနိုင်သေးပါခင်ဗျာ။ ဝယ်သူ၊ စာချုပ် သို့မဟုတ် ငွေလက်ခံမှုအဆင့်မှာ ကြန့်ကြာနိုင်ပါတယ်။';}
  if(q.kind==='modern'){const promised=normalized(a.primary,q.support)>0&&normalized(a.primary,q.support)>=normalized(a.primary,q.obstacle)&&b>0;return en?promised?`For “${title}”, the requested result is ${b>=15?'favoured':'possible, though it may take another step'}.${period?` The strongest Dasha and transit window is ${period}.`:' No distinct supportive period was found.'}`:`For “${title}”, the requested result is not strongly supported in this chart. No favourable event date is assigned.`:promised?`“${title}” ဆိုတဲ့မေးခွန်းအတွက် မေးထားတဲ့ရလဒ်က ${b>=15?'အားသာပါတယ်':'ဖြစ်နိုင်ပါတယ်'}ခင်ဗျာ။${period?` အားအကောင်းဆုံးကာလက ${period} ဖြစ်ပါတယ်ခင်ဗျာ။`:' ဒသာနဲ့ကောဇာအားကောင်းတဲ့ရက်ပိုင်း မပေါ်သေးလို့ ရက်အတိအကျ မသတ်မှတ်နိုင်သေးပါဘူးခင်ဗျာ။'}`:`“${title}” ဆိုတဲ့မေးခွန်းအတွက် မေးထားတဲ့ရလဒ်က လတ်တလော အားနည်းနေပါတယ်ခင်ဗျာ။ ဖြစ်မယ့်ရက်ကို မသတ်မှတ်နိုင်သေးပါဘူး။`;}
  if(q.kind.startsWith('foreign_'))return en?`For “${title}”, ${b>=8?'foreign travel is strongly supported':b>=-2?'the result is possible, though it may be delayed':'the obstructing factors are stronger at present'}.${period?` Strongest period: ${period}.`:''}`:`“${title}” ဆိုတဲ့မေးခွန်းအတွက် ${b>=8?'အခွင့်အလမ်း အားကောင်းပါတယ်':b>=-2?'အခွင့်အလမ်းရှိပေမယ့် ကြန့်ကြာနိုင်ပါတယ်':'လတ်တလော အားနည်းနေပါတယ်'}ခင်ဗျာ။${period?` အဖြစ်နိုင်ဆုံးအချိန်ကတော့ ${period} ဖြစ်ပါတယ်ခင်ဗျာ။`:''}`;
  if(q.kind==='health'||q.kind==='healthRisk')return en?`For “${title}”, the chart ${b>=4?'supports the outcome asked about':b>=-2?'shows a mixed result':'does not strongly support the outcome asked about'}.${period?` Strongest indicated period: ${period}.`:''}`:`“${title}” အတွက် ဇာတာအရ ${b>=4?'မေးထားတဲ့အခြေအနေ ဖြစ်နိုင်တဲ့ဘက်က ပိုအားသာပါတယ်':b>=-2?'အဖြေက ရောထွေးနေပြီး အချိန်ယူနိုင်ပါတယ်':'မေးထားတဲ့အခြေအနေ ဖြစ်နိုင်ခြေ အားနည်းပါတယ်'}ခင်ဗျာ။${period?` ${period} ကာလမှာ ပိုသိသာနိုင်ပါတယ်။`:''}`;
  return en?`For “${title}”, ${b>=4?'the chart favours the requested outcome':b>=-2?'the result is possible, though it may be delayed':'the chart does not strongly favour the requested outcome'}.${period?` Strongest indicated period: ${period}.`:''}`:`“${title}” ဆိုတဲ့မေးခွန်းအတွက် ${b>=4?'မေးထားတဲ့ရလဒ်ကို ရနိုင်တဲ့ဘက်က အားသာပါတယ်':b>=-2?'ဖြစ်နိုင်ပေမယ့် ကြန့်ကြာနိုင်ပါတယ်':'လတ်တလော ရလဒ်ရဖို့ အားနည်းနေပါတယ်'}ခင်ဗျာ။${period?` အားအကောင်းဆုံးကာလက ${period} ဖြစ်ပါတယ်ခင်ဗျာ။`:''}`;
}
function horaryJudgement(q,a,promise,period,english) {
  const t=(my,en)=>english?en:my;
  if(['appearance','mind','spouse','choice','lottery','health','healthRisk','oral_health'].includes(q.kind)){
    return {answer:null,summaryReason:null};
  }
  let yes=promise??(a.balance>=-2);
  if(q.kind==='modern'&&promise===null){
    const support=normalized(a.primary,q.support);
    yes=support>0&&support>=normalized(a.primary,q.obstacle)&&a.balance>0;
  }
  if(['property_sale','play_transfer','power_restore'].includes(q.kind))yes=yes&&Boolean(period);
  let summaryReason=null;
  if(promise===null&&!['property_sale','play_transfer','power_restore'].includes(q.kind)&&q.key!=='modern_family_14'){
    const lord=planetLabel(a.primary.planet.name,english);
    const support=housesText(q.support,english),obstacles=housesText(q.obstacle,english);
    summaryReason=t(
      `ဒီမေးခွန်းအတွက် ဘုတ္တိသခင် ${lord} ကို အဓိကကြည့်ပါတယ်။ အားပေးတဲ့ဘာဝ ${support} နဲ့ အခက်အခဲပြတဲ့ဘာဝ ${obstacles} တွေကို ချိန်ကြည့်တော့ ${yes?'မေးထားတဲ့ရလဒ် ဖြစ်နိုင်တဲ့ဘက်ကို ယူထားပါတယ်':'လတ်တလော ဖြစ်နိုင်ခြေ အားနည်းတယ်လို့ ယူထားပါတယ်'}ခင်ဗျာ။`,
      `The key sub-lord is ${lord}. Comparing the supporting houses (${support}) with the obstructing houses (${obstacles}), the chart ${yes?'supports the possibility of the outcome':'gives weak support to the outcome at present'}.`,
    );
  }
  return {answer:yes?'Yes':'No',summaryReason};
}

export async function horaryReading(chart,question,en=false,options={}){if(!chart?.profile?.isHorary)throw new Error('Horary chart required.');const q=ruleFor(question),sig=planetSignifications(chart);if(q.kind==='in_law_sale')return inLawSaleReading(chart,q,sig,en,options);const a=assessment(chart,q,sig);if(!a)throw new Error('Cusp sub-lord could not be determined.');const conciseOnly=q.key==='modern_family_14';const timed=!conciseOnly&&!['appearance','mind','spouse','love','news','decision','choice','risk'].includes(q.kind);const promise=specialPromise(q,a);const eligible=promise??(q.kind==='modern'?normalized(a.primary,q.support)>0&&a.balance>0:a.balance>=-2);const window=timed&&eligible?await horaryTiming(chart,q,sig,options):null;let period=periodText(window,chart.profile,en);let prediction=specialPrediction(q,a,period,en,chart);if(q.kind==='play_transfer'||q.kind==='power_restore'){const moment=await (options.sensitiveAt||sensitiveMoment)(chart,window,options);period=moment?momentText(moment,chart.profile,en):null;prediction=moment?(q.kind==='play_transfer'?(en?`The app transfer to the new Google Play developer account will complete on ${momentText(moment,chart.profile,true)}.`:`${momentText(moment,chart.profile,false)} တွင် Google Play Developer အကောင့်အသစ်သို့ App လွှဲပြောင်းမှု ပြီးမြောက်ပါလိမ့်မည်။`):(en?`The electricity will come back on ${momentText(moment,chart.profile,true)}.`:`${momentText(moment,chart.profile,false)} တွင် ပျက်သွားတဲ့ လျှပ်စစ်မီး ပြန်လာပါလိမ့်မည်။`)):(en?'Check the horary date, time and location to calculate the completion time.':'ဟူးရားဇာတာတွက်ရန် နေ့ရက်၊ အချိန်နှင့် မြို့တည်နေရာကို ပြန်စစ်ပေးပါ။');}const summary=horaryJudgement(q,a,promise,period,en);
  if(conciseOnly)summary.answer=(en?prediction.startsWith('Yes'):prediction==='ချစ်ခဲ့ဖူးတယ်။')?'Yes':'No';
  return{question:q,prediction,analysis:conciseOnly?'':horaryAnalysisNarrative(chart,q,prediction,en),period,window,balance:a.balance,...summary,summaryReason:summary.summaryReason||prediction};}
