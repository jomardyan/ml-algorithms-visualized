/* This document contains no application controls, customer data or SPA history.
 * Load the official tag with denied storage until our own parent grants consent.
 * No document titles, input, referrers, URL parameters or free-form event data. */
(() => {
  'use strict';
  const sites = {
    "algorithms.lolisoft.eu": "G-KD2JHGNH4E"
  };
  const id = Object.hasOwn(sites, location.hostname) && sites[location.hostname];
  if (!id || location.protocol !== 'https:' || location.port || window === parent ||
      location.search || location.hash || window.LolisoftMeasure) return;
  const pages = [
    "/",
    "/404.html",
    "/docs",
    "/docs/llm/beam-search",
    "/docs/llm/byte-pair-encoding",
    "/docs/llm/causal-self-attention",
    "/docs/llm/kv-cache",
    "/docs/llm/multi-head-attention",
    "/docs/llm/next-token-sampling",
    "/docs/llm/positional-encoding",
    "/docs/llm/scaled-dot-product-attention",
    "/docs/llm/token-embeddings",
    "/docs/llm/transformer-block",
    "/docs/ml/autoencoder",
    "/docs/ml/backpropagation",
    "/docs/ml/dbscan",
    "/docs/ml/decision-tree",
    "/docs/ml/gaussian-mixture-model",
    "/docs/ml/gradient-boosting",
    "/docs/ml/hierarchical-clustering",
    "/docs/ml/isolation-forest",
    "/docs/ml/k-means-clustering",
    "/docs/ml/k-nearest-neighbors",
    "/docs/ml/linear-regression",
    "/docs/ml/logistic-regression",
    "/docs/ml/naive-bayes",
    "/docs/ml/neural-networks",
    "/docs/ml/principal-component-analysis",
    "/docs/ml/q-learning",
    "/docs/ml/random-forest",
    "/docs/ml/ridge-regression",
    "/docs/ml/support-vector-machine",
    "/docs/ml/t-sne",
    "/docs/sorting/bubble-sort",
    "/docs/sorting/bucket-sort",
    "/docs/sorting/counting-sort",
    "/docs/sorting/heap-sort",
    "/docs/sorting/insertion-sort",
    "/docs/sorting/merge-sort",
    "/docs/sorting/quick-sort",
    "/docs/sorting/radix-sort",
    "/docs/sorting/selection-sort",
    "/docs/sorting/shell-sort",
    "/llm/beam-search",
    "/llm/byte-pair-encoding",
    "/llm/causal-self-attention",
    "/llm/kv-cache",
    "/llm/multi-head-attention",
    "/llm/next-token-sampling",
    "/llm/positional-encoding",
    "/llm/scaled-dot-product-attention",
    "/llm/token-embeddings",
    "/llm/transformer-block",
    "/ml/autoencoder",
    "/ml/backpropagation",
    "/ml/dbscan",
    "/ml/decision-tree",
    "/ml/gaussian-mixture-model",
    "/ml/gradient-boosting",
    "/ml/hierarchical-clustering",
    "/ml/isolation-forest",
    "/ml/k-means-clustering",
    "/ml/k-nearest-neighbors",
    "/ml/linear-regression",
    "/ml/logistic-regression",
    "/ml/naive-bayes",
    "/ml/neural-networks",
    "/ml/principal-component-analysis",
    "/ml/q-learning",
    "/ml/random-forest",
    "/ml/ridge-regression",
    "/ml/support-vector-machine",
    "/ml/t-sne",
    "/sorting/bubble-sort",
    "/sorting/bucket-sort",
    "/sorting/counting-sort",
    "/sorting/heap-sort",
    "/sorting/insertion-sort",
    "/sorting/merge-sort",
    "/sorting/quick-sort",
    "/sorting/radix-sort",
    "/sorting/selection-sort",
    "/sorting/shell-sort"
  ];
  const title = "Algorithms Visualized";
  const denied = {
    ad_storage: 'denied', ad_user_data: 'denied',
    ad_personalization: 'denied', analytics_storage: 'denied'
  };
  window.dataLayer = [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', denied);
  let started = false;
  let closed = false;
  let granted = false;
  let last = null;

  // A pagehide handler can otherwise flush a queued engagement hit after
  // withdrawal. These listeners affect only the dedicated measurement frame.
  const preventFlush = event => {
    if (closed) event.stopImmediatePropagation();
  };
  window.addEventListener('pagehide', preventFlush, true);
  window.addEventListener('visibilitychange', preventFlush, true);

  // Only an index into our constant list can reach gtag, even on a malformed call.
  window.LolisoftMeasure = (allowed, index) => {
    if (closed) return;
    if (allowed === false) {
      closed = true;
      window['ga-disable-' + id] = true;
      gtag('consent', 'update', denied);
      return;
    }
    if (allowed === true && !granted) {
      granted = true;
      gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    }
    if (!Number.isInteger(index) || index < 0 || index >= pages.length || last === index) return;
    const page = {
      page_location: location.origin + pages[index],
      page_title: title + (pages[index] === '/' ? '' : ' ' + pages[index]),
      page_referrer: ''
    };
    if (!started) {
      started = true;
      // Apply defaults before bootstrap as well as on config. A linked Google tag
      // can otherwise auto-send the transport frame's URL and set unscoped cookies.
      const options = {
        ...page, send_page_view: false, cookie_domain: 'none',
        cookie_prefix: 'lsga', cookie_expires: 15552000,
        cookie_update: false, cookie_flags: 'SameSite=Lax;Secure',
        allow_google_signals: false, allow_ad_personalization_signals: false,
        allow_enhanced_conversions: false, ignore_referrer: true
      };
      gtag('set', 'ads_data_redaction', true);
      gtag('set', 'url_passthrough', false);
      gtag('set', options);
      gtag('js', new Date());
      gtag('config', id, options);
      const tag = document.createElement('script');
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.append(tag);
    }
    gtag('set', page);
    last = index;
    gtag('event', 'page_view', { ...page, send_to: id });
  };
})();
