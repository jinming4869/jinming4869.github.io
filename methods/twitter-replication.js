(() => {
  const lab = document.querySelector('[data-twitter-replication]');
  if (!lab) return;

  const source = new URL('./twitter-replication-data.json', document.currentScript.src);
  const parties = { democrat: 'Democrats', republican: 'Republicans' };
  const steps = ['Predict', 'Compare', 'Interpret'];
  const forecasts = [['liberal', 'More liberal'], ['little', 'Little or no shift'], ['conservative', 'More conservative']];
  let screen = 'predict';
  let selected = '';
  let prediction = '';
  let estimates;

  function reproduce(data) {
    return Object.fromEntries(Object.keys(parties).map((key) => {
      const { n, tt, ty, yy, df, t95 } = data[key];
      const point = ty / tt;
      const radius = t95 * Math.sqrt((yy - point * ty) / df / tt);
      if (![n, point, radius].every(Number.isFinite) || radius <= 0) throw new Error('Invalid model inputs');
      return [key, { n, point, low: point - radius, high: point + radius }];
    }));
  }

  function choice(name, value, label) {
    return `<label class="replication-choice"><input name="${name}" type="radio" value="${value}"><span>${label}</span></label>`;
  }

  function format(value) {
    const rounded = Math.abs(value).toFixed(3);
    if (rounded === '0.000') return rounded;
    return `${value < 0 ? '−' : '+'}${rounded}`;
  }

  function progress() {
    const index = { predict: 0, result: 1, compare: 1, interpret: 2, complete: 3 }[screen];
    return `<ol class="replication-progress" aria-label="Exercise progress">
      ${steps.map((step, position) => `<li ${position === index ? 'aria-current="step"' : ''} ${position < index ? 'data-done' : ''}><span class="replication-mark" aria-hidden="true">0${position + 1}</span><span>${step}</span>${position < index ? '<span class="replication-sr">complete</span>' : ''}</li>`).join('')}
    </ol>`;
  }

  function chart(keys) {
    const maximum = .05 + Math.max(...Object.values(estimates).flatMap(({ low, high }) => [Math.abs(low), Math.abs(high)]));
    const position = (value) => `${50 + 50 * value / maximum}%`;
    return `<figure class="twitter-estimates">
      <figcaption>Baseline-adjusted assignment effects on a seven-point scale. Negative is more liberal; positive is more conservative. Lines show 95% confidence intervals.</figcaption>
      ${keys.map((key) => {
        const { point, low, high, n } = estimates[key];
        return `<div class="twitter-estimate">
          <div class="twitter-estimate-label"><strong>${parties[key]} <small>(n = ${n})</small></strong><span>${format(point)} [${format(low)}, ${format(high)}]</span></div>
          <div class="twitter-track" aria-hidden="true"><span class="twitter-range" style="--low:${position(low)};--high:${position(high)}"></span><span class="twitter-dot" style="--point:${position(point)}"></span></div>
        </div>`;
      }).join('')}
      <div class="twitter-axis" aria-hidden="true"><span>← More liberal</span><span>0</span><span>More conservative →</span></div>
    </figure>`;
  }

  function sources() {
    return `<details class="replication-source">
      <summary>Study and replication data</summary>
      <p>The exercise fits a separate regression for each party: post-survey ideology as a function of randomized assignment and pre-survey ideology. Each score averages available responses to ten policy questions, reversing liberal-worded items so that higher values mean more conservative views. The model uses 617 of 697 Democrats and 450 of 542 Republicans with a score in both waves, whether they followed the bot or not.</p>
      <p>The browser calculates the slope and interval from three sums of products in <a href="${source.href}">the model inputs</a>. The sums come from the original <code>twitter_data</code> file, after removing the baseline score’s linear association with both assignment and the outcome. The published model adds 12 covariates and reports −0.02 for Democrats and +0.12 for Republicans.</p>
      <p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6140520/#fig03">Bail et al. (2018), Figure 3</a> · <a href="https://doi.org/10.7910/DVN/NSESEH">Authors’ replication archive</a>.</p>
    </details>`;
  }

  function round() {
    if (screen === 'predict') return `
      <h4 tabindex="-1">Does a different feed change your mind?</h4>
      <p>Bail and colleagues offered randomly selected Twitter users an incentive to follow a bot that shared posts from the other side for a month. Pick a party and predict how the offer shifted its policy views.</p>
      <form data-twitter-forecast>
        <fieldset><legend>Choose a party</legend><div class="twitter-party-options">
          ${Object.entries(parties).map(([key, label]) => choice('party', key, label)).join('')}
        </div></fieldset>
        <fieldset><legend>Make a prediction</legend>
          ${forecasts.map(([key, label]) => choice('forecast', key, label)).join('')}
        </fieldset>
        <button type="submit" class="replication-button" disabled>Run the replication</button>
        <p data-twitter-message role="status"></p>
      </form>`;

    if (screen === 'result') {
      const { point, low, high } = estimates[selected];
      const direction = point < 0 ? 'liberal' : 'conservative';
      const uncertainty = low <= 0 && high >= 0;
      return `<h4 tabindex="-1">${parties[selected]}: ${format(point)} points</h4>
        <p>You predicted <strong>${forecasts.find(([key]) => key === prediction)[1].toLowerCase()}</strong>. The estimate points in a more ${direction} direction. ${uncertainty ? 'The interval includes zero, so the data don’t clearly distinguish this shift from no change.' : 'The entire interval lies above zero in this analysis.'}</p>
        <div class="twitter-results">${chart([selected])}</div>
        <button type="button" class="replication-button" data-twitter-next="compare">Compare both parties <span aria-hidden="true">→</span></button>`;
    }

    if (screen === 'compare') return `<h4 tabindex="-1">One scale, two estimates</h4>
      <p>Read both intervals against the dashed zero line. Does each interval stay on one side of zero?</p>
      <div class="twitter-results">${chart(Object.keys(parties))}</div>
      <button type="button" class="replication-button" data-twitter-next="interpret">Test your reading <span aria-hidden="true">→</span></button>`;

    if (screen === 'interpret') return `<h4 tabindex="-1">What can you conclude?</h4>
      <div class="twitter-results">${chart(Object.keys(parties))}</div>
      <form data-twitter-interpret>
        <fieldset><legend>Choose the claim supported by these estimates.</legend>
          ${choice('interpretation', 'both', 'The experiment shows that both parties moved further apart.')}
          ${choice('interpretation', 'one', 'The Republican result points to a conservative shift; the Democratic result is inconclusive.')}
          ${choice('interpretation', 'neither', 'The experiment does not show a shift for either party.')}
        </fieldset>
        <button type="submit" class="replication-button" disabled>Check my answer</button>
        <p data-twitter-message role="status"></p>
      </form>`;

    return `<h4 tabindex="-1">Replication complete.</h4>
      <p>In the baseline-adjusted analysis, Republicans moved an estimated ${estimates.republican.point.toFixed(3)} points toward more conservative views after assignment. The Democratic estimate was ${format(estimates.democrat.point)} points, in the liberal direction, with an interval that includes zero. The published model found the same pattern.</p>
      <p>These separate estimates describe this intervention among respondents with both surveys. To establish that the effects differ by party, you would need a direct test of that difference.</p>
      <button type="button" class="replication-button" data-twitter-next="predict">Play again</button>`;
  }

  function render(focus = false) {
    const index = { predict: 1, result: 2, compare: 2, interpret: 3 }[screen];
    lab.innerHTML = `<div class="replication-overline"><span>Field experiment · 2018</span><span>${index ? `Round ${index} of 3` : 'Completed'}</span></div>
      ${progress()}
      <div class="replication-round">${round()}</div>
      ${sources()}`;
    if (focus) lab.querySelector('h4').focus();
  }

  lab.addEventListener('change', (event) => {
    const form = event.target.form;
    if (!form) return;
    const values = new FormData(form);
    const ready = form.hasAttribute('data-twitter-forecast') ? values.has('party') && values.has('forecast') : values.has('interpretation');
    form.querySelector('button').disabled = !ready;
    form.querySelector('[data-twitter-message]').textContent = '';
  });

  lab.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    const values = new FormData(form);
    const message = form.querySelector('[data-twitter-message]');
    if (form.hasAttribute('data-twitter-interpret')) {
      const answer = values.get('interpretation');
      if (answer === 'one') { screen = 'complete'; render(true); }
      else if (answer === 'both') message.textContent = 'Look at the Democratic interval. It crosses zero, so it does not establish a liberal shift.';
      else if (answer === 'neither') message.textContent = 'Look at the Republican interval. It stays on the conservative side of zero.';
      return;
    }

    selected = values.get('party');
    prediction = values.get('forecast');
    if (!parties[selected] || !prediction) return;
    const button = form.querySelector('button');
    const controls = form.querySelectorAll('fieldset');
    controls.forEach((control) => { control.disabled = true; });
    button.disabled = true;
    message.textContent = 'Calculating the assignment effects…';
    try {
      if (!estimates) {
        const response = await fetch(source);
        if (!response.ok) throw new Error('Replication data unavailable');
        estimates = reproduce(await response.json());
      }
      screen = 'result';
      render(true);
    } catch {
      controls.forEach((control) => { control.disabled = false; });
      button.disabled = false;
      message.textContent = 'The replication data could not load. Try running it again.';
    }
  });

  lab.addEventListener('click', (event) => {
    const button = event.target.closest('[data-twitter-next]');
    if (!button) return;
    screen = button.dataset.twitterNext;
    render(true);
  });

  render();
})();
