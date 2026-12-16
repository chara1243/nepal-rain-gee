/******************************************************************************
 * NepalRain GEE: Spatio-Temporal Analysis of Precipitation, Anomalies and
 * Terrain Controls over Nepal (1991-2025) using Google Earth Engine
 *
 * Author  : Charan Bhattarai
 * License : MIT
 * Repo    : https://github.com/YOUR_GITHUB_USERNAME/nepal-rain-gee
 * ----------------------------------------------------------------------------
 * Data used
 *   - CHIRPS Daily precipitation (rainfall, ~5.5 km)
 *   - SRTM elevation / slope (30 m)
 *   - ERA5-Land monthly 2 m air temperature
 *   - MODIS MOD13A2 NDVI (vegetation)
 *   - ESA WorldCover v200 (land cover)
 *   - CIESIN GPWv4.11 population count (2020)
 *   - FAO GAUL level-2 (75 districts of Nepal)
 *
 * What you get
 *   1. Annual rainfall maps (2020-2025)             [fixed Dec-31 bug]
 *   2. 1991-2020 climate baseline, % anomaly, z-score (drought / wet index)
 *   3. Long-term Sen's-slope trend (1991-2025)
 *   4. Seasons: pre-monsoon, monsoon, post-monsoon, winter + monsoon share
 *   5. Wet days, heavy-rain days (>=50 mm), max daily rainfall
 *   6. Relations: rainfall vs elevation / zone / land cover / NDVI / temperature
 *   7. Simple rainfall x slope hazard proxy
 *   8. District table (rain, anomaly, elevation, population) + CSV export
 *   9. Click-on-map monthly rainfall chart
 ******************************************************************************/

// ============================ 1. SETTINGS ===================================
var Neppr = ee.FeatureCollection('projects/mygeepr/assets/Nepal');
var nepal = Neppr.geometry();

var START_YEAR = 2020;     // study period
var END_YEAR   = 2025;
var BASE_START = 1991;     // climate baseline (WMO-style 30 yr)
var BASE_END   = 2020;
var SCALE      = 5566;     // CHIRPS native resolution (m)
var N_YEARS    = END_YEAR - START_YEAR + 1;

Map.setOptions('TERRAIN');
Map.centerObject(Neppr, 7);
Map.addLayer(ee.Image().byte().paint(Neppr, 0, 2), {palette: 'black'}, 'Nepal Boundary');

// ============================ 2. DATASETS ===================================
var chirps = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY')
               .filterBounds(nepal)
               .select('precipitation');
var chirpsProj = chirps.first().projection();

var srtm  = ee.Image('USGS/SRTMGL1_003').select('elevation').clip(nepal);
var slope = ee.Terrain.slope(srtm);
// Elevation averaged to the CHIRPS grid (for fair pixel-to-pixel comparison)
var elevCoarse = srtm.reduceResolution({reducer: ee.Reducer.mean(), maxPixels: 65536})
                     .reproject({crs: chirpsProj}).rename('elevation');

var era5 = ee.ImageCollection('ECMWF/ERA5_LAND/MONTHLY_AGGR').select('temperature_2m');
var ndviCol = ee.ImageCollection('MODIS/061/MOD13A2').select('NDVI');
var landcover = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map').clip(nepal);
var population = ee.ImageCollection('CIESIN/GPWv411/GPW_Population_Count')
                   .filterDate('2020-01-01', '2021-01-01').first()
                   .select('population_count').clip(nepal);
var districts = ee.FeatureCollection('FAO/GAUL/2015/level2')
                  .filter(ee.Filter.eq('ADM0_NAME', 'Nepal'));

// ============================ 3. HELPER FUNCTIONS ===========================
// Annual total rainfall (mm). advance(1,'year') fixes the old bug where
// filterDate(..., Dec-31) dropped 31 December (end date is exclusive).
function annualPrecip(y) {
  y = ee.Number(y);
  var s = ee.Date.fromYMD(y, 1, 1);
  return chirps.filterDate(s, s.advance(1, 'year')).sum().clip(nepal)
               .set({year: y, 'system:time_start': s.millis()});
}
function annualNDVI(y) {
  var s = ee.Date.fromYMD(y, 1, 1);
  return ndviCol.filterDate(s, s.advance(1, 'year')).mean()
                .multiply(0.0001).rename('NDVI').clip(nepal);
}
function annualTemp(y) {
  var s = ee.Date.fromYMD(y, 1, 1);
  return era5.filterDate(s, s.advance(1, 'year')).mean()
             .subtract(273.15).rename('temp_c').clip(nepal);
}

