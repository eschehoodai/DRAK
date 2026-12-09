#!/usr/bin/env node

/**
 * Full SSG Prerender Script for Drachen Taverne Zittau
 *
 * Uses the Vite SSR bundle (`dist-ssr/entry-server.js`) to render complete,
 * crawlable HTML into `<div id="root">...</div>` for every route, injects
 * route-specific SEO/GEO meta tags & JSON-LD from `src/routes.ts` and
 * `src/seo/schema.ts`, outputs clean flat HTML files (`speisekarte.html`, etc.)
 * to eliminate Apache trailing-slash conflicts, updates `sitemap.xml`, and
 * cleans up `dist-ssr/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.resolve(projectRoot, 'dist');
const ssrDir = path.resolve(projectRoot, 'dist-ssr');
const publicDir = path.resolve(projectRoot, 'public');

const BASE_URL = 'https://drakzittau.de';
const OG_IMAGE_URL = `${BASE_URL}/og-drachen-taverne-zittau.jpg`;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function loadJsonIfExists(filePath, fallbackPath) {
  for (const candidate of [filePath, fallbackPath].filter(Boolean)) {
    if (fs.existsSync(candidate)) {
      try {
        return JSON.parse(fs.readFileSync(candidate, 'utf8'));
      } catch (err) {
        console.warn(`[prerender] Warning: Could not parse ${candidate}:`, err.message);
      }
    }
  }
  return undefined;
}

function replaceMetaTag(html, attr, key, content) {
  const escaped = escapeAttr(content);
  const regex = new RegExp(
    `<meta\\s+[^>]*${attr}="${key}"[^>]*>`,
    'i'
  );
  const replacement = `<meta ${attr}="${key}" content="${escaped}" />`;
  if (regex.test(html)) {
    return html.replace(regex, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function applySeoToTemplate(templateHtml, routePath, rendered) {
  let html = templateHtml;
  const { html: appHtml, meta, jsonLd } = rendered;

  // 1. Inject rendered React DOM into #root
  const rootPattern = /<div\s+id="root"\s*><\/div>/i;
  if (!rootPattern.test(html)) {
    throw new Error(`[prerender] Could not find <div id="root"></div> in dist/index.html for ${routePath}`);
  }
  html = html.replace(rootPattern, `<div id="root">${appHtml}</div>`);

  // 2. Title
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(meta.title)}</title>`
  );

  // 3. Core SEO meta tags
  html = replaceMetaTag(html, 'name', 'description', meta.description);
  html = replaceMetaTag(html, 'name', 'robots', meta.robots || 'index, follow');

  // 4. Canonical link
  if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
    html = html.replace(
      /<link\s+rel="canonical"[^>]*>/i,
      `<link rel="canonical" href="${meta.canonical}" />`
    );
  } else {
    html = html.replace('</head>', `    <link rel="canonical" href="${meta.canonical}" />\n  </head>`);
  }

  // 5. OpenGraph & Twitter tags
  html = replaceMetaTag(html, 'property', 'og:type', meta.ogType || 'website');
  html = replaceMetaTag(html, 'property', 'og:title', meta.ogTitle || meta.title);
  html = replaceMetaTag(html, 'property', 'og:description', meta.ogDescription || meta.description);
  html = replaceMetaTag(html, 'property', 'og:url', meta.canonical);
  html = replaceMetaTag(html, 'property', 'og:image', OG_IMAGE_URL);
  html = replaceMetaTag(html, 'name', 'twitter:title', meta.ogTitle || meta.title);
  html = replaceMetaTag(html, 'name', 'twitter:description', meta.ogDescription || meta.description);
  html = replaceMetaTag(html, 'name', 'twitter:image', OG_IMAGE_URL);

  // 6. Structured Data JSON-LD
  const ldScript = `<script id="structured-data-ldjson" type="application/ld+json">\n${jsonLd}\n    </script>`;
  if (html.includes('<!--SSR_JSONLD-->')) {
    html = html.replace('<!--SSR_JSONLD-->', ldScript);
  } else {
    html = html.replace('</head>', `    ${ldScript}\n  </head>`);
  }

  return html;
}

function verifyAssetReferences(html, routePath) {
  const assetRefs = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  const missing = [];
  for (const ref of assetRefs) {
    const cleanRef = decodeURIComponent(ref.split('?')[0]).replace(/^\/+/, '');
    const fullPath = path.join(distDir, cleanRef);
    if (!fs.existsSync(fullPath)) {
      missing.push(ref);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `[prerender] Asset hash mismatch on route ${routePath}! Missing in dist/: ${missing.join(', ')}`
    );
  }
}

function writeSitemap(routePaths) {
  const today = new Date().toISOString().slice(0, 10);
  const priorityMap = {
    '/': { priority: '1.0', changefreq: 'weekly' },
    '/speisekarte': { priority: '0.9', changefreq: 'weekly' },
    '/reservierung': { priority: '0.9', changefreq: 'weekly' },
    '/galerie': { priority: '0.8', changefreq: 'monthly' },
    '/jobs': { priority: '0.7', changefreq: 'monthly' },
    '/impressum': { priority: '0.3', changefreq: 'yearly' },
    '/datenschutz': { priority: '0.3', changefreq: 'yearly' },
  };

  const urlEntries = routePaths
    .filter((p) => p !== '/404')
    .map((routePath) => {
      const cfg = priorityMap[routePath] || { priority: '0.5', changefreq: 'monthly' };
      const loc = routePath === '/' ? `${BASE_URL}/` : `${BASE_URL}${routePath}`;
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${cfg.changefreq}</changefreq>`,
        `    <priority>${cfg.priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;

  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  console.log(`[prerender]  ✓ Updated sitemap.xml (lastmod: ${today})`);
}

async function run() {
  const indexHtmlPath = path.join(distDir, 'index.html');
  const ssrEntryPath = path.join(ssrDir, 'entry-server.js');

  if (!fs.existsSync(indexHtmlPath)) {
    console.error(`[prerender] Error: Template file not found: ${indexHtmlPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(ssrEntryPath)) {
    console.error(`[prerender] Error: SSR bundle not found: ${ssrEntryPath}`);
    process.exit(1);
  }

  const baseTemplate = fs.readFileSync(indexHtmlPath, 'utf8');
  const ssrModule = await import(pathToFileURL(ssrEntryPath).href);
  const { renderRoute, PRERENDER_ROUTES } = ssrModule;

  const menuData = loadJsonIfExists(
    path.join(publicDir, 'speisekarte.json'),
    path.join(publicDir, 'speisekarte.default.json')
  );
  const angebote = loadJsonIfExists(path.join(publicDir, 'angebote.json'));

  console.log('[prerender] Starting full SSG prerendering for all routes...');

  let generatedCount = 0;

  for (const routePath of PRERENDER_ROUTES) {
    const rendered = renderRoute(routePath, { menuData, angebote });
    const fullHtml = applySeoToTemplate(baseTemplate, routePath, rendered);

    verifyAssetReferences(fullHtml, routePath);

    let targetFile;
    if (routePath === '/') {
      targetFile = indexHtmlPath;
    } else if (routePath === '/404') {
      targetFile = path.join(distDir, '404.html');
    } else {
      const slug = routePath.replace(/^\/+|\/+$/g, '');
      targetFile = path.join(distDir, `${slug}.html`);
    }

    fs.writeFileSync(targetFile, fullHtml, 'utf8');
    console.log(
      `[prerender]  ✓ ${routePath.padEnd(16)} -> ${path.relative(distDir, targetFile)} (${(Buffer.byteLength(fullHtml, 'utf8') / 1024).toFixed(1)} KB)`
    );
    generatedCount++;
  }

  writeSitemap(PRERENDER_ROUTES);

  // Clean up temporary SSR bundle so it is never deployed
  if (fs.existsSync(ssrDir)) {
    fs.rmSync(ssrDir, { recursive: true, force: true });
    console.log('[prerender]  ✓ Cleaned up dist-ssr/');
  }

  console.log(`[prerender] Finished! Generated ${generatedCount} full SSG HTML pages.`);
}

run().catch((err) => {
  console.error('[prerender] Fatal error:', err);
  process.exit(1);
});
