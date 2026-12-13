(function () {
  'use strict';
  var root = document.documentElement;
  var state = { lang: 'ar', category: 'all', query: '' };

  // Arabic-aware normalization for search (same idea as arabic-text-kit)
  function normalize(text) {
    return String(text || '')
      .replace(/[ؐ-ًؚ-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .toLowerCase();
  }
  function t(key) { return (I18N[state.lang] || I18N.ar)[key]; }
  function pick(obj) { return obj[state.lang] || obj.ar || ''; }
  function readMinutes(text) { return Math.max(1, Math.round(String(text).split(/\s+/).length / 180)); }
  function formatDate(iso) {
    try { return new Date(iso).toLocaleDateString(state.lang === 'ar' ? 'ar-LY' : state.lang, { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch (e) { return iso; }
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function cardFor(a, big) {
    var card = el('article', 'card');
    card.tabIndex = 0;
    card.appendChild(el('p', 'meta', t('categories')[a.category] + ' · ' + formatDate(a.date)));
    card.appendChild(el(big ? 'h2' : 'h3', null, pick(a.title)));
    card.appendChild(el('p', null, pick(a.summary)));
    function open() { openArticle(a); }
    card.addEventListener('click', open);
    card.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(); });
    return card;
  }

  function openArticle(a) {
    document.getElementById('dialogMeta').textContent =
      t('categories')[a.category] + ' · ' + formatDate(a.date) + ' · ' + readMinutes(pick(a.body)) + ' ' + t('minutes');
    document.getElementById('dialogTitle').textContent = pick(a.title);
    var body = document.getElementById('dialogBody');
    body.textContent = '';
    pick(a.body).split(/\n+/).forEach(function (p) { body.appendChild(el('p', null, p)); });
    document.getElementById('articleDialog').showModal();
  }

  function renderCategories() {
    var nav = document.getElementById('categoryNav');
    nav.textContent = '';
    ['all'].concat(Object.keys(t('categories'))).forEach(function (key) {
      var b = el('button', null, key === 'all' ? t('all') : t('categories')[key]);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.category === key));
      b.addEventListener('click', function () { state.category = key; render(); });
      nav.appendChild(b);
    });
  }

  function render() {
    var dict = I18N[state.lang];
    root.lang = state.lang;
    root.dir = dict.dir;
    document.querySelectorAll('[data-i18n]').forEach(function (n) { n.textContent = t(n.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (n) { n.placeholder = t(n.getAttribute('data-i18n-placeholder')); });
    document.title = t('siteName');
    renderCategories();

    var q = normalize(state.query);
    var list = ARTICLES.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).filter(function (a) {
      if (state.category !== 'all' && a.category !== state.category) return false;
      if (!q) return true;
      return normalize(pick(a.title) + ' ' + pick(a.summary) + ' ' + pick(a.body)).indexOf(q) !== -1;
    });

    var featured = document.getElementById('featured');
    var grid = document.getElementById('articleGrid');
    featured.textContent = ''; grid.textContent = '';
    var top = (!q && state.category === 'all') ? list.filter(function (a) { return a.featured; })[0] : null;
    if (top) featured.appendChild(cardFor(top, true));
    list.filter(function (a) { return a !== top; }).forEach(function (a) { grid.appendChild(cardFor(a, false)); });
    document.getElementById('emptyState').hidden = list.length > 0;
  }

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch (e) {}
  }

  var saved = {};
  try { saved.lang = localStorage.getItem('lang'); saved.theme = localStorage.getItem('theme'); } catch (e) {}
  if (saved.lang && I18N[saved.lang]) state.lang = saved.lang;
  setTheme(saved.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  var langSelect = document.getElementById('langSelect');
  langSelect.value = state.lang;
  langSelect.addEventListener('change', function () {
    state.lang = langSelect.value;
    try { localStorage.setItem('lang', state.lang); } catch (e) {}
    render();
  });
  document.getElementById('themeToggle').addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
  document.getElementById('searchInput').addEventListener('input', function (e) { state.query = e.target.value; render(); });
  document.getElementById('closeDialog').addEventListener('click', function () { document.getElementById('articleDialog').close(); });

  render();
})();
