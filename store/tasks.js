/**
 * Namespaced Vuex module. Nuxt 2 turns store/tasks.js into the "tasks"
 * namespace automatically — `this.$store.getters['tasks/page']`,
 * `this.$store.dispatch('tasks/load')`. No registerModule call anywhere.
 *
 * Filter semantics are copied from the Nuxt 3 /api/tasks route, including the
 * two rules that are easy to get wrong: a done task is never overdue, and an
 * undated task sorts last in both directions.
 */
import { allTasks } from "~/lib/data";
import rules from "~/lib/rules";

export const state = () => ({
  items: [],
  filters: {
    q: "",
    clientId: "",
    status: "all",
    priority: "all",
    overdue: false,
    sort: "dueDate",
    dir: "asc",
    page: 1,
    perPage: 10
  }
});

export const getters = {
  matching(state) {
    let items = state.items;
    const f = state.filters;
    if (f.clientId) items = items.filter((t) => t.clientId === f.clientId);
    if (f.status !== "all") items = items.filter((t) => t.status === f.status);
    if (f.priority !== "all") items = items.filter((t) => t.priority === f.priority);
    if (f.overdue) items = items.filter((t) => rules.isOverdue(t));
    if (f.q) items = items.filter((t) => rules.matches([t.title, t.description], f.q));
    return rules.sortTasks(items, f.sort, f.dir);
  },

  page(state, getters) {
    return rules.paginate(getters.matching, state.filters.page, state.filters.perPage);
  },

  counts(state) {
    return {
      total: state.items.length,
      todo: state.items.filter((t) => t.status === "todo").length,
      in_progress: state.items.filter((t) => t.status === "in_progress").length,
      blocked: state.items.filter((t) => t.status === "blocked").length,
      done: state.items.filter((t) => t.status === "done").length,
      overdue: state.items.filter((t) => rules.isOverdue(t)).length
    };
  },

  /** How many rows survived the filters — shown next to the pager. */
  matchCount(state, getters) {
    return getters.matching.length;
  },

  isFiltered(state) {
    const f = state.filters;
    return !!(
      f.q ||
      f.clientId ||
      f.overdue ||
      f.status !== "all" ||
      f.priority !== "all"
    );
  }
};

export const mutations = {
  setItems(state, items) {
    state.items = items;
  },

  setFilter(state, payload) {
    const next = Object.assign({}, state.filters, payload);
    if (!Object.prototype.hasOwnProperty.call(payload, "page")) next.page = 1;
    state.filters = next;
  },

  resetFilters(state) {
    state.filters = Object.assign({}, state.filters, {
      q: "",
      clientId: "",
      status: "all",
      priority: "all",
      overdue: false,
      page: 1
    });
  }
};

export const actions = {
  load({ state, commit }) {
    if (!state.items.length) commit("setItems", allTasks());
  },

  /** Clicking a column header sorts by it, clicking it again flips direction. */
  toggleSort({ state, commit }, sort) {
    const dir =
      state.filters.sort === sort && state.filters.dir === "asc" ? "desc" : "asc";
    commit("setFilter", { sort: sort, dir: dir });
  },

  goToPage({ commit, getters }, page) {
    commit("setFilter", { page: Math.min(Math.max(1, page), getters.page.pages) });
  }
};
