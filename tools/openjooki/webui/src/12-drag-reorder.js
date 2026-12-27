  /* drag & drop reorder (mouse + touch through pointer events) */
  var drag = null;
  // drop(from, to): called when a row was moved
  function startDrag(e, drop) {
    var li = e.target.closest('li');
    if (!li || !e.isPrimary) return;
    e.preventDefault();
    var ul = li.parentNode;
    var items = Array.prototype.slice.call(ul.children);
    var from = items.indexOf(li);
    var rect = li.getBoundingClientRect();
    // positions are counted in the page, not in the window: the page scrolls under the finger (#60)
    drag = { li: li, from: from, to: from, y: e.clientY, startY: e.clientY + window.scrollY, h: rect.height, drop: drop, items: items, raf: 0, at: 0 };
    ui.dragging = true;
    li.classList.add('dragging');
    try { li.setPointerCapture(e.pointerId); } catch (x) {}
    li.addEventListener('pointermove', onDragMove);
    li.addEventListener('pointerup', onDragEnd);
    li.addEventListener('pointercancel', onDragEnd);
    window.addEventListener('scroll', placeDrag);
  }
  function placeDrag() {
    if (!drag) return;
    var last = drag.items.length - 1;
    // never past the ends of the list: a row pushed lower would make the page longer, without end
    var dy = Math.max(-drag.from * drag.h, Math.min((last - drag.from) * drag.h, drag.y + window.scrollY - drag.startY));
    drag.li.style.transform = 'translateY(' + dy + 'px)';
    var to = Math.max(0, Math.min(last, drag.from + Math.round(dy / drag.h)));
    if (to === drag.to) return;
    drag.to = to;
    drag.items.forEach(function (it, i) {
      if (it === drag.li) return;
      var shift = 0;
      if (drag.from < to && i > drag.from && i <= to) shift = -drag.h;
      if (drag.from > to && i < drag.from && i >= to) shift = drag.h;
      it.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
      it.style.transition = 'transform .12s';
    });
  }
  // near an edge the page scrolls by itself, also while the finger stays still; faster closer to the edge
  function dragScroll(now) {
    if (!drag) return;
    var ms = drag.at ? Math.min(50, now - drag.at) : 16;
    drag.raf = 0; drag.at = 0;
    var top = 80 - drag.y, bottom = drag.y - (window.innerHeight - 150);
    // pixels per second: the same speed on a slow phone and on a fast screen
    var step = top > 0 ? -Math.min(900, 200 + top * 9) : bottom > 0 ? Math.min(900, 200 + bottom * 5) : 0;
    if (step < 0 && drag.to === 0 || step > 0 && drag.to === drag.items.length - 1) step = 0;
    if (!step) return;
    window.scrollBy(0, Math.round(step * ms / 1000) || (step > 0 ? 1 : -1));
    placeDrag();
    drag.at = now;
    drag.raf = requestAnimationFrame(dragScroll);
  }
  function onDragMove(e) {
    if (!drag) return;
    drag.y = e.clientY;
    placeDrag();
    if (!drag.raf) drag.raf = requestAnimationFrame(dragScroll);
  }
  function onDragEnd() {
    if (!drag) return;
    var d = drag; drag = null; ui.dragging = false;
    if (d.raf) cancelAnimationFrame(d.raf);
    window.removeEventListener('scroll', placeDrag);
    d.items.forEach(function (it) { it.style.transform = ''; it.style.transition = ''; });
    d.li.classList.remove('dragging');
    d.li.removeEventListener('pointermove', onDragMove);
    d.li.removeEventListener('pointerup', onDragEnd);
    d.li.removeEventListener('pointercancel', onDragEnd);
    if (d.to !== d.from) d.drop(d.from, d.to);
    else render();
  }
  function moved(list, from, to) { var out = list.slice(); out.splice(to, 0, out.splice(from, 1)[0]); return out; }
  function moveTrack(id, from, to) {
    if (!pls()[id]) return render();
    var nt = moved(arr(pls()[id].tracks), from, to);
    optimisticTracks(id, nt);
    send('PLAYLIST_UPDATE', { playlist: { id: id, tracks: nt } });
  }
  // the playlists' own order on the home page (#64); an empty list: back to A to Z
  function sendOrder(ids) {
    Object.keys(pls()).forEach(function (k) { var i = ids.indexOf(k); if (i < 0) delete pls()[k].pos; else pls()[k].pos = i + 1; });
    IDX = null; render();
    send('OJ_PLAYLIST_ORDER', { ids: ids });
  }
  function movePlaylist(ids, from, to) { sendOrder(moved(ids, from, to)); }
