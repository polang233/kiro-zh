$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$metadata = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$dist = New-Item -ItemType Directory -Force -Path (Join-Path $root 'dist')
$archive = Join-Path $dist.FullName ($metadata.name + "-" + $metadata.version + ".zip")
$files = @('page','docs','vendor','service.mjs','plugin.mjs','package.json','LICENSE','README.md') |
    ForEach-Object { Join-Path $root $_ }
if (-not (Test-Path -LiteralPath (Join-Path $root 'vendor/assets/language-pack.vsix'))) {
    throw 'Run node scripts/bundle.mjs first.'
}
Compress-Archive -LiteralPath $files -DestinationPath $archive -Force
Get-FileHash -LiteralPath $archive -Algorithm SHA256
