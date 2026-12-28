// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Bilingual (English & Hindi) human-readable aliases for every raster band,
 * physical channel, data stream, spatial class, attachment mode, and locked
 * primary study test across GeoPlugin & NISAR-TESSERA Explorer.
 *
 * Keeps exact internal identifiers available in parentheses/tooltips for
 * academic reproducibility while making every dropdown, map legend, chart,
 * and table immediately understandable aloud.
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

import type { LangId } from './translations';

export interface BilingualAlias {
  en: string;
  hi: string;
  helpEn?: string;
  helpHi?: string;
}

export const CHANNEL_ALIASES: Record<string, BilingualAlias> = {
  // Terrain Morphology (Copernicus GLO-30, 8D)
  slope_deg_norm: {
    en: 'Hill Slope Steepness',
    hi: 'ज़मीन की ढलान',
    helpEn: 'Terrain steepness from Copernicus 30 m elevation (major driver of forest height and runoff).',
    helpHi: 'Copernicus 30 m ऊँचाई से निकाली गई ढलान (जंगल की ऊँचाई और जल प्रवाह का प्रमुख संकेतक)।',
  },
  aspect_sin: {
    en: 'East–West Slope Facing',
    hi: 'पूर्व–पश्चिम ढलान दिशा',
    helpEn: 'Smooth east-versus-west facing direction of a hillslope (sunlight & wind exposure).',
    helpHi: 'ढलान का पूर्व बनाम पश्चिम दिशा की ओर झुकाव।',
  },
  aspect_cos: {
    en: 'North–South Slope Facing',
    hi: 'उत्तर–दक्षिण ढलान दिशा',
    helpEn: 'Smooth north-versus-south facing direction of a hillslope.',
    helpHi: 'ढलान का उत्तर बनाम दक्षिण दिशा की ओर झुकाव।',
  },
  tpi_50m_norm: {
    en: 'Local Ridge / Bund Position (50 m)',
    hi: 'सूक्ष्म टीला / मेड़ स्थिति (50 m)',
    helpEn: 'Whether a 10 m cell sits higher (bund/ridge) or lower (depression) than its 50 m surroundings.',
    helpHi: '50 m के दायरे में यह ज़मीन आसपास से ऊँची (मेड़/टीला) है या नीची (गड्ढा/निचला खेत)।',
  },
  tpi_300m_norm: {
    en: 'Hillslope vs Valley Position (300 m)',
    hi: 'पहाड़ी ढलान बनाम घाटी (300 m)',
    helpEn: 'Height relative to a 300 m neighborhood (separates hillcrests from stream valleys).',
    helpHi: '300 m के दायरे में ऊपरी ढलान और निचली घाटी का अंतर।',
  },
  tpi_1000m_norm: {
    en: 'Watershed Basin Relief (1 km)',
    hi: 'जलग्रहण बेसिन उभार (1 km)',
    helpEn: 'Broad ridge-versus-basin elevation contrast across 1 km.',
    helpHi: '1 km क्षेत्र के भीतर ऊँचे कगार और निचले बेसिन का अंतर।',
  },
  tri_norm: {
    en: 'Terrain Surface Roughness',
    hi: 'ज़मीन का खुरदरापन',
    helpEn: 'Local elevation ruggedness separating rocky hills and ravines from flat alluvial plains.',
    helpHi: 'समतल मैदानों को पहाड़ी, बीहड़ या उबड़-खाबड़ ज़मीन से अलग करने वाला सूचकांक।',
  },
  twi_proxy_norm: {
    en: 'Drainage & Wetness Accumulation',
    hi: 'जल-जमाव और नमी ढलान',
    helpEn: 'Topographic Wetness Index proxy — highlights flat basins and channels where rainwater collects.',
    helpHi: 'वर्षा का पानी कहाँ जमा होता है — निचले धान के खेतों और जल-भराव क्षेत्रों का संकेतक।',
  },

  // OpenStreetMap Roads & Transport Corridors (8D)
  road_presence_10m: {
    en: 'Road Presence on 10 m Cell',
    hi: '10 m सेल पर सड़क उपस्थिति',
    helpEn: 'Marks whether an OpenStreetMap road passes directly over this 10 m square.',
    helpHi: 'दर्शाता है कि इस 10 m वर्ग से OpenStreetMap सड़क गुज़रती है या नहीं।',
  },
  traffic_cap_density_50m: {
    en: 'Immediate Street Density (50 m)',
    hi: 'नज़दीकी गली-सड़क घनत्व (50 m)',
    helpEn: 'Road capacity density within 50 m — detects village lanes and built-up clusters.',
    helpHi: '50 m के भीतर सड़कों और गलियों का घनत्व — बस्तियों की पहचान के लिए।',
  },
  traffic_cap_density_250m: {
    en: 'Neighborhood Road Density (250 m)',
    hi: 'आसपास का सड़क घनत्व (250 m)',
    helpEn: 'Road network density within 250 m — separates settlements from fields even under clouds.',
    helpHi: '250 m दायरे में सड़क घनत्व — बादलों के नीचे भी बस्ती और खेत को अलग करता है।',
  },
  traffic_cap_density_1000m: {
    en: 'Town / Urban Transport Density (1 km)',
    hi: 'शहरी / कस्बाई सड़क घनत्व (1 km)',
    helpEn: 'Broader 1 km road transport density (urban vs rural gradient; high ICC -> tile-centred).',
    helpHi: '1 km दायरे में परिवहन घनत्व (शहर बनाम ग्रामीण स्तर; उच्च ICC होने पर टाइल-केंद्रित)।',
  },
  log_dist_major_arterial_norm: {
    en: 'Distance to Major Highway',
    hi: 'मुख्य राजमार्ग से दूरी',
    helpEn: 'Log distance to the nearest highway or arterial road (capped at 5 km).',
    helpHi: 'नज़दीकी राष्ट्रीय/राज्य राजमार्ग से दूरी (अधिकतम 5 km)।',
  },
  intersection_density_250m: {
    en: 'Street Intersection Density (250 m)',
    hi: 'चौराहा / मोड़ घनत्व (250 m)',
    helpEn: 'Count of road junctions within 250 m — strong indicator of dense town layouts.',
    helpHi: '250 m में सड़क चौराहों का घनत्व — सघन बसावट का स्पष्ट संकेत।',
  },
  rail_corridor_density_250m: {
    en: 'Railway Corridor Density (250 m)',
    hi: 'रेल मार्ग घनत्व (250 m)',
    helpEn: 'Density of railway tracks within 250 m.',
    helpHi: '250 m दायरे में रेल पटरियों का घनत्व।',
  },
  network_query_valid_flag: {
    en: 'Road Map Coverage Check',
    hi: 'सड़क मानचित्र डेटा वैधता',
    helpEn: 'Confirms OpenStreetMap road data was retrieved cleanly for this tile (1 = valid).',
    helpHi: 'पुष्टि करता है कि इस क्षेत्र का OpenStreetMap डेटा सफलतापूर्वक प्राप्त हुआ (1 = वैध)।',
  },

  // Landsat Thermal Infrared (10D + 3D Causal)
  lst_k_mean_norm: {
    en: 'Annual Average Surface Heat (Regional)',
    hi: 'वार्षिक औसत सतही तापमान (क्षेत्रीय)',
    helpEn: 'Raw annual surface temperature in Kelvin — high regional ICC (0.84), so tile-centred to prevent climate shortcuts.',
    helpHi: 'वार्षिक औसत सतही तापमान — उच्च क्षेत्रीय ICC (0.84) के कारण क्षेत्रीय शॉर्टकट रोकने हेतु टाइल-केंद्रित।',
  },
  lst_k_p90_norm: {
    en: 'Peak Hot-Season Surface Heat (Regional)',
    hi: 'गर्मी का चरम सतही तापमान (क्षेत्रीय)',
    helpEn: '90th-percentile hot-season surface temperature (high ICC -> tile-centred).',
    helpHi: 'गर्मी के मौसम का उच्चतम सतही तापमान (उच्च ICC -> टाइल-केंद्रित)।',
  },
  lst_k_iqr_norm: {
    en: 'Seasonal Temperature Swing',
    hi: 'मौसमी तापमान उतार-चढ़ाव',
    helpEn: 'Temperature spread across clear passes during the year.',
    helpHi: 'वर्ष के साफ़ मौसम पास में तापमान का फैलाव।',
  },
  lst_local_anom_mean: {
    en: 'Local Evaporative Cooling (210 m)',
    hi: 'स्थानीय वाष्पीकरण ठंडक (210 m)',
    helpEn: 'How much cooler or warmer a 10 m spot is than its 210 m neighborhood (near-zero ICC = 0.00012 -> kept direct!).',
    helpHi: 'आसपास के 210 m क्षेत्र की तुलना में स्थानीय ठंडक (ICC लगभग 0 — सिंचित खेत और पानी को सीधा पहचानता है)।',
  },
  lst_local_anom_p90: {
    en: 'Peak Local Cooling Contrast (210 m)',
    hi: 'चरम स्थानीय ठंडक अंतर (210 m)',
    helpEn: 'Strongest 210 m local cool-vs-hot surface contrast across the year.',
    helpHi: 'वर्ष में आसपास की तुलना में सबसे स्पष्ट स्थानीय ठंडा/गर्म अंतर।',
  },
  emis_b10_mean_norm: {
    en: 'Thermal Surface Emissivity',
    hi: 'सतही ऊष्मा उत्सर्जन (Emissivity)',
    helpEn: 'Separates bare soil, concrete roofs, vegetation, and open water by thermal radiation properties.',
    helpHi: 'खाली मिट्टी, पक्के निर्माण, वनस्पति और पानी की सतह को अलग पहचानने वाला ऊष्मीय गुण।',
  },
  emis_b10_std_norm: {
    en: 'Seasonal Emissivity Change',
    hi: 'मौसमी उत्सर्जन बदलाव',
    helpEn: 'How much thermal emissivity changes as fields switch between bare soil and growing crops.',
    helpHi: 'खेत के खाली से हरे होने पर ऊष्मीय सतह गुण में आने वाला बदलाव।',
  },
  lst_unc_k_mean_norm: {
    en: 'Thermal Sensor Uncertainty',
    hi: 'तापमान मापन अनिश्चितता',
    helpEn: 'Landsat Collection-2 per-pixel thermal retrieval uncertainty.',
    helpHi: 'Landsat उपग्रह तापमान मापन की गुणवत्ता/अनिश्चितता सीमा।',
  },
  clear_obs_frac: {
    en: 'Clear-Sky Thermal Pass Share',
    hi: 'साफ़ आकाश थर्मल पास अनुपात',
    helpEn: 'Fraction of cloud-free thermal satellite observations across the year.',
    helpHi: 'वर्ष भर में बादल-रहित साफ़ थर्मल चित्रों का हिस्सा।',
  },
  has_valid_thermal_flag: {
    en: 'Valid Thermal Data Check',
    hi: 'वैध थर्मल डेटा जाँच',
    helpEn: 'Indicates whether at least one valid clear-sky thermal observation exists.',
    helpHi: 'दर्शाता है कि कम से कम एक साफ़ थर्मल मान उपलब्ध है।',
  },
  thermal_local_anom_210m: {
    en: 'Local Evaporative Cooling (210 m)',
    hi: 'स्थानीय वाष्पीकरण ठंडक (210 m)',
    helpEn: 'Local 210 m surface cooling anomaly highlighting irrigated crops, wetlands, and tree shade.',
    helpHi: '210 m दायरे में स्थानीय ठंडक — सिंचित खेती, जल-स्रोत और हरियाली दर्शाती है।',
  },
  lst_causal_k_norm: {
    en: 'Pre-Overpass Surface Heat (Landsat)',
    hi: 'ओवरपास से पहले का सतही तापमान',
    helpEn: 'Latest clear-sky Landsat surface temperature strictly before the radar overpass.',
    helpHi: 'रडार ओवरपास से ठीक पहले दर्ज किया गया साफ़ सतही तापमान।',
  },
  lst_causal_lag_norm: {
    en: 'Days Since Clear Thermal Pass',
    hi: 'पिछले साफ़ थर्मल पास से अंतराल',
    helpEn: 'Time gap between the latest clear Landsat pass and the radar measurement.',
    helpHi: 'रडार पास और पिछले साफ़ थर्मल चित्र के बीच दिनों का अंतर।',
  },
  lst_causal_valid: {
    en: 'Pre-Overpass Thermal Availability',
    hi: 'पूर्व-ओवरपास थर्मल उपलब्धता',
    helpEn: '1 when a clear pre-overpass thermal image existed, 0 under persistent clouds.',
    helpHi: 'साफ़ पूर्व-थर्मल चित्र उपलब्ध होने पर 1, घने बादलों में 0।',
  },

  // ALOS PALSAR L-Band (6D) & Auto-Streamed L-Band (3D)
  alos_hh_db_norm: {
    en: 'L-Band Direct Radar Bounce (HH)',
    hi: 'L-बैंड सीधा रडार परावर्तन (HH)',
    helpEn: '24 cm L-band same-polarization bounce — pierces clouds to sense flooded fields, buildings, and wet ground.',
    helpHi: '24 cm L-बैंड सीधा परावर्तन — बादलों के पार जलमग्न खेत, इमारतें और गीली ज़मीन पहचानता है।',
  },
  alos_hv_db_norm: {
    en: 'L-Band Woody Branch Bounce (HV)',
    hi: 'L-बैंड शाखा और वनस्पति परावर्तन (HV)',
    helpEn: '24 cm cross-polarized radar bounce off tree trunks, branches, and thick crop stalks.',
    helpHi: 'पेड़ों के तनों, शाखाओं और सघन फ़सल से मुड़कर लौटने वाली L-बैंड रडार तरंग।',
  },
  alos_rvi_l: {
    en: 'L-Band Radar Vegetation Density',
    hi: 'L-बैंड रडार वनस्पति घनत्व (RVI-L)',
    helpEn: 'Radar Vegetation Index 4 × HV / (HH + HV) — separates trees, crops, and open water under monsoon clouds.',
    helpHi: 'रडार वनस्पति सूचकांक — मानसून के बादलों के नीचे भी जंगल, खेती और पानी को अलग करता है।',
  },
  alos_hh_minus_hv_norm: {
    en: 'Flat Surface vs Leafy Volume Ratio',
    hi: 'समतल सतह बनाम सघन वनस्पति अनुपात',
    helpEn: 'Difference between direct (HH) and branch-scattered (HV) radar bounce.',
    helpHi: 'सीधे परावर्तन (HH) और शाखा-परावर्तन (HV) का अंतर।',
  },
  alos_local_anom_210m: {
    en: 'Local 210 m Radar Structure Contrast',
    hi: 'स्थानीय 210 m रडार संरचना अंतर',
    helpEn: 'Highlights sharp edges such as pond banks, field bunds, and forest borders.',
    helpHi: 'तालाब के किनारे, खेत की सीमाएँ और जंगल की धार को स्पष्ट करता है।',
  },
  valid_alos_flag: {
    en: 'L-Band Radar Coverage Check',
    hi: 'L-बैंड रडार कवरेज वैधता',
    helpEn: 'Confirms valid L-band mosaic pixels at this location.',
    helpHi: 'इस स्थान पर वैध L-बैंड रडार डेटा की पुष्टि करता है।',
  },
  lband_co_db_n_mean: {
    en: 'L-Band Direct Radar Bounce (Wet Soil & Water)',
    hi: 'L-बैंड सीधा रडार परावर्तन (गीली मिट्टी व पानी)',
    helpEn: 'Mean 24.2 cm L-band direct radar return sensitive to wet topsoil and standing water.',
    helpHi: 'औसत 24.2 cm सीधा रडार परावर्तन — गीली मिट्टी और खड़े पानी के प्रति संवेदनशील।',
  },
  lband_rvi_l_mean: {
    en: 'L-Band Radar Vegetation Density',
    hi: 'L-बैंड रडार वनस्पति घनत्व',
    helpEn: 'Average L-band Radar Vegetation Index separating dense canopy from bare soil or water.',
    helpHi: 'औसत L-बैंड वनस्पति सूचकांक — घनी फ़सल/जंगल को खाली ज़मीन व पानी से अलग करता है।',
  },
  lband_coh_median: {
    en: '12-Day Ground Stillness (Coherence)',
    hi: '12-दिन ज़मीनी स्थिरता (कोहेरेंस)',
    helpEn: 'Repeat-pass interferometric coherence (high on roads & dry soil; drops on water, ploughing, or harvest).',
    helpHi: '12 दिनों के बीच ज़मीन की स्थिरता — सड़क व सूखी मिट्टी पर अधिक, पानी/जुताई/कटाई पर कम।',
  },

  // 2026 NISAR_Stats_12D (exact codes + shorthand aliases)
  co_db_n_mean: {
    en: 'NISAR Direct Radar Bounce Mean (Wet Soil)',
    hi: 'NISAR औसत सीधा रडार परावर्तन (गीली मिट्टी)',
    helpEn: 'Average 2026 NISAR HHHH backscatter — rises directly as top 5 cm soil gets wetter.',
    helpHi: 'औसत 2026 NISAR HHHH परावर्तन — ऊपरी 5 cm मिट्टी गीली होने पर स्पष्ट रूप से बढ़ता है।',
  },
  co_db_n_std: {
    en: 'NISAR Direct Bounce Seasonal Swing',
    hi: 'NISAR सीधा परावर्तन मौसमी बदलाव',
    helpEn: 'How much direct radar brightness swings across passes as fields wet, dry, or flood.',
    helpHi: 'खेत के भीगने, सूखने या जलमग्न होने पर रडार परावर्तन का उतार-चढ़ाव।',
  },
  cross_db_n_mean: {
    en: 'NISAR Woody Branch Bounce Mean (HVHV)',
    hi: 'NISAR औसत शाखा परावर्तन (HVHV)',
    helpEn: 'Average cross-polarized bounce from crop stalks and woody forest branches.',
    helpHi: 'फ़सल के डंठलों और जंगल की शाखाओं से लौटने वाला औसत रडार संकेत।',
  },
  cross_db_n_std: {
    en: 'NISAR Seasonal Canopy Growth Swing',
    hi: 'NISAR मौसमी फ़सल वृद्धि बदलाव',
    helpEn: 'Separates seasonal crops (sown and harvested) from steady evergreen forests.',
    helpHi: 'मौसमी फ़सलों (बुवाई से कटाई) को स्थायी जंगल से अलग पहचानता है।',
  },
  rvi_l_mean: {
    en: 'NISAR L-Band Vegetation Density Mean',
    hi: 'NISAR औसत L-बैंड वनस्पति घनत्व',
    helpEn: 'Mean L-band Radar Vegetation Index across 2026 NISAR passes.',
    helpHi: '2026 NISAR पास का औसत L-बैंड वनस्पति सूचकांक।',
  },
  rvi_l_std: {
    en: 'NISAR Vegetation Growth Swing',
    hi: 'NISAR वनस्पति वृद्धि उतार-चढ़ाव',
    helpEn: 'Seasonal spread of L-band vegetation score through clouds.',
    helpHi: 'बादलों के पार फ़सल बढ़ने व कटने का मौसमी बदलाव।',
  },
  rtc_n_mean: {
    en: 'Hill-Slope Radar Brightness Correction',
    hi: 'पहाड़ी ढलान रडार संतुलन सुधार',
    helpEn: 'Radiometric terrain correction keeping steep hills from mimicking wet flat fields.',
    helpHi: 'खड़ी पहाड़ी ढलानों को गीले समतल खेत समझने की त्रुटि रोकता है।',
  },
  split_db_n_mean: {
    en: 'Dual-Frequency Sub-Band Shift',
    hi: 'द्वि-आवृत्ति उप-बैंड अंतर',
    helpEn: 'Difference between NISAR main L-band and 5 MHz secondary sub-band.',
    helpHi: 'NISAR मुख्य L-बैंड और 5 MHz द्वितीयक उप-बैंड का अंतर।',
  },
  coh_median: {
    en: 'Typical 12–36 Day Ground Stillness',
    hi: 'सामान्य 12–36 दिन ज़मीनी स्थिरता',
    helpEn: 'Median repeat-pass coherence (0–1): high on roads/dry soil, low on moving crops or water.',
    helpHi: 'मध्यम 12–36 दिन स्थिरता (0–1): सड़क/सूखी ज़मीन पर अधिक, हिलती फ़सल व पानी पर कम।',
  },
  coh_iqr: {
    en: 'Ground Stillness Seasonal Spread',
    hi: 'ज़मीनी स्थिरता का मौसमी फैलाव',
    helpEn: 'High when land switches states, such as dry fallow turning into flooded paddy.',
    helpHi: 'ज़मीन की स्थिति बदलने (सूखे खेत से जलमग्न धान) पर उच्च मान देता है।',
  },
  coh_min: {
    en: 'Sharpest Sudden Field Disturbance',
    hi: 'अचानक खेत बदलाव / जुताई संकेत',
    helpEn: 'Lowest repeat-pass coherence — drops sharply after ploughing, flooding, or harvest.',
    helpHi: 'जुताई, बाढ़, कटाई या निर्माण के तुरंत बाद तेज़ी से गिरता है।',
  },
  coh_valid_frac: {
    en: 'Usable Repeat-Pass Pair Share',
    hi: 'उपयोगी 12-दिन पास अनुपात',
    helpEn: 'Fraction of repeat satellite pass pairs with valid stillness measurements.',
    helpHi: 'वैध 12-दिवसीय तुलनात्मक पास का प्रतिशत हिस्सा।',
  },
  hhhh_mean: { en: 'NISAR Direct Radar Bounce Mean (HHHH)', hi: 'NISAR औसत सीधा परावर्तन (HHHH)' },
  hhhh_std: { en: 'NISAR Direct Bounce Seasonal Swing', hi: 'NISAR सीधा परावर्तन बदलाव' },
  hvhv_mean: { en: 'NISAR Woody Branch Bounce Mean (HVHV)', hi: 'NISAR औसत शाखा परावर्तन (HVHV)' },
  hvhv_std: { en: 'NISAR Seasonal Canopy Change', hi: 'NISAR मौसमी वनस्पति बदलाव' },
  rtc_mean: { en: 'Hill-Slope Radar Brightness Correction', hi: 'पहाड़ी ढलान रडार सुधार' },
  split_diff_mean: { en: 'Dual-Frequency Sub-Band Shift', hi: 'द्वि-आवृत्ति उप-बैंड अंतर' },

  // Causal Pre-Overpass Meteorology (NASA POWER MERRA-2, 8D)
  log1p_rain_prev_24h: {
    en: 'Rainfall in Previous 24 Hours',
    hi: 'पिछले 24 घंटों की वर्षा',
    helpEn: 'Strictly pre-overpass rainfall accumulated in the 24 hours before the satellite passed.',
    helpHi: 'उपग्रह गुज़रने से ठीक 24 घंटे पहले हुई वर्षा।',
  },
  log1p_rain_prev_72h: {
    en: 'Rainfall in Previous 3 Days (72 h)',
    hi: 'पिछले 3 दिनों (72 घंटे) की वर्षा',
    helpEn: 'Strictly pre-overpass rainfall over the preceding 72 hours.',
    helpHi: 'ओवरपास से ठीक पहले 72 घंटों की संचित वर्षा।',
  },
  log1p_rain_prev_7d: {
    en: 'Rainfall in Previous 7 Days',
    hi: 'पिछले 7 दिनों की वर्षा',
    helpEn: 'Weekly pre-overpass rainfall total.',
    helpHi: 'ओवरपास से पहले 7 दिनों की कुल वर्षा।',
  },
  log1p_rain_prev_30d: {
    en: 'Rainfall in Previous 30 Days',
    hi: 'पिछले 30 दिनों की वर्षा',
    helpEn: 'Antecedent 30-day rainfall capturing baseline soil moisture storage.',
    helpHi: 'पिछले 30 दिनों की वर्षा जो मिट्टी की आधारभूत नमी दर्शाती है।',
  },
  t2m_overpass_norm: {
    en: 'Air Temperature Before Overpass (2 m)',
    hi: 'ओवरपास से पहले हवा का तापमान (2 m)',
    helpEn: '2-metre air temperature recorded immediately before the satellite overpass.',
    helpHi: 'उपग्रह गुज़रने से ठीक पहले 2 मीटर ऊँचाई पर हवा का तापमान।',
  },
  vpd_overpass_norm: {
    en: 'Air Drying Pull Before Overpass (VPD)',
    hi: 'हवा का शुष्कता खिंचाव / वाष्पीकरण (VPD)',
    helpEn: 'Vapor Pressure Deficit before overpass — measures how rapidly dry air pulls moisture from topsoil.',
    helpHi: 'शुष्क हवा ऊपरी मिट्टी से कितनी तेज़ी से नमी सुखा रही है।',
  },
  vpd_prev_7d_mean_norm: {
    en: '7-Day Average Air Drying Pull (VPD)',
    hi: 'पिछले 7 दिनों का औसत शुष्कता खिंचाव',
    helpEn: '7-day mean evaporative drying demand before the overpass.',
    helpHi: 'ओवरपास से पहले 7 दिनों का औसत वाष्पीकरण दबाव।',
  },
  gwettop_overpass: {
    en: 'Modeled Topsoil Wetness (MERRA-2, Toggleable)',
    hi: 'मॉडल की गई ऊपरी मिट्टी नमी (वैकल्पिक)',
    helpEn: 'Reanalysis soil-wetness estimate; can be toggled off to verify radar+rain performance independently.',
    helpHi: 'पुनर्विश्लेषण मॉडल नमी — इसे बंद करके केवल रडार व वर्षा की सटीकता जाँची जा सकती है।',
  },
};

