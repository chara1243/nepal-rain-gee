<div align="center">

# NepalRain GEE

### Spatio-Temporal Analysis of Precipitation, Anomalies and Terrain Controls over Nepal (1991–2025) using Google Earth Engine

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Google Earth Engine](https://img.shields.io/badge/Google-Earth%20Engine-4285F4?logo=google-earth&logoColor=white)](https://earthengine.google.com/)
[![Deploy](https://github.com/YOUR_GITHUB_USERNAME/nepal-rain-gee/actions/workflows/pages.yml/badge.svg)](https://github.com/YOUR_GITHUB_USERNAME/nepal-rain-gee/actions/workflows/pages.yml)

**Live site:** https://YOUR_GITHUB_USERNAME.github.io/nepal-rain-gee/

</div>

---

## Overview

NepalRain GEE is a reproducible Google Earth Engine (JavaScript) workflow that analyses rainfall across Nepal and relates it to terrain, temperature, vegetation, land cover and population. It builds on daily CHIRPS precipitation and produces maps, charts, district statistics and exportable files, all inside the Earth Engine Code Editor.

## Features

| Theme | Output |
|---|---|
| Annual rainfall | Yearly totals 2020–2025 and the period mean |
| Baseline and anomalies | 1991–2020 mean and standard deviation, percent anomaly, z-score |
| Trend | Pixel-wise Sen's slope of annual rainfall, 1991–2025 (mm/yr) |
| Seasonality | Pre-monsoon (MAM), monsoon (JJAS), post-monsoon (ON), winter (DJF), monsoon share |
| Extremes | Wet days (≥ 1 mm), heavy-rain days (≥ 50 mm), maximum daily rainfall |
| Terrain | Rainfall vs elevation (scatter and correlation), ecological zones, slope |
| Vegetation and land cover | Rainfall vs NDVI, rainfall by ESA WorldCover class |
| Climate | Monthly rainfall and temperature climatograph |
| Hazard proxy | Simple rainfall × slope screening index (not validated) |
| Districts | Rainfall, anomaly, trend, elevation, population for 75 districts, CSV export |
| Interactivity | Click on the map for point elevation, rainfall, anomaly and monthly chart |

## Datasets

| Dataset | Earth Engine ID |
|---|---|
| CHIRPS Daily precipitation | `UCSB-CHG/CHIRPS/DAILY` |
| SRTM elevation | `USGS/SRTMGL1_003` |
| ERA5-Land monthly temperature | `ECMWF/ERA5_LAND/MONTHLY_AGGR` |
| MODIS NDVI (MOD13A2) | `MODIS/061/MOD13A2` |
| ESA WorldCover v200 | `ESA/WorldCover/v200` |
| GPWv4.11 population count | `CIESIN/GPWv411/GPW_Population_Count` |
| FAO GAUL 2015 level 2 | `FAO/GAUL/2015/level2` |

## Repository structure

```
nepal-rain-gee/
├── scripts/
│   └── nepal_precipitation_analysis.js   # Earth Engine script
├── docs/                                 # GitHub Pages site
│   ├── index.html
│   ├── .nojekyll
│   └── assets/
│       ├── css/style.css
│       ├── js/main.js                    # edit CONFIG here
│       └── img/favicon.svg
├── .github/workflows/pages.yml           # auto-deploy to GitHub Pages
├── CITATION.cff
├── LICENSE
├── .gitignore
└── README.md
```

## Quick start

1. Open the [Earth Engine Code Editor](https://code.earthengine.google.com/) and sign in.
2. Upload a Nepal boundary as an asset, or point the first line of the script to your own:
   ```js
   var Neppr = ee.FeatureCollection('projects/mygeepr/assets/Nepal');
   ```
3. Copy `scripts/nepal_precipitation_analysis.js` into a new script.
4. Click **Run**. Toggle layers in the *Layers* menu and read charts in the *Console*.
5. Use the *Tasks* tab to export the district CSV and the mean-rainfall GeoTIFF to Google Drive.

### Settings you can change

```js
var START_YEAR = 2020;   // study period
var END_YEAR   = 2025;
var BASE_START = 1991;   // baseline period
var BASE_END   = 2020;
```

## Deploying the website

The site in `docs/` deploys automatically with GitHub Actions on every push to `main`.

1. Edit `CONFIG` in `docs/assets/js/main.js` (GitHub username, optional Earth Engine App URL).
2. Push to GitHub.
3. In the repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Your site appears at `https://<username>.github.io/nepal-rain-gee/`.

Preview locally from the repository root:

```bash
python3 -m http.server 8000
# open http://localhost:8000/docs/
```

## Limitations

- CHIRPS blends satellite and station data at ~5.5 km, so it smooths very local rainfall in steep terrain.
- Rainfall–elevation and rainfall–NDVI relations are spatial correlations, not proof of causation.
- The hazard layer is a screening proxy and has not been validated against landslide records.
- FAO GAUL (2015) boundaries predate Nepal's current local-level structure.

## Citation

If you use this work, please cite:

> Bhattarai, C. (2026). *NepalRain GEE: Spatio-Temporal Analysis of Precipitation, Anomalies and Terrain Controls over Nepal using Google Earth Engine*. GitHub repository. https://github.com/YOUR_GITHUB_USERNAME/nepal-rain-gee

CHIRPS: Funk, C. et al. (2015). The climate hazards infrared precipitation with stations, a new environmental record for monitoring extremes. *Scientific Data*, 2, 150066.

## Author

**Charan Bhattarai**

## License

Released under the [MIT License](LICENSE).
