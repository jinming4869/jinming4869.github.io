(() => {
  const lab = document.querySelector('[data-replication-lab]');
  if (!lab) return;

  const isZh = () => document.documentElement.dataset.lang === 'zh';

  const groups = {
    treated: {
      name: { en: 'NSW training group', zh: 'NSW 培训实验组' },
      file: 'nswre74_treated.txt',
      n: 185,
      1974: 387681.1324,
      1978: 1174591.5531,
    },
    control: {
      name: { en: 'NSW randomized control', zh: 'NSW 随机对照组' },
      file: 'nswre74_control.txt',
      n: 260,
      1974: 547826.9312,
      1978: 1184248.29276,
    },
    survey: {
      name: { en: 'PSID survey comparison', zh: 'PSID 调查对照组' },
      file: 'psid_controls.txt',
      n: 2490,
      1974: 48377577.148881,
      1978: 53669263.28576,
    },
  };

  const stages = {
    en: [
      {
        name: 'Rebuild the benchmark',
        prompt: 'The National Supported Work program offered on-the-job training. To estimate its effect on 1978 earnings, pick a group to compare with the trainees.',
        question: 'Who should be the comparison group?',
        choices: [['control', 'People randomized to the NSW control group'], ['survey', 'Men from a national household survey']],
        action: 'Run the comparison',
      },
      {
        name: 'Swap the comparison',
        prompt: 'Keep the same trainees and the same outcome. This time, replace the randomized controls with men from the Panel Study of Income Dynamics (PSID).',
        question: 'Predict the sign of the new earnings gap.',
        choices: [['positive', 'Trainees earn more'], ['zero', 'The gap is close to zero'], ['negative', 'Trainees earn less']],
        action: 'Test my prediction',
      },
      {
        name: 'Look before training',
        prompt: 'The comparison now points the other way. Did the groups already differ before the program started? Choose the earnings year that can answer that question.',
        question: 'Which year gives you a pre-training check?',
        choices: [['1974', '1974 earnings'], ['1978', '1978 earnings']],
        action: 'Run the diagnostic',
      },
    ],
    zh: [
      {
        name: '重建基准估计',
        prompt: '美国“全国就业支持计划”（NSW）提供在职培训。要估计该计划对 1978 年收入的影响，请为受训者选择一个比较组。',
        question: '应该选择哪一组作为对照？',
        choices: [['control', '在同一实验中被随机分入 NSW 对照组的人'], ['survey', '全国住户抽样调查中的男性样本']],
        action: '运行比较',
      },
      {
        name: '替换对照组',
        prompt: '保持受训者和结果变量完全不变。这一次，把随机对照组换成“收入动态面板调查”（PSID）中的男性样本。',
        question: '预测新的收入差值的正负方向。',
        choices: [['positive', '受训者收入更高'], ['zero', '差值接近于零'], ['negative', '受训者收入更低']],
        action: '检验我的预测',
      },
      {
        name: '回看培训之前',
        prompt: '更换对照组后，差值方向彻底反转。这两组人在培训开始前是否就已经存在差异？请选择能回答这一问题的收入年份。',
        question: '哪一年的收入可以用来检验培训前基线？',
        choices: [['1974', '1974 年收入'], ['1978', '1978 年收入']],
        action: '运行诊断',
      },
    ],
  };

  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const precise = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });
  const mean = (group, year) => group[year] / group.n;
  const gap = (group, year) => mean(groups.treated, year) - mean(group, year);
  const signed = (value) => `${value < 0 ? '−' : '+'}${usd.format(Math.abs(value))}`;

  let stage = 0;
  let lastChoice = null;
  let lastSubmitted = false;

  const langKey = () => (isZh() ? 'zh' : 'en');

  const dataset = () => {
    const zh = isZh();
    const k = langKey();
    if (zh) {
      return `
    <details class="replication-source">
      <summary>数据与计算说明</summary>
      <p>各组均值由该组收入总和除以样本量算得。收入差值用 NSW 培训组均值减去对照组均值，并四舍五入至整数美元。合计数取自原作者提供的含 1974 年收入样本文件，本练习复现的是未经协变量调整的直接比较。</p>
      <dl class="replication-data">${Object.values(groups).map((group) => `
        <div><dt>${group.name[k]}</dt><dd><code>${group.file}</code> · ${group.n.toLocaleString('en-US')} 个观测值</dd><dd>1974 年合计：$${precise.format(group[1974])} · 1978 年合计：$${precise.format(group[1978])}</dd></div>
      `).join('')}</dl>
      <p><a href="https://users.nber.org/~rdehejia/papers/dehejia_wahba_jasa.pdf">德赫贾与瓦赫巴（1999），表 1–2</a> · <a href="https://users.nber.org/~rdehejia/nswdata.html">原始数据文件</a>。收入按 1982 年美元计价。</p>
    </details>`;
    }
    return `
    <details class="replication-source">
      <summary>Data and calculation</summary>
      <p>Each mean divides the cohort’s earnings total by its row count. The gap subtracts the comparison mean from the NSW training mean, then rounds to the nearest dollar. The totals come from the authors’ files for the sample with 1974 earnings. This exercise reproduces the unadjusted comparison.</p>
      <dl class="replication-data">${Object.values(groups).map((group) => `
        <div><dt>${group.name[k]}</dt><dd><code>${group.file}</code> · ${group.n.toLocaleString('en-US')} observations</dd><dd>1974 total: $${precise.format(group[1974])} · 1978 total: $${precise.format(group[1978])}</dd></div>
      `).join('')}</dl>
      <p><a href="https://users.nber.org/~rdehejia/papers/dehejia_wahba_jasa.pdf">Dehejia &amp; Wahba (1999), Tables 1–2</a> · <a href="https://users.nber.org/~rdehejia/nswdata.html">Original data files</a>. Earnings are in 1982 U.S. dollars.</p>
    </details>`;
  };

  const bars = (year, selected) => {
    const zh = isZh();
    const k = langKey();
    const compared = [groups.treated, ...selected];
    const maximum = Math.max(...compared.map((group) => mean(group, year)));
    const cap = zh ? `${year} 年平均收入` : `Mean ${year} earnings`;
    return `<figure class="replication-figure" aria-label="${cap}">
      <figcaption>${cap}</figcaption>
      ${compared.map((group) => `<div class="replication-bar">
        <div><span>${group.name[k]}</span><strong>${usd.format(mean(group, year))}</strong></div>
        <div class="replication-track" aria-hidden="true"><span style="--bar:${100 * mean(group, year) / maximum}%"></span></div>
      </div>`).join('')}
    </figure>`;
  };

  const feedback = (choice) => {
    const zh = isZh();
    if (stage === 0 && choice === 'survey') {
      return {
        pass: false,
        html: zh
          ? '<h5>请检查分组是如何产生的。</h5><p>抽样调查样本是另行招募的，与实验对象来源不同。应使用参与同一实验并被随机分配至对照组的人群。</p>'
          : '<h5>Check how the groups were formed.</h5><p>The survey respondents were recruited separately. Use the people who entered the same experiment and were randomly assigned to its control group.</p>',
      };
    }
    if (stage === 0) {
      return {
        pass: true,
        html: zh
          ? `<h5>${signed(gap(groups.control, 1978))} <span>随机实验基准</span></h5><p>你复现了原文发表的收入差值（表 2 B 栏第 1 列）。正是随机分组赋予了这一差值因果解释力。</p>${bars(1978, [groups.control])}`
          : `<h5>${signed(gap(groups.control, 1978))} <span>experimental benchmark</span></h5><p>You reproduced the published earnings gap (Table 2, panel B, column 1). The random assignment gives this difference its causal interpretation.</p>${bars(1978, [groups.control])}`,
      };
    }
    if (stage === 1) {
      return {
        pass: true,
        html: zh
          ? `<h5>${signed(gap(groups.survey, 1978))} <span>调查对照估计</span></h5><p>${choice === 'negative' ? '你成功预判了方向反转。' : '新的差值为负。'}随机实验的基准估计是 ${signed(gap(groups.control, 1978))}。受训者和结果变量分毫未动，仅仅更换对照组，估计结果的符号就完全翻转了。</p>${bars(1978, [groups.control, groups.survey])}`
          : `<h5>${signed(gap(groups.survey, 1978))} <span>survey comparison</span></h5><p>${choice === 'negative' ? 'You predicted the reversal.' : 'The gap is negative.'} The randomized estimate was ${signed(gap(groups.control, 1978))}. Swapping the control group flips the sign without changing a single trainee or outcome.</p>${bars(1978, [groups.control, groups.survey])}`,
      };
    }
    if (choice === '1978') {
      return {
        pass: false,
        html: zh
          ? '<h5>这一年份在培训之后。</h5><p>要检验两组人原本是否就不同，应使用培训开始之前的基线收入。</p>'
          : '<h5>That year comes after treatment.</h5><p>Use earnings measured before the program to see whether the groups were already different.</p>',
      };
    }
    return {
      pass: true,
      html: zh
        ? `<h5>${signed(gap(groups.survey, 1974))} <span>培训前的基线差距</span></h5><p>在培训尚未产生任何影响之前，调查对照组与受训组之间就存在巨大的收入差距。相比之下，随机分组两组的 1974 年差值仅为 ${signed(gap(groups.control, 1974))}。基线失衡敲响了警钟；当然，仅有基线平衡本身也还不足以单独证明因果效应。</p>${bars(1974, [groups.control, groups.survey])}`
        : `<h5>${signed(gap(groups.survey, 1974))} <span>gap before training</span></h5><p>The survey comparison shows a large earnings gap before the program could have caused it. The randomized groups’ 1974 gap was ${signed(gap(groups.control, 1974))}. Baseline imbalance is a warning here; balance alone would not establish a causal effect.</p>${bars(1974, [groups.control, groups.survey])}`,
    };
  };

  const progress = () => {
    const zh = isZh();
    const list = stages[langKey()];
    return `<ol class="replication-progress" aria-label="${zh ? '练习进度' : 'Exercise progress'}">
    ${list.map((item, index) => `<li ${index === stage ? 'aria-current="step"' : ''} ${index < stage ? 'data-done' : ''}><span class="replication-mark" aria-hidden="true">0${index + 1}</span><span>${item.name}</span>${index < stage ? `<span class="replication-sr">${zh ? '已完成' : 'complete'}</span>` : ''}</li>`).join('')}
  </ol>`;
  };

  function render(focus = false) {
    const zh = isZh();
    const list = stages[langKey()];
    const done = stage === list.length;
    const current = list[stage];
    const overlineLeft = zh ? '复现实验 01' : 'Replication lab 01';
    const overlineRight = done
      ? (zh ? '已完成' : 'Completed')
      : (zh ? `第 ${stage + 1} / ${list.length} 轮` : `Round ${stage + 1} of ${list.length}`);

    lab.innerHTML = `<div class="replication-overline"><span>${overlineLeft}</span><span>${overlineRight}</span></div>
      ${progress()}
      ${done ? `<div class="replication-round">
        <h4 id="replication-round-title" tabindex="-1">${zh ? '基准结果已复现。' : 'Benchmark reproduced.'}</h4>
        <p>${zh
          ? `同一批受训者、同一个结果变量，换了对照组就天差地别。你借助随机分组复原了 ${signed(gap(groups.control, 1978))} 的基准效应，重现了调查对照下 ${signed(gap(groups.survey, 1978))} 的负向落差，并证实调查组与受训组在干预前就已存在显著差异。`
          : `Same trainees, same outcome, different comparison. You recovered ${signed(gap(groups.control, 1978))} using randomized assignment, reproduced the survey gap of ${signed(gap(groups.survey, 1978))}, and found that the survey and training groups already differed before treatment.`}</p>
        <button type="button" class="replication-button" data-replay>${zh ? '再试一次' : 'Play again'}</button>
      </div>` : `<div class="replication-round">
        <h4 id="replication-round-title" tabindex="-1">${current.name}</h4>
        <p>${current.prompt}</p>
        <form>
          <fieldset>
            <legend>${current.question}</legend>
            ${current.choices.map(([value, label]) => `<label class="replication-choice"><input name="replication-choice" type="radio" value="${value}"${lastChoice === value ? ' checked' : ''}><span>${label}</span></label>`).join('')}
          </fieldset>
          <button type="submit" class="replication-button"${lastChoice ? '' : ' disabled'}>${current.action}</button>
        </form>
        <div class="replication-feedback" aria-live="polite" aria-atomic="true" tabindex="-1"></div>
        <button type="button" class="replication-button" data-advance hidden>${stage === list.length - 1 ? (zh ? '完成复现' : 'Finish the replication') : (zh ? '下一轮 <span aria-hidden="true">→</span>' : 'Next round <span aria-hidden="true">→</span>')}</button>
      </div>`}
      ${dataset()}`;

    if (focus) lab.querySelector('#replication-round-title').focus();
    if (done) {
      lab.querySelector('[data-replay]').addEventListener('click', () => {
        stage = 0;
        lastChoice = null;
        lastSubmitted = false;
        render(true);
      });
      return;
    }

    const form = lab.querySelector('form');
    const run = form.querySelector('button');
    const result = lab.querySelector('.replication-feedback');
    const next = lab.querySelector('[data-advance]');

    const applySubmission = (choiceVal, moveFocus) => {
      const response = feedback(choiceVal);
      result.dataset.outcome = response.pass ? 'pass' : 'retry';
      result.innerHTML = response.html;
      if (response.pass) {
        form.querySelector('fieldset').disabled = true;
        run.hidden = true;
        next.hidden = false;
        if (moveFocus) result.focus();
      } else {
        run.disabled = true;
        const checked = form.querySelector('input:checked');
        if (moveFocus && checked) checked.focus({ preventScroll: true });
      }
    };

    if (lastSubmitted && lastChoice) {
      applySubmission(lastChoice, false);
    }

    form.addEventListener('change', () => {
      const checked = form.querySelector('input:checked');
      lastChoice = checked ? checked.value : null;
      lastSubmitted = false;
      run.disabled = !lastChoice;
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const choice = form.querySelector('input:checked');
      if (!choice || run.hidden) return;
      lastChoice = choice.value;
      lastSubmitted = true;
      applySubmission(choice.value, true);
    });

    next.addEventListener('click', () => {
      stage += 1;
      lastChoice = null;
      lastSubmitted = false;
      render(true);
    });
  }

  window.addEventListener('site:langchange', () => render(false));
  render();
})();
