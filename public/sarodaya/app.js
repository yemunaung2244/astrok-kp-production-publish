(() => {
  const { vowels, signs, stars, rulers, consonants, calculate } = globalThis.Sarodaya;
  const get = id => document.getElementById(id);
  const mm = value => String(value).replace(/[0-9]/g, digit => '၀၁၂၃၄၅၆၇၈၉'[digit]);
  const latin = value => value.replace(/[၀-၉]/g, digit => String('၀၁၂၃၄၅၆၇၈၉'.indexOf(digit)));

  function fillSelect(id, placeholder, options) {
    const select = get(id);
    select.add(new Option(placeholder, ''));
    for (const [label, value] of options) select.add(new Option(label, value));
  }

  const soundOrder = [1, 2, 3, 4, 0];
  fillSelect('sound', 'သရ ရွေးပါ', soundOrder.map(value => [vowels[value], value]));
  const letters = [...'ကခဂဃငစဆဇဈညဋဌဍဎဏတထဒဓနပဖဗဘမယရလဝဠအသဟ'];
  const aliases = { င: 'ဂ', ည: 'ဇ', ဏ: 'ဍ' };
  fillSelect('initial', 'အက္ခရာ ရွေးပါ', letters.map(letter => [letter, letter]));
  fillSelect('sign', 'ရာသီ ရွေးပါ', signs.map((name, index) => [name, index]));

  const table = get('letter-table');
  const columns = ['က ခ ဂ ဃ င', 'စ ဆ ဇ ဈ ည', 'ဋ ဌ ဍ ဎ ဏ', 'တ ထ ဒ ဓ န',
    'ပ ဖ ဗ ဘ မ', 'ယ ရ လ ဝ', 'သ ဟ ဠ အ'];
  const heading = table.createTHead().insertRow();
  for (const title of ['ဝဂ်', ...[1, 2, 3, 4, 5].map(mm)]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = title;
    heading.append(cell);
  }
  const tbody = table.createTBody();
  for (const group of columns) {
    const row = tbody.insertRow();
    const letters = group.split(' ');
    row.insertCell().textContent = letters[0];
    for (let i = 0; i < 5; i++) row.insertCell().textContent = letters[i] ?? '—';
  }

  get('example').addEventListener('click', () => {
    const example = { sound: 1, initial: 'ဒ', columns: '၂ ၂ ၃ ၃', sign: 8, degrees: '၀', minutes: '၀' };
    for (const [key, value] of Object.entries(example)) get(key).value = value;
    get('calculator').requestSubmit();
  });

  get('calculator').addEventListener('input', () => {
    get('error').hidden = true;
    get('result-list').hidden = true;
    get('result-summary').textContent = 'အချက်အလက်ထည့်ပြီး တွက်ချက်ပါ။';
  });

  get('calculator').addEventListener('submit', event => {
    event.preventDefault();
    const values = latin(get('columns').value.trim());
    const degrees = latin(get('degrees').value.trim());
    const minutes = latin(get('minutes').value.trim());
    const error = get('error');

    if (!/^[1-5](?:[\s,၊]+[1-5])*$/.test(values) ||
        !/^\d{1,2}$/.test(degrees) || Number(degrees) > 29 ||
        !/^\d{1,2}$/.test(minutes) || Number(minutes) > 59) {
      error.textContent = 'အက္ခရာတန်ဖိုး ၁–၅ ကို ခြား၍ထည့်ပါ။ အင်္သာ ၀–၂၉ နှင့် လိတ္တာ ၀–၅၉ ထည့်ပါ။';
      error.hidden = false;
      return;
    }

    error.hidden = true;
    const letterValues = values.split(/[\s,၊]+/).map(Number);
    const selectedLetter = get('initial').value;
    const initial = consonants.findIndex(group => group.includes(aliases[selectedLetter] ?? selectedLetter));
    const result = calculate({
      sound: Number(get('sound').value), initial,
      columns: letterValues, sign: Number(get('sign').value), degrees: Number(degrees), minutes: Number(minutes)
    });
    const formula = (parts, sum) => `${parts.map(mm).join(' + ')} = ${mm(sum)} · ၅ ဖြင့်စား၍ အကြွင်း ${mm(sum % 5)}`;
    const rows = [
      ['မတြာသရ', 'ရွေးထားသော အစဝဏ္ဏအသံ'],
      ['ဝတ္ထုသရ', `အစအက္ခရာ ${selectedLetter}`],
      ['ဂြဟသရ', `ရာသီသခင် ${rulers[result.sign]}`],
      ['ဇီဝသရ', formula(letterValues, result.letterSum)],
      ['ရာသီသရ', `${signs[result.sign]} · နဝင်း ${mm(result.navamsa)}`],
      ['နက္ခတ္တသရ', `${stars[result.star - 1]} · အမှတ် ${mm(result.star)} · ပါဒ ${mm(result.pada)}`],
      ['ဝိဏ္ဏုသရ', formula([result.values[0], result.values[1], result.values[3]], result.vishnuSum)],
      ['ယောဂသရ', formula(result.values.slice(0, 7), result.yogaSum)]
    ];
    const list = get('result-list');
    list.replaceChildren();
    rows.forEach(([label, explanation], index) => {
      const row = document.createElement('li');
      const vowel = document.createElement('span');
      vowel.className = 'vowel';
      vowel.textContent = vowels[result.values[index]];
      const copy = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = label;
      const hint = document.createElement('small');
      hint.textContent = explanation;
      copy.append(title, hint);
      row.append(vowel, copy);
      list.append(row);
    });
    list.hidden = false;
    get('result-summary').textContent = `${signs[result.sign]} ${mm(degrees)}° ${mm(minutes)}′ · ${stars[result.star - 1]} နက္ခတ်`;
    get('result-title').focus();
  });
})();
