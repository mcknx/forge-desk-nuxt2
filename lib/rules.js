/**
 * Pure domain rules, deliberately CommonJS with no imports: webpack bundles it
 * for the app and scripts/check.mjs requires the very same file, so the checked
 * rules and the shipped rules can never drift apart.
 *
 * Mirrors ../forge-desk-nuxt3/server/utils/logic.ts. When a rule changes there
 * it changes here, otherwise the two apps answer the same question differently.
 */

var PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };
var STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  blocked: "Blocked",
  done: "Done",
  active: "Active",
  paused: "Paused",
  archived: "Archived"
};

function todayISO(now) {
  return (now || new Date()).toISOString().slice(0, 10);
}

function addDaysISO(iso, days) {
  var d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** A closed task is never overdue, however late it was actually finished. */
function isOverdue(task, today) {
  var day = today || todayISO();
  return task.status !== "done" && !!task.dueDate && task.dueDate < day;
}

function isDueThisWeek(task, today) {
  var day = today || todayISO();
  if (task.status === "done" || !task.dueDate) return false;
  return task.dueDate >= day && task.dueDate <= addDaysISO(day, 7);
}

/** Rounds once, at the end, on integers — per-entry rounding drifts invoices. */
function minutesToMinor(minutes, hourlyRateMinor) {
  return Math.round((minutes * hourlyRateMinor) / 60);
}

function matches(haystacks, needle) {
  if (!needle) return true;
  var q = String(needle).toLowerCase();
  for (var i = 0; i < haystacks.length; i++) {
    if (
      String(haystacks[i] || "")
        .toLowerCase()
        .indexOf(q) !== -1
    )
      return true;
  }
  return false;
}

/**
 * Page envelope identical to the Nitro API's Page<T>. Clamping page to the last
 * real page keeps "?page=99" from rendering an empty table after a filter cuts
 * the result set down.
 */
function paginate(items, page, perPage) {
  var size = Math.max(1, perPage || 10);
  var total = items.length;
  var pages = Math.max(1, Math.ceil(total / size));
  var safePage = Math.min(Math.max(1, page || 1), pages);
  return {
    items: items.slice((safePage - 1) * size, safePage * size),
    total: total,
    page: safePage,
    perPage: size,
    pages: pages
  };
}

function sortClients(items, sort, dir) {
  var sign = dir === "desc" ? -1 : 1;
  return items.slice().sort(function (a, b) {
    if (sort === "name") return sign * a.name.localeCompare(b.name);
    var key = sort === "updatedAt" ? "updatedAt" : "createdAt";
    return sign * a[key].localeCompare(b[key]);
  });
}

function sortTasks(items, sort, dir) {
  var sign = dir === "desc" ? -1 : 1;
  return items.slice().sort(function (a, b) {
    if (sort === "priority")
      return sign * (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    if (sort === "title") return sign * a.title.localeCompare(b.title);
    if (sort === "createdAt") return sign * a.createdAt.localeCompare(b.createdAt);
    // Undated tasks sink to the bottom in BOTH directions — a null due date
    // means "someday", not "the year 1970".
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return sign * a.dueDate.localeCompare(b.dueDate);
  });
}

/** Last `days` days of logged minutes, oldest first, gaps filled with zero. */
function dailyMinutes(entries, days, today) {
  var span = days || 14;
  var day = today || todayISO();
  var dates = [];
  var totals = {};
  for (var i = span - 1; i >= 0; i--) {
    var iso = addDaysISO(day, -i);
    dates.push(iso);
    totals[iso] = 0;
  }
  for (var j = 0; j < entries.length; j++) {
    var e = entries[j];
    if (totals[e.workedOn] !== undefined) totals[e.workedOn] += e.minutes;
  }
  return dates.map(function (d) {
    return { date: d, minutes: totals[d] };
  });
}

/*
 * Formatting lives here rather than in plugins/filters.js so it is testable
 * outside a browser. The Vue filters are thin wrappers over these.
 */

function formatMoney(minor, currency) {
  var code = currency || "USD";
  var major = (minor || 0) / 100;
  var fixed = Math.abs(major).toFixed(2);
  var parts = fixed.split(".");
  // Thousands separator by hand: Intl renders differently in Node and the
  // browser unless every call pins a locale, and a mismatch is a hydration bug.
  var whole = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  var symbol =
    code === "USD" ? "$" : code === "EUR" ? "€" : code === "GBP" ? "£" : code + " ";
  return (major < 0 ? "-" : "") + symbol + whole + "." + parts[1];
}

function formatHours(minutes) {
  var value = minutes || 0;
  var whole = Math.trunc(Math.abs(value) / 60);
  var rest = Math.abs(value) % 60;
  var sign = value < 0 ? "-" : "";
  if (!whole) return sign + rest + "m";
  return rest ? sign + whole + "h " + rest + "m" : sign + whole + "h";
}

var MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

function formatDate(iso) {
  if (!iso) return "—";
  var d = new Date(iso.length === 10 ? iso + "T00:00:00Z" : iso);
  if (isNaN(d.getTime())) return "—";
  return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}

function statusLabel(value) {
  if (STATUS_LABELS[value]) return STATUS_LABELS[value];
  var words = String(value || "").replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

module.exports = {
  PRIORITY_RANK: PRIORITY_RANK,
  todayISO: todayISO,
  addDaysISO: addDaysISO,
  isOverdue: isOverdue,
  isDueThisWeek: isDueThisWeek,
  minutesToMinor: minutesToMinor,
  matches: matches,
  paginate: paginate,
  sortClients: sortClients,
  sortTasks: sortTasks,
  dailyMinutes: dailyMinutes,
  formatMoney: formatMoney,
  formatHours: formatHours,
  formatDate: formatDate,
  statusLabel: statusLabel
};