// Colour-bar legend
function makeLegend(title, vis, unit) {
  var bar = ui.Thumbnail({
    image: ee.Image.pixelLonLat().select(0),
    params: {bbox: [0, 0, 1, 0.1], dimensions: '200x14', format: 'png',
             min: 0, max: 1, palette: vis.palette},
    style: {stretch: 'horizontal', margin: '2px 4px'}
  });
  var labels = ui.Panel([
    ui.Label(String(vis.min), {margin: '0 4px', fontSize: '11px'}),
    ui.Label(String((vis.min + vis.max) / 2), {margin: '0 4px', fontSize: '11px', textAlign: 'center', stretch: 'horizontal'}),
    ui.Label(String(vis.max), {margin: '0 4px', fontSize: '11px'})
  ], ui.Panel.Layout.flow('horizontal'));
  return ui.Panel([ui.Label(title + ' (' + unit + ')', {fontWeight: 'bold', fontSize: '12px'}), bar, labels],
                  ui.Panel.Layout.flow('vertical'),
                  {position: 'bottom-left', padding: '6px', width: '230px'});
}

// ============================ 4. ANNUAL RAINFALL ============================
var precipVis = {min: 200, max: 3500,
                 palette: ['white', 'lightblue', 'blue', 'cyan', 'green', 'yellow', 'orange', 'red']};

for (var y = START_YEAR; y <= END_YEAR; y++) {
  Map.addLayer(annualPrecip(y), precipVis, 'Annual Precipitation ' + y, y === END_YEAR);
}

// Recent-period mean annual rainfall
var annualRecent = ee.ImageCollection(ee.List.sequence(START_YEAR, END_YEAR).map(annualPrecip));
var meanAnn = annualRecent.mean().rename('precipitation');
Map.addLayer(meanAnn, precipVis, 'Mean annual rainfall ' + START_YEAR + '-' + END_YEAR, false);

// ============================ 5. BASELINE, ANOMALY, DROUGHT =================
var fullCol = ee.ImageCollection(ee.List.sequence(BASE_START, END_YEAR).map(annualPrecip));
var baseCol = fullCol.filter(ee.Filter.lte('year', BASE_END));
var baseMean = baseCol.mean().rename('base_mean');
var baseStd  = baseCol.reduce(ee.Reducer.stdDev()).rename('base_std');
Map.addLayer(baseMean, precipVis, 'Baseline mean ' + BASE_START + '-' + BASE_END, false);

var anomVis = {min: -40, max: 40,
               palette: ['8c510a', 'd8b365', 'f6e8c3', 'ffffff', 'c7eae5', '5ab4ac', '01665e']};
var zVis    = {min: -2, max: 2,
               palette: ['b2182b', 'ef8a62', 'fddbc7', 'f7f7f7', 'd1e5f0', '67a9cf', '2166ac']};

function pctAnomaly(y) { return annualPrecip(y).divide(baseMean).subtract(1).multiply(100).rename('anom_pct'); }
function zScore(y)     { return annualPrecip(y).subtract(baseMean).divide(baseStd).rename('z'); }

for (var yy = START_YEAR; yy <= END_YEAR; yy++) {
  Map.addLayer(pctAnomaly(yy), anomVis, 'Anomaly % vs baseline ' + yy, false);
  Map.addLayer(zScore(yy), zVis, 'Standardised anomaly (z) ' + yy, false);
}

// ============================ 6. LONG-TERM TREND ============================
var trendInput = fullCol.map(function (img) {
  return ee.Image.constant(ee.Number(img.get('year'))).float().rename('year')
           .addBands(img.select('precipitation'));
});
var trend = trendInput.reduce(ee.Reducer.sensSlope()).select('slope').rename('mm_per_year');
Map.addLayer(trend, {min: -30, max: 30, palette: ['b2182b', 'f4a582', 'ffffff', '92c5de', '2166ac']},
             "Sen's slope trend 1991-" + END_YEAR + ' (mm/yr)', false);

