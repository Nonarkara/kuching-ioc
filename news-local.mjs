export const LOCAL_NEWS_RE = /kuching|padawan|batu kawa|petra jaya|siburan|stutong|penrissen|sarawak|3rd mile|batu kitang|satok|santubong|samariang|kota sentosa|samarahan|serian|siniawan|taman matang|jalan matang|pekan bau|古晋|砂拉越|巴达旺|峇都加瓦|石角/i;

// Council notices are local by definition. State broadcasters carry national news too,
// and their own name says "Sarawak", so only their headline counts.
export function isLocalHeadline({ title, source = "", link = "", isOfficial }) {
  if (/\b(MPP|MBKS|DBKU)\b/.test(source)) return true;
  // "Berita Sarawak" is a section page, not a story.
  if (/^(berita|news)\s+[a-z]+$/i.test(title.trim())) return false;
  return LOCAL_NEWS_RE.test(isOfficial === true ? title : `${title} ${source} ${link}`);
}
