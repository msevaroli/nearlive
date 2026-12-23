# Has Mozilla sign the extension as an unlisted (private) version and saves the .xpi in dist\. Nothing is
# published. Raise "version" in extension\manifest.json first: Mozilla takes each version once.
# Needs an API key from https://addons.mozilla.org/developers/addon/api/key/ in
# %USERPROFILE%\.amo-api-key.json: { "issuer": "user:...", "secret": "..." }
param([int]$WaitMinutes = 9)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$cred = Get-Content (Join-Path $env:USERPROFILE '.amo-api-key.json') -Raw | ConvertFrom-Json
$env:WEB_EXT_API_KEY = $cred.issuer
$env:WEB_EXT_API_SECRET = $cred.secret
try {
  & npx --yes web-ext@10.8.0 sign --channel unlisted --source-dir (Join-Path $root 'extension') --artifacts-dir (Join-Path $root 'dist') --approval-timeout ($WaitMinutes * 60000)
  exit $LASTEXITCODE
} finally {
  Remove-Item Env:WEB_EXT_API_KEY, Env:WEB_EXT_API_SECRET -ErrorAction SilentlyContinue
}