// ============================ 7. SEASONS & EXTREMES =========================
var chirpsRecent = chirps.filterDate(START_YEAR + '-01-01', (END_YEAR + 1) + '-01-01');

// Mean monthly totals (mm per month) for the recent period
var monthClim = ee.ImageCollection(ee.List.sequence(1, 12).map(function (m) {
  return chirpsRecent.filter(ee.Filter.calendarRange(m, m, 'month')).sum()
           .divide(N_YEARS).clip(nepal).set('month', m);
}));
function season(months) { return monthClim.filter(ee.Filter.inList('month', months)).sum(); }

var preMonsoon  = season([3, 4, 5]);
var monsoon     = season([6, 7, 8, 9]);
var postMonsoon = season([10, 11]);
var winter      = season([12, 1, 2]);
var monsoonShare = monsoon.divide(meanAnn).multiply(100).rename('monsoon_pct');

var seasVis = {min: 0, max: 2500, palette: precipVis.palette};
Map.addLayer(preMonsoon,  {min: 0, max: 800,  palette: precipVis.palette}, 'Pre-monsoon (MAM)', false);
Map.addLayer(monsoon,     seasVis, 'Monsoon (JJAS)', false);
Map.addLayer(postMonsoon, {min: 0, max: 300,  palette: precipVis.palette}, 'Post-monsoon (ON)', false);
Map.addLayer(winter,      {min: 0, max: 300,  palette: precipVis.palette}, 'Winter (DJF)', false);
Map.addLayer(monsoonShare, {min: 40, max: 95, palette: ['yellow', 'green', 'blue', 'purple']},
             'Monsoon share of annual rain (%)', false);

// Rain-day statistics
var wetDays   = chirpsRecent.map(function (i) { return i.gte(1); }).sum().divide(N_YEARS).clip(nepal);
var heavyDays = chirpsRecent.map(function (i) { return i.gte(50); }).sum().divide(N_YEARS).clip(nepal);
var maxDaily  = chirpsRecent.max().clip(nepal);

Map.addLayer(wetDays,   {min: 30, max: 150, palette: ['white', 'lightblue', 'blue', 'navy']}, 'Wet days/yr (>=1 mm)', false);
Map.addLayer(heavyDays, {min: 0, max: 15, palette: ['white', 'yellow', 'orange', 'red', 'purple']}, 'Heavy-rain days/yr (>=50 mm)', false);
Map.addLayer(maxDaily,  {min: 20, max: 250, palette: ['white', 'yellow', 'orange', 'red', 'black']}, 'Max daily rainfall (mm)', false);

// ============================ 8. TERRAIN & HAZARD PROXY =====================
Map.addLayer(srtm, {min: 60, max: 8000, palette: ['006400', 'adff2f', 'f5deb3', 'a0522d', 'ffffff']}, 'Elevation (SRTM)', false);
Map.addLayer(slope, {min: 0, max: 60, palette: ['white', 'yellow', 'red', 'black']}, 'Slope (deg)', false);

// Ecological zones (approximate): Terai <500 m, Hills 500-3000 m, High Mountain >3000 m
var zone = ee.Image(1).where(srtm.gte(500), 2).where(srtm.gte(3000), 3).rename('zone').clip(nepal);
Map.addLayer(zone, {min: 1, max: 3, palette: ['4daf4a', 'ffd92f', '984ea3']}, 'Ecological zones', false);

// Simple, UNVALIDATED rainfall x slope proxy (0-1). For screening only.
var hazard = heavyDays.unitScale(0, 15).clamp(0, 1).multiply(0.5)
               .add(slope.unitScale(0, 45).clamp(0, 1).multiply(0.5)).rename('hazard_index');
Map.addLayer(hazard, {min: 0, max: 1, palette: ['green', 'yellow', 'orange', 'red', 'darkred']},
             'Rainfall-slope hazard proxy', false);

