/**
 * Data access layer over the bundled fixture. This is the Nuxt 2 stand-in for
 * the Nitro routes in ../forge-desk-nuxt3/server/api: same query options, same
 * filter/sort semantics, same { items, total, page, perPage, pages } envelope.
 *
 * There is no server here — `target: 'static'` means every page is rendered at
 * generate time, so "the API" is a synchronous module read.
 */
import seed from "../data/seed.json";
import rules from "./rules";

const CLIENT_SORTS = ["name", "createdAt", "updatedAt"];
const TASK_SORTS = ["dueDate", "priority", "createdAt", "title"];

function pick(value, allowed, fallback) {
  return allowed.indexOf(value) === -1 ? fallback : value;
}

function toInt(value, fallback) {
  const n = parseInt(value, 10);
  return isFinite(n) && n > 0 ? n : fallback;
}

export function clientQuery(query) {
  const q = query || {};
  return {
    q: q.q || "",
    status: q.status || "all",
    sort: pick(q.sort, CLIENT_SORTS, "name"),
    dir: q.dir === "desc" ? "desc" : "asc",
    page: toInt(q.page, 1),
    perPage: toInt(q.perPage, 8)
  };
}

export function taskQuery(query) {
  const q = query || {};
  return {
    q: q.q || "",
    clientId: q.clientId || "",
    status: q.status || "all",
    priority: q.priority || "all",
    overdue: q.overdue === true || q.overdue === "true" || q.overdue === "1",
    sort: pick(q.sort, TASK_SORTS, "dueDate"),
    dir: q.dir === "desc" ? "desc" : "asc",
    page: toInt(q.page, 1),
    perPage: toInt(q.perPage, 10)
  };
}

/** Every client, unsorted — the Vuex store loads this once and filters locally. */
export function allClients() {
  return seed.clients;
}

export function allTasks() {
  return seed.tasks;
}

/** GET /api/clients — filter, sort, then page, in that order. */
export function listClients(query) {
  const opts = clientQuery(query);
  let items = seed.clients;
  if (opts.status !== "all") {
    items = items.filter((c) => c.status === opts.status);
  }
  if (opts.q) {
    items = items.filter((c) =>
      rules.matches([c.name, c.company, c.email, c.notes], opts.q)
    );
  }
  return rules.paginate(
    rules.sortClients(items, opts.sort, opts.dir),
    opts.page,
    opts.perPage
  );
}

/** GET /api/clients/:id */
export function getClient(id) {
  return seed.clients.find((c) => c.id === id) || null;
}

/** GET /api/tasks */
export function listTasks(query) {
  const opts = taskQuery(query);
  let items = seed.tasks;
  if (opts.clientId) items = items.filter((t) => t.clientId === opts.clientId);
  if (opts.status !== "all") items = items.filter((t) => t.status === opts.status);
  if (opts.priority !== "all") items = items.filter((t) => t.priority === opts.priority);
  if (opts.overdue) items = items.filter((t) => rules.isOverdue(t));
  if (opts.q)
    items = items.filter((t) => rules.matches([t.title, t.description], opts.q));
  return rules.paginate(
    rules.sortTasks(items, opts.sort, opts.dir),
    opts.page,
    opts.perPage
  );
}

/** GET /api/tasks/:id */
export function getTask(id) {
  return seed.tasks.find((t) => t.id === id) || null;
}

export function listTasksForClient(clientId) {
  return rules.sortTasks(
    seed.tasks.filter((t) => t.clientId === clientId),
    "dueDate",
    "asc"
  );
}

/** GET /api/time — newest worked-on day first, same as the Nitro route. */
export function listTimeEntries(query) {
  const q = query || {};
  let items = seed.timeEntries;
  if (q.clientId) items = items.filter((e) => e.clientId === q.clientId);
  if (q.taskId) items = items.filter((e) => e.taskId === q.taskId);
  if (q.unbilledOnly) items = items.filter((e) => e.billable && !e.invoiceId);
  const sorted = items.slice().sort((a, b) => b.workedOn.localeCompare(a.workedOn));
  return q.limit ? sorted.slice(0, q.limit) : sorted;
}

export function listInvoicesForClient(clientId) {
  return seed.invoices
    .filter((i) => i.clientId === clientId)
    .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn));
}

/** Newest first — the dashboard's activity feed. */
export function listActivity(limit) {
  const sorted = seed.activity
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return limit ? sorted.slice(0, limit) : sorted;
}

export function taskCounts(tasks) {
  const list = tasks || seed.tasks;
  return {
    total: list.length,
    todo: list.filter((t) => t.status === "todo").length,
    in_progress: list.filter((t) => t.status === "in_progress").length,
    blocked: list.filter((t) => t.status === "blocked").length,
    done: list.filter((t) => t.status === "done").length,
    overdue: list.filter((t) => rules.isOverdue(t)).length,
    dueThisWeek: list.filter((t) => rules.isDueThisWeek(t)).length
  };
}

export function clientCounts(clients) {
  const list = clients || seed.clients;
  return {
    total: list.length,
    active: list.filter((c) => c.status === "active").length,
    paused: list.filter((c) => c.status === "paused").length,
    archived: list.filter((c) => c.status === "archived").length
  };
}

/** GET /api/stats — same shape as DashboardStats in the Nuxt 3 types. */
export function getStats() {
  const rateOf = {};
  seed.clients.forEach((c) => {
    rateOf[c.id] = c.hourlyRateMinor;
  });

  const unbilledMinor = seed.timeEntries
    .filter((e) => e.billable && !e.invoiceId)
    .reduce(
      (sum, e) => sum + rules.minutesToMinor(e.minutes, rateOf[e.clientId] || 0),
      0
    );

  return {
    clients: clientCounts(),
    tasks: taskCounts(),
    time: {
      daily: rules.dailyMinutes(seed.timeEntries, 14),
      totalMinutes: seed.timeEntries.reduce((sum, e) => sum + e.minutes, 0),
      billableMinutes: seed.timeEntries
        .filter((e) => e.billable)
        .reduce((sum, e) => sum + e.minutes, 0)
    },
    revenue: {
      // Mixed-currency desks would need per-currency totals; the demo reports
      // the majority currency and says so in the UI.
      currency: (seed.clients[0] && seed.clients[0].currency) || "USD",
      outstandingMinor: seed.invoices
        .filter((i) => i.status === "sent")
        .reduce((s, i) => s + i.totalMinor, 0),
      paidMinor: seed.invoices
        .filter((i) => i.status === "paid")
        .reduce((s, i) => s + i.totalMinor, 0),
      unbilledMinor: unbilledMinor
    }
  };
}

/** Billable minutes a client has logged that nobody has invoiced yet. */
export function unbilledForClient(client) {
  const minutes = seed.timeEntries
    .filter((e) => e.clientId === client.id && e.billable && !e.invoiceId)
    .reduce((sum, e) => sum + e.minutes, 0);
  return {
    minutes: minutes,
    amountMinor: rules.minutesToMinor(minutes, client.hourlyRateMinor)
  };
}

export { rules };
