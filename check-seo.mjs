import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const liveOrigin = process.argv[2] ? new URL(process.argv[2]).origin : '';
const localOrigin = 'https://local-build.example';
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
const configuredOrigin = process.env.SITE_URL?.trim() ||
  (process.env.VERCEL_ENV === 'production' && productionHost ? `https://${productionHost}` : '');
const expectedOrigin = liveOrigin || (configuredOrigin ? new URL(configuredOrigin).origin : '');
const origin = expectedOrigin || localOrigin;
const read = path => readFile(join('dist', path.endsWith('/') ? `${path}index.html` : path), 'utf8');
const routes = JSON.parse(await readFile('routes.json', 'utf8'));
const config = JSON.parse(await readFile('site.config.json', 'utf8'));
const vercel = JSON.parse(await readFile('vercel.json', 'utf8'));
const product = config.products.aiCaller;
const previewKinds = new Set(['login', 'forgot', 'dashboard']);
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
const attributes = (html, name) => [...html.matchAll(new RegExp(`\\b${name}="([^"]*)"`, 'gi'))]
  .map(([, value]) => value.replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
const meta = (html, name) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]+)"`, 'g')) || [];

async function fetchPage(path, userAgent) {
  return fetch(origin + path, {
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
    headers: userAgent ? { 'user-agent': userAgent } : undefined
  });
}

async function load(path) {
  if (!liveOrigin) return read(path);
  const response = await fetchPage(path);
  check(response.status === 200, `${path}: expected HTTP 200, received ${response.status}`);
  return response.text();
}

const entries = [{ path: '/' }, ...routes.map(route => ({
  ...route,
  path: route.path === '{productPath}' ? product.path : route.path
}))];
const htmlByPath = new Map(await Promise.all(entries.map(async ({ path }) => [path, await load(path)])));
const idsByPath = new Map([...htmlByPath].map(([path, html]) => [path, new Set(attributes(html, 'id'))]));
const titles = new Set();
const descriptions = new Set();
const references = new Set();

for (const { path, kind } of entries) {
  const html = htmlByPath.get(path);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const descriptionsOnPage = meta(html, 'description');
  const noindex = /<meta name="robots" content="noindex\b/.test(html);
  check(title && !titles.has(title), `${path}: missing or duplicate title`);
  check(descriptionsOnPage.length === 1 && !descriptions.has(descriptionsOnPage[0]), `${path}: missing or duplicate description`);
  titles.add(title);
  descriptions.add(descriptionsOnPage[0]);
  check([...html.matchAll(/<h1[\s>]/g)].length === 1, `${path}: expected one main heading`);
  for (const property of ['og:type', 'og:title', 'og:description', 'og:site_name']) {
    check(meta(html, property).length === 1, `${path}: missing or duplicate ${property}`);
  }
  check(noindex === previewKinds.has(kind), `${path}: unexpected indexing policy`);
  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(([, value]) => value);
  if (expectedOrigin) {
    check(canonicals.length === 1 && canonicals[0] === origin + path, `${path}: invalid canonical URL`);
    check(meta(html, 'og:url')[0]?.includes(`"${origin + path}"`), `${path}: og:url and canonical differ`);
    const ogImage = meta(html, 'og:image');
    check(ogImage.length === 1 && attributes(ogImage[0], 'content')[0] === origin + '/agentris_logo.jpeg',
      `${path}: missing or invalid Open Graph image`);
  } else {
    check(canonicals.length === 0, `${path}: unexpected canonical in local build`);
  }
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!noindex) check(jsonLd.length === 1, `${path}: missing or duplicate JSON-LD`);
  for (const [, body] of jsonLd) {
    try {
      const schema = JSON.parse(body);
      check(schema['@context'] === 'https://schema.org' && schema['@graph']?.every(item => item['@type']),
        `${path}: invalid Schema.org graph`);
      if (expectedOrigin) {
        check(schema['@graph']?.some(item => item.url === origin + path), `${path}: missing canonical URL in structured data`);
      }
    } catch {
      errors.push(`${path}: malformed JSON-LD`);
    }
  }
  for (const [image] of html.matchAll(/<img\b[^>]*>/gi)) {
    check(attributes(image, 'alt').length === 1, `${path}: image missing alt attribute: ${image}`);
  }
  for (const [tag] of html.matchAll(/<(?:a|link|img|script|video|source)\b[^>]*>/gi)) {
    for (const reference of ['href', 'src', 'poster', 'data-video-src'].flatMap(name => attributes(tag, name))) {
      const target = new URL(reference, origin + path);
      if (target.origin !== origin) continue;
      if (target.pathname.endsWith('/')) {
        const ids = idsByPath.get(target.pathname);
        check(ids && (!target.hash || ids.has(decodeURIComponent(target.hash.slice(1)))),
          `${path}: broken internal link ${reference}`);
      } else {
        references.add(target.pathname);
      }
    }
  }
}

