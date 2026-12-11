// Builds one static Arabic page per product (apps/<id>/index.html), the hub apps/index.html
// and sitemap.xml, from js/products.js + tools/seo-copy.mjs. Run from the repo root:
//   node tools/build-seo-pages.mjs
// Re-run after every change to js/products.js, then commit the generated files.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { COPY } from "./seo-copy.mjs";

const SITE = "https://trendix-market.com";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

const ctx = {};
vm.createContext(ctx);
vm.runInContext(read("js/products.js") + "\nthis.CATEGORIES = CATEGORIES; this.PRODUCTS = PRODUCTS;", ctx);
const { CATEGORIES, PRODUCTS } = ctx;
const WA = (read("js/i18n.js").match(/WA_NUMBER\s*=\s*"(\d+)"/) || [])[1];
if (!WA) throw new Error("WA_NUMBER not found in js/i18n.js");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wa = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
const catName = (key) => (CATEGORIES.find((c) => c.key === key) || {}).nameAr || "";
const minPrice = (p) => Math.min(...p.plans.map((x) => x.price));

const pages = PRODUCTS.filter((p) => COPY[p.id] && !COPY[p.id].skip && !p.outOfStock);
const missing = PRODUCTS.filter((p) => !COPY[p.id]).map((p) => p.id);
const skipped = PRODUCTS.filter((p) => (COPY[p.id] && COPY[p.id].skip) || p.outOfStock).map((p) => p.id);

const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="18" height="18"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.33 4.95L2.05 22l5.3-1.39a9.9 9.9 0 0 0 4.69 1.2h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.05c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.92-4.66-4.1-.13-.18-1.1-1.47-1.1-2.8 0-1.33.7-1.99.95-2.26.24-.27.53-.34.71-.34l.51.01c.16.01.38-.06.6.46.24.55.8 1.9.87 2.04.07.14.12.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.12.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.6-.14.25.09 1.58.75 1.85.88.27.14.45.2.52.32.07.11.07.66-.17 1.34z"/></svg>';

