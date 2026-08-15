/**
 * Vue.filter registrations — a Vue 2 feature that Vue 3 removed outright, so
 * every `{{ x | money }}` in this app is a line that has to be rewritten as a
 * method or computed when it migrates. That makes this file the single best
 * piece of migration material in the repo; MIGRATION.md points at it.
 *
 * Registered in nuxt.config.js under `plugins`.
 */
import Vue from "vue";
import rules from "~/lib/rules";

// Money arrives in minor units everywhere, so the filter takes the currency as
// an argument: {{ client.hourlyRateMinor | money(client.currency) }}
Vue.filter("money", function (minor, currency) {
  return rules.formatMoney(minor, currency);
});

Vue.filter("hours", function (minutes) {
  return rules.formatHours(minutes);
});

Vue.filter("shortDate", function (iso) {
  return rules.formatDate(iso);
});

Vue.filter("statusLabel", function (value) {
  return rules.statusLabel(value);
});

Vue.filter("rate", function (minor, currency) {
  return rules.formatMoney(minor, currency) + "/hr";
});
