// MET uses Malaysian local times when no offset is supplied.
export function malaysiaTime(value) {
  if (typeof value !== "string") return NaN;
  const local = value.trim().match(/^(\d{2})-(\d{2})-(\d{4})\s+(.*)$/);
  const iso = local ? `${local[3]}-${local[2]}-${local[1]}T${local[4]}` : value.trim().replace(" ", "T");
  const match = iso.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i);
  if (!match) return NaN;
  const [, date, hour, minute, second = "00", fraction = "", zone = "+08:00"] = match;
  const day = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date
    || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return NaN;
  return Date.parse(`${date}T${hour}:${minute}:${second}${fraction}${zone}`);
}

export function normalizeMetWeather(warnings, forecasts, now = Date.now()) {
  const searchableText = w => [w?.heading_en, w?.text_en, w?.heading_bm, w?.text_bm]
    .filter(field => typeof field === "string").join(" ").trim();
  const validWarning = w => {
    const start = malaysiaTime(w?.valid_from), end = malaysiaTime(w?.valid_to);
    return Number.isFinite(start) && Number.isFinite(end) && start <= end && !!searchableText(w);
  };
  // MET keeps an undated "No Advisory" row in the feed when there is no cyclone.
  // It says nothing is wrong; it must not make the real warnings look unverified.
  const allClear = w => /^\s*(no advisory|tiada (nasihat|amaran))\s*$/i.test(w?.heading_en || w?.heading_bm || "")
    && /\b(no tropical cyclone|tiada (sistem )?siklon tropika)\b/i.test(searchableText(w));
  const records = (Array.isArray(warnings) ? warnings : []).filter(w => !allClear(w));
  const dated = records.filter(validWarning);
  const warningsKnown = Array.isArray(warnings) && dated.length === records.length;
  const active = dated.filter(w =>
    now >= malaysiaTime(w.valid_from) && now <= malaysiaTime(w.valid_to));
  // Agency warning rows contain bulletin text, not geocoded affected places.
  const regional = w => /\b(sarawak|kuching|padawan|batu kawa(?:h)?|serian|siburan|(?:kota )?samarahan)\b/i
    .test(searchableText(w));
  const relevant = active.filter(regional);
  const toItem = w => ({
    heading: w.heading_en || w.heading_bm || "MET Malaysia",
    text: w.text_en || w.text_bm || "", instruction: w.instruction_en || w.instruction_bm || "",
    headingBm: w.heading_bm || "", textBm: w.text_bm || "", instructionBm: w.instruction_bm || "",
    issued: w.warning_issue?.issued || null,
    validFrom: w.valid_from, validTo: w.valid_to,
  });
  const today = new Date(now + 8 * 3600000).toISOString().slice(0, 10);
  const forecast = Array.isArray(forecasts) ? forecasts
    .filter(f => /kuching/i.test(f?.location?.location_name || "") && f.date >= today
      && typeof f.summary_forecast === "string")
    .sort((a, b) => a.date.localeCompare(b.date))[0] : null;
  return {
    status: warningsKnown ? (relevant.length ? "live" : "clear") : dated.length ? "partial" : "unavailable",
    updatedAt: new Date(now).toISOString(),
    activeCount: warningsKnown || dated.length ? relevant.length : null,
    allActiveCount: warningsKnown || dated.length ? active.length : null,
    scope: "regional-text",
    sourceUrl: "https://www.met.gov.my/en/cuaca/amaran/",
    unknownValidityCount: records.length - dated.length,
    undatedItems: records.filter(w => !validWarning(w)).map(w => ({
      heading: w?.heading_en || w?.heading_bm || "MET Malaysia", text: w?.text_en || w?.text_bm || "",
      issued: w?.warning_issue?.issued || null,
    })),
    items: relevant.slice(0, 3).map(toItem),
    // Retain future windows too so the same snapshot can be read across a
    // start/end boundary without carrying forward the original active count.
    bulletins: dated.filter(w => malaysiaTime(w.valid_to) >= now && regional(w)).map(toItem),
    forecast: {
      status: forecast ? "live" : "unavailable",
      date: forecast?.date || null, language: "ms",
      text: forecast?.summary_forecast || null,
      hasRain: forecast ? /hujan|ribut petir/i.test(forecast.summary_forecast)
        && !/\btiada hujan\b/i.test(forecast.summary_forecast) : null,
    },
  };
}
