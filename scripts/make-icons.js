#!/usr/bin/env node
/**
 * Makes the pictures of the icons in assets/icons from the shapes of docs/reference/assets/2026-12-29-toolbar-icons-drawing-2.json
 * (TASK-0171), with a headless Chrome: PNG, see-through, black ink only; the screen gives them their colour with tintColor.
 * One set for each number of pixels to a unit that a Supernote has, so no picture is scaled on the screen.
 * Run `node scripts/make-icons.js` after the shapes change. CHROME names another browser, CHROME_PROFILE its user data folder.
 */
'use strict';
/* global Buffer */
const {execFileSync} = require('child_process');
const {createHash} = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SHAPES = path.join(ROOT, 'docs/reference/assets/2026-12-29-toolbar-icons-drawing-2.json');
const OUT = path.join(ROOT, 'assets/icons');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Pixels to a unit: the Manta and the Nomad (300 dpi), and the A5 X (226 dpi). The number is in the file name. */
const SETS = [
  {dpi: 300, ratio: 1.875},
  {dpi: 226, ratio: 1.4125},
];
/** The sides of the squares the shapes are drawn in, in units, and the thickness of their lines. */
const ICON = {units: 41, line: 3};
const ARROW = {units: 18, line: 1.9};

/** An SVG of whole pixels with the shapes in its middle, at exactly `ratio` pixels to a unit. */
function svg(square, ratio, body) {
  const px = Math.ceil(square.units * ratio);
  const side = px / ratio;
  const from = -(side - square.units) / 2;
  return {
    px,
    text: `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${from} ${from} ${side} ${side}" color="#000" fill="none" stroke="#000" stroke-width="${square.line}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`,
  };
}

/** The ink of an icon: no grey areas, and what is marked BG cut out of what is drawn before it. */
function ink(shape) {
  const body = shape.replace(/fill="GREY"/g, 'fill="none"');
  const cut = body.match(/<path [^>]*stroke="BG"[^>]*\/>/);
  if (!cut) {
    return body;
  }
  const before = body.slice(0, cut.index);
  const after = body.slice(cut.index + cut[0].length);
  const mask = '<mask id="cut" maskUnits="userSpaceOnUse" x="-1" y="-1" width="43" height="43"><rect x="-1" y="-1" width="43" height="43" fill="#fff" stroke="none"/>' + cut[0].replace('stroke="BG"', 'stroke="#000"') + '</mask>';
  return mask + '<g mask="url(#cut)">' + before + '</g>' + after;
}

/** The grey areas of an icon, as black to be tinted, or nothing. */
function greys(shape) {
  return (shape.match(/<rect [^>]*fill="GREY"[^>]*\/>/g) || []).map(r => r.replace('fill="GREY"', 'fill="#000" stroke="none"')).join('');
}

function main() {
  const text = fs.readFileSync(SHAPES);
  const {icons, arrow} = JSON.parse(text.toString('utf8'));
  const pictures = [];
  for (const {dpi, ratio} of SETS) {
    for (const [name, shape] of Object.entries(icons)) {
      pictures.push({file: name.toLowerCase() + '_' + dpi, ...svg(ICON, ratio, ink(shape))});
      if (greys(shape)) {
        pictures.push({file: name.toLowerCase() + '_grey_' + dpi, ...svg(ICON, ratio, greys(shape))});
      }
    }
    pictures.push({file: 'arrow_' + dpi, ...svg(ARROW, ratio, arrow)});
  }
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
  const page = path.join(work, 'page.html');
  fs.writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><pre id="out"></pre><script>
const all = ${JSON.stringify(pictures).replace(/</g, '\\u003c')};
(async () => {
  const lines = [];
  for (const p of all) {
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(p.text);
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = p.px;
    canvas.getContext('2d').drawImage(image, 0, 0);
    lines.push(p.file + ' ' + canvas.toDataURL('image/png').split(',')[1]);
  }
  document.getElementById('out').textContent = lines.join('\\n') + '\\nEND';
})();
</script>`,
  );
  const profile = process.env.CHROME_PROFILE || path.join(work, 'profile');
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile, '--virtual-time-budget=10000', '--dump-dom', 'file://' + page], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 120000,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const made = dom.slice(dom.indexOf('<pre id="out">') + 14, dom.indexOf('\nEND</pre>')).split('\n');
  if (made.length !== pictures.length) {
    throw new Error('Chrome drew ' + made.length + ' of ' + pictures.length + ' pictures');
  }
  fs.mkdirSync(OUT, {recursive: true});
  for (const line of made) {
    const [file, data] = line.split(' ');
    fs.writeFileSync(path.join(OUT, file + '.png'), Buffer.from(data, 'base64'));
  }
  fs.writeFileSync(path.join(OUT, 'made-from.json'), JSON.stringify({sha256: createHash('sha256').update(text).digest('hex')}) + '\n');
  fs.rmSync(work, {recursive: true, force: true});
  console.log(made.length + ' pictures in ' + OUT);
}

main();
