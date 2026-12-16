<div align="center">

# NepalRain GEE

### Spatio-Temporal Analysis of Precipitation, Anomalies and Terrain Controls over Nepal (1991–2025) using Google Earth Engine

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Google Earth Engine](https://img.shields.io/badge/Google-Earth%20Engine-4285F4?logo=google-earth&logoColor=white)](https://earthengine.google.com/)
[![Deploy](https://github.com/chara1243/nepal-rain-gee/actions/workflows/pages.yml/badge.svg)](https://github.com/YOUR_GITHUB_USERNAME/nepal-rain-gee/actions/workflows/pages.yml)

**Live site:** https://chara1243.github.io/nepal-rain-gee/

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

## Limitations

- CHIRPS blends satellite and station data at ~5.5 km, so it smooths very local rainfall in steep terrain.
- Rainfall–elevation and rainfall–NDVI relations are spatial correlations, not proof of causation.
- The hazard layer is a screening proxy and has not been validated against landslide records.
- FAO GAUL (2015) boundaries predate Nepal's current local-level structure.

## Citation

If you use this work, please cite:

> Bhattarai, C. (2026). *NepalRain GEE: Spatio-Temporal Analysis of Precipitation, Anomalies and Terrain Controls over Nepal using Google Earth Engine*. GitHub repository. https://github.com/chara1243/nepal-rain-gee

CHIRPS: Funk, C. et al. (2015). The climate hazards infrared precipitation with stations, a new environmental record for monitoring extremes. *Scientific Data*, 2, 150066.

## Author

**Charan Bhattarai**

## License

Released under the [MIT License](LICENSE).
