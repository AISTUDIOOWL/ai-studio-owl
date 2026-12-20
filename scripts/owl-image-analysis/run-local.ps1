# Uses the existing private research installation; no models are included.
param(
  [Parameter(Mandatory=$true)][string]$Video,
  [ValidateSet("pt","en","es")][string]$Language="pt",
  [ValidateSet("fast","advanced","deep")][string]$Mode="advanced",
  [string]$Root="C:\AI_STUDIO_OWL\OWL_IMAGE_ANALYSIS"
)
$ErrorActionPreference="Stop"
$Video=(Resolve-Path -LiteralPath $Video).Path
$py=Join-Path $Root ".venv\Scripts\python.exe"
$trackpy=Join-Path $Root ".venv-tracking\Scripts\python.exe"
$engine=Join-Path $Root "engines\AVSR"
$adaptive=Join-Path $PSScriptRoot "adaptive.py"
$tracking=Join-Path $Root "owl_tracking.py"
$neural=Join-Path $Root "owl_intelligence.py"
foreach($p in @($py,$trackpy,$engine,$adaptive,$tracking,$neural)){
  if(!(Test-Path -LiteralPath $p)){throw "Required local file missing: $p"}
}
$env:PYTHONPATH=$engine
$env:PYTHONIOENCODING="utf-8"
$ffmpeg=& $py -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"
if($LASTEXITCODE -ne 0){throw "FFmpeg not found"}
$run=Join-Path $Root ("reports\adaptive_"+(Get-Date -Format "yyyyMMdd_HHmmss")+"_"+[guid]::NewGuid().ToString("N").Substring(0,8))
New-Item -ItemType Directory -Path $run | Out-Null
function Check { param([string]$Stage) if($LASTEXITCODE -ne 0){throw "$Stage failed: $LASTEXITCODE"} }
$normal=Join-Path $run "visual.mp4"
& $ffmpeg -hide_banner -loglevel error -y -i $Video -map 0:v:0 -an -sn -dn -map_metadata -1 -vf "fps=25,scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -crf 18 -pix_fmt yuv420p $normal
Check "Normalize"
$plan=Join-Path $run "plan.json"
& $trackpy $adaptive $normal $plan
Check "Adaptive analysis"
$timeline=Get-Content -LiteralPath $plan -Raw -Encoding UTF8 | ConvertFrom-Json
$results=@()
Push-Location $engine
try {
  foreach($s in $timeline.segments){
    if ($null -ne $s.readable -and -not $s.readable) {
      $results+= [ordered]@{start=$s.start;end=$s.end;status="unreadable";best_hypothesis=$null;alternatives=@()}
      continue
    }
    $stem="segment_"+$s.start_frame+"_"+$s.end_frame
    $clip=Join-Path $run ($stem+".mp4"); $marks=Join-Path $run ($stem+".pkl")
    $filter="trim=start_frame={0}:end_frame={1},setpts=PTS-STARTPTS" -f $s.start_frame,$s.end_frame
    & $ffmpeg -hide_banner -loglevel error -y -i $normal -map 0:v:0 -an -sn -dn -map_metadata -1 -vf $filter -c:v libx264 -crf 18 -pix_fmt yuv420p $clip
    Check "Clip"
    & $trackpy $tracking $clip $marks
    Check "Tracking"
    $lines=@(& $py $neural --video $clip --landmarks $marks --language $Language --mode $Mode)
    Check "Neural inference"
    $lines | ForEach-Object {Write-Host $_}
    $line=$lines | Where-Object {$_ -match '^Report:\s*(.+\.json)\s*$'} | Select-Object -Last 1
    if(!$line){throw "Neural report path not found; see console"}
    $reportPath=($line -replace '^Report:\s*','').Trim()
    $report=Get-Content -LiteralPath $reportPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $results+= [ordered]@{start=$s.start;end=$s.end;best_hypothesis=$report.best_hypothesis;alternatives=$report.alternatives;processing_seconds=$report.processing_seconds}
  }
} finally {Pop-Location}
$out=Join-Path $run "owl-neural-timeline.json"
$sourceHash=(Get-FileHash -Algorithm SHA256 -LiteralPath $Video).Hash.ToLowerInvariant()
[ordered]@{version="0.5.0";source_sha256=$sourceHash;visual_only=$true;language=$Language;verified=$false;timeline=$timeline;segments=$results} | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $out -Encoding UTF8
Write-Host "OWL REPORT: $out"
