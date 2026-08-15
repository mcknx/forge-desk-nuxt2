<template>
  <div>
    <h1>About this build</h1>

    <p>
      Forge Desk exists twice. This is the <strong>Nuxt 2 version</strong>, and it
      is the one most Nuxt job adverts are actually describing when they say
      &ldquo;Nuxt&rdquo;: an app written in 2019-era idioms that still has to be
      read, changed and shipped today. The other version is a Nuxt 3 build of the
      same product, live at
      <a href="https://forge-desk-nuxt3.vercel.app">forge-desk-nuxt3.vercel.app</a>.
    </p>

    <p>
      Both read the same fixture &mdash; 12 clients, 48 tasks, 110 time entries,
      6 invoices &mdash; so the same search, the same filter and the same sort
      return the same rows in both. If they ever disagree, one of them has a bug.
    </p>

    <div class="panel">
      <div class="hd">What this app is made of</div>
      <div class="bd tight">
        <table class="grid">
          <thead>
            <tr>
              <th>Concern</th>
              <th>Here (Nuxt 2)</th>
              <th>There (Nuxt 3)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in mapping" :key="row.concern">
              <td>{{ row.concern }}</td>
              <td><code>{{ row.two }}</code></td>
              <td><code>{{ row.three }}</code></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <h2>Where the data comes from</h2>
    <p>
      There is no server. <code>nuxt.config.js</code> sets
      <code>target: 'static'</code>, so <code>npm run generate</code> renders
      every route to HTML ahead of time and <code>lib/data.js</code> reads the
      bundled fixture synchronously. In the Nuxt 3 app the same functions are
      Nitro routes under <code>server/api/</code> answering real HTTP requests,
      backed by Postgres when <code>DATABASE_URL</code> is set.
    </p>
    <p>
      That is the honest difference between the two: this one proves the
      framework idioms, that one proves the stack.
    </p>

    <h2>The rules both apps share</h2>
    <ul>
      <li>
        Money is stored in <strong>minor units</strong> everywhere &mdash; cents,
        never floats. It is divided by 100 exactly once, in the display filter.
      </li>
      <li>
        A <strong>done task is never overdue</strong>, however late it closed.
      </li>
      <li>
        A task with <strong>no due date sorts last</strong> in both directions.
        A null due date means &ldquo;someday&rdquo;, not 1 January 1970.
      </li>
      <li>
        Paging clamps to the last real page, so a stale <code>?page=9</code>
        after a filter shows rows instead of an empty table.
      </li>
    </ul>
    <p>
      They live in <code>lib/rules.js</code>, which is plain CommonJS with no
      imports precisely so <code>npm run check</code> can require the same file
      the browser bundle uses and assert against it.
    </p>

    <h2>What migrating this would actually cost</h2>
    <ul>
      <li>
        <code>plugins/filters.js</code> &mdash; <code>Vue.filter</code> was
        removed in Vue 3. Every <code>{{ filterExample }}</code> in these
        templates becomes a method or a computed property.
      </li>
      <li>
        <code>store/</code> &mdash; Vuex modules become Pinia stores; the
        <code>state / getters / mutations / actions</code> split collapses to
        state and actions.
      </li>
      <li>
        <code>asyncData</code> and <code>fetch()</code> become
        <code>useAsyncData</code> / <code>useFetch</code>, and the Options API
        components become <code>&lt;script setup&gt;</code>.
      </li>
      <li>
        <code>nuxtServerInit</code> has no replacement at all &mdash; it becomes
        a plugin or a call inside the store.
      </li>
    </ul>

    <p>
      The full mapping, file by file, is in
      <code>../forge-desk-nuxt3/MIGRATION.md</code>.
    </p>

    <h2>Honest framing</h2>
    <p class="muted">
      This is portfolio work, not client work: a legacy surface built on purpose
      so a migration can be shown rather than described. The dated styling is
      also on purpose &mdash; put the two apps side by side and you can see which
      decade each one was written in.
    </p>
  </div>
</template>

<script>
export default {
  middleware: 'track',

  data() {
    return {
      // Kept in data, not in the template: a literal moustache in the markup
      // would be parsed as an interpolation instead of printed.
      filterExample: '{{ x | money }}',

      mapping: [
        { concern: 'Component style', two: 'export default { }', three: '<script setup>' },
        { concern: 'Page data', two: 'asyncData() / fetch()', three: 'useAsyncData() / useFetch()' },
        { concern: 'State', two: 'Vuex store/', three: 'Pinia stores/' },
        { concern: 'Store bootstrap', two: 'nuxtServerInit', three: '(no equivalent)' },
        { concern: 'Meta', two: 'head()', three: 'useSeoMeta()' },
        { concern: 'Layout slot', two: '<nuxt />', three: '<NuxtPage />' },
        { concern: 'Dynamic route', two: 'pages/tasks/_id.vue', three: 'pages/tasks/[id].vue' },
        { concern: 'Formatting', two: 'Vue.filter', three: 'utils/format.ts' },
        { concern: 'Data source', two: 'lib/data.js over seed.json', three: 'server/api/ over Postgres' },
        { concern: 'Build output', two: 'nuxt generate → dist/', three: 'nuxt build → .output/' }
      ]
    }
  },

  head() {
    return {
      title: 'About this build — Forge Desk (Nuxt 2)',
      meta: [
        {
          hid: 'description',
          name: 'description',
          content:
            'Why this legacy Nuxt 2 surface exists and what the Nuxt 3 build does differently.'
        }
      ]
    }
  }
}
</script>
