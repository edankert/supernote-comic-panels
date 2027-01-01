#!/usr/bin/env node
/**
 * Makes the title picture for InkHub, docs/images/1-title-picture.png (1100 x 1100, black, white and grey), which the
 * README opens with too. Every page and figure in it is drawn here; it holds nobody's own drawing (TASK-0178).
 * A headless Chrome draws it on a canvas, as in make-icons.js. CHROME names another browser, CHROME_PROFILE its user data
 * folder. The text is set in Helvetica, so the picture is the same only on a computer that has that font.
 */
'use strict';
/* global Buffer */
const {execFileSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const OUT = path.join(__dirname, '..', 'docs/images/1-title-picture.png');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Runs in the browser: it must not use anything from outside its own body. */
function paint() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1100;
  const c = canvas.getContext('2d');
  const font = (size, bold) => (c.font = (bold ? 'bold ' : '') + size + 'px Helvetica, Arial, sans-serif');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1100, 1100);

  const text = (words, x, y, size, bold, colour) => {
    font(size, bold);
    c.fillStyle = colour || '#000';
    c.textAlign = 'center';
    c.fillText(words, x, y);
  };
  text('Comic Panels', 550, 118, 104, true);
  text('A Supernote plugin that draws comic panels in a note', 550, 178, 36, false, '#444');

  const outline = points => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  };
  const line = (points, width, colour) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineWidth = width || 3.5;
    c.strokeStyle = colour || '#000';
    c.stroke();
  };
  const circle = (x, y, r, fill) => {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = fill || '#fff';
    c.fill();
    c.lineWidth = 3.5;
    c.strokeStyle = '#000';
    c.stroke();
  };
  /** A panel: the drawing is cut off at its outline, and the border goes over it. */
  const panel = (points, draw) => {
    c.save();
    outline(points);
    c.clip();
    if (draw) {
      draw();
    }
    c.restore();
    outline(points);
    c.lineWidth = 6;
    c.strokeStyle = '#000';
    c.stroke();
  };
  /** A page of 310 by 420 with its left upper corner at x, y. */
  const page = (x, y, draw) => {
    c.save();
    c.translate(x, y);
    c.lineJoin = 'miter';
    c.lineCap = 'round';
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 310, 420);
    c.lineWidth = 2;
    c.strokeStyle = '#999';
    c.strokeRect(0, 0, 310, 420);
    draw();
    c.restore();
  };
  const bubble = (x, y, rx, ry, tail) => {
    line(tail, 3.5);
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fillStyle = '#fff';
    c.fill();
    c.lineWidth = 3.5;
    c.stroke();
    [-7, 7].forEach((dy, i) => line([[x - rx * 0.55, y + dy], [x + rx * (i ? 0.25 : 0.55), y + dy]], 3.5));
  };
  const face = (x, y, r) => {
    circle(x, y, r);
    c.fillStyle = '#000';
    [-0.34, 0.34].forEach(dx => {
      c.beginPath();
      c.arc(x + dx * r, y - 0.15 * r, r * 0.09, 0, 2 * Math.PI);
      c.fill();
    });
    c.beginPath();
    c.arc(x, y + 0.12 * r, 0.42 * r, 0.2 * Math.PI, 0.8 * Math.PI);
    c.stroke();
  };

  // Page 1: a wide panel over two, and a wide one.
  page(52, 222, () => {
    panel([[16, 16], [294, 16], [294, 156], [16, 156]], () => {
      circle(232, 62, 25);
      c.fillStyle = '#bbb';
      outline([[0, 156], [96, 72], [170, 156]]);
      c.fill();
      line([[0, 156], [96, 72], [170, 156]]);
      line([[128, 118], [196, 92], [310, 156]]);
    });
    panel([[16, 170], [148, 170], [148, 290], [16, 290]], () => {
      face(82, 232, 40);
    });
    panel([[162, 170], [294, 170], [294, 290], [162, 290]], () => {
      bubble(228, 218, 48, 29, [[214, 240], [200, 272], [236, 244]]);
    });
    panel([[16, 304], [294, 304], [294, 404], [16, 404]], () => {
      line([[16, 378], [294, 378]]);
      [[52, 40], [112, 62], [186, 30], [240, 52]].forEach(([x, h]) => {
        c.fillStyle = '#bbb';
        c.fillRect(x, 378 - h, 34, h);
        c.strokeStyle = '#000';
        c.lineWidth = 3.5;
        c.strokeRect(x, 378 - h, 34, h);
      });
    });
  });

  // Page 2: slanted panels, with gaps of one width.
  page(395, 222, () => {
    panel([[16, 16], [294, 16], [294, 112], [16, 172]], () => {
      face(98, 88, 40);
      bubble(214, 64, 56, 28, [[176, 74], [140, 98], [190, 86]]);
    });
    panel([[16, 186.3], [294, 126.3], [294, 262], [16, 262]], () => {
      for (let i = 0; i < 5; i++) {
        line([[16, 196 + i * 13], [76 + ((i * 47) % 80), 196 + i * 13]], 3.5);
      }
      circle(220, 214, 30, '#bbb');
    });
    panel([[16, 276], [176, 276], [132, 404], [16, 404]], () => {
      for (let i = -8; i < 16; i++) {
        line([[i * 18, 404], [i * 18 + 66, 276]], 2, '#999');
      }
      face(76, 350, 34);
    });
    panel([[190.8, 276], [294, 276], [294, 404], [146.8, 404]], () => {
      const star = [];
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI) / 10;
        const r = i % 2 ? 22 : 48;
        star.push([230 + r * Math.cos(a), 340 + r * Math.sin(a)]);
      }
      line(star.concat([star[0]]));
    });
  });

  // Page 3: a panel being changed, as on the plugin's picture of the page: selected, with a line and its grips.
  page(738, 222, () => {
    panel([[16, 16], [148, 16], [148, 196], [16, 196]], () => {
      line([[82, 92], [82, 152]]);
      line([[58, 196], [82, 152], [106, 196]]);
      line([[52, 128], [82, 106], [112, 128]]);
      face(82, 68, 25);
    });
    panel([[162, 16], [294, 16], [294, 196], [162, 196]], () => {
      circle(228, 74, 30, '#bbb');
      line([[162, 160], [210, 130], [250, 164], [294, 138]]);
    });
    panel([[16, 210], [294, 210], [294, 404], [16, 404]], () => {
      c.fillStyle = '#ccc';
      c.fillRect(16, 210, 278, 194);
    });
    c.setLineDash([12, 9]);
    line([[16, 330], [294, 284]], 5);
    c.setLineDash([]);
    [[30, 327.7], [155, 307], [280, 286.3]].forEach(([x, y]) => circle(x, y, 13));
  });

  const facts = [
    '42 page layouts for an upright note, 36 for landscape',
    'Panels can be split, merged, moved and slanted',
    'Borders in ten widths: black, dark grey or light grey',
    'Panels are drawn on a layer or in the page template',
    'A picture of the page shows each change before Draw',
  ];
  c.textAlign = 'left';
  facts.forEach((fact, i) => {
    const y = 722 + i * 76;
    c.fillStyle = '#000';
    c.beginPath();
    c.arc(66, y - 12, 8, 0, 2 * Math.PI);
    c.fill();
    font(36, false);
    c.fillText(fact, 94, y);
    const right = 94 + c.measureText(fact).width;
    if (right > 1060) {
      throw new Error('a line is too long: ' + fact + ' ends at ' + Math.round(right));
    }
  });
  return canvas.toDataURL('image/png').split(',')[1];
}

function main() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'title-'));
  const page = path.join(work, 'page.html');
  fs.writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><pre id="out"></pre><script>
try {
  document.getElementById('out').textContent = 'PNG ' + (${paint.toString()})() + ' END';
} catch (error) {
  document.getElementById('out').textContent = 'FAILED ' + error.message + ' END';
}
</script>`,
  );
  const profile = process.env.CHROME_PROFILE || path.join(work, 'profile');
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile, '--virtual-time-budget=10000', '--dump-dom', 'file://' + page], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 120000,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  fs.rmSync(work, {recursive: true, force: true});
  const made = dom.match(/<pre id="out">(PNG|FAILED) ([^<]*) END<\/pre>/);
  if (!made || made[1] !== 'PNG') {
    throw new Error('Chrome did not draw the picture: ' + (made ? made[2] : 'no answer'));
  }
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, Buffer.from(made[2], 'base64'));
  console.log('wrote ' + OUT);
}

main();
