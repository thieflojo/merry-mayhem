// Run with Node. Pass the future site URL to generate Iframely discovery tags.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const args = process.argv.slice(2);
const omitAudio = args.includes('--omit-reference-audio');
const settingsArg = args.find(arg => arg.startsWith('--settings-dir='));
const settingsDir = settingsArg && settingsArg.slice('--settings-dir='.length);
const siteAddress = args.find(arg => !arg.startsWith('--'));
const site = siteAddress ? new URL(siteAddress.replace(/\/?$/, '/')) : null;
if (site && (site.protocol !== 'https:' || site.search || site.hash || site.username || site.password)) {
  throw new Error('Supply the HTTPS base URL for your published widget site.');
}

const output = path.join(__dirname, 'embed-release');
const roundPresets = require('./round-presets.json');
const branding = '<link rel="stylesheet" href="../branding/deck.css">';
const brandingCss = fs.readFileSync(path.join(__dirname, 'branding/deck.css'), 'utf8');
const brandingHash = crypto.createHash('sha256').update(brandingCss).digest('hex').slice(0, 12);
const embedBranding = site
  ? `<link rel="stylesheet" href="../../branding/deck.css?v=${brandingHash}">`
  : '<style>\n' + brandingCss + '</style>';
function writeWidget(widget, html, aspect = '960/540', defaults = roundPresets[widget]) {
  let config = defaults;
  if (settingsDir && widget !== 'scoreboard') {
    const settingsPath = path.join(settingsDir, widget + '.json');
    if (fs.existsSync(settingsPath)) {
      const overrides = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
      if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
        throw new Error('Invalid timer settings in ' + settingsPath);
      }
      config = { ...config, ...overrides };
    }
  }
  if (config) {
    const json = JSON.stringify(config).replace(/</g, '\\u003c');
    html = html.replace('</head>', () => `  <script id="published-settings" type="application/json">${json}</script>\n</head>`);
  }
  const widgetDirectory = path.join(output, widget);
  fs.mkdirSync(widgetDirectory, { recursive: true });
  fs.writeFileSync(path.join(widgetDirectory, 'widget.html'), html);
  if (site) {
    const frame = new URL(`${widget}/widget.html`, site).href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    const discovery = `<link rel="iframely app" href="${frame}" type="text/html" media="(aspect-ratio: ${aspect})" />`;
    html = html.replace('</head>', `  ${discovery}\n</head>`);
  }
  fs.writeFileSync(path.join(widgetDirectory, 'index.html'), html);
}

for (const widget of ['countdown-timer', 'scoreboard']) {
  const source = path.join(__dirname, widget);
  let html = fs.readFileSync(path.join(source, 'index.html'), 'utf8');
  html = html.replace(branding, () => embedBranding);
  if (widget === 'countdown-timer') {
    for (const letter of ['a', 'b']) {
      const file = `audio/merry-mayhem-sound-${letter}.mp3`;
      if (omitAudio) {
        const label = letter.toUpperCase();
        html = html.replaceAll(`<option value="reference${label}">Merry Mayhem sound ${label}</option>`, '');
        html = html.replace(`'${file}'`, "''");
      } else {
        const sound = fs.readFileSync(path.join(source, file)).toString('base64');
        html = html.replace(`'${file}'`, `'data:audio/mpeg;base64,${sound}'`);
      }
    }
  }
  writeWidget(widget, html);
  if (widget === 'countdown-timer') {
    for (let round = 1; round <= 4; round++) {
      const name = `round-${round}`;
      writeWidget(name, html.replace('<body>', `<body data-round="${round}">`));
      const portrait = html.replace('<body>', `<body data-round="${round}" data-portrait>`);
      writeWidget(`${name}-portrait`, portrait, '600/720', { ...roundPresets[name], showRules:false });
    }
  }
}
