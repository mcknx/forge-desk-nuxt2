<template>
  <div>
    <div class="crumbs">
      <nuxt-link to="/tasks">Tasks</nuxt-link> &rsaquo;
      <nuxt-link :to="'/clients/' + client.id">{{ client.name }}</nuxt-link> &rsaquo;
      {{ task.title }}
    </div>

    <h1>
      {{ task.title }}
      <span class="tag" :class="task.status">{{ task.status | statusLabel }}</span>
      <span class="tag" :class="task.priority">{{ task.priority | statusLabel }}</span>
      <span v-if="overdue" class="tag overdue">Overdue</span>
    </h1>

    <div v-if="overdue" class="notice">
      Due {{ task.dueDate | shortDate }} and still open. Done tasks never appear
      here, however late they were finished &mdash; that rule lives in
      <code>lib/rules.js</code> and is shared with the Nuxt 3 API.
    </div>

    <div class="cols">
      <div class="col">
        <div class="panel">
          <div class="hd">Detail</div>
          <div class="bd">
            <p>{{ task.description }}</p>
            <table class="kv">
              <tbody>
                <tr>
                  <td class="k">Client</td>
                  <td>
                    <nuxt-link :to="'/clients/' + client.id">{{ client.name }}</nuxt-link>
                    <span class="muted">({{ client.company }})</span>
                  </td>
                </tr>
                <tr>
                  <td class="k">Due</td>
                  <td>{{ task.dueDate | shortDate }}</td>
                </tr>
                <tr>
                  <td class="k">Estimate</td>
                  <td>{{ task.estimateMinutes | hours }}</td>
                </tr>
                <tr>
                  <td class="k">Logged</td>
                  <td>
                    {{ loggedMinutes | hours }}
                    <span :class="varianceClass">({{ varianceLabel }})</span>
                  </td>
                </tr>
                <tr>
                  <td class="k">Value at rate</td>
                  <td>
                    {{ valueMinor | money(client.currency) }}
                    <span class="muted">
                      at {{ client.hourlyRateMinor | rate(client.currency) }}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td class="k">Created</td>
                  <td>{{ task.createdAt | shortDate }}</td>
                </tr>
                <tr>
                  <td class="k">Updated</td>
                  <td>{{ task.updatedAt | shortDate }}</td>
                </tr>
                <tr>
                  <td class="k">Id</td>
                  <td><code>{{ task.id }}</code></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col">
        <div class="panel">
          <div class="hd">Time entries ({{ entries.length }})</div>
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
                    <div class="empty">No time logged against this task.</div>
                  </td>
                </tr>
              </tbody>
              <tfoot v-if="entries.length">
                <tr>
                  <th colspan="2">Total</th>
                  <th class="num">{{ loggedMinutes | hours }}</th>
                  <th>{{ billableMinutes | hours }} billable</th>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="hd">Siblings on this account</div>
          <div class="bd tight">
            <table class="grid">
              <tbody>
                <tr v-for="sibling in siblings" :key="sibling.id">
                  <td>
                    <nuxt-link :to="'/tasks/' + sibling.id">{{ sibling.title }}</nuxt-link>
                  </td>
                  <td>
                    <span class="tag" :class="sibling.status">{{ sibling.status | statusLabel }}</span>
                  </td>
                  <td>{{ sibling.dueDate | shortDate }}</td>
                </tr>
                <tr v-if="!siblings.length">
                  <td colspan="3">
                    <div class="empty">This is the only task on the account.</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getTask, getClient, listTimeEntries, listTasksForClient } from '~/lib/data'
import rules from '~/lib/rules'

export default {
  middleware: 'track',

  asyncData({ params, error }) {
    const task = getTask(params.id)
    if (!task) {
      return error({ statusCode: 404, message: 'No task with id "' + params.id + '".' })
    }

    const client = getClient(task.clientId)
    if (!client) {
      // A task pointing at a missing client means the fixture is broken, not
      // that the URL is wrong — say so instead of rendering a blank header.
      return error({
        statusCode: 500,
        message: 'Task ' + task.id + ' references missing client ' + task.clientId + '.'
      })
    }

    const entries = listTimeEntries({ taskId: task.id })
    const loggedMinutes = entries.reduce((sum, e) => sum + e.minutes, 0)

    return {
      task: task,
      client: client,
      entries: entries,
      loggedMinutes: loggedMinutes,
      billableMinutes: entries.filter((e) => e.billable).reduce((sum, e) => sum + e.minutes, 0),
      valueMinor: rules.minutesToMinor(loggedMinutes, client.hourlyRateMinor),
      siblings: listTasksForClient(task.clientId)
        .filter((t) => t.id !== task.id)
        .slice(0, 8)
    }
  },

  computed: {
    overdue() {
      return rules.isOverdue(this.task)
    },

    varianceMinutes() {
      return this.loggedMinutes - this.task.estimateMinutes
    },

    varianceLabel() {
      if (!this.varianceMinutes) return 'on estimate'
      const over = this.varianceMinutes > 0
      return rules.formatHours(Math.abs(this.varianceMinutes)) + (over ? ' over' : ' under')
    },

    varianceClass() {
      return this.varianceMinutes > 0 ? 'tag overdue' : 'muted'
    }
  },

  head() {
    if (!this.task) return {}
    return {
      title: this.task.title + ' — Forge Desk (Nuxt 2)',
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: this.task.title + ' for ' + this.client.name + ' — ' + this.task.status + '.'
        }
      ]
    }
  }
}
</script>
