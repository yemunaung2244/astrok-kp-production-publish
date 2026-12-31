import {practice,practiceSettings} from './daily-practice.js'
import {chartTwoCanvas} from './chart-two-jpeg.js'
const group='https://t.me/+q27I6QZ7l1EzNzk9'
const ids={kp:2,msann:3,trisakka:4,vargas:5,tarot:6,numerology:7,practice:8,quiz:9,questions:10,lessons:11,news:12,support:13}
const topics=[
 ['kp','KP နက္ခတ်ဗေဒင်','KP Astrology'],['msann','ခေတ်သစ်ဆန်းဗေဒင်','M-Sann'],['trisakka','တြိစက္က','Trisakka'],['vargas','ဝဂ္ဂစက်များ','Varga charts'],['tarot','တားရော့','Tarot'],['numerology','ဂဏန်းဗေဒင်','Numerology'],['practice','ဇာတာအဟော လေ့ကျင့်ခန်း','Chart practice'],['quiz','ပညာစမ်းပြိုင်ပွဲ','Weekly quiz'],['questions','အမေးအဖြေ','Questions'],['lessons','အခမဲ့သင်ခန်းစာများ','Free lessons'],['news','ကြေညာချက်များ','Announcements'],['support','ဆော့ဖ်ဝဲအကူအညီ','App support']]
const topic=k=>ids[k]?'https://t.me/c/5788078621/'+ids[k]:group
const link=(url,label)=>url?`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} <span>↗</span></a>`:''
const normalizeTopic=value=>value.toLowerCase().replace(/[\s-]/g,"")
export const matchesTopic=(i,query)=>normalizeTopic(topics[i].join(" ")).includes(normalizeTopic(query))
export function communityCard(en, intro=false){
 const t=(mm,eng)=>en?eng:mm
 const join=link(group,t('အခမဲ့ ပါဝင်ရန်','Join free'))
 const browse=`<button type="button" data-open-system="community">${t('ကဏ္ဍများကြည့်ရန်','Browse topics')} ›</button>`
 const heading=`<small>ASTROK COMMUNITY　·　${topics.length} ${t('ကဏ္ဍ','TOPICS')}</small><h2>AstroK ပညာရပ်ဝန်း</h2>`
 if(!intro)return `<section class="ak-hub">${heading}<p>${t('ဆရာတွေနဲ့အတူ ဇာတာဖတ်မယ်၊ သိချင်တာ မေးမယ်၊ ကိုယ့်အမြင်ကို မျှဝေမယ်။','Study charts with teachers, ask questions and share your insights.')}</p><div>${join}${browse}</div></section>`
 return `<dialog class="ak-hub ak-intro" aria-labelledby="ak-welcome">
 <small>ASTROK COMMUNITY</small><h2 id="ak-welcome">AstroK ပညာရပ်ဝန်း</h2>
 <p>${t('ဗေဒင်ပညာရှင်တွေနဲ့ သင်တန်းသားတွေ အတူလေ့လာဖို့ ဖိတ်ခေါ်ပါတယ်ခင်ဗျာ။','Join teachers and students in our astrology community.')}</p>
 <ol><li>${t('Telegram အဖွဲ့ကို အခမဲ့ဝင်ပါ။','Join the free Telegram group.')}</li><li>${t('ကိုယ်စိတ်ဝင်စားတဲ့ ကဏ္ဍကို ရွေးပါ။','Choose a topic that interests you.')}</li><li>${t('ဇာတာရလဒ်ကနေ ပုံနဲ့အတူ မေးခွန်းမျှဝေပါ။','Share a question and chart from your results.')}</li></ol>
 <div>${join}${browse}</div><button type="button" data-later>${t('နောက်မှ ကြည့်မည်','Maybe later')}</button></dialog>`
}

export function chartPayload(file,question){
 const text=question.trim()
 return text?{files:[file],text}:{files:[file]}
}

