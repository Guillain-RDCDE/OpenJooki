  /* ------------------------------------------------------------------ views */
  function playPlaylist(p) {
    var random = typeof p.random_start === 'boolean' ? p.random_start : !!S.audio.config.random_start;
    var args = { playlistId: p.id };
    if (p.spotify || (random && !p.audiobook)) args.restart = true;
    send('PLAYLIST_PLAY', args);
  }
  // the home page while its playlists are being put in order (#64): one row each, moved by the handle
  function viewOrder(list) {
    var ids = list.map(function (p) { return p.id; });
    return [h('div', { class: 'row orderbar' }, h('span', { class: 'grow small muted' }, t('order_help')),
        h('button', { class: 'btn primary', 'data-k': 'orderdone', onclick: function () { ui.ordering = false; render(); } }, icon('check'), t('order_done'))),
      h('ul', { class: 'card list', 'data-list': 'playlists' }, list.map(function (p) {
        return h('li', { 'data-order': p.id },
          h('span', { class: 'handle', 'aria-hidden': 'true', onpointerdown: function (e) { startDrag(e, function (from, to) { movePlaylist(ids, from, to); }); } }, icon('grip')),
          tokVisual(starOfPlaylist(p), 'sm'), h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, p.title || '—')));
      })),
      list.some(function (p) { return typeof p.pos === 'number'; }) ? h('div', { class: 'actions' },
        h('button', { class: 'btn', 'data-k': 'orderaz', onclick: function () { sendOrder([]); } }, icon('sort'), t('order_az'))) : null];
  }
  function viewPlaylists() {
    var list = userPlaylists();
    if (ui.ordering && list.length > 1) return viewOrder(list);
    var np = S.audio.nowPlaying;
    var un = unusedIds().length;
    var cards = list.map(function (p) {
      var n = arr(p.tracks).length;
      var total = plDuration(p.tracks);
      var card = h('div', { class: 'card pl' + (np.playlistId === p.id ? ' active' : ''), role: 'link', tabindex: '0', 'data-pl': p.id,
        onclick: function () { go('#/p/' + encodeURIComponent(p.id)); },
        onkeydown: function (e) { if (e.key === 'Enter') go('#/p/' + encodeURIComponent(p.id)); } },
        h('div', { class: 'ph' }, tokVisual(starOfPlaylist(p), 'sm', isTokenOn(p))),
        h('div', { class: 'name' }, p.title || '—'),
        h('div', { class: 'meta' }, p.spotify ? t('sp_playlist') : t('n_tracks', n) + (total ? ' · ' + fmtTotal(total) : '') + (p.audiobook ? ' · ' + t('audiobook') : '')),
        n || p.spotify ? h('button', { class: 'icon-btn accent play', 'aria-label': t('play') + ' ' + (p.title || ''), onclick: function (e) {
          e.stopPropagation(); playPlaylist(p); } }, icon('play')) : null);
      return card;
    });
    cards.push(h('button', { class: 'card pl newpl', onclick: newPlaylistModal, 'data-k': 'newpl' }, icon('plus'), t('new_playlist')));
    cards.push(h('button', { class: 'card pl newpl', onclick: openStudio, 'data-k': 'story' }, icon('mic'), 'Jookistory',
      h('div', { class: 'small', style: 'font-weight:400' }, t('story_rec'))));
    cards.push(storyFileCard());
    var addDisc = discButton();
    return [
      updateAvailable() && upd.state === 'checked' ? h('div', { class: 'banner row', 'data-k': 'updbanner' }, h('span', { class: 'grow' }, t('upd_banner', upd.latest)),
        h('a', { href: '#/settings/update' }, t('upd_see'))) : null,
      un ? h('div', { class: 'banner row' }, h('span', { class: 'grow' }, t('unused_banner', un)),
        h('a', { href: '#/library/unused' }, t('see'))) : null,
      list.length ? null : h('div', { class: 'empty' }, h('div', { class: 'big' }, '🎵'), t('no_playlists')),
      h('div', { class: 'plgrid' }, cards),
      list.length > 1 ? h('div', { class: 'actions' }, h('button', { class: 'btn ghost', 'data-k': 'orderbtn', onclick: function () { ui.ordering = true; render(); window.scrollTo(0, 0); } }, icon('sort'), t('order_btn'))) : null,
      discsBlock(),
      addDisc ? h('div', { class: 'actions', style: 'margin-top:14px' }, addDisc) : null,
      discDrop()
    ];
  }

  // star: the character whose sheet asked for it (Tokens), the new playlist is born on it; uid: the one token it is for (#65)
  function newPlaylistModal(prefillTracks, star, uid) {
    var name = '';
    function create() {
      var v = name.trim();
      if (!v) return;
      closeModal();
      // given up after two minutes (time to type the parent code), and never another one's playlist: a token would start it
      var wait = whenNewPlaylist(function (k) { return notTrash(k) && (!uid || pls()[k].title === v); }, 120000);
      wait.then(function (fresh) {
        if (uid) send('TOKEN_EDIT', { tagId: uid, playlist: fresh }); else dropOwnPlaylist(star);
        if (Array.isArray(prefillTracks) && prefillTracks.length) {
          send('PLAYLIST_UPDATE', { playlist: { id: fresh, tracks: prefillTracks } });
          toast(t('added', prefillTracks.length));
        } else go('#/p/' + encodeURIComponent(fresh));
      }, function () {});
      var msg = { title: v, audiobook: false };
      if (star) msg.star = star;
      if (send('PLAYLIST_NEW', msg) === false) wait.cancel();   // offline
    }
    openModal({
      autofocus: 'plname',
      render: function () {
        return [h('h3', null, t('new_playlist')),
          field(t('name'), { 'data-k': 'plname', maxlength: '100', placeholder: t('playlist_name_ph'), value: name,
              oninput: function (e) { name = e.target.value; var b = document.querySelector('[data-k="plcreate"]'); if (b) b.disabled = !name.trim(); },
              onkeydown: function (e) { if (e.key === 'Enter') create(); } }),
          modalFoot(t('create'), create, { k: 'plcreate', disabled: !name.trim() })];
      }
    });
  }

  // the grid of characters to pick from (the ones seen on this Jooki first); `none` adds "no token"
  function charGrid(chosen, selfId, pick, none) {
    var seen = {};
    Object.keys(S.db.tokens).forEach(function (k) { var s = S.db.tokens[k] && S.db.tokens[k].starId; if (isUserChar(s)) seen[s] = true; });
    function opt(id) {
      var other = id ? playlistOfChar(id) : null;
      if (other && other.id === selfId) other = null;
      return h('button', { class: 'charopt' + (chosen === id ? ' sel' : ''), 'data-char': id || 'none', 'aria-pressed': chosen === id ? 'true' : 'false',
        onclick: function () { pick(id); renderModal(); } },
        tokVisual(id, 'sm'), h('div', null, id ? charName(id) : t('no_token')), other ? h('div', { class: 'taken' }, t('used_by', other.title || '—')) : null);
    }
    var ids = CHARS.map(function (c) { return c[0]; }).filter(function (id) { return id !== 'Jooki.ThankYou'; });
    Object.keys(seen).forEach(function (s) { if (ids.indexOf(s) < 0) ids.push(s); });
    ids.sort(function (a, b) { return (seen[b] ? 1 : 0) - (seen[a] ? 1 : 0) || charInfo(a).order - charInfo(b).order; });
    return h('div', { class: 'chargrid' }, none ? opt(null) : null, ids.map(opt));
  }
  function tokenNames(uids) { return uids.map(function (u) { return tokenTitle(S.db.tokens[u].starId, u); }).join(', '); }
  // the tokens of a character that will not start this playlist, as they have one of their own (#65)
  function apartNote(sid, plId) {
    var n = !sid || ownParts(sid) ? '' : tokenNames(Object.keys(S.db.tokens).filter(function (u) {
      var o = ownPlaylistOf(u); return S.db.tokens[u].starId === sid && o && o.id !== plId; }).sort());
    return n ? h('div', { class: 'banner', style: 'margin-top:12px', 'data-k': 'tokapart' }, t('tok_apart', n)) : null;
  }
  // The character that starts a playlist: picked in the grid, or the token put on the Jooki while the
  // sheet is open (watchToken). opts.story: the sheet opens for a story that just arrived; opts.cover:
  // the book's cover, which becomes the picture of a token of its own (coverToToken).
  function charPickerModal(p, opts) {
    opts = opts || {};
    var chosen = p.star || null, live = null, watch = null;
    function arm() {
      if (watch) watch.stop();
      watch = watchToken(function (sid) { chosen = sid; live = sid; renderModal(); arm(); });
    }
    arm();
    function save() {
      watch.stop();
      // the first character is chosen here; those it is shared with stay, as the sheet says (#65)
      var star = chosen || null, rest = starsOf(pls()[p.id]).slice(1);
      if (star !== (p.star || null) && rest.indexOf(star) < 0) { dropOwnPlaylist(star); setStars(p.id, star ? [star].concat(rest) : rest); }
      closeModal();
      if (star && opts.cover) coverToToken(star, opts.cover, function (ok) { if (ok) toast(t('cover_set', charName(star))); });
    }
    openModal({
      onclose: function () { watch.stop(); },
      render: function () {
        var other = chosen ? playlistOfChar(chosen) : null;
        if (other && other.id === p.id) other = null;
        // characters it is shared with, and tokens with a playlist of their own (#65)
        var mine = starsOf(p).slice(1).map(charName).concat(tokenNames(tokensOfPlaylist(p.id)) || []).join(', ');
        return [h('h3', null, opts.story ? t('story_token_t') : t('token_for')), h('p', { class: 'small muted' }, opts.story ? t('story_token_help') : t('token_help')),
          h('p', { class: 'small tokwait' + (live ? ' accent-text' : ' muted'), 'data-k': 'tokwait' }, live ? t('token_seen', charName(live)) : t('token_live')),
          charGrid(chosen, p.id, function (id) { chosen = id; live = null; }, true),
          other ? h('div', { class: 'banner', style: 'margin-top:12px' }, t('token_moved', other.title || '—')) : null,
          mine ? h('div', { class: 'banner', style: 'margin-top:12px', 'data-k': 'tokmine' }, t('tok_mine', mine)) : null,
          apartNote(chosen, p.id),
          h('div', { class: 'foot' }, h('button', { class: 'btn', onclick: closeModal }, opts.story ? t('later') : t('cancel')),
            h('button', { class: 'btn primary', 'data-k': 'charsave', onclick: save }, t('save')))];
      }
    });
  }

  // What Spotify plays on the Jooki, kept as a playlist, on a character or with no token (#70) (1.x "preset", the Muuselabs app had it):
  // the Jooki asks Spotify for a preset of what plays, the core stores it in a new playlist.
  function spotifySaveModal() {
    var np = S.audio.nowPlaying;
    var name = cleanTitle(np.source || np.track || '') || 'Spotify', chosen, saving = false;   // chosen: undefined = not yet, null = no token
    function save() {
      var v = name.trim();
      if (!v || chosen === undefined || saving) return;
      saving = true; renderModal();
      var star = chosen, over = false;
      var wait = whenNewPlaylist(function (k) { return pls()[k] && pls()[k].spotify; }, 20000);
      wait.then(function (fresh) {
        over = true; closeModal();
        var title = pls()[fresh].title || v;
        if (star) dropOwnPlaylist(star);
        toast(star ? t('sp_saved', charName(star), title) : t('sp_saved_none', title));
        go('#/p/' + encodeURIComponent(fresh));
      }, function () { over = true; saving = false; renderModal(); toast(t('sp_timeout'), 'error'); });
      // an error answer (Spotify paused meanwhile) comes as the usual toast; let the parent try again
      onCmdError = function () { if (over) return; over = true; wait.cancel(); saving = false; renderModal(); };
      send('PLAYLIST_NEW_SPOTIFY', star ? { title: v, star: star } : { title: v });
    }
    openModal({
      autofocus: 'spname',
      render: function () {
        var other = chosen ? playlistOfChar(chosen) : null;
        return [h('h3', null, t('sp_save_title')), h('p', { class: 'small muted' }, t('sp_save_help')),
          field(t('name'), { 'data-k': 'spname', maxlength: '100', value: name,
              oninput: function (e) { name = e.target.value; var b = document.querySelector('[data-k="spsaveok"]'); if (b) b.disabled = !name.trim() || chosen === undefined; } }),
          h('div', { class: 'small muted', style: 'margin:12px 0 6px' }, t('sp_pick_char')),
          charGrid(chosen, null, function (id) { chosen = id; }, true),
          other ? h('div', { class: 'banner', style: 'margin-top:12px' }, t('token_moved', other.title || '—')) : null,
          apartNote(chosen, null),
          modalFoot(saving ? t('sp_saving') : t('save'), save, { k: 'spsaveok', disabled: saving || !name.trim() || chosen === undefined })];
      }
    });
  }

  // "Delete playlist": asks, then the tracks go to Unused and the page goes home
  function deletePlaylistBtn(p, id) {
    return h('div', { class: 'actions' }, h('button', { class: 'btn danger', onclick: function () {
      confirmBox(t('delete_playlist_q', p.title || '—'), t('delete_playlist_text'), t('delete'), true).then(function (ok) {
        if (!ok) return;
        send('PLAYLIST_DELETE', { playlistId: id });
        go('#/');
      });
    } }, icon('trash'), t('delete_playlist')));
  }
  // "Pick up where it stopped" of a Spotify playlist: on its page and on its character's sheet
  function resumeSwitch(p, id, k) {
    return h('div', { class: 'card', style: 'margin-top:16px' },
      h('label', { class: 'switch' }, h('div', null, h('div', null, t('sp_resume')), h('div', { class: 'small muted' }, t('sp_resume_help'))),
        h('input', { type: 'checkbox', role: 'switch', checked: !!p.resume, 'data-k': k || 'spresume', onchange: function (e) { send('PLAYLIST_UPDATE', { playlist: { id: id, resume: e.target.checked } }); } })));
  }
  function viewPlaylist(id) {
    if (id === 'TRASH') { setTimeout(function () { go('#/library/unused'); }, 0); return []; }
    var p = pls()[id];
    if (!p) return h('div', { class: 'empty' }, h('p', null, t('playlist_missing')), h('a', { class: 'btn', href: '#/' }, t('back')));
    p = Object.assign({ id: id }, p);
    var tracks = arr(p.tracks);
    var np = S.audio.nowPlaying;
    var total = plDuration(tracks);
    var editing = ui.editTitle !== null;
    function saveTitle() {
      var v = (ui.editTitle || '').trim();
      if (!v) { toast(t('err_empty_title'), 'error'); return; }
      if (v !== p.title) send('PLAYLIST_UPDATE', { playlist: { id: id, title: v } });
      ui.editTitle = null; render();
    }
    var head = h('div', { class: 'card plhead' },
      h('button', { class: 'tokbtn', 'aria-label': t('choose_token'), onclick: function () { charPickerModal(p); }, 'data-k': 'tokbtn' },
        tokVisual(starOfPlaylist(p), '', isTokenOn(p))),
      h('div', { class: 'grow' },
        editing ? h('div', { class: 'edit-title' },
          h('input', { class: 'input', 'data-k': 'title', maxlength: '100', value: ui.editTitle, 'aria-label': t('name'),
            oninput: function (e) { ui.editTitle = e.target.value; },
            onkeydown: function (e) { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { e.stopPropagation(); ui.editTitle = null; render(); } } }),
          h('button', { class: 'icon-btn', 'aria-label': t('save'), onclick: saveTitle }, icon('check')),
          h('button', { class: 'icon-btn', 'aria-label': t('cancel'), onclick: function () { ui.editTitle = null; render(); } }, icon('x')))
          : h('h2', { class: 'row' }, h('span', { class: 'grow' }, p.title || '—'),
            h('button', { class: 'icon-btn', 'aria-label': t('rename'), 'data-k': 'renamebtn', onclick: function () { ui.editTitle = p.title || ''; render(); setTimeout(function () {
              var el = document.querySelector('[data-k="title"]'); if (el) { el.focus(); el.select(); } }, 0); } }, icon('edit'))),
        h('div', { class: 'small muted' }, (starsOf(p).map(charName).concat(tokensOfPlaylist(id).map(function (uid) { return S.db.tokens[uid].name || charName(S.db.tokens[uid].starId); })).join(', ') || t('no_token')) + ' · ' + (p.spotify ? t('sp_playlist') : t('n_tracks', tracks.length) + (total ? ' · ' + fmtTotal(total) : '')))));
    if (p.spotify) {
      // a Spotify preset: it plays from Spotify, there is nothing of ours to add or sort
      return [head, h('div', { class: 'actions' },
          h('button', { class: 'btn primary', 'data-k': 'spplay', onclick: function () { playPlaylist(p); } }, icon('play'), t('play'))),
        h('div', { class: 'card empty', 'data-k': 'sphelp' }, h('div', { class: 'big' }, '🎧'), h('div', null, t('sp_playlist')), h('div', { class: 'small' }, t('sp_playlist_help'))),
        resumeSwitch(p, id), h('div', { class: 'card', style: 'margin-top:16px' }, p.resume || p.audiobook ? null : modeRows(p, id), plVolume(p, id)),
        deletePlaylistBtn(p, id)];
    }
    var actions = h('div', { class: 'actions' },
      tracks.length ? h('button', { class: 'btn primary', onclick: function () { playPlaylist(p); } }, icon('play'), t('play')) : null,
      fileButton(t('add_files'), id, !tracks.length),
      h('button', { class: 'btn', onclick: function () { libraryPickerModal(p); } }, icon('lib'), t('from_library')),
      h('button', { class: 'btn', onclick: function () { radioModal(p); } }, icon('radio'), t('web_radio')),
      tracks.length > 1 ? h('button', { class: 'btn', 'data-k': 'sortbtn', onclick: function () { sortModal(p); } }, icon('sort'), t('sort')) : null);
    var list;
    if (!tracks.length) {
      list = h('div', { class: 'card empty' }, h('div', { class: 'big' }, '🎶'), h('div', null, t('empty_playlist')), h('div', { class: 'small' }, t('empty_playlist_hint')));
    } else {
      list = h('ul', { class: 'card list', 'data-list': 'tracks' }, tracks.map(function (tid, i) {
        var tr = S.db.tracks[tid];
        var playing = np.playlistId === id && np.trackIndex === i + 1;
        return h('li', { class: 'clickable' + (playing ? ' playing' : ''), 'data-i': i, 'data-track': tid,
          onclick: function (e) { if (e.target.closest('button,.handle')) return; send('PLAYLIST_PLAY', { playlistId: id, trackIndex: i + 1 }); } },
          h('span', { class: 'handle', 'aria-hidden': 'true', onpointerdown: function (e) { startDrag(e, function (from, to) { moveTrack(id, from, to); }); } }, icon('grip')),
          h('span', { class: 'num' }, playing ? '♪' : String(i + 1)),
          h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, trackTitle(tid)), h('div', { class: 'sub ellipsis' }, trackSub(tr))),
          h('button', { class: 'icon-btn', 'aria-label': t('removed_from') + t('colon') + trackTitle(tid), 'data-remove': i, onclick: function () {
            var old = tracks.slice();
            var nt = tracks.slice(); nt.splice(i, 1);
            optimisticTracks(id, nt);
            send('PLAYLIST_UPDATE', { playlist: { id: id, tracks: nt } });
            toast(t('removed_from'), null, { label: t('undo'), fn: function () { optimisticTracks(id, old); send('PLAYLIST_UPDATE', { playlist: { id: id, tracks: old } }); } });
          } }, icon('x')));
      }));
    }
    var rs = p.audiobook ? S.bedtime.resume[id] : null;
    var ri = rs ? tracks.indexOf(rs.id) : -1;
    var more = h('div', { class: 'card', style: 'margin-top:16px' },
      h('label', { class: 'switch' }, h('div', null, h('div', null, t('audiobook')), h('div', { class: 'small muted' }, t('audiobook_help'))),
        h('input', { type: 'checkbox', role: 'switch', checked: !!p.audiobook, 'data-k': 'audiobook', onchange: function (e) { send('PLAYLIST_UPDATE', { playlist: { id: id, audiobook: e.target.checked } }); } })),
      // its own playback modes; nothing for an audiobook or a streaming service, which do not use them
      p.audiobook || p.spotify || p.deezer ? null : modeRows(p, id),
      // its own lights while it plays (#54)
      typeof S.audio.config.party_s === 'number' ? plLights(p, id) : null,
      plVolume(p, id),
      p.audiobook && S.bedtime.cfg.start !== undefined && tracks.length ? h('div', { class: 'kv col', 'data-k': 'resume' },
        h('span', { class: 'muted' }, ri >= 0 ? t('resume_at', ri + 1, Number(rs.pos) > 20000 ? fmtTime((Number(rs.pos) - 15000) / 1000) : '') : t('resume_done')),
        ri >= 0 ? h('button', { class: 'btn ghost', 'data-k': 'resumereset', onclick: function () { send('OJ_RESUME_RESET', { playlistId: id }); } }, t('resume_restart')) : null) : null);
    return [head, actions, uploadsBlock(id), canHover ? dropZone(id) : null, list, more, deletePlaylistBtn(p, id)];
  }
  // shuffle / repeat of a playlist: its own (#22) or, without one, the Settings'
  function plModes(p) {
    var c = S.audio.config || {};
    return { shuffle: p && typeof p.shuffle_mode === 'boolean' ? p.shuffle_mode : !!c.shuffle_mode,
             rep: p && typeof p.repeat_mode === 'number' ? p.repeat_mode : (Number(c.repeat_mode) || 0) };
  }
  function repName(r) { return r === 2 ? t('rep_one') : r === 1 ? t('rep_all') : t('s_off'); }
  function modeRows(p, id) {
    var c = S.audio.config || {};
    function row(label, k, cur, opts, onch) {
      return h('label', { class: 'switch pick' }, h('div', null, label),
        h('select', { class: 'input mini', 'data-k': k, onchange: function (e) { e.target.blur(); onch(e.target.value); } },
          opts.map(function (o) { return h('option', { value: o[0], selected: o[0] === cur ? 'selected' : null }, o[1]); })));
    }
    return [
      row(t('shuffle'), 'plshuffle', typeof p.shuffle_mode === 'boolean' ? (p.shuffle_mode ? 'on' : 'off') : 'settings',
        [['settings', t('pl_settings', c.shuffle_mode ? t('s_on') : t('s_off'))], ['on', t('s_on')], ['off', t('s_off')]],
        function (v) { send('PLAYLIST_UPDATE', { playlist: { id: id, shuffle_mode: v === 'settings' ? 'settings' : v === 'on' } }); }),
      row(t('random_start'), 'plrandomstart', typeof p.random_start === 'boolean' ? (p.random_start ? 'on' : 'off') : 'settings',
        [['settings', t('pl_settings', c.random_start ? t('s_on') : t('s_off'))], ['on', t('s_on')], ['off', t('s_off')]],
        function (v) { send('PLAYLIST_UPDATE', { playlist: { id: id, random_start: v === 'settings' ? 'settings' : v === 'on' } }); }),
      row(t('repeat'), 'plrepeat', typeof p.repeat_mode === 'number' ? String(p.repeat_mode) : 'settings',
        [['settings', t('pl_settings', repName(Number(c.repeat_mode) || 0))], ['0', t('s_off')], ['1', t('rep_all')], ['2', t('rep_one')]],
        function (v) { send('PLAYLIST_UPDATE', { playlist: { id: id, repeat_mode: v === 'settings' ? 'settings' : Number(v) } }); })];
  }
  // a playlist louder or quieter than the others (#59): steps of the volume scale. Louder only where
  // the Jooki can play it: with the chip's volume API 2 (the new Wi-Fi chip), or already chosen.
  function plVolume(p, id) {
    var v = Number(p.volume) || 0, up = S.device.volume_api === 2 || v > 0, L = [-20, -10, 0, 10, 20];
    return h('label', { class: 'switch pick', 'data-k': 'plvolume' }, h('div', null, h('div', null, t('pl_volume')), h('div', { class: 'small muted' }, t('pl_volume_help'))),
      h('select', { class: 'input mini', 'data-k': 'plvol', onchange: function (e) { e.target.blur(); send('PLAYLIST_UPDATE', { playlist: { id: id, volume: Number(e.target.value) } }); } },
        L.filter(function (o) { return o <= 0 || up; }).concat(L.indexOf(v) < 0 || (v > 0 && !up) ? [v] : [])
          .map(function (o) { return h('option', { value: String(o), selected: o === v ? 'selected' : null }, L.indexOf(o) < 0 ? (o > 0 ? '+' : '') + o : t('plv_' + (o < 0 ? 'm' + -o : o > 0 ? 'p' + o : '0'))); })));
  }
  // a playlist's lights while it plays (#54): the usual ones, one colour, breathing, rainbow or the tree
  var FXS = ['none', 'colour', 'breathe', 'rainbow', 'tree'];
  function plLights(p, id) {
    var l = obj(p.lights), fx = FXS.indexOf(l.fx) > 0 ? l.fx : 'none', col = l.colour || '#7c4dff';
    function put(f, c) { send('PLAYLIST_UPDATE', { playlist: { id: id, lights: f === 'none' ? false : f === 'colour' || f === 'breathe' ? { fx: f, colour: c } : { fx: f } } }); }
    return [h('div', { class: 'switch pick', 'data-k': 'pllights' }, h('div', null, t('pl_lights')),
        h('select', { class: 'input mini', 'data-k': 'plfx', onchange: function (e) { e.target.blur(); put(e.target.value, col); } },
          FXS.map(function (f) { return h('option', { value: f, selected: f === fx ? 'selected' : null }, t('fx_' + f)); }))),
      fx === 'colour' || fx === 'breathe' ? h('div', { class: 'switch' }, h('div', null, t('pl_colour')),
        colourPick(col, 'plcolour', t('pl_colour'), function (v) { put(fx, v); })) : null];
  }
  function optimisticTracks(id, tracks) { if (pls()[id]) { pls()[id].tracks = tracks; IDX = null; render(); } }

