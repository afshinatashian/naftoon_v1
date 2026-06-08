/* Naftoon — Today's Price Movement (dynamic, data-driven widget)
 *
 * Renders a real Chart.js line chart, a tab strip of products, time-range
 * filter buttons, and live KPI cards. Data flows from:
 *
 *   GET /pricing                              → list of non-exclusive products
 *   GET /pricing/public/chart/:code?range=X   → chart points for one product
 *
 * Exposes a single global function:
 *
 *   window.NaftoonPriceWidget.markup({ pricingHref })  → returns the HTML
 *   window.NaftoonPriceWidget.mount()                  → wires it up
 */
(function () {
  var RANGES = [
    { id: '24h', label: '24H' },
    { id: '7d', label: '7D' },
    { id: '30d', label: '30D' },
    { id: '90d', label: '90D' },
    { id: '1y', label: '1Y' },
  ];

  var DEFAULT_RANGE = '30d';

  function markup(opts) {
    var pricingHref = (opts && opts.pricingHref) || '#';
    var rangeButtons = RANGES.map(function (r) {
      return '<button type="button" class="pw-range" data-range="' + r.id + '"' +
        (r.id === DEFAULT_RANGE ? ' aria-pressed="true"' : ' aria-pressed="false"') +
        '>' + r.label + '</button>';
    }).join('');

    return (
      '<section class="price-widget" data-screen-label="Price Widget" aria-label="Today\'s price movement">' +
        '<div class="pw-inner">' +
          '<div class="pw-head">' +
            '<div class="pw-eye">' +
              '<span class="sq" aria-hidden="true"></span>' +
              '<b>Live Market Pulse</b>' +
            '</div>' +
            '<h2>Today\'s price movement</h2>' +
            '<p>Real-time oil &amp; petrochemical rates, updated as our admin team and data sources push new prices.</p>' +
            '<a class="pw-cta" href="' + pricingHref + '">' +
              'View full dashboard' +
              '<svg viewBox="0 0 36 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
                '<path d="M0 7h33"/><path d="M28 2l5 5-5 5"/>' +
              '</svg>' +
            '</a>' +
          '</div>' +
          '<div class="pw-chart">' +
            '<div class="pw-tabs" data-pw-tabs role="tablist" aria-label="Product"></div>' +
            '<div class="pw-kpis" data-pw-kpis>' +
              '<div class="pw-kpi pw-kpi-skel"><span class="skeleton-line" style="width:50px"></span><b class="skeleton-line" style="width:70px;height:18px"></b><i class="skeleton-line" style="width:36px"></i></div>' +
              '<div class="pw-kpi pw-kpi-skel"><span class="skeleton-line" style="width:50px"></span><b class="skeleton-line" style="width:70px;height:18px"></b><i class="skeleton-line" style="width:36px"></i></div>' +
              '<div class="pw-kpi pw-kpi-skel"><span class="skeleton-line" style="width:50px"></span><b class="skeleton-line" style="width:70px;height:18px"></b><i class="skeleton-line" style="width:36px"></i></div>' +
              '<div class="pw-kpi pw-kpi-skel"><span class="skeleton-line" style="width:50px"></span><b class="skeleton-line" style="width:70px;height:18px"></b><i class="skeleton-line" style="width:36px"></i></div>' +
            '</div>' +
            '<div class="pw-canvas" data-pw-canvas-wrap>' +
              '<canvas data-pw-canvas role="img" aria-label="Price history chart"></canvas>' +
              '<div class="pw-loading" data-pw-loading><span class="pw-spinner" aria-hidden="true"></span></div>' +
              '<div class="pw-empty" data-pw-empty hidden>No data available for this range.</div>' +
            '</div>' +
            '<div class="pw-ranges" role="tablist" aria-label="Time range">' + rangeButtons + '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  // ---------- helpers ----------

  function formatCurrency(value, currency) {
    var n = Number(value);
    if (!isFinite(n)) return '—';
    var sign = (currency === 'EUR') ? '€' : (currency === 'IRR') ? '﷼' : '$';
    // For Iranian Rial and very large numbers, drop fractions
    var fractionDigits = n >= 1000 ? 0 : 2;
    return sign + n.toLocaleString(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  }

  function pctChange(curr, prev) {
    if (prev == null || Number(prev) === 0) return null;
    return ((Number(curr) - Number(prev)) / Number(prev)) * 100;
  }

  function shortDate(iso, range) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    if (range === '24h') {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (range === '7d') {
      return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    }
    if (range === '1y') {
      return d.toLocaleDateString([], { month: 'short', year: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  // ---------- Chart.js loader (CDN, cached) ----------

  var chartJsPromise = null;
  function loadChartJs() {
    if (window.Chart) return Promise.resolve(window.Chart);
    if (chartJsPromise) return chartJsPromise;
    chartJsPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js';
      s.async = true;
      s.onload = function () { resolve(window.Chart); };
      s.onerror = function () { reject(new Error('Chart.js failed to load')); };
      document.head.appendChild(s);
    });
    return chartJsPromise;
  }

  // ---------- widget state ----------

  function createWidget(root) {
    var canvas = root.querySelector('[data-pw-canvas]');
    var loadingEl = root.querySelector('[data-pw-loading]');
    var emptyEl = root.querySelector('[data-pw-empty]');
    var tabsEl = root.querySelector('[data-pw-tabs]');
    var kpisEl = root.querySelector('[data-pw-kpis]');
    var rangeButtons = root.querySelectorAll('.pw-range');

    var state = {
      products: [],          // [{ productCode, productName, price, prevPrice, currency, unit }]
      activeCode: null,
      activeRange: DEFAULT_RANGE,
      chart: null,
      latestUnit: '',
      latestCurrency: 'USD',
    };

    function setLoading(on) { loadingEl.style.display = on ? 'flex' : 'none'; }
    function setEmpty(on)   { emptyEl.hidden = !on; }

    // ----- KPI rendering -----

    function renderKpis() {
      if (!state.products.length) {
        kpisEl.innerHTML = '<div class="pw-kpi pw-kpi-empty">No prices available yet.</div>';
        return;
      }
      kpisEl.innerHTML = '';
      state.products.slice(0, 4).forEach(function (p) {
        var change = pctChange(p.price, p.prevPrice);
        var direction = change == null ? 'flat' : (change >= 0 ? 'up' : 'down');
        var label = change == null
          ? ''
          : (change >= 0 ? '+' : '') + change.toFixed(1) + '%';
        var kpi = document.createElement('button');
        kpi.type = 'button';
        kpi.className = 'pw-kpi';
        kpi.dataset.code = p.productCode;
        kpi.setAttribute('aria-pressed', String(p.productCode === state.activeCode));
        kpi.innerHTML =
          '<span>' + escapeHtml(p.productName || p.productCode) + '</span>' +
          '<b>' + formatCurrency(p.price, p.currency) + '</b>' +
          (label
            ? '<i class="' + direction + '" aria-label="' + label + '">' + label + '</i>'
            : '<i class="flat" aria-hidden="true">—</i>');
        kpi.addEventListener('click', function () { selectProduct(p.productCode); });
        kpisEl.appendChild(kpi);
      });
    }

    function renderTabs() {
      tabsEl.innerHTML = '';
      state.products.forEach(function (p) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pw-tab';
        btn.dataset.code = p.productCode;
        btn.textContent = p.productName || p.productCode;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(p.productCode === state.activeCode));
        btn.addEventListener('click', function () { selectProduct(p.productCode); });
        tabsEl.appendChild(btn);
      });
    }

    function updateAriaPressed() {
      kpisEl.querySelectorAll('.pw-kpi').forEach(function (b) {
        if (!b.dataset || !b.dataset.code) return;
        b.setAttribute('aria-pressed', String(b.dataset.code === state.activeCode));
      });
      tabsEl.querySelectorAll('.pw-tab').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.dataset.code === state.activeCode));
      });
    }

    // ----- chart rendering -----

    function buildOrUpdateChart(points) {
      if (!points || !points.length) {
        if (state.chart) {
          state.chart.data.labels = [];
          state.chart.data.datasets[0].data = [];
          state.chart.update();
        }
        return;
      }

      var labels = points.map(function (pt) { return pt.date; });
      var values = points.map(function (pt) { return Number(pt.price); });
      var first = values[0];
      var last = values[values.length - 1];
      var trendUp = last >= first;
      var lineColor = trendUp ? '#5ddc97' : '#ff7a90';
      var lineColorAlpha = trendUp ? 'rgba(93,220,151,0.18)' : 'rgba(255,122,144,0.18)';

      var range = state.activeRange;
      var currency = state.latestCurrency;

      if (!state.chart) {
        // Build a gradient fill on the canvas's 2D context
        var ctx = canvas.getContext('2d');
        var gradient = ctx.createLinearGradient(0, 0, 0, canvas.offsetHeight || 200);
        gradient.addColorStop(0, lineColorAlpha);
        gradient.addColorStop(1, 'rgba(255,255,255,0)');

        state.chart = new window.Chart(canvas, {
          type: 'line',
          data: {
            labels: labels,
            datasets: [{
              label: 'Price',
              data: values,
              borderColor: lineColor,
              backgroundColor: gradient,
              borderWidth: 2.5,
              fill: true,
              tension: 0.35,
              pointRadius: 0,
              pointHoverRadius: 5,
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: lineColor,
              pointHoverBorderWidth: 3,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 600, easing: 'easeOutQuart' },
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: true,
                backgroundColor: 'rgba(20,28,36,0.96)',
                titleColor: '#fff',
                bodyColor: '#cdd3da',
                borderColor: 'rgba(255,255,255,0.12)',
                borderWidth: 1,
                padding: 10,
                displayColors: false,
                callbacks: {
                  title: function (items) {
                    var raw = items[0] && items[0].label;
                    return shortDate(raw, state.activeRange);
                  },
                  label: function (item) {
                    return formatCurrency(item.parsed.y, state.latestCurrency);
                  },
                },
              },
            },
            scales: {
              x: {
                ticks: {
                  color: 'rgba(205,211,218,0.65)',
                  font: { size: 10 },
                  maxRotation: 0,
                  autoSkip: true,
                  autoSkipPadding: 16,
                  callback: function (_, idx) {
                    var raw = this.getLabelForValue(idx);
                    return shortDate(raw, state.activeRange);
                  },
                },
                grid: { display: false },
                border: { color: 'rgba(255,255,255,0.06)' },
              },
              y: {
                ticks: {
                  color: 'rgba(205,211,218,0.65)',
                  font: { size: 10 },
                  callback: function (v) { return formatCurrency(v, state.latestCurrency); },
                },
                grid: { color: 'rgba(255,255,255,0.06)', drawTicks: false },
                border: { display: false },
              },
            },
          },
        });
      } else {
        state.chart.data.labels = labels;
        var ds = state.chart.data.datasets[0];
        ds.data = values;
        ds.borderColor = lineColor;
        // Recompute gradient on resize/data change
        var c2 = canvas.getContext('2d');
        var g2 = c2.createLinearGradient(0, 0, 0, canvas.offsetHeight || 200);
        g2.addColorStop(0, lineColorAlpha);
        g2.addColorStop(1, 'rgba(255,255,255,0)');
        ds.backgroundColor = g2;
        state.chart.update();
      }
      // Touch the unused vars to keep linters happy in IDEs
      void range; void currency;
    }

    // ----- data loading -----

    function loadProducts() {
      return NaftoonAPI.getPricing().then(function (rows) {
        // De-dupe by productCode, keep most recent
        var byCode = {};
        rows.forEach(function (r) {
          var key = r.productCode;
          var existing = byCode[key];
          if (!existing || new Date(r.timestamp) > new Date(existing.timestamp)) {
            byCode[key] = r;
          }
        });
        var deduped = Object.keys(byCode).map(function (k) { return byCode[k]; });
        deduped.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });
        state.products = deduped;
        if (state.products.length) {
          state.activeCode = state.products[0].productCode;
          state.latestUnit = state.products[0].unit || '';
          state.latestCurrency = state.products[0].currency || 'USD';
        }
        renderKpis();
        renderTabs();
      });
    }

    function loadChart() {
      if (!state.activeCode) return Promise.resolve();
      setLoading(true);
      setEmpty(false);
      var code = state.activeCode;
      var range = state.activeRange;
      return NaftoonAPI.getPriceChart(code, range)
        .then(function (res) {
          // If the user clicked something else while loading, ignore stale response
          if (code !== state.activeCode || range !== state.activeRange) return;
          var pts = res.points || [];
          if (!pts.length) {
            setEmpty(true);
          } else {
            setEmpty(false);
          }
          buildOrUpdateChart(pts);
        })
        .catch(function () {
          setEmpty(true);
          if (state.chart) {
            state.chart.data.labels = [];
            state.chart.data.datasets[0].data = [];
            state.chart.update();
          }
        })
        .then(function () { setLoading(false); });
    }

    function selectProduct(code) {
      if (state.activeCode === code) return;
      state.activeCode = code;
      var match = state.products.find(function (p) { return p.productCode === code; });
      if (match) {
        state.latestCurrency = match.currency || 'USD';
        state.latestUnit = match.unit || '';
      }
      updateAriaPressed();
      loadChart();
    }

    function selectRange(range) {
      if (state.activeRange === range) return;
      state.activeRange = range;
      rangeButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.range === range));
      });
      loadChart();
    }

    // Wire range buttons
    rangeButtons.forEach(function (b) {
      b.addEventListener('click', function () { selectRange(b.dataset.range); });
    });

    return {
      init: function () {
        return loadChartJs()
          .then(loadProducts)
          .then(loadChart)
          .catch(function () {
            setLoading(false);
            setEmpty(true);
          });
      },
      destroy: function () {
        if (state.chart) {
          state.chart.destroy();
          state.chart = null;
        }
      },
    };
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  window.NaftoonPriceWidget = {
    markup: markup,
    mount: function () {
      var root = document.querySelector('.price-widget');
      if (!root) return;
      var widget = createWidget(root);
      widget.init();
      return widget;
    },
  };
})();
