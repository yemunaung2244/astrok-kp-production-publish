import { angleDistance } from './kp-core.js';
import { hasEasternAspect } from './kp-analysis.js';
import { planetLabel } from './locale.js';

const MOON = 'တနင်္လာ';
const SUN = 'တနင်္ဂနွေ';
const SATURN = 'စနေ';

function nodeAgents(chart, node) {
  if (node.index !== 7 && node.index !== 8) return [];
  const agents = [node.lords.starLord, node.lords.signLord];
  for (const other of chart.planets) {
    if (other.index !== node.index && (angleDistance(other.longitude, node.longitude) <= 10 ||
      hasEasternAspect(chart, other.index, node.index))) agents.push(other.name);
  }
  return [...new Set(agents)];
}

function hasDelayCombination(chart, moon) {
  const sun = chart.planets[0];
  const saturn = chart.planets[6];
  return angleDistance(moon.longitude, saturn.longitude) <= 10 && (
    angleDistance(sun.longitude, moon.longitude) <= 10 ||
    angleDistance(sun.longitude, saturn.longitude) <= 10 ||
    moon.lords.starLord === SUN || saturn.lords.starLord === SUN ||
    hasEasternAspect(chart, 0, 1) || hasEasternAspect(chart, 0, 6)
  );
}

// Uses the same three-rule TSP judgement as the existing Android and iOS engines.
export function tspReading(chart, english = false) {
  const t = (my, en) => english ? en : my;
  const profile = chart.profile;
  const number = Number(profile.horaryNumber), limit = Number(profile.horaryNumberSystem);
  if (!profile.isHorary || !profile.question?.trim() ||
      ![249, 2193].includes(limit) || !Number.isInteger(number) || number < 1 || number > limit) {
    throw new Error(t('TSP မေးခွန်းနဲ့ ဟူးရားနံပါတ်ကို ပြန်စစ်ပါ။', 'Check the TSP question and horary number.'));
  }

  const moon = chart.planets[1];
  const ascendant = chart.cusps[0].lords;
  const planets = new Map(chart.planets.map(planet => [planet.name, planet]));
  const ascSSL = planets.get(ascendant.subSubLord);
  const first = planets.get(ascSSL.lords.subSubLord);
  const deciding = [first, planets.get(ascSSL.lords.starLord), planets.get(first.lords.starLord)];
  const references = new Set([moon.lords.starLord, moon.lords.subSubLord, ascendant.starLord, ascendant.subSubLord]);
  const matches = deciding.map(planet => references.has(planet.name) ? planet.name
    : nodeAgents(chart, planet).find(agent => references.has(agent)));
  const yesCount = matches.filter(Boolean).length;
  const majority = yesCount >= 2;
  const specialYes = ascSSL.name === MOON || ascSSL.name === moon.lords.starLord || ascSSL.name === ascendant.starLord;
  const specialNo = moon.lords.starLord === SATURN && hasEasternAspect(chart, 6, 1);
  const positive = specialYes === specialNo ? majority : specialYes;
  const answer = positive ? 'Yes' : 'No';
  const explanation = positive ? t('ဖြစ်လာနိုင်ပါတယ်ခင်ဗျာ။', 'It is likely to happen.')
    : t('ဖြစ်လာနိုင်ခြေ နည်းပါတယ်ခင်ဗျာ။', 'It is unlikely to happen.');
  const name = planet => planetLabel(planet, english);
  const ruleTitles = [
    t('လဂ်ဝိဘုတ္တိသခင်၏ ဝိဘုတ္တိသခင်', 'Sub-sub lord of the ascendant sub-sub lord'),
    t('လဂ်ဝိဘုတ္တိသခင်၏ နက္ခတ်သခင်', 'Star lord of the ascendant sub-sub lord'),
    t('စည်းမျဉ်း ၁ ဂြိုဟ်၏ နက္ခတ်သခင်', 'Star lord of the planet in rule 1'),
  ];
  const analysis = [
    t('တနင်္လာ နက္ခတ် / ဝိဘုတ္တိ', 'Moon star / sub-sub') + ' · ' +
      [moon.lords.starLord, moon.lords.subSubLord].map(name).join(' / '),
    t('လဂ် နက္ခတ် / ဝိဘုတ္တိ', 'Ascendant star / sub-sub') + ' · ' +
      [ascendant.starLord, ascendant.subSubLord].map(name).join(' / '),
    '',
    ...deciding.map((planet, index) => {
      const match = matches[index] ? `Yes (${name(matches[index])})` : 'No';
      return `${index + 1}. ${ruleTitles[index]} · ${name(planet.name)} → ${match}`;
    }),
    t('အများစုအဖြေ', 'Majority') + ` · Yes ${yesCount} / No ${3 - yesCount}`,
  ];
  if (specialYes && specialNo) {
    analysis.push(t('အထူးစည်းမျဉ်းနှစ်ခု ဆန့်ကျင်လို့ အများစုအဖြေကို ယူထားပါတယ်။', 'The special rules conflict, so the majority decides.'));
  } else if (specialYes || specialNo) {
    analysis.push(t(`အထူး ${answer} စည်းမျဉ်း ကိုက်ညီပါတယ်။`, `The special ${answer} rule applies.`));
  }
  if (hasDelayCombination(chart, moon)) {
    analysis.push(t('နှောင့်နှေးနိုင်တဲ့ ဂြိုဟ်ဆက်သွယ်ချက်လည်း တွေ့ရပါတယ်။', 'The chart also shows a delay combination.'));
  }
  const special = specialYes !== specialNo;
  const summaryReason = t(
    `စည်းမျဉ်း သုံးချက်ကို တိုက်ကြည့်တော့ Yes ${yesCount} ချက်၊ No ${3-yesCount} ချက် ထွက်ပါတယ်။ ${special?`အထူး ${answer} စည်းမျဉ်း ကိုက်လို့ အဲဒီအဖြေကို ယူထားပါတယ်ခင်ဗျာ။`:'အများစုရတဲ့ အဖြေကို ယူထားပါတယ်ခင်ဗျာ။'}`,
    `The three rules give ${yesCount} Yes and ${3-yesCount} No. ${special?`The special ${answer} rule determines the result.`:'The majority determines the result.'}`,
  );
  return { answer, positive, yesCount, summaryReason, prediction: `${answer} — ${explanation}`, analysis: analysis.join('\n') };
}
