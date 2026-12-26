import { lordsFor } from './kp-core.js';

// Editorial interpretations. Use the same four significator levels and
// 2:3:4 period weights as the existing KP career timing reader.
const rules = {
  1:[1,[1,5,11],[6,8,12]],
  2:[6,[1,5,11],[6,8,12]],
  3:[8,[1,3,11],[6,8,12]],
  6:[9,[5,9,12],[2,6,10]],
  7:[10,[1,6,10,11],[5,8,12]],
  8:[2,[2,6,10,11],[5,8,12]],
  9:[10,[2,6,10,11],[5,8,12]],
  business:[10,[2,7,10,11],[5,8,12]],
  10:[4,[4,11,12],[3,5,10]],
  11:[4,[4,9,11],[3,8,12]],
  12:[5,[2,5,11],[1,4,10]]
};
const names=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const day=86400000;
const cache=new WeakMap();
function transit(chart,time){
  if(!cache.has(chart))cache.set(chart,new Map());
  const map=cache.get(chart);
  if(!map.has(time))map.set(time,chart.lifeTransit(time).map(lordsFor));
  return map.get(time);
}
export function kpFocus(chart,sig,timeline,n,en,now){
  const t=(m,e)=>en?e:m;
  const num=x=>en?String(x):String(x).replace(/\d/g,d=>'၀၁၂၃၄၅၆၇၈၉'[d]);
  const byName=new Map(sig.map(s=>[s.planet.name,s]));
  const label=name=>en?names[byName.get(name)?.planet.index]||'–':name;
  const cusp=h=>chart.cusps[h-1].lords.subLord;
  const weight=(name,h)=>{
    const i=byName.get(name)?.levels.findIndex(level=>level.includes(h))??-1;
    return i<0?0:4-i;
  };
  const assess=([h,yes,no])=>{
    const score=name=>yes.reduce((s,k)=>s+weight(name,k),0)-no.reduce((s,k)=>s+weight(name,k),0);
    const lord=cusp(h);
    const links=yes.filter(k=>weight(lord,k)),blocks=no.filter(k=>weight(lord,k));
    return {lord,h,score,links,blocks,margin:score(lord)};
  };
  let a=assess(rules[n]);
  let comparison='';
  if(n===9){
    const job=weight(a.lord,6)*2+weight(cusp(6),10)+weight(cusp(6),11);
    const own=weight(a.lord,7)*2+weight(cusp(7),10)+weight(cusp(7),11);
    if(own>job)a=assess(rules.business);
    comparison=job===own?t('၆ တန့်နဲ့ ၇ တန့်ကို ယှဉ်ကြည့်တော့ နှစ်ဖက် အားတူနေပါတယ်။ ဝန်ထမ်းအလုပ်နဲ့ တွဲဖက်လုပ်လို့ရတဲ့ အပိုလုပ်ငန်းကို အရင်စမ်းကြည့်ပါ။','Employment and business are evenly matched. Try a side project first.'):
      own>job?t('၇ တန့်ဘက် ပိုအားသာတာကြောင့် ဖောက်သည်နဲ့ တိုက်ရိုက်ညှိနှိုင်းရတဲ့ ကိုယ်ပိုင်လုပ်ငန်းဘက် ပိုလိုက်ဖက်ပါတယ်။','The seventh house favours independent client work.'):
      t('၆ တန့်ဘက်က ပိုအားသာပါတယ်။ တာဝန်နဲ့ ရာထူးအဆင့် ရှင်းတဲ့အဖွဲ့အစည်းမှာ လုပ်ရင် ကိုယ့်အရည်အချင်းကို ပိုအသုံးချနိုင်ပါလိမ့်မယ်။','The sixth house favours a defined role in an organisation.');
  }
  const {lord,h,score,links,blocks,margin}=a;
  const star=byName.get(lord)?.planet.lords.starLord;
  const list=arr=>arr.length?arr.map(num).join(en?', ':'၊ '):t('မတွေ့ပါ','none');
  const analysis=t(num(h)+' တန့် ဘာဝသန္ဓိသခင် '+lord+' က '+star+' နက္ခတ်မှာ ရှိပါတယ်။ အားပေးဘာဝ '+list(links)+'၊ အဟန့်အတားဘာဝ '+list(blocks)+'။',
    'House '+h+' sub-lord '+label(lord)+' is in the star of '+label(star)+'. Support: '+list(links)+'. Counterindications: '+list(blocks)+'.');
  if(n<=3||n===12){
    const practical={
      1:t('၁ တန့်ကို ကိုယ်ခန္ဓာနဲ့ နေ့စဉ်နေထိုင်ပုံဘက်က ဖတ်ထားပါတယ်။','The first cusp is read here for daily wellbeing.'),
      2:t('၆ တန့်ကို ကြည့်တဲ့အခါ ပုံမှန်ကျန်းမာရေးဂရုစိုက်မှုကိုပဲ အလေးပေးစေချင်ပါတယ်။','Treat the sixth cusp as a reminder about routine care.'),
      3:t('၈ တန့်ရဲ့ ဆက်စပ်မှုကို ကြိုတင်ကာကွယ်ရေးအတွက်ပဲ ယူပါ။','Read the eighth cusp as a safety reminder only.'),
      12:margin>0&&links.length>=2?t('မိသားစုတိုးချဲ့ဖို့ နှစ်ဦးတိုင်ပင်စီစဉ်တာကို အားပေးပါတယ်။','The chart favours discussing family plans together.'):t('၅ တန့်မှာ အားပေးချက် မစုံတာကို သားသမီးမရနိုင်ဘူးလို့ မယူပါနဲ့။','Limited fifth-house links do not mean infertility.')
    };
    return {analysis,prediction:practical[n]};
  }
  const strong=margin>0&&links.length>=2;
  const advice={
    6:['ရက်ရှည်တရားစခန်းဝင်ပြီး သီးသန့်အားထုတ်ဖို့ အားပေးပါတယ်။','နေ့စဉ်တာဝန်တွေကြားမှာ ရက်တိုဥပုသ်စောင့်တာကနေ စတာ ပိုသင့်ပါတယ်။','a residential retreat'],
    7:['လူထုကိုယ်စား တာဝန်ယူရတဲ့အလုပ်မှာ နေရာရဖို့ အားပေးပါတယ်။','နိုင်ငံရေးရာထူးထက် ရပ်ရွာကိစ္စတွေ နောက်ကွယ်ကနေ စီမံပေးတာ ပိုသင့်ပါတယ်။','a visible public role'],
    8:['လုပ်အားခနဲ့ အလုပ်ကရတဲ့အမြတ်ကို စုဆောင်းပြီး ဥစ္စာတည်နိုင်တဲ့ဘက် အားသာပါတယ်။','ဝင်ငွေတိုးတာနဲ့ လက်ထဲငွေကျန်တာ တစ်ချိန်တည်း မဖြစ်နိုင်လို့ အသုံးစရိတ်ကို အရင်ခွဲထားပါ။','retaining earnings'],
    10:['အိမ်မြေ သို့မဟုတ် ယာဉ်ဝယ်ဖို့ စုထားတဲ့ငွေကို လက်တွေ့အသုံးချဖြစ်နိုင်ပါတယ်။','ပိုင်ဆိုင်မှုအသစ်အတွက် အမြန်စာချုပ်မချုပ်ခင် ငွေပေးချေနိုင်မယ့်အခြေအနေကို ပြန်တွက်ပါ။','a property or vehicle purchase'],
    11:['အတန်းပညာဆက်တက်ပြီး ဘွဲ့အထိ ပြီးမြောက်ဖို့ အားပေးပါတယ်။','ဘွဲ့ရဖို့ လမ်းပိတ်တယ်လို့ မယူပါနဲ့။ ကျန်နေတဲ့ဘာသာနဲ့ စာတမ်းအတွက် အချိန်သီးသန့် ခွဲထားပါ။','completing a qualification']
  }[n];
  const prediction=comparison||t(advice?.[strong?0:1],(strong?'Stronger indications for ':'Limited indications for ')+advice?.[2]+'.');
  if(!strong)return {prediction,analysis,timing:t('ဒသာကာလကို သီးသန့်ရွေးပေးဖို့ မူလဇာတာမှာ အားပေးချက် မလုံလောက်သေးပါဘူး။','Natal support is insufficient to select a window.')};
  const zone=Number(chart.profile.tz||0)*3600000;
  const birth=new Date(Date.parse(chart.utc)+zone);
  const ageAt=ms=>{
    const d=new Date(ms+zone);
    return d.getUTCFullYear()-birth.getUTCFullYear()-Number(d.getUTCMonth()*32+d.getUTCDate()<birth.getUTCMonth()*32+birth.getUTCDate());
  };
  const start=Math.max(now,Date.parse(chart.utc)),stop=start+12*365.2425*day;
  const candidates=[];
  for(const m of timeline)for(const b of m.children)for(const sub of b.children){
    const lo=Math.max(start,Date.parse(sub.start)),hi=Math.min(stop,Date.parse(sub.end));
    if(hi<=lo)continue;
    const chain=[m.lord,b.lord,sub.lord],values=chain.map(score);
    const rank=2*values[0]+3*values[1]+4*values[2];
    if(values[2]>0&&rank>8&&values.filter(v=>v>0).length>=2)candidates.push({lo,hi,rank,chain});
  }
  candidates.sort((a,b)=>b.rank-a.rank||a.lo-b.lo);
  const month=ms=>{const d=new Date(ms+zone);return num(d.getUTCFullYear()+'/'+String(d.getUTCMonth()+1).padStart(2,'0'));};
  for(const c of candidates){
    let point=c.lo;
    if([7,8,9,10].includes(n)&&ageAt(c.hi-1)<18)continue;
    if(chart.lifeTransit){
      point=Math.ceil((c.lo+zone-day/2)/day)*day+day/2-zone;
      for(;point<c.hi;point+=day){
        if([7,8,9,10].includes(n)&&ageAt(point)<18)continue;
        if(transit(chart,point).every(x=>Math.max(score(x.starLord),score(x.subLord))>0))break;
      }
      if(point>=c.hi)continue;
    }
    const dates=chart.lifeTransit?month(point):month(c.lo)+' – '+month(c.hi-1);
    const method=chart.lifeTransit?t('စန်းနဲ့ ကြာသပတေး ကောဇာပါ ထောက်ခံတဲ့လ','Moon and Jupiter transit window'):t('ဒသာအရသာ ခန့်မှန်းကာလ','Period estimate without transits');
    return {prediction,analysis,timing:method+' · '+dates+t(' (အသက် ',' (age ')+num(ageAt(point))+')\n'+t('မဟာဒသာ၊ ဘုတ္တိ၊ အန္တရဒသာ','Dasha, Bhukti, Antara')+' · '+c.chain.map(label).join(' → ')};
  }
  return {prediction,analysis,timing:t('လာမယ့် ၁၂ နှစ်အတွင်း သတ်မှတ်ချက်စုံတဲ့ကာလ မတွေ့သေးပါဘူး။','No qualifying window within 12 years.')};
}
