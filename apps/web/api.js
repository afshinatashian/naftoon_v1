(function () {
  function base() {
    return (window.NAFTOON_CONFIG && window.NAFTOON_CONFIG.apiUrl) || '/api/v1';
  }

  function qs(params) {
    if (!params) return '';
    var parts = [];
    Object.keys(params).forEach(function (k) {
      var v = params[k];
      if (v === undefined || v === null || v === '') return;
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
    });
    return parts.length ? '?' + parts.join('&') : '';
  }

  function getJson(path) {
    return fetch(base() + path).then(function (r) {
      if (!r.ok) {
        return r.json().catch(function () { return null; }).then(function (j) {
          var msg = (j && j.error && j.error.message) || 'Request failed (' + r.status + ')';
          throw new Error(msg);
        });
      }
      return r.json();
    });
  }

  window.NaftoonAPI = {
    /** Latest non-exclusive prices (top 5). */
    getPricing: function () {
      return getJson('/pricing').then(function (j) { return j.data || []; });
    },

    /**
     * Public chart data for a single product.
     * @param {string} productCode  e.g. "BRENT"
     * @param {string} range        "24h" | "7d" | "30d" | "90d" | "1y"
     */
    getPriceChart: function (productCode, range) {
      var path = '/pricing/public/chart/' + encodeURIComponent(productCode) + qs({ range: range || '30d' });
      return getJson(path).then(function (j) {
        return { points: j.data || [], meta: j.meta || {} };
      });
    },

    getArticles: function (params) {
      return getJson('/articles' + qs(params)).then(function (j) {
        return { items: j.data || [], meta: j.meta || {} };
      });
    },

    /** Public site settings (logo, phone, social links). */
    getSettings: function () {
      return getJson('/settings/public').then(function (j) { return j.data || {}; });
    },

    /** Office locations (public). */
    getLocations: function (params) {
      return getJson('/locations' + qs(params)).then(function (j) {
        return { items: j.data || [], meta: j.meta || {} };
      });
    },

    /**
     * Submit an inquiry from the public contact form.
     * Maps directly to POST /api/v1/inquiries.
     */
    submitInquiry: function (input) {
      return fetch(base() + '/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (!r.ok) {
            var msg = (j && j.error && j.error.message) || 'Submission failed';
            var err = new Error(msg);
            err.status = r.status;
            err.details = j && j.error && j.error.details;
            throw err;
          }
          return (j && j.data) || j;
        });
      });
    },
  };
})();
