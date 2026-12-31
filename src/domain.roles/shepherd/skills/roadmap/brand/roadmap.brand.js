/**
 * .what = the brand of a roadmap page: where a repo keeps it, its defaults, what shape it takes, and the html it becomes
 * .why = roadmap.brand.set writes it and roadmap.render.set reads it; one module, so the two agree on what is valid
 */
const fs = require('fs');
const path = require('path');

/** .what = where a repo keeps its brand, from its root */
const BRAND_AT =
  '.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json';

/** .what = the logo this skill ships, by the name a brand file calls it */
const LOGO_SHIPPED = 'beaver';

/**
 * .what = the whole brand a repo starts from: the first render, or the first set, writes it as the repo's own file
 * .why = the defaults are options in plain view, never values buried in the page
 * .note = each color is named by what it marks, in the order the file and the skills list them
 */
const BRAND_DEFAULT = {
  colors: {
    header: '#E9DAC6',
    ink: '#523A34',
    critipath: '#2F5233',
    alert: '#A9572F',
    screen: '#F0D9B8',
    backend: '#E8E6E1',
    quiet: '#7D6A66',
    paper: '#FCF9F6',
  },
  fonts: {
    head: 'Winky Sans',
    body: 'Nunito Sans',
    mono: 'Fira Code',
    href: 'https://fonts.googleapis.com/css2?family=Winky+Sans:wght@500;600;700&family=Nunito+Sans:wght@400;600;700&family=Fira+Code:wght@400;600&display=swap',
  },
  logo: LOGO_SHIPPED,
};

const BRAND_COLORS = Object.keys(BRAND_DEFAULT.colors);

/** .what = every key a brand's fonts take: each font, then the stylesheet that serves them */
const BRAND_FONT_KEYS = Object.keys(BRAND_DEFAULT.fonts);

/** .what = each font, named by where it is read */
const BRAND_FONTS = BRAND_FONT_KEYS.filter((key) => key !== 'href');

/** .what = the image kinds a logo may take, by extension */
const LOGO_KINDS = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
};

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** .what = the first defect of a logo, as { msg, fix }, or null: the shipped one by name, or an image in the repo */
const getLogoDefect = ({ logo, repoRoot }) => {
  if (logo === LOGO_SHIPPED) return null;
  const kinds = Object.keys(LOGO_KINDS).join(', ');
  if (typeof logo !== 'string' || !LOGO_KINDS[path.extname(logo)])
    return {
      msg: `logo is not an image: ${JSON.stringify(logo)}`,
      fix: `name a ${kinds} file by its path from the repo root, e.g. assets/logo.svg, or ${LOGO_SHIPPED}`,
    };
  const file = path.join(repoRoot, logo);
  if (path.relative(repoRoot, file).startsWith('..'))
    return {
      msg: `logo is outside the repo: ${logo}`,
      fix: 'copy the image into this repo, and name it by its path from the repo root',
    };
  if (!fs.existsSync(file) || !fs.statSync(file).isFile())
    return {
      msg: `logo file not found: ${logo}`,
      fix: 'name it by its path from the repo root, e.g. assets/logo.svg',
    };
  return null;
};

/**
 * .what = the first defect of a brand, as { msg, fix }, or null where it is valid
 * .why = each value is checked against its shape, so none can close the style tag or the link
 */
