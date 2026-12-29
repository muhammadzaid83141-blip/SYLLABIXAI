// Injects search-engine verification meta tags + GA4 (if configured) into homepage.
// Set GOOGLE_SITE_VERIFICATION (Search Console HTML-tag content value) and/or
// MSVALIDATE_01 (Bing) in Vercel > Settings > Environment Variables, redeploy.
// When unset, requests pass through untouched. Never hardcode a fake token.
export const config = { matcher: '/' };
export default async function middleware(request) {
  const google = process.env.GOOGLE_SITE_VERIFICATION;
  const bing = process.env.MSVALIDATE_01;
  const gaRaw = (process.env.GA_MEASUREMENT_ID || '').trim();
  const ga = /^G-[A-Z0-9]{4,20}$/i.test(gaRaw) ? gaRaw.toUpperCase() : '';
  if (!google && !bing && !ga) return;
  const url = new URL('/index.html', request.url);
  const res = await fetch(url);
  if (!res.ok) return;
  let html = await res.text();
  const esc = s => String(s).replace(/"/g, '&quot;');
  let tags = '';
  if (google) tags += `<meta name="google-site-verification" content="${esc(google)}">`;
  if (bing) tags += `<meta name="msvalidate.01" content="${esc(bing)}">`;
  if (ga) tags += `<script async src="https://www.googletagmanager.com/gtag/js?id=${ga}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}',{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});</script>`;
  html = html.replace('</head>', tags + '</head>');
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' } });
}