export const STREAM_ALIASES: Record<string, BilingualAlias> = {
  NISAR_Stats_12D: {
    en: '2026 NASA-ISRO NISAR L-Band Radar Summaries (12 Layers)',
    hi: '2026 NASA-ISRO NISAR L-बैंड रडार सारांश (12 परतें)',
  },
  ALOS_PALSAR_6D: {
    en: 'ALOS 25 m L-Band Radar Mosaic (6 Layers, Free)',
    hi: 'ALOS 25 m L-बैंड रडार मानचित्र (6 परतें, निःशुल्क)',
  },
  Terrain_Morph_8D: {
    en: '30 m Hill Slope, Roughness & Drainage (8 Layers, Free)',
    hi: '30 m ढलान, खुरदरापन और जल-जमाव (8 परतें, निःशुल्क)',
  },
  Traffic_Activity_8D: {
    en: 'OpenStreetMap Roads & Rail Corridors (8 Layers, Free)',
    hi: 'OpenStreetMap सड़कें और रेल मार्ग (8 परतें, निःशुल्क)',
  },
  Landsat_Thermal_10D: {
    en: 'Landsat Surface Heat & 210 m Local Cooling (10 Layers, Free)',
    hi: 'Landsat सतही तापमान और 210 m स्थानीय ठंडक (10 परतें, निःशुल्क)',
  },
  MODIS_Diurnal_LST_6D: {
    en: 'MODIS Day–Night Temperature Swing (6 Layers, 1 km)',
    hi: 'MODIS दिन–रात तापमान अंतर (6 परतें, 1 km)',
  },
  TROPOMI_NO2_6D: {
    en: 'Sentinel-5P Air Column NO₂ (6 Layers, 5.5 km)',
    hi: 'Sentinel-5P वायुमंडलीय NO₂ परत (6 परतें, 5.5 km)',
  },
  Met_Forcing_POWER: {
    en: 'NASA POWER Hourly Rain, Heat & Humidity (50 km)',
    hi: 'NASA POWER प्रति-घंटा वर्षा, ताप व आर्द्रता (50 km)',
  },
  Elev_ASL_1D: {
    en: 'Raw Elevation Above Sea Level (Regional, 5 km)',
    hi: 'समुद्र तल से कच्ची ऊँचाई (क्षेत्रीय, 5 km)',
  },
  Met_Annual_10D: {
    en: 'Annual Average Regional Weather (50 km)',
    hi: 'वार्षिक औसत क्षेत्रीय मौसम (50 km)',
  },
};

