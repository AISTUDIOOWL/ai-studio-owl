# OWL Image Analysis 0.4.0 — private lab connector
The public site processes facial landmarks locally in the browser, without analysing audio. It does not perform neural speech recognition. Imported hypotheses are unverified, and translations are text translations only.

The separate Windows runner reuses an existing private research installation of OWL Image Analysis (the two virtual environments and owl_tracking.py / owl_intelligence.py). No pretrained speech weights or third-party research code are distributed. Obtain permission and confirm the model licence before any commercial or public neural service. The runner does not disable safe model loading.

Download run-local.ps1 and adaptive.py to the same folder. From PowerShell, with the existing lab installed:
```powershell
& .\run-local.ps1 -Video "C:\path\video.mp4" -Language pt -Mode advanced
```
Import the emitted owl-neural-timeline.json into the website. Choose PT, EN or ES and select a hypothesis. Browser translation is optional and depends on the browser's Translator implementation; manual review is always available.

Coverage is not speech accuracy; low motion boundaries are candidates, and tracking is experimental. The local script has not been executed against the Windows installation in this environment.
