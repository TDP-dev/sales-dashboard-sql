/* Draws the dashboard from window.DASHBOARD (data.js, which build.py writes).
   All the math happens in the SQL. This file just formats the results and draws them. */

(function () {
  'use strict';

  var DATA = window.DASHBOARD;
  var REPO = 'https://github.com/TDP-dev/sales-dashboard-sql';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];

  function rows(name) { return DATA.queries[name].rows; }

  // ---------- Helpers ----------

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }

  function wholeNumber(value) { return Math.round(value).toLocaleString('en-US'); }
  function dollars(value) { return '$' + wholeNumber(value); }

  function shortDollars(value) {
    if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
    if (value >= 1e3) return '$' + Math.round(value / 1e3) + 'K';
    return '$' + Math.round(value);
  }

  function percent(value) { return value.toFixed(1) + '%'; }
  function signed(value, digits) { return (value >= 0 ? '+' : '−') + Math.abs(value).toFixed(digits); }

  function monthName(key, long) {          // key looks like "2026-07"
    var parts = key.split('-');
    return (long ? LONG_MONTHS : MONTHS)[Number(parts[1]) - 1] + ' ' + parts[0];
  }

  function niceDate(iso) {                 // "2026-11-30" -> "Nov 30, 2026"
    var parts = iso.split('-');
    return MONTHS[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];
  }

  function setTakeaway(name, text) {
    document.querySelector('[data-takeaway="' + name + '"]').textContent = text;
  }

  function legend(target, items) {
    items.forEach(function (item) {
      var wrap = el('span', 'legend-item');
      var key = el('span', item.line ? 'key-line' : 'key-bar');
      key.style.background = item.color;
      wrap.appendChild(key);
      wrap.appendChild(document.createTextNode(item.label));
      target.appendChild(wrap);
    });
  }

  var MAIN = '#4C8DFF';
  var COMPARE = '#8793AB';
  var SURFACE = '#05122B';

  // ---------- Intro note ----------

  function drawNote() {
    var c = DATA.row_counts;
    document.getElementById('data-note').textContent =
      'Sample data for Larkfield Surfaces, a made-up flooring distributor: ' +
      wholeNumber(c.customers) + ' customers, ' + wholeNumber(c.quotes) + ' quotes and ' +
      wholeNumber(c.invoices) + ' invoices through ' + niceDate(DATA.as_of) + '.';
  }

  // ---------- Headline numbers ----------

  function drawTiles() {
    var byPeriod = {};
    rows('headline_numbers').forEach(function (r) { byPeriod[r.period] = r; });
    var now = byPeriod.current, before = byPeriod.prior;

    function change(a, b) { return 100 * (a - b) / b; }

    var tiles = [
      { label: 'Revenue, last 12 months', value: shortDollars(now.revenue), delta: change(now.revenue, before.revenue), unit: '%' },
      { label: 'Orders', value: wholeNumber(now.orders), delta: change(now.orders, before.orders), unit: '%' },
      { label: 'Average order', value: dollars(now.average_order), delta: change(now.average_order, before.average_order), unit: '%' },
      { label: 'Quotes won', value: percent(now.win_rate_pct), delta: now.win_rate_pct - before.win_rate_pct, unit: ' pts' }
    ];

    var target = document.getElementById('tiles');
    tiles.forEach(function (t) {
      var tile = el('div', 'tile');
      tile.appendChild(el('div', 'tile-label', t.label));
      tile.appendChild(el('div', 'tile-value', t.value));
      var delta = el('div', 'tile-delta');
      var up = t.delta >= 0;
      var arrow = el('span', 'arrow ' + (up ? 'up' : 'down'), up ? '▲' : '▼');
      arrow.setAttribute('aria-hidden', 'true');
      delta.appendChild(arrow);
      delta.appendChild(el('span', '', (up ? 'Up ' : 'Down ') + Math.abs(t.delta).toFixed(1) + t.unit));
      delta.appendChild(el('span', 'vs', 'vs the 12 months before'));
      tile.appendChild(delta);
      target.appendChild(tile);
    });
  }

  // ---------- Revenue trend (line chart) ----------

  var tip = document.getElementById('tip');

  function showTip(pageX, pageY, build) {
    tip.textContent = '';
    build(tip);
    tip.hidden = false;
    var width = tip.offsetWidth;
    var left = pageX + 16;
    if (left + width > window.scrollX + document.documentElement.clientWidth - 8) left = pageX - width - 16;
    tip.style.left = Math.max(window.scrollX + 8, left) + 'px';
    tip.style.top = pageY + 'px';
  }

  function hideTip() { tip.hidden = true; }

  function tipRow(color, value, label) {
    var row = el('div', 'tip-row');
    var key = el('span', 'key-line');
    key.style.background = color;
    row.appendChild(key);
    row.appendChild(el('strong', '', value));
    row.appendChild(el('span', '', label));
    return row;
  }

  function drawTrend() {
    var data = rows('monthly_revenue');
    var box = document.getElementById('trend-chart');
    box.textContent = '';

    var width = Math.max(300, box.clientWidth);
    var narrow = width < 520;
    var height = narrow ? 256 : 316;
    var pad = { top: 26, right: 14, bottom: 46, left: 50 };
    var innerW = width - pad.left - pad.right;
    var innerH = height - pad.top - pad.bottom;

    var top = 0;
    data.forEach(function (d) { top = Math.max(top, d.revenue, d.revenue_year_ago); });
    var step = top > 900000 ? 400000 : 200000;
    var yMax = Math.ceil(top / step) * step;

    function x(i) { return pad.left + innerW * i / (data.length - 1); }
    function y(v) { return pad.top + innerH * (1 - v / yMax); }

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + width + ' ' + height, width: width, height: height, tabindex: '0', role: 'img',
      'aria-label': 'Line chart of monthly revenue for the last 12 months compared with the same months a year earlier. ' +
        'Use the left and right arrow keys to read each month.'
    });

    // gridlines + y axis labels
    for (var v = 0; v <= yMax; v += step) {
      svg.appendChild(svgEl('line', { x1: pad.left, x2: width - pad.right, y1: y(v), y2: y(v), 'class': 'grid-line' }));
      var label = svgEl('text', { x: pad.left - 10, y: y(v) + 4, 'text-anchor': 'end', 'class': 'axis-text' });
      label.textContent = v === 0 ? '$0' : (v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + v / 1e3 + 'K');
      svg.appendChild(label);
    }

    // x axis: month names, with the year underneath the first month and each January
    data.forEach(function (d, i) {
      if (narrow && i % 2 === 1) return;
      var parts = d.month.split('-');
      var anchor = i === data.length - 1 ? 'end' : 'middle';
      var text = svgEl('text', { x: x(i), y: height - 24, 'text-anchor': anchor, 'class': 'axis-text' });
      text.textContent = MONTHS[Number(parts[1]) - 1];
      svg.appendChild(text);
      if (i === 0 || parts[1] === '01') {
        var year = svgEl('text', { x: x(i), y: height - 8, 'text-anchor': anchor, 'class': 'axis-text' });
        year.textContent = parts[0];
        svg.appendChild(year);
      }
    });

    function path(key) {
      return data.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[key]).toFixed(1); }).join(' ');
    }

    svg.appendChild(svgEl('path', {
      d: path('revenue') + ' L' + x(data.length - 1) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + ' Z',
      fill: MAIN, 'fill-opacity': '0.10'
    }));
    svg.appendChild(svgEl('path', { d: path('revenue_year_ago'), fill: 'none', stroke: COMPARE, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { d: path('revenue'), fill: 'none', stroke: MAIN, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));

    // only label the best month, the rest you can get from hovering
    var best = 0;
    data.forEach(function (d, i) { if (d.revenue > data[best].revenue) best = i; });
    svg.appendChild(svgEl('circle', { cx: x(best), cy: y(data[best].revenue), r: 4, fill: MAIN, stroke: SURFACE, 'stroke-width': 2 }));
    var bestLabel = svgEl('text', { x: x(best), y: y(data[best].revenue) - 11, 'text-anchor': 'middle', 'class': 'point-label' });
    bestLabel.textContent = shortDollars(data[best].revenue);
    svg.appendChild(bestLabel);

    // hover: vertical line snaps to the nearest month and one tooltip shows both years
    var cross = svgEl('line', { y1: pad.top, y2: pad.top + innerH, 'class': 'cross', visibility: 'hidden' });
    var dotNow = svgEl('circle', { r: 4.5, fill: MAIN, stroke: SURFACE, 'stroke-width': 2, visibility: 'hidden' });
    var dotThen = svgEl('circle', { r: 4.5, fill: COMPARE, stroke: SURFACE, 'stroke-width': 2, visibility: 'hidden' });
    svg.appendChild(cross); svg.appendChild(dotThen); svg.appendChild(dotNow);

    var current = -1;

    function point(i) {
      current = i;
      var d = data[i];
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i));
      dotNow.setAttribute('cx', x(i)); dotNow.setAttribute('cy', y(d.revenue));
      dotThen.setAttribute('cx', x(i)); dotThen.setAttribute('cy', y(d.revenue_year_ago));
      [cross, dotNow, dotThen].forEach(function (n) { n.setAttribute('visibility', 'visible'); });
      var rect = svg.getBoundingClientRect();
      var scale = rect.width / width;
      showTip(rect.left + window.scrollX + x(i) * scale, rect.top + window.scrollY + pad.top * scale, function (t) {
        t.appendChild(el('div', 'tip-title', monthName(d.month, true)));
        t.appendChild(tipRow(MAIN, dollars(d.revenue), 'this year'));
        t.appendChild(tipRow(COMPARE, dollars(d.revenue_year_ago), 'a year earlier'));
        t.appendChild(el('div', 'tip-foot', signed(d.change_pct, 1) + '% change, ' + wholeNumber(d.orders) + ' orders'));
      });
    }

    function clear() {
      current = -1;
      [cross, dotNow, dotThen].forEach(function (n) { n.setAttribute('visibility', 'hidden'); });
      hideTip();
    }

    svg.addEventListener('pointermove', function (event) {
      var rect = svg.getBoundingClientRect();
      var px = (event.clientX - rect.left) * width / rect.width;
      var i = Math.round((px - pad.left) / innerW * (data.length - 1));
      point(Math.max(0, Math.min(data.length - 1, i)));
    });
    svg.addEventListener('pointerleave', clear);
    svg.addEventListener('blur', clear);
    svg.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') { point(Math.min(data.length - 1, current + 1)); event.preventDefault(); }
      if (event.key === 'ArrowLeft') { point(Math.max(0, current < 0 ? data.length - 1 : current - 1)); event.preventDefault(); }
      if (event.key === 'Escape') clear();
    });

    box.appendChild(svg);
  }

  function drawTrendExtras() {
    var data = rows('monthly_revenue');
    legend(document.getElementById('trend-legend'), [
      { color: MAIN, label: monthName(data[0].month) + ' to ' + monthName(data[data.length - 1].month), line: true },
      { color: COMPARE, label: 'Same months a year earlier', line: true }
    ]);

    var table = el('table');
    var head = el('tr');
    [['Month', ''], ['Revenue', 'num'], ['A year earlier', 'num'], ['Change', 'num'], ['Orders', 'num']].forEach(function (h) {
      head.appendChild(el('th', h[1], h[0]));
    });
    table.appendChild(el('thead')).appendChild(head);
    var body = table.appendChild(el('tbody'));
    data.forEach(function (d) {
      var tr = el('tr');
      tr.appendChild(el('td', '', monthName(d.month)));
      tr.appendChild(el('td', 'num', dollars(d.revenue)));
      tr.appendChild(el('td', 'num', dollars(d.revenue_year_ago)));
      tr.appendChild(el('td', 'num', signed(d.change_pct, 1) + '%'));
      tr.appendChild(el('td', 'num', wholeNumber(d.orders)));
      body.appendChild(tr);
    });
    document.getElementById('trend-table').appendChild(table);

    var best = data.reduce(function (a, b) { return b.revenue > a.revenue ? b : a; });
    var ahead = data.filter(function (d) { return d.change_pct > 0; }).length;
    var byPeriod = {};
    rows('headline_numbers').forEach(function (r) { byPeriod[r.period] = r; });
    var growth = 100 * (byPeriod.current.revenue - byPeriod.prior.revenue) / byPeriod.prior.revenue;
    setTakeaway('trend',
      'Revenue is ' + (growth >= 0 ? 'up ' : 'down ') + Math.abs(growth).toFixed(1) + '% on the 12 months before. ' +
      ahead + ' of the last 12 months beat the same month a year earlier, and ' +
      LONG_MONTHS[Number(best.month.split('-')[1]) - 1] + ' was the biggest month.');
  }

  // ---------- Bar rows ----------

  function barRow(columns, cells) {
    var row = el('div', 'bar-row ' + columns);
    cells.forEach(function (cell) { row.appendChild(cell); });
    return row;
  }

  function headRow(columns, labels) {
    var row = el('div', 'bar-head ' + columns);
    labels.forEach(function (l) { row.appendChild(el('span', l[1] || '', l[0])); });
    return row;
  }

  function nameCell(name, sub) {
    var cell = el('span', 'row-name', name);
    if (sub) cell.appendChild(el('span', 'row-sub', sub));
    return cell;
  }

  function barCell(share, className) {
    var track = el('span', 'track');
    var bar = el('span', 'bar' + (className ? ' ' + className : ''));
    bar.style.width = (100 * share).toFixed(1) + '%';
    track.appendChild(bar);
    return track;
  }

  function drawReps() {
    var data = rows('salespeople');
    var target = document.getElementById('reps-chart');
    var wrap = el('div', 'bars');
    wrap.appendChild(headRow('cols-reps', [['Salesperson'], ['Revenue, last 12 months'], ['', 'num'], ['Orders', 'num hide-small'], ['Quotes won', 'num']]));
    var max = data[0].revenue;
    data.forEach(function (d) {
      wrap.appendChild(barRow('cols-reps', [
        nameCell(d.salesperson_name, d.region),
        barCell(d.revenue / max),
        el('span', 'num strong', shortDollars(d.revenue)),
        el('span', 'num hide-small', wholeNumber(d.orders)),
        el('span', 'num', percent(d.win_rate_pct))
      ]));
    });
    target.appendChild(wrap);

    var bestCloser = data.reduce(function (a, b) { return b.win_rate_pct > a.win_rate_pct ? b : a; });
    var lowCloser = data.reduce(function (a, b) { return b.win_rate_pct < a.win_rate_pct ? b : a; });
    var first = data[0].salesperson_name.split(' ')[0];
    setTakeaway('reps',
      first + ' leads with ' + percent(data[0].share_pct) + ' of revenue' +
      (bestCloser === data[0] ? ' and wins the most quotes too (' + percent(bestCloser.win_rate_pct) + '). ' :
        '. ' + bestCloser.salesperson_name.split(' ')[0] + ' wins the most quotes (' + percent(bestCloser.win_rate_pct) + '). ') +
      lowCloser.salesperson_name.split(' ')[0] + ' wins the fewest, at ' + percent(lowCloser.win_rate_pct) + '.');
  }

  function drawCategories() {
    var data = rows('product_categories');
    var target = document.getElementById('categories-chart');
    var wrap = el('div', 'bars');
    wrap.appendChild(headRow('cols-cats', [['Category'], ['Revenue, last 12 months'], ['', 'num'], ['Share', 'num']]));
    var max = data[0].revenue;
    data.forEach(function (d) {
      wrap.appendChild(barRow('cols-cats', [
        nameCell(d.category, wholeNumber(d.orders) + ' orders'),
        barCell(d.revenue / max),
        el('span', 'num strong', shortDollars(d.revenue)),
        el('span', 'num', percent(d.share_pct))
      ]));
    });
    target.appendChild(wrap);

    var mostOrdered = data.reduce(function (a, b) { return b.orders > a.orders ? b : a; });
    setTakeaway('categories',
      data[0].category + ' and ' + data[1].category.toLowerCase() + ' bring in ' +
      percent(data[0].share_pct + data[1].share_pct) + ' of revenue. ' +
      (mostOrdered === data[0] ? '' : mostOrdered.category + ' shows up on the most orders (' +
        wholeNumber(mostOrdered.orders) + ') but each sale is small.'));
  }

  function drawSamples() {
    var data = rows('samples_and_win_rate');
    legend(document.getElementById('samples-legend'), [
      { color: MAIN, label: 'Sample sent in the 30 days before the quote' },
      { color: COMPARE, label: 'No sample' }
    ]);
    var target = document.getElementById('samples-chart');
    var wrap = el('div', 'bars');
    wrap.appendChild(headRow('cols-samples', [['Category'], ['Share of quotes won'], ['Difference', 'num']]));
    data.forEach(function (d) {
      var track = el('span', 'track');
      [[d.win_rate_with_sample_pct, '', d.quotes_with_sample], [d.win_rate_without_sample_pct, 'compare', d.quotes_without_sample]].forEach(function (pair) {
        var line = el('span', 'bar-line');
        var bar = el('span', 'bar' + (pair[1] ? ' ' + pair[1] : ''));
        bar.style.width = (pair[0] * 0.8).toFixed(1) + '%';   // x0.8 so the label fits at the end of the bar
        line.appendChild(bar);
        var value = el('span', 'bar-value');
        value.appendChild(el('span', 'strong', percent(pair[0])));
        value.appendChild(el('span', 'hide-small', ' of ' + wholeNumber(pair[2]) + ' quotes'));
        line.appendChild(value);
        track.appendChild(line);
      });
      wrap.appendChild(barRow('cols-samples', [
        nameCell(d.category),
        track,
        el('span', 'num strong', signed(d.lift_points, 1) + ' pts')
      ]));
    });
    target.appendChild(wrap);

    var last = data[data.length - 1];
    setTakeaway('samples',
      'Yes, and it depends on the product. A sample adds ' + data[0].lift_points.toFixed(1) +
      ' points to the win rate for ' + data[0].category.toLowerCase() + ' but only ' +
      last.lift_points.toFixed(1) + ' for ' + last.category.toLowerCase() + '.');
  }

  // ---------- Top customers ----------

  function drawCustomers() {
    var data = rows('top_customers');
    var table = el('table');
    var head = el('tr');
    [['', ''], ['Customer', ''], ['Salesperson', 'hide-small'], ['Orders', 'num hide-small'], ['Revenue', 'num'], ['Running share', 'num']].forEach(function (h) {
      head.appendChild(el('th', h[1], h[0]));
    });
    table.appendChild(el('thead')).appendChild(head);
    var body = table.appendChild(el('tbody'));
    data.forEach(function (d) {
      var tr = el('tr');
      tr.appendChild(el('td', '', d.revenue_rank));
      var name = el('td', '', d.customer_name);
      name.appendChild(el('span', 'row-sub', d.customer_type + ', ' + d.state));
      tr.appendChild(name);
      tr.appendChild(el('td', 'hide-small', d.salesperson_name));
      tr.appendChild(el('td', 'num hide-small', wholeNumber(d.orders)));
      tr.appendChild(el('td', 'num strong', dollars(d.revenue)));
      tr.appendChild(el('td', 'num', percent(d.running_share_pct)));
      body.appendChild(tr);
    });
    document.getElementById('customers-table').appendChild(table);

    setTakeaway('customers',
      'The ten biggest accounts add up to ' + percent(data[data.length - 1].running_share_pct) +
      ' of revenue, and the largest is ' + percent(data[0].share_pct) +
      '. Sales are spread across many customers instead of resting on a few.');
  }

  // ---------- Reorder watchlist ----------

  function drawReorder() {
    var data = rows('reorder_watchlist');
    var select = document.getElementById('rep-filter');
    var countText = document.getElementById('reorder-count');
    var moreButton = document.getElementById('reorder-more');
    var target = document.getElementById('reorder-table');
    var SHORT = 12;
    var state = { rep: 'all', sort: 'revenue_12m', descending: true, showAll: false };

    var columns = [
      { key: 'customer_name', label: 'Customer', cls: '' },
      { key: 'salesperson_name', label: 'Salesperson', cls: 'hide-small' },
      { key: 'usual_gap_days', label: 'Usual gap between orders', cls: 'num hide-small' },
      { key: 'last_order_date', label: 'Last order', cls: 'num hide-small' },
      { key: 'days_since_last_order', label: 'Days since', cls: 'num' },
      { key: 'revenue_12m', label: 'Revenue, 12 months', cls: 'num' }
    ];

    select.appendChild(new Option('Everyone (' + data.length + ')', 'all'));
    var names = {};
    data.forEach(function (d) { names[d.salesperson_name] = (names[d.salesperson_name] || 0) + 1; });
    Object.keys(names).sort().forEach(function (name) {
      select.appendChild(new Option(name + ' (' + names[name] + ')', name));
    });

    function render() {
      var list = data.filter(function (d) { return state.rep === 'all' || d.salesperson_name === state.rep; });
      list.sort(function (a, b) {
        var av = a[state.sort], bv = b[state.sort];
        var result = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
        return state.descending ? -result : result;
      });
      var total = list.reduce(function (sum, d) { return sum + d.revenue_12m; }, 0);
      countText.textContent = list.length + (list.length === 1 ? ' customer' : ' customers') +
        ' overdue, worth ' + shortDollars(total) + ' over the last 12 months';

      var shown = state.showAll ? list : list.slice(0, SHORT);
      var table = el('table');
      var head = el('tr');
      columns.forEach(function (col) {
        var th = el('th', col.cls);
        var button = el('button', 'sort');
        button.type = 'button';
        var active = state.sort === col.key;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.appendChild(document.createTextNode(col.label));
        var mark = el('span', 'sort-mark', active ? (state.descending ? '▼' : '▲') : '');
        mark.setAttribute('aria-hidden', 'true');
        button.appendChild(mark);
        if (active) th.setAttribute('aria-sort', state.descending ? 'descending' : 'ascending');
        button.addEventListener('click', function () {
          if (state.sort === col.key) state.descending = !state.descending;
          else { state.sort = col.key; state.descending = col.cls.indexOf('num') !== -1; }
          render();
          var again = target.querySelector('[data-key="' + col.key + '"]');
          if (again) again.focus();
        });
        button.setAttribute('data-key', col.key);
        th.appendChild(button);
        head.appendChild(th);
      });
      table.appendChild(el('thead')).appendChild(head);
      var body = table.appendChild(el('tbody'));
      shown.forEach(function (d) {
        var tr = el('tr');
        var name = el('td', '', d.customer_name);
        name.appendChild(el('span', 'row-sub', d.customer_type));
        tr.appendChild(name);
        tr.appendChild(el('td', 'hide-small', d.salesperson_name));
        tr.appendChild(el('td', 'num days hide-small', wholeNumber(d.usual_gap_days) + ' days'));
        tr.appendChild(el('td', 'num date hide-small', niceDate(d.last_order_date)));
        tr.appendChild(el('td', 'num strong', wholeNumber(d.days_since_last_order)));
        tr.appendChild(el('td', 'num', dollars(d.revenue_12m)));
        body.appendChild(tr);
      });
      target.textContent = '';
      target.appendChild(table);

      moreButton.hidden = list.length <= SHORT;
      moreButton.textContent = state.showAll ? 'Show the top ' + SHORT : 'Show all ' + list.length;
    }

    select.addEventListener('change', function () { state.rep = select.value; state.showAll = false; render(); });
    moreButton.addEventListener('click', function () { state.showAll = !state.showAll; render(); });
    render();

    var total = data.reduce(function (sum, d) { return sum + d.revenue_12m; }, 0);
    setTakeaway('reorder',
      data.length + ' customers have gone at least one and a half times their usual gap without ordering. ' +
      'Together they bought ' + shortDollars(total) + ' in the last 12 months, so they are worth a call. ' +
      'Biggest accounts are listed first.');
  }

  // ---------- "Show the SQL" ----------

  var KEYWORDS = /\b(SELECT|DISTINCT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|WITH|AS|JOIN|CROSS JOIN|LEFT JOIN|ON|AND|OR|NOT|IN|EXISTS|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION BY|DESC|ASC|SUM|COUNT|AVG|MAX|MIN|ROUND|LAG|RANK|ROW_NUMBER|CAST|INTEGER|DATE|JULIANDAY|STRFTIME)\b/g;

  function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function colorSql(sql) {
    // quick and dirty SQL coloring. Escape the text first, then wrap keywords/strings/comments.
    return sql.split('\n').map(function (line) {
      var at = line.indexOf('--');
      var code = at === -1 ? line : line.slice(0, at);
      var comment = at === -1 ? '' : line.slice(at);
      var parts = escapeHtml(code).split(/('[^']*')/);
      var html = parts.map(function (part, i) {
        return i % 2 ? '<span class="sql-str">' + part + '</span>' : part.replace(KEYWORDS, '<span class="sql-kw">$1</span>');
      }).join('');
      return html + (comment ? '<span class="sql-com">' + escapeHtml(comment) + '</span>' : '');
    }).join('\n');
  }

  function drawSql() {
    Array.prototype.forEach.call(document.querySelectorAll('.sql-slot'), function (slot) {
      var query = DATA.queries[slot.getAttribute('data-sql')];
      var details = el('details');
      details.appendChild(el('summary', '', 'Show the SQL'));
      var box = el('div', 'sql-box');
      var bar = el('div', 'sql-file');
      bar.appendChild(el('span', '', query.file));
      var link = el('a', '', 'Open on GitHub');
      link.href = REPO + '/blob/main/' + query.file;
      bar.appendChild(link);
      box.appendChild(bar);
      var pre = el('pre');
      var code = el('code');
      code.innerHTML = colorSql(query.sql);
      pre.appendChild(code);
      pre.tabIndex = 0;
      box.appendChild(pre);
      details.appendChild(box);
      slot.appendChild(details);
    });
  }

  // ---------- Run everything ----------

  drawNote();
  drawTiles();
  drawTrendExtras();
  drawTrend();
  drawReps();
  drawCategories();
  drawSamples();
  drawCustomers();
  drawReorder();
  drawSql();

  var resizeTimer;
  var lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth) return;   // phones fire resize when the address bar hides, ignore those
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { hideTip(); drawTrend(); }, 120);
  });
})();
