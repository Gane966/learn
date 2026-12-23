'use strict';
/* Made-up practice database (SQLite) and SQL problems.
   Two copies are built with different numbers: the one the learner sees, and a second one used only for
   checking, so a query that hard-codes an answer fails. */
function build(seed) {
  let s = seed; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[int(0, a.length - 1)];
  const q = v => v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
  const pad = n => String(n).padStart(2, '0'), ts = (d, h, m) => { const x = new Date(Date.UTC(2026, 0, 1 + d)); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())} ${pad(h)}:${pad(m)}:00`; };
  const out = [], put = (t, rows) => out.push(`INSERT INTO ${t} VALUES\n` + rows.map(r => '(' + r.map(q).join(', ') + ')').join(',\n') + ';');
  out.push(`CREATE TABLE tenants (id INTEGER PRIMARY KEY, name TEXT NOT NULL, plan TEXT NOT NULL);
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER REFERENCES departments(id), salary INTEGER);
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), created_at TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL);
CREATE TABLE documents (id INTEGER PRIMARY KEY, tenant_id INTEGER NOT NULL REFERENCES tenants(id), title TEXT NOT NULL, sha256 TEXT NOT NULL, pages INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE extracted_fields (id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES documents(id), field TEXT NOT NULL, value TEXT, confidence REAL NOT NULL);
CREATE TABLE jobs (id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES documents(id), model TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL, duration_ms INTEGER);`);
  put('tenants', [[1, 'Acme Pipes', 'pro'], [2, 'Globex Labs', 'free'], [3, 'Initech Foods', 'pro']]);
  put('departments', [[1, 'Platform'], [2, 'AI'], [3, 'Data'], [4, 'Security']]);
  const people = ['Asha Rao', 'Ravi Menon', 'Mei Tan', 'Omar Aziz', 'Lena Vogt', 'Kiran Das', 'Tara Bose', 'Noah Reed', 'Ines Costa', 'Yusuf Khan', 'Priya Nair', 'Dev Shah', 'Sara Lind', 'Hugo Blanc', 'Nita Pal', 'Arun Iyer', 'Eva Novak', 'Sam Okoro'];
  const base = int(26, 32) * 100000;
  // The top salary is shared by two people, one salary is missing, and one department is empty.
  put('employees', people.map((n, i) => [i + 1, n, i === 17 ? null : 1 + i % 3, i < 2 ? base : i === 9 ? null : base - 100000 * int(1, 14)]));
  const cities = ['Hyderabad', 'Pune', 'Chennai', 'Bengaluru', 'Delhi'];
  const shops = ['Blue Kite', 'Corner Loaf', 'Dune Books', 'Elm Garage', 'Fern & Co', 'Gala Toys', 'Hill Optics', 'Iris Prints', 'Jade Cafe', 'Knot Yarn', 'Lime Labs', 'Moss Home'];
  put('customers', shops.map((n, i) => [i + 1, n, pick(cities)]));
  const orders = []; const st = ['paid', 'paid', 'paid', 'refunded', 'pending'];
  for (let c = 1; c <= 10; c++) for (let k = 0, n = seed === 777 && c === 5 ? 0 : int(2, 9); k < n; k++) orders.push([c, ts(int(0, 80), int(8, 20), int(0, 59)), int(2, 95) * 10, pick(st)]);
  // Customers 3 and 7 each have two orders at the same latest time. 11 and 12 have none.
  for (const c of [3, 7]) { const t = ts(88, 11, 30); orders.push([c, t, int(10, 60) * 10, 'paid'], [c, t, int(10, 60) * 10, 'pending']); }
  for (let i = orders.length - 1; i > 0; i--) { const j = int(0, i); [orders[i], orders[j]] = [orders[j], orders[i]]; }
  // One order was imported without a customer.
  orders.push([null, ts(40, 9, 0), 150, 'paid']);
  put('orders', orders.map((o, i) => [101 + i, ...o]));
  const kinds = ['Pump datasheet', 'Valve spec', 'Supply invoice', 'Site survey', 'Audit report', 'Lab result'], hex = () => Array.from({ length: 12 }, () => '0123456789abcdef'[int(0, 15)]).join('');
  const docs = []; for (let i = 0; i < 36; i++) docs.push([i + 1, int(1, 3), `${pick(kinds)} ${100 + i}`, hex(), int(1, 60), ts(int(0, 85), int(7, 21), int(0, 59))]);
  // Same file uploaded twice (or three times) by one tenant; one file shared by two tenants is not a duplicate.
  docs[5][3] = docs[1][3]; docs[5][1] = docs[1][1]; docs[20][3] = docs[12][3]; docs[20][1] = docs[12][1]; docs[29][3] = docs[12][3]; docs[29][1] = docs[12][1];
  docs[9][3] = docs[8][3]; docs[8][1] = 1; docs[9][1] = 2;
  // Two of tenant 1's documents share a timestamp.
  docs[2][1] = 1; docs[3][1] = 1; docs[3][5] = docs[2][5];
  put('documents', docs);
  const f = []; let id = 1; for (const d of docs) { if (d[0] % 9 === 0) continue; for (const n of ['vendor', 'total', 'issue_date', 'material'].slice(0, int(1, 4))) f.push([id++, d[0], n, rnd() < .1 ? null : n === 'total' ? String(int(100, 9000)) : n === 'issue_date' ? ts(int(0, 60), 0, 0).slice(0, 10) : pick(['Acme', 'Borealis', 'SS316', 'Brass', 'Cobalt']), int(45, 99) / 100]); }
  put('extracted_fields', f);
  const jobs = []; id = 1; for (const d of docs) for (let k = 0, n = int(1, 3); k < n; k++) { const s2 = pick(['succeeded', 'succeeded', 'succeeded', 'failed', 'processing']); jobs.push([id++, d[0], pick(['extractor-v3', 'extractor-v4', 'mini-2']), s2, s2 === 'failed' ? int(3, 5) : int(1, 2), s2 === 'processing' ? null : int(8, 900) * 100]); }
  put('jobs', jobs);
  return out.join('\n');
}
/* Problem kinds: query (compare rows with the solution), plan (the learner's index must be used),
   script (the learner's statements run, then checks). ordered: row order matters. */
const problems = [
{ id: 'sql-second', day: 5, title: 'Second-highest salary', level: 'Easy', mins: 10, tags: ['subquery'],
  ask: 'Return the second-highest **distinct** salary as `salary`. Two people share the top salary, and one salary is NULL. If there is no second salary, the query should return one row with NULL.',
  start: 'SELECT ', kind: 'query', extraSetup: ['', "DELETE FROM employees WHERE id > 2;"],
  hints: ['Which salaries are lower than the highest?', '`MAX` over no rows returns NULL, and it ignores NULL values.'],
  sol: `SELECT MAX(salary) AS salary
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`, why: '`LIMIT 1 OFFSET 1` without `DISTINCT` returns the shared top salary again, and returns no row at all when there is no second value.' },
{ id: 'sql-latest-ties', day: 5, title: 'Latest order per customer, with ties', level: 'Medium', mins: 15, tags: ['window functions'],
  ask: 'Return `customer_id`, `id`, `created_at` for each customer’s latest order. If two orders share the latest time, return both. Skip orders without a customer.',
  start: 'SELECT customer_id, id, created_at\nFROM orders\n', kind: 'query',
  hints: ['Number the orders inside each customer, newest first.', 'Which of ROW_NUMBER, RANK and DENSE_RANK gives both tied rows a 1?'],
  sol: `SELECT customer_id, id, created_at
FROM (
  SELECT o.*, RANK() OVER (PARTITION BY customer_id
                           ORDER BY created_at DESC) AS rnk
  FROM orders o
  WHERE customer_id IS NOT NULL
) AS ranked
WHERE rnk = 1;`, why: 'Joining to `(SELECT customer_id, MAX(created_at) … GROUP BY customer_id)` works too and also keeps ties.' },
{ id: 'sql-latest-one', day: 5, title: 'Exactly one latest order', level: 'Medium', mins: 10, tags: ['window functions'], bonus: true,
  ask: 'Same as before, but exactly **one** row per customer. If times are tied, take the higher `id`. Return `customer_id`, `id`, `amount`.',
  start: 'SELECT ', kind: 'query', hints: ['`ROW_NUMBER` never ties.', 'Add `id DESC` as the second sort column, so the result is the same every time.'],
  sol: `SELECT customer_id, id, amount
FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id
                                 ORDER BY created_at DESC, id DESC) AS rn
  FROM orders o
  WHERE customer_id IS NOT NULL
) AS numbered
WHERE rn = 1;`, why: 'Without the tie-breaker, the database may return either order, and the answer can change between runs.' },
{ id: 'sql-no-orders', day: 5, title: 'Customers without orders', level: 'Easy', mins: 8, tags: ['anti-join', 'NULL'], bonus: true,
  ask: 'Return `id` and `name` of customers who have no orders at all. Careful: one order has no customer.',
  start: 'SELECT id, name\nFROM customers\n', kind: 'query', hints: ['Try `NOT IN` first and look at the result. Why is it empty?', '`NOT EXISTS` handles NULL as you expect.'],
  sol: `SELECT c.id, c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
);`, why: 'The subquery contains a NULL, so `NOT IN` can never be sure and returns nothing.' },
{ id: 'sql-having', day: 5, title: 'Regular customers', level: 'Easy', mins: 10, tags: ['GROUP BY', 'HAVING'], bonus: true,
  ask: 'For customers with at least 3 **paid** orders, return `name`, `paid_orders` and `total`. Highest total first; if equal, by name.',
  start: 'SELECT ', kind: 'query', ordered: true, hints: ['Filter status before grouping, and the count after.'],
  sol: `SELECT c.name, COUNT(*) AS paid_orders, SUM(o.amount) AS total
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
GROUP BY c.id, c.name
HAVING COUNT(*) >= 3
ORDER BY total DESC, c.name;`, why: '`WHERE` removes rows before groups are formed. `HAVING` tests each finished group. Group by the id, because two customers could share a name.' },
{ id: 'sql-top-dept', day: 5, title: 'Top two salaries in each department', level: 'Medium', mins: 15, tags: ['CTE', 'DENSE_RANK'], bonus: true,
  ask: 'Return `department`, `name`, `salary` for everyone earning one of the two highest distinct salaries in their department.',
  start: 'WITH ranked AS (\n  \n)\nSELECT ', kind: 'query', hints: ['`DENSE_RANK` leaves no gap after a tie.', 'Exclude NULL salaries.'],
  sol: `WITH ranked AS (
  SELECT d.name AS department, e.name, e.salary,
         DENSE_RANK() OVER (PARTITION BY d.id ORDER BY e.salary DESC) AS r
  FROM employees e
  JOIN departments d ON d.id = e.department_id
  WHERE e.salary IS NOT NULL
)
SELECT department, name, salary FROM ranked WHERE r <= 2;`, why: 'With `RANK`, two people sharing first place would push the next salary to 3 and hide it.' },
{ id: 'sql-n-plus-one', day: 5, title: 'Remove an N+1', level: 'Medium', mins: 12, tags: ['LEFT JOIN', 'N+1'], bonus: true,
  ask: 'An app loads tenant 1’s documents, then runs one query per document to count its fields. Replace them all with **one** query: `id`, `title`, `field_count`. Documents with no fields must show 0.',
  start: 'SELECT ', kind: 'query', hints: ['An inner join would drop documents without fields.', '`COUNT(*)` counts the empty row as 1. Count a column from the right-hand table.'],
  sol: `SELECT d.id, d.title, COUNT(f.id) AS field_count