function shell({ title, desc, url, body, jsonld, ogImage }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#090c14">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Trendix">
<meta property="og:locale" content="ar_AR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage || SITE + "/assets/og-image.jpg"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/styles.css">
<link rel="stylesheet" href="/css/seo-pages.css">
${jsonld.map(ld).join("\n")}
</head>
<body class="seo-page">
<header class="sp-header">
  <div class="container sp-header-row">
    <a class="brand" href="/" aria-label="ترينديكس، الصفحة الرئيسية">
      <img class="brand-mark" src="/assets/logo-mark.png" alt="" width="34" height="34">
      <span class="brand-word">TRENDIX</span>
    </a>
    <nav class="sp-nav" aria-label="روابط">
      <a href="/apps/">كل التطبيقات</a>
      <a class="btn btn-whatsapp btn-sm" href="${esc(wa("مرحبا ترينديكس! حابب اطلب اشتراك."))}" target="_blank" rel="noopener">${WA_ICON}<span>اطلب على واتساب</span></a>
    </nav>
  </div>
</header>
<main id="main" class="container sp-main">
${body}
</main>
<footer class="sp-footer">
  <div class="container">
    <p><a href="/">ترينديكس</a> · <a href="/apps/">كل التطبيقات</a> · اشتراكات التطبيقات بدون فيزا، والطلب على واتساب.</p>
    <p class="sp-dim">ترينديكس خدمة مستقلة، وليست تابعة رسميًا لأي من الشركات أو المنصات المذكورة. الأسماء والشعارات ملك أصحابها.</p>
  </div>
</footer>
</body>
</html>
`;
}

const STEPS = [
  ["أرسل لنا طلبك", "اكتب اسم التطبيق والخطة على واتساب، رسالة واحدة تكفي."],
  ["نؤكد لك السعر", "نرد عليك بالسعر النهائي وبطرق الدفع المتوفرة في بلدك."],
  ["ادفع بالطريقة التي تناسبك", "كاش أو حوالة محلية أو أي وسيلة متوفرة لديك، من دون بطاقة دولية."],
  ["نفعّل اشتراكك", "فريقنا ينفّذ الطلب يدويًا ويؤكد لك فور جاهزيته."]
];

function faqFor(p) {
  return [
    [`هل أحتاج فيزا أو ماستركارد لاشتراك ${p.name}؟`, "لا. ترسل لنا طلبك على واتساب وتدفع بالطريقة المتوفرة لديك محليًا، ونحن نتكفّل بالدفع من طرفنا."],
    [`كم يستغرق تفعيل ${p.name}؟`, "كل طلب يُنفَّذ يدويًا، وأغلب الطلبات تتسعّر خلال دقائق وتتفعّل في اليوم نفسه."],
    [`هل ترينديكس تابع رسميًا لـ ${p.name}؟`, "لا. ترينديكس خدمة مستقلة تساعدك على الحصول على الاشتراك من دون بطاقة دولية، وليست تابعة رسميًا لأي منصة."],
    ["ماذا لو واجهت مشكلة بعد التفعيل؟", "تواصل معنا في محادثة واتساب نفسها، وفريقنا يتابع معك حتى تُحل المشكلة."]
  ];
}

function productPage(p) {
  const c = COPY[p.id];
  const url = `${SITE}/apps/${p.id}/`;
  const from = minPrice(p);
  const title = c.title || `اشتراك ${p.name} بدون فيزا | ترينديكس`;
  const desc = `اشترك في ${p.name} (${c.ar}) من دون بطاقة دولية، ابتداءً من $${from}. اطلب على واتساب وادفع بالطريقة المتوفرة لديك، ونفعّله لك غالبًا في اليوم نفسه.`;
  const img = p.logo ? `${SITE}/assets/icons/${p.logo}` : `${SITE}/assets/og-image.jpg`;
  const faq = [...(c.faq || []), ...faqFor(p)];
  const related = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id && pages.includes(x)).slice(0, 6);

  const plans = p.plans.map((pl) => `
      <li class="sp-plan">
        <div><strong>${esc(pl.labelAr || pl.label)}</strong></div>
        <div class="sp-price"><bdi dir="ltr">$${pl.price}</bdi></div>
        <a class="btn btn-whatsapp btn-sm" href="${esc(wa(`مرحبا ترينديكس! بدي اطلب ${p.name} (${pl.labelAr || pl.label}) بسعر $${pl.price}.`))}" target="_blank" rel="noopener">${WA_ICON}<span>اطلب هذه الخطة</span></a>
      </li>`).join("");

  const body = `
  <nav class="sp-crumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> <span>›</span> <a href="/apps/">كل التطبيقات</a> <span>›</span> <span>${esc(p.name)}</span></nav>
  <section class="sp-hero">
    ${p.logo ? `<img class="sp-logo" src="/assets/icons/${esc(p.logo)}" alt="شعار ${esc(p.name)}" width="72" height="72">` : ""}
    <div>
      <h1>${esc(c.h1 || `اشتراك ${p.name} بدون فيزا`)}</h1>
      <p class="sp-lead">${esc(c.pitch)}</p>
      <p class="sp-sub">${esc(c.ar)} · ${esc(catName(p.category))} · ابتداءً من <strong><bdi dir="ltr">$${from}</bdi></strong></p>
    </div>
  </section>

${c.gets ? `
  <section class="sp-block" aria-labelledby="gets">
    <h2 id="gets">ماذا تحصل عليه مع ${esc(p.name)}؟</h2>
    <ul class="sp-gets">${c.gets.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>
    <p class="sp-note">المزايا تحددها الشركة المالكة للتطبيق وقد تتغيّر، ونؤكد لك تفاصيل خطتك قبل الدفع.</p>
  </section>
` : ""}  <section class="sp-block" aria-labelledby="plans">
    <h2 id="plans">الخطط والأسعار</h2>
    <ul class="sp-plans">${plans}
    </ul>
    <p class="sp-note">الأسعار بالدولار، ونؤكد لك السعر النهائي بعملتك المحلية قبل الدفع.</p>
  </section>

  <section class="sp-block" aria-labelledby="how">
    <h2 id="how">كيف تحصل على ${esc(p.name)} من دون بطاقة دولية؟</h2>
    <ol class="sp-steps">${STEPS.map(([t, d]) => `<li><strong>${t}</strong><span>${d}</span></li>`).join("")}</ol>
  </section>

  <section class="sp-block" aria-labelledby="faq">
    <h2 id="faq">أسئلة شائعة عن اشتراك ${esc(p.name)}</h2>
    ${faq.map(([q, a]) => `<details class="sp-faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n    ")}
  </section>
${related.length ? `
  <section class="sp-block" aria-labelledby="more">
    <h2 id="more">اشتراكات أخرى في ${esc(catName(p.category))}</h2>
    <ul class="sp-related">${related.map((r) => `<li><a href="/apps/${r.id}/">اشتراك ${esc(r.name)}</a></li>`).join("")}</ul>
  </section>` : ""}`;

  const jsonld = [
    {
      "@context": "https://schema.org", "@type": "Product",
      name: `اشتراك ${p.name}`, description: c.pitch, image: img, url,
      offers: p.plans.map((pl) => ({
        "@type": "Offer", name: pl.labelAr || pl.label, price: String(pl.price), priceCurrency: "USD",
        availability: "https://schema.org/InStock", url,
        seller: { "@type": "Organization", name: "Trendix" }
      }))
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: "كل التطبيقات", item: SITE + "/apps/" },
        { "@type": "ListItem", position: 3, name: p.name, item: url }
      ]
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))
    }
  ];
  return shell({ title, desc, url, body, jsonld });
}

