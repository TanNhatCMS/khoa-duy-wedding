param(
  [string]$SourceFolder = (Join-Path $env:USERPROFILE 'Pictures\Pre Wedding'),
  [string]$DestinationFolder = (Join-Path $env:TEMP 'codex-khoa-duy-renamed')
)

$ErrorActionPreference = 'Stop'
$mapping = Import-Csv -LiteralPath (Join-Path $PSScriptRoot '..\media-map.csv')
$photoFolder = Join-Path $DestinationFolder 'photos'
$videoFolder = Join-Path $DestinationFolder 'video'
New-Item -ItemType Directory -Force -Path $photoFolder, $videoFolder | Out-Null

foreach ($entry in $mapping) {
  Copy-Item -LiteralPath (Join-Path $SourceFolder $entry.original) -Destination (Join-Path $photoFolder $entry.new)
}

$video = Get-ChildItem -LiteralPath $SourceFolder -File -Filter '*.mp4'
if ($video.Count -ne 1) { throw "Expected one MP4; found $($video.Count)." }
Copy-Item -LiteralPath $video[0].FullName -Destination (Join-Path $videoFolder 'phim-cuoi.mp4')

Write-Output "Staged $($mapping.Count) photos and one video in $DestinationFolder"
