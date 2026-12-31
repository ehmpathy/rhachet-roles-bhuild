/**
 * .what = the brand of a roadmap page: where a repo keeps it, what shape it takes, and the css it becomes
 * .why = roadmap.brand.set writes it and roadmap.render reads it; one module, so the two agree on what is valid
 */
const fs = require('fs');
const path = require('path');

/** .what = where a repo keeps its brand, from its root */
const BRAND_AT =
  '.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json';

/** .what = each color, named by what it marks, in the order the template declares them */
const BRAND_COLORS = ['ink', 'alert', 'screen', 'backend', 'quiet', 'paper'];

/** .what = each font, named by where it is read */
const BRAND_FONTS = ['head', 'body', 'mono'];

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * .what = the first defect of a brand, as { msg, fix }, or null where it is valid
 * .why = each value is checked against its shape, so none can close the style tag or the link
 */
const getBrandDefect = ({ brand }) => {
  // each level takes known keys alone
  const levels = [
    ['the brand', brand, ['colors', 'fonts']],
    ['colors', (brand || {}).colors, BRAND_COLORS],
    ['fonts', (brand || {}).fonts, [...BRAND_FONTS, 'href']],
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
      fix: 'write it as #rrggbb, e.g. #1B4965',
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
      fix: 'name one family, with no quotes or commas, e.g. Nunito Sans',
    };
  const isLink = (value) =>
    typeof value === 'string' && /^https:\/\/[^\s"'<>]+$/.test(value);
  if ('href' in fonts && !isLink(fonts.href))
    return {
      msg: `fonts.href is not an https stylesheet: ${JSON.stringify(fonts.href)}`,
      fix: 'link the stylesheet that serves the fonts, e.g. https://fonts.googleapis.com/css2?family=Nunito+Sans',
    };
  return null;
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
    const msg = `is unreadable (${error.code || error.message})`;
    return { brand: null, defect: { msg, fix: 'check it is a readable file' } };
  }
  let brand;
  try {
    brand = JSON.parse(text);
  } catch (error) {
    const msg = `is not json: ${error.message}`;
    const fix = 'repair it, or remove it to use the defaults';
    return { brand: null, defect: { msg, fix } };
  }
  return { brand, defect: getBrandDefect({ brand }) };
};

/** .what = the css and the font link of a valid brand, as an override of the template's defaults */
const asBrandHtml = ({ brand }) => {
  const colors = brand.colors || {};
  const fonts = brand.fonts || {};
  const lines = [
    ...BRAND_COLORS.filter((key) => key in colors).reduce(
      (acc, key) => [...acc, `--${key}: ${colors[key]};`],
      [],
    ),
    ...BRAND_FONTS.filter((key) => key in fonts).reduce(
      (acc, key) => [
        ...acc,
        `--${key}: "${fonts[key]}", var(--system${key === 'mono' ? '-mono' : ''});`,
      ],
      [],
    ),
  ];
  const link =
    'href' in fonts
      ? `<link rel="stylesheet" href="${fonts.href.replace(/&/g, '&amp;')}">\n`
      : '';
  return `${link}<style>:root { ${lines.join(' ')} }</style>`;
};

/** .what = the default color of each key, read from the template, which alone declares them */
const getBrandColorDefaults = ({ template }) =>
  BRAND_COLORS.reduce((acc, key) => {
    const found = template.match(new RegExp(`--${key}: (#[0-9a-fA-F]{6});`));
    return { ...acc, [key]: found ? found[1] : null };
  }, {});

module.exports = {
  BRAND_AT,
  BRAND_COLORS,
  BRAND_FONTS,
  getBrandDefect,
  getBrandOfRepo,
  asBrandHtml,
  getBrandColorDefaults,
};