FROM documents d
LEFT JOIN extracted_fields f ON f.document_id = d.id
WHERE d.tenant_id = 1
GROUP BY d.id, d.title;`, why: '`COUNT(f.id)` ignores NULL, so an unmatched document gives 0.' },
{ id: 'sql-duplicates', day: 5, title: 'Find duplicate uploads', level: 'Easy', mins: 8, tags: ['GROUP BY'], bonus: true,
  ask: 'Find files uploaded more than once by the **same tenant** (same `sha256`). Return `tenant_id`, `sha256`, `copies`.',
  start: 'SELECT ', kind: 'query', hints: ['Two tenants may own the same file. That is not a duplicate.'],
  sol: `SELECT tenant_id, sha256, COUNT(*) AS copies
FROM documents
GROUP BY tenant_id, sha256
HAVING COUNT(*) > 1;`, why: 'Grouping by both columns respects tenant boundaries. Once cleaned up, a unique constraint on the same pair stops it happening again.' },
{ id: 'sql-running', day: 5, title: 'Running total', level: 'Medium', mins: 12, tags: ['window functions'], bonus: true,
  ask: 'For customer 3, return `id`, `created_at`, `amount` and `running_total`, oldest first, then by id.',
  start: 'SELECT ', kind: 'query', ordered: true, hints: ['`SUM(amount) OVER (ORDER BY …)`.', 'Two orders share a time. Add `id` to the window’s order, or both get the same total.'],
  sol: `SELECT id, created_at, amount,
       SUM(amount) OVER (ORDER BY created_at, id) AS running_total
