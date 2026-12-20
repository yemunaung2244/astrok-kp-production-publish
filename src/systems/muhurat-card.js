import {toMyDigits} from './script-loader.js';

const months='ဇန်နဝါရီ ဖေဖော်ဝါရီ မတ် ဧပြီ မေ ဇွန် ဇူလိုင် ဩဂုတ် စက်တင်ဘာ အောက်တိုဘာ နိုဝင်ဘာ ဒီဇင်ဘာ'.split(' ');
const cities=new Map(Object.entries({Yangon:'ရန်ကုန်မြို့',Mandalay:'မန္တလေးမြို့',Naypyidaw:'နေပြည်တော်',Taunggyi:'တောင်ကြီးမြို့',Mawlamyine:'မော်လမြိုင်မြို့'}));

export function cardFields(title,city,dateStr,timeStr,end='',offset=0){
  const day=new Date(dateStr+'T00:00:00Z');
  day.setUTCDate(day.getUTCDate()+offset);
  const [hour,minute]=timeStr.split(':');
  const h=Number(hour);
  const period=h===0?'သန်းခေါင်':h<6?'မနက်အစော':h<12?'နံနက်':h<16?'မွန်းလွဲ':h<19?'ညနေ':'ည';
  const time=end?timeStr+' – '+end+(end<timeStr?' (နောက်နေ့)':''):((h===12?'မွန်းတည့်':period)+' '+(h%12||12)+':'+minute);
  return {title:title==='အိမ်သစ်တက်မင်္ဂလာ'?'အိမ်သစ်တက်':title,
    city:cities.get(city)||city,
    date:toMyDigits([day.getUTCDate(),months[day.getUTCMonth()],day.getUTCFullYear()].join(' ')),
    time:toMyDigits(time)};
}

let frame;
function prepare(){
  if(!frame){
    frame=new Image();
    frame.src=new URL('./muhurat-frame.png',import.meta.url).href;
  }
  return frame;
}
export async function makeCard(fields){
  const bg=prepare();
  await Promise.all([bg.decode(),document.fonts.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(bg,0,0);
  ctx.textAlign='center';
  function draw(text,y,size,color,weight=700){
    let m;
    do{
      ctx.font=weight+' '+size+'px "Myanmar Sangam MN","Noto Sans Myanmar","Myanmar Text",sans-serif';
      m=ctx.measureText(text);
      size-=2;
    }while(size>18 && (m.width>824 || m.actualBoundingBoxAscent+m.actualBoundingBoxDescent>154));
    ctx.fillStyle=color;
    ctx.fillText(text,540,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,824);
  }
  draw(fields.title,453,101,'#fff8e8');
  draw(fields.city,587,61,'#f6cf89',500);
  draw(fields.date,797,84,'#19234c');
  draw(fields.time,998,102,'#19234c');
  return canvas;
}

export function cardButtons(index){
  return `<div class="muh-card-actions" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">
    <button type="button" style="flex:1 1 144px;min-height:44px;background:#283b81;color:white;border:0;border-radius:12px;font:inherit;font-weight:600" data-muh-card="${index}" data-mode="save">ပုံအဖြစ်သိမ်းရန်</button>
    <button type="button" style="flex:1 1 100px;min-height:44px;background:#edf0ff;color:#26397a;border:1px solid #c9d2f3;border-radius:12px;font:inherit;font-weight:600" data-muh-card="${index}" data-mode="share">မျှဝေရန်</button>
  </div>`;
}

async function output(canvas,share){
  const bridge=window.AstroKAndroid;
  const name='AstroK-Muhurat-'+Date.now()+'.png';
  if(bridge?.shareMuhuratPng && share){
    bridge.shareMuhuratPng(canvas.toDataURL().split(',')[1]);return;
  }
  if(share && bridge && navigator.share){
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(png){
      const files=[new File([png],name,{type:'image/png'})];
      try{
        if(!navigator.canShare||navigator.canShare({files}))return await navigator.share({files});
      }catch(e){if(e.name==='AbortError')return;}
    }
  }
  if(bridge?.saveChartJpeg){
    const status=bridge.saveChartJpeg(canvas.toDataURL('image/jpeg',0.98).split(',')[1]);
    if(status==='permission')return alert('သိမ်းခွင့်ပေးပြီး ထပ်နှိပ်ပါ။');
    if(status!=='saved')throw Error('save');
    return alert(share?'Pictures / AstroK Pro မှာ သိမ်းပြီးပါပြီ။ Gallery ကနေ မျှဝေနိုင်ပါတယ်။':'Pictures / AstroK Pro မှာ သိမ်းပြီးပါပြီ။');
  }
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('png');
  const files=[new File([blob],name,{type:'image/png'})];
  if(share && navigator.share && (!navigator.canShare || navigator.canShare({files}))){
    try{return await navigator.share({files})}catch(e){if(e.name==='AbortError')return;}
  }
  if(share && navigator.clipboard?.write && window.ClipboardItem){
    try{
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
      return alert('ကတ်ပုံကို ကူးပြီးပါပြီ။ ပို့လိုတဲ့ Chat မှာ Paste လုပ်ပါ။');
    }catch{ /* Download if clipboard access is unavailable. */ }
  }
  const a=document.createElement('a');
  a.download=name;a.href=URL.createObjectURL(blob);
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  if(share)alert('ဒီ Browser မှာ တိုက်ရိုက်မျှဝေလို့ မရပါ။ ဒေါင်းလုဒ်လုပ်ထားတဲ့ ကတ်ပုံကို ပို့နိုင်ပါတယ်။');
}

export function bindCards(resolve){
  const buttons=document.querySelectorAll('[data-muh-card]');
  if(buttons.length)prepare();
  for(const btn of buttons)btn.onclick=async()=>{
    btn.disabled=true;
    try{
      const data=resolve(btn.dataset.muhCard);
      if(data)await output(await makeCard(data),btn.dataset.mode==='share');
    }catch(e){if(e.name!=='AbortError')alert('ကတ်ပုံ ထုတ်လို့မရသေးပါ။ ထပ်စမ်းကြည့်ပါ။');}
    finally{btn.disabled=false}
  };
}
