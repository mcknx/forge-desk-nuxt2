/**
 * Route middleware, named by the `middleware: 'track'` property on each page.
 * Runs on the server for the first render and in the browser for every
 * client-side navigation after it.
 *
 * All it does is record where the user just came from, which the footer shows —
 * enough to prove the middleware actually ran without inventing a feature.
 */
export default function ({ store, route }) {
  store.commit("setLastRoute", route.fullPath);
}