// Land cover and population
Map.addLayer(landcover, {min: 10, max: 100,
  palette: ['006400', 'ffbb22', 'ffff4c', 'f096ff', 'fa0000', 'b4b4b4', 'f0f0f0', '0064c8', '0096a0', '00cf75', 'fae6a0']},
  'ESA WorldCover', false);
Map.addLayer(population, {min: 0, max: 2000, palette: ['white', 'yellow', 'orange', 'red', 'purple']},
             'Population 2020', false);

// ============================ 9. NATIONAL CHARTS ============================
// 9a. Yearly national means: rainfall, NDVI, temperature
var yearlyStats = ee.FeatureCollection(ee.List.sequence(START_YEAR, END_YEAR).map(function (y) {
  var stack = ee.Image.cat([annualPrecip(y).rename('precip_mm'), annualNDVI(y), annualTemp(y)]);
  var s = stack.reduceRegion({reducer: ee.Reducer.mean(), geometry: nepal, scale: SCALE,
                              maxPixels: 1e13, bestEffort: true});
  return ee.Feature(null, s.set('year', ee.Number(y).format('%d')));
}));

print('Yearly national means (rain mm, NDVI, temp C)', yearlyStats);

print(ui.Chart.feature.byFeature(yearlyStats, 'year', ['precip_mm'])
  .setChartType('ColumnChart')
  .setOptions({title: 'Nepal mean annual rainfall', hAxis: {title: 'Year'},
               vAxis: {title: 'mm'}, colors: ['#1f77b4'], legend: {position: 'none'}}));

print(ui.Chart.feature.byFeature(yearlyStats, 'year', ['precip_mm', 'NDVI'])
  .setChartType('LineChart')
  .setOptions({title: 'Rainfall vs vegetation (NDVI)',
               series: {0: {targetAxisIndex: 0, color: '#1f77b4'},
                        1: {targetAxisIndex: 1, color: '#2ca02c'}},
               vAxes: {0: {title: 'Rainfall (mm)'}, 1: {title: 'NDVI'}},
               pointSize: 5}));

