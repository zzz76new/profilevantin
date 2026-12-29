// Automated Backend & Security verification script for profilevantin
// Usage: BASE_URL=http://localhost:3000 npm run test:api

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const passed = [];
const failed = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed.push(name);
    console.log(`PASS  ${name}${detail ? ` (${detail})` : ''}`);
  } else {
    failed.push(`${name}: ${detail}`);
    console.error(`FAIL  ${name}${detail ? ` (${detail})` : ''}`);
  }
}

async function run() {
  // 1. Security Headers + X-Request-Id + Multi-page routes
  const homeRes = await fetch(`${BASE}/`, { method: 'HEAD' });
  check('HEAD / returns 200', homeRes.status === 200, `status=${homeRes.status}`);
  for (const route of ['/tai-khoan', '/tai-nguyen', '/admin']) {
    const r = await fetch(`${BASE}${route}`, { method: 'HEAD' });
    check(`HEAD ${route} returns 200`, r.status === 200, `status=${r.status}`);
  }
  check('No X-Powered-By header', !homeRes.headers.get('x-powered-by'));
  check('Has CSP header', Boolean(homeRes.headers.get('content-security-policy')));
  check('Has HSTS header', Boolean(homeRes.headers.get('strict-transport-security')));
  check('Has X-Content-Type-Options', homeRes.headers.get('x-content-type-options') === 'nosniff');
  check('Has X-Frame-Options DENY', homeRes.headers.get('x-frame-options') === 'DENY');
  check('Has X-Request-Id', Boolean(homeRes.headers.get('x-request-id')));

  check('No cross-origin referrer', homeRes.headers.get('referrer-policy') === 'no-referrer');
  check('Same-origin resources', homeRes.headers.get('cross-origin-resource-policy') === 'same-origin');
  check('Same-origin opener', homeRes.headers.get('cross-origin-opener-policy') === 'same-origin');
  check('Has strict Permissions-Policy', Boolean(homeRes.headers.get('permissions-policy')?.includes('camera=()')));
  const policy = homeRes.headers.get('content-security-policy') ?? '';
  check('No wildcard Storage host', !policy.includes('*.supabase.co'));
  check('No inline event handlers', policy.includes("script-src-attr 'none'"));
  for (const svgPath of ['/vt-die.svg', '/logos/telegram.svg', '/tet/lantern.svg']) {
    const svg = await fetch(BASE + svgPath, { method: 'HEAD' });
    check(`SVG ${svgPath} served with sandbox`, svg.ok && svg.headers.get('content-security-policy')?.includes('sandbox'));
  }
  for (const path of ['/admin', '/api/admin/session', '/api/health']) {
    const response = await fetch(BASE + path);
    check(path + ' marked noindex', response.headers.get('x-robots-tag')?.includes('noindex'));
    if (path !== '/api/health') {
      check(path + ' not stored', response.headers.get('cache-control')?.includes('no-store'));
    }
    if (path === '/admin') {
      check('Guest HTML omits setup instructions', !(await response.text()).includes('create table if not exists public.'));
    }
  }

  const missing = await fetch(BASE + '/kiem-tra/trang-khong-ton-tai');
  const missingHtml = await missing.text();
  const nonce = missing.headers.get('content-security-policy')?.match(/'nonce-([^']+)'/)?.[1];
  check('Unknown page returns HTTP 404', missing.status === 404, String(missing.status));
  if (nonce || homeRes.headers.get('content-security-policy')?.includes("'nonce-")) {
    check('404 scripts use the response CSP nonce',
      Boolean(nonce) && missingHtml.includes('nonce="' + nonce + '"'));
  }

  // 2. /api/health
  const healthRes = await fetch(`${BASE}/api/health`);
  const healthJson = await healthRes.json();
  check('GET /api/health 200', healthRes.status === 200 && healthJson.ok === true);
  check('/api/health has X-Request-Id', Boolean(healthRes.headers.get('x-request-id')));

  // 3. /api/ecosystem + search ?q= + ETag/304 + summary
  const ecoRes = await fetch(`${BASE}/api/ecosystem?status=all`);
  const ecoEtag = ecoRes.headers.get('etag');
  const ecoJson = await ecoRes.json();
  check('GET /api/ecosystem 200 + summary', ecoRes.status === 200 && ecoJson.data?.summary?.total === 6, `total=${ecoJson.data?.total}`);
  check('GET /api/ecosystem returns ETag', Boolean(ecoEtag), ecoEtag || 'missing');

  if (ecoEtag) {
    const eco304 = await fetch(`${BASE}/api/ecosystem?status=all`, {
      headers: { 'If-None-Match': ecoEtag },
    });
    check('GET /api/ecosystem If-None-Match -> 304', eco304.status === 304, `status=${eco304.status}`);
  }

  const ecoSearch = await fetch(`${BASE}/api/ecosystem?q=zzzstream`);
  const ecoSearchJson = await ecoSearch.json();
  check('GET /api/ecosystem?q=zzzstream matches 1', ecoSearch.status === 200 && ecoSearchJson.data?.total === 1);

  const ecoBad = await fetch(`${BASE}/api/ecosystem?status=invalid`);
  check('GET /api/ecosystem invalid status -> 400', ecoBad.status === 400);

  // 4. /api/ecosystem/[slug]
  const slugOk = await fetch(`${BASE}/api/ecosystem/zzzstream`);
  const slugOkJson = await slugOk.json();
  check('GET /api/ecosystem/zzzstream -> 200', slugOk.status === 200 && slugOkJson.data?.slug === 'zzzstream');

  const slug404 = await fetch(`${BASE}/api/ecosystem/khong-ton-tai`);
  check('GET /api/ecosystem/khong-ton-tai -> 404', slug404.status === 404);

  const slugBad = await fetch(`${BASE}/api/ecosystem/bad_slug!`);
  check('GET /api/ecosystem/bad_slug! -> 400', slugBad.status === 400);

  // 5. /api/status + history + ETag/304 + ?refresh=1
  const stRes = await fetch(`${BASE}/api/status`);
  const stEtag = stRes.headers.get('etag');
  const stJson = await stRes.json();
  check(
    'GET /api/status 200 + history',
    stRes.status === 200 &&
      typeof stJson.data?.uptimePercent === 'number' &&
      Array.isArray(stJson.data?.samples),
    `status=${stJson.data?.status}, samples=${stJson.data?.samples?.length}`
  );
  if (stEtag) {
    const st304 = await fetch(`${BASE}/api/status`, { headers: { 'If-None-Match': stEtag } });
    check('GET /api/status If-None-Match -> 304', st304.status === 304);
  }

  // 5b. /api/store + /api/resources
  const storeRes = await fetch(`${BASE}/api/store`);
  const storeEtag = storeRes.headers.get('etag');
  const storeJson = await storeRes.json();
  check(
    'GET /api/store 200 + logos + no public priceNote',
    storeRes.status === 200 &&
      storeJson.data?.contact?.handle === '@zzzbyu' &&
      Array.isArray(storeJson.data?.items) &&
      storeJson.data.items.length >= 12 &&
      storeJson.data.items.every((item) => Boolean(item.logo) && !('priceNote' in item))
  );
  const storeDesign = await fetch(`${BASE}/api/store?category=design`);
  const storeDesignJson = await storeDesign.json();
  check(
    'GET /api/store?category=design 200',
    storeDesign.status === 200 && storeDesignJson.data?.total >= 2
  );
  if (storeEtag) {
    const store304 = await fetch(`${BASE}/api/store`, { headers: { 'If-None-Match': storeEtag } });
    check('GET /api/store If-None-Match -> 304', store304.status === 304);
  }
  const storeBad = await fetch(`${BASE}/api/store?category=invalid`);
  check('GET /api/store invalid category -> 400', storeBad.status === 400);

  const resList = await fetch(`${BASE}/api/resources?kind=skill`);
  const resEtag = resList.headers.get('etag');
  const resJson = await resList.json();
  check(
    'GET /api/resources?kind=skill 200',
    resList.status === 200 && Array.isArray(resJson.data?.items) && resJson.data.items.length >= 2
  );
  const resFormat = await fetch(`${BASE}/api/resources?format=PDF`);
  const resFormatJson = await resFormat.json();
  check(
    'GET /api/resources?format=PDF 200',
    resFormat.status === 200 && resFormatJson.data?.format === 'PDF'
  );
  const resLink = await fetch(`${BASE}/api/resources?kind=link`);
  const resLinkJson = await resLink.json();
  check(
    'GET /api/resources?kind=link 200',
    resLink.status === 200 && resLinkJson.data?.total >= 1
  );
  const resBadFmt = await fetch(`${BASE}/api/resources?format=BAT`);
  check('GET /api/resources invalid format -> 400', resBadFmt.status === 400);
  if (resEtag) {
    const res304 = await fetch(`${BASE}/api/resources?kind=skill`, {
      headers: { 'If-None-Match': resEtag },
    });
    check('GET /api/resources If-None-Match -> 304', res304.status === 304);
  }
  const resQuery = await fetch(`${BASE}/api/resources?q=cmos`);
  const resQueryJson = await resQuery.json();
  check('GET /api/resources?q=cmos matches >= 1', resQuery.status === 200 && resQueryJson.data?.total >= 1);
  const resBad = await fetch(`${BASE}/api/resources?kind=bad`);
  check('GET /api/resources invalid kind -> 400', resBad.status === 400);

  // 5c. /api/admin security gate (must never allow unauthenticated writes or CSRF)
  const adminSess = await fetch(`${BASE}/api/admin/session`);
  const adminSessJson = await adminSess.json();
  check(
    'GET /api/admin/session 200',
    adminSess.status === 200 &&
      typeof adminSessJson.data?.authConfigured === 'boolean' &&
      typeof adminSessJson.data?.supabase?.supabaseConfigured === 'boolean'
  );
  for (const origin of [BASE, 'https://example.invalid']) {
    const upload = await fetch(BASE + '/api/admin/upload', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: '{}',
    });
    const expected = origin === BASE ? [401, 503] : [403];
    check('Upload signing blocked for ' + (origin === BASE ? 'guest' : 'foreign origin'),
      expected.includes(upload.status), String(upload.status));
  }

  const adminResBlocked = await fetch(`${BASE}/api/admin/resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({ title: 'Probe' }),
  });
  check(
    'POST /api/admin/resources unauthenticated -> 401/503',
    adminResBlocked.status === 401 || adminResBlocked.status === 503,
    `status=${adminResBlocked.status}`
  );
  const adminCsrf = await fetch(`${BASE}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify({ passcode: '123456' }),
  });
  check('POST /api/admin/login bad Origin -> 403', adminCsrf.status === 403);

  // 6. POST /api/contact OWASP matrix
  const now = Date.now();
  const validBase = {
    name: 'Van Tin',
    email: 'verify@example.com',
    message: 'Kiem thu API lien he ban nang cap moi.',
    website: '',
    startedAt: now - 5000,
  };

  // 6a CSRF bad origin -> 403
  const csrf = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify(validBase),
  });
  check('POST /api/contact bad Origin -> 403', csrf.status === 403);

  for (const [label, headers] of [
    ['same-site without origin', { 'Sec-Fetch-Site': 'same-site' }],
    ['mismatched forwarding header', { Origin: 'https://other.example', 'X-Forwarded-Host': 'other.example' }],
  ]) {
    const result = await fetch(`${BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(validBase),
    });
    check(`POST /api/contact ${label} -> 403`, result.status === 403);
  }

  // 6b Wrong Content-Type -> 415
  const ct = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain', Origin: BASE },
    body: 'hello',
  });
  check('POST /api/contact text/plain -> 415', ct.status === 415);

  // 6c Oversized > 8KB -> 413
  const big = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': '198.51.100.1' },
    body: JSON.stringify({ ...validBase, message: 'x'.repeat(9000) }),
  });
  check('POST /api/contact >8KB -> 413', big.status === 413);

  // 6d Too fast < 2s -> 400
  const fast = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': '198.51.100.2' },
    body: JSON.stringify({ ...validBase, startedAt: now }),
  });
  check('POST /api/contact too fast -> 400', fast.status === 400);

  // 6e URL spam (>= 4 links) -> 400
  const spam = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': '198.51.100.3' },
    body: JSON.stringify({
      ...validBase,
      message: 'Xem https://a.com https://b.com https://c.com https://d.com',
    }),
  });
  check('POST /api/contact URL spam -> 400', spam.status === 400);

  // 6f Honeypot -> 200 silent
  const hp = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': '198.51.100.4' },
    body: JSON.stringify({ ...validBase, website: 'https://bot.example' }),
  });
  check('POST /api/contact honeypot -> 200 silent', hp.status === 200);

  // 6g A failed delivery can be retried. Only successful deliveries lock duplicates.
  const dedupIp = '198.51.100.50';
  const dupPayload = { ...validBase, message: `Test duplicate check ${Date.now()}` };
  const d1 = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': dedupIp },
    body: JSON.stringify(dupPayload),
  });
  const d2 = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': dedupIp },
    body: JSON.stringify(dupPayload),
  });
  const results = [d1.status, d2.status].join(' -> ');
  if (process.env.EXPECT_CONTACT_UNAVAILABLE !== '0') {
    const first = await d1.json();
    const second = await d2.json();
    check('POST /api/contact unavailable allows retry',
      d1.status === 503 && d2.status === 503 &&
      first.error?.code === 'CONTACT_UNAVAILABLE' && second.error?.code === 'CONTACT_UNAVAILABLE', results);
  } else {
    check('POST /api/contact duplicate -> 200 then 409', d1.status === 200 && d2.status === 409, results);
  }

  // 6h Rate limit -> 6th request 429 + Retry-After
  const rlIp = '198.51.100.77';
  const statuses = [];
  let retryAfter = null;
  for (let i = 1; i <= 6; i++) {
    const r = await fetch(`${BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': rlIp },
      body: JSON.stringify({ ...validBase, message: `Rate limit probe #${i} timestamp ${Date.now()}` }),
    });
    statuses.push(r.status);
    if (r.status === 429) retryAfter = r.headers.get('retry-after');
  }
  check(
    'POST /api/contact rate limit -> 6th is 429 + Retry-After',
    statuses[5] === 429 && Boolean(retryAfter),
    `statuses=${statuses.join(',')}, Retry-After=${retryAfter}`
  );

  console.log(`\nSummary: ${passed.length} passed, ${failed.length} failed.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('verify-api error:', err);
  process.exit(1);
});
