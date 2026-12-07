# AstroK KP Web

AstroK KP စနစ်၏ website ဗားရှင်း။ KP မူလဇာတာ၊ ဟူးရား ၁–၂၄၉ / ၁–၂၁၉၃၊ Placidus ဘာဝ၊ KP New/Lahiri/Raman အယနံသ၊ ဂြိုဟ်/ဘာဝသခင်ဇယားနှင့် မူလဇာတာဒသာအခြေခံကာလများ ပါဝင်သည်။ iOS ပုံစံအတိုင်း Data ထည့်ခြင်း၊ မေးခွန်းရှာခြင်း၊ ဇာတာရလဒ် Tab များနှင့် အဟောစာရင်း Screen များကို သွားလာနိုင်သည်။ Guest ဇာတာများကို browser တွင် သိမ်းပြီး Account ဝင်ထားသော ဇာတာများကို Supabase နှင့် sync လုပ်သည်။

AstroK Pro App တွင် သုံးသော Supabase account တစ်ခုတည်းဖြင့် Web ကို ဝင်သောအခါ KP `saved_charts` ကို server မှ ပြန်ယူပြီး Web တွင် သိမ်း/ဖျက်သည့် ဇာတာများကို account နှင့် sync လုပ်သည်။ Account-bound KP Standard/Premium Plan, KP subscription, Bank Vault နှင့် ယခင် KP product license များကို server မှသာ စစ်ဆေးပြီး ပြန်ဖွင့်သည်။ App တွင် login မဝင်ဘဲ device တစ်ခုထဲမှာပဲ သိမ်းထားသော ဇာတာများနှင့် အခြား user ID သို့ ဝယ်ထားသော Plan များကို Web account အသစ်တစ်ခုဆီ အလိုအလျောက် မရွှေ့နိုင်ပါ။

ဇာတာပုံစံအဖြစ် East Indian, North Indian, South Indian, Circular, Bengali ကို ရွေးနိုင်သည်။ Classic, Midnight, Lavender, Emerald အရောင်စနစ်များ ပါဝင်ပြီး ရွေးချယ်မှုကို browser တွင် မှတ်ထားသည်။ ဇာတာထဲတွင် ဂြိုဟ်အမှတ်များကို ၁၊ ၂၊ ၃၊ ၄၊ ၅၊ ၆၊ ၀၊ ၈၊ ၉ ဂဏန်းများဖြင့်ပြပြီး ဘေးမှာ အံသာနှင့် မိနစ်ကို ဖော်ပြသည်။ ဝကြဂြိုဟ်ကို အနီရောင်ဖြင့် ခွဲပြသည်။ iOS ဇာတာရလဒ် Screen ပုံစံအတိုင်း မူလဇာတာ၊ ရွေးထားသောအချိန်၏ ကောဇာဇာတာနှင့် မူလ+ကောဇာပုံတို့ကို ပြနိုင်သည်။

Browser ထဲတွက်ချက်မှုအတွက် `@swisseph/browser` (AGPL-3.0) ကို အသုံးပြုသည်။ Dependency နှင့် licence ကို upstream [source](https://github.com/swisseph-js/swisseph) တွင် ကြည့်နိုင်သည်။ အခြေခံ Moshier ephemeris ကို အသုံးပြုသောကြောင့် native app မှ Swiss file ရရှိသည့်အခြေအနေနှင့် ဂဏန်းအနည်းငယ် ကွာနိုင်သည်။

Development: `npm install && npm run build`; static output `dist/`.

## AstroK Pro Offline

GitHub Pages builds the Offline edition with `npm run build:offline`. Android packages the same Web output using `../astrok-web-android/sync-web.sh`. Web needs a first online load to cache the app. The APK has the assets built in.

Activate a Telegram `AKR1` key from the Key screen while online. The first installation claims the key and saves its signed license for offline use. A retry on that installation preserves the original expiry. Already activated legacy licenses continue to work, and unused legacy keys require reissuance. Clearing app or browser data removes the local activation. Timed licenses expire from issuance.

Issue new keys through the Telegram admin’s `/key` command. The local `issue-offline-license.mjs` tool only produces legacy-format licenses for older builds. Keep the signing file in `.offline-private/signing.jwk` on the owner's machine and back it up privately. Only its matching public key belongs in the app.

Android 5.1.7 and later check GitHub Pages for `android-update.json` while the app is open. The offline build generates this manifest with hashes and sizes for the Web files. Android downloads changed files, saves the release only after validating it, and applies it on Home or the next launch. The built-in bundle and previously completed updates work offline. Changes to native Android code still require an APK update.
