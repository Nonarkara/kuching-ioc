import { dataHealth, warningHealth } from './data-health.js?v=20261212';

// Deterministic summaries; original directives remain in expandable evidence.
export function morningBrief(p, lang = 'en', scope = 'padawan', at = Date.now()) {
  const pick = (en, ms, zh) => lang === 'ms' ? ms : lang === 'zh' ? zh : en;
  const h = dataHealth(p, scope, at);
  const warnings = warningHealth(p.metWarnings, at);
  const number = id => {
    const v = p.metrics?.find(m => m.id === id)?.value;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const rain = number('rain6h'), aqi = number('aqi');
  const now = [
    // A high river comes before a missing one: "act" must not read as "check first".
    h.highest !== 'normal'
      ? pick('Review elevated gauges and confirm affected locations with field staff.', 'Semak tolok yang meningkat dan sahkan lokasi terjejas dengan petugas lapangan.', '查看水位偏高的测站，并请现场人员确认受影响地点。')
      : h.uncertain
      ? pick('Verify river readings with JPS or field staff before deciding.', 'Sahkan bacaan sungai dengan JPS atau petugas lapangan sebelum membuat keputusan.', '作出决定前，请向水利灌溉局或现场人员核实河流水位。')
        : pick('Review river trends; normal readings do not rule out local flooding.', 'Semak trend sungai; bacaan normal tidak menolak kemungkinan banjir setempat.', '查看河流水位趋势；正常读数不能排除局部积水。'),
    warnings.uncertain
      ? pick('Check the official MET bulletin. A verified warning status is unavailable.', 'Semak buletin rasmi MET. Status amaran yang disahkan tidak tersedia.', '请核对气象局官方公告。已核实的警报状态暂不可用。')
      : warnings.state === 'active'
        ? pick('Read the MET bulletins mentioning the region. Verify the areas and times that apply.', 'Baca buletin MET yang menyebut rantau ini. Sahkan kawasan dan tempoh yang terlibat.', '阅读提到本区域的气象局公告，核实适用地点和时段。')
        : pick('No current MET bulletin in this snapshot mentions the region. Keep checking official updates.', 'Tiada buletin MET semasa dalam petikan data ini yang menyebut rantau ini. Terus semak kemas kini rasmi.', '此快照中暂无提到本区域的有效气象局公告。请继续关注官方更新。'),
    pick('Confirm priority locations and responsibilities at shift handover. Marks here are personal, not dispatched jobs.', 'Sahkan lokasi keutamaan dan tanggungjawab semasa pertukaran syif. Tanda di sini bersifat peribadi, bukan arahan kerja.', '交班时确认重点地点与负责人。此处任务标记仅供个人记录，不代表已派工。'),
  ];
  const next = [
    rain === null ? pick('Rain forecast unavailable.', 'Ramalan hujan tidak tersedia.', '降雨预测暂不可用。')
      : pick(`Modelled rain, next 6 hours: ${rain} mm. Check drains and field conditions.`, `Ramalan model hujan, 6 jam akan datang: ${rain} mm. Semak saliran dan keadaan lapangan.`, `未来6小时模型预测降雨：${rain}毫米。检查排水设施与现场情况。`),
    aqi === null ? pick('Air-quality model unavailable.', 'Model kualiti udara tidak tersedia.', '空气质量模型暂不可用。')
      : pick(`Modelled AQI: ${aqi}. Compare with DOE ground observations before issuing advice.`, `AQI model: ${aqi}. Bandingkan dengan pemerhatian darat JAS sebelum mengeluarkan nasihat.`, `模型AQI：${aqi}。发布建议前，请与环境局地面监测数据核对。`),
  ];
  const blind = [
    ...(h.outdatedReadings ? [pick(`River readings needing a time check: ${h.outdatedReadings}/${h.count}. Review window: 2 hours, not an agency standard.`, `Bacaan sungai yang perlu disemak masanya: ${h.outdatedReadings}/${h.count}. Tempoh semakan: 2 jam, bukan piawaian agensi.`, `需核对时间的河流水位读数：${h.outdatedReadings}/${h.count}。复核窗口为2小时，并非官方标准。`)] : []),
    pick('Snapshot refresh does not replace checking each observation time.', 'Kemas kini snapshot tidak menggantikan semakan masa setiap pemerhatian.', '刷新快照不能代替核对每条观测记录的时间。'),
  ];
  if (p.forecast?.status !== 'live') blind.push(pick('Experimental long-range forecast is not current; do not use it for today’s decisions.', 'Ramalan eksperimen jangka panjang tidak terkini; jangan gunakannya untuk keputusan hari ini.', '实验性长期预测未更新，请勿用于今天的决策。'));
  return { now, next, blind };
}