function hubPage() {
  const url = `${SITE}/apps/`;
  const title = "كل الاشتراكات والتطبيقات بدون فيزا | ترينديكس";
  const desc = `${pages.length} تطبيقًا واشتراكًا مثل ChatGPT وCanva وCapCut وAdobe وYouTube Premium، من دون بطاقة دولية وبأسعار أوفر من الرسمية. اختر تطبيقك واطلبه على واتساب.`;
  const groups = CATEGORIES.filter((c) => c.key !== "top").map((c) => {
    const items = pages.filter((p) => p.category === c.key);
    if (!items.length) return "";
    return `
  <section class="sp-block">
    <h2>${esc(c.nameAr)}</h2>
    <ul class="sp-grid">${items.map((p) => `
      <li><a class="sp-card" href="/apps/${p.id}/">${p.logo ? `<img src="/assets/icons/${esc(p.logo)}" alt="" width="40" height="40" loading="lazy">` : ""}<span><strong>${esc(p.name)}</strong><small>ابتداءً من <bdi dir="ltr">$${minPrice(p)}</bdi></small></span></a></li>`).join("")}
    </ul>
  </section>`;
  }).join("");
  const body = `
  <nav class="sp-crumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> <span>›</span> <span>كل التطبيقات</span></nav>
  <section class="sp-hero"><div>
    <h1>كل الاشتراكات والتطبيقات بدون فيزا</h1>
    <p class="sp-lead">اختر التطبيق الذي تحتاجه، وأرسل طلبك على واتساب، وادفع بالطريقة المتوفرة لديك. ونحن نتكفّل بالباقي.</p>
  </div></section>${groups}`;
  const jsonld = [{
    "@context": "https://schema.org", "@type": "ItemList", name: title,
    itemListElement: pages.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/apps/${p.id}/`, name: `اشتراك ${p.name}` }))
  }];
  return shell({ title, desc, url, body, jsonld });
}

// --- write -----------------------------------------------------------------
const appsDir = path.join(ROOT, "apps");
fs.rmSync(appsDir, { recursive: true, force: true });
for (const p of pages) {
  fs.mkdirSync(path.join(appsDir, p.id), { recursive: true });
  fs.writeFileSync(path.join(appsDir, p.id, "index.html"), productPage(p));
}
fs.writeFileSync(path.join(appsDir, "index.html"), hubPage());

const today = new Date().toISOString().slice(0, 10);
const urls = [SITE + "/", SITE + "/apps/", ...pages.map((p) => `${SITE}/apps/${p.id}/`)];
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join("\n") + "\n</urlset>\n");

// The catalog (js/catalog.js) links a card's name only when its page exists.
fs.writeFileSync(path.join(ROOT, "js/seo-pages.js"),
  "/* Generated by tools/build-seo-pages.mjs: products that have a page at apps/<id>/ */\n" +
  "const SEO_PAGES = " + JSON.stringify(pages.map((p) => p.id)) + ";\n");

console.log(`pages: ${pages.length}, hub: 1, sitemap urls: ${urls.length}`);
if (skipped.length) console.log("no page (skip or out of stock):", skipped.join(", "));
if (missing.length) console.log("NO COPY (add to tools/seo-copy.mjs):", missing.join(", "));
