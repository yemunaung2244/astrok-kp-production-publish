const group='https://t.me/+q27I6QZ7l1EzNzk9'
const ids={kp:2,msann:3,trisakka:4,vargas:5,tarot:6,numerology:7,practice:8,quiz:9,questions:10,lessons:11,news:12,support:13}
const topics=[
 ['kp','KP နက္ခတ်ဗေဒင်','KP Astrology'],['msann','ခေတ်သစ်ဆန်းဗေဒင်','M-Sann'],['trisakka','တြိစက္က','Trisakka'],['vargas','ဝဂ္ဂစက်များ','Varga charts'],['tarot','တားရော့','Tarot'],['numerology','ဂဏန်းဗေဒင်','Numerology'],['practice','ဇာတာအဟော လေ့ကျင့်ခန်း','Chart practice'],['quiz','ပညာစမ်းပြိုင်ပွဲ','Weekly quiz'],['questions','အမေးအဖြေ','Questions'],['lessons','အခမဲ့သင်ခန်းစာများ','Free lessons'],['news','ကြေညာချက်များ','Announcements'],['support','ဆော့ဖ်ဝဲအကူအညီ','App support']]
const topic=k=>ids[k]?'https://t.me/c/5788078621/'+ids[k]:group
const link=(url,label)=>url?`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} <span>↗</span></a>`:''
export function community(en){
 const t=(a,b)=>en?b:a
 return `<main class="entry-content ak-community"><section><small>ASTROK PRO　/　COMMUNITY</small><h1>AstroK ပညာရပ်ဝန်း</h1><p>${t('အတူလေ့လာ၊ အတူမျှဝေ၊ အတူတိုးတက်ကြစို့။','Learn and share with fellow astrologers.')}</p>${link(group,t('Telegram အဖွဲ့ဝင်ရန်','Join on Telegram'))}</section><p>${t('ပထမဆုံး Telegram အဖွဲ့ဝင်ပြီးမှ အောက်ကကဏ္ဍတွေကို ဖွင့်ပါ။ ဇာတာရှင် ခွင့်ပြုမှသာ မျှဝေပါ။ ကိုယ်ရေးအချက်အလက်၊ ငွေလွှဲပြေစာနဲ့ Key တွေ မတင်ပါနဲ့။','Join first, then open a topic. Share only with consent. Keep personal details, receipts and keys private.')}</p>${[0,6].map((start,i)=>`<h2>${i?t('လေ့လာရေးနှင့် အကူအညီ','Learning & support'):t('ပညာရပ်အလိုက် ဆွေးနွေးရန်','Discussion topics')}</h2><article>${topics.slice(start,start+6).map(([k,m,e],j)=>link(topic(k),`<b>${String(start+j+1).padStart(2,'0')}</b> ${t(m,e)}`)).join('')}</article>`).join('')}</main>`
}
const planets=['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ','ရာဟု','ကိတ်']
const signs='မိဿ ပြိဿ မေထုန် ကရကဋ် သိဟ် ကန် တူ ဗြိစ္ဆာ ဓနု မကရ ကုံ မိန်'.split(' ')
export function shareChart(k,r,en=false,factor=0){
 const rows=k==='msann'?['gg','cc','dd','ee','bb','aa','ff'].map(key=>/^[၀-၉0-9]$/.test(r[key])?r[key]:'–'):r.planets.filter(p=>planets.includes(p.name)&&Number.isFinite(p.longitude)).map(p=>p.name+' · '+signs[Math.floor(((p.longitude%360+360)%360)/30)])
 const title=topics.find(x=>x[0]===k)[1]+(k==='vargas'?' D'+Number(factor):k==='msann'?' · မူလမဟာဘုတ်':'')
 return `<button class="ak-discuss" type="button" data-discuss="${encodeURIComponent(JSON.stringify({k,title,rows,en}))}">${en?'Share with community':'ပညာရပ်ဝန်းသို့ မျှဝေရန်'} ↗</button>`
}
if(typeof document!=='undefined')document.addEventListener('click',event=>{
 const btn=event.target.closest('[data-discuss]')
 if(!btn)return
 const {k,title,rows,en}=JSON.parse(decodeURIComponent(btn.dataset.discuss))
 const t=(a,b)=>en?b:a
 const d=document.createElement('dialog')
 d.className='ak-preview'
 d.innerHTML=`<form method="dialog"><button aria-label="Close">×</button></form><h3>${t('မျှဝေမည့်ဇာတာ','Chart preview')}</h3><canvas width="840" height="1040"></canvas><label><input type="checkbox"> ${t('ဇာတာရှင်ရဲ့ ခွင့်ပြုချက် ရရှိထားပါတယ်။','I have permission to share this chart.')}</label><p>${t('Telegram မှာ AstroK ပညာရပ်ဝန်းကို ရွေးပါ။ တိုက်ရိုက်ပို့မရရင် ပုံကိုသိမ်းပြီး သက်ဆိုင်ရာကဏ္ဍမှာ တင်ပါ။','Choose AstroK in Telegram, or save and attach the image in the topic.')}</p><button class="ak-discuss" disabled>${t('ပုံမျှဝေရန်','Share image')}</button><button class="ak-discuss" disabled>${t('ပုံသိမ်းရန်','Save image')}</button>${link(group,t('အဖွဲ့ဝင်ရန်','Join group'))}${link(topic(k),t('ဆွေးနွေးခန်းဖွင့်ရန်','Open topic'))}`
 document.body.append(d);d.onclose=()=>d.remove();d.showModal()
 const canvas=d.querySelector('canvas'),c=canvas.getContext('2d')
 c.fillStyle='#151d46';c.fillRect(0,0,840,1040);c.textAlign='center'
 function line(str,x,y,size,color='#fff',width=740){c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(str,x,y,width)}
 line('AstroK ပညာရပ်ဝန်း',420,108,38,'#f7ce87');line(title,420,204,44)
 if(k==='msann') rows.forEach((v,i)=>{const x=i===0?420:220+200*((i-1)%3),y=i===0?370:i<=3?570:770;c.strokeStyle='#929aca';c.strokeRect(x-100,y-100,200,200);line(v,x,y+18,62)})
 else rows.forEach((s,i)=>line(s,420,305+72*i,35,i%2?'#c9d7ff':'white'))
 line('ASTROK PRO',420,990,25,'#f7ce87')
 const [share,save]=d.querySelectorAll('.ak-discuss'),consent=d.querySelector('input')
 canvas.toBlob(blob=>{
 if(!blob)return
 const file=new File([blob],'AstroK-chart.png',{type:'image/png'})
 share.hidden=!navigator.canShare?.({files:[file]})
 consent.onchange=()=>{share.disabled=save.disabled=!consent.checked}
 consent.onchange()
 save.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
 share.onclick=async()=>{try{await navigator.share({files:[file]})}catch(err){if(err.name!=='AbortError')save.click()}}
 })
})
