import { normalize, SIGN_MM } from './kp-core.js';
import { SIGN_EN, planetLabel, rulingLabel } from './locale.js';
import { rulingItems } from './kp-analysis.js';
import { renderKPChart } from './chart-renderers.js';

const NAKSHATRAS_MM=[
  'အဿဝနီ','ဘရဏီ','ကြတ္တိကာ','ရောဟိဏီ','မိဂသီ','အဒြ','ပုဏ္ဏဖုသျှ','ဖုသျှ','အဿလိသ',
  'မာဃ','ပြုဗ္ဗဖလဂုဏီ','ဥတ္တရဖလဂုဏီ','ဟသတ္တ','စိတြ','သွာတိ','ဝိသာခါ','အနုရာဓ','ဇေဋ္ဌ',
  'မူလ','ပြုဗ္ဗာသဠ်','ဥတ္တရာသဠ်','သရဝဏ်','ဓနသိဒ္ဓ','သတ္တဘိဿ','ပြုဗ္ဗဘဒြပိုဒ်','ဥတ္တရာဘဒြပိုဒ်','ရေဝတီ',
];
const NAKSHATRAS_EN=[
  'Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha',
  'Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha',
  'Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati',
];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function nakshatraName(longitude,english=false){
  const index=Math.min(26,Math.floor(normalize(longitude)/(360/27)));
  return (english?NAKSHATRAS_EN:NAKSHATRAS_MM)[index];
}
const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
const highlighted = planet => planet.speed<0 || planet.name==='ရာဟု' || planet.name==='ကိတ်';

function table(title,corner,columns,english,kind){
  const signs=english?SIGN_EN:SIGN_MM;
  const rows=[
    [english?'Sign':'ရာသီ',item=>signs[Math.floor(normalize(item.longitude)/30)]],
    [english?'Star':'နက္ခတ်',item=>planetLabel(item.lords.starLord,english)],
    [english?'Sub':'ဘုတ္တိ',item=>planetLabel(item.lords.subLord,english)],
  ];
  return `<section class="ios-chart-two-table ${kind}">
    <h3>${escape(title)}</h3>
    <table aria-label="${escape(title)}">
      <thead><tr><th scope="col">${escape(corner)}</th>${columns.map(({heading,detail,accent})=>`
        <th scope="col"${accent?' class="retrograde"':''}>${escape(heading)}${detail?`<span class="chart-two-detail">(${escape(detail)})</span>`:''}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([name,value])=>`<tr><th scope="row">${escape(name)}</th>${columns.map(({item})=>`<td>${escape(value(item))}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
  </section>`;
}

export function renderIOSChartTwo(result,english=false){
  const label=(mm,en)=>english?en:mm;
  const ruling=rulingItems(result).map(([heading,name])=>{
    const planet=result.planets.find(item=>item.name===name);
    return `<div class="ios-chart-two-ruling-row"><dt>${escape(rulingLabel(heading,english))}</dt><dd${planet&&highlighted(planet)?' class="retrograde"':''}>${escape(planetLabel(name,english))}</dd></div>`;
  }).join('');
  const planets=result.planets.map(item=>({
    item,heading:planetLabel(item.name,english),detail:nakshatraName(item.longitude,english),accent:highlighted(item),
  }));
  const cusps=result.cusps.map(item=>({item,heading:ROMAN[item.number-1]}));
  return `<div class="ios-chart-two">
    <h2>${label('ဇာတာအချက်အလက်များ','Chart Information')}</h2>
    <div class="ios-chart-two-summary">
      <div class="ios-chart-two-graphic">${renderKPChart(result,'East Indian','Classic',1,english,{reportLayout:true})}</div>
      <section class="ios-chart-two-ruling"><h3>${label('စိုးမိုးဂြိုဟ်များ','Ruling Planets')}</h3><dl>${ruling}</dl></section>
    </div>
    ${table(label('ဂြိုဟ်ဇယား','Planet Table'),label('ဂြိုဟ်','Planet'),planets,english,'chart-two-planets')}
    ${table(label('ဘာဝဇယား','Cusp Table'),label('ဘာဝ','House'),cusps,english,'chart-two-cusps')}
  </div>`;
}