export const SPATIAL_CLASS_ALIASES: Record<string, BilingualAlias> = {
  class_1_fine_surface: {
    en: 'Fine Local Surface (≤ 100 m)',
    hi: 'सूक्ष्म स्थानीय सतह (≤ 100 m)',
  },
  class_2_coarse_forcing: {
    en: 'Coarse Regional Climate / Air (≥ 1 km)',
    hi: 'मोटा क्षेत्रीय मौसम / वायु (≥ 1 km)',
  },
  class_3_activity_flow: {
    en: 'Human Road & Rail Corridors (≤ 50 m)',
    hi: 'सड़क और रेल नेटवर्क (≤ 50 m)',
  },
};

export const RECOMMENDED_MODE_ALIASES: Record<string, BilingualAlias> = {
  direct_pixel_additive: {
    en: 'Attach Directly to 10 m Grid',
    hi: 'सीधे 10 m ग्रिड पर जोड़ें',
  },
  temporal_causal_or_site_centred: {
    en: 'Subtract Tile Average (ICC ≥ 0.50) or Pre-Overpass Only',
    hi: 'टाइल औसत घटाएँ (ICC ≥ 0.50) या केवल पूर्व-ओवरपास मौसम',
  },
};

export const PRIMARY_TEST_ALIASES: Record<string, BilingualAlias> = {
  monsoon_s1only_plus_sidecar_vs_s1only: {
    en: 'Monsoon (0 sunlight): Adding 752k neural radar sidecar vs frozen TESSERA',
    hi: 'मानसून (बिना धूप): 7.52 लाख-पैरामीटर न्यूरल रडार बनाम स्थिर TESSERA',
  },
  monsoon_le1s2_plus_sidecar_vs_le1s2: {
    en: 'Near-total monsoon cloud (≤1 sunny pass): Neural radar sidecar vs frozen TESSERA',
    hi: 'लगभग पूर्ण बादल (≤1 धूप पास): न्यूरल रडार बनाम स्थिर TESSERA',
  },
  gedi_agbd_L_plus_sidecar_vs_L: {
    en: 'Forest biomass (GEDI AGBD): Neural radar sidecar vs frozen TESSERA',
    hi: 'वन जैव-भार (GEDI AGBD): न्यूरल रडार बनाम स्थिर TESSERA',
  },
  gedi_rh100_L_plus_sidecar_vs_L: {
    en: 'Forest canopy height (GEDI RH100): Neural radar sidecar vs frozen TESSERA',
    hi: 'वन वितान ऊँचाई (GEDI RH100): न्यूरल रडार बनाम स्थिर TESSERA',
  },
  uscrn_ubrmse_gcov_tessera_sidecar_vs_static_tessera: {
    en: '5 cm soil moisture (unbiased error): Neural radar sidecar vs static TESSERA',
    hi: '5 cm मिट्टी नमी (ubRMSE): न्यूरल रडार बनाम स्थिर TESSERA',
  },
  uscrn_rmse_gcov_tessera_sidecar_vs_gcov_only: {
    en: '5 cm soil moisture: Neural radar sidecar vs single-pass radar alone',
    hi: '5 cm मिट्टी नमी: न्यूरल रडार बनाम केवल एकल-पास रडार',
  },
  monsoon_s1only_sidecar_vs_stats: {
    en: 'Monsoon blackout: 752k neural sidecar vs 12 simple NISAR radar formulas',
    hi: 'मानसून अवरोध: 7.52 लाख न्यूरल मॉडल बनाम 12 सरल NISAR सूत्र',
  },
  gedi_agbd_sidecar_vs_stats: {
    en: 'Forest biomass: 752k neural sidecar vs 12 simple NISAR radar formulas',
    hi: 'वन जैव-भार: 7.52 लाख न्यूरल मॉडल बनाम 12 सरल NISAR सूत्र',
  },
  uscrn_rmse_sidecar_vs_stats_given_gcov_tessera: {
    en: '5 cm soil moisture: 12 simple NISAR formulas vs 752k neural radar sidecar (12 formulas won 11/12 stations!)',
    hi: '5 cm मिट्टी नमी: 12 सरल NISAR सूत्र बनाम 7.52 लाख न्यूरल मॉडल (12 सूत्र 11/12 स्टेशनों पर जीते!)',
  },
  full2026_L_plus_sidecar_vs_L_plus_stats: {
    en: 'Full-year land cover: 752k neural sidecar vs 12 simple NISAR formulas',
    hi: 'पूर्ण-वर्ष भूमि आवरण: 7.52 लाख न्यूरल मॉडल बनाम 12 सरल NISAR सूत्र',
  },
  P1_1_nisar_ampsidecar_vs_unitsidecar_uscrn_rmse: {
    en: '5 cm soil moisture: Preserving radar brightness vs unit-sphere neural sidecar',
    hi: '5 cm मिट्टी नमी: वास्तविक रडार तीव्रता बचाना बनाम इकाई-गोला मॉडल',
  },
  P1_2_landsat_ampsidecar_vs_unitsidecar_gedi_rh100_rmse: {
    en: 'Forest height (RMSE): Amplitude-preserving thermal sidecar vs unit-sphere',
    hi: 'वन ऊँचाई (RMSE): वास्तविक थर्मल मान बनाम इकाई-गोला मॉडल',
  },
  P1_3_metric_preserving_vs_unit_norm_collapse_gedi_agbd_rmse: {
    en: 'Forest biomass (RMSE): Metric-preserving physics vs unit-sphere collapse',
    hi: 'वन जैव-भार (RMSE): भौतिक इकाइयाँ बचाना बनाम इकाई-गोला संकुचन',
  },
  P2_1_monsoon_0s2_allweather_28d_vs_2bl: {
    en: 'Core 16 Indian sites under monsoon blackout: 2026 NISAR + Slope + Roads vs frozen TESSERA',
    hi: '16 मुख्य भारतीय क्षेत्र (मानसून अवरोध): 2026 NISAR + ढलान + सड़क बनाम स्थिर TESSERA',
  },
  P2_2_fullyear_worldcover_fine_38d_vs_2bl: {
    en: 'Core 16 sites full-year land cover: 38 fine physical layers vs large TESSERA 2B-L',
    hi: '16 मुख्य क्षेत्र (पूर्ण-वर्ष): 38 सूक्ष्म परतें बनाम बड़ा TESSERA 2B-L',
  },
  P2_3_gedi_rh100_fine_38d_vs_2bl: {
    en: '3D forest canopy height (15 Indian sites): 38 physical layers vs frozen TESSERA',
    hi: '3D वन वितान ऊँचाई (15 भारतीय वन क्षेत्र): 38 भौतिक परतें बनाम स्थिर TESSERA',
  },
  P2_4_uscrn_sm5_causal_multiplugin_vs_2bl_gcov_ctx: {
    en: '5 cm topsoil moisture (12 USCRN stations): NISAR + Terrain + Pre-Overpass Rain vs frozen TESSERA',
    hi: '5 cm मिट्टी नमी (12 USCRN स्टेशन): NISAR + ढलान + पूर्व-वर्षा बनाम स्थिर TESSERA',
  },
  P2_5_jrc_water_fine_38d_vs_2bl: {
    en: 'Core 16 sites surface water (JRC): Uncentred 38 layers vs frozen TESSERA',
    hi: '16 मुख्य क्षेत्र सतही जल (JRC): बिना-केंद्रित 38 परतें बनाम स्थिर TESSERA',
  },
  P3_1_coarse_class2_site_centring_drop_worldcover: {
    en: 'Regional shortcut check: Subtracting tile average on coarse weather/altitude layers',
    hi: 'क्षेत्रीय शॉर्टकट जाँच: मोटे मौसम/ऊँचाई डेटा पर टाइल औसत घटाने का लाभ',
  },
  P3_2_level2_film_vs_level1_linear_worldcover: {
    en: 'Complexity check (land cover): Nonlinear FiLM adapter vs tiny linear readout',
    hi: 'जटिलता जाँच (भूमि आवरण): गैर-रैखिक FiLM मॉडल बनाम सरल रैखिक रीडआउट',
  },
  P3_3_level2_film_vs_level1_linear_jrc_water: {
    en: 'Complexity check (surface water): Nonlinear FiLM adapter vs tiny linear readout',
    hi: 'जटिलता जाँच (सतही जल): गैर-रैखिक FiLM मॉडल बनाम सरल रैखिक रीडआउट',
  },
  P4_1_portability_2bs_fullyear_worldcover: {
    en: 'Core 16 sites on laptop-size TESSERA 2B-S: Adding fine layers vs 2B-S alone',
    hi: '16 मुख्य क्षेत्र (हल्का लैपटॉप 2B-S मॉडल): सूक्ष्म परतें जोड़ने का लाभ',
  },
  P4_2_portability_2bs_uscrn_sm5_rmse: {
    en: '5 cm soil moisture on laptop-size TESSERA 2B-S: Multi-plugin fusion (won 12/12 stations)',
    hi: '5 cm मिट्टी नमी (लैपटॉप 2B-S मॉडल): मल्टी-प्लगइन संयोजन (12/12 स्टेशनों पर जीत)',
  },
  P4_3_mutual_cross_plugin_thermal_anomaly_rho: {
    en: 'Cross-sensor transfer: Predicting 210 m local crop cooling from radar, slope & roads',
    hi: 'क्रॉस-सेंसर परीक्षण: रडार, ढलान व सड़कों से 210 m स्थानीय ठंडक का अनुमान',
  },
  P5_1_pan_india_48test_fullyear_worldcover_za32_vs_2bl: {
    en: 'Pan-India 48 test sites (full-year): 32 free no-login layers vs large TESSERA 2B-L',
    hi: 'अखिल-भारतीय 48 क्षेत्र (पूर्ण-वर्ष): 32 बिना-लॉगिन परतें बनाम बड़ा TESSERA 2B-L',
  },
  P5_2_pan_india_48test_monsoon_0s2_allweather_aw22_vs_2bl: {
    en: 'Pan-India 48 test sites (monsoon blackout): 22 free all-weather layers (6.2 MB/tile) vs frozen TESSERA',
    hi: 'अखिल-भारतीय 48 क्षेत्र (मानसून अवरोध): 22 मुफ़्त ऑल-वेदर परतें (6.2 MB/टाइल) बनाम स्थिर TESSERA',
  },
  P5_3_adaptive_plugin_gate_vs_kitchen_sink_jrc_water_core: {
    en: 'Adaptive gating vs using all layers (core surface water)',
    hi: 'स्वचालित परत-चयन गेट बनाम सभी परतें (सतही जल)',
  },
  P5_4_adaptive_plugin_gate_vs_kitchen_sink_worldcover_48test: {
    en: 'Adaptive gating vs using all layers (48 Pan-India landscapes)',
    hi: 'स्वचालित परत-चयन गेट बनाम सभी परतें (48 भारतीय क्षेत्र)',
  },
  P5_5_converged_level2_film_vs_level1_linear_worldcover_core: {
    en: 'Extended FiLM training vs simple linear readout (land cover)',
    hi: 'विस्तारित FiLM प्रशिक्षण बनाम सरल रैखिक रीडआउट (भूमि आवरण)',
  },
  P5_6_converged_level2_film_vs_level1_linear_jrc_water_core: {
    en: 'Extended FiLM training vs simple linear readout (surface water)',
    hi: 'विस्तारित FiLM प्रशिक्षण बनाम सरल रैखिक रीडआउट (सतही जल)',
  },
  P6_1_pan_india_48test_jrc_water_icc_projected_za32_vs_2bl: {
    en: 'Pan-India 48 sites surface water: ICC-centred 32 layers vs large TESSERA 2B-L',
    hi: '48 भारतीय क्षेत्र सतही जल: ICC-केंद्रित 32 परतें बनाम बड़ा TESSERA 2B-L',
  },
  P6_2_pan_india_48test_jrc_water_icc_projected_vs_unprojected_za32: {
    en: 'Pan-India 48 sites surface water: ICC-centred vs raw uncentred layers',
    hi: '48 भारतीय क्षेत्र सतही जल: ICC-केंद्रित बनाम बिना-केंद्रित परतें',
  },
  P6_3_pan_india_48test_2bs_portability_worldcover_icc_za32_vs_2bs: {
    en: 'Pan-India 48 sites on laptop 2B-S: ICC-centred 32 free layers (4–13 KB model) vs 2B-S alone',
    hi: '48 भारतीय क्षेत्र (लैपटॉप 2B-S): ICC-केंद्रित 32 मुफ़्त परतें (4–13 KB फ़ाइल) बनाम अकेला 2B-S',
  },
  P6_4_pan_india_48test_2bs_portability_jrc_water_icc_za32_vs_2bs: {
    en: 'Pan-India 48 sites surface water on laptop 2B-S: ICC-centred 32 layers vs 2B-S alone',
    hi: '48 भारतीय क्षेत्र सतही जल (लैपटॉप 2B-S): ICC-केंद्रित 32 परतें बनाम अकेला 2B-S',
  },
  P6_5_core_gedi_agbd_biomass_multiplugin_icc_fine38_vs_2bl: {
    en: 'Forest biomass (GEDI AGBD, 15 sites): ICC-centred 38 layers vs frozen TESSERA',
    hi: 'वन जैव-भार (GEDI AGBD, 15 क्षेत्र): ICC-केंद्रित 38 परतें बनाम स्थिर TESSERA',
  },
  P6_6_core_worldcover_forward_weight_compiler_fine38_vs_2bl: {
    en: 'Core 16 sites: Single compiled forward readout (.safetensors) vs frozen TESSERA',
    hi: '16 मुख्य क्षेत्र: एकल कम्पाइल रीडआउट (.safetensors) बनाम स्थिर TESSERA',
  },
};