FROM orders
WHERE customer_id = 3
ORDER BY created_at, id;`, why: 'The default window frame includes all rows with the same sort value, so ties need a unique tie-breaker.' },
{ id: 'sql-failure-rate', day: 5, title: 'Failure rate by model', level: 'Medium', mins: 12, tags: ['conditional aggregation'], bonus: true,
  ask: 'For finished jobs only (succeeded or failed), return `model`, `finished` and `failure_pct` rounded to 1 decimal place.',
  start: 'SELECT ', kind: 'query', hints: ['`SUM(CASE WHEN … THEN 1 ELSE 0 END)`', 'Multiply by `100.0`, not `100`, to avoid integer division.'],
  sol: `SELECT model, COUNT(*) AS finished,
       ROUND(100.0 * SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)
             / COUNT(*), 1) AS failure_pct
FROM jobs
WHERE status IN ('succeeded', 'failed')
GROUP BY model;`, why: 'Counting jobs that are still processing would make a model look better than it is.' },
{ id: 'sql-keyset', day: 5, title: 'The next page', level: 'Medium', mins: 15, tags: ['pagination'], bonus: true,
  ask: 'Tenant 1’s documents are listed newest first, 5 per page, using `(created_at, id)` as the cursor. The last item on page 1 was document **4**. Return `id`, `created_at` for the 5 documents that come right after it.',
  start: 'SELECT id, created_at\nFROM documents\nWHERE tenant_id = 1\n', kind: 'query', ordered: true, hints: ['“After” in newest-first order means smaller.', 'Compare both columns together: `(created_at, id) < (…, …)`.', 'You can read document 4’s values with a subquery.'],
  sol: `SELECT id, created_at
