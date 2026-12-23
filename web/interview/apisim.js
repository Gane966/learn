/* A pretend HTTP service that runs in the page, for practising status codes, auth, idempotency and tenant
   isolation. Nothing is sent anywhere. All people, tenants and documents are made up. */
const API_USERS = {
  asha: { label: 'Asha · Acme · editor', sub: 'u_asha', tenant: 'acme', role: 'editor' },
  ravi: { label: 'Ravi · Acme · viewer', sub: 'u_ravi', tenant: 'acme', role: 'viewer' },
  mei: { label: 'Mei · Globex · editor', sub: 'u_mei', tenant: 'globex', role: 'editor' },
  old: { label: 'Asha, expired token', sub: 'u_asha', tenant: 'acme', role: 'editor', expired: true },
  none: { label: 'No token' }
};
function createApi() {
  const docs = []; const T = ['Pump datasheet', 'Valve spec', 'Supply invoice', 'Site survey', 'Audit report'];
  for (let i = 1; i <= 14; i++) docs.push({ id: 'doc_' + i, tenant_id: i % 3 === 0 ? 'globex' : 'acme', title: T[i % 5] + ' ' + (200 + i), pages: 3 + i * 7 % 40, created_at: `2026-02-${String(28 - i).padStart(2, '0')}T09:00:00Z` });
  const jobs = {}, keys = {}, hits = []; let n = 0, rid = 0, down = 0;
  const err = (status, code, message, x) => ({ status, headers: (x && x.headers) || {}, body: { error: { code, message, ...((x && x.fields) ? { fields: x.fields } : {}) } } });
  const view = j => { const age = Date.now() - j.t; const status = age < 4000 ? 'accepted' : age < 9000 ? 'processing' : 'succeeded'; return { id: j.id, document_id: j.document_id, kind: j.kind, status, ...(status === 'succeeded' ? { result: { vendor: 'Borealis', total: '1240.00', page: 3 } } : {}) }; };
  function newJob(u, b) { const j = { id: 'job_' + (++n + 80), tenant: u.tenant, document_id: b.document_id, kind: b.kind, t: Date.now() }; jobs[j.id] = j; return j; }
  function handle(r) {
    const u = API_USERS[r.as] || API_USERS.none, [path, qs] = r.path.trim().split('?'), q = new URLSearchParams(qs || ''), M = r.method;
    if (path === '/health') return { status: 200, headers: {}, body: { ok: true } };
    const known = [[/^\/documents$/, ['GET']], [/^\/documents\/[^/]+$/, ['GET']], [/^\/jobs$/, ['GET', 'POST']], [/^\/jobs\/[^/]+$/, ['GET', 'DELETE']], [/^\/legacy\/search$/, ['POST']], [/^\/legacy\/jobs$/, ['POST']], [/^\/search$/, ['POST']], [/^\/model\/status$/, ['GET']]].find(([p]) => p.test(path));
    if (!known) return err(404, 'route_not_found', 'No such endpoint.');
    if (!known[1].includes(M)) return err(405, 'method_not_allowed', `Use ${known[1].join(' or ')}.`, { headers: { Allow: known[1].join(', ') } });
    if (!u.sub) return err(401, 'not_authenticated', 'Send a bearer token.', { headers: { 'WWW-Authenticate': 'Bearer' } });
    if (u.expired) return err(401, 'token_expired', 'Your token has expired. Sign in again.', { headers: { 'WWW-Authenticate': 'Bearer error="invalid_token"' } });
    const now = Date.now(); while (hits.length && now - hits[0] > 10000) hits.shift();
    if (hits.length >= 12) return err(429, 'rate_limited', 'Limit: 12 requests in 10 seconds.', { headers: { 'Retry-After': String(Math.ceil((10000 - (now - hits[0])) / 1000)) } }); hits.push(now);
    let b = null;
    if (M === 'POST') { try { b = JSON.parse(r.body || ''); } catch (e) { return err(400, 'malformed_json', 'The body is not valid JSON.'); } if (!b || typeof b !== 'object' || Array.isArray(b)) return err(422, 'validation_error', 'The body must be a JSON object.'); }
    const mine = docs.filter(d => d.tenant_id === u.tenant);
    if (path === '/model/status') { down++; return down % 3 ? err(503, 'model_unavailable', 'The model is busy. Try again.', { headers: { 'Retry-After': '1' } }) : { status: 200, headers: {}, body: { model: 'extractor-v4', ready: true } }; }
    if (path === '/documents') {
      const lim = q.has('limit') ? Number(q.get('limit')) : 5; if (!Number.isInteger(lim) || lim < 1 || lim > 50) return err(422, 'validation_error', 'Invalid query.', { fields: [{ field: 'limit', message: 'Must be a whole number from 1 to 50.' }] });
      let from = 0; if (q.get('cursor')) { let id = ''; try { id = atob(q.get('cursor')); } catch (e) { /* bad cursor */ } from = mine.findIndex(d => d.id === id) + 1; if (!from) return err(400, 'bad_cursor', 'That cursor is not valid.'); }
      const items = mine.slice(from, from + lim); return { status: 200, headers: {}, body: { items, next_cursor: from + lim < mine.length ? btoa(items[items.length - 1].id) : null } };
    }
    if (path.startsWith('/documents/')) { const d = mine.find(x => x.id === path.slice(11)); return d ? { status: 200, headers: {}, body: d } : err(404, 'document_not_found', 'No document with that ID.'); }
    if (path === '/legacy/search') return { status: 200, headers: {}, body: { items: docs.filter(d => d.tenant_id === b.tenant_id).slice(0, 5) }, leak: b.tenant_id && b.tenant_id !== u.tenant && docs.some(d => d.tenant_id === b.tenant_id) };
    if (path === '/search') { if ('tenant_id' in b) return err(422, 'validation_error', 'Unknown field.', { fields: [{ field: 'tenant_id', message: 'Not accepted. The tenant comes from your token.' }] }); const t = String(b.q || '').toLowerCase(); return { status: 200, headers: {}, body: { items: mine.filter(d => d.title.toLowerCase().includes(t)).slice(0, 5) } }; }
    if (path === '/jobs' && M === 'GET') return { status: 200, headers: {}, body: { items: Object.values(jobs).filter(j => j.tenant === u.tenant).map(view) } };
    if (path === '/jobs' || path === '/legacy/jobs') {
      if (u.role === 'viewer') return err(403, 'forbidden', 'Viewers can’t create jobs.');
      const f = []; if (typeof b.document_id !== 'string' || !b.document_id) f.push({ field: 'document_id', message: 'Required text.' }); if (!['extract', 'compare'].includes(b.kind)) f.push({ field: 'kind', message: 'Must be "extract" or "compare".' }); for (const k of Object.keys(b)) if (!['document_id', 'kind'].includes(k)) f.push({ field: k, message: 'Unknown field.' });
      if (f.length) return err(422, 'validation_error', 'Some fields are not valid.', { fields: f });
      if (!mine.some(d => d.id === b.document_id)) return err(404, 'document_not_found', 'No document with that ID.');
      if (path === '/legacy/jobs') { const j = newJob(u, b); return { status: 202, headers: { Location: '/jobs/' + j.id }, body: view(j) }; }
      if (!r.key) return err(400, 'idempotency_key_required', 'Send an Idempotency-Key header.');
      const k = u.tenant + '|' + r.key, print = JSON.stringify(Object.entries(b).sort()); if (keys[k] && keys[k].print !== print) return err(409, 'idempotency_conflict', 'This key was already used with a different body.');
      const again = !!keys[k]; if (!again) keys[k] = { print, job: newJob(u, b) }; const j = keys[k].job; return { status: 202, headers: { Location: '/jobs/' + j.id, ...(again ? { 'Idempotency-Replayed': 'true' } : {}) }, body: view(j) };
    }
    const j = jobs[path.slice(6)]; if (!j || j.tenant !== u.tenant) return err(404, 'job_not_found', 'No job with that ID.');
    if (M === 'DELETE') { if (u.role === 'viewer') return err(403, 'forbidden', 'Viewers can’t delete jobs.'); delete jobs[j.id]; return { status: 204, headers: {}, body: null }; }
    return { status: 200, headers: {}, body: view(j) };
  }
  return { send(r) { const x = handle(r), id = 'req_' + (0x7f3a + 0x1d * ++rid).toString(16); x.headers = { 'Content-Type': 'application/json', 'X-Request-Id': id, ...x.headers }; if (x.body && x.body.error) x.body.error.request_id = id; const u = API_USERS[r.as] || {}; x.log = `level=${x.status >= 500 ? 'error' : x.status >= 400 ? 'warn' : 'info'} request_id=${id} method=${r.method} path=${r.path.split('?')[0]} status=${x.status} user=${u.sub && !u.expired ? u.sub : '-'} tenant=${u.sub && !u.expired ? u.tenant : '-'}`; return x; } };
}
const API_ENDPOINTS = [
  ['GET', '/documents?limit=5', '', 'List your documents, page by page'], ['GET', '/documents/doc_1', '', 'Read one document'],
  ['POST', '/jobs', '{\n  "document_id": "doc_1",\n  "kind": "extract"\n}', 'Start a job (needs a key)'], ['GET', '/jobs', '', 'List your jobs'], ['GET', '/jobs/job_81', '', 'Follow a job'], ['DELETE', '/jobs/job_81', '', 'Delete a job'],
  ['POST', '/search', '{\n  "q": "valve"\n}', 'Search, done safely'], ['POST', '/legacy/search', '{\n  "tenant_id": "acme"\n}', 'Old search, with a flaw'], ['POST', '/legacy/jobs', '{\n  "document_id": "doc_1",\n  "kind": "extract"\n}', 'Old job creation, no key'], ['GET', '/model/status', '', 'An unreliable service']];
