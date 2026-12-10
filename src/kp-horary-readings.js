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
const strength=(p,h)=>{const i=p?.levels.findIndex(level=>level.includes(h))??-1;return i<0?0:4-i;};
const sum=(p,houses)=>houses.reduce((n,h)=>n+strength(p,h),0);
const normalized=(p,houses)=>houses.length?Math.trunc(sum(p,houses)*10/houses.length):0;
const profileFor=(chart,sig,house)=>sig.find(p=>p.planet.name===chart.cusps[house-1]?.lords.subLord);
const countedFrom=(house,base)=>(base+house-2)%12+1;

async function inLawSaleReading(chart, question, sig, english, options){
  const t=(my,en)=>english?en:my;
  const isMother=chart.profile.inLawOwner==='mother';
  if(!isMother&&chart.profile.inLawOwner!=='father'){
    throw new Error(t('အိမ်ပိုင်ရှင်က ယောက္ခမမလား၊ ယောက္ခမထီးလား ရွေးပေးပါ။','Select whether the owner is your mother-in-law or father-in-law.'));
  }
  const owner=countedFrom(isMother?4:9,7);
  const fromOwner=house=>countedFrom(house,owner);
  const q={...question,cusp:fromOwner(question.cusp),support:question.support.map(fromOwner),obstacle:question.obstacle.map(fromOwner),saleHouses:[3,5,10].map(fromOwner)};
  const primary=profileFor(chart,sig,q.cusp);
  if(!primary)throw new Error('Cusp sub-lord could not be determined.');
  // KP Reader VI checks the buyer's property cusp (the seller's tenth) for
  // a link to the seller's third or tenth, and uses 3–5–10 for the sale periods.
  const linked=[fromOwner(3),fromOwner(10)].filter(house=>strength(primary,house)>0);
  const star=chart.planets.find(planet=>planet.name===primary.planet.lords.starLord);
  const retroStar=Boolean(star&&star.index<7&&star.speed<0);
  const retroSub=primary.planet.index<7&&primary.planet.speed<0;
  const now=options.now??Date.parse(chart.utc);
  const window=linked.length&&!retroStar
    ? await horaryTiming(chart,{...q,waitForDirect:retroSub?primary.planet.name:null},sig,{...options,now})
    : null;
  const period=periodText(window,chart.profile,english);
  const soon=window&&window.start<now+90*DATE_MS;
  const prediction=period
    ? (soon
      ? t(`ဇာတာအရ ရက် ၉၀ အတွင်း အရောင်းဘက် အားသာလာနိုင်ပါတယ်ခင်ဗျာ။ အရောင်းအဝယ် ပြီးမြောက်ဖို့ အားသာတဲ့ကာလက ${period} ဖြစ်ပါတယ်။`,`The chart favours a sale window beginning within 90 days. The indicated period for completing the sale is ${period}.`)
      : t(`ရက် ၉၀ အတွင်း အမြန်ရောင်းထွက်မယ့် အလားအလာ အားမကောင်းသေးပါခင်ဗျာ။ နောက်ပိုင်း အရောင်းအဝယ်ပြီးမြောက်ဖို့ အားသာတဲ့ကာလက ${period} ဖြစ်ပါတယ်။`,`A quick sale within 90 days is weakly indicated. The later period favoured for completing the sale is ${period}.`))
    : linked.length&&!retroStar
      ? t('အရောင်းဘက် အားပေးတဲ့ အချက်ရှိပါတယ်ခင်ဗျာ။ ဒသာနဲ့ ကောဇာ နှစ်ခုလုံးကိုက်တဲ့ ကာလ မတွေ့သေးလို့ အမြန်ရောင်းထွက်မယ့်ရက်ကို မသတ်မှတ်နိုင်သေးပါဘူး။','The cusp supports a sale, but no matching Dasha and transit period was found. A sale date cannot be assigned.')
      : t('ဒီဟူးရားဇာတာမှာ လတ်တလော အမြန်ရောင်းထွက်ဖို့ အားနည်းနေပါတယ်ခင်ဗျာ။ အရောင်းပြီးမယ့် ရက်ကို မသတ်မှတ်နိုင်သေးပါဘူး။','The chart does not favour a quick sale. A completion date cannot be assigned.');
  const ownerName=isMother?t('ယောက္ခမမ','Mother-in-law'):t('ယောက္ခမထီး','Father-in-law');
  const name=value=>planetLabel(value,english);
  const analysis=[
    t(`အိမ်ပိုင်ရှင်ကို ${ownerName} အဖြစ်ယူပြီး မူလဘာဝ ${owner} ကနေ စပါတယ်။ ပိုင်ရှင်ရဲ့ အိမ်က မူလဘာဝ ${fromOwner(4)}၊ ဝယ်သူက မူလဘာဝ ${fromOwner(7)} ဖြစ်ပါတယ်။`,
      `The ${ownerName.toLowerCase()} is placed at radical house ${owner}. The property is radical house ${fromOwner(4)} and the buyer is radical house ${fromOwner(7)}.`),
    t(`ပိုင်ရှင်ဘက်က အရောင်းဘာဝ ၃၊ ၅၊ ၁၀ ဟာ မူလဘာဝ ${q.saleHouses.join('၊ ')} ဖြစ်ပါတယ်။ အရောင်းဆုံးဖြတ်တဲ့ မူလဘာဝ ${q.cusp} ရဲ့ ဘုတ္တိသခင်က ${name(primary.planet.name)} ပါ။`,
      `The seller’s sale houses 3, 5 and 10 map to radical houses ${q.saleHouses.join(', ')}. The sub-lord of the sale cusp, radical house ${q.cusp}, is ${name(primary.planet.name)}.`),
    linked.length
      ? t(`ဘုတ္တိသခင်က အရောင်းအတွက် မူလဘာဝ ${linked.join('၊ ')} ကို အကျိုးဆောင်ပါတယ်။`,`The sub-lord signifies radical sale house(s) ${linked.join(', ')}.`)
      : t('ဘုတ္တိသခင်နဲ့ အဓိက အရောင်းဘာဝချိတ်ဆက်မှု မတွေ့ပါဘူး။','The sub-lord does not signify either decisive sale house.'),
  ];
  if(retroStar)analysis.push(t('ဘုတ္တိသခင် စီးထားတဲ့ နက္ခတ်သခင် ဝကြောင့် ဒီဇာတာက အရောင်းကို အားမပေးပါဘူး။','The sub-lord’s star lord is retrograde.'));
  else if(retroSub)analysis.push(t('ဘုတ္တိသခင် ဝနေလို့ လမ်းကြောင်းမှန် ပြန်သွားတဲ့ကာလကို စောင့်စစ်ထားပါတယ်။','The timing search waits for the retrograde sub-lord to turn direct.'));
  if(window)analysis.push(t(`အရောင်းအားသာတဲ့ ဒသာ၊ ဘုတ္တိ၊ အန္တရ ${window.lords.map(name).join('၊ ')} ပါ။`,`The qualifying Dasha, Bhukti and Antara are ${window.lords.map(name).join(', ')}.`));
  return{question:q,prediction,analysis:analysis.join('\n\n'),period,window,balance:sum(primary,q.support)-sum(primary,q.obstacle)};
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
  for(const major of timeline){for(const bhukti of major.children){for(const antara of bhukti.children){const start=Math.max(now,Date.parse(antara.start)),end=Math.min(horizon,Date.parse(antara.end));if(end<=start)continue;const dasha=[[major,4],[bhukti,3],[antara,2]].map(([period,weight])=>({profile:byName.get(period.lord),weight}));if(dasha.some(x=>!x.profile))continue;const fruitful=(q.kind==='modern'&&q.key!=='modern_money_11')||q.kind==='power_restore'||q.kind==='play_transfer';const signal=p=>fruitful?sum(p,support)*obstacle.length-sum(p,obstacle)*support.length:sum(p,support)-sum(p,obstacle);let score=dasha.reduce((n,x)=>n+x.weight*signal(x.profile),0);if(fruitful&&(score<=0||dasha.filter(x=>signal(x.profile)>0).length<2))continue;if(score<=0)continue;if(q.saleHouses&&!q.saleHouses.every(h=>dasha.some(x=>strength(x.profile,h)>0)))continue;if(q.key==='modern_money_11'&&![2,6,11].every(h=>dasha.some(x=>strength(x.profile,h)>0)))continue;try{const transit=await calculateAt(localProfile(chart.profile,start)),common=new Set([...rulers(chart,Date.parse(chart.utc))].filter(x=>rulers(transit,start).has(x)));if(q.waitForDirect&&!(transit.planets.find(p=>p.name===q.waitForDirect)?.speed>0))continue;const matches=dasha.filter(x=>common.has(x.profile.planet.name)&&(!fruitful||signal(x.profile)>0)).length;if((q.saleHouses||q.kind==='power_restore'||q.kind==='play_transfer'||q.key==='modern_family_11')&&!matches)continue;score+=matches*3;}catch{continue;}if(q.saleHouses)return {start,end,score,lords:[major.lord,bhukti.lord,antara.lord]};if(!best||score>best.score)best={start,end,score};}}}return best;}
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
export async function horaryReading(chart,question,en=false,options={}){if(!chart?.profile?.isHorary)throw new Error('Horary chart required.');const q=ruleFor(question),sig=planetSignifications(chart);if(q.kind==='in_law_sale')return inLawSaleReading(chart,q,sig,en,options);const a=assessment(chart,q,sig);if(!a)throw new Error('Cusp sub-lord could not be determined.');const conciseOnly=q.key==='modern_family_14';const timed=!conciseOnly&&!['appearance','mind','spouse','love','news','decision','choice','risk'].includes(q.kind);const promise=specialPromise(q,a);const eligible=promise??(q.kind==='modern'?normalized(a.primary,q.support)>0&&a.balance>0:a.balance>=-2);const window=timed&&eligible?await horaryTiming(chart,q,sig,options):null,period=periodText(window,chart.profile,en);let prediction=specialPrediction(q,a,period,en,chart);if(q.kind==='play_transfer'||q.kind==='power_restore'){const moment=await (options.sensitiveAt||sensitiveMoment)(chart,window,options);prediction=moment?(q.kind==='play_transfer'?(en?`The app transfer to the new Google Play developer account will complete on ${momentText(moment,chart.profile,true)}.`:`${momentText(moment,chart.profile,false)} တွင် Google Play Developer အကောင့်အသစ်သို့ App လွှဲပြောင်းမှု ပြီးမြောက်ပါလိမ့်မည်။`):(en?`The electricity will come back on ${momentText(moment,chart.profile,true)}.`:`${momentText(moment,chart.profile,false)} တွင် ပျက်သွားတဲ့ လျှပ်စစ်မီး ပြန်လာပါလိမ့်မည်။`)):(en?'Check the horary date, time and location to calculate the completion time.':'ဟူးရားဇာတာတွက်ရန် နေ့ရက်၊ အချိန်နှင့် မြို့တည်နေရာကို ပြန်စစ်ပေးပါ။');}return{question:q,prediction,analysis:conciseOnly?'':horaryAnalysisNarrative(chart,q,prediction,en),period,window,balance:a.balance};}