FROM documents
WHERE tenant_id = 1
  AND (created_at, id) < (SELECT created_at, id FROM documents WHERE id = 4)
ORDER BY created_at DESC, id DESC
LIMIT 5;`, why: 'It seeks straight to the position at any depth. Comparing only `created_at` would skip document 3, which has the same timestamp.' },
{ id: 'sql-index', day: 5, title: 'Make it use an index', level: 'Medium', mins: 12, tags: ['indexes', 'query plan'],
  ask: 'This query runs on every page load:\n\n```\nSELECT id, title FROM documents\nWHERE tenant_id = 1\nORDER BY created_at DESC LIMIT 20;\n```\n\nCreate **one** index so the database neither scans the table nor sorts. The check reads the real query plan.',
  start: 'CREATE INDEX idx_documents_ ON documents ();', kind: 'plan',
  target: 'SELECT id, title FROM documents WHERE tenant_id = 1 ORDER BY created_at DESC LIMIT 20',
  hints: ['Equality column first, then the sort column.', 'Try the wrong order too, and read what the plan says.'],
  sol: `CREATE INDEX idx_documents_tenant_created
    ON documents (tenant_id, created_at DESC);`, why: 'The index finds tenant 1 and walks its rows already in date order. The cost is more storage and a little extra work on each insert.' },
{ id: 'sql-idempotent', day: 5, title: 'Stop duplicate writes', level: 'Hard', mins: 15, tags: ['constraints', 'idempotency'], bonus: true,
  ask: 'Create a table `job_requests` with `tenant_id`, `idem_key` and `job_id`, so the same key can be used **once per tenant**. Then insert `(1, \'k1\', 501)`, and insert `(1, \'k1\', 502)` as a retry that is **ignored without an error**.',
  start: 'CREATE TABLE job_requests (\n  \n);\n', kind: 'script',
  checks: [['The retry kept the first job', "SELECT job_id FROM job_requests WHERE tenant_id = 1 AND idem_key = 'k1'", '[[501]]'], ['Another tenant can use the same key', "INSERT INTO job_requests (tenant_id, idem_key, job_id) VALUES (2, 'k1', 900); SELECT COUNT(*) FROM job_requests", '[[2]]'], ['A plain duplicate insert is refused', "INSERT INTO job_requests (tenant_id, idem_key, job_id) VALUES (1, 'k1', 777)", 'error']],
  hints: ['`UNIQUE (tenant_id, idem_key)` or a composite primary key.', '`INSERT … ON CONFLICT (…) DO NOTHING`'],
  sol: `CREATE TABLE job_requests (
  tenant_id INTEGER NOT NULL,
  idem_key  TEXT    NOT NULL,
  job_id    INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, idem_key)
);
INSERT INTO job_requests VALUES (1, 'k1', 501);
INSERT INTO job_requests VALUES (1, 'k1', 502)
ON CONFLICT (tenant_id, idem_key) DO NOTHING;`, why: 'The database decides, so two retries arriving together still leave one row. If nothing was inserted, read the row back and return its job.' }
].map(p => ({ ...p, lang: 'sql' }));
module.exports = { problems, seeds: [build(20261), build(777)], build };
