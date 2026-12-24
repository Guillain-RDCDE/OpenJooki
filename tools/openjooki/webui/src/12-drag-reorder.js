  /* drag & drop reorder (mouse + touch through pointer events) */
  var drag = null;
  function startDrag(e, playlistId) {
    var li = e.target.closest('li');
    if (!li || !e.isPrimary) return;
    e.preventDefault();
    var ul = li.parentNode;
    var items = Array.prototype.slice.call(ul.children);
    var from = items.indexOf(li);
    var rect = li.getBoundingClientRect();
    // positions are counted in the page, not in the window: the page scrolls under the finger (#60)
    drag = { li: li, from: from, to: from, y: e.clientY, startY: e.clientY + window.scrollY, h: rect.height, id: playlistId, items: items, raf: 0, at: 0 };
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
    if (d.to !== d.from && pls()[d.id]) {
      var nt = arr(pls()[d.id].tracks).slice();
      var x = nt.splice(d.from, 1)[0];
      nt.splice(d.to, 0, x);
      optimisticTracks(d.id, nt);
      send('PLAYLIST_UPDATE', { playlist: { id: d.id, tracks: nt } });
    } else render();
  }