const getBrandDefect = ({ brand, repoRoot }) => {
  // each level takes known keys alone
  const levels = [
    ['the brand', brand, Object.keys(BRAND_DEFAULT)],
    ['colors', (brand || {}).colors, BRAND_COLORS],
    ['fonts', (brand || {}).fonts, BRAND_FONT_KEYS],
  ];
  for (const [at, given, valid] of levels) {
    if (given === undefined) continue;
    if (!isPlainObject(given))
      return {
        msg: `${at} must be an object`,
        fix: `use the keys ${valid.join(', ')}`,
      };
    const unknown = Object.keys(given).find((key) => !valid.includes(key));
    if (unknown !== undefined)
      return {
        msg: `${at} has an unknown key: ${unknown}`,
        fix: `use one of ${valid.join(', ')}, or drop it`,
      };
  }

  // a color is #rrggbb
  const colors = brand.colors || {};
  const colorBad = Object.keys(colors).find(
    (key) => !/^#[0-9a-fA-F]{6}$/.test(colors[key]),
  );
  if (colorBad)
    return {
      msg: `colors.${colorBad} is not a color: ${JSON.stringify(colors[colorBad])}`,
      fix: 'write it as #rrggbb, e.g. #2B4916',
    };

  // a font is one family name, and its stylesheet is an https link
  const fonts = brand.fonts || {};
  const isFamily = (value) =>
    typeof value === 'string' && /^[A-Za-z0-9 _-]+$/.test(value);
  const fontBad = BRAND_FONTS.find(
    (key) => key in fonts && !isFamily(fonts[key]),
  );
  if (fontBad)
    return {
      msg: `fonts.${fontBad} is not a font family name: ${JSON.stringify(fonts[fontBad])}`,
      fix: 'name one family, with no quotes or commas, e.g. Josefin Sans',
    };
  const isLink = (value) =>
    typeof value === 'string' && /^https:\/\/[^\s"'<>]+$/.test(value);
  if ('href' in fonts && !isLink(fonts.href))
    return {
      msg: `fonts.href is not an https stylesheet: ${JSON.stringify(fonts.href)}`,
      fix: 'link the stylesheet that serves the fonts, e.g. https://fonts.googleapis.com/css2?family=Josefin+Sans',
    };
  return 'logo' in brand
    ? getLogoDefect({ logo: brand.logo, repoRoot })
    : null;
};

/**
 * .what = the brand a repo declares: { brand, defect }, brand null where it declares none
 * .why = the read and the parse are apart, so a read fault is never named as bad json
 */
const getBrandOfRepo = ({ repoRoot }) => {
  const file = path.join(repoRoot, BRAND_AT);
  if (!fs.existsSync(file)) return { brand: null, defect: null };
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (error) {
    const msg = `unreadable (${error.code || error.message})`;
    return { brand: null, defect: { msg, fix: 'check it is a readable file' } };
  }
  let brand;
  try {
    brand = JSON.parse(text);
  } catch (error) {
    const msg = `not json: ${error.message}`;
    const fix = 'repair it, or remove it for the default brand';
    return { brand: null, defect: { msg, fix } };
  }
  return { brand, defect: getBrandDefect({ brand, repoRoot }) };
};

/** .what = write a brand as the repo's own file, each key in one fixed order, so the file diffs clean */
const setBrandOfRepo = ({ repoRoot, brand }) => {
  const asOrdered = (given, keys) =>
    keys
      .filter((key) => key in given)
      .reduce((acc, key) => ({ ...acc, [key]: given[key] }), {});
  const groups = [
    ['colors', BRAND_COLORS],
    ['fonts', BRAND_FONT_KEYS],
  ];
  const ordered = {
    ...groups.reduce((acc, [group, keys]) => {
      const kept = asOrdered(brand[group] || {}, keys);
      return Object.keys(kept).length ? { ...acc, [group]: kept } : acc;
    }, {}),
    ...('logo' in brand ? { logo: brand.logo } : {}),
  };
  const file = path.join(repoRoot, BRAND_AT);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(ordered, null, 2)}\n`);
};

/** .what = a brand made whole: each key it leaves out takes its default */
const asBrandWhole = ({ brand }) => ({
  colors: { ...BRAND_DEFAULT.colors, ...(brand.colors || {}) },
  fonts: { ...BRAND_DEFAULT.fonts, ...(brand.fonts || {}) },
  logo: 'logo' in brand ? brand.logo : BRAND_DEFAULT.logo,
});

/** .what = a brand as the css variables the page reads, on one line */
const asBrandCss = ({ brand }) => {
  const { colors, fonts } = asBrandWhole({ brand });
  return [
    ...BRAND_COLORS.reduce(
      (acc, key) => [...acc, `--${key}: ${colors[key]};`],
      [],
    ),
    ...BRAND_FONTS.reduce(
      (acc, key) => [
        ...acc,
        `--${key}: "${fonts[key]}", var(--system${key === 'mono' ? '-mono' : ''});`,
      ],
      [],
    ),
  ].join(' ');
};

/** .what = the font link and the css of a brand, for the head of the page */
const asBrandHtml = ({ brand }) => {
  const { fonts } = asBrandWhole({ brand });
  return `<link rel="stylesheet" href="${fonts.href.replace(/&/g, '&amp;')}">\n<style>:root { ${asBrandCss({ brand })} }</style>`;
};

/** .what = bytes of an image kind as a data uri */
const asDataUri = ({ kind, bytes }) =>
  `data:${kind};base64,${Buffer.from(bytes).toString('base64')}`;

/**
 * .what = the shipped logo in a frame drawn like a brick: its corner, its edge, in the ink of the brand
 * .why = the beaver's own image is an opaque white square, cut close to its nose and tail
 * .note = 84 units a side, the size the page draws it at, so the corner and the edge match a brick's own
 */
const asShippedLogoUri = ({ ink }) => {
  const file = path.join(__dirname, `roadmap.brand.logo.${LOGO_SHIPPED}.png`);
  const beaver = asDataUri({ kind: 'image/png', bytes: fs.readFileSync(file) });
  const frame = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84"><rect x="1.25" y="1.25" width="81.5" height="81.5" rx="7" fill="#FFFFFF" stroke="${ink}" stroke-width="2.5"/><image x="13" y="13" width="58" height="58" href="${beaver}"/></svg>`;
  return asDataUri({ kind: 'image/svg+xml', bytes: frame });
};

