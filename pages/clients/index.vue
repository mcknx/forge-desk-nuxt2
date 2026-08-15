<template>
  <div>
    <h1>Clients</h1>
    <p class="muted">
      {{ counts.total }} on file &mdash; {{ counts.active }} active,
      {{ counts.paused }} paused, {{ counts.archived }} archived. Search, filter,
      sort and paging all run against the Vuex store in the browser; nothing is
      fetched.
    </p>

    <div class="panel">
      <div class="toolbar">
        <div class="field">
          <label for="q">Search</label>
          <input
            id="q"
            v-model="q"
            type="text"
            size="26"
            placeholder="name, company, email, notes"
          />
        </div>

        <div class="field">
          <label for="status">Status</label>
          <select id="status" :value="filters.status" @change="setFilter({ status: $event.target.value })">
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div class="field">
          <label for="sort">Sort</label>
          <select id="sort" :value="filters.sort" @change="setFilter({ sort: $event.target.value })">
            <option value="name">Name</option>
            <option value="createdAt">Added</option>
            <option value="updatedAt">Last touched</option>
          </select>
          <select :value="filters.dir" @change="setFilter({ dir: $event.target.value })">
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>

        <div class="field">
          <label for="per">Per page</label>
          <select id="per" :value="filters.perPage" @change="setFilter({ perPage: Number($event.target.value) })">
            <option :value="5">5</option>
            <option :value="8">8</option>
            <option :value="25">25</option>
          </select>
        </div>

        <button type="button" :disabled="isDefault" @click="reset">Reset</button>
      </div>

      <div class="bd tight">
        <table class="grid">
          <thead>
            <tr>
              <th>Client</th>
              <th>Company</th>
              <th>Status</th>
              <th class="num">Rate</th>
              <th class="num">Open tasks</th>
              <th class="num">Overdue</th>
              <th>Last touched</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="client in page.items" :key="client.id">
              <td>
                <nuxt-link :to="'/clients/' + client.id">{{ client.name }}</nuxt-link>
                <div class="muted">{{ client.email }}</div>
              </td>
              <td>{{ client.company }}</td>
              <td>
                <span class="tag" :class="client.status">{{ client.status | statusLabel }}</span>
              </td>
              <td class="num">{{ client.hourlyRateMinor | rate(client.currency) }}</td>
              <td class="num">{{ openFor(client.id) }}</td>
              <td class="num">
                <span v-if="overdueFor(client.id)" class="tag overdue">{{ overdueFor(client.id) }}</span>
                <span v-else class="muted">0</span>
              </td>
              <td>{{ client.updatedAt | shortDate }}</td>
            </tr>
            <tr v-if="!page.items.length">
              <td colspan="7">
                <div class="empty">
                  No client matches those filters.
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
          Page {{ page.page }} of {{ page.pages }} &mdash; {{ page.total }}
          {{ page.total === 1 ? 'match' : 'matches' }}
        </span>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapState } from 'vuex'
import { allTasks } from '~/lib/data'
import rules from '~/lib/rules'

export default {
  middleware: 'track',

  /**
   * The fetch() hook, not asyncData: this page reads its rows out of Vuex
   * rather than out of `data`, and fetch() is the Nuxt 2 hook for "fill the
   * store before render". nuxtServerInit has already done it on a hard load;
   * this covers a client-side navigation into the page.
   */
  fetch() {
    return this.$store.dispatch('ensureLoaded')
  },

  data() {
    return {
      // Search is debounced through a local mirror so every keystroke does not
      // commit a mutation and re-run every getter.
      q: this.$store.state.filters.q,
      debounce: null,
      tasks: []
    }
  },

  computed: {
    ...mapState({ filters: (state) => state.filters }),
    ...mapGetters({ page: 'clientPage', counts: 'clientCounts' }),

    isDefault() {
      return this.$store.getters.filtersAreDefault
    }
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
    // Deep links like /clients?status=paused should arrive pre-filtered, the
    // same way the Nuxt 3 page passes its query straight to the API.
    const query = this.$route.query
    const patch = {}
    if (query.q) patch.q = query.q
    if (query.status) patch.status = query.status
    if (query.sort) patch.sort = query.sort
    if (query.dir) patch.dir = query.dir
    if (Object.keys(patch).length) {
      this.$store.commit('setFilter', patch)
      this.q = this.$store.state.filters.q
    }
    this.tasks = allTasks()
  },

  beforeDestroy() {
    clearTimeout(this.debounce)
  },

  methods: {
    setFilter(patch) {
      this.$store.dispatch('applyFilter', patch)
    },

    goToPage(page) {
      this.$store.dispatch('goToPage', page)
    },

    reset() {
      this.$store.commit('resetFilters')
      this.q = ''
    },

    openFor(clientId) {
      return this.tasks.filter((t) => t.clientId === clientId && t.status !== 'done').length
    },

    overdueFor(clientId) {
      return this.tasks.filter((t) => t.clientId === clientId && rules.isOverdue(t)).length
    }
  },

  head() {
    return {
      title: 'Clients — Forge Desk (Nuxt 2)',
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: 'Searchable, sortable, paged client list backed by a Vuex store.'
        }
      ]
    }
  }
}
</script>
