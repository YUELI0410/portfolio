/* All scenarios run locally. Dollar inputs use integer cents.
   Interruption minutes are calculated in thousandths of a minute. */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const put = (id, value) => { get(id).textContent = value; };
  const count = value => value.toLocaleString('en-US');
  const dollars = value => '$' + count(Math.round(value));
  const usd = cents => (cents / 100).toLocaleString('en-US', {style: 'currency', currency: 'USD'});
  const unitText = n => count(n) + (n === 1 ? ' unit' : ' units');

  if (get('town')) {
    // Each tuple is sales count, total price, median and rank.
    const towns = JSON.parse(get('towns').textContent);
    const cells = document.querySelectorAll('.citytable tbody tr');
    const fields = row => [count(row[0]), dollars(row[1]/row[0]), dollars(row[2]), row[3] + ' of 18'];
    function compare() {
      const name = get('town').value;
      const original = towns[name][0], scenario = towns[name][Number(get('scope').value)];
      [original, scenario].forEach((row, j) => fields(row).forEach((value, i) => {
        cells[i].cells[j+1].textContent = value;
      }));
      const change = scenario[1]/scenario[0] - original[1]/original[0];
      const removed = original[0] - scenario[0];
      const effect = removed === 0 ? 'All local sales remain in the sample.' :
        count(removed) + (removed === 1 ? ' sale is excluded.' : ' sales are excluded.');
      const money = change === 0 ? 'The mean is unchanged.' :
        'The mean ' + (change < 0 ? 'falls' : 'rises') + ' by ' + dollars(Math.abs(change)) + '.';
      const rank = original[3] === scenario[3] ? 'The rank stays at ' + original[3] :
        'The rank moves from ' + original[3] + ' to ' + scenario[3];
      put('salesnote', name + ' · ' + effect + ' ' + money + ' ' + rank + '.');
    }
    for (const id of ['town','scope']) get(id).addEventListener('change',compare);
    compare();
  }

  if (get('weight')) {
    // Published values in tenths of a minute, 2023 then 2024.
    const measures = {all: [[4554,3124],[3662,5105]], ordinary: [[1103,1214],[1270,1332]]};
    const minutes = value => (Math.round(value/10)/100).toFixed(2);
    function comparePower() {
      const w = Number(get('weight').value);
      put('w23', w + '%');
      put('w24', (100-w) + '%');
      get('weight').setAttribute('aria-valuetext', w+'% on 2023, '+(100-w)+'% on 2024');
      const results = measures[get('events').value].map(([a,b])=>a*w+b*(100-w));
      ['ind','oh'].forEach((key,i)=>{
        put(key,minutes(results[i]));
        get(key+'Bar').style.width = results[i]/5500 + '%';
      });
      const delta = results[1]-results[0];
      put('decision', delta === 0 ? 'The weighted averages are equal.' :
        (delta>0 ? 'Indiana' : 'Ohio') + ' averages ' + minutes(Math.abs(delta)) +
        ' fewer minutes per customer. The gap uses unrounded values.');
    }
    get('weight').addEventListener('input',comparePower);
    get('events').addEventListener('change',comparePower);
    get('resetPower').addEventListener('click',()=>{
      get('weight').value = '50';
      get('events').value = 'all';
      comparePower();
    });
    comparePower();
  }

  if (get('before')) {
    const inputs = ['before','after','units','cost'].map(get);
    function priceModel() {
      const valid = inputs.every(el => el.validity.valid && Number.isFinite(el.valueAsNumber));
      const [old,price,n,cost] = inputs.map((field,i)=> i===2 ? field.valueAsNumber : Math.round(field.valueAsNumber*100));
      let error = '';
      if (!valid) error = 'Use positive prices, a nonnegative cost and a whole starting quantity. Use up to two decimal places for money and a maximum of 100,000 per field.';
      else if (price>=old) error = 'Enter a new price below the original price to model a price cut.';
      else if (cost>=old) error = 'Use a cost below the original price. The starting contribution must be positive.';
      get('results').hidden = Boolean(error);
      get('err').hidden = !error;
      put('err',error);
      if (error) return;
      const target = old*n;
      const revenueUnits = Math.ceil(target/price);
      const goal = (old-cost)*n;
      const unitMargin = price-cost;
      put('rev',unitText(revenueUnits));
      put('salesgoal','Target of ' + usd(target));
      put('profitgoal','Target of ' + usd(goal));
      if (unitMargin<=0) {
        put('contrib','No finite volume');
        put('pricecomment', unitMargin===0 ? 'Each unit contributes $0.00 at the new price, so additional sales cannot reach the target.' :
          'Each unit loses ' + usd(-unitMargin) + ' at the new price. More volume increases the shortfall.');
        return;
      }
      put('contrib',unitText(Math.ceil(goal/unitMargin)));
      const gap = goal-revenueUnits*unitMargin;
      put('pricecomment', 'At ' + unitText(revenueUnits) + ', total contribution ' +
        (gap>0 ? 'is still '+usd(gap)+' short of the target.' : gap<0 ?
          'exceeds the target by '+usd(-gap)+'.' : 'matches the target exactly.'));
    }
    for (const field of inputs) field.addEventListener('input',priceModel);
    get('resetPrice').addEventListener('click',()=>{
      inputs.forEach(field=>{field.value=field.defaultValue;});
      priceModel();
    });
    priceModel();
  }

  if (get('baseline')) {
    function draw() {
      const base = Math.round(get('baseline').valueAsNumber*100);
      const label = (base/100).toFixed(2) + '%';
      put('baseLabel',label);
      get('baseline').setAttribute('aria-valuetext',label);
      put('cutscale',label+' to 16.8%');
      get('cuta').style.height = 100*(1610-base)/(1680-base)+'%';
      get('cutb').style.height = 100*(1640-base)/(1680-base)+'%';
      put('ratio','The 2025 bar is ' + ((1640-base)/(1610-base)).toFixed(2) +
        ' times as tall as the 2024 bar. The gap is still 0.3 percentage points.');
    }
    get('baseline').addEventListener('input',draw);
    get('resetAxis').addEventListener('click',()=>{get('baseline').value='16';draw();});
    draw();
  }
})();
