#!/usr/bin/env node
/**
 * Release packager for Tìm Đạo mod (Option A: GitHub Raw + version.json + SHA-256).
 * Usage:
 *   node release.mjs
 *   node release.mjs --ghi "Short summary" --khan "Urgent hotfix message"
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { execFileSync, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_URL = 'https://raw.githubusercontent.com/sieudoc1st/tim-dao-vktt/main';
const INCLUDE_FILES = ['main.js', 'mod.yaml', 'CREDITS.md'];

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--ghi' && argv[i + 1]) out.ghi = argv[++i];
    else if (a === '--khan' && argv[i + 1]) out.khan = argv[++i];
  }
  return out;
}

// Standard IEEE 802.3 CRC-32 table
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Build a standard ZIP archive using raw DEFLATE (method 8) compatible with browser DecompressionStream('deflate-raw'). */
function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const compBuf = zlib.deflateRawSync(rawBuf, { level: 9 });
    const method = compBuf.length < rawBuf.length ? 8 : 0;
    const payload = method === 8 ? compBuf : rawBuf;
    const crc = crc32(rawBuf);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(dosTime, 10);
    lh.writeUInt16LE(dosDate, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(payload.length, 18);
    lh.writeUInt32LE(rawBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(dosTime, 12);
    ch.writeUInt16LE(dosDate, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(payload.length, 20);
    ch.writeUInt32LE(rawBuf.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);

    localParts.push(lh, nameBuf, payload);
    centralParts.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function extractReleaseNotes(yamlText, ver) {
  const lines = yamlText.split(/\r?\n/);
  const bullets = [];
  let inSection = false;
  for (const line of lines) {
    if (new RegExp('^\\s*🆕\\s*' + ver.replace(/\./g, '\\.') + '\\s*:').test(line)) {
      inSection = true;
      continue;
    }
    if (inSection && /^\s*🆕\s*\d+\.\d+\.\d+\s*:/.test(line)) break;
    if (inSection && /^\s*·\s+/.test(line)) {
      bullets.push(line.replace(/^\s*·\s+/, '').trim());
    }
  }
  return bullets.slice(0, 6);
}

const TEN_TRINH_DUYET = 'window document navigator location performance localStorage indexedDB crypto console CSS fetch Response URL Blob File Image Node NodeFilter Event MouseEvent PointerEvent MutationObserver IntersectionObserver MessageChannel AbortSignal DecompressionStream TextEncoder TextDecoder structuredClone btoa atob setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback getComputedStyle matchMedia addEventListener innerWidth innerHeight';

function kiemTenLa(tep) {
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'td-lint-'));
  try {
    fs.copyFileSync(tep, path.join(tam, 'main.js'));
    const globals = Object.fromEntries(TEN_TRINH_DUYET.split(' ').map((k) => [k, 'readonly']));
    fs.writeFileSync(path.join(tam, 'eslint.config.mjs'), 'export default ' + JSON.stringify([{ files: ['**/*.js'], linterOptions: { reportUnusedDisableDirectives: 'off' }, languageOptions: { sourceType: 'script', ecmaVersion: 2024, globals }, rules: { 'no-undef': 'error', 'no-const-assign': 'error' } }]));
    execSync('npx --yes eslint@9 main.js', { cwd: tam, stdio: 'inherit' });
  } catch (e) {
    throw new Error('Dừng đóng gói: main.js gọi tên chưa khai báo (xem danh sách ở trên), hoặc không chạy được eslint.');
  } finally { fs.rmSync(tam, { recursive: true, force: true }); }
}

function main() {
  const args = parseArgs(process.argv);
  const mainPath = path.join(__dirname, 'main.js');
  const yamlPath = path.join(__dirname, 'mod.yaml');

  // 1. Verify syntax of main.js
  execFileSync(process.execPath, ['--check', mainPath], { stdio: 'inherit' });

  // 1b. Chặn biến / hàm gọi mà chưa khai báo (lỗi này làm 2.6.0, 2.6.1 chết lúc khởi động; --check không thấy)
  kiemTenLa(mainPath);

  const mainText = fs.readFileSync(mainPath, 'utf8');
  const yamlText = fs.readFileSync(yamlPath, 'utf8');

  const yamlVer = (yamlText.match(/^version:\s*([0-9]+\.[0-9]+\.[0-9]+)\s*$/m) || [])[1];
  const jsVer = (mainText.match(/const VER = '([0-9]+\.[0-9]+\.[0-9]+)'/) || [])[1];
  if (!yamlVer || !jsVer) throw new Error('Không tìm thấy version trong mod.yaml hoặc main.js');
  if (yamlVer !== jsVer) throw new Error(`Lệch phiên bản: mod.yaml=${yamlVer}, main.js=${jsVer}`);

  const entries = [];
  const tep = {};
  for (const rel of INCLUDE_FILES) {
    const abs = path.join(__dirname, rel);
    if (!fs.existsSync(abs)) throw new Error(`Thiếu tệp ${rel}`);
    const data = fs.readFileSync(abs);
    entries.push({ name: rel, data });
    tep[rel] = crypto.createHash('sha256').update(data).digest('base64');
  }

  const moi = extractReleaseNotes(yamlText, yamlVer);
  const ghi = args.ghi || (moi[0] ? moi[0].slice(0, 140) : `Tìm Đạo v${yamlVer}`);
  const manifest = {
    id: 'tim_dao',
    ver: yamlVer,
    ghi,
    moi,
    khan: args.khan || '',
    zip: `${REPO_URL}/tim-dao.zip`,
    tep,
    cai: INCLUDE_FILES,
    updatedAt: new Date().toISOString(),
  };

  const zipBuf = buildZip(entries);
  const outZip = path.join(__dirname, 'tim-dao.zip');
  const outManifest = path.join(__dirname, 'version.json');
  const parentZip = path.join(path.dirname(__dirname), `Tìm Đạo v${yamlVer}.zip`);

  fs.writeFileSync(outZip, zipBuf);
  fs.writeFileSync(outManifest, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(parentZip, zipBuf);

  console.log(`✅ Đã đóng gói Tìm Đạo v${yamlVer}:`);
  console.log(`   • ${outZip} (${(zipBuf.length / 1024).toFixed(1)} KB)`);
  console.log(`   • ${outManifest}`);
  console.log(`   • ${parentZip}`);
  console.log('\nBước tiếp theo để phát hành cập nhật cho người chơi:');
  console.log(`   git add -A; git commit -m "Release v${yamlVer}"; git push`);
}

main();
