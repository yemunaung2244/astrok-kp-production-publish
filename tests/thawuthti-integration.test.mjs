import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('Thawuthti is an advanced route with an isolated same-origin calculator and no new plan',()=>{
  const home=read('../src/systems/home.js'), main=read('../src/main.js'), module=read('../src/systems/thawuthti.js');
  assert.match(home,/ADVANCED_HOME_SYSTEMS[^;]+THAWUTHTI_SYSTEM/);
  assert.match(main,/thawuthti:\(\)=>renderThawuthtiScreen/);
  assert.match(main,/'msann','thawuthti','muhurat'/);
  assert.match(module,/thawuthti-sann\//);
  assert.match(module,/calculator-v3\.html/);
  assert.match(module,/allow-same-origin/);
  assert.match(module,/hasSystemPremiumAccess\(wallet, 'myanmar'\)/);
  assert.match(module,/isBankVaultActive\(wallet\)/);
  assert.match(main,/astrokThawuthtiTier/);
});

test('embedded chart storage remains separate and all PDF assets stay local',()=>{
  const html=read('../public/thawuthti-sann/index.html'), pdf=read('../public/thawuthti-sann/pdf-export.js');
  assert.match(html,/STORAGE_KEY = 'astrok.web.thawuthti.saved.v1'/);
  assert.doesNotMatch(html,/thawatthi_sann_saved_v1|serviceWorker\.register|fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.match(html,/sharePdfBase64/);
  assert.match(html,/URL\.createObjectURL\(file\)/);
  assert.match(pdf,/harfbuzz|vendor\/text\/index\.mjs/);
  for(const name of ['pdf-export.js','vendor/html2canvas-1.4.1.min.js','vendor/text/index.mjs','vendor/text/harfbuzz.js','vendor/text/harfbuzz.wasm','vendor/text/ModernSannText-Regular.ttf','vendor/text/ModernSannText-Bold.ttf']){
    assert.ok(existsSync(new URL('../public/thawuthti-sann/'+name,import.meta.url)),name);
  }
});

test('actual Thawuthti chart calculator keeps known result and saves only its chart namespace',()=>{
  const html=read('../public/thawuthti-sann/index.html');
  const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
  const source=scripts.find(m=>!m[1].includes('src='))[2].split('    (function init() {')[0];
  const old='thawatthi_sann_saved_v1', astrok='astrok.kp.web.charts.v2';
  const data=new Map([[old,'existing old chart'],[astrok,'existing KP chart']]);
  const context=vm.createContext({
    console,Intl,Date,Math,Set,Map,TextEncoder,URL,
    document:{addEventListener(){}},window:{addEventListener(){}},
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
  });
  vm.runInContext(source,context);
  const result=vm.runInContext(`calculateFullChart({name:'မောင်မောင်',gender:'male',marital:'single',period:'am',birthDate:'1996-05-15',pamanaPeriod:'',birthME:1358,weekday:4,kozaME:1388,age:30})`,context);
  assert.equal(result.birthDay,4);
  assert.equal(result.mahabote.birthHouse.id,'adhipati');
  assert.ok(result.atthalag && result.pawatti);
  assert.ok(Object.hasOwn(result,"satugumban"));
  context.sample=[{id:'synthetic',input:result.input,summary:'synthetic'}];
  assert.equal(vm.runInContext('persistSavedRecords(sample)',context),true);
  assert.equal(JSON.parse(data.get('astrok.web.thawuthti.saved.v1'))[0].id,'synthetic');
  assert.equal(data.get(old),'existing old chart');
  assert.equal(data.get(astrok),'existing KP chart');
});


test('existing M-Sann and Bank Vault access map to three tiers; no KP or cash unlock',()=>{
  // Evaluate the real entitlement helpers without Node importing browser-only CSS.
  const plans=read('../src/systems/plans-wallet.js');
  const module=read('../src/systems/thawuthti.js');
  const extract=(src,name)=>src.match(new RegExp('(?:export )?function '+name+'\\([^]*?\\n\\}'))[0].replace(/^export /,'');
  const thawuthtiTier=vm.runInNewContext(['isBankVaultActive','isPlanActive','hasSystemPremiumAccess'].map(name=>extract(plans,name)).concat(extract(module,'thawuthtiTier'),'thawuthtiTier').join('\n'));

  const future = new Date(Date.now()+86400000).toISOString();
  const past = new Date(Date.now()-86400000).toISOString();
  for (const wallet of [null,{}, {balance:999999}, {kpSubscriptionLifetime:true},
    {planEntitlements:[{system:'kp',plan:'premium',lifetime:true}]},
    {planEntitlements:[{system:'myanmar',plan:'premium',expiresAt:past}]},
    {bankVault:true,bankVaultExpiresAt:past}, {bankVaultLifetime:true}]) {
    assert.equal(thawuthtiTier(wallet),'free');
  }
  for(const wallet of [
    {planEntitlements:[{system:'myanmar',plan:'premium',lifetime:true}]},
    {planEntitlements:[{system:'myanmar',plan:'premium',expiresAt:future}]},
    {planEntitlements:[{system:'all',plan:'premium',lifetime:true}]}
  ]) assert.equal(thawuthtiTier(wallet),'premium');
  for(const wallet of [{bankVault:true,bankVaultLifetime:true},{bankVault:true,bankVaultExpiresAt:future}])
    assert.equal(thawuthtiTier(wallet),'vault');
});

test('embedded action gates fail closed and reflect a current tier dynamically',()=>{
  const html=read('../public/thawuthti-sann/index.html');
  const source=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].find(m=>!m[1].includes('src='))[2].split('    (function init() {')[0];
  const window={addEventListener(){}};
  window.parent=window;
  const context=vm.createContext({window,console,Intl,Date,Math,Set,Map,TextEncoder,URL,
    document:{addEventListener(){},getElementById(){throw Error('locked action touched DOM');}}});
  vm.runInContext(source,context);
  vm.runInContext('showToast = () => {}',context);
  assert.equal(vm.runInContext("hasThawuthtiAccess('calc')",context),true);
  for (const action of ["switchMainTab('pred')","switchMainTab('saved')","switchCalcMode('lost')",
    "switchCalcMode('kakkin')","switchCalcMode('almanac')","saveCurrentChart()","openSavedRecord('a')",
    "requestDeleteRecord('a')","exportChartBackup()","openChartBooklet()","printChart()"]) {
    vm.runInContext(action,context);
  }
  assert.equal(vm.runInContext("hasThawuthtiAccess('premium')",context),false);
  assert.equal(vm.runInContext("hasThawuthtiAccess('pdf')",context),false);
  let tier='premium';
  window.parent={astrokThawuthtiTier:()=>tier};
  assert.equal(vm.runInContext("hasThawuthtiAccess('premium')",context),true);
  assert.equal(vm.runInContext("hasThawuthtiAccess('pdf')",context),false);
  vm.runInContext("openChartBooklet(); printChart()",context);
  tier='vault';
  assert.equal(vm.runInContext("hasThawuthtiAccess('pdf')",context),true);
  tier='free';
  assert.equal(vm.runInContext("hasThawuthtiAccess('premium')",context),false);
  assert.equal(vm.runInContext("hasThawuthtiAccess('pdf')",context),false);
});

test('Sann top mode tabs are gone; M-Sann gets the same premium-only lost calculator',()=>{
  const html=read('../public/thawuthti-sann/index.html');
  const main=read('../src/main.js'), msann=read('../src/systems/msann.js'), module=read('../src/systems/thawuthti.js'), vite=read('../vite.config.js');
  assert.doesNotMatch(html,/<div class="mode-bar"|id="mode-(birth|lost|kakkin|almanac)"|id="mode-panel-(kakkin|almanac)"/);
  assert.match(html,/id="mode-panel-lost" class="stack hidden"/);
  assert.match(msann,/\['lost',tr\('ပစ္စည်းပျောက်','Lost item'\)\]/);
  assert.match(msann,/thawuthtiTier\(wallet\) === 'free'/);
  assert.match(msann,/class="msann-lost-frame"/);
  assert.match(msann,/sannCalculatorPath\(import.meta.env\?\.BASE_URL \|\| '\.\/', true\)/);
  assert.match(main,/state.screen === 'msann' \? '\.msann-lost-frame'/);
  assert.match(main,/document.querySelector\(frame\)\?\.contentWindow !== caller/);
  assert.match(module,/lost \? '\?view=lost'/);
  assert.match(vite,/'calculator-v2\.html','calculator-v3\.html'/);
  assert.match(html,/function renderMisplacedResult\(\) \{\s*if \(!lostView\(\) \|\| !hasThawuthtiAccess\('premium'\)\) return/);
  assert.match(html,/function handleStolenCalculate\(e\) \{\s*e.preventDefault\(\); if \(!lostView\(\) \|\| !requireThawuthtiAccess\('premium'\)\) return/);
});

test('lost view selection and tier changes cannot reveal birth, removed modes or locked results',()=>{
  const html=read('../public/thawuthti-sann/index.html');
  const source=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].find(m=>!m[1].includes('src='))[2].split('    (function init() {')[0];
  const nodes=new Map(), window={location:{href:'https://example.test/calculator-v2.html?view=lost'},addEventListener(){}};
  let tier='premium';
  window.parent={astrokThawuthtiTier:()=>tier};
  const document={addEventListener(){},getElementById(id){if(!nodes.has(id)) nodes.set(id,{hidden:false,classList:{toggle(c,v){nodes.get(id).hidden=v}},replaceChildren(){}});return nodes.get(id)}};
  const c=vm.createContext({window,document,console,Intl,Date,Math,Set,Map,TextEncoder,URL});
  vm.runInContext(source,c);
  vm.runInContext("renderMisplacedResult=()=>{};switchCalcMode('lost')",c);
  assert.equal(nodes.get('mode-panel-birth').hidden,true);
  assert.equal(nodes.get('mode-panel-lost').hidden,false);
  assert.equal(nodes.get('lost-access-locked').hidden,true);
  tier='free';vm.runInContext("switchCalcMode('lost')",c);
  assert.equal(nodes.get('mode-panel-lost').hidden,true);
  assert.equal(nodes.get('lost-access-locked').hidden,false);
  window.location.href='https://example.test/calculator-v2.html';
  tier='premium';vm.runInContext("switchCalcMode('birth');switchCalcMode('lost');switchCalcMode('kakkin');switchCalcMode('almanac')",c);
  assert.equal(nodes.get('mode-panel-birth').hidden,false);
  assert.equal(nodes.get('mode-panel-lost').hidden,true);
});

test('PDF and printing controls and preview are hidden by default and only visible at Vault tier',()=>{
  const html=read('../public/thawuthti-sann/index.html');
  const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.match(css,/html:not\(\[data-thawuthti-tier="vault"\]\) \[data-vault-only\] \{ display:none !important; \}/);
  const entries=[...html.matchAll(/<button[^>]+onclick="(?:printChart\(\)|openChartBooklet\([^"]*\))"[^>]*>/g)].map(m=>m[0]);
  const entryPoints=entries.filter(tag=>!tag.includes('booklet-mode-'));
  assert.equal(entryPoints.length,5);
  assert.ok(entryPoints.every(tag=>/\bdata-vault-only\b/.test(tag)),entryPoints.join(' '));
  assert.match(html,/<section id="booklet-preview" data-vault-only[^>]* hidden>/);
  assert.doesNotMatch(html.match(/<div id="thawuthti-access-note"[^>]*>[^<]+/)[0],/PDF/);
  assert.match(html,/tier === 'premium' \? 'M-Sann Premium · အဟောနှင့် မှတ်တမ်း'/);
  assert.match(html,/tier !== 'vault' && !document.getElementById\('booklet-preview'\).hidden\) closeChartBooklet\(\)/);
});
