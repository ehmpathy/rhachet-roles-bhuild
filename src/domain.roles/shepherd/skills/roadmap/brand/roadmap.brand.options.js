/**
 * .what = the options of a brand: each one the brand of the repo with some keys swapped, and the page that sets them side by side
 * .why = a font or a color is picked by eye, and an eye compares two samples far better than two hex codes
 * .note = each sample wears the real css of the roadmap page, so it can never drift from it
 */
const {
  BRAND_FONTS,
  getBrandDefect,
  asBrandWhole,
  asBrandCss,
  asLogoUri,
} = require('./roadmap.brand.js');

/** .what = the google stylesheet that serves a set of fonts; a font or a weight google lacks is left out, never an error */
const asFontsHref = ({ families }) => {
  const asked = [...new Set(families)].reduce(
    (acc, family) => [
      ...acc,
      `${family.replace(/ /g, '+')}:400,500,600,700`,
    ],
    [],
  );
  return `https://fonts.googleapis.com/css?family=${asked.join('%7C')}&display=swap`;
};

/** .what = the text between commas, each part trimmed, no part empty */
const asParts = (text) =>
  text
    .split(',')
    .reduce((acc, part) => (part.trim() ? [...acc, part.trim()] : acc), []);

/** .what = one --option as { name, keys }, or null where it is not a name and its keys */
const asOptionNamed = (text) => {
  const [, name, rest] = /^([^:=]+):(.+)$/.exec(text) || [];
  const pairs = asParts(rest || '').reduce(
    (acc, part) => [...acc, /^([a-z.]+)\s*=\s*(.+)$/.exec(part)],
    [],
  );
  if (!name || pairs.length === 0 || pairs.includes(null)) return null;
  return {
    name: name.trim(),
    keys: pairs.reduce(
      (acc, [, key, given]) => ({ ...acc, [key]: given }),
      {},
    ),
  };
};

/**
 * .what = each option asked for, as { options: [{ name, keys }], defect }
 * .how = a key flag takes a comma list, one option per value; --option names one option of many keys
 */
const getOptionsAsked = ({ asked }) => {
  const options = [];
  for (const [flag, value] of asked) {
    const found =
      flag === 'option'
        ? [asOptionNamed(value)]
        : asParts(value).reduce(
            (acc, part) => [...acc, { name: part, keys: { [flag]: part } }],
            [],
          );
    if (found.includes(null))
      return {
        options: [],
        defect: {
          msg: `--option is not a name and its keys: ${JSON.stringify(value)}`,
          fix: "write it as --option 'wheat: colors.screen=#FFDEAD, colors.alert=#B0652A'",
        },
      };
    options.push(...found);
  }
  if (options.length === 0)
    return {
      options: [],
      defect: {
        msg: 'no option to compare',
        fix: "name some, e.g. rhx roadmap.brand.get options --fonts.head 'Figtree, Onest'",
      },
    };
  return { options, defect: null };
};

/** .what = the first key of an option that no brand takes, as { msg, fix }, or null */
const getKeyDefect = ({ option }) => {
  const keys = Object.keys(option.keys);
  if (keys.includes('fonts.href'))
    return {
      msg: `${option.name}: fonts.href is not an option`,
      fix: 'drop it: the page links each font it compares from google fonts',
    };
  const unknown = keys.find(
    (key) => key !== 'logo' && !/^(colors|fonts)\.[a-z]+$/.test(key),
  );
  if (unknown)
    return {
      msg: `${option.name}: unknown key: ${unknown}`,
      fix: 'use a key of rhx roadmap.brand.set --help, e.g. colors.ink, fonts.head, logo',
    };
  return null;
};

/** .what = the brand of the repo with the keys of one option laid over it, as { brand, defect } */
const getBrandOfOption = ({ brand, option, repoRoot }) => {
  const keyDefect = getKeyDefect({ option });
  if (keyDefect) return { brand: null, defect: keyDefect };

  // lay its keys over the brand as it is now
  const now = asBrandWhole({ brand });
  const after = { ...now, colors: { ...now.colors }, fonts: { ...now.fonts } };
  for (const key of Object.keys(option.keys)) {
    const [group, name] = key.split('.');
    if (group === 'logo') after.logo = option.keys[key];
    if (group !== 'logo') after[group][name] = option.keys[key];
  }
  const defect = getBrandDefect({ brand: after, repoRoot });
  if (defect)
    return {
      brand: null,
      defect: { msg: `${option.name}: ${defect.msg}`, fix: defect.fix },
    };

  // a font that moved is served by google; where none moved, the stylesheet the repo declares stays
  const isFontMoved = BRAND_FONTS.some(
    (key) => after.fonts[key] !== now.fonts[key],
  );
  if (isFontMoved)
    after.fonts.href = asFontsHref({
      families: BRAND_FONTS.reduce(
        (acc, key) => [...acc, after.fonts[key]],
        [],
      ),
    });
  return { brand: after, defect: null };
};

