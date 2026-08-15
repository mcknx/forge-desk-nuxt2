/**
 * Cheap pre-build check: the fixture is internally consistent, and the four
 * rules that are easy to break still hold. Requires lib/rules.js directly —
 * the same file webpack bundles — so this cannot pass while the app is wrong.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const seed = require('../data/seed.json')
const rules = require('../lib/rules.js')

/* ---- fixture integrity ---- */

const clientIds = new Set(seed.clients.map((c) => c.id))
const taskIds = new Set(seed.tasks.map((t) => t.id))

assert.equal(clientIds.size, seed.clients.length, 'duplicate client id')
assert.equal(taskIds.size, seed.tasks.length, 'duplicate task id')
assert.ok(seed.clients.length >= 2 && seed.tasks.length >= 2)

for (const task of seed.tasks) {
  assert.ok(clientIds.has(task.clientId), `task ${task.id} points at missing client ${task.clientId}`)
  assert.ok(['todo', 'in_progress', 'blocked', 'done'].includes(task.status), `bad status on ${task.id}`)
  assert.ok(['low', 'medium', 'high', 'urgent'].includes(task.priority), `bad priority on ${task.id}`)
}

for (const entry of seed.timeEntries) {
  assert.ok(taskIds.has(entry.taskId), `time entry ${entry.id} points at missing task ${entry.taskId}`)
  assert.ok(clientIds.has(entry.clientId), `time entry ${entry.id} points at missing client`)
}

for (const client of seed.clients) {
  assert.ok(Number.isInteger(client.hourlyRateMinor), `${client.id} rate must be minor units`)
}

/* ---- the rules the two apps have to agree on ---- */

const TODAY = '2026-08-15'

assert.equal(rules.isOverdue({ status: 'todo', dueDate: '2026-08-14' }, TODAY), true)
assert.equal(rules.isOverdue({ status: 'todo', dueDate: TODAY }, TODAY), false, 'due today is not late yet')
assert.equal(rules.isOverdue({ status: 'done', dueDate: '2020-01-01' }, TODAY), false, 'a done task is never overdue')
assert.equal(rules.isOverdue({ status: 'todo', dueDate: null }, TODAY), false)

assert.equal(rules.isDueThisWeek({ status: 'todo', dueDate: '2026-08-22' }, TODAY), true)
assert.equal(rules.isDueThisWeek({ status: 'todo', dueDate: '2026-08-23' }, TODAY), false)
assert.equal(rules.isDueThisWeek({ status: 'done', dueDate: '2026-08-16' }, TODAY), false)

// Undated tasks sink to the bottom whichever way the column is sorted.
const dated = [
  { id: 'a', dueDate: '2026-01-02', priority: 'low', title: 'a', createdAt: '1' },
  { id: 'b', dueDate: null, priority: 'urgent', title: 'b', createdAt: '2' },
  { id: 'c', dueDate: '2026-01-01', priority: 'high', title: 'c', createdAt: '3' },
]
assert.deepEqual(rules.sortTasks(dated, 'dueDate', 'asc').map((t) => t.id), ['c', 'a', 'b'])
assert.deepEqual(rules.sortTasks(dated, 'dueDate', 'desc').map((t) => t.id), ['a', 'c', 'b'])
assert.deepEqual(rules.sortTasks(dated, 'priority', 'asc').map((t) => t.id), ['b', 'c', 'a'])
assert.equal(dated[0].id, 'a', 'sortTasks must not mutate its input')

// Paging clamps rather than returning an empty page.
assert.deepEqual(rules.paginate([1, 2, 3, 4, 5], 99, 2), { items: [5], total: 5, page: 3, perPage: 2, pages: 3 })
assert.deepEqual(rules.paginate([], 1, 10).pages, 1)

// Money stays in integers until the very last step.
assert.equal(rules.minutesToMinor(90, 4500), 6750)
assert.equal(rules.minutesToMinor(1, 4500), 75)
assert.equal(rules.formatMoney(123456789, 'USD'), '$1,234,567.89')
assert.equal(rules.formatMoney(0, 'PHP'), 'PHP 0.00')
assert.equal(rules.formatHours(0), '0m')
assert.equal(rules.formatHours(90), '1h 30m')
assert.equal(rules.formatHours(120), '2h')

assert.equal(rules.matches(['Northline Research', null], 'north'), true)
assert.equal(rules.matches(['Northline Research'], 'zzz'), false)
assert.equal(rules.matches(['anything'], ''), true, 'an empty search matches everything')

console.log(
  `forge-desk-nuxt2 check ok — ${seed.clients.length} clients, ${seed.tasks.length} tasks, ` +
    `${seed.timeEntries.length} time entries, ${seed.invoices.length} invoices`
)
