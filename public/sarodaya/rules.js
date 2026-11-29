(() => {
  // သရောဒယဗေဒင်ပညာ, pp. 96–107. Values are modulo five, so ဩ is zero.
  const vowels = ['ဩ', 'အ', 'ဣ', 'ဥ', 'ဧ'];
  const signs = ['မိဿ', 'ပြိဿ', 'မေထုန်', 'ကရကဋ်', 'သိဟ်', 'ကန်', 'တူ',
    'ဗြိစ္ဆာ', 'ဓနု', 'မကာရ', 'ကုမ်', 'မိန်'];
  const stars = ['အဿဝတီ', 'ဘရဏီ', 'ကြတ္တိကာ', 'ရောဟဏီ', 'မိဂသီ', 'အဒြ',
    'ပုဏ္ဏဖုသျှ', 'ပုသျှ', 'အဿလိသ', 'မာဃ', 'ပြုဗ္ဗဖလဂုနီ', 'ဥတ္တရဖလဂုနီ',
    'ဟဿတ', 'စိတ္တ', 'သွာတိ', 'ဝိသာခါ', 'အနုရာဓ', 'ဇေဋ္ဌ', 'မူလ',
    'ပြုဗ္ဗာသဠ်', 'ဥတ္တရာသဠ်', 'သရဝဏ်', 'ဓနသိဒ္ဓိ', 'သတ္တဘိသျှ',
    'ပြုဗ္ဗဘာဒြပိုဒ်', 'ဥတ္တရဘာဒြပိုဒ်', 'ရေဝတီ'];
  const rulers = ['အင်္ဂါ', 'သောကြာ', 'ဗုဒ္ဓဟူး', 'တနင်္လာ', 'တနင်္ဂနွေ',
    'ဗုဒ္ဓဟူး', 'သောကြာ', 'အင်္ဂါ', 'ကြာသပတေး', 'စနေ', 'စနေ', 'ကြာသပတေး'];
  const rulerValues = [1, 4, 2, 2, 1, 2, 4, 1, 3, 0, 0, 3];
  const consonants = ['စဌဒဗလဟ', 'ကဆဍဓဘဝ', 'ခဇဎနမဠ', 'ဂဈတပယအ', 'ဃဋထဖရသ'];

  function calculate({ sound, initial, columns, sign, degrees, minutes }) {
    const selections = [sound, initial, sign, degrees, minutes];
    if (selections.some(value => !Number.isInteger(value)) ||
        !vowels[sound] || !vowels[initial] || !signs[sign] ||
        degrees < 0 || degrees > 29 || minutes < 0 || minutes > 59 ||
        !Array.isArray(columns) || !columns.length ||
        columns.some(value => !Number.isInteger(value) || value < 1 || value > 5)) {
      throw new RangeError('Invalid Sarodaya input');
    }

    const longitude = sign * 1800 + degrees * 60 + minutes;
    const star = Math.floor(longitude / 800) + 1;
    const pada = Math.floor(longitude % 800 / 200) + 1;
    const navamsa = Math.floor(longitude % 1800 / 200) + 1;
    const zodiacValue = [1, 2, 3, 4, 0][
      [24, 45, 66, 87, 108].findIndex(end => Math.floor(longitude / 200) < end)
    ];
    const starValue = star === 27 ? 1 : [1, 2, 3, 4, 0][
      [6, 11, 16, 21, 26].findIndex(end => star <= end)
    ];
    const letterSum = columns.reduce((sum, value) => sum + value, 0);
    const life = letterSum % 5;
    const vishnuSum = sound + initial + life;
    const vishnu = vishnuSum % 5;
    const values = [sound, initial, rulerValues[sign], life, zodiacValue, starValue, vishnu];
    const yogaSum = values.reduce((sum, value) => sum + value, 0);
    values.push(yogaSum % 5);
    return { values, sign, star, pada, navamsa, letterSum, vishnuSum, yogaSum };
  }

  globalThis.Sarodaya = { vowels, signs, stars, rulers, consonants, calculate };
})();