export function community(en){
 const t=(a,b)=>en?b:a
 const lesson=practice()
 const headings=[t('ပညာရပ်အလိုက် ဆွေးနွေးရန်','Discussion topics'),t('လေ့လာရေးနှင့် အကူအညီ','Learning & support')]
 return `<main class="entry-content ak-community">
 <section><small>ASTROK PRO　/　COMMUNITY</small><h1>AstroK ပညာရပ်ဝန်း</h1>
 <p>${t('ဆရာတွေနဲ့ သင်တန်းသားတွေ အတူတူ ဇာတာလေ့လာပြီး အတွေ့အကြုံ မျှဝေကြရအောင်။','Study charts and share experiences with teachers and students.')}</p>
 ${link(group,t('Telegram အဖွဲ့ဝင်ရန်','Join on Telegram'))}</section>
 <p>${t('အဖွဲ့ဝင်ပြီးသားဆိုရင် ဆွေးနွေးချင်တဲ့ ကဏ္ဍကို တိုက်ရိုက်ဖွင့်နိုင်ပါတယ်။','Already a member? Open any topic below.')}</p>
 <div class="ak-practice"><strong>${lesson.day} · ${lesson.name}</strong>
 <p>${lesson.hour<7?t('မနက် ၇ နာရီမှာ စတင်ပါမယ်။','Starts at 7 AM Myanmar time.'):lesson.question}</p>
 ${lesson.hour>=20?`<details><summary>${t('အဖြေကြည့်ရန်','Show explanation')}</summary><p>${lesson.answer}</p></details>`:''}
 ${link(lesson.url,t('ယနေ့ ဆွေးနွေးခန်း','Today’s topic'))}</div>
 <div class="ak-practice ak-contest"><strong>🏆 ${t('တနင်္ဂနွေ ပညာစမ်းပြိုင်ပွဲ','Sunday quiz')}</strong>
 <p>${t('မနက် ၇ နာရီမှ ည ၈ နာရီမတိုင်မီ အခမဲ့ဖြေပါ။ အကောင့်တစ်ခု တစ်ကြိမ်သာ။','Free entry on Sundays, 7 AM to before 8 PM Myanmar time. One entry per account.')}</p>
 <ol><li>${t('KP ပညာရှင်အဆင့် တစ်လစာ','KP Premium · 1 month')}</li><li>Wallet · 5,000 MMK</li><li>Wallet · 3,000 MMK</li></ol>
 <details><summary>${t('အမှတ်ပေးနည်းနဲ့ ဆုထုတ်နည်း','Scoring and rewards')}</summary><p>${t('အဖြေမှန် ၆၀ မှတ်၊ တွက်နည်းမှန် ၄၀ မှတ်။ ၆၀ မှတ်နဲ့အထက်မှာ အမှတ်တူရင် အရင်ဖြေပြီးသူ ဦးစားပေးပါတယ်။ ည ၈ နာရီမှာ ရလဒ်ကြည့်ပါ။ Admin အတည်ပြုပြီးရင် တစ်စက်သုံး Key ကို Bot က သီးသန့်ပို့ပါမယ်။','60 points for the answer and 40 for the method. Minimum 60. Earlier completions win ties. Results at 8 PM. The bot sends single-device keys privately after admin approval.')}</p></details>
 ${link('https://t.me/AstroKpro_bot?start=quiz',t('ပြိုင်ပွဲဝင်ရန် · အမှတ်ကြည့်ရန်','Enter quiz · View results'))}</div>
 ${practiceSettings(en)}
 <input type="search" aria-label="${t('ကဏ္ဍရှာရန်','Search topics')}" placeholder="${t('ကဏ္ဍရှာရန် · KP၊ ဆန်း၊ တားရော့…','Search topics · KP, M-Sann, Tarot…')}">
 <p hidden role="status">${t('ကဏ္ဍမတွေ့ပါ။ အခြားစာလုံးနဲ့ ရှာကြည့်ပါ။','No topics found. Try another word.')}</p>
 ${headings.map((heading,i)=>`<div data-topics><h2>${heading}</h2><article>${topics.slice(i*6,i*6+6).map(([k,m,e],j)=>link(topic(k),`<b>${String(i*6+j+1).padStart(2,'0')}</b><strong>${t(m,e)}<em>${t(e,m)}</em></strong>`)).join('')}</article></div>`).join('')}
 <details><summary>${t('ဇာတာပုံ ဘယ်လိုမျှဝေမလဲ','How to share a chart')}</summary><p>${t('KP၊ ဆန်း၊ တြိစက္က သို့မဟုတ် ဝဂ္ဂစက် ရလဒ်မှာ “မူရင်းဇာတာပုံ မျှဝေရန်” ကိုနှိပ်ပါ။ ပုံကိုစစ်ပြီး ဇာတာရှင်ရဲ့ခွင့်ပြုချက်ရှိမှ ပုံသိမ်းပါ။ ဆွေးနွေးခန်းဖွင့်ပြီး သိမ်းထားတဲ့ပုံကို တွဲပို့ပါ။','On a KP, M-Sann, Trisakka or Varga result, select Share original chart. Review the image, confirm consent, save it and attach it in the topic.')}</p></details>
 <p>${t('ကိုယ်ရေးအချက်အလက်၊ ငွေလွှဲပြေစာနဲ့ Key တွေ မတင်ပါနဲ့။','Keep personal details, receipts and keys private.')}</p></main>`
}
if(typeof document!=='undefined')document.addEventListener('input',event=>{
 if(!event.target.matches('.ak-community input[type=search]'))return
 const root=event.target.closest('.ak-community')

 const query=event.target.value
 root.querySelectorAll('article a').forEach((a,i)=>{
   a.hidden=!matchesTopic(i,query)
 })
 root.querySelectorAll('[data-topics]').forEach(group=>group.hidden=!group.querySelector('a:not([hidden])'))
 root.querySelector('[role=status]').hidden=!!root.querySelector('article a:not([hidden])')
})
export function shareChart(k,en=false){
 return `<button class="ak-discuss" type="button" data-discuss="${k}" lang="${en?'en':'my'}">${en?'Share original chart · Ask the community':'မူရင်းဇာတာပုံ မျှဝေရန် · မေးခွန်းမေးရန်'} ↗</button>`
}

