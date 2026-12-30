import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { renderHome } from './home.mjs';
import { renderContact } from './contact.mjs';

const out = join(process.cwd(), 'dist');
const config = JSON.parse(await readFile('site.config.json', 'utf8'));
const product = config.products.aiCaller;
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
const suppliedBase = process.env.SITE_URL?.trim() ||
  (process.env.VERCEL_ENV === 'production' && productionHost ? `https://${productionHost}` : '');
const analyticsId = (process.env.GA4_MEASUREMENT_ID || '').trim();
if (analyticsId && !/^G-[A-Z0-9]+$/.test(analyticsId)) throw new Error('Use a valid GA4_MEASUREMENT_ID.');
let base = '';
if (suppliedBase) {
  const parsed = new URL(suppliedBase);
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('SITE_URL must use http or https.');
  if (parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password) throw new Error('SITE_URL must be the approved site origin, without credentials, a path, query, or fragment.');
  base = parsed.origin;
}
const productTokens = {
  productName: product.name,
  productPath: product.path,
  productAvailability: product.availability,
  productSummary: product.summary
};
const routes = JSON.parse(await readFile('routes.json', 'utf8'), (_, value) =>
  typeof value === 'string' ? value.replace(/\{(product\w+)\}/g, (token, key) => productTokens[key] ?? token) : value
);
const demoKinds = new Set(['login', 'forgot', 'dashboard']);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function renderFooter() {
  const connect = config.connect || {};
  const socials = [
    ['LinkedIn', connect.linkedinUrl],
    ['Instagram', connect.instagramUrl],
    ['GitHub', connect.githubUrl]
  ].flatMap(([label, value]) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? [`<a href="${escapeHtml(url.href)}" target="_blank" rel="noreferrer" aria-label="AGENTRIXS on ${label}">${label}</a>`] : [];
    } catch { return []; }
  });
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(connect.businessEmail || '') ? connect.businessEmail : '';
  const connectItems = [
    '<a href="/contact/">Project enquiries</a>',
    ...socials
  ];
  return `<footer class="site-footer">
  <div class="site-footer-main">
    <div class="site-footer-brand">
      <a class="footer-wordmark" href="/" aria-label="${escapeHtml(config.footer.name)} home">${escapeHtml(config.footer.name)}</a>
      <p>${escapeHtml(config.footer.tagline)}<br>${escapeHtml(config.footer.operator)}</p>
      <address>
        CIN: ${escapeHtml(config.footer.cin)}<br>
        Registered Office: ${escapeHtml(config.footer.address)}${config.footer.officeAddress ? `<br>Office: ${escapeHtml(config.footer.officeAddress)}` : ''}${email ? `<br>Email: <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>` : ''}
        <br>Phone: <a href="tel:${escapeHtml(connect.businessPhone)}">${escapeHtml(connect.businessPhoneDisplay)}</a>
      </address>
    </div>
    <nav class="site-footer-columns" aria-label="Footer navigation">
      <div class="footer-column"><h2>Pages</h2><a href="/">Home</a><a href="/services/">Services</a><a href="/products/">Products</a><a href="/about/">About</a><a href="/contact/">Contact</a></div>
      <div class="footer-column"><h2>Services</h2><a href="/services/ai-automation/">AI &amp; Intelligent Automation</a><a href="/services/software-engineering/">Software &amp; Product Engineering</a><a href="/services/product-design/">Product Design &amp; Engineering Support</a></div>
      <div class="footer-column"><h2>Connect</h2>${connectItems.join('')}</div>
      <div class="footer-column"><h2>Account</h2><a href="/login/">Login</a><a href="/forgot-password/">Forgot Password</a></div>
    </nav>
  </div>
  <div class="site-footer-bottom">
    <span>© <span id="year"></span> ${escapeHtml(config.footer.name)}. All rights reserved.</span>
    <nav aria-label="Legal and page controls"><a href="/privacy-policy/">Privacy</a><a href="/terms/">Terms</a><a href="/refund-policy/">Refund Policy</a><a href="/contact/">Contact</a><a href="#top">Back to Top <span aria-hidden="true">↑</span></a></nav>
  </div>
</footer>`;
}
function renderLogin() {
  return `<section class="demo-access">
    <div class="demo-access-copy">
      <span class="section-kicker">A LOOK INSIDE</span>
      <h2>Project work, made <em>clear.</em></h2>
      <p>A possible client space for project updates, shared files and next steps.</p>
    </div>
    <div class="access-card">
      <span class="preview-tag">DEMO ONLY</span>
      <p class="section-kicker">AGENTRIXS / CLIENT AREA</p>
      <h2>Welcome to the preview.</h2>
      <p>This demo opens a static dashboard layout. It does not sign you in or access an account.</p>
      <a class="button dark" href="/dashboard-preview/">Open dashboard preview <span aria-hidden="true">↗</span></a>
      <a class="access-sub-link" href="/forgot-password/">Forgot password?</a>
    </div>
  </section>`;
}
function renderForgotPassword() {
  return `<section class="demo-access"><div class="demo-access-copy"><span class="section-kicker">ACCOUNT ASSISTANCE / PREVIEW</span><h2>A recovery flow, <em>without email.</em></h2><p>This screen is for presentation only. Password recovery has not been connected to an account service.</p><div class="demo-notice"><strong>No email is sent</strong><span>The address is checked in your browser, then cleared. Nothing is transmitted or stored.</span></div></div><div class="access-card"><span class="preview-tag">FRONTEND DEMO</span><p class="section-kicker">PASSWORD HELP</p><h2>Forgot your password?</h2><p>Enter any valid email format to preview the confirmation state.</p><form class="reset-form" data-demo-reset onsubmit="return false"><label>Email address<input name="email" type="email" autocomplete="email" required></label><button class="button dark" type="submit">Preview confirmation <span aria-hidden="true">↗</span></button><p data-reset-status role="status" aria-live="polite"></p></form><a class="access-sub-link" href="/login/">Back to demo login</a></div></section>`;
}
function renderDashboard() {
  return `<section class="dashboard-preview"><aside class="dash-sidebar"><a class="wordmark" href="/">AGENTRIXS</a><span class="section-kicker">CLIENT PREVIEW</span><a class="dash-active" href="/dashboard-preview/">Overview</a><a href="/services/">Services</a><a href="/contact/">Project enquiries</a><a href="/login/">Exit preview</a><p>STATIC PRESENTATION<br>NO ACCOUNT CONNECTED</p></aside><div class="dash-main"><div class="dash-header"><div><span class="section-kicker">WORKSPACE / SAMPLE</span><h2>Project overview</h2></div><span class="preview-tag">ILLUSTRATIVE DATA</span></div><p class="dash-disclaimer">Sample interface only. No live client information, messages, or project tracking is connected.</p><div class="dash-cards"><article><span>WORKSPACE</span><strong>Sample preview</strong><small>Example content only</small></article><article><span>PROJECT STATUS</span><strong>Illustrative</strong><small>Not connected to delivery data</small></article><article><span>NEXT MILESTONE</span><strong>To be agreed</strong><small>Example interface state</small></article></div><section class="dash-table"><div class="dash-table-heading"><div><span class="section-kicker">RECENT ACTIVITY</span><h3>Example project items</h3></div><span class="preview-tag">SAMPLE</span></div><div class="dash-row dash-row-label"><span>ITEM</span><span>TYPE</span><span>STATUS</span><span>UPDATED</span></div><div class="dash-row"><span>Sample enquiry</span><span>Project discussion</span><span class="status-chip">Example</span><span>Preview only</span></div><div class="dash-row"><span>Sample milestone</span><span>Planning</span><span class="status-chip">Example</span><span>Preview only</span></div><div class="dash-row"><span>Sample file</span><span>Shared resource</span><span class="status-chip">Example</span><span>Preview only</span></div></section><a class="text-link" href="/login/">Return to demo login <span aria-hidden="true">↗</span></a></div></section>`;
}
function renderServiceFaq(route) {
  const entries = route.path === '/services/ai-automation/' ? [
    ['AI & AUTOMATION', 'What is a practical first AI use case?', 'A good first step is a bounded workflow with clear inputs, an owner and a measurable outcome. AGENTRIXS can help assess whether AI, automation or a simpler integration fits.'],
    ['AI & AUTOMATION', 'Can AI connect to our existing business systems?', 'Integrations can be scoped after reviewing the systems, available interfaces, data and security requirements. Compatibility is assessed case by case.'],
    ['DELIVERY', 'How do you approach implementation?', 'Work can include discovery, solution design, implementation, integration and ongoing support, with scope agreed for the project.']
  ] : route.path === '/services/software-engineering/' ? [
    ['SOFTWARE ENGINEERING', 'Can AGENTRIXS build on an existing product?', 'Yes. The team can review your current software and discuss extending, integrating, modernizing or maintaining it.'],
    ['SOFTWARE ENGINEERING', 'What kinds of software can you work on?', 'Capabilities include web and mobile applications, SaaS, enterprise software, APIs and backend systems.'],
    ['DELIVERY', 'What happens before development starts?', 'Discovery and planning help clarify users, requirements, technical constraints, scope and milestones before design and development begin.']
  ] : [
    ['PRODUCT DESIGN & SUPPORT', 'Can you help improve a product that is already live?', 'Yes. Product design, prototypes, maintenance, performance optimization and technical support can be scoped around an existing experience.'],
    ['PRODUCT DESIGN & SUPPORT', 'Do you provide design and engineering together?', 'AGENTRIXS brings product design and engineering support together, with the work shaped to the project and team needs.'],
    ['DELIVERY', 'Can support continue after launch?', 'Deployment and ongoing support are part of the stated service capabilities; the arrangement is agreed for each engagement.']
  ];
  const items = entries.map(([group, question, answer], index) => `${index === 0 || group !== entries[index - 1][0] ? `<div class="faq-group-label">${escapeHtml(group)}</div>` : ''}<details><summary>${escapeHtml(question)}<span aria-hidden="true">＋</span></summary><div class="faq-answer"><p>${escapeHtml(answer)}</p></div></details>`).join('');
  return `<section class="faq section"><div class="section-kicker">COMMON QUESTIONS</div><div class="faq-content"><h2>Frequently Asked <em>Questions.</em></h2><p class="faq-intro">Answers to common questions about this service and how project work can take shape.</p>${items}</div></section>`;
}
function renderPolicy(route) {
  const email = escapeHtml(config.connect.businessEmail);
  const emailLink = `<a href="mailto:${email}">${email}</a>`;
  const contents = route.policy.sections.map(({ heading }, index) => `
          <li><a href="#clause-${index + 1}">${escapeHtml(heading.replace(/^\d+\.\s+/, ''))}</a></li>`).join('');
  const sections = route.policy.sections.map(({ heading, blocks }, index) => `
      <section class="policy-section" id="clause-${index + 1}">
        <h2>${escapeHtml(heading)}</h2>
        ${blocks.map(block => Array.isArray(block)
          ? `<ul>${block.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
          : `<p>${escapeHtml(block).replaceAll('{email}', () => emailLink)}</p>`).join('\n        ')}
      </section>`).join('');
  return `<main id="main-content" class="policy-page">
    <header class="policy-header">
      <h1>${escapeHtml(route.heading)}</h1>
      <p>${escapeHtml(config.footer.name)} · ${escapeHtml(config.footer.tagline)}<br>${escapeHtml(config.footer.operator)}</p>${route.policy.dates.length ? `
      <ul class="policy-dates" role="list">${route.policy.dates.map(date => `<li>${escapeHtml(date)}</li>`).join('')}</ul>` : ''}
    </header>
    <div class="policy-layout">
      <nav class="policy-contents" aria-labelledby="policy-contents-title">
        <details open>
          <summary id="policy-contents-title">Contents</summary>
          <ol>${contents}
          </ol>
        </details>
      </nav>
      <div class="policy-text">${route.body ? `
        <p class="policy-intro">${escapeHtml(route.body)}</p>` : ''}${sections}
      </div>
    </div>
  </main>`;
}
function renderServicesIntro(route) {
  return `<section class="services-intro" aria-labelledby="services-title">
    <div class="services-intro-panel">
      <h1 id="services-title">${escapeHtml(route.heading)}</h1>
      <p>${escapeHtml(route.body)}</p>
      <a class="services-intro-cta" href="/contact/">Start a Project <span aria-hidden="true">↗</span></a>
    </div>
  </section>`;
}

function renderStandardMain(route) {
  if (route.kind === 'contact') return renderContact(route, config, routes, escapeHtml);
  const cards = route.sections.map(([title, text, href], index) => `
    <a class="route-item" href="${href}"><span class="number">${String(index + 1).padStart(2, '0')}</span><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></div><span class="route-arrow" aria-hidden="true">↗</span></a>`).join('');
  const action = route.kind === 'login' ? ['/dashboard-preview/', 'Open dashboard preview'] : route.kind === 'forgot' ? ['/login/', 'Back to demo login'] : ['/contact/', 'Start a project'];
  const pageFeature = route.kind === 'login' ? renderLogin() : route.kind === 'forgot' ? renderForgotPassword() : route.kind === 'dashboard' ? renderDashboard() : '';
  const serviceFaq = route.path.startsWith('/services/') && route.path !== '/services/' ? renderServiceFaq(route) : '';
  const intro = route.kind === 'services' ? renderServicesIntro(route) : `<section class="route-hero"><p class="eyebrow"><i></i> ${escapeHtml(route.eyebrow)}</p><h1>${escapeHtml(route.heading)}</h1><p class="lede">${escapeHtml(route.body)}</p><div class="actions"><a class="button dark" href="${action[0]}">${escapeHtml(action[1])} <span aria-hidden="true">↗</span></a><a class="text-link" href="/services/">Explore services <span aria-hidden="true">↗</span></a></div></section>`;
  return `<main id="main-content">${intro}${pageFeature}<section class="route-content"><div class="section-kicker">${escapeHtml(route.title.toUpperCase())} / DETAILS</div><div class="route-items">${cards}</div></section>${serviceFaq}</main>`;
}
function pageSchema(page) {
  const pageType = { '/about/': 'AboutPage', '/contact/': 'ContactPage' }[page.path] || 'WebPage';
  const organization = {
    '@type': 'Organization',
    ...(base ? { '@id': base + '/#organization', url: base + '/' } : {}),
    name: config.companyName,
    email: config.connect.businessEmail,
    telephone: config.connect.businessPhone
  };
  const website = {
    '@type': 'WebSite',
    ...(base ? { '@id': base + '/#website', url: base + '/' } : {}),
    name: config.companyName,
    publisher: base ? { '@id': organization['@id'] } : organization
  };
  const schema = {
    '@type': pageType,
    ...(base ? { '@id': base + page.path + '#webpage', url: base + page.path } : {}),
    name: page.title,
    description: page.description,
    isPartOf: base ? { '@id': website['@id'] } : website
  };
  if (page.service) schema.mainEntity = {
    '@type': 'Service',
    name: page.service,
    description: page.description,
    provider: base ? { '@id': organization['@id'] } : organization,
    ...(base ? { url: base + page.path } : {})
  };
  return { '@context': 'https://schema.org', '@graph': base ? [organization, website, schema] : [schema] };
}

function renderVerificationTags(path) {
  if (path !== '/') return '';
  return Object.entries({
    'google-site-verification': process.env.GOOGLE_SITE_VERIFICATION,
    'msvalidate.01': process.env.BING_SITE_VERIFICATION
  }).filter(([, value]) => value?.trim())
    .map(([name, value]) => `\n  <meta name="${name}" content="${escapeHtml(value.trim())}">`).join('');
}

function renderPage(page) {
  const { path, title, description, socialDescription = description, main, noindex } = page;
  const companyName = escapeHtml(config.companyName);
  const analytics = base && analyticsId && !noindex ? `
  <script async src="https://www.googletagmanager.com/gtag/js?id=${analyticsId}"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', '${analyticsId}', {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
  </script>` : '';
  return `<!doctype html>
<!-- Generated by npm run build. Edit home.mjs, build.mjs or routes.json. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#f5f3ee">
  <meta name="description" content="${escapeHtml(description)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(socialDescription)}">
  <meta property="og:site_name" content="${companyName}">${base ? `
  <meta property="og:url" content="${escapeHtml(base + path)}">
  <meta property="og:image" content="${escapeHtml(base)}/agentris_logo.jpeg">
  <meta property="og:image:alt" content="${companyName} logo">` : ''}${noindex ? `
  <meta name="robots" content="noindex, follow">` : ''}${renderVerificationTags(path)}
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="/styles.css">
  <title>${escapeHtml(title)}</title>${base ? `
  <link rel="canonical" href="${escapeHtml(base + path)}">` : ''}${analytics}
</head>
<body id="top">
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="nav">
  <a class="wordmark" href="/" aria-label="${companyName} home"><img src="/agentris_logo.jpeg" alt="${companyName}" width="1536" height="1024"></a>
  <button class="menu" aria-expanded="false" aria-label="Open navigation" aria-controls="primary-navigation">Menu</button>
  <nav id="primary-navigation" aria-label="Main navigation">
    <a href="/services/">Services</a><a href="/products/">Products</a><a href="/about/">About</a><a href="/contact/">Contact</a>
    <a class="nav-cta" href="/contact/">Start a project <span aria-hidden="true">↗</span></a>
  </nav>
</header>
${main.replaceAll('AGENTRIXS', () => companyName)}
${renderFooter()}
<script src="/main.js" defer></script>
${noindex ? '' : `<script type="application/ld+json">${JSON.stringify(pageSchema(page)).replaceAll('<', '\\u003c')}</script>`}
</body>
</html>
`;
}

const pages = [
  {
    path: '/',
    title: `${config.companyName} — Engineering intelligent solutions`,
    description: `${config.companyName} is an AI-first technology company and enterprise software engineering partner. We build intelligent automation, business software and digital products.`,
    socialDescription: 'AI-powered solutions, enterprise software and digital products for ambitious businesses.',
    main: renderHome(escapeHtml, product)
  },
  ...routes.map(route => ({
    path: route.path,
    title: route.title.includes(config.companyName) ? route.title : `${route.title} — ${config.companyName}`,
    description: route.description.replaceAll('AGENTRIXS', () => config.companyName),
    noindex: demoKinds.has(route.kind),
    service: route.path.startsWith('/services/') && route.kind !== 'services' ? route.title : undefined,
    main: route.policy ? renderPolicy(route) : renderStandardMain(route)
  }))
];
for (const page of pages) {
  const file = join(out, page.path.slice(1), 'index.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, renderPage(page));
}
await cp('styles.css', join(out, 'styles.css'));
await cp('main.js', join(out, 'main.js'));
await cp('agentris_logo.jpeg', join(out, 'agentris_logo.jpeg'));
await cp('assets', join(out, 'assets'), { recursive: true });
const robots = (await readFile('robots.txt', 'utf8')).trimEnd();
await writeFile(join(out, 'robots.txt'), `${robots}${base ? `\n\nSitemap: ${base}/sitemap.xml` : ''}\n`);
const [services, products, about, contact] = ['/services/', '/products/', '/about/', '/contact/']
  .map(path => routes.find(route => route.path === path));
function discoveryLink(name, path, description) {
  return `- [${name}](${base}${path}): ${description}`;
}
const discovery = [
  `# ${config.companyName}`,
  `> ${config.companyName} is an ${config.positioning}.`,
  about.body,
  '## Services',
  ...services.sections.map(([name, description, path]) => discoveryLink(name, path, description)),
  '## Products',
  ...products.sections.map(([name, description, path]) => discoveryLink(name, path, description)),
  '## Company and contact',
  discoveryLink(about.title, about.path, about.description),
  discoveryLink(contact.title, contact.path, contact.description),
  `- Email: ${config.connect.businessEmail}`,
  `- Phone: ${config.connect.businessPhoneDisplay}`
];
await writeFile(join(out, 'llms.txt'), `${discovery.join('\n\n')}\n`);
if (base) {
  const publicPages = pages.filter(page => !page.noindex);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicPages.map(page => `  <url><loc>${escapeHtml(base + page.path)}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(join(out, 'sitemap.xml'), xml);
}
console.log(`Built ${routes.length + 1} static pages in dist/${base ? ' Sitemap and canonicals configured.' : ' Set SITE_URL to generate canonical URLs and sitemap.xml.'}`);
