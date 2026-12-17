param(
  [string]$BucketName = 'khoa-duy-wedding-media',
  [string]$SourceFolder = (Join-Path $env:USERPROFILE 'Pictures\Pre Wedding')
)

$ErrorActionPreference = 'Stop'
$wrangler = Join-Path $PSScriptRoot '..\node_modules\.bin\wrangler.cmd'
$wrangler = [System.IO.Path]::GetFullPath($wrangler)

if (-not (Test-Path -LiteralPath $wrangler -PathType Leaf)) {
  throw 'Wrangler is not installed. Run npm install in the project folder first.'
}
if (-not (Test-Path -LiteralPath $SourceFolder -PathType Container)) {
  throw "Media folder not found: $SourceFolder"
}

$photos = Get-ChildItem -LiteralPath $SourceFolder -File |
  Where-Object { $_.Extension -match '^\.(jpg|jpeg)$' } |
  Sort-Object Name
$mediaMap = Import-Csv -LiteralPath (Join-Path $PSScriptRoot '..\media-map.csv')
$videos = Get-ChildItem -LiteralPath $SourceFolder -File |
  Where-Object { $_.Extension -eq '.mp4' }

if ($photos.Count -ne 42) {
  throw "Expected 42 JPG/JPEG photos; found $($photos.Count). Check the source folder before upload."
}
if ($mediaMap.Count -ne $photos.Count) {
  throw "Media map contains $($mediaMap.Count) photos; expected $($photos.Count)."
}
if ($videos.Count -ne 1) {
  throw "Expected exactly one MP4 video; found $($videos.Count). Check the source folder before upload."
}

foreach ($entry in $mediaMap) {
  $photo = Get-Item -LiteralPath (Join-Path $SourceFolder $entry.original)
  $object = "$BucketName/wedding/photos/$($entry.new)"
  & $wrangler r2 object put $object "--file=$($photo.FullName)" --content-type image/jpeg --cache-control 'public, max-age=31536000, immutable' --remote
  if ($LASTEXITCODE -ne 0) { throw "Upload failed: $($photo.Name)" }
}

$video = $videos[0]
$videoObject = "$BucketName/wedding/video/phim-cuoi.mp4"
& $wrangler r2 object put $videoObject "--file=$($video.FullName)" --content-type video/mp4 --cache-control 'public, max-age=31536000, immutable' --remote
if ($LASTEXITCODE -ne 0) { throw "Upload failed: $($video.Name)" }

Write-Host "Uploaded $($photos.Count) photos and one video to R2 bucket '$BucketName'."