async function renderOriginal(button){
 await document.fonts.ready
 const source=button.previousElementSibling
 if(source?.matches('.ios-chart-two'))return chartTwoCanvas(source)
 const canvas=document.createElement('canvas')
 canvas.width=1680
 canvas.height=1680
 const ctx=canvas.getContext('2d')
 if(button.dataset.discuss==='msann'){
   const cards=button.closest('.msann-result-android').querySelectorAll('.msann-squares .msann-mb-card:not(.msann-name-col-card)')
   if(cards.length!==3)throw Error('Missing charts')
   canvas.height=680
   ctx.fillStyle='#fff';ctx.fillRect(0,0,1680,680)
   ctx.textAlign='center';ctx.textBaseline='middle'
   cards.forEach((card,i)=>{
     card.querySelectorAll('td').forEach((cell,j)=>{
       const x=25+i*560+j%3*170,y=30+Math.floor(j/3)*170
       const style=getComputedStyle(cell.querySelector('button')||cell)
       ctx.fillStyle=getComputedStyle(cell).backgroundColor
       ctx.fillRect(x,y,170,170);ctx.strokeRect(x,y,170,170)
       ctx.fillStyle=style.color;ctx.font='bold 64px '+style.fontFamily
       ctx.fillText(cell.textContent.trim(),x+85,y+85,154)
     })
     ctx.fillStyle='#202851';ctx.font='bold 40px sans-serif'
     ctx.fillText(card.querySelector('figcaption').textContent,280+i*560,602,510)
   })
   return canvas
 }
 if(!source?.matches('svg.kp-chart'))throw Error('Missing chart')
 const copy=source.cloneNode(true)
 copy.setAttribute('width','1680');copy.setAttribute('height','1680')
 const nodes=source.querySelectorAll('*')
 copy.querySelectorAll('*').forEach((node,i)=>{
   const style=getComputedStyle(nodes[i])
   for(const prop of ['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity','opacity','font-family','font-size','font-weight','text-anchor','dominant-baseline','letter-spacing','visibility','display']){
     node.style.setProperty(prop,style.getPropertyValue(prop))
   }
 })
 const image=new Image()
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy))
 await image.decode()
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1680,1680)
 ctx.drawImage(image,0,0,1680,1680)
 return canvas
}

