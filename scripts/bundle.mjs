import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync, mkdtempSync, renameSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

// Use the exact release files for both a GitHub checkout and the downloadable ZIP.
const version = '1.4.0';
const tgzHash = '00a4b124b5c8174548563f980fc55246483ff687724abbae4edb14b6d46d2b42';
const vsixHash = 'e219699fa84cedfbb95226cfbd38651b3bd43b80c1cea75f65b266fda2e1ce1f';
const sha = data => createHash('sha256').update(data).digest('hex');
const root = fileURLToPath(new URL('../', import.meta.url));
const url = 'https://github.com/polang233/kiro-language-pack/releases/download/v' + version +
  '/polang233-kiro-language-pack-' + version + '.tgz';

async function download() {
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw Error('GitHub Release HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

const bytes = process.argv[2] ? readFileSync(process.argv[2]) : await download();
if (sha(bytes) !== tgzHash) throw Error('语言包校验失败');
const local = path.join(root, '.local');
mkdirSync(local, { recursive: true });
const temp = mkdtempSync(path.join(local, 'release-'));
const tarball = path.join(temp, 'release.tgz');
writeFileSync(tarball, bytes);
execFileSync('tar', ['-xzf', tarball, '-C', temp], { windowsHide: true });
const from = path.join(temp, 'package');
const actual = JSON.parse(readFileSync(path.join(from, 'package.json'), 'utf8'));
if (actual.name !== '@polang233/kiro-language-pack' || actual.version !== version ||
    sha(readFileSync(path.join(from, 'assets', 'language-pack.vsix'))) !== vsixHash) {
  throw Error('语言包版本或 VSIX 校验失败');
}
const vendor = path.join(root, 'vendor');
const previous = path.join(temp, 'previous');
if (existsSync(vendor)) renameSync(vendor, previous);
try { renameSync(from, vendor); }
catch (error) {
  if (existsSync(previous)) renameSync(previous, vendor);
  throw error;
}
console.log('已验证并载入 Kiro Language Pack ' + version);