// 9b. Monthly climatograph: rainfall (bars) + temperature (line)
var monthlyFc = ee.FeatureCollection(ee.List.sequence(1, 12).map(function (m) {
  var p = monthClim.filter(ee.Filter.eq('month', m)).first().reduceRegion({
    reducer: ee.Reducer.mean(), geometry: nepal, scale: SCALE, maxPixels: 1e13, bestEffort: true});
  var t = era5.filterDate(START_YEAR + '-01-01', (END_YEAR + 1) + '-01-01')
              .filter(ee.Filter.calendarRange(m, m, 'month')).mean().subtract(273.15)
              .reduceRegion({reducer: ee.Reducer.mean(), geometry: nepal, scale: 11132,
                             maxPixels: 1e13, bestEffort: true});
  var names = ee.List(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
  return ee.Feature(null, {month: names.get(ee.Number(m).subtract(1)),
                           rain_mm: p.get('precipitation'), temp_c: t.get('temperature_2m')});
}));

print(ui.Chart.feature.byFeature(monthlyFc, 'month', ['rain_mm', 'temp_c'])
  .setChartType('ComboChart')
  .setOptions({title: 'Nepal climatograph ' + START_YEAR + '-' + END_YEAR,
               seriesType: 'bars',
               series: {0: {targetAxisIndex: 0, color: '#1f77b4'},
                        1: {type: 'line', targetAxisIndex: 1, color: '#d62728', pointSize: 5}},
               vAxes: {0: {title: 'Rainfall (mm)'}, 1: {title: 'Temperature (C)'}}}));

// ============================ 10. RELATIONS =================================
// 10a. Rainfall vs elevation (scatter + correlation)
var relStack = ee.Image.cat([meanAnn.rename('precip'), elevCoarse]);
var samples = relStack.sample({region: nepal, scale: SCALE, numPixels: 3000, seed: 7});

print(ui.Chart.feature.byFeature(samples, 'elevation', ['precip'])
  .setChartType('ScatterChart')
  .setOptions({title: 'Mean annual rainfall vs elevation',
               hAxis: {title: 'Elevation (m)'}, vAxis: {title: 'Rainfall (mm)'},
               pointSize: 2, legend: {position: 'none'},
               trendlines: {0: {type: 'polynomial', degree: 3, color: 'red', lineWidth: 2}}}));

print('Correlation rainfall-elevation',
  relStack.select(['elevation', 'precip']).reduceRegion({
    reducer: ee.Reducer.pearsonsCorrelation(), geometry: nepal, scale: SCALE,
    maxPixels: 1e13, bestEffort: true}));

// 10b. Rainfall vs NDVI (spatial correlation)
var ndviMean = ee.ImageCollection(ee.List.sequence(START_YEAR, END_YEAR).map(annualNDVI)).mean().rename('NDVI');
print('Correlation rainfall-NDVI (spatial)',
  ee.Image.cat([ndviMean, meanAnn.rename('precip')]).reduceRegion({
    reducer: ee.Reducer.pearsonsCorrelation(), geometry: nepal, scale: SCALE,
    maxPixels: 1e13, bestEffort: true}));
Map.addLayer(ndviMean, {min: 0, max: 0.9, palette: ['white', 'tan', 'yellowgreen', 'green', 'darkgreen']},
             'Mean NDVI', false);

// 10c. Rainfall by ecological zone
var zoneNames = ee.List(['Terai (<500 m)', 'Hills (500-3000 m)', 'High Mountain (>3000 m)']);
var zoneFc = ee.FeatureCollection(ee.List([1, 2, 3]).map(function (z) {
  var r = meanAnn.updateMask(zone.eq(ee.Number(z))).reduceRegion({
    reducer: ee.Reducer.mean(), geometry: nepal, scale: SCALE, maxPixels: 1e13, bestEffort: true});
  return ee.Feature(null, {zone: zoneNames.get(ee.Number(z).subtract(1)), precip_mm: r.get('precipitation')});
}));
print(ui.Chart.feature.byFeature(zoneFc, 'zone', ['precip_mm'])
  .setChartType('ColumnChart')
  .setOptions({title: 'Mean annual rainfall by ecological zone', legend: {position: 'none'},
               vAxis: {title: 'mm'}, colors: ['#ff7f0e']}));

// 10d. Rainfall by land-cover class
var lcNames = ee.Dictionary({'10': 'Tree cover', '20': 'Shrubland', '30': 'Grassland', '40': 'Cropland',
  '50': 'Built-up', '60': 'Bare/sparse', '70': 'Snow & ice', '80': 'Water', '90': 'Wetland',
  '95': 'Mangroves', '100': 'Moss/lichen'});
var lcGroups = ee.List(ee.Image.cat([meanAnn.rename('precip'), landcover.rename('lc')]).reduceRegion({
  reducer: ee.Reducer.mean().group({groupField: 1, groupName: 'lc'}),
  geometry: nepal, scale: 1000, maxPixels: 1e13, bestEffort: true}).get('groups'));
var lcFc = ee.FeatureCollection(lcGroups.map(function (d) {
  d = ee.Dictionary(d);
  var code = ee.Number(d.get('lc')).format('%d');
  return ee.Feature(null, {class_name: lcNames.get(code, 'Other'), precip_mm: d.get('mean')});
}));
print(ui.Chart.feature.byFeature(lcFc, 'class_name', ['precip_mm'])
  .setChartType('BarChart')
  .setOptions({title: 'Mean annual rainfall by land-cover class', legend: {position: 'none'},
               hAxis: {title: 'mm'}, colors: ['#17becf']}));

// ============================ 11. DISTRICT STATISTICS =======================
var latestAnom = pctAnomaly(END_YEAR);
var distStack = ee.Image.cat([
  meanAnn.rename('mean_precip_mm'),
  latestAnom.rename('anom_pct_' + END_YEAR),
  trend.rename('trend_mm_yr'),
  heavyDays.rename('heavy_days_yr'),
  elevCoarse.rename('mean_elev_m')
]);

var distStats = distStack.reduceRegions({collection: districts, reducer: ee.Reducer.mean(), scale: SCALE});
distStats = population.reduceRegions({collection: distStats, reducer: ee.Reducer.sum().setOutputs(['population_2020']),
                                      scale: 1000});

print('District statistics (first 10)', distStats.limit(10));

print(ui.Chart.feature.byFeature(distStats.sort('mean_precip_mm', false).limit(15), 'ADM2_NAME', ['mean_precip_mm'])
  .setChartType('BarChart')
  .setOptions({title: 'Top 15 wettest districts (mean annual rainfall, mm)',
               legend: {position: 'none'}, colors: ['#1f77b4']}));

print(ui.Chart.feature.byFeature(distStats.sort('mean_precip_mm', true).limit(15), 'ADM2_NAME', ['mean_precip_mm'])
  .setChartType('BarChart')
  .setOptions({title: 'Top 15 driest districts (mean annual rainfall, mm)',
               legend: {position: 'none'}, colors: ['#d95f02']}));

// District choropleth
var distImage = ee.Image().float().paint(distStats, 'mean_precip_mm');
Map.addLayer(distImage, {min: 500, max: 3000, palette: precipVis.palette}, 'District mean rainfall', false);
Map.addLayer(ee.Image().byte().paint(districts, 0, 1), {palette: '444444'}, 'District boundaries', false);

// ============================ 12. EXPORTS (run from Tasks tab) ==============
Export.table.toDrive({
  collection: distStats,
  description: 'Nepal_district_rainfall_stats',
  fileFormat: 'CSV',
  selectors: ['ADM1_NAME', 'ADM2_NAME', 'mean_precip_mm', 'anom_pct_' + END_YEAR,
              'trend_mm_yr', 'heavy_days_yr', 'mean_elev_m', 'population_2020']
});
Export.image.toDrive({
  image: meanAnn, description: 'Nepal_mean_annual_rainfall_' + START_YEAR + '_' + END_YEAR,
  region: nepal, scale: SCALE, maxPixels: 1e13
});
Export.table.toDrive({collection: yearlyStats, description: 'Nepal_yearly_stats', fileFormat: 'CSV'});

// ============================ 13. LEGENDS & CLICK INSPECTOR =================
Map.add(makeLegend('Annual rainfall', precipVis, 'mm'));

var clickPanel = ui.Panel({style: {position: 'bottom-right', width: '380px', padding: '6px'}});
clickPanel.add(ui.Label('Click anywhere in Nepal for a monthly rainfall chart',
                        {fontWeight: 'bold', fontSize: '12px'}));
Map.add(clickPanel);
Map.style().set('cursor', 'crosshair');

Map.onClick(function (c) {
  var pt = ee.Geometry.Point([c.lon, c.lat]);
  clickPanel.clear();
  var info = ui.Label('Loading...', {fontSize: '12px'});
  clickPanel.add(info);
  ee.Dictionary({
    elev: srtm.reduceRegion(ee.Reducer.first(), pt, 30).get('elevation'),
    annual: meanAnn.reduceRegion(ee.Reducer.first(), pt, SCALE).get('precipitation'),
    anom: latestAnom.reduceRegion(ee.Reducer.first(), pt, SCALE).get('anom_pct')
  }).evaluate(function (d) {
    if (!d) { info.setValue('No data here (outside Nepal).'); return; }
    info.setValue('Lon ' + c.lon.toFixed(3) + ', Lat ' + c.lat.toFixed(3) +
      ' | Elev: ' + (d.elev !== null ? Math.round(d.elev) + ' m' : 'n/a') +
      ' | Mean annual: ' + (d.annual !== null ? Math.round(d.annual) + ' mm' : 'n/a') +
      ' | ' + END_YEAR + ' anomaly: ' + (d.anom !== null ? d.anom.toFixed(1) + '%' : 'n/a'));
  });
  clickPanel.add(ui.Chart.image.series({
    imageCollection: monthClim, region: pt, reducer: ee.Reducer.mean(),
    scale: SCALE, xProperty: 'month'
  }).setChartType('ColumnChart').setOptions({
    title: 'Mean monthly rainfall ' + START_YEAR + '-' + END_YEAR,
    hAxis: {title: 'Month'}, vAxis: {title: 'mm'}, legend: {position: 'none'}, colors: ['#1f77b4']
  }));
});