if(typeof document!=='undefined')document.addEventListener('click',async event=>{
 const btn=event.target.closest('[data-discuss]')
 if(!btn||btn.disabled)return
 const k=btn.dataset.discuss,en=btn.lang==='en'
 const t=(a,b)=>en?b:a
 const d=document.createElement('dialog')
 d.className='ak-preview'
 d.innerHTML=`<form method="dialog"><button aria-label="Close">×</button></form><h3>${t('မူရင်းဇာတာပုံ','Original chart')}</h3><p role="status">${t('ပုံထုတ်နေပါတယ်…','Preparing image…')}</p><div hidden>
 <label>${t('ဆွေးနွေးချင်တဲ့ မေးခွန်း (မဖြည့်လည်းရပါတယ်)','Discussion question (optional)')}
 <textarea rows="3" maxlength="800" placeholder="${t('ဥပမာ ဒီဇာတာမှာ အလုပ်အကိုင်ကို ဘယ်လိုသုံးသပ်မလဲခင်ဗျာ။','How would you interpret career indicators here?')}"></textarea></label>
 <p>${t('ပုံနဲ့ မေးခွန်းကို စစ်ပါ။ အမည်၊ ဖုန်း၊ မွေးရက်နဲ့ လိပ်စာ မထည့်ပါနဲ့။','Check the image and question. Omit names, phone numbers, birth dates and addresses.')}</p>
 <label><input type="checkbox"> ${t('ဇာတာရှင်ရဲ့ ခွင့်ပြုချက် ရရှိထားပါတယ်။','I have permission to share this chart.')}</label>
 <button class="ak-discuss" disabled>${t('ပုံမျှဝေရန်','Share image')}</button><button class="ak-discuss" disabled>${t('ပုံသိမ်းရန်','Save image')}</button>
 <button type="button" class="ak-copy" disabled>${t('မေးခွန်းကို ကူးရန်','Copy question')}</button>
 <p>${t('Telegram မှာ AstroK ပညာရပ်ဝန်းနဲ့ သက်ဆိုင်ရာကဏ္ဍကို ရွေးပါ။ တိုက်ရိုက်ပို့မရရင် ပုံသိမ်းပြီး ဆွေးနွေးခန်းမှာ တွဲပို့ပါ။ မေးခွန်းမပါလာရင် ကူးပြီး ပုံစာမှာ ထည့်ပါ။','Select the community topic in Telegram or save and attach the image there. If the question is missing, copy it into the caption.')}</p>
 ${link(topic(k),t('ဆွေးနွေးခန်းဖွင့်ရန်','Open topic')+' · '+topics.find(x=>x[0]===k)[en?2:1])}${link(group,t('အဖွဲ့ဝင်ရန်','Join group'))}</div>`
 document.body.append(d);d.onclose=()=>d.remove();d.showModal()
 const status=d.querySelector('[role=status]')
 const [share,save]=d.querySelectorAll('.ak-discuss'),consent=d.querySelector('input')
 try{
   const canvas=await renderOriginal(btn)
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.96))
   if(!blob)throw Error('Image unavailable')
   if(!d.open)return
   const file=new File([blob],`AstroK-${k}.jpg`,{type:blob.type})
   status.before(canvas);status.textContent=''
   share.hidden=true
   try{share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
   const question=d.querySelector('textarea'),copy=d.querySelector('.ak-copy')
   const update=()=>{
     share.disabled=save.disabled=!consent.checked
     copy.disabled=!consent.checked||!question.value.trim()
   }
   consent.onchange=question.oninput=update
   copy.onclick=async()=>{
     try{
       await navigator.clipboard.writeText(question.value.trim())
       status.textContent=t('မေးခွန်း ကူးပြီးပါပြီ။','Question copied.')
     }catch{
       question.focus();question.select()
       status.textContent=t('ရွေးထားတဲ့စာကို ကူးယူပါ။','Copy the selected text.')
     }
   }
   d.querySelector('div').prepend(canvas)
   d.querySelector('.ak-copy').after(status)
   save.onclick=()=>{
     if(window.AstroKAndroid?.saveChartJpeg){
       const result=window.AstroKAndroid.saveChartJpeg(canvas.toDataURL('image/jpeg',0.96).split(',')[1])
       status.textContent=result==='saved'?t('ပုံသိမ်းပြီးပါပြီ။','Saved.'):t('ပုံသိမ်းခွင့် စစ်ပေးပါ။','Check storage permissions.')
       return
     }
     const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }
   share.onclick=async()=>{try{await navigator.share(chartPayload(file,question.value))}catch(err){if(err.name!=='AbortError')status.textContent=t('ပုံကို သိမ်းပြီး တွဲပို့ပေးပါ။','Save and attach the image instead.')}}
   d.querySelector('div').hidden=false
 }catch{status.textContent=t('ဇာတာပုံထုတ်မရပါ။ ဇာတာကို ပြန်ဖွင့်ပြီး ထပ်စမ်းပါ။','Unable to create image. Reopen the chart and try again.')}
})
