/**
 * Nuxt 2 configuration. Kept as a plain object export — no defineNuxtConfig,
 * no TypeScript — because that is what a real 2.x codebase looks like.
 */
export default {
  // Static: `npm run generate` writes a self-contained dist/ that any static
  // host will serve. There is no Node process in production.
  target: 'static',

  head: {
    titleTemplate: (chunk) => chunk || 'Forge Desk — Nuxt 2 legacy console',
    meta: [
      { charset: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      {
        hid: 'description',
        name: 'description',
        content:
          'Forge Desk legacy console — Nuxt 2, Options API, asyncData, Vuex and Vue filters over the same fixture as the Nuxt 3 build.',
      },
    ],
  },

  css: ['~/assets/main.css'],

  plugins: ['~/plugins/filters.js'],

  // Nuxt 2 has no auto-imports for lib/ or store/, and components/ auto-import
  // is opt-in. This app has no shared components, so it stays off.
  components: false,

  build: {
    extractCSS: true,
  },

  generate: {
    // The crawler only follows links that survived into page one of each
    // paginated table, so the detail routes come straight from the fixture
    // instead. Miss this and /clients/c11 is a 404 in dist/.
    routes() {
      const seed = require('./data/seed.json')
      return seed.clients
        .map((client) => '/clients/' + client.id)
        .concat(seed.tasks.map((task) => '/tasks/' + task.id))
    },
  },
}