/** .what = the logo of a brand as a data uri, so the page carries it and fetches naught */
const asLogoUri = ({ brand, repoRoot }) => {
  const { logo, colors } = asBrandWhole({ brand });
  if (logo === LOGO_SHIPPED) return asShippedLogoUri({ ink: colors.ink });
  return asDataUri({
    kind: LOGO_KINDS[path.extname(logo)],
    bytes: fs.readFileSync(path.join(repoRoot, logo)),
  });
};

/**
 * .what = the brand as branches of a tree: each key, its value, whether it is the default, and what it was
 *         where it moves
 * .why = roadmap.brand.get shows it and roadmap.brand.set shows the move; one print, so the two read alike
 */
const asBrandBranches = ({ before, after }) => {
  const was = asBrandWhole({ brand: before });
  const now = asBrandWhole({ brand: after });
  const asLine = ({ key, from, into, byDefault }) => {
    const asSaid = (value) =>
      `${value}${value === byDefault ? ' (default)' : ''}`;
    return `${key}: ${asSaid(into)}${from === into ? '' : ` ✨ was ${asSaid(from)}`}`;
  };
  const asBranch = (group, keys) => [
    `   ├─ ${group}`,
    ...keys.reduce(
      (acc, key, i) => [
        ...acc,
        `   │  ${i === keys.length - 1 ? '└─' : '├─'} ${asLine({ key, from: was[group][key], into: now[group][key], byDefault: BRAND_DEFAULT[group][key] })}`,
      ],
      [],
    ),
  ];

  // a font its stylesheet does not serve shows only to a reader who has it
  const isServedByDefault = now.fonts.href === BRAND_DEFAULT.fonts.href;
  const fontUnserved = BRAND_FONTS.find(
    (key) => now.fonts[key] !== BRAND_DEFAULT.fonts[key],
  );
  return [
    ...asBranch('colors', BRAND_COLORS),
    ...asBranch('fonts', BRAND_FONT_KEYS),
    `   ├─ ${asLine({ key: 'logo', from: was.logo, into: now.logo, byDefault: BRAND_DEFAULT.logo })}`,
    ...(isServedByDefault && fontUnserved
      ? [
          `   ├─ 🟡 the default fonts.href does not serve ${now.fonts[fontUnserved]}: a reader who lacks it sees the system font. set --fonts.href to a stylesheet that does`,
        ]
      : []),
  ];
};

module.exports = {
  BRAND_AT,
  BRAND_DEFAULT,
  BRAND_FONTS,
  getBrandDefect,
  getBrandOfRepo,
  setBrandOfRepo,
  asBrandWhole,
  asBrandCss,
  asBrandHtml,
  asLogoUri,
  asBrandBranches,
};
