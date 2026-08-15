/**
 * Vuex root store. Nuxt 2 auto-registers this file (and every other file under
 * store/) — there is no createStore() call and nothing to import in a plugin.
 *
 * The clients list is loaded once in nuxtServerInit and then searched, sorted
 * and paged entirely from getters, which is what "client-side pagination"
 * means here: one payload, no round trips.
 */
import { allClients, listActivity, getStats } from "~/lib/data";
import rules from "~/lib/rules";

export const state = () => ({
  clients: [],
  activity: [],
  stats: null,
  filters: {
    q: "",
    status: "all",
    sort: "name",
    dir: "asc",
    page: 1,
    perPage: 8
  },
  // Written by middleware/track.js on every navigation.
  lastRoute: null,
  routeCount: 0
});

export const getters = {
  clientById: (state) => (id) => state.clients.find((c) => c.id === id) || null,

  /** Filter + sort, but not paged — the pager needs the full length. */
  matchingClients(state) {
    let items = state.clients;
    if (state.filters.status !== "all") {
      items = items.filter((c) => c.status === state.filters.status);
    }
    if (state.filters.q) {
      items = items.filter((c) =>
        rules.matches([c.name, c.company, c.email, c.notes], state.filters.q)
      );
    }
    return rules.sortClients(items, state.filters.sort, state.filters.dir);
  },

  clientPage(state, getters) {
    return rules.paginate(
      getters.matchingClients,
      state.filters.page,
      state.filters.perPage
    );
  },

  clientCounts(state) {
    return {
      total: state.clients.length,
      active: state.clients.filter((c) => c.status === "active").length,
      paused: state.clients.filter((c) => c.status === "paused").length,
      archived: state.clients.filter((c) => c.status === "archived").length
    };
  },

  filtersAreDefault(state) {
    return (
      state.filters.q === "" &&
      state.filters.status === "all" &&
      state.filters.sort === "name" &&
      state.filters.dir === "asc"
    );
  }
};

export const mutations = {
  setClients(state, clients) {
    state.clients = clients;
  },

  setActivity(state, activity) {
    state.activity = activity;
  },

  setStats(state, stats) {
    state.stats = stats;
  },

  /**
   * Any filter change other than the page itself resets to page 1: staying on
   * page 3 after a search that returns four rows shows an empty table.
   */
  setFilter(state, payload) {
    const next = Object.assign({}, state.filters, payload);
    if (!Object.prototype.hasOwnProperty.call(payload, "page")) next.page = 1;
    state.filters = next;
  },

  resetFilters(state) {
    state.filters = {
      q: "",
      status: "all",
      sort: "name",
      dir: "asc",
      page: 1,
      perPage: 8
    };
  },

  setLastRoute(state, path) {
    if (state.lastRoute !== path) state.routeCount += 1;
    state.lastRoute = path;
  }
};

export const actions = {
  /**
   * Nuxt 2 calls this once per request (once per page at generate time) before
   * anything else, which is the classic place to seed a store from "the API".
   */
  nuxtServerInit({ commit }) {
    commit("setClients", allClients());
    commit("setActivity", listActivity(8));
    commit("setStats", getStats());
  },

  // The client-side router never re-runs nuxtServerInit, so a page landed on
  // directly after a client-side navigation asks for the data itself.
  ensureLoaded({ state, commit }) {
    if (!state.clients.length) commit("setClients", allClients());
    if (!state.activity.length) commit("setActivity", listActivity(8));
    if (!state.stats) commit("setStats", getStats());
  },

  applyFilter({ commit }, payload) {
    commit("setFilter", payload);
  },

  goToPage({ commit, getters }, page) {
    const pages = getters.clientPage.pages;
    commit("setFilter", { page: Math.min(Math.max(1, page), pages) });
  }
};
