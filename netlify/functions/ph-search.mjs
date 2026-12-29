// Netlify Function: holt Pornhub-Suchtreffer serverseitig und liefert die Videoliste als JSON.
// Aufruf: /.netlify/functions/ph-search?search=...
const TARGET = "https://www.pornhub.org/video/search?search=";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

function decode(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function parseItems(html) {
  const out = [];
  const blocks = html.match(/<li[^>]*class="[^"]*pcVideoListItem[^"]*"[\s\S]*?<\/li>/g) || [];
  for (const b of blocks) {
    const vk = b.match(/viewkey=([A-Za-z0-9]+)/);
    if (!vk) continue;
    const a = b.match(/<a[^>]*class="[^"]*linkVideoThumb[^"]*"[^>]*>/);
    const titleM = (a && a[0].match(/\btitle="([^"]*)"/)) || b.match(/<img[^>]*\balt="([^"]*)"/);
    const img = b.match(/<img[^>]*>/);
    let thumb = "";
    if (img) {
      const m = img[0].match(/\bsrc="([^"]+)"/) || img[0].match(/\bdata-image="([^"]+)"/);
      if (m) thumb = decode(m[1]);
    }
    const durM = b.match(/<var[^>]*class="[^"]*\bduration\b[^"]*"[^>]*>([^<]*)<\/var>/);
    out.push({
      vkey: vk[1],
      title: decode(titleM ? titleM[1] : vk[1]) || vk[1],
      thumb,
      dur: durM ? decode(durM[1]) : "",
    });
  }
  return out;
}

export default async (req) => {
  const url = new URL(req.url);
  const q = (url.searchParams.get("search") || "").trim();
  const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  if (!q) return new Response(JSON.stringify({ items: [] }), { status: 400, headers });
  try {
    const r = await fetch(TARGET + encodeURIComponent(q), {
      headers: {
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9,de;q=0.8",
      },
    });
    if (!r.ok) return new Response(JSON.stringify({ error: "upstream " + r.status, items: [] }), { status: 502, headers });
    const html = await r.text();
    const items = parseItems(html);
    return new Response(JSON.stringify({ items }), { status: 200, headers });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e), items: [] }), { status: 502, headers });
  }
};
