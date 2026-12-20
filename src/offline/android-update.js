// The installed WebView calls this hook only after verifying the entire release.
const resumeKey='astrok.web.resume.v1';
const safePages=['notifications','plans','courses'];
export function prepareUpdate(state, readMuhurat) {
  if(state.unlockBusy || state.unlockOpen || state.ebookBusy || state.ebookAuthorChoice ||
     state.horaryBusy || document.querySelector('dialog[open],[aria-modal="true"]:not(.channel-invite-dialog),[data-muh-card]:disabled') ||
     document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))return false;
  const screen=state.screen;
  if(screen==='home')return true;
  if(!safePages.includes(screen) && screen!=='muhurat')return false;
  const selection=screen==='muhurat'?readMuhurat():null;
  if(screen==='muhurat'&&!selection)return false;
  try {
    sessionStorage.setItem(resumeKey,JSON.stringify({screen,selection,path:location.pathname,at:Date.now()}));
    return true;
  }catch{return false}
}

export function resumeUpdate(restoreMuhurat){
  try{
    const raw=sessionStorage.getItem(resumeKey);
    if(!raw)return;
    sessionStorage.removeItem(resumeKey);
    const {screen,selection,path,at}=JSON.parse(raw);
    if(location.hash!=='#home'||path===location.pathname||!(Date.now()-at>=0 && Date.now()-at<60000))return;
    if(safePages.includes(screen)||(screen==='muhurat'&&restoreMuhurat(selection)))return screen;
  }catch{ /* Keep the normal start screen if storage is unavailable. */ }
}
