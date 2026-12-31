// Same deterministic exercise for the app and Telegram, using Myanmar civil time.
const signs='မိဿ ပြိဿ မေထုန် ကရကဋ် သိဟ် ကန် တူ ဗြိစ္ဆာ ဓနု မကရ ကုံ မိန်'.split(' ')
const stars='ကိတ် သောကြာ နေ စန်း အင်္ဂါ ရာဟု ကြာသပတေး စနေ ဗုဒ္ဓဟူး'.split(' ')
export function practice(now=Date.now()){
 const local=new Date(now+23400000)
 const day=local.toISOString().slice(0,10),hour=local.getUTCHours(),weekday=local.getUTCDay()
 const n=Math.floor(local.getTime()/604800000)
 const name=['ပညာစမ်း','KP မူလဇာတာ','M-Sann မဟာဘုတ်','KP ဟူးရား','တြိစက္က နဝင်းစက်','ဝဂ္ဂစက်','တားရော့နှင့် ဂဏန်းဗေဒင်'][weekday]
 const thread=[9,2,3,2,4,5,n%2?6:7][weekday]
 const s=(n*5+weekday)%12,deg=(n*7+weekday)%30,min=(n*13+17)%60
 const pos=signs[s]+' '+deg+'° '+min+'′'
 let question,answer
 switch(weekday){
 case 1:{
  const total=(s*30+deg)*60+min, i=Math.floor(total/800)
  question='နမူနာဇာတာမှာ စန်းက '+pos+' မှာ ရှိပါတယ်။ စန်းစီးနက္ခတ်သခင်က ဘယ်ဂြိုဟ်လဲခင်ဗျာ။'
  answer=stars[i%9]+' ပါ။ မိဿအစကနေ မိနစ်နဲ့တွက်ရင် ('+s+' × 30 + '+deg+') × 60 + '+min+' = '+total+' ရပါတယ်။ နက္ခတ်တစ်လုံးက 800 မိနစ်မို့ '+i+' လုံးကျော်ပြီး အမှတ် '+(i+1)+' ထဲရောက်ပါတယ်။ ကိတ်ကစတဲ့ ၉ ဂြိုဟ်အစဉ်နဲ့ ရေတွက်ကြည့်ပါ။'
  break
 }
 case 2:{
  const year=1320+n%65
  question='မြန်မာသက္ကရာဇ် '+year+' မွေးသူရဲ့ မဟာဘုတ်အကြွင်းကို ဘယ်လိုရှာမလဲခင်ဗျာ။'
  answer=year+' = 7 × '+Math.floor(year/7)+' + '+year%7+' ဖြစ်လို့ '+year%7+' ကြွင်းပါတယ်။ '+(year%7===0?'အကြွင်း သုညကို ၇ လို့ မှတ်ယူတဲ့ ဇယားမှာ ၇ ကို သုံးပါ။':'၇ နဲ့စားပြီး ကြွင်းတဲ့တန်ဖိုးကို ယူပါတယ်။')
  break
 }
 case 3:{
  const [who,h]=[['အိမ်ထောင်ဖက်',7],['သားသမီး',5],['ညီငယ်',3],['အစ်ကို',11]][n%4]
  const [what,b]=[['အလုပ်အကိုင်',10],['အိမ်ခြံမြေ',4],['ဝင်ငွေစုဆောင်းမှု',2]][Math.floor(n/4)%3]
  question=who+'ရဲ့ '+what+' ကို ဟူးရားနဲ့ မေးပါတယ်။ '+who+' အတွက် '+h+' တန့်ကို လဂ်ထားရင် သူ့ရဲ့ '+b+' တန့်ဟာ မူလဇာတာရဲ့ ဘယ်တန့်လဲ။'
  answer='မူလ '+((h+b-2)%12+1)+' တန့်ပါ။ '+h+' တန့်ကို ၁ လို့စပြီး နောက်ထပ် '+(b-1)+' အိမ် ရေတွက်ပါ။ ၁၂ ကျော်ရင် ၁ ကနေ ပြန်စပါ။ ဒါက ဘာဝရွေးနည်း လေ့ကျင့်ခန်းပါ။'
  break
 }
 case 4:{
  const i=Math.floor((deg*60+min)/200)
  question='နမူနာဇာတာမှာ လဂ်က '+pos+' ပါ။ နဝင်းစက်မှာ လဂ်က ဘယ်ရာသီရောက်မလဲ။'
  answer=signs[(9*s+i)%12]+' ပါ။ နဝင်းတစ်ပိုင်းက ၃°၂၀′ ဖြစ်ပါတယ်။ ရာသီတွင်း '+(deg*60+min)+' မိနစ်ကို ၂၀၀ နဲ့စားရင် '+i+' ပိုင်းကျော်ပါတယ်။ '+signs[9*s%12]+' ကနေ ၁ လို့စပြီး '+(i+1)+' ခုမြောက်ကို ယူပါ။'
  break
 }
 case 5:{
  const d=[3,4,9,10,12,30,60][n%7],size=1800/d
  question='ရာသီတစ်ခုကို '+d+' ပိုင်း ညီညီခွဲတဲ့ ဇယားမှာ '+pos+' က ဘယ်နှပိုင်းမြောက်မှာ ကျမလဲ။'
  answer='အပိုင်း '+(Math.floor((deg*60+min)/size)+1)+' ပါ။ ၁၈၀၀ မိနစ်ကို '+d+' နဲ့စားရင် တစ်ပိုင်းကို '+size+' မိနစ်ရပါတယ်။ '+(deg*60+min)+' ကို '+size+' နဲ့စားပြီး ကိန်းပြည့်အဖြေကို ၁ ပေါင်းပါ။'
  break
 }
 case 6:{
  const card=['The Fool','The Hermit','Strength','Temperance','The Star','Justice','The Magician'][Math.floor(n/2)%7]
  const num=100+(n*37)%899,sum=[...String(num)].reduce((a,b)=>a+Number(b),0)
  question=n%2?card+' ကတ်ကို မြင်တဲ့အခါ အနာဂတ်ကို တစ်ထစ်ချ မဆုံးဖြတ်ဘဲ ကိုယ့်ကိုယ်ကို ဘယ်လိုမေးခွန်းထုတ်မလဲ။':num+' ကို တစ်လုံးတည်းကျန်အောင် ဂဏန်းတွေ ပေါင်းကြည့်ပါ။'
  answer=n%2?'ဥပမာ — '+['စတင်မယ့်အလုပ်အတွက် ဘာတွေပြင်ဆင်ရမလဲ။','တစ်ယောက်တည်း အချိန်ယူစဉ်းစားဖို့ ဘာလိုသလဲ။','စိတ်ရှည်ခြင်းနဲ့ ဘယ်လိုဖြေရှင်းနိုင်မလဲ။','ဘယ်နှစ်ဖက်ကို မျှတအောင်ညှိရမလဲ။','မျှော်လင့်ချက်ကို လက်တွေ့အဆင့် ဘယ်လိုပြောင်းမလဲ။','ဘယ်အချက်တွေကို နှစ်ဖက်လုံးကနေ စစ်ရမလဲ။','ရှိပြီးသား ကျွမ်းကျင်မှုကို ဘယ်လိုသုံးမလဲ။'][Math.floor(n/2)%7]+' တခြားအမြင်တွေလည်း ရှိနိုင်ပါတယ်။':[...String(num)].join(' + ')+' = '+sum+'။ တစ်လုံးတည်းကျန်အောင် ဆက်ပေါင်းရင် '+(1+(num-1)%9)+' ရပါတယ်။'
  break
 }
 default:{
  const offset=1+n%11
  question='လဂ်က '+signs[s]+' ဖြစ်ရင် ရာသီတစ်ခုကို ဘာဝတစ်ခုထားတဲ့ စနစ်မှာ '+(offset+1)+' တန့်က ဘယ်ရာသီလဲ။'
  answer=signs[(s+offset)%12]+' ပါ။ လဂ်ကို ၁ အဖြစ်ထည့်ပြီး ရေတွက်ပါ။ '+Array.from({length:offset+1},(_,i)=>signs[(s+i)%12]).join(' → ')
 }
 }
 return {day,hour,name,thread,question,answer,url:'https://t.me/c/5788078621/'+thread}
}
export const alertsLink='https://t.me/AstroKpro_bot?start=practice'
export function practiceSettings(en){
 return `<div class="ak-practice"><strong>${en?'Daily practice · Myanmar time':'နေ့စဉ်လေ့ကျင့်ခန်း · မြန်မာစံတော်ချိန်'}</strong>
 <p>${en?'7 AM question · 8 PM explanation':'မနက် ၇ နာရီ မေးခွန်း · ည ၈ နာရီ အဖြေရှင်းလင်းချက်'}</p>
 <a href="${alertsLink}" target="_blank" rel="noopener noreferrer">${en?'Manage Telegram reminders':'Telegram အသိပေးချက် ဖွင့် / ပိတ်'} ↗</a></div>`
}
