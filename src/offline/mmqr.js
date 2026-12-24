import QRCode from 'qrcode';
import logo from './MMQR_Logo.png';
import { offlineWalletAction, currentWallet } from './access.js';
import {planDisplayName} from '../plan-labels.js';
import { encode } from './license.js';

const sandbox=import.meta.env?.VITE_MMQR_REVIEW==='true';
const key=sandbox?'astrok.mmqr.review.v1':'astrok.mmqr.pending.v2';
let restored=false;
function pending(){
  let order; try{order=JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
  return order && typeof order.offer==='string' && /^[\w-]{22}$/.test(order.requestId) ? order : null;
}
export function bindQr(english, rerender) {
  if(import.meta.env?.VITE_MMQR_ENABLED!=='true')return;
  const t=(my,en)=>english?en:my;
  for(const button of document.querySelectorAll('[data-mmqr]')) button.onclick=()=>openOrder(button.dataset.mmqr);
  if(!restored){
    restored=true;
    if(pending()) openOrder(pending().offer);
  }
  function openOrder(selection){
    if(document.querySelector('#astrok-mmqr'))return;
    const previous=pending();
    if(previous && previous.offer!==selection &&
      !confirm(t('အရင်အော်ဒါ မပြီးသေးပါ။ အရင်အော်ဒါကို ပြန်စစ်မလား။','Another order is pending. Review it first?')))return;
    const offer=previous?.offer||selection;
    const [system,plan,term,amount]=offer.split(':');
    if(!previous && currentWallet().planEntitlements.some(p=>p.system==='vault'||(p.system===system && p.plan===plan && (p.lifetime||term!=='lifetime'))))
      return alert(t('ဒီ Plan ကို သုံးနိုင်ပြီးသားပါ။','This plan is already active.'));
    const order=previous||{offer,requestId:encode(crypto.getRandomValues(new Uint8Array(16)))};
    localStorage.setItem(key,JSON.stringify(order));
    const dialog=document.createElement('dialog');
    dialog.id='astrok-mmqr';
    dialog.style.cssText='width:min(92vw,390px);max-height:94dvh;box-sizing:border-box;text-align:center;border:0;border-radius:20px;color:#20306b';
    dialog.innerHTML=`<img alt="MMQR" height="60" src="${logo}" style="display:block;margin:auto">
      <strong>KBZPay / WavePay · ${Number(amount).toLocaleString('en-US')} MMK</strong>
      <div></div><p role="status"></p><b style="display:block;font-size:22px"></b>
      <canvas hidden style="max-width:100%;height:auto"></canvas>
      <div style="font:600 12px system-ui">PAYMENT POWERED BY MYANMYANPAY</div>
      <small style="display:block;overflow-wrap:anywhere"></small>
      <button hidden>Download QR</button><button>${t('ငွေချေမှု ပြန်စစ်ရန်','Check payment')}</button>
      <button>${t('အော်ဒါပယ်ဖျက်ရန်','Cancel order')}</button><button>${t('ပိတ်ရန်','Close')}</button>`;
    const names={kp:'KP',trisakka:'တြိစက္က',myanmar:'M-Sann',vargas:'ဝဂ္ဂစက်များ',tarot:'တားရော့',vault:'ဘဏ်တိုက်'};
    const terms={month:'တစ်လစာ',year:'တစ်နှစ်စာ',lifetime:'တစ်သက်တာ'};
    dialog.querySelector('div').textContent=(sandbox?'SANDBOX · No real payments · ':'')+
      (english?[system,plan,term]:[names[system]||system,planDisplayName(plan),terms[term]]).join(' · ');
    document.body.append(dialog);
    const [download,retry,cancel,close]=dialog.querySelectorAll('button');
    for(const b of [download,retry,cancel,close])b.className='ios-soft-action-btn';
    const message=dialog.querySelector('p'),canvas=dialog.querySelector('canvas');
    let timer;
    function tick(){
      if(!order.deadline)return;
      const left=Math.max(0,Math.ceil((order.deadline-Date.now())/1000));
      dialog.querySelector('b').textContent=[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':');
      if(!left) {
        canvas.hidden=download.hidden=true;
        message.textContent=t('အချိန်ပြည့်ပါပြီ။ ငွေမလွှဲတော့ဘဲ အခြေအနေ ပြန်စစ်ပါ။','Time is up. Check status before paying.');
      }
    }
    async function draw(){
      if(!order.qr||!order.deadline||Date.now()>=order.deadline)return;
      await QRCode.toCanvas(canvas,order.qr,{width:640,margin:4});
      canvas.hidden=download.hidden=false;
      tick();
    }
    download.onclick=()=>{
      const link=document.createElement('a');
      if(window.AstroKAndroid?.saveChartJpeg){
        const saved=window.AstroKAndroid.saveChartJpeg(canvas.toDataURL('image/jpeg',1).split(',')[1]);
        message.textContent=saved==='saved'?'Pictures / AstroK Pro':t('သိမ်းခွင့်ပေးပြီး ထပ်စမ်းပါ။','Allow saving and retry.');
      }else{
        link.href=canvas.toDataURL('image/png');link.download='AstroK-MMQR.png';link.click();
      }
    };
    const clock=setInterval(tick,1000);
    close.onclick=()=>dialog.close();
    const resume=()=>{if(!document.hidden){tick();void check()}};
    document.addEventListener('visibilitychange',resume);
    dialog.onclose=()=>{document.removeEventListener('visibilitychange',resume);clearTimeout(timer);clearInterval(clock);dialog.remove()};
    dialog.showModal();
    async function check(abort=false){
      if(!dialog.open||retry.disabled)return;
      clearTimeout(timer);
      retry.disabled=cancel.disabled=true;
      try{
        const fields={system,plan,term,price:Number(amount),requestId:order.requestId,cancel:abort};
        const result=sandbox ? await reviewAction(fields) : await offlineWalletAction('mmqr',fields);
        if(pending()?.requestId!==order.requestId)return;
        if(result.status==='SUCCESS'){
          if(!sandbox && !currentWallet().planEntitlements.some(p=>p.id==='mmqr_'+result.orderId &&
              p.system===system && p.plan===plan && p.term===term)){
            canvas.hidden=download.hidden=cancel.hidden=true;
            clearInterval(clock);
            message.textContent=t('ငွေပေးချေပြီးပါပြီ။ ထပ်မလွှဲပါနဲ့။ Plan ရရှိဖို့ ငွေချေမှု ပြန်စစ်ရန်ကို နှိပ်ပါ။','Paid. Do not pay again. Check payment to sync your plan.');
            return;
          }
          localStorage.removeItem(key);
          dialog.close();rerender();
          alert(sandbox?'Sandbox success · No plan activated':t('ငွေချေမှု အောင်မြင်ပြီး Plan ပွင့်ပါပြီ။','Payment confirmed. Plan activated.'));
          return;
        }
        if(!dialog.open)return;
        dialog.querySelector('small').textContent=result.orderId||'';
        if(result.status==='PENDING'){
          order.deadline=result.deadline||order.deadline;
          order.qr=result.qr;
          localStorage.setItem(key,JSON.stringify(order));
          message.textContent=t('လက်ရှိအော်ဒါအတွက် တစ်ကြိမ်သာ ပေးချေပါ။','Pay only once for this pending order.');
          await draw();tick();
          if(order.deadline>Date.now())timer=setTimeout(()=>check(),10000);
        }else if(['EXPIRED','FAILED','CANCELLED','REFUNDED'].includes(result.status)){
          localStorage.removeItem(key);clearInterval(clock);
          canvas.hidden=download.hidden=retry.hidden=cancel.hidden=true;
          message.textContent=t('အော်ဒါပိတ်သွားပါပြီ။','Order closed.')+' '+result.status;
        }else throw Error();
      }catch(error){
        if(order.deadline>Date.now() && order.qr && dialog.open) await draw().catch(()=>{});

        if(['INVALID_REQUEST','PRICE_CHANGED','ORDER_IN_PROGRESS'].includes(error.message)){
          if(pending()?.requestId===order.requestId)localStorage.removeItem(key);
          dialog.close();
          alert(t('အော်ဒါအသစ် မဖွင့်နိုင်ပါ။ လက်ရှိအော်ဒါကို အရင်စစ်ပါ။','Cannot start order. Check your previous order.'));
          return;
        }
        message.textContent=t('ငွေချေမှုကို မစစ်နိုင်သေးပါ။ ငွေလွှဲပြီးရင် ထပ်မလွှဲဘဲ ပြန်စစ်ပါ။','Unable to verify. If paid, check again without paying twice.');
      }finally{retry.disabled=cancel.disabled=false}
    }
    cancel.onclick=()=>{if(confirm(t('ဒီအော်ဒါကို ပယ်ဖျက်မလား။','Cancel this order?')))void check(true)};
    retry.onclick=()=>check();
    message.textContent=t('ငွေချေမှု စစ်နေပါတယ်…','Checking payment…');
    tick();void check();
  }
}

async function reviewAction(fields){
  const response=await fetch('/mmqr-review/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields),redirect:'error'});
  const data=await response.json();
  if(!response.ok||!data.sandbox)throw Error(data.error||'UNAVAILABLE');
  return data;
}
