import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, mkdtempSync, renameSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

// Set candidateHash to null and update the archive pins when switching to release assets.
const candidateHash = '7b5ae7c3be0d2ab2d4a554130a722fbc878240cfea15413941f6bb0e3ee656e9';
const version = '1.4.1';
const tgzHash = '152c6b7302907eb5767b11a0b4ef7f0426e0f95964a6b987c3c4dd3ad881aa0e';
const vsixHash = 'c133374456065118f76ceafa42a804f85e2a94c1aed5b2b85a2ab2c2e90a6988';
const sha = data => createHash('sha256').update(data).digest('hex');
const root = fileURLToPath(new URL('../', import.meta.url));
const url = 'https://github.com/polang233/kiro-language-pack/releases/download/v' + version +
  '/polang233-kiro-language-pack-' + version + '.tgz';

async function download() {
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw Error('GitHub Release HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

const vendor = path.join(root, 'vendor');
if (candidateHash && !process.argv[2]) {
  // An unpublished build is available in the checkout, but has no GitHub asset yet.
  const hash = createHash('sha256');
  const files = readdirSync(vendor, { recursive: true })
    .filter(file => statSync(path.join(vendor, file)).isFile())
    .map(file => file.split(path.sep).join('/')).sort();
  for (const file of files) hash.update(file + '\0').update(sha(readFileSync(path.join(vendor, file))));
  if (hash.digest('hex') !== candidateHash) throw Error('内置语言包校验失败，请检查 vendor 文件。');
  console.log('已校验内置候选版 Kiro Language Pack ' + version);
  process.exit(0);
}
const input = process.argv[2] === '--local'
  ? path.resolve(root, '../Kiro/dist/polang233-kiro-language-pack-' + version + '.tgz')
  : process.argv[2];
const bytes = input ? readFileSync(input) : await download();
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
const previous = path.join(temp, 'previous');
if (existsSync(vendor)) renameSync(vendor, previous);
try { renameSync(from, vendor); }
catch (error) {
  if (existsSync(previous)) renameSync(previous, vendor);
  throw error;
}
console.log('已验证并载入 Kiro Language Pack ' + version);
