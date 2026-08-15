<template>
  <div>
    <div class="panel">
      <div class="hd">{{ statusCode }} &mdash; {{ heading }}</div>
      <div class="bd">
        <p>{{ message }}</p>

        <p v-if="statusCode === 404">
          The id in the address does not exist in this build. Every page here is
          generated from <code>data/seed.json</code>, so a client or task that is
          not in the fixture has no page at all.
        </p>
        <p v-else>
          Something threw while rendering. In a served app this would be a 500;
          in a statically generated one it usually means the page hit missing
          data at generate time.
        </p>

        <p>
          <nuxt-link to="/" class="btn">Back to the dashboard</nuxt-link>
          <nuxt-link to="/clients" class="btn" style="margin-left: 6px">Clients</nuxt-link>
          <nuxt-link to="/tasks" class="btn" style="margin-left: 6px">Tasks</nuxt-link>
        </p>
      </div>
    </div>

    <p class="muted">
      This is <code>layouts/error.vue</code> &mdash; the Nuxt 2 error layout. It
      receives the error as a prop; the Nuxt 3 app uses a root
      <code>error.vue</code> component instead.
    </p>
  </div>
</template>

<script>
export default {
  // No `layout` property on purpose: Nuxt 2 drops this component into the
  // default layout, so the header nav still works from a 404.
  props: {
    error: {
      type: Object,
      default: null
    }
  },

  computed: {
    statusCode() {
      return (this.error && this.error.statusCode) || 500
    },
    heading() {
      return this.statusCode === 404 ? 'Not found' : 'Something broke'
    },
    message() {
      return (this.error && this.error.message) || 'Unknown error.'
    }
  },

  head() {
    return { title: this.statusCode + ' — Forge Desk (Nuxt 2)' }
  }
}
</script>
