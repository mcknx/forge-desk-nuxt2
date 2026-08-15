<template>
  <div>
    <div class="crumbs">
      <nuxt-link to="/clients">Clients</nuxt-link> &rsaquo; {{ client.name }}
    </div>

    <h1>
      {{ client.name }}
      <span class="tag" :class="client.status">{{ client.status | statusLabel }}</span>
    </h1>

    <div class="cols">
      <div class="col">
        <div class="panel">
          <div class="hd">Account</div>
          <div class="bd">
            <table class="kv">
              <tbody>
                <tr>
                  <td class="k">Company</td>
                  <td>{{ client.company }}</td>
                </tr>
                <tr>
                  <td class="k">Contact</td>
                  <td>
                    <a :href="'mailto:' + client.email">{{ client.email }}</a>
                  </td>
                </tr>
                <tr>
                  <td class="k">Rate</td>
                  <td>{{ client.hourlyRateMinor | rate(client.currency) }}</td>
                </tr>
                <tr>
                  <td class="k">Client since</td>
                  <td>{{ client.createdAt | shortDate }}</td>
                </tr>
                <tr>
                  <td class="k">Last touched</td>
                  <td>{{ client.updatedAt | shortDate }}</td>
                </tr>
                <tr>
                  <td class="k">Notes</td>
                  <td>{{ client.notes || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col">
        <div class="stats">
          <div class="stat">
            <div class="n">{{ openCount }}</div>
            <div class="l">Open tasks</div>
          </div>
          <div class="stat" :class="{ warn: overdueCount > 0 }">
            <div class="n">{{ overdueCount }}</div>
            <div class="l">Overdue</div>
          </div>
        </div>

        <div class="panel">
          <div class="hd">Billing</div>
          <div class="bd">
            <table class="kv">
              <tbody>
                <tr>
                  <td class="k">Time logged</td>
                  <td>{{ loggedMinutes | hours }}</td>
                </tr>
                <tr>
                  <td class="k">Unbilled</td>
                  <td>
                    {{ unbilled.minutes | hours }}
                    &mdash; {{ unbilled.amountMinor | money(client.currency) }}
                  </td>
                </tr>
                <tr>
                  <td class="k">Invoices</td>
                  <td>{{ invoices.length }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="hd">
        Tasks ({{ tasks.length }})
        <span class="muted" style="font-weight: normal">
          &mdash; due date first, undated last
        </span>
      </div>
      <div class="bd tight">
        <table class="grid">
          <thead>
            <tr>
              <th>Task</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Due</th>
              <th class="num">Estimate</th>
              <th class="num">Logged</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in tasks" :key="task.id">
              <td>
                <nuxt-link :to="'/tasks/' + task.id">{{ task.title }}</nuxt-link>
              </td>
              <td>
                <span class="tag" :class="task.status">{{ task.status | statusLabel }}</span>
              </td>
              <td>
                <span class="tag" :class="task.priority">{{ task.priority | statusLabel }}</span>
              </td>
              <td>
                <span v-if="isOverdue(task)" class="tag overdue">
                  {{ task.dueDate | shortDate }}
                </span>
                <span v-else>{{ task.dueDate | shortDate }}</span>
              </td>
              <td class="num">{{ task.estimateMinutes | hours }}</td>
              <td class="num">{{ minutesFor(task.id) | hours }}</td>
            </tr>
            <tr v-if="!tasks.length">
              <td colspan="6">
                <div class="empty">No tasks on this account.</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="cols">
      <div class="col">
        <div class="panel">
          <div class="hd">Recent time entries</div>
          <div class="bd tight">
            <table class="grid">
              <thead>
                <tr>
                  <th>Worked on</th>
                  <th>Note</th>
                  <th class="num">Time</th>
                  <th>Billing</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in entries" :key="entry.id">
                  <td>{{ entry.workedOn | shortDate }}</td>
                  <td>{{ entry.note }}</td>
                  <td class="num">{{ entry.minutes | hours }}</td>
                  <td>
                    <span v-if="!entry.billable" class="tag">Non-billable</span>
                    <span v-else-if="entry.invoiceId" class="tag done">Invoiced</span>
                    <span v-else class="tag in_progress">Unbilled</span>
                  </td>
                </tr>
                <tr v-if="!entries.length">
                  <td colspan="4">
                    <div class="empty">Nothing logged yet.</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col">
        <div class="panel">
          <div class="hd">Invoices</div>
          <div class="bd tight">
            <table class="grid">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Status</th>
                  <th>Issued</th>
                  <th class="num">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="invoice in invoices" :key="invoice.id">
                  <td>{{ invoice.number }}</td>
                  <td>
                    <span class="tag" :class="invoice.status">{{ invoice.status | statusLabel }}</span>
                  </td>
                  <td>{{ invoice.issuedOn | shortDate }}</td>
                  <td class="num">{{ invoice.totalMinor | money(invoice.currency) }}</td>
                </tr>
                <tr v-if="!invoices.length">
                  <td colspan="4">
                    <div class="empty">No invoices raised.</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <p>
      <nuxt-link :to="{ path: '/tasks', query: { clientId: client.id } }" class="btn">
        Filter the task list to this client
      </nuxt-link>
    </p>
  </div>
</template>

<script>
import {
  getClient,
  listTasksForClient,
  listTimeEntries,
  listInvoicesForClient,
  unbilledForClient
} from '~/lib/data'
import rules from '~/lib/rules'

export default {
  middleware: 'track',

  /**
   * `error` comes out of the Nuxt 2 context; calling it renders
   * layouts/error.vue with that status instead of throwing. A missing id has
   * to 404 rather than blow up on `client.name` below.
   */
  asyncData({ params, error }) {
    const client = getClient(params.id)
    if (!client) {
      return error({ statusCode: 404, message: 'No client with id "' + params.id + '".' })
    }

    const tasks = listTasksForClient(client.id)
    const allEntries = listTimeEntries({ clientId: client.id })

    // One pass over the entries instead of filtering per task row.
    const minutesByTask = {}
    allEntries.forEach(function (entry) {
      minutesByTask[entry.taskId] = (minutesByTask[entry.taskId] || 0) + entry.minutes
    })

    return {
      client: client,
      tasks: tasks,
      entries: allEntries.slice(0, 10),
      loggedMinutes: allEntries.reduce((sum, e) => sum + e.minutes, 0),
      minutesByTask: minutesByTask,
      invoices: listInvoicesForClient(client.id),
      unbilled: unbilledForClient(client)
    }
  },

  computed: {
    openCount() {
      return this.tasks.filter((t) => t.status !== 'done').length
    },
    overdueCount() {
      return this.tasks.filter((t) => rules.isOverdue(t)).length
    }
  },

  methods: {
    isOverdue(task) {
      return rules.isOverdue(task)
    },
    minutesFor(taskId) {
      return this.minutesByTask[taskId] || 0
    }
  },

  head() {
    // asyncData bailed with error() — the error layout renders instead.
    if (!this.client) return {}
    return {
      title: this.client.name + ' — Forge Desk (Nuxt 2)',
      meta: [
        {
          hid: 'description',
          name: 'description',
          content:
            this.client.name +
            ' — ' +
            this.tasks.length +
            ' tasks, ' +
            this.openCount +
            ' still open.'
        }
      ]
    }
  }
}
</script>
