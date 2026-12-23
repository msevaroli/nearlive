# Sends the version in extension\manifest.json to Mozilla and saves the signed .xpi in dist\. Mozilla takes each
# version once, so raise the number first.
#   scripts\sign.ps1                       a private (unlisted) version: nothing is published
#   scripts\sign.ps1 -Listed -Notes "..."  the public listing on addons.mozilla.org, with store\amo-metadata.json
# "Approval: timeout exceeded" means the upload worked and Mozilla is still reviewing it: don't send it again.
# Needs an API key from https://addons.mozilla.org/developers/addon/api/key/ in
# %USERPROFILE%\.amo-api-key.json: { "issuer": "user:...", "secret": "..." }
param([switch]$Listed, [string]$Notes, [int]$WaitMinutes = 9)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $root 'dist'
$channel = @('--channel', 'unlisted')
if ($Listed) {
  if (-not $Notes) { throw 'Pass -Notes: what is new in this version, for the people who use it.' }
  $meta = [IO.File]::ReadAllText((Join-Path $root 'store\amo-metadata.json')) | ConvertFrom-Json
  $meta.version | Add-Member -NotePropertyName release_notes -NotePropertyValue ([pscustomobject]@{ 'en-US' = $Notes }) -Force
  New-Item -ItemType Directory -Force $dist | Out-Null
  $metaPath = Join-Path $dist 'amo-metadata.json'
  [IO.File]::WriteAllText($metaPath, ($meta | ConvertTo-Json -Depth 8), (New-Object System.Text.UTF8Encoding $false))
  $channel = @('--channel', 'listed', '--amo-metadata', $metaPath)
}
$cred = Get-Content (Join-Path $env:USERPROFILE '.amo-api-key.json') -Raw | ConvertFrom-Json
$env:WEB_EXT_API_KEY = $cred.issuer
$env:WEB_EXT_API_SECRET = $cred.secret
try {
  & npx --yes web-ext@10.8.0 sign --source-dir (Join-Path $root 'extension') --artifacts-dir $dist @channel --approval-timeout ($WaitMinutes * 60000)
  exit $LASTEXITCODE
} finally {
  Remove-Item Env:WEB_EXT_API_KEY, Env:WEB_EXT_API_SECRET -ErrorAction SilentlyContinue
}