function titleCaseFallback(code: string): string {
  return code
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getChannelAlias(code: string, lang: LangId): string {
  const entry = CHANNEL_ALIASES[code];
  if (entry) return entry[lang];
  return titleCaseFallback(code);
}

export function getChannelHelp(code: string, lang: LangId): string {
  const entry = CHANNEL_ALIASES[code];
  if (entry) {
    return (lang === 'hi' ? entry.helpHi : entry.helpEn) ?? entry[lang];
  }
  return lang === 'hi'
    ? '10 m UTM ग्रिड पर जोड़ा गया भौतिक या क्षेत्रीय संकेतक।'
    : 'Physical or landscape measurement aligned onto the 10 m UTM grid.';
}

export function formatBandDropdownLabel(code: string, lang: LangId, bandNumber?: number): string {
  const alias = getChannelAlias(code, lang);
  const prefix = bandNumber !== undefined ? (lang === 'hi' ? `परत ${bandNumber}: ` : `Layer ${bandNumber}: `) : '';
  return `${prefix}${alias} (${code})`;
}

export function getStreamAlias(streamId: string, lang: LangId): string {
  return STREAM_ALIASES[streamId]?.[lang] ?? streamId;
}

export function getSpatialClassAlias(spatialClass: string, lang: LangId): string {
  return SPATIAL_CLASS_ALIASES[spatialClass]?.[lang] ?? spatialClass;
}

export function getRecommendedModeAlias(mode: string, lang: LangId): string {
  return RECOMMENDED_MODE_ALIASES[mode]?.[lang] ?? mode;
}

export function getPrimaryTestAlias(testId: string, lang: LangId): string {
  return PRIMARY_TEST_ALIASES[testId]?.[lang] ?? titleCaseFallback(testId);
}

export function formatPrimaryOutcome(
  testId: string,
  outcome: string,
  lang: LangId,
): { pillClass: string; label: string } {
  // H2 tested neural sidecar vs 12 simple stats: LOSS_HOLM means the 12 simple stats won!
  if (testId === 'uscrn_rmse_sidecar_vs_stats_given_gcov_tessera' && outcome === 'LOSS_HOLM') {
    return {
      pillClass: 'pill-ok',
      label: lang === 'hi' ? '12 सरल सूत्र जीते (Holm p=0.0039)' : '12 Plain Stats Won (Holm p=0.0039)',
    };
  }
  if (outcome === 'WIN_HOLM') {
    return {
      pillClass: 'pill-ok',
      label: lang === 'hi' ? 'पुष्ट जीत (Holm)' : 'Confirmed Win (Holm)',
    };
  }
  if (outcome === 'LOSS_HOLM') {
    return {
      pillClass: 'pill-no',
      label: lang === 'hi' ? 'गिरावट (Holm)' : 'Loss (Holm)',
    };
  }
  return {
    pillClass: 'pill-warn',
    label: lang === 'hi' ? 'सांख्यिकीय अंतर नहीं' : 'Not Confirmed / Tie',
  };
}