/** .what = the one call that takes an option as the brand of the repo */
const asTakeCall = ({ option, brand }) => {
  const keys = Object.keys(option.keys);
  const flags = keys.reduce(
    (acc, key) => [...acc, `--${key} '${option.keys[key]}'`],
    [],
  );
  const href = keys.some((key) => key.startsWith('fonts.'))
    ? [`--fonts.href '${brand.fonts.href}'`]
    : [];
  return `rhx roadmap.brand.set ${[...flags, ...href].join(' ')} --mode apply`;
};

const esc = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');

/**
 * .what = a sample of the chart: two tasks of the critical path, the wait between them, and a task begun late
 * .note = its pattern is named per option, since a pattern takes its color from where it sits, never from where it is used
 */
const asChartSampleHtml = ({ at }) => {
  const brick = (x, y, width, code, face, edge) =>
    `<rect x="${x}" y="${y + 4}" width="${width}" height="32" rx="7" fill="${edge}"/><rect x="${x}" y="${y}" width="${width}" height="32" rx="7" fill="${face}"/><rect x="${x + 2}" y="${y}" width="${code - 2}" height="32" fill="url(#work-${at})"/><line x1="${x + code}" x2="${x + code}" y1="${y}" y2="${y + 32}" stroke="${edge}" stroke-width="1.5"/><rect x="${x}" y="${y}" width="${width}" height="32" rx="7" fill="none" stroke="${edge}" stroke-width="3"/>`;
  return `<svg viewBox="0 0 620 150" width="620" height="150" style="max-width:100%;height:auto" aria-hidden="true"><defs><pattern id="work-${at}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="8" fill="var(--ink)" fill-opacity=".16"/></pattern></defs><rect width="620" height="150" rx="10" fill="#fff"/>
<path d="M178,30 H192 V76 H200" fill="none" stroke="var(--critipath)" stroke-width="3"/>${brick(20, 14, 158, 78, 'var(--backend)', 'var(--critipath)')}${brick(202, 60, 238, 158, 'var(--screen)', 'var(--critipath)')}<circle cx="202" cy="76" r="5" fill="var(--critipath)" stroke="#fff" stroke-width="2"/>
<rect x="20" y="106" width="158" height="32" rx="7" fill="none" stroke="var(--quiet)" stroke-width="2" stroke-dasharray=".5 5" stroke-linecap="round"/><path d="M90,117 l5,5 l-5,5 M103,117 l5,5 l-5,5 M116,117 l5,5 l-5,5" fill="none" stroke="var(--alert)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>${brick(202, 106, 158, 78, 'var(--screen)', 'var(--ink)')}<text x="374" y="127" font-size="14" font-weight="700" fill="var(--alert)">started 3.0d late</text></svg>`;
};

