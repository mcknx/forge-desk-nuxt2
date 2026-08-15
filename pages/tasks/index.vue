<template>
  <div>
    <h1>Tasks</h1>
    <p class="muted">
      {{ counts.total }} tasks &mdash; {{ counts.todo }} to do,
      {{ counts.in_progress }} in progress, {{ counts.blocked }} blocked,
      {{ counts.done }} done, <strong>{{ counts.overdue }} overdue</strong>.
    </p>

    <div class="panel">
      <div class="toolbar">
        <div class="field">
          <label for="q">Search</label>
          <input id="q" v-model="q" type="text" size="24" placeholder="title or description" />
        </div>

        <div class="field">
          <label for="client">Client</label>
          <select id="client" :value="filters.clientId" @change="setFilter({ clientId: $event.target.value })">
            <option value="">All clients</option>
            <option v-for="client in clients" :key="client.id" :value="client.id">
              {{ client.name }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="status">Status</label>
          <select id="status" :value="filters.status" @change="setFilter({ status: $event.target.value })">
            <option value="all">All</option>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="blocked">Blocked</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div class="field">
          <label for="priority">Priority</label>
          <select id="priority" :value="filters.priority" @change="setFilter({ priority: $event.target.value })">
            <option value="all">All</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div class="field">
          <label for="overdue">
            <input
              id="overdue"
              type="checkbox"
              :checked="filters.overdue"
              @change="setFilter({ overdue: $event.target.checked })"
            />
            Overdue only
          </label>
        </div>

        <button type="button" :disabled="!isFiltered" @click="reset">Reset</button>
      </div>

      <div class="bd tight">
        <table class="grid">
          <thead>
            <tr>
              <th class="sortable" @click="toggleSort('title')">
                Task {{ sortMark('title') }}
              </th>
              <th>Client</th>
              <th>Status</th>
              <th class="sortable" @click="toggleSort('priority')">
                Priority {{ sortMark('priority') }}
              </th>
              <th class="sortable" @click="toggleSort('dueDate')">
                Due {{ sortMark('dueDate') }}
              </th>
              <th class="num sortable" @click="toggleSort('createdAt')">
                Added {{ sortMark('createdAt') }}
              </th>
              <th class="num">Estimate</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in page.items" :key="task.id">
              <td>
                <nuxt-link :to="'/tasks/' + task.id">{{ task.title }}</nuxt-link>
              </td>
              <td>
                <nuxt-link :to="'/clients/' + task.clientId">{{ clientName(task.clientId) }}</nuxt-link>
              </td>
              <td>
                <span class="tag" :class="task.status">{{ task.status | statusLabel }}</span>
              </td>
              <td>
                <span class="tag" :class="task.priority">{{ task.priority | statusLabel }}</span>
              </td>
              <td>
                <span v-if="overdue(task)" class="tag overdue">
                  {{ task.dueDate | shortDate }}
                </span>
                <span v-else :class="{ muted: !task.dueDate }">
                  {{ task.dueDate | shortDate }}
                </span>
              </td>
              <td class="num">{{ task.createdAt | shortDate }}</td>
              <td class="num">{{ task.estimateMinutes | hours }}</td>
            </tr>
            <tr v-if="!page.items.length">
              <td colspan="7">
                <div class="empty">
                  Nothing matches those filters.
                  <a href="#" @click.prevent="reset">Clear them</a>.
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button type="button" :disabled="page.page <= 1" @click="goToPage(1)">&laquo; First</button>
        <button type="button" :disabled="page.page <= 1" @click="goToPage(page.page - 1)">Prev</button>
        <button type="button" :disabled="page.page >= page.pages" @click="goToPage(page.page + 1)">Next</button>
        <button type="button" :disabled="page.page >= page.pages" @click="goToPage(page.pages)">Last &raquo;</button>
        <span class="pos">
          Page {{ page.page }} of {{ page.pages }} &mdash; {{ matchCount }} of
          {{ counts.total }} shown
        </span>
      </div>
    </div>

    <p class="muted">
      Sorting matches the Nuxt 3 API exactly: a done task is never counted as
      overdue however late it closed, and a task with no due date sorts to the
      bottom whichever direction you sort in.
    </p>
  </div>
</template>

<script>
import { mapGetters, mapState } from 'vuex'
import rules from '~/lib/rules'

export default {
  middleware: 'track',

  fetch() {
    // Namespaced module action — store/tasks.js registered itself as "tasks".
    this.$store.dispatch('tasks/load')
    return this.$store.dispatch('ensureLoaded')
  },

  data() {
    return {
      q: this.$store.state.tasks.filters.q,
      debounce: null
    }
  },

  computed: {
    ...mapState('tasks', { filters: (state) => state.filters }),
    ...mapState({ clients: (state) => state.clients }),
    ...mapGetters('tasks', ['page', 'counts', 'matchCount', 'isFiltered'])
  },

  watch: {
    q(value) {
      clearTimeout(this.debounce)
      this.debounce = setTimeout(() => {
        this.setFilter({ q: value })
      }, 180)
    }
  },

  created() {
    // Links from the dashboard and the client detail page land here with a
    // query string; adopt it as the module's filter state.
    const query = this.$route.query
    const patch = {}
    if (query.q) patch.q = query.q
    if (query.clientId) patch.clientId = query.clientId
    if (query.status) patch.status = query.status
    if (query.priority) patch.priority = query.priority
    if (query.overdue === '1' || query.overdue === 'true') patch.overdue = true
    if (query.sort) patch.sort = query.sort
    if (query.dir) patch.dir = query.dir
    if (Object.keys(patch).length) {
      this.$store.commit('tasks/setFilter', patch)
      this.q = this.$store.state.tasks.filters.q
    }
  },

  beforeDestroy() {
    clearTimeout(this.debounce)
  },

  methods: {
    setFilter(patch) {
      this.$store.commit('tasks/setFilter', patch)
    },

    toggleSort(column) {
      this.$store.dispatch('tasks/toggleSort', column)
    },

    goToPage(page) {
      this.$store.dispatch('tasks/goToPage', page)
    },

    reset() {
      this.$store.commit('tasks/resetFilters')
      this.q = ''
    },

    sortMark(column) {
      if (this.filters.sort !== column) return ''
      return this.filters.dir === 'asc' ? '▲' : '▼'
    },

    overdue(task) {
      return rules.isOverdue(task)
    },

    clientName(clientId) {
      const client = this.$store.getters.clientById(clientId)
      return client ? client.name : clientId
    }
  },

  head() {
    return {
      title: 'Tasks — Forge Desk (Nuxt 2)',
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: 'Task list with status, priority and overdue filters over a Vuex module.'
        }
      ]
    }
  }
}
</script>
