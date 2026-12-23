'use strict';
/* Incident room: pick five actions in order. Each action shows made-up evidence.
   ideal: the best position (1-5) for a good action; 0 = not a priority; -1 = makes things worse. */
module.exports = [
{ id: 'slow-api', title: 'The API got slow', when: 'Tuesday, 14:20',
  brief: 'p95 latency has risen from 250 ms to 4 seconds. Customers are complaining. You are on call.',
  metrics: [['p95 latency', 'ms', [240, 250, 245, 260, 255, 900, 2100, 3300, 3900, 4000]], ['Database CPU', '%', [35, 38, 36, 40, 37, 62, 78, 86, 90, 90]], ['Queue depth', 'jobs', [12, 10, 14, 11, 13, 90, 210, 380, 560, 740]], ['Model timeouts', '/min', [0, 1, 0, 0, 1, 2, 4, 3, 5, 4]]],
  actions: [
    { t: 'Acknowledge, open the dashboards and list recent changes', ideal: 1, e: 'All four graphs turned at **14:05**. A release went out at **14:02**: “show field counts on the document list”.', r: 'You know when it started and have a suspect. Nothing has been broken or lost.' },
    { t: 'Look at active queries, locks and query plans', ideal: 2, e: '```\ncalls/min  mean    query\n  48,200   11 ms   SELECT * FROM extracted_fields WHERE document_id = $1\n     410   35 ms   SELECT * FROM documents WHERE tenant_id = $1 …\nlocks waiting: 0      pool: 40 of 40 in use\n```', r: 'About 118 small queries for each list request: an N+1 from the new release. It isn’t locking.' },
    { t: 'Limit incoming work and pause the nightly re-index job', ideal: 3, e: 'Database CPU **90% → 71%**. p95 **4.0 s → 1.9 s**. 3% of requests now get a quick 503 with `Retry-After`.', r: 'The impact is smaller, and the evidence is still visible.' },
    { t: 'Check queue age and model timeouts; add a deadline and circuit breaker', ideal: 4, e: 'Oldest job: **11 min**. Workers hold a database connection while waiting up to 120 s for the model.', r: 'A 20 s deadline frees connections. The timeouts add to the problem but did not start it.' },
    { t: 'Roll back the 14:02 release and watch p95, errors and queue age', ideal: 5, e: 'p95 back to **260 ms** in 4 minutes. Database CPU **39%**. The queue empties in 9 minutes.', r: 'Confirmed: the release caused it. Next: a batched query, and a test that counts queries.' },
    { t: 'Double the number of workers to clear the queue', ideal: -1, e: 'Database CPU **90% → 99%**. Workers and API now fight for connections. p95 rises to 9 s.', r: 'The database was the bottleneck, and you sent it more work.' },
    { t: 'Restart every API server', ideal: -1, e: 'Two minutes of errors. Then p95 returns to 4 s. The connection list and in-memory traces are gone.', r: 'It cleared evidence, not the cause.' },
    { t: 'Raise the client timeout to 30 seconds', ideal: -1, e: 'Fewer timeout errors on the graph. Requests in progress triple, and users wait longer.', r: 'This hides the symptom and holds resources for longer.' },
    { t: 'Start planning a move to a bigger database', ideal: 0, e: 'Two weeks of work, by a first estimate.', r: 'Perhaps useful one day. It does nothing for the next hour.' }
  ], lesson: 'Look for the change, find the saturated part, reduce load, protect the workers, then remove the cause and verify.' },
{ id: 'frames', title: 'Alerts arrive late', when: 'Friday, 09:10',
  brief: 'A camera safety system reports events up to 40 seconds late, and the process restarts every hour. There are 12 streams and one GPU.',
  metrics: [['Alert delay', 's', [1, 1, 2, 5, 11, 18, 25, 31, 36, 40]], ['Memory', 'GB', [3, 3.2, 4, 5.5, 7, 9, 11, 13, 14.5, 15.6]], ['GPU use', '%', [71, 73, 88, 96, 97, 98, 97, 98, 98, 98]], ['Frames waiting', 'k', [0, 0, 0.8, 2.2, 4, 6.1, 8.3, 10.2, 11.8, 13]]],
  actions: [
    { t: 'Check when it started, what changed, and which cameras are affected', ideal: 1, e: 'It began at **07:55**. Four cameras were added at 07:50. **All** 12 streams are late.', r: 'All streams are late, so the shared stage is the suspect, not one camera.' },
    { t: 'Measure each stage: decode, queue wait, inference, publish', ideal: 2, e: '```\ndecode      8 ms\nqueue  38,400 ms   <--\ninfer      42 ms\npublish     6 ms\narriving 300 frames/s, processed 190 frames/s\n```', r: 'Nearly all the delay is waiting. Frames arrive faster than the GPU can process them.' },
    { t: 'Sample fewer frames per camera for now', ideal: 3, e: '25 → 12 frames/s per stream. Arriving: **144/s**. The queue starts to shrink.', r: 'Demand is below capacity. Agree with safety staff that 12 frames/s still catches the events.' },
    { t: 'Bound the queue and drop the oldest frames', ideal: 4, e: 'Memory drops to **3.4 GB** and stays there. Alert delay **under 1 s**. The dropped-frame count is now visible.', r: 'The queue can no longer hide an overload. Drops are a number you can alert on.' },
    { t: 'Batch inference across cameras and confirm delay, drops and memory', ideal: 5, e: 'Batches of 8 give **410 frames/s** at 74% GPU. Full frame rate is restored with no drops.', r: 'Capacity is now above demand, with headroom you have measured.' },
    { t: 'Add more RAM', ideal: -1, e: 'It now restarts every 3 hours instead of 1. Alert delay reaches 110 s.', r: 'A larger unbounded queue only makes everything later.' },
    { t: 'Run one Python thread per frame', ideal: -1, e: 'Memory climbs faster. The GPU is still at 98%.', r: 'The GPU is the limit. Threads add overhead, not capacity.' },
    { t: 'Restart the service every 30 minutes', ideal: -1, e: 'Delay falls to zero, climbs again, and each restart loses 20 s of video.', r: 'Gaps in a safety system are worse than a visible problem.' },
    { t: 'Retrain a more accurate model', ideal: 0, e: 'Accuracy was not the complaint.', r: 'A larger model could even be slower.' }
  ], lesson: 'If work arrives faster than it is finished, no queue is big enough. Bound it, drop what has lost its value, then raise capacity.' },
{ id: 'tenant-leak', title: 'I can see someone else’s invoice', when: 'Monday, 16:45',
  brief: 'A Globex user writes to support: the search page showed them an Acme invoice. They attached a screenshot.',
  metrics: [['Searches', '/min', [40, 42, 41, 45, 44, 43, 46, 44, 45, 47]], ['Error rate', '%', [0.1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.2, 0.1, 0.1, 0.1]], ['Cache hits', '%', [0, 0, 0, 0, 61, 68, 71, 72, 72, 73]], ['p95 latency', 'ms', [310, 305, 312, 300, 90, 82, 80, 79, 81, 80]]],
  actions: [
    { t: 'Declare a security incident, tell the security lead, and save the evidence', ideal: 1, e: 'Incident opened 16:47. Screenshot, request ID and log copies saved. Legal and privacy contacts told.', r: 'There may be legal deadlines for telling customers. The clock starts now.' },
    { t: 'Turn off the search cache to stop the exposure', ideal: 2, e: 'The graphs show a search cache switched on at 15:10. It is now off. Search is slower, at **310 ms**, and no new cross-tenant hits appear.', r: 'Stopping the leak matters more than speed.' },
    { t: 'Reproduce it safely with two test tenants', ideal: 3, e: '```\ncache key:  search:invoice\nexpected:   search:{tenant_id}:invoice\n```', r: 'The database filter is right. The cache key has no tenant, so the first result is served to everyone.' },
    { t: 'Work out from the logs exactly who saw what', ideal: 4, e: '**37** responses to **9** users in **3** tenants, between 15:10 and 16:49.', r: 'Customers can be told facts, not guesses.' },
    { t: 'Fix the key, add cross-tenant tests, then turn the cache back on', ideal: 5, e: 'The key is now built by one function that requires a tenant. The new test fails on the old code and passes on the new.', r: 'The bug is fixed, and so is the way it got in.' },
    { t: 'Delete the logs that contain invoice data', ideal: -1, e: 'The record of who saw what is gone.', r: 'You can no longer tell customers what happened, and may have broken a legal duty.' },
    { t: 'Reply that it was a display glitch', ideal: -1, e: 'The user posts the screenshot publicly.', r: 'Never state a cause you haven’t confirmed.' },
    { t: 'Add an is-this-your-tenant check in the web page', ideal: -1, e: 'The page hides the row. The API still returns it.', r: 'Checks in the browser are not security.' },
    { t: 'Increase the cache size', ideal: 0, e: 'Hit rate 73% → 75%.', r: 'It would spread the wrong results a little further.' }
  ], lesson: 'Error rates stayed flat the whole time. Security bugs often look healthy on a dashboard, so test for them on purpose.' }
];
