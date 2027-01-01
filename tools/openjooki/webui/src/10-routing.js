  /* ------------------------------------------------------------------ routing */
  function route() {
    var hs = (location.hash || '#/').replace(/^#/, '');
    var parts = hs.split('/').filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    return { name: parts[0] || 'playlists', arg: parts[1] || null };
  }
  function go(hash) { if (location.hash !== hash) location.hash = hash; else render(); }
  // How many pages of this one lie behind us, kept on each history entry: the top bar's arrow goes
  // back one of them (#62). None (the page was opened here, or reloaded): it goes to the parent.
  var depth = (history.state && history.state.oj) || 0;
  window.addEventListener('hashchange', function () {
    if (history.state && typeof history.state.oj === 'number') depth = history.state.oj;
    else history.replaceState({ oj: ++depth }, '');
  });
  function goBack() {
    // the music server's folders are one address: there, one step back is the folder above
    var w = obj(S.webdav), url = obj(w.browse).url;
    if (location.hash === '#/settings/webdav' && ui.wdNew) { ui.wdNew = false; render(); return true; }   // the form for one more server: back closes it
    if (location.hash === '#/settings/webdav' && url && url !== w.url) { send('OJ_WEBDAV_LIST', { url: wdParent(url, w.url) }); return true; }
    if (!depth) return false;
    history.back();
    return true;
  }
  window.addEventListener('hashchange', function () { ui.sel = {}; ui.search = ''; ui.editTitle = null; ui.ordering = false; ui.addr = undefined; ui.addrBad = false; ui.wdNew = false; window.scrollTo(0, 0); render(); });

  /* ------------------------------------------------------------------ UI state */
  var ui = { search: '', sel: {}, editTitle: null, dragging: false, ordering: false };

