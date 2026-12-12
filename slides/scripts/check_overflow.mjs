import { spawnSync } from 'node:child_process';
import { readFile, writeFile, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DIST = join(ROOT, 'dist');
const ENTRY = join(DIST, 'coffee', 'index.html');
const PROBE = join(DIST, 'coffee', '__probe.html');
const VIEWPORT = { width: 1920, height: 1080 };
const TOLERANCE = 1.5;

const PROBE_SCRIPT = `
  window.addEventListener('load', () => {
  const out = [];
  const seen = new Set();
  const label = (el) => el.tagName.toLowerCase() + (el.getAttribute('class') ? '.' + el.getAttribute('class').trim().split(/\\s+/).join('.') : '');
  document.querySelectorAll('section.s').forEach((section, index) => {
    const frame = section.getBoundingClientRect();
    section.querySelectorAll('*').forEach((el) => {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return;
      const spill = box.right > frame.right + ${TOLERANCE}
        || box.bottom > frame.bottom + ${TOLERANCE}
        || box.left < frame.left - ${TOLERANCE}
        || box.top < frame.top - ${TOLERANCE};
      if (spill) out.push({ slide: index + 1, kind: 'overflow', el: label(el) });
      if (el.ownerSVGElement) return;
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).display !== 'inline') {
        const key = 'wrap:' + index + ':' + label(el);
        if (!seen.has(key)) { seen.add(key); out.push({ slide: index + 1, kind: 'wrap', el: label(el) }); }
      }
    });
  });
  document.title = 'RESULT:' + JSON.stringify({ slides: document.querySelectorAll('section.s').length, out });
  });
`;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'google-chrome',
  'chrome',
  'chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].filter(Boolean);

function resolveChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    const probe = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (probe.status === 0) return candidate;
  }
  throw new Error('no chrome binary found: set CHROME_PATH');
}

function pointAssetsAtDisk(html) {
  const base = pathToFileURL(DIST).href.replace(/\/$/, '');
  return html.replace(/(href|src)="\//g, `$1="${base}/`);
}

function scrapeDom(binary) {
  const result = spawnSync(
    binary,
    [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${join(tmpdir(), `deck-check-${process.pid}`)}`,
      '--force-device-scale-factor=1',
      `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
      '--virtual-time-budget=8000',
      '--dump-dom',
      pathToFileURL(PROBE).href,
    ],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 90_000 },
  );

  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`chrome failed: ${result.stderr?.slice(0, 400)}`);

  const match = result.stdout.match(/RESULT:(\{.*?\}<\/title>)/s);
  if (!match) throw new Error('probe did not report: no RESULT block in dumped DOM');
  const parsed = JSON.parse(match[1].replace(/<\/title>$/, '').replace(/&quot;/g, '"'));
  return { slides: parsed.slides, findings: parsed.out };
}

async function main() {
  const html = await readFile(ENTRY, 'utf8');
  const probe = pointAssetsAtDisk(html).replace('</head>', `<script>${PROBE_SCRIPT}</script></head>`);
  await writeFile(PROBE, probe);

  try {
    const { slides, findings } = scrapeDom(resolveChrome());
    const overflow = findings.filter((f) => f.kind === 'overflow');
    const wrap = findings.filter((f) => f.kind === 'wrap');

    if (slides === 0) {
      console.error('no section.s found: is dist/coffee/index.html built?');
      process.exitCode = 1;
      return;
    }

    console.log(`slides: ${slides}`);

    if (overflow.length === 0 && wrap.length === 0) {
      console.log('overflow none');
      console.log('code wrap: none');
      return;
    }

    console.error(`overflow: ${overflow.length}`);
    for (const finding of overflow) console.error(`  slide ${finding.slide} ${finding.el}`);
    console.error(`code wrap: ${wrap.length}`);
    for (const finding of wrap) console.error(`  slide ${finding.slide} ${finding.el}`);
    process.exitCode = 1;
  } finally {
    await rm(PROBE, { force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});