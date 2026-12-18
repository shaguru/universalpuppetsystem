param([Parameter(Mandatory=$true)][string]$PortableFolder)
$ErrorActionPreference = 'Stop'
$donor = (Resolve-Path -LiteralPath $PortableFolder).Path
if ($donor -eq $PSScriptRoot) { throw 'Use a separate extracted Windows release as the donor.' }
function Copy-StudioTree([string]$Relative) {
    $from = Join-Path $donor $Relative
    if (!(Test-Path -LiteralPath $from -PathType Container)) { throw "Missing $from" }
    robocopy $from (Join-Path $PSScriptRoot $Relative) /E /MT:8 /R:1 /W:1 /NP /NFL /NDL /NJH /NJS /XJ /XD temp __pycache__ .git /XF *.pyc | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Could not copy $Relative" }
}
Push-Location $PSScriptRoot
try {
    $catalog = Get-Content .\puppets\catalog.json -Encoding UTF8 -Raw | ConvertFrom-Json
    foreach ($actor in $catalog.characters) {
        if ($actor.slug -notmatch '^[A-Za-z0-9_-]+$') { throw 'Invalid character ID' }
        Copy-StudioTree "puppets\$($actor.slug)"
    }
    Copy-StudioTree 'studio\web\backdrops\MyLittleAsians'
    Copy-StudioTree 'studio\web\backdrops\VanTich'
    Copy-StudioTree 'runtime'
    cargo build --release --locked --manifest-path studio\Cargo.toml --target-dir studio\target
    if ($LASTEXITCODE -ne 0) { throw 'Studio compilation failed' }
    & "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /out:PuppetStudio.exe .\studio\Launcher.cs
    if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed' }
} finally { Pop-Location }
