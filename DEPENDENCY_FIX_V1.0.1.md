# Dependency fix v1.0.1

The web workspace now pins this compatible pair:

```json
"apexcharts": "3.54.1",
"react-apexcharts": "1.4.1"
```

This prevents npm from resolving `react-apexcharts` to 1.9.0, which requires
ApexCharts 4 or newer.

After applying the patch, remove any partial installation before running npm:

```powershell
Remove-Item .\node_modules -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item .\package-lock.json -Force -ErrorAction SilentlyContinue
npm cache verify
npm install
```
