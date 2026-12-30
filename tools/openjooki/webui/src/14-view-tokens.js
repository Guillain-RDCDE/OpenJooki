  var nameDraft = {};
  var tokq = '';   // the Tokens screen's search box
  function normTxt(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  // characters with a known token (grouped by character), plus those that only have a playlist
  function tokenGroups() {
    var groups = {};
    Object.keys(S.db.tokens).forEach(function (tag) {
      var tk = S.db.tokens[tag];
      if (!tk || !isUserChar(tk.starId)) return;
      (groups[tk.starId] = groups[tk.starId] || []).push(tag);
    });
    var ids = Object.keys(groups).sort(function (a, b) { return charInfo(a).order - charInfo(b).order; });
    var linkedOnly = userPlaylists().filter(function (p) { return p.star && !groups[p.star]; }).map(function (p) { return p.star; });
    return { groups: groups, ids: ids, linkedOnly: linkedOnly };
  }
  // the details of one character (or foreign tag): its playlist, its physical tokens and their names
  var TOKENS_PAGE = 'https://guillain-rdcde.github.io/OpenJooki/tokens.html';
  var NEW_PL = 'oj:new';   // the "+ New playlist…" choice of a token's list (never a playlist id)
  // several tokens of one character each have their own card and sheet (`tag`), named by their name or number
  function tokenTitle(sid, tag) {
    var tags = (tokenGroups().groups[sid] || []).sort(), name = (S.db.tokens[tag] || {}).name;
    return name || charName(sid) + (tags.length > 1 && tags.indexOf(tag) >= 0 ? ' ' + (tags.indexOf(tag) + 1) : '');
  }
  // who else starts a playlist, by name; and the tokens that give it up: they follow their character again
  function startersOf(pl, sid, uids) { return (pl.star && pl.star !== sid ? [charName(pl.star)] : []).concat(uids.length ? tokenNames(uids) : []).join(', '); }
  function leave(uids) { uids.forEach(function (u) { send('TOKEN_EDIT', { tagId: u, playlist: false }); }); }
  function charModal(sid, tag1) {
    var foreign = !!foreignUid(sid), own = !!ownUid(sid);
    openModal({
      live: true,
      sig: function () {
        var g = tokenGroups(); var p = playlistOfChar(sid);
        return JSON.stringify([g.groups[sid], p && p.id, p && !!p.resume, S.nfc.tagId, (g.groups[sid] || []).map(function (tag) { var tk = S.db.tokens[tag] || {}; return [tk.image || '', tk.playlist || '', tk.name || '', !!(pls()[tk.playlist] || {}).resume]; })]);
      },
      render: function () {
        var every = (tokenGroups().groups[sid] || []).sort();
        // one token's sheet, the same whether it is its character's only one or not; else the character's:
        // it has several tokens, each managed from its own sheet, or none
        var one = tag1 || (every.length === 1 ? every[0] : null);
        var tags = every.filter(function (x) { return x === one; });
        // a token written anew as one of its own keeps the playlist it had (#65) until it is given another
        var kept = own && !playlistOfChar(sid) ? ownPlaylistOf(tags[0]) : null;
        var p = playlistOfChar(sid) || kept;
        function plOptions(cur) { return userPlaylists().map(function (x) { return h('option', { value: x.id, selected: cur && cur.id === x.id ? 'selected' : null }, x.title || '—'); }); }
        var sel = h('select', { class: 'input', 'aria-label': t('launches') + ' — ' + charName(sid), 'data-char-select': sid, onchange: function (e) {
          var v = e.target.value;
          e.target.blur();
          // a new playlist, born on this token: named in its own sheet, then opened to add music
          if (v === NEW_PL) { e.target.value = p ? p.id : ''; newPlaylistModal(null, sid); return; }
          if (!v) { dropOwnPlaylist(sid); if (p && !kept) send('PLAYLIST_UPDATE', { playlist: { id: p.id, star: false } }); return; }
          var pl = pls()[v]; var other = pl && pl.star && pl.star !== sid ? pl.star : null;
          function link() { dropOwnPlaylist(sid); send('PLAYLIST_UPDATE', { playlist: { id: v, star: sid } }); }
          var users = tokensOfPlaylist(v).filter(function (u) { return S.db.tokens[u].starId !== sid; });
          if (!other && !users.length) { link(); return; }
          // already started by another character or by a token of its own: share it, or take it over. A playlist has
          // one character: only a single token can share another character's, as its own (#65)
          var share = !other || (one && tags.length && !own);
          confirmBox(t('launches'), share ? t('pl_shared', pl.title || '—', startersOf(pl, sid, users)) : t('pl_taken', pl.title || '—', charName(other)),
            share ? t('pl_share') : t('pl_move'), false, share ? t('pl_move') : null).then(function (ok) {
            if (ok === true && share && other) send('TOKEN_EDIT', { tagId: one, playlist: v });
            else if (ok) { if (ok === 'alt') leave(users); link(); }
            charModal(sid, tag1);   // the question replaced the sheet: back to it either way
          });
        } }, h('option', { value: '' }, t('none_dash')), plOptions(p),
          h('option', { value: NEW_PL }, '+ ' + t('new_playlist') + '…'));
        if (p) sel.value = p.id; else sel.value = '';
        function charField(label) {
          return [h('label', { class: 'field', style: one ? 'margin-top:0' : null }, h('span', null, label), sel), p && p.spotify ? resumeSwitch(p, p.id) : null];
        }
        return [
          h('div', { class: 'row', style: 'margin-bottom:8px' }, tokVisual(sid, '', one ? S.nfc.tagId === one : S.nfc.starId === sid),
            h('div', { class: 'grow' }, h('h3', { style: 'margin:0' }, one ? tokenTitle(sid, one) : charName(sid)),
              h('div', { class: 'small muted' }, one && tags.length ? (tokenTitle(sid, one) !== charName(sid) ? charName(sid) : null) : !one && every.length ? t('n_tokens', every.length) : t('no_token')))),
          h('p', { class: 'small muted' }, foreign ? t('foreign_hint') : own ? t('own_hint')
            : sid === 'Jooki.Flat' || sid === 'Jooki.ThankYou' ? t('flat_shared_hint') : t('tokens_intro')),
          // a sticker can be written as a genuine token (docs/tokens.html, Web NFC): it keeps its playlist (library.ops.retag)
          foreign && tags.length ? [h('a', { class: 'btn', 'data-k': 'maketoken', href: TOKENS_PAGE + '?uid=' + tags[0], target: '_blank', rel: 'noopener' }, icon('tag'), t('make_token')),
            h('p', { class: 'small muted' }, t('make_token_tip'))] : null,
          one ? null : charField(t('launches')),
          tags.map(function (tag) {
            var i = every.indexOf(tag);
            var tk = S.db.tokens[tag] || {};
            var live = S.nfc.tagId === tag;
            var key = 'name-' + tag;
            var val = nameDraft[tag] !== undefined ? nameDraft[tag] : (tk.name || '');
            function commit() {
              if (rendering || modalRendering || nameDraft[tag] === undefined) return;
              var v = nameDraft[tag].trim();
              delete nameDraft[tag];
              if (v !== (tk.name || '')) { send('TOKEN_EDIT', { tagId: tag, name: v }); toast(t('saved')); }
            }
            // several tokens of one character: each can start a playlist of its own (#65)
            var mine = own ? null : ownPlaylistOf(tag), plsel = null;
            if (!own && (mine || every.length > 1)) {
              plsel = h('select', { class: 'input', 'aria-label': t('launches') + ' — ' + (tk.name || t('token_n', i + 1)), 'data-tok-select': tag, onchange: function (e) {
                var v = e.target.value; e.target.blur();
                if (v === NEW_PL) { e.target.value = mine ? mine.id : ''; newPlaylistModal(null, null, tag); return; }
                function give() { send('TOKEN_EDIT', { tagId: tag, playlist: v || false }); }
                // already started by another character or token: share it, or take it over
                var pl = pls()[v], other = pl && pl.star && pl.star !== sid ? pl.star : null;
                var users = !pl ? [] : tokensOfPlaylist(v).filter(function (u) { return u !== tag && (pl.star !== sid || S.db.tokens[u].starId !== sid); });
                if (!other && !users.length) { give(); return; }
                confirmBox(t('tok_this'), t('pl_shared', pl.title || '—', startersOf(pl, sid, users)), t('pl_share'), false, t('pl_move')).then(function (ok) {
                  if (ok === 'alt') { leave(users); if (other) send('PLAYLIST_UPDATE', { playlist: { id: v, star: false } }); }
                  if (ok) give();
                  charModal(sid, tag);
                });
              } }, h('option', { value: '' }, t('tok_as_char') + (p ? ' (' + (p.title || '—') + ')' : '')), plOptions(mine),
                h('option', { value: NEW_PL }, '+ ' + t('new_playlist') + '…'));
              plsel.value = mine ? mine.id : '';
            }
            // a token of its own (tag, flat token) is its own character: its name IS the card's title, so the field says so
            var row = h('div', { class: 'physical', 'data-tag': tag },
              h('span', { class: 'badge' + (live ? ' accent' : '') }, live ? t('on_jooki') : own ? t(OWN[ownParts(sid).kind]) : t('token_n', i + 1)),
              h('input', { class: 'input grow', 'data-k': key, value: val, maxlength: '60', placeholder: own ? t('tag_name_ph') : t('token_name_ph'), 'aria-label': own ? t('tag_name_ph') : t('token_n', i + 1),
                oninput: function (e) { nameDraft[tag] = e.target.value; },
                onblur: commit, onkeydown: function (e) { if (e.key === 'Enter') { e.target.blur(); } } }),
              h('button', { class: 'icon-btn', 'aria-label': t('forget'), title: t('forget'), onclick: function () {
                confirmBox(t('forget_q'), t('forget_text'), t('forget'), true).then(function (ok) { if (ok) send('TOKEN_DELETE', { tagId: tag }); });
              } }, icon('x')));
            return [row, plsel ? [h('label', { class: 'field', style: 'margin-top:0' }, h('span', null, t('tok_this')), plsel), mine && mine.spotify ? resumeSwitch(mine, mine.id, 'spresume-own') : null]
              : charField(t('tok_this'))];
          }),
          // a token of its own carries a picture: one of the library, or a photo (taken now, from the gallery or a computer)
          own && tags.length ? h('div', { class: 'picrow' },
            h('button', { class: 'btn primary', 'data-k': 'libpick', onclick: function () { libraryPicker(sid, tags[0]); } }, icon('sparkle'), t('lib_pick')),
            h('label', { class: 'btn', style: 'cursor:pointer' }, icon('camera'), t('photo_btn'),
              h('input', { type: 'file', accept: 'image/*', 'data-k': 'photo', style: 'display:none', onchange: function (e) {
                var f = e.target.files && e.target.files[0]; if (!f) return;
                closeModal(); tokenImageEditor(tags[0], f, sid);
              } }))) : null,
          own && tags.length && (S.db.tokens[tags[0]] || {}).image ? h('button', { class: 'btn ghost', 'data-k': 'photo-remove', style: 'color:var(--danger)',
            onclick: function () { send('TOKEN_EDIT', { tagId: tags[0], image: false }); } }, t('photo_remove')) : null,
          h('div', { class: 'foot' }, h('button', { class: 'btn primary', 'data-k': 'charclose', onclick: closeModal }, t('close')))
        ];
      }
    });
  }
  // what kind of token a character is: a figure, a coloured token, or a token of its own (flat, sticker)
  var TOKEN_KINDS = ['figure', 'colour', 'own'];
  function tokenKind(sid) { return ownParts(sid) || sid === 'Jooki.Flat' || sid === 'Jooki.ThankYou' ? 'own' : /^G2\./.test(sid) ? 'colour' : 'figure'; }
  // the Tokens screen: the visuals only, one card per token, searched by name; the details open on a tap
  function viewTokens() {
    var g = tokenGroups();
    var all = [];
    g.ids.forEach(function (sid) { g.groups[sid].sort().forEach(function (tag) { all.push({ sid: sid, tag: tag }); }); });
    g.linkedOnly.forEach(function (sid) { all.push({ sid: sid, tag: null }); });
    var q = normTxt(tokq.trim());
    function matches(x) {
      if (!q) return true;
      var p = x.tag ? playlistOfToken(x.tag) : playlistOfChar(x.sid);
      var names = [charName(x.sid), p && p.title, x.tag && S.db.tokens[x.tag].name];
      return names.some(function (n) { return n && normTxt(n).indexOf(q) >= 0; });
    }
    var shown = all.filter(matches);
    // under a heading for each kind, unless there is only one
    var kinds = TOKEN_KINDS.filter(function (k) { return shown.some(function (x) { return tokenKind(x.sid) === k; }); });
    // a character with several tokens: one card, two columns wide, with what it starts and its tokens inside;
    // a tap on a token opens the token, anywhere else the character
    function charCard(sid) {
      var p = playlistOfChar(sid);
      return h('div', { class: 'charopt wholechar', 'data-group': sid, onclick: function () { charModal(sid); } },
        h('button', { class: 'charhead', 'data-k': 'char-' + sid }, tokVisual(sid, 'sm'), h('div', { class: 'grow' },
          h('div', { class: 'title' }, charName(sid)), h('div', { class: 'sub' }, p ? p.title || '—' : t('none_dash')))),
        h('div', { class: 'chartokens' }, shown.filter(function (x) { return x.sid === sid; }).map(tile)));
    }
    function tile(x) {
      var sid = x.sid, tag = x.tag, p = tag ? playlistOfToken(tag) : playlistOfChar(sid);
      return h('button', { class: 'charopt' + (tag ? '' : ' nojeton'), 'data-char': sid, 'data-uid': tag, onclick: function (e) { e.stopPropagation(); charModal(sid, tag); } },
        tokVisual(sid, tag && g.groups[sid].length > 1 ? 'sm' : '', !!tag && S.nfc.tagId === tag),
        h('div', { class: 'title' }, tag ? tokenTitle(sid, tag) : charName(sid)),
        h('div', { class: 'sub' }, p ? (p.title || '—') : t('none_dash')));
    }
    return [
      all.length ? h('div', { class: 'search' }, icon('search'), h('input', { class: 'input', 'data-k': 'tokq', placeholder: t('tok_search_ph'), value: tokq,
        oninput: function (e) { tokq = e.target.value; render(); } })) : null,
      !all.length ? h('div', { class: 'card empty' }, h('div', { class: 'big' }, '🐉'), t('no_tokens'))
        : !shown.length ? h('div', { class: 'card empty' }, t('tok_no_match'))
        : kinds.map(function (k) {
          var last = null;
          return [all.some(function (x) { return tokenKind(x.sid) !== k; }) ? h('h3', { class: 'kindhead', 'data-kind': k }, t('tk_' + k)) : null,
            h('div', { class: 'chargrid' }, shown.filter(function (x) { return tokenKind(x.sid) === k; }).map(function (x) {
              var first = x.sid !== last; last = x.sid;
              return !x.tag || g.groups[x.sid].length < 2 ? tile(x) : first ? charCard(x.sid) : null;
            }))];
        }),
      h('p', { class: 'small muted', style: 'text-align:center' }, t('tokens_hint')),
      g.ids.some(foreignUid) ? h('p', { class: 'small muted', style: 'text-align:center' }, t('foreign_hint')) : null,
      ownTokens().length ? h('div', { class: 'actions', style: 'justify-content:center' }, h('a', { class: 'btn', href: '#/tokens/labels', 'data-k': 'labels' }, icon('tag'), t('labels_btn'))) : null
    ];
  }
  // the tokens of their own (flat tokens, NFC stickers), each with its name, picture and playlist: what a label shows
  function ownTokens() {
    return Object.keys(S.db.tokens).filter(function (uid) { return ownParts((S.db.tokens[uid] || {}).starId); })
      .map(function (uid) { var sid = S.db.tokens[uid].starId; return { uid: uid, sid: sid, name: charName(sid), pl: playlistOfToken(uid) }; })
      .sort(function (a, b) { return collator().compare(a.name, b.name); });
  }
  // Labels for the books: one round label per token of its own, to print, cut out and stick on the
  // book over its NFC sticker. The size is kept on this phone (oj.label); the page prints itself.
  var LABEL_MM = [25, 30, 40];
  function viewLabels() {
    var mm = Number(lsGet('oj.label')); if (LABEL_MM.indexOf(mm) < 0) mm = 30;
    var list = ownTokens();
    return [
      h('div', { class: 'card noprint gpad', style: 'margin-bottom:12px' },
        h('p', { class: 'small muted', style: 'margin:0 0 10px' }, t('labels_help')),
        h('div', { class: 'row', style: 'flex-wrap:wrap' }, h('span', { style: 'flex:1 0 auto' }, t('labels_size')), h('div', { class: 'tabs', style: 'margin:0' }, LABEL_MM.map(function (v) {
          return h('button', { class: v === mm ? 'on' : '', 'data-k': 'label' + v, onclick: function () { lsSet('oj.label', String(v)); render(); } }, v + ' mm'); }))),
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', 'data-k': 'print', onclick: function () { window.print(); } }, t('print')))),
      list.length ? h('div', { class: 'labels', 'data-k': 'labelsheet', style: '--mm:' + mm + 'mm' }, list.map(function (x) {
        return h('div', { class: 'label', 'data-tag': x.uid }, tokVisual(x.sid, ''), h('div', { class: 'ln' }, x.name), x.pl ? h('div', { class: 'lp' }, x.pl.title || '') : null);
      })) : h('div', { class: 'card empty' }, t('labels_none'))
    ];
  }