/* ok(x): x = { r: request, a: response, both: [a, b] when sent twice, prev: the request and response before } */
const API_MISSIONS = [
  { id: 'm1', t: 'Get a 401', d: 'Call /documents as someone the server can’t identify.', ok: x => x.a.status === 401, why: '401 means “I don’t know who you are”: no token, or one that has expired.' },
  { id: 'm2', t: 'Get a 403', d: 'Be signed in, but not allowed.', ok: x => x.a.status === 403, why: 'The server knows Ravi. His role isn’t allowed to do this.' },
  { id: 'm3', t: 'Get a 422', d: 'Send valid JSON with a value the API refuses.', ok: x => x.a.status === 422, why: 'The JSON could be read, but broke a rule. The response names the field.' },
  { id: 'm4', t: 'Get a 400', d: 'Send a body that isn’t valid JSON.', ok: x => x.a.status === 400 && x.a.body.error.code === 'malformed_json', why: 'The server could not read the request at all.' },
  { id: 'm5', t: 'Create a job', d: 'POST /jobs as an editor and get a 202.', ok: x => x.a.status === 202 && x.r.path === '/jobs', why: '202 means accepted, not finished. Follow the Location header.' },
  { id: 'm6', t: 'Retry safely', d: 'Use “Send twice at once” on /jobs. Both answers must be the same job.', ok: x => x.both && x.r.path === '/jobs' && x.both.every(a => a.status === 202) && x.both[0].body.id === x.both[1].body.id, why: 'One key, one job. The second answer has Idempotency-Replayed: true.' },
  { id: 'm7', t: 'See the damage', d: 'Send twice at once on /legacy/jobs.', ok: x => x.both && x.r.path === '/legacy/jobs' && x.both.every(a => a.status === 202) && x.both[0].body.id !== x.both[1].body.id, why: 'Two jobs, two model bills. The client only wanted one.' },
  { id: 'm8', t: 'Get a 409', d: 'Reuse an idempotency key with a different body.', ok: x => x.a.status === 409, why: 'Returning the old job silently would hide a bug in the client.' },
  { id: 'm9', t: 'Read another tenant’s data', d: 'As Mei from Globex, use /legacy/search to see Acme’s documents.', ok: x => !!x.a.leak, why: 'The server trusted tenant_id from the body. This is broken access control, question C3 in the exam.' },
  { id: 'm10', t: 'Show that it’s fixed', d: 'Send the same tenant_id to /search.', ok: x => x.a.status === 422 && x.r.path === '/search' && /tenant_id/.test(x.r.body), why: 'The new endpoint takes the tenant from the token and refuses the field.' },
  { id: 'm11', t: 'Hide what exists', d: 'As Mei, ask for doc_1, which belongs to Acme.', ok: x => x.a.status === 404 && x.r.as === 'mei' && /^\/documents\/doc_(1|2|4|5|7|8|10|11|13|14)$/.test(x.r.path), why: '404, not 403. A 403 would confirm that the document exists.' },
  { id: 'm12', t: 'Get the next page', d: 'Copy next_cursor from /documents into ?cursor=…', ok: x => x.a.status === 200 && /^\/documents\?.*cursor=./.test(x.r.path), why: 'The cursor remembers the last item, so page 200 costs the same as page 2.' },
  { id: 'm13', t: 'Survive a 503', d: 'Call /model/status until it answers 200.', ok: x => x.a.status === 200 && x.r.path === '/model/status', why: '503 is temporary, so a retry makes sense. Real clients wait for Retry-After and add jitter.' },
  { id: 'm14', t: 'Hit the rate limit', d: 'Send more than 12 requests in 10 seconds.', ok: x => x.a.status === 429, why: 'Retry-After tells a well-behaved client how long to wait.' }
];