/** .what = a sample of the roadmap page: its header, its critical path, its chart, its tasktree, each mark in the page's own classes */
const asSampleHtml = ({ logo, at }) => {
  const task = (cls, slug, title, call) =>
    `<details class="lvl-task ${cls}"><summary><span class="caret"></span><div><div class="title"><span class="slug">${slug}</span>${title}</div><div class="calls">${call}</div></div></summary></details>`;
  const leg = (cls, days, slug, text) =>
    `<a class="leg ${cls}" style="--days:${days};--slant:clamp(79px, 45%, calc(100% - 102px))"><code>${slug}</code><span>${text}</span></a><span class="arrow">→</span>`;
  return `<header><div class="wrap"><img class="logo" src="${logo}" alt=""><div><h1>sandpine lesson reminders</h1><p class="lede">every surfer gets a text the day before a lesson</p><p class="stamp"><span class="where"><a>sandpine/svc-lessons</a> › <a>feat/lesson-reminders</a></span><span class="which">v2 · in delivery</span></p></div></div></header>
<div class="course"></div>
<div class="wrap"><h2>the roadmap</h2>
<div class="keys"><div class="line"><span class="name">★ critical path</span>${leg('full', 2, 'M1.1.1B', '⛵ 2d')}${leg('part', 4, 'M1.1.2F', 'day 1.8 of 4')}${leg('', 2, 'M3.1.1B', '2d')}<span class="end">🏁 live day 8, tue jan 5</span></div></div>
${asChartSampleHtml({ at })}
<div class="inv"><details class="lvl-major" open><summary><span class="caret"></span><div><div class="title"><span class="slug">M1</span>reminders</div><div class="sub">a surfer is reminded of a lesson</div></div></summary>
<div class="kids"><details class="lvl-minor" open><summary><span class="caret"></span><div><div class="title"><span class="slug">M1.1</span>a surfer opts in</div></div></summary>
<div class="kids">${task('F crit', 'M1.1.2F', 'reminder opt-in', '<span class="call">a user sees it</span><span class="call crit">★ critical path</span>')}${task('B', 'M1.1.3B', 'a reply frees a slot', '<span class="call">behind the scenes</span>')}</div></details></div></details></div></div>`;
};

/** .what = the page that sets each option side by side, the brand as it is now first, each with the call that takes it */
const asOptionsHtml = ({ template, brand, options, repoRoot }) => {
  // the css of the roadmap page itself; its tints are derived anew within each option
  const css = (/<style>([\s\S]*?)<\/style>/.exec(template) || [])[1];
  if (!css || !css.includes(':root {'))
    throw new Error(
      'the template carries no style; reinstall rhachet-roles-bhuild',
    );
  const now = {
    name: 'now',
    brand: asBrandWhole({ brand }),
    call: 'the brand as it is now',
  };
  const each = [now, ...options];
  const links = [
    ...new Set(each.reduce((acc, one) => [...acc, one.brand.fonts.href], [])),
  ].reduce(
    (acc, href) => `${acc}<link rel="stylesheet" href="${esc(href)}">\n`,
    '',
  );
  const samples = each.reduce((acc, one, at) => {
    const fonts = BRAND_FONTS.reduce(
      (names, key) => [...names, one.brand.fonts[key]],
      [],
    ).join('|');
    const logo = asLogoUri({ brand: one.brand, repoRoot });
    return `${acc}<section class="option" data-fonts="${esc(fonts)}" style="${esc(asBrandCss({ brand: one.brand }))}"><div class="ask"><b>${esc(one.name)}</b><code>${esc(one.call)}</code><span class="unserved"></span></div>${asSampleHtml({ logo, at })}</section>\n`;
  }, '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>roadmap brand options</title>
${links}<style>${css.replace(':root {', ':root, .option {')}
  /* two options a line, so a pair is judged side by side; the brand as it is now takes the first line whole, so it never splits a pair */
  body { background: #fff; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 640px), 1fr)); gap: 0 32px; }
  .option:first-child { grid-column: 1 / -1; }
  .option { min-width: 0;background: var(--paper); color: var(--text); font: 500 17px/1.5 var(--body); border-bottom: 40px solid #fff; }
  .option .ask { display: flex; flex-wrap: wrap; gap: 4px 18px; align-items: baseline; background: #fff; color: #222; font: 500 15px/1.5 system-ui, sans-serif; border: 10px solid #fff; }
  .option .ask b { font-size: 20px; }
  .option .ask code { font-family: ui-monospace, monospace; font-size: 13px; color: #555; user-select: all; }
  .option .ask .unserved { color: #B0382A; font-weight: 700; }
  .option h2 { margin-top: 24px; }
  .option .inv { margin-bottom: 28px; }
</style>
</head>
<body>
${samples}<script type="module">
  // a font no stylesheet serves shows as the system font, and would be judged as itself; so it is named
  for (const option of document.querySelectorAll('.option')) {
    const absent = [];
    for (const family of new Set(option.dataset.fonts.split('|'))) {
      const faces = await document.fonts.load('700 20px "' + family + '"').catch(() => []);
      if (faces.length === 0) absent.push(family);
    }
    if (absent.length) option.querySelector('.unserved').textContent = '🟡 not served, so shown in the system font: ' + absent.join(', ');
  }
</script>
</body>
</html>
`;
};

module.exports = {
  getOptionsAsked,
  getBrandOfOption,
  asTakeCall,
  asOptionsHtml,
};
