<template>
  <div>
    <div class="masthead">
      <div class="wrap">
        <nuxt-link to="/" class="brand">
          Forge Desk <span>legacy console &mdash; Nuxt {{ nuxtVersion }}</span>
        </nuxt-link>
        <nav class="mainnav">
          <nuxt-link to="/">Dashboard</nuxt-link>
          <nuxt-link to="/clients">Clients</nuxt-link>
          <nuxt-link to="/tasks">Tasks</nuxt-link>
          <nuxt-link to="/about">About this build</nuxt-link>
        </nav>
      </div>
    </div>

    <main class="wrap page">
      <nuxt />
    </main>

    <div class="sitefoot">
      <div class="wrap">
        <p>
          Forge Desk &mdash; Options API, <code>asyncData</code>, Vuex, Vue filters.
          Rendered ahead of time by <code>nuxt generate</code>; there is no server behind it.
        </p>
        <p class="muted">
          Last route recorded by <code>middleware/track.js</code>:
          <code>{{ lastRoute || '—' }}</code>
          ({{ routeCount }} {{ routeCount === 1 ? 'navigation' : 'navigations' }} this session)
        </p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  computed: {
    // mapState would do the same thing; spelled out so the Vuex wiring is
    // visible to anyone reading this as a migration example.
    lastRoute() {
      return this.$store.state.lastRoute
    },
    routeCount() {
      return this.$store.state.routeCount
    },
    nuxtVersion() {
      return '2'
    }
  }
}
</script>
