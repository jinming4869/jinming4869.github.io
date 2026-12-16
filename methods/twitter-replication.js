(() => {
  const lab = document.querySelector('[data-twitter-replication]');
  if (!lab) return;

  const isZh = () => document.documentElement.dataset.lang === 'zh';
  const source = new URL('./twitter-replication-data.json', document.currentScript.src);
  const parties = {
    en: { democrat: 'Democrats', republican: 'Republicans' },
    zh: { democrat: '民主党人', republican: '共和党人' },
  };
  const steps = {
    en: ['Predict', 'Compare', 'Interpret'],
    zh: ['预测', '对照', '解读'],
  };
  const forecasts = {
    en: [['liberal', 'More liberal'], ['little', 'Little or no shift'], ['conservative', 'More conservative']],
    zh: [['liberal', '更偏向自由派'], ['little', '几乎没有变化'], ['conservative', '更偏向保守派']],
  };

  let screen = 'predict';
  let selected = '';
  let prediction = '';
  let estimates;
  let interpretSelected = '';
  let statusKey = '';

  const langKey = () => (isZh() ? 'zh' : 'en');

  function reproduce(data) {
    return Object.fromEntries(Object.keys(parties.en).map((key) => {
      const { n, tt, ty, yy, df, t95 } = data[key];
      const point = ty / tt;
      const radius = t95 * Math.sqrt((yy - point * ty) / df / tt);
      if (![n, point, radius].every(Number.isFinite) || radius <= 0) throw new Error('Invalid model inputs');
      return [key, { n, point, low: point - radius, high: point + radius }];
    }));
  }

  function choice(name, value, label, checked = false) {
    return `<label class="replication-choice"><input name="${name}" type="radio" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
  }

  function format(value) {
    const rounded = Math.abs(value).toFixed(3);
    if (rounded === '0.000') return rounded;
    return `${value < 0 ? '−' : '+'}${rounded}`;
  }

  function progress() {
    const zh = isZh();
    const index = { predict: 0, result: 1, compare: 1, interpret: 2, complete: 3 }[screen];
    return `<ol class="replication-progress" aria-label="${zh ? '练习进度' : 'Exercise progress'}">
      ${steps[langKey()].map((step, position) => `<li ${position === index ? 'aria-current="step"' : ''} ${position < index ? 'data-done' : ''}><span class="replication-mark" aria-hidden="true">0${position + 1}</span><span>${step}</span>${position < index ? `<span class="replication-sr">${zh ? '已完成' : 'complete'}</span>` : ''}</li>`).join('')}
    </ol>`;
  }

  function chart(keys) {
    const zh = isZh();
    const k = langKey();
    const maximum = .05 + Math.max(...Object.values(estimates).flatMap(({ low, high }) => [Math.abs(low), Math.abs(high)]));
    const position = (value) => `${50 + 50 * value / maximum}%`;
    return `<figure class="twitter-estimates">
      <figcaption>${zh
        ? '七分量表上经基线调整后的干预分配效应。负值代表更偏向自由派，正值代表更偏向保守派，线段为 95% 置信区间。'
        : 'Baseline-adjusted assignment effects on a seven-point scale. Negative is more liberal; positive is more conservative. Lines show 95% confidence intervals.'}</figcaption>
      ${keys.map((key) => {
        const { point, low, high, n } = estimates[key];
        return `<div class="twitter-estimate">
          <div class="twitter-estimate-label"><strong>${parties[k][key]} <small>(n = ${n})</small></strong><span>${format(point)} [${format(low)}, ${format(high)}]</span></div>
          <div class="twitter-track" aria-hidden="true"><span class="twitter-range" style="--low:${position(low)};--high:${position(high)}"></span><span class="twitter-dot" style="--point:${position(point)}"></span></div>
        </div>`;
      }).join('')}
      <div class="twitter-axis" aria-hidden="true"><span>${zh ? '← 更偏自由派' : '← More liberal'}</span><span>0</span><span>${zh ? '更偏保守派 →' : 'More conservative →'}</span></div>
    </figure>`;
  }

  function sources() {
    if (isZh()) {
      return `<details class="replication-source">
      <summary>原研究与复现数据</summary>
      <p>本练习按党派分别拟合线性回归：以实验后意识形态得分为因变量，以随机分组和实验前基线得分为自变量。意识形态得分取十道政策题有效作答的均值，并对偏自由派表述反向计分，使高分代表更保守立场。模型纳入了两轮调查均有得分的 617 名民主党受访者（共 697 人）与 450 名共和党受访者（共 542 人），不区分其是否实际关注机器人（意向处理效应）。</p>
      <p>浏览器直接根据<a href="${source.href}">模型输入汇总</a>中的三组乘积和计算回归斜率与置信区间。这些汇总值取自原始 <code>twitter_data</code> 文件，预先去除了基线得分与分组及结果变量的线性相关。原论文模型额外控制了 12 个协变量，报告民主党人为 −0.02、共和党人为 +0.12。</p>
      <p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6140520/#fig03">贝尔等（2018），图 3</a> · <a href="https://doi.org/10.7910/DVN/NSESEH">作者公开复现数据包</a>。</p>
    </details>`;
    }
    return `<details class="replication-source">
      <summary>Study and replication data</summary>
      <p>The exercise fits a separate regression for each party: post-survey ideology as a function of randomized assignment and pre-survey ideology. Each score averages available responses to ten policy questions, reversing liberal-worded items so that higher values mean more conservative views. The model uses 617 of 697 Democrats and 450 of 542 Republicans with a score in both waves, whether they followed the bot or not.</p>
      <p>The browser calculates the slope and interval from three sums of products in <a href="${source.href}">the model inputs</a>. The sums come from the original <code>twitter_data</code> file, after removing the baseline score’s linear association with both assignment and the outcome. The published model adds 12 covariates and reports −0.02 for Democrats and +0.12 for Republicans.</p>
      <p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6140520/#fig03">Bail et al. (2018), Figure 3</a> · <a href="https://doi.org/10.7910/DVN/NSESEH">Authors’ replication archive</a>.</p>
    </details>`;
  }

  function statusMessage() {
    const zh = isZh();
    if (statusKey === 'both') return zh ? '请看民主党人的置信区间：它跨越了零点，因此不足以证明民主党人发生了显著的自由化转向。' : 'Look at the Democratic interval. It crosses zero, so it does not establish a liberal shift.';
    if (statusKey === 'neither') return zh ? '请看共和党人的置信区间：整条区间都落在零点的保守一侧。' : 'Look at the Republican interval. It stays on the conservative side of zero.';
    if (statusKey === 'error') return zh ? '复现数据加载失败，请重试。' : 'The replication data could not load. Try running it again.';
    return '';
  }

  function round() {
    const zh = isZh();
    const k = langKey();
    if (screen === 'predict') return `
      <h4 tabindex="-1">${zh ? '换一种信息流，会改变立场吗？' : 'Does a different feed change your mind?'}</h4>
      <p>${zh ? '贝尔等人随机挑选了一批推特用户，付费邀请他们在一个月内关注一个转发对立党派观点的机器人账号。请先选定一个党派，预测这项干预如何改变了他们的政策立场。' : 'Bail and colleagues offered randomly selected Twitter users an incentive to follow a bot that shared posts from the other side for a month. Pick a party and predict how the offer shifted its policy views.'}</p>
      <form data-twitter-forecast>
        <fieldset><legend>${zh ? '选择一个党派' : 'Choose a party'}</legend><div class="twitter-party-options">
          ${Object.entries(parties[k]).map(([key, label]) => choice('party', key, label, selected === key)).join('')}
        </div></fieldset>
        <fieldset><legend>${zh ? '做出预测' : 'Make a prediction'}</legend>
          ${forecasts[k].map(([key, label]) => choice('forecast', key, label, prediction === key)).join('')}
        </fieldset>
        <button type="submit" class="replication-button"${selected && prediction ? '' : ' disabled'}>${zh ? '运行复现' : 'Run the replication'}</button>
        <p data-twitter-message role="status">${statusMessage()}</p>
      </form>`;

    if (screen === 'result') {
      const { point, low, high } = estimates[selected];
      const uncertainty = low <= 0 && high >= 0;
      const predLabel = forecasts[k].find(([key]) => key === prediction)[1];
      if (zh) {
        const direction = point < 0 ? '自由派' : '保守派';
        return `<h4 tabindex="-1">${parties.zh[selected]}：${format(point)} 分</h4>
        <p>你的预测是<strong>${predLabel}</strong>。点估计指向更偏${direction}的方向。${uncertainty ? '但置信区间包含零点，说明数据无法明确区分这一变化与“没有变化”。' : '在这一分析中，整条置信区间都位于零点之上。'}</p>
        <div class="twitter-results">${chart([selected])}</div>
        <button type="button" class="replication-button" data-twitter-next="compare">对照两党结果 <span aria-hidden="true">→</span></button>`;
      }
      const direction = point < 0 ? 'liberal' : 'conservative';
      return `<h4 tabindex="-1">${parties.en[selected]}: ${format(point)} points</h4>
        <p>You predicted <strong>${predLabel.toLowerCase()}</strong>. The estimate points in a more ${direction} direction. ${uncertainty ? 'The interval includes zero, so the data don’t clearly distinguish this shift from no change.' : 'The entire interval lies above zero in this analysis.'}</p>
        <div class="twitter-results">${chart([selected])}</div>
        <button type="button" class="replication-button" data-twitter-next="compare">Compare both parties <span aria-hidden="true">→</span></button>`;
    }

    if (screen === 'compare') return `<h4 tabindex="-1">${zh ? '同一量表，两组估计' : 'One scale, two estimates'}</h4>
      <p>${zh ? '对照中间的零点虚线观察两条置信区间：各自是否都完整落在零点的同一侧？' : 'Read both intervals against the dashed zero line. Does each interval stay on one side of zero?'}</p>
      <div class="twitter-results">${chart(Object.keys(parties.en))}</div>
      <button type="button" class="replication-button" data-twitter-next="interpret">${zh ? '检验你的解读' : 'Test your reading'} <span aria-hidden="true">→</span></button>`;

    if (screen === 'interpret') return `<h4 tabindex="-1">${zh ? '从图中可以得出什么结论？' : 'What can you conclude?'}</h4>
      <div class="twitter-results">${chart(Object.keys(parties.en))}</div>
      <form data-twitter-interpret>
        <fieldset><legend>${zh ? '选择这组估计结果所支持的判断。' : 'Choose the claim supported by these estimates.'}</legend>
          ${choice('interpretation', 'both', zh ? '实验证明两党选民的立场都进一步走向极端。' : 'The experiment shows that both parties moved further apart.', interpretSelected === 'both')}
          ${choice('interpretation', 'one', zh ? '共和党样本显示出向更保守立场的移动；民主党样本的结果则尚无定论。' : 'The Republican result points to a conservative shift; the Democratic result is inconclusive.', interpretSelected === 'one')}
          ${choice('interpretation', 'neither', zh ? '实验未能在任何一个党派中发现立场变化。' : 'The experiment does not show a shift for either party.', interpretSelected === 'neither')}
        </fieldset>
        <button type="submit" class="replication-button"${interpretSelected ? '' : ' disabled'}>${zh ? '核对答案' : 'Check my answer'}</button>
        <p data-twitter-message role="status">${statusMessage()}</p>
      </form>`;

    return `<h4 tabindex="-1">${zh ? '复现完成。' : 'Replication complete.'}</h4>
      <p>${zh
        ? `在基线调整分析中，被分配关注对立党派机器人的共和党人估计向更保守立场移动了 ${estimates.republican.point.toFixed(3)} 分；民主党人的点估计为 ${format(estimates.democrat.point)} 分（偏自由派方向），但其置信区间包含零点。原论文完整模型得出了相同的模式。`
        : `In the baseline-adjusted analysis, Republicans moved an estimated ${estimates.republican.point.toFixed(3)} points toward more conservative views after assignment. The Democratic estimate was ${format(estimates.democrat.point)} points, in the liberal direction, with an interval that includes zero. The published model found the same pattern.`}</p>
      <p>${zh
        ? '这两项分党估计分别刻画了该干预在完成两轮调查的受访者中的表现；若要严格检验两党效应之间是否存在差异，还需对差值本身做直接统计检验。'
        : 'These separate estimates describe this intervention among respondents with both surveys. To establish that the effects differ by party, you would need a direct test of that difference.'}</p>
      <button type="button" class="replication-button" data-twitter-next="predict">${zh ? '再试一次' : 'Play again'}</button>`;
  }

  function render(focus = false) {
    const zh = isZh();
    const index = { predict: 1, result: 2, compare: 2, interpret: 3 }[screen];
    const overlineLeft = zh ? '田野实验 · 2018' : 'Field experiment · 2018';
    const overlineRight = index
      ? (zh ? `第 ${index} / 3 轮` : `Round ${index} of 3`)
      : (zh ? '已完成' : 'Completed');
    lab.innerHTML = `<div class="replication-overline"><span>${overlineLeft}</span><span>${overlineRight}</span></div>
      ${progress()}
      <div class="replication-round">${round()}</div>
      ${sources()}`;
    if (focus) lab.querySelector('h4').focus();
  }

  lab.addEventListener('change', (event) => {
    const form = event.target.form;
    if (!form) return;
    const values = new FormData(form);
    if (form.hasAttribute('data-twitter-forecast')) {
      selected = values.get('party') || '';
      prediction = values.get('forecast') || '';
    } else {
      interpretSelected = values.get('interpretation') || '';
    }
    statusKey = '';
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
      interpretSelected = answer || '';
      if (answer === 'one') {
        statusKey = '';
        screen = 'complete';
        render(true);
      } else if (answer === 'both' || answer === 'neither') {
        statusKey = answer;
        message.textContent = statusMessage();
      }
      return;
    }

    selected = values.get('party');
    prediction = values.get('forecast');
    if (!parties.en[selected] || !prediction) return;
    const button = form.querySelector('button');
    const controls = form.querySelectorAll('fieldset');
    controls.forEach((control) => { control.disabled = true; });
    button.disabled = true;
    statusKey = '';
    message.textContent = isZh() ? '正在计算干预分配效应…' : 'Calculating the assignment effects…';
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
      statusKey = 'error';
      message.textContent = statusMessage();
    }
  });

  lab.addEventListener('click', (event) => {
    const button = event.target.closest('[data-twitter-next]');
    if (!button) return;
    screen = button.dataset.twitterNext;
    statusKey = '';
    if (screen === 'predict') {
      selected = '';
      prediction = '';
      interpretSelected = '';
    }
    render(true);
  });

  window.addEventListener('site:langchange', () => render(false));
  render();
})();