await Promise.all([...references].map(async path => {
  if (liveOrigin) {
    const response = await fetch(origin + path, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(10000) });
    check(response.status === 200, `${path}: asset returned HTTP ${response.status}`);
  } else {
    check(await stat(join('dist', path)).then(item => item.isFile(), () => false), `${path}: missing local asset`);
  }
}));

const robots = await load('/robots.txt');
for (const [agent, rule] of [['*', 'Allow: /'], ['OAI-SearchBot', 'Allow: /'], ['ChatGPT-User', 'Allow: /'], ['GPTBot', 'Disallow: /']]) {
  const exactGroup = robots.replace(/\r/g, '').split(/\n\s*\n/).find(group => group.split('\n').includes(`User-agent: ${agent}`));
  const rules = exactGroup?.split('\n').filter(line => /^(?:Allow|Disallow):/i.test(line));
  check(rules?.length === 1 && rules[0] === rule, `robots.txt: unexpected rules for ${agent}`);
}
check(!/^User-agent:\s*(?:Googlebot|Bingbot)\s*$/im.test(robots),
  'robots.txt: Googlebot and Bingbot should inherit the public crawl rules');
if (expectedOrigin) {
  const sitemap = await load('/sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  const expected = entries.filter(({ kind }) => !previewKinds.has(kind)).map(({ path }) => origin + path);
  check(robots.includes(`Sitemap: ${origin}/sitemap.xml`), 'robots.txt: sitemap URL missing');
  check(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') &&
    sitemap.trimEnd().endsWith('</urlset>') && urls.length === expected.length &&
    expected.every(url => urls.includes(url)), 'sitemap.xml: public URL list is incorrect');
}

const discovery = await load('/llms.txt');
for (const html of [htmlByPath.get('/'), htmlByPath.get('/products/'), htmlByPath.get(product.path), discovery]) {
  check(html.toLowerCase().includes(product.name.toLowerCase()) &&
    html.toLowerCase().includes(product.availability.toLowerCase()), `${product.name}: missing or inconsistent product availability`);
}
check(discovery.includes(config.connect.businessEmail) && discovery.includes(config.connect.businessPhoneDisplay),
  'llms.txt: contact details differ from site configuration');
check(vercel.trailingSlash === true, 'vercel.json: trailing-slash redirect policy is missing');

if (liveOrigin) {
  for (const agent of ['Googlebot', 'bingbot', 'OAI-SearchBot', 'ChatGPT-User']) {
    const response = await fetchPage('/contact/', agent);
    const html = await response.text();
    check(response.status === 200 && html.includes('id="contact-title"') &&
      !/noindex/i.test(response.headers.get('x-robots-tag') || ''),
      `/contact/: blocked or not indexable when using ${agent} user agent`);
  }
  const redirect = await fetchPage('/contact');
  const destination = redirect.headers.get('location');
  check([301, 308].includes(redirect.status) && destination && new URL(destination, origin).href === origin + '/contact/',
    '/contact: expected permanent redirect to /contact/');
  await redirect.body?.cancel();
  const missing = await fetchPage('/seo-check-nonexistent-page/');
  check(missing.status === 404, 'Missing page must return HTTP 404');
  await missing.body?.cancel();
}

if (!product.reviewBy || product.reviewBy < new Date().toISOString().slice(0, 10)) {
  console.warn(`Review the published availability of ${product.name} in site.config.json.`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`SEO checks passed for ${entries.length} pages (${liveOrigin ? 'live site' : expectedOrigin ? 'production build' : 'local build'}).`);
}
