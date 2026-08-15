<template>
  <div>
    <h1>Dashboard</h1>
    <p class="muted">
      Everything below is computed from <code>data/seed.json</code> at generate
      time by <code>asyncData</code> &mdash; the same numbers
      <code>/api/stats</code> returns in the Nuxt 3 build.
    </p>

    <div class="stats">
      <div class="stat">
        <div class="n">{{ stats.clients.total }}</div>
        <div class="l">Clients</div>
      </div>
      <div class="stat">
        <div class="n">{{ stats.tasks.total }}</div>
        <div class="l">Tasks</div>
      </div>
      <div class="stat" :class="{ warn: stats.tasks.overdue > 0 }">
        <div class="n">{{ stats.tasks.overdue }}</div>
        <div class="l">Overdue</div>
      </div>
      <div class="stat">
        <div class="n">{{ stats.tasks.dueThisWeek }}</div>
        <div class="l">Due in 7 days</div>
      </div>
    </div>

    <div class="cols">
      <div class="col">
        <div class="panel">
          <div class="hd">Tasks by status</div>
          <div class="bd tight">
            <table class="grid">
              <tbody>
                <tr v-for="row in statusRows" :key="row.key">
                  <td style="width: 120px">
                    <span class="tag" :class="row.key">{{ row.key | statusLabel }}</span>
                  </td>
                  <td class="num">{{ row.count }}</td>
                  <td>
                    <nuxt-link :to="{ path: '/tasks', query: { status: row.key } }">
                      open list
                    </nuxt-link>
                  </td>
                </tr>
                <tr>
                  <td><strong>Overdue</strong></td>
                  <td class="num">
                    <strong>{{ stats.tasks.overdue }}</strong>
                  </td>
                  <td>
                    <nuxt-link :to="{ path: '/tasks', query: { overdue: '1' } }">
                      open list
                    </nuxt-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="hd">Clients by status</div>
          <div class="bd tight">
            <table class="grid">
              <tbody>
                <tr v-for="row in clientRows" :key="row.key">
                  <td style="width: 120px">
                    <span class="tag" :class="row.key">{{ row.key | statusLabel }}</span>
                  </td>
                  <td class="num">{{ row.count }}</td>
                  <td>
                    <nuxt-link :to="{ path: '/clients', query: { status: row.key } }">
                      open list
                    </nuxt-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="hd">Money</div>
          <div class="bd">
            <table class="kv">
              <tbody>
                <tr>
                  <td class="k">Outstanding</td>
                  <td>{{ stats.revenue.outstandingMinor | money(stats.revenue.currency) }}</td>
                </tr>
                <tr>
                  <td class="k">Paid</td>
                  <td>{{ stats.revenue.paidMinor | money(stats.revenue.currency) }}</td>
                </tr>
                <tr>
                  <td class="k">Unbilled time</td>
                  <td>{{ stats.revenue.unbilledMinor | money(stats.revenue.currency) }}</td>
                </tr>
                <tr>
                  <td class="k">Logged</td>
                  <td>
                    {{ stats.time.totalMinutes | hours }}
                    <span class="muted">({{ stats.time.billableMinutes | hours }} billable)</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <p class="muted" style="margin: 8px 0 0">
              Totals are reported in {{ stats.revenue.currency }}. Clients billing
              in another currency are counted at face value &mdash; the demo does
              not convert.
            </p>
          </div>
        </div>
      </div>

      <div class="col">
        <div class="panel">
          <div class="hd">Time logged, last 14 days</div>
          <div class="bd">
            <div class="spark">
              <div v-for="day in stats.time.daily" :key="day.date" class="b" :title="day.date + ' — ' + hoursLabel(day.minutes)">
                <i :style="{ height: barHeight(day.minutes) }"></i>
              </div>
            </div>
            <div class="spark-x">
              <span>{{ stats.time.daily[0].date | shortDate }}</span>
              <span>{{ peakLabel }}</span>
              <span>{{ stats.time.daily[stats.time.daily.length - 1].date | shortDate }}</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="hd">Recent activity</div>
          <div class="bd">
            <ul class="feed">
              <li v-for="row in activity" :key="row.id">
                <div>{{ row.summary }}</div>
                <div class="when">
                  {{ row.actorName }} &middot; {{ row.action }} &middot;
                  {{ row.createdAt | shortDate }}
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div class="panel">
          <div class="hd">Busiest clients</div>
          <div class="bd tight">
            <table class="grid">
              <thead>
                <tr>
                  <th>Client</th>
                  <th class="num">Open tasks</th>
                  <th class="num">Overdue</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in busiest" :key="row.id">
                  <td>
                    <nuxt-link :to="'/clients/' + row.id">{{ row.name }}</nuxt-link>
                  </td>
                  <td class="num">{{ row.open }}</td>
                  <td class="num">{{ row.overdue }}</td>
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
import { getStats, listActivity, allClients, allTasks } from '~/lib/data'
import rules from '~/lib/rules'

export default {
  middleware: 'track',

  /**
   * asyncData runs before the component is created — on the server for the
   * first render, in the browser on client-side navigation. Whatever it
   * returns is merged into `data`, which is why there is no loading state on
   * this page. Nuxt 3 replaces it with useAsyncData/useFetch.
   */
  asyncData() {
    const clients = allClients()
    const tasks = allTasks()

    const busiest = clients
      .map(function (c) {
        const own = tasks.filter((t) => t.clientId === c.id)
        return {
          id: c.id,
          name: c.name,
          open: own.filter((t) => t.status !== 'done').length,
          overdue: own.filter((t) => rules.isOverdue(t)).length
        }
      })
      .sort((a, b) => b.overdue - a.overdue || b.open - a.open)
      .slice(0, 6)

    return {
      stats: getStats(),
      activity: listActivity(8),
      busiest: busiest
    }
  },

  computed: {
    statusRows() {
      const t = this.stats.tasks
      return [
        { key: 'todo', count: t.todo },
        { key: 'in_progress', count: t.in_progress },
        { key: 'blocked', count: t.blocked },
        { key: 'done', count: t.done }
      ]
    },

    clientRows() {
      const c = this.stats.clients
      return [
        { key: 'active', count: c.active },
        { key: 'paused', count: c.paused },
        { key: 'archived', count: c.archived }
      ]
    },

    peakMinutes() {
      return this.stats.time.daily.reduce((max, d) => Math.max(max, d.minutes), 0)
    },

    peakLabel() {
      return 'peak ' + rules.formatHours(this.peakMinutes) + '/day'
    }
  },

  methods: {
    // Percentage of the tallest bar, floored so an empty day still draws a
    // hairline instead of vanishing.
    barHeight(minutes) {
      if (!this.peakMinutes) return '1px'
      return Math.max(2, Math.round((minutes / this.peakMinutes) * 55)) + 'px'
    },

    hoursLabel(minutes) {
      return rules.formatHours(minutes)
    }
  },

  head() {
    return {
      title: 'Dashboard — Forge Desk (Nuxt 2)',
      meta: [
        {
          hid: 'description',
          name: 'description',
          content:
            'Client, task and time totals for the Forge Desk legacy Nuxt 2 console.'
        }
      ]
    }
  }
}
</script>
