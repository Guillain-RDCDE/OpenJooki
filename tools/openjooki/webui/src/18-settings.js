  /* ---------------- settings: a short page; each topic opens on a page of its own (#/settings/<topic>) */
  // A row: icon tile, label (+ a small line), then a value and a chevron, or a switch, or `right`
  // (the row's own right-hand node(s)). `tag: 'label'` wraps a control, `col` stacks label and right.
  function sRow(o) {
    var right = [];
    if (o.value !== undefined && o.value !== null && o.value !== '') right.push(h('span', { class: 'val' + (o.vcls ? ' ' + o.vcls : '') }, o.value));
    if (o.sw) right.push(h('input', { type: 'checkbox', role: 'switch', class: 'sw', checked: !!o.on, disabled: o.disabled ? 'disabled' : null, 'data-k': o.k, 'aria-label': o.label, onchange: o.onchange }));
    if (o.check) right.push(h('span', { class: 'tick' }, icon('check')));
    if (o.href || (o.onclick && !o.nochev)) right.push(h('span', { class: 'chev' }, icon('chev')));
    if (o.right) right.push(o.right);
    var inner = [o.icon ? h('span', { class: 'ico' }, icon(o.icon)) : null,
      h('span', { class: 'lbl' }, h('span', { class: 'l1' }, o.label), o.sub ? h('span', { class: 'l2' }, o.sub) : null), right];
    var cls = 'srow' + (o.icon ? '' : ' noico') + (o.danger ? ' danger' : '') + (o.col ? ' col' : '') + (o.right && o.right.tagName === 'SELECT' ? ' control' : '');
    if (o.sw || o.tag === 'label') return h('label', { class: cls }, inner);
    if (o.href) return h('a', { class: cls, href: o.href, 'data-k': o.k }, inner);
    if (o.onclick) return h('button', { class: cls, type: 'button', 'data-k': o.k, lang: o.lang || null, disabled: o.disabled ? 'disabled' : null, onclick: o.onclick }, inner);
    return h('div', { class: cls, 'data-k': o.k }, inner);
  }
  function sGroup(title, rows, foot, k) {
    return [title ? h('div', { class: 'gtitle' }, title) : null, h('div', { class: 'group', 'data-k': k }, rows),
      foot ? h('div', { class: 'gfoot' }, foot) : null];
  }
  function stat(ic, label, value, sub, subCls, meter, meterCls, k) {
    return h('div', { class: 'stat', 'data-k': k },
      h('div', { class: 'k' }, icon(ic), h('span', { class: 'ellipsis' }, label)),
      h('div', { class: 'v ellipsis' }, value),
      sub ? h('div', { class: 's ellipsis' + (subCls ? ' ' + subCls : '') }, sub) : null,
      meter !== null && meter !== undefined ? h('div', { class: 'minibar' }, h('i', { class: meterCls || '', style: 'width:' + Math.max(0, Math.min(100, meter)) + '%' })) : null);
  }
  // the topic pages (#/settings/<topic>): the key of each one's title, and what draws it
  var SUBS = { sound: { title: 's_sound', page: soundPage }, play: { title: 's_play', page: playPage }, buttons: { title: 's_buttons', page: buttonsPage }, advanced: { title: 's_advanced', page: advPage }, bluetooth: { title: 's_bt', page: btPage }, night: { title: 'night_mode', page: nightPage }, airplane: { title: 'air_title', page: airPage },
               wifi: { title: 'wifi', page: wifiPage }, update: { title: 's_update', page: updateCard }, language: { title: 'language', page: langPage },
               parent: { title: 'parent_label', page: parentPage }, home: { title: 's_home', page: homePage, up: 'advanced' }, addr: { title: 's_addr', page: addrPage, up: 'advanced' }, maintenance: { title: 's_maint', page: maintPage, up: 'advanced' }, chip: { title: 's_chip', page: chipPage, up: 'advanced' },
               theme: { title: 's_theme', page: themePage }, lights: { title: 's_lights', page: lightsPage }, mp3: { title: 's_mp3', page: mp3Page, up: 'play' }, spotify: { title: 's_sp', page: spPage }, webdav: { title: 's_wd', page: wdPage } };
  var shownSub = null; // the topic page on screen: it fades in once, not at each rebuild
  function settingsPage(sub) {
    var body = SUBS[sub] ? SUBS[sub].page() : null;
    var enter = sub !== shownSub;
    shownSub = body ? sub : null;
    return body ? h('div', { class: 'settings sub' + (enter ? ' enter' : '') }, body) : viewSettings();
  }
  // Present only when the core advertises the settings-volume audition API.
  function volumeTestControl(target, disabled) {
    var v = S.audio.volume_test;
    if (!v || typeof v !== 'object') return null;
    var here = v.active && v.target === target;
    return h('div', { class: 'row', style: 'width:100%;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'pillbtn', 'data-k': 'testvol-' + target,
        'aria-label': t('volume_test') + ': ' + t(target === 'kids' ? 'toy_safe_maxvol' : 'night_maxvol'),
        disabled: disabled || !online || v.active ? 'disabled' : null,
        onclick: function () { send('OJ_VOLUME_TEST', { target: target }); } }, t(here ? 'volume_testing' : 'volume_test')),
      h('span', { class: 'small muted grow', role: 'status', 'aria-live': 'polite' },
        here && typeof v.percent === 'number' ? t('volume_test_level', v.percent)
          : t(target === 'kids' && disabled ? 'volume_test_kids_off' : 'volume_test_help')));
  }
  // the topics behind the short page
  function soundPage() {
    var d = S.device, cfg = S.audio.config;
    return sGroup(null, [
        // kids mode is the factory's fixed limit on today's firmware: the way to one's own is said here (#10)
        sRow({ icon: 'vol', label: t('toy_safe'), sub: d.volume_api === 2 ? null : t('toy_safe_sub'), sw: true, on: d.toy_safe, k: 'toysafe', onchange: function (e) { send('SET_TOY_SAFE', { enable: e.target.checked }); } }),
        // kids mode off: a ceiling between kids mode and full volume, the knob stops there (#10)
        !d.toy_safe && typeof cfg.max_volume === 'number' ? sRow({ col: true, label: t('max_volume'), sub: t('max_volume_help'),
          right: h('div', { class: 'row', style: 'width:100%' },
            h('input', { class: 'range grow', type: 'range', min: '10', max: '100', step: '5', value: String(cfg.max_volume), 'aria-label': t('max_volume'), 'data-k': 'maxvolume',
              oninput: function (e) { e.target.nextSibling.textContent = e.target.value + ' %'; },
              onchange: function (e) { send('SET_CFG', { max_volume: Number(e.target.value) }); } }), h('output', null, cfg.max_volume + ' %')) }) : null,
        typeof cfg.toy_safe_maxvol === 'number' && d.volume_api === 2 ? sRow({ col: true, label: t('toy_safe_maxvol'), sub: t('toy_safe_maxvol_help'),
          right: h('div', { style: 'width:100%' }, h('div', { class: 'row' },
            h('input', { class: 'range grow', type: 'range', min: '0', max: '100', step: '1', value: String(cfg.toy_safe_maxvol), disabled: !d.toy_safe ? 'disabled' : null, 'aria-label': t('toy_safe_maxvol'), 'data-k': 'toysafemax',
              oninput: function (e) { e.target.nextSibling.textContent = e.target.value + ' %'; },
              onchange: function (e) { send('SET_CFG', { toy_safe_maxvol: Number(e.target.value) }); } }), h('output', null, cfg.toy_safe_maxvol + ' %')), volumeTestControl('kids', !d.toy_safe)) }) : null,
        // wired headphones through the USB-C port: what the Jooki sees, to try an adapter
        // on the charger the detection sees the charger, not headphones added after it: the parent chooses
        d.core && S.power.connected ? sRow({ icon: 'vol', label: t('hp_force'), sub: t('hp_force_sub'), sw: true, on: !!cfg.headphones_en, k: 'hpforce', onchange: function (e) { send('OJ_HEADPHONES', { on: e.target.checked }); } })
          : d.core ? sRow({ icon: 'vol', label: t('hp_wired'), sub: t('hp_wired_sub'), value: t(cfg.headphones_en ? 'hp_yes' : 'hp_no'), vcls: cfg.headphones_en ? 'good' : '', k: 'hprow' }) : null,
        // louder wired headphones (#10): +6 dB on the sound chip, only while kids mode is off
        d.core && typeof cfg.hp_boost === 'boolean' ? sRow({ icon: 'vol', label: t('hp_boost'), sub: t(d.toy_safe ? 'hp_boost_kids' : 'hp_boost_sub'), sw: true, on: cfg.hp_boost, k: 'hpboost', onchange: function (e) { send('SET_CFG', { hp_boost: e.target.checked }); } }) : null
    ]);
  }
  function playPage() {
    var d = S.device, cfg = S.audio.config;
    return sGroup(null, [
        sRow({ icon: 'shuffle', label: t('shuffle'), sub: t('modes_sub'), sw: true, on: cfg.shuffle_mode, k: 'shuffle', onchange: function (e) { send('SET_CFG', { shuffle_mode: e.target.checked }); } }),
        sRow({ icon: 'play', label: t('random_start'), sub: t('random_start_help'), sw: true, on: cfg.random_start, k: 'randomstart', onchange: function (e) { send('SET_CFG', { random_start: e.target.checked }); } }),
        sRow({ icon: 'repeat', label: t('repeat'), sub: t('modes_sub'), sw: true, on: cfg.repeat_mode === 1 || cfg.repeat_mode === true, k: 'repeat', onchange: function (e) { send('SET_CFG', { repeat_mode: e.target.checked ? 1 : 0 }); } }),
        typeof cfg.continue_on_token_removal === 'boolean' ? sRow({ icon: 'tag', label: t('continue_token'), sub: t('continue_token_sub'), sw: true, on: cfg.continue_on_token_removal, k: 'continuetoken', onchange: function (e) { send('SET_CFG', { continue_on_token_removal: e.target.checked }); } }) : null,
        // switch off once the token is taken off and nothing plays (#52)
        typeof cfg.off_on_token_removal === 'boolean' ? sRow({ icon: 'power', label: t('off_token'), sub: t(cfg.continue_on_token_removal === true ? 'off_token_both' : 'off_token_sub'), sw: true, on: cfg.off_on_token_removal, k: 'offtoken', onchange: function (e) { send('SET_CFG', { off_on_token_removal: e.target.checked }); } }) : null,
        // and how long after, once it is on (#52)
        cfg.off_on_token_removal === true ? sRow({ tag: 'label', icon: 'power', label: t('party_len'),
          right: h('select', { class: 'input mini', 'data-k': 'offtokenlen', onchange: function (e) { e.target.blur(); send('SET_CFG', { off_token_s: Number(e.target.value) }); } },
            [15, 60, 300, 900, 1800].map(function (v) { return h('option', { value: v, selected: v === (cfg.off_token_s || 15) ? 'selected' : null }, partyLen(v)); })) }) : null,
        canConvert() ? sRow({ icon: 'note', label: t('s_mp3'), sub: t('s_mp3_sub'), value: mp3Kbps() + ' kbps', href: '#/settings/mp3', k: 'mp3nav' }) : null,
        // the Jooki as a UPnP / DLNA player (#29): apps on the home network can send it music
        d.core && typeof cfg.upnp === 'boolean' ? sRow({ icon: 'note', label: t('s_upnp'), sub: t('s_upnp_sub'), sw: true, on: cfg.upnp, k: 'upnp', onchange: function (e) { send('SET_CFG', { upnp: e.target.checked }); } }) : null
    ]);
  }
  function buttonsPage() {
    var d = S.device, cfg = S.audio.config;
    return sGroup(null, [
        // the heart's short press on the Jooki (held 2 s it still switches off)
        d.core ? sRow({ tag: 'label', icon: 'heart', label: t('heart_press'), sub: t((cfg.heart_press && cfg.heart_press !== 'none') || cfg.heart_double_party ? 'heart_press_sub5' : 'heart_press_sub') + '. ' + t('heart_shutdown_help'),
          right: h('select', { class: 'input mini', 'data-k': 'heartpress', onchange: function (e) { e.target.blur(); send('SET_CFG', { heart_press: e.target.value }); } },
            ['none', 'next', 'pause'].concat(typeof cfg.party_s === 'number' ? ['party'] : []).map(function (v) { return h('option', { value: v, selected: (cfg.heart_press || 'none') === v ? 'selected' : null }, t('heart_' + v)); })) }) : null,
        // two quick presses on the heart: the Christmas tree, whatever the short press does (#54)
        typeof cfg.heart_double_party === 'boolean' ? sRow({ icon: 'sparkle', label: t('heart_double'), sub: t('heart_double_sub'), sw: true, on: cfg.heart_double_party, k: 'heartdouble',
          onchange: function (e) { send('SET_CFG', { heart_double_party: e.target.checked }); } }) : null,
        // the track knob: change the song (as the original Jooki), wind it too when held halfway, or only wind it
        d.core ? sRow({ tag: 'label', icon: 'knob', label: t('knob_mode'), sub: t('knob_mode_sub'),
          right: h('select', { class: 'input mini', 'data-k': 'knobmode', onchange: function (e) { e.target.blur(); send('SET_CFG', { knob_mode: e.target.value }); } },
            ['song', 'both', 'wind'].map(function (v) { return h('option', { value: v, selected: (cfg.knob_mode === 'start' ? 'song' : cfg.knob_mode || 'song') === v ? 'selected' : null }, t('knob_' + v)); })) }) : null,
        // and held left, back to the start (#40): its own switch, off with 'wind' (there the hold winds)
        d.core && typeof cfg.knob_restart === 'boolean' ? sRow({ icon: 'knob', label: t('knob_restart'), sub: t(cfg.knob_mode === 'wind' ? 'knob_restart_wind' : 'knob_restart_sub'), sw: true,
          on: cfg.knob_restart && cfg.knob_mode !== 'wind', disabled: cfg.knob_mode === 'wind', k: 'knobrestart', onchange: function (e) { send('SET_CFG', { knob_restart: e.target.checked }); } }) : null
    ]);
  }
  function advPage() {
    var m = obj(S.maintenance);
    return sGroup(null, [
        sRow({ icon: 'home', label: t('s_home'), sub: t('s_home_sub'), value: m.mqtt_lan ? t('s_on') : t('s_off'), href: '#/settings/home', k: 'homenav' }),
        Array.isArray(m.web_names) ? sRow({ icon: 'globe', label: t('s_addr'), sub: t('s_addr_sub'), value: m.web_names.join(', ') || t('s_none'), href: '#/settings/addr', k: 'addrnav' }) : null,
        sRow({ icon: 'wrench', label: t('s_maint'), sub: t('s_maint_sub'), value: m.ssh ? t('s_open') : t('s_closed'), href: '#/settings/maintenance', k: 'maintnav' }),
        // the Wi-Fi chip firmware on trial, for homes with several access points of one name (docs/32)
        m.chip_trial ? sRow({ icon: 'wifi', label: t('s_chip'), sub: t('s_chip_sub'), href: '#/settings/chip', k: 'chipnav' }) : null
    ]);
  }
  // Other names for this page (#45): the owner's own DNS names, which the Jooki's web server
  // refuses unless they are listed here. One per line; checked here and again on the Jooki.
  function addrPage() {
    var m = obj(S.maintenance);
    if (!Array.isArray(m.web_names)) return null;
    if (ui.addr === undefined) ui.addr = m.web_names.join('\n');
    function save() {
      var names = ui.addr.split(/[\s,]+/).map(function (v) { return v.toLowerCase().replace(/^\w+:\/\//, '').replace(/[\/:].*$/, '').replace(/\.$/, ''); })
        .filter(function (v) { return v; });
      var bad = ui.addrBad = names.length > 5 || names.some(function (v) { return v.length > 253 || /^[\d.]+$/.test(v) || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(v); });
      if (!bad && send('OJ_WEB_NAMES', { names: names })) { ui.addr = names.join('\n'); toast(t('saved')); }
      render();
    }
    return sGroup(null, [h('div', { class: 'gpad' },
      h('textarea', { class: 'input', rows: '3', 'data-k': 'addr', spellcheck: 'false', autocapitalize: 'none', autocomplete: 'off', 'aria-label': t('s_addr'), placeholder: 'jooki.example.com',
        oninput: function (e) { ui.addr = e.target.value; } }, ui.addr),
      ui.addrBad ? h('p', { class: 'small accent-text' }, t('addr_bad')) : null,
      h('button', { class: 'btn primary', 'data-k': 'addrsave', style: 'margin-top:8px', onclick: save }, t('save')))], t('addr_help'));
  }
  function sect(title, rows) { return h('section', null, sGroup(title, rows)); }
  function viewSettings() {
    var d = S.device, pw = S.power, w = S.wifi, cfg = S.audio.config, m = obj(S.maintenance), b = obj(S.bluetooth), c = S.bedtime.cfg;
    var lvl = pw.level && typeof pw.level === 'object' ? Number(pw.level.p) : NaN;
    var known = !(isNaN(lvl) || (lvl === 0 && pw.level && !pw.level.mv)), pct = known ? Math.round(lvl / 10) : null;
    var du = obj(d.diskUsage);
    var total = Number(du.total) * 1024, used = Number(du.used) * 1024, free = Number(du.available) * 1024;
    var avail = upd.state === 'checked' && updateAvailable();
    var name = (d.hostname || '—').replace(/\.local$/, '');
    var con = obj(b.connected);
    var hero = h('div', { class: 'hero' },
      h('div', { class: 'row' }, h('div', { class: 'avatar', 'aria-hidden': 'true' }, 'J'),
        h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'hname ellipsis' }, name),
          h('div', { class: 'hsub ellipsis' }, h('i', { class: 'dot' + (online ? ' on' : '') }), (online ? t('connected') : t('offline')) + (w.ssid ? ' · ' + w.ssid : ''))),
        d.core ? h('button', { class: 'pillbtn', 'data-k': 'rename', onclick: nameModal }, t('rename')) : null),
      h('div', { class: 'stats' },
        stat('bat', t('battery'), known ? pct + ' %' : '—', pw.charging ? t('charging') : pw.connected ? t('plugged') : null, null, known ? pct : null, pct !== null && pct < 20 ? 'low' : 'ok'),
        stat('disk', t('storage'), total ? fmtBytes(free) : '—', total ? t('s_storage_free') : null, null, total ? used / total * 100 : null),
        stat('tag', t('version'), d.openjooki || '—', avail ? t('s_avail', upd.latest) : upd.state === 'checked' ? t('s_uptodate') : null, avail ? 'accent-text' : 'ok-text', null, null, 'version')));
    return h('div', { class: 'settings home' }, hero,
      avail ? sGroup(null, [sRow({ icon: 'up', label: t('upd_banner', upd.latest), value: t('upd_see'), vcls: 'acc', href: '#/settings/update', k: 'updrow' })]) : null,
      sect(t('s_listen'), [
        sRow({ icon: 'vol', label: t('s_sound'), href: '#/settings/sound', k: 'soundnav' }),
        sRow({ icon: 'play', label: t('s_play'), href: '#/settings/play', k: 'playnav' }),
        sRow({ icon: 'heart', label: t('s_buttons'), href: '#/settings/buttons', k: 'buttonsnav' })
      ]),
      c.start !== undefined || d.airplane !== undefined || typeof cfg.lights_off === 'boolean' ? sect(t('s_night_trip'), [
        c.start !== undefined ? sRow({ icon: 'moon', label: t('night_mode'), value: c.enabled ? hm(c.start) + ' – ' + hm(c.stop) : t('s_off'), href: '#/settings/night', k: 'nightrow' }) : null,
        typeof cfg.lights_off === 'boolean' ? sRow({ icon: 'moon', label: t('lights_off'), sw: true, on: cfg.lights_off, k: 'lightsoff',
          onchange: function (e) { send('SET_CFG', { lights_off: e.target.checked }); } }) : null,
        d.airplane !== undefined ? sRow({ icon: 'plane', label: t('air_title'), value: t('s_off'), href: '#/settings/airplane', k: 'airrow' }) : null
      ]) : null,
      // the lights (#54): the Christmas tree at a tap, and the parents' choices behind it
      d.core ? sect(t('s_lights'), [partyRow(),
        typeof cfg.party_s === 'number' ? sRow({ icon: 'sparkle', label: t('s_lights_set'), sub: t('s_lights_set_sub'), href: '#/settings/lights', k: 'lightsnav' }) : null]) : null,
      sect(t('s_links'), [
        sRow({ icon: 'wifi', label: t('wifi'), value: w.ssid || '—', href: '#/settings/wifi', k: 'wifinav' }),
        typeof b.state === 'number' ? sRow({ icon: 'bt', label: t('s_bt'), value: con.mac ? (con.name || t('bt_unnamed')) : t('s_none'), href: '#/settings/bluetooth', k: 'btrow' }) : null,
        spOn() ? sRow({ icon: 'note', label: t('s_sp'), value: t(spGuest() ? 'sp_guest_v' : spSaved() ? 'sp_set' : 'sp_unset'), href: '#/settings/spotify', k: 'sprow' }) : null,
        wdOn() ? sRow({ icon: 'globe', label: t('s_wd'), value: obj(S.webdav).connected ? wdHost(obj(S.webdav).url) + (arr(obj(S.webdav).servers).length > 1 ? ' +' + (arr(obj(S.webdav).servers).length - 1) : '') : t('s_none'), href: '#/settings/webdav', k: 'wdrow' }) : null
      ]),
      sect(t('s_general'), [
        sRow({ icon: 'up', label: t('s_update'), value: avail ? t('s_avail', upd.latest) : upd.state === 'checked' ? t('s_uptodate') : '', vcls: avail ? 'acc' : 'good', href: '#/settings/update', k: 'updnav' }),
        sRow({ icon: 'globe', label: t('language'), value: (LANGS.filter(function (l) { return l[0] === lang; })[0] || ['', ''])[1], href: '#/settings/language', k: 'langnav' }),
        sRow({ icon: 'contrast', label: t('s_theme'), value: t('s_theme_' + theme), href: '#/settings/theme', k: 'themenav' }),
        typeof m.parent === 'boolean' ? sRow({ icon: 'lock', label: t('parent_label'), value: m.parent ? t('s_on') : t('s_off'), href: '#/settings/parent', k: 'parentnav' }) : null,
        typeof m.ssh === 'boolean' ? sRow({ icon: 'wrench', label: t('s_advanced'), href: '#/settings/advanced', k: 'advancednav' }) : null
      ]),
      sect(null, [sRow({ icon: 'power', label: t('power_off'), danger: true, nochev: true, k: 'poweroff', onclick: function () {
        confirmBox(t('power_off_q'), t('power_off_text'), t('power_off'), true).then(function (ok) {
          if (!ok) return;
          send('SHUTDOWN', { src: 'from-web' }); toast(t('power_off_done'));
        });
      } })]),
      h('div', { class: 'verline', 'data-k': 'verline' }, 'OpenJooki ' + (d.openjooki || '—') + ' · ' + t('web_page') + ' ' + VERSION + (d.firmware ? ' · ' + d.firmware : '')));
  }
  // The Christmas tree: a tap starts it, a tap stops it (#54). Open to the children, like the heart.
  function partyRow() {
    var on = !!S.device.party, secs = S.audio.config.party_s;
    return sRow({ icon: 'sparkle', label: t(on ? 'party_stop' : 's_party'), sub: on ? null : t('s_party_sub', partyLen(typeof secs === 'number' ? secs : 5)), nochev: true, k: 'party', onclick: function () {
      if (send('OJ_PARTY', {}) !== false && !on) toast(t('s_party_done'));
    } });
  }
  var PARTY_LENS = [5, 30, 60, 300, 900, 0];
  function partyLen(s) { return !s ? t('party_always') : s < 60 ? t('n_sec', s) : t('n_min', s / 60); }
  // the everyday lights in the parents' colours; the warnings keep theirs (services.device.lights)
  var LIGHT_KEYS = [['ring', '#ffffff'], ['dots', '#ffffff'], ['token', '#0d33ff'], ['start', '#ffffff'], ['off', '#ff0000']];
  function colourPick(cur, k, label, onch) {
    return h('input', { type: 'color', class: 'cpick', value: cur, 'data-k': k, 'aria-label': label, onchange: function (e) { onch(e.target.value); } });
  }
  function lightsPage() {
    var cfg = S.audio.config, cols = obj(cfg.colours), secs = typeof cfg.party_s === 'number' ? cfg.party_s : 5;
    if (PARTY_LENS.indexOf(secs) < 0) PARTY_LENS.splice(PARTY_LENS.length - 1, 0, secs);
    return [sGroup(t('s_party'), [
        partyRow(),
        sRow({ tag: 'label', icon: 'sparkle', label: t('party_len'),
          right: h('select', { class: 'input mini', 'data-k': 'partylen', onchange: function (e) { e.target.blur(); send('SET_CFG', { party_s: Number(e.target.value) }); } },
            PARTY_LENS.map(function (v) { return h('option', { value: v, selected: v === secs ? 'selected' : null }, partyLen(v)); })) }),
        sRow({ icon: 'heart', label: t('party_heart'), value: cfg.heart_press === 'party' || cfg.heart_double_party ? t('s_on') : t('s_off'), href: '#/settings/buttons', k: 'partyheart' })
      ], t('party_foot')),
      sGroup(t('colours'), LIGHT_KEYS.map(function (kd) {
        var k = kd[0], mine = cols[k];
        return sRow({ label: t('col_' + k), sub: mine ? null : t('col_usual'), k: 'colrow-' + k,
          right: [mine ? h('button', { type: 'button', class: 'btn ghost mini', 'data-k': 'colreset-' + k, onclick: function () { var c = {}; c[k] = false; send('SET_CFG', { colours: c }); } }, t('col_back')) : null,
            colourPick(mine || kd[1], 'col-' + k, t('col_' + k), function (v) { var c = {}; c[k] = v; send('SET_CFG', { colours: c }); })] });
      }), t('colours_foot'))];
  }
  function langPage() {
    return sGroup(null, LANGS.map(function (l) {
      return sRow({ label: l[1], lang: l[0], check: lang === l[0], nochev: true, k: 'lang-' + l[0], onclick: function () { setLang(l[0]); } });
    }), t('s_lang_foot'));
  }
  // the MP3 quality for FLAC / WAV sent to the Jooki, kept on this phone or computer
  function mp3Page() {
    return sGroup(null, MP3_RATES.map(function (v) {
      return sRow({ label: t('s_mp3_' + v), check: mp3Kbps() === v, nochev: true, k: 'mp3-' + v, onclick: function () { lsSet('oj.mp3', String(v)); render(); } });
    }), t('s_mp3_foot'));
  }
  function themePage() {
    return sGroup(null, THEMES.map(function (v) {
      return sRow({ label: t('s_theme_' + v), check: theme === v, nochev: true, k: 'theme-' + v, onclick: function () { setTheme(v); } });
    }), t('s_theme_foot'));
  }
  // Spotify (guide/use.md#spotify): the Jooki's own account, the one it logs back into at every start. Spotify only keeps
  // the first account that sets the Jooki up; another one plays until the next restart, then tokens play on
  // the Jooki's own again. Only on a core that reads the account (state.spotify.saved).
  function spOn() { return obj(S.spotify).saved !== undefined; }
  function spSaved() { var s = obj(S.spotify).saved; return typeof s === 'string' && s ? s : null; }
  function spGuest() { var u = obj(S.spotify).username; return !!(spSaved() && typeof u === 'string' && u && u !== spSaved()); }
  function spPage() {
    if (!spOn()) return null;
    var saved = spSaved(), guest = spGuest(), key = guest ? 'sp_guest' : saved ? 'sp_own' : 'sp_none';
    var rows = [];
    if (saved) rows.push(sRow({ label: t('sp_acc_own'), value: saved, vcls: 'mono', k: 'spsaved' }));
    if (guest) rows.push(sRow({ label: t('sp_acc_now'), value: S.spotify.username, vcls: 'mono', k: 'spnow' }));
    return [h('div', { class: 'statuscard', 'data-k': 'spcard' }, h('div', { class: 'bigico' + (guest ? ' orange' : saved ? ' green' : ' muted') }, icon('note')),
        h('b', { 'data-k': 'spstate' }, t(key + '_t')), h('p', null, t(key))),
      rows.length ? sGroup(null, rows, t('sp_acc_help')) : null,
      saved ? h('button', { class: 'btn block' + (guest ? ' primary' : ''), 'data-k': 'spchange', onclick: function () {
        confirmBox(t('sp_change_q'), t('sp_change_text'), t('sp_change_btn'), true).then(function (ok) {
          if (ok && send('OJ_SPOTIFY_FORGET', {}) !== false) toast(t('sp_change_done'));
        });
      } }, t('sp_change')) : null,
      h('p', { class: 'gfoot' }, t('sp_why'))];
  }
  // WebDAV / Nextcloud music servers (#61), only on a core that offers it (state.webdav). Connect one
  // (address + login), browse the folders, add a whole folder to a playlist. The core fetches each song
  // itself WITH the login, through the relay; the page lists and never sees the password again.
  // Several servers: state.webdav.servers, the one being browsed is state.webdav.url; ui.wdNew = the
  // form is open for one more.
  function wdOn() { return S.webdav !== undefined; }
  function wdHost(u) { return String(u || '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''); }
  function wdDec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function wdName(u) { var p = String(u || '').replace(/\/+$/, ''); return wdDec(p.replace(/^.*\//, '')) || t('wd_root'); }
  function wdParent(u, root) {
    var p = String(u || root).replace(/\/+$/, ''), up = p.replace(/\/[^/]*$/, '') + '/';
    return up.length < root.length ? root : up;
  }
  function wdConnectForm(w) {
    if (ui.wdUrl === undefined) { ui.wdUrl = ui.wdUser = ui.wdPass = ''; }
    function field(k, type, ph, extra) {
      return h('label', { class: 'srow col' }, h('span', { class: 'lbl' }, h('span', { class: 'l1' }, t('wd_' + k))),
        h('input', Object.assign({ class: 'input', type: type, 'data-k': 'wd' + k, autocomplete: 'off', value: ui['wd' + k.charAt(0).toUpperCase() + k.slice(1)] || '', placeholder: ph || null,
          oninput: function (e) { ui['wd' + k.charAt(0).toUpperCase() + k.slice(1)] = e.target.value; } }, extra || {})));
    }
    function connect() {
      var url = (ui.wdUrl || '').trim(), user = (ui.wdUser || '').trim();
      if (!/^https?:\/\/\S+$/.test(url) || !user || !ui.wdPass) { toast(t('wd_bad')); return; }
      if (send('OJ_WEBDAV_CONNECT', { url: url, user: user, password: ui.wdPass }) !== false) { ui.wdPass = ''; ui.wdNew = false; toast(t('wd_connecting')); }
    }
    return [h('p', { class: 'gfoot', style: 'margin:0 16px 14px' }, t('wd_intro')),
      sGroup(null, [
        field('url', 'url', 'https://cloud.example.com/remote.php/dav/files/me/Music', { inputmode: 'url', spellcheck: 'false', autocapitalize: 'none' }),
        field('user', 'text', null, { spellcheck: 'false', autocapitalize: 'none' }),
        field('pass', 'password')
      ], t('wd_pass_help')),
      h('button', { class: 'btn block primary', 'data-k': 'wdconnect', onclick: connect }, t('wd_connect')),
      ui.wdNew ? h('button', { class: 'btn block', 'data-k': 'wdcancel', onclick: function () { ui.wdNew = false; render(); } }, t('cancel')) : null,
      h('p', { class: 'gfoot' }, t('wd_why'))];
  }
  function wdPage() {
    if (!wdOn()) return null;
    var w = obj(S.webdav), list = arr(w.servers);
    if ((!w.connected && !w.url) || ui.wdNew) return wdConnectForm(w);
    var b = obj(w.browse), atRoot = !b.url || b.url === w.url, here = wdName(b.url || w.url);
    var folders = arr(b.folders), files = arr(b.files), rows = [];
    if (!atRoot) rows.push(sRow({ icon: 'up', label: t('wd_up'), nochev: true, k: 'wdup', disabled: b.pending ? 'disabled' : null,
      onclick: function () { send('OJ_WEBDAV_LIST', { url: wdParent(b.url, w.url) }); } }));
    folders.forEach(function (f) {
      rows.push(sRow({ icon: 'list', label: f.name, k: 'wdf-' + f.url, disabled: b.pending ? 'disabled' : null,
        onclick: function () { send('OJ_WEBDAV_LIST', { url: f.url }); } }));
    });
    files.forEach(function (f) { rows.push(sRow({ icon: 'note', label: f.name, value: f.size ? fmtBytes(f.size) : null, k: 'wdfile-' + f.url })); });
    return [
      h('div', { class: 'statuscard', 'data-k': 'wdcard' }, h('div', { class: 'bigico green' }, icon('globe')),
        h('b', { 'data-k': 'wdstate' }, t('wd_connected')), h('p', null, wdHost(w.url) + (w.user ? ' · ' + w.user : ''))),
      // several servers: each one a row, the one being browsed ticked; a tap opens another
      list.length > 1 ? sGroup(null, list.map(function (s) {
        return sRow({ icon: 'globe', label: wdHost(s.url), sub: s.user + ' · ' + wdName(s.url), check: s.url === w.url, nochev: true, k: 'wdsrv-' + s.id,
          disabled: b.pending ? 'disabled' : null, onclick: function () { if (s.url !== w.url) send('OJ_WEBDAV_LIST', { url: s.url }); } });
      }), null, 'wdservers') : null,
      h('div', { class: 'gtitle', 'data-k': 'wdhere' }, here),
      b.pending ? h('p', { class: 'gfoot', 'data-k': 'wdload' }, t('wd_loading'))
        : b.error ? h('p', { class: 'gfoot accent-text', 'data-k': 'wderr' }, t(b.error === 'timeout' ? 'wd_timeout' : 'wd_unreachable')) : null,
      rows.length ? sGroup(null, rows) : (!b.pending && !b.error ? h('p', { class: 'gfoot', 'data-k': 'wdempty' }, t('wd_empty')) : null),
      files.length && !b.pending ? h('button', { class: 'btn block primary', 'data-k': 'wdadd', onclick: function () {
        if (send('OJ_WEBDAV_ADD', { url: b.url, title: here }) !== false) toast(t('wd_adding'));
      } }, t('wd_add', files.length)) : null,
      // ... or to the library alone: each song is then offered to every playlist (#61)
      files.length && !b.pending ? h('button', { class: 'btn block', 'data-k': 'wdlib', onclick: function () {
        if (send('OJ_WEBDAV_ADD', { url: b.url, library: true }) !== false) toast(t('wd_adding'));
      } }, t('wd_add_lib', files.length)) : null,
      b.library && b.added != null ? h('p', { class: 'gfoot ok-text', 'data-k': 'wdaddedlib' }, t('wd_added_lib', b.added))
        : b.added ? h('p', { class: 'gfoot ok-text', 'data-k': 'wdadded' }, t('wd_added', b.added)) : null,
      b.add_error ? h('p', { class: 'gfoot accent-text', 'data-k': 'wdadderr' }, t('wd_add_err')) : null,
      list.length < 8 ? h('button', { class: 'btn block', 'data-k': 'wdnew', onclick: function () {
        ui.wdUrl = ui.wdUser = ui.wdPass = ''; ui.wdNew = true; render();
      } }, t('wd_new')) : null,
      h('button', { class: 'btn block danger', 'data-k': 'wddisc', onclick: function () {
        var id = (list.filter(function (s) { return s.url === w.url; })[0] || {}).id;
        confirmBox(t('wd_disc_q'), wdHost(w.url) + (w.user ? ' · ' + w.user : '') + '. ' + t('wd_disc_text'), t('wd_disc'), true)
          .then(function (ok) { if (ok) send('OJ_WEBDAV_DISCONNECT', id ? { id: id } : {}); });
      } }, t('wd_disc')),
      h('p', { class: 'gfoot' }, t('wd_why'))];
  }
  // Bluetooth speaker or headphones (docs/26), only on a core that offers it. The ESP32 plays to the
  // speaker by itself once connected, and reconnects to it when it comes back.
  var btTried = null;   // the device this page asked to connect, to tell a failure from "nothing connected"
  function btPage() {
    var b = obj(S.bluetooth);
    if (typeof b.state !== 'number') return null;
    var st = b.state, devs = arr(b.devices), con = obj(b.connected);
    function name(d) { return d.name || t('bt_unnamed'); }
    if (arr(S.device.flags).indexOf('BT_OFF') >= 0) return h('div', { class: 'gfoot', 'data-k': 'btair' }, t('bt_air'));
    if (con.mac) {
      btTried = null;
      return [h('div', { class: 'statuscard', 'data-k': 'btcard' }, h('div', { class: 'bigico blue' }, icon('bt')),
          h('b', { 'data-k': 'bton' }, t('bt_on', name(con))), h('p', null, t('bt_on_help'))),
        sGroup(null, [sRow({ label: t('bt_off_btn'), danger: true, nochev: true, k: 'btforget', onclick: function () {
          confirmBox(t('bt_off_q'), t('bt_off_text'), t('bt_off_btn'), false).then(function (ok) { if (ok) send('OJ_BT_FORGET', { mac: con.mac }); });
        } })])];
    }
    // the speakers the Jooki already knows: reconnecting needs no pairing mode, and a paired
    // speaker does not show in a search, so they come first, whatever the search finds
    var known = arr(b.known).map(function (k) { return Object.assign({ known: true }, k); });
    devs = known.concat(devs.filter(function (d) { return !known.some(function (k) { return k.mac === d.mac; }); }));
    var rows = devs.map(function (d) {
      var busy = st === 4 && btTried === d.mac;
      return sRow({ label: name(d), sub: d.known ? t('bt_known') : null, value: busy ? t('bt_connecting') : t('bt_connect'), vcls: 'acc', nochev: true,
        k: 'btdev-' + d.mac, disabled: st === 4, onclick: function () { if (send('OJ_BT_CONNECT', { mac: d.mac }) !== false) { btTried = d.mac; } } });
    });
    return h('div', { 'data-k': 'btcard' },
      rows.length ? sGroup(null, rows) : null,
      st === 6 && btTried ? h('p', { class: 'gfoot accent-text', 'data-k': 'btfail' }, t('bt_failed'))
        : st === 2 && !devs.length ? h('p', { class: 'gfoot', 'data-k': 'btnone' }, t('bt_none')) : null,
      h('button', { class: 'btn block', 'data-k': 'btscan', disabled: st === 1 || st === 4 ? 'disabled' : null,
        onclick: function () { btTried = null; send('OJ_BT_SCAN', {}); } }, icon('search'), st === 1 ? t('bt_searching') : t('bt_search')),
      h('p', { class: 'gfoot' }, t('bt_help')));
  }
  // Airplane mode (docs/24), only on a core that offers it. Always bounded: the Jooki switches its
  // radios back on by itself at the chosen time, and in any case at its next start.
  var airChoice = '2';   // hours, or 'morning' (the night mode's end) or 'boot'
  function airPage() {
    if (S.device.airplane === undefined) return null;
    var stop = Number(S.bedtime.cfg.stop); if (isNaN(stop)) stop = 420;
    var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
    var toMorning = (stop - nowMin + 1440) % 1440;
    if (toMorning < 15) toMorning += 1440;
    if (toMorning > 1440) toMorning = 1440;
    var opts = [['1', t('air_h', 1)], ['2', t('air_h', 2)], ['4', t('air_h', 4)], ['8', t('air_h', 8)], ['morning', t('air_morning', hm(stop))], ['boot', t('air_boot')]];
    function askAirplane() {
      var minutes = airChoice === 'boot' ? null : airChoice === 'morning' ? toMorning : Number(airChoice) * 60;
      var a = { sent: Date.now(), ends: minutes ? Date.now() + minutes * 60000 : 0 };
      confirmBox(t('air_q'), t('air_text', airplaneWhen(a)), t('air_btn'), true).then(function (ok) {
        if (!ok) return;
        a.sent = Date.now();
        if (send('OJ_AIRPLANE', minutes ? { minutes: minutes } : {}) !== false) { setAirplane(a); toast(t('air_sent')); }
      });
    }
    return [h('p', { class: 'gfoot', style: 'margin:0 16px 14px' }, t('air_help')),
      sGroup(t('s_air_for'), [h('div', { class: 'choice', role: 'group', 'aria-label': t('s_air_for') }, opts.map(function (o) {
        return h('button', { class: airChoice === o[0] ? 'on' : '', 'data-k': 'air-' + o[0], 'aria-pressed': String(airChoice === o[0]),
          onclick: function () { airChoice = o[0]; render(); } }, o[1]);
      }))]),
      h('button', { class: 'btn primary block', 'data-k': 'airgo', onclick: askAirplane }, icon('plane'), t('air_btn'))];
  }
  // Security switches (docs/adr/0007): only shown on a core that offers them.
  function parentPage() {
    var m = obj(S.maintenance);
    if (typeof m.parent !== 'boolean') return null;
    var rows = [sRow({ icon: 'lock', label: t('parent_label'), sw: true, on: m.parent, k: 'parent',
      onchange: function (e) { e.target.checked = !!m.parent; parentModal(m.parent ? 'off' : 'set'); } })];
    if (m.parent) rows.push(sRow({ label: t('parent_change'), k: 'pchange', onclick: function () { parentModal('change'); } }));
    // this device remembers the code (#53): it never asks here, so say it, and let the parent forget it here
    if (m.parent && lsGet('oj.parent')) rows.push(sRow({ label: t('parent_remembered'), sub: t('parent_forget'), k: 'pforget',
      onclick: function () { rememberCode('', false); toast(t('parent_forgotten')); render(); } }));
    return sGroup(null, rows, [t('parent_help'), m.parent ? ' ' + t('parent_reset') : null]);
  }
  function homePage() {
    var m = obj(S.maintenance);
    if (typeof m.ssh !== 'boolean' && typeof m.parent !== 'boolean') return null;
    var out = [sGroup(null, [sRow({ icon: 'home', label: t('mqtt_label'), sw: true, on: m.mqtt_lan, k: 'mqttlan',
      onchange: function (e) { send('OJ_MQTT_LAN', { on: e.target.checked }); } })], t('mqtt_help'))];
    if (m.mqtt_lan) {
      var host = (S.net && S.net.name ? String(S.net.name) : null) || (S.device && S.device.hostname) || location.hostname;
      out.push(sGroup(t('s_connect_info'), [
        sRow({ label: t('mqtt_host_l'), value: host }), sRow({ label: t('mqtt_port_l'), value: '1883' }), sRow({ label: t('mqtt_user_l'), value: 'jooki' }),
        sRow({ label: t('mqtt_pass_l'), col: true, right: h('span', { class: 'mono' }, CFG.mqttPass || '—') })]));
    }
    return out;
  }
  function maintPage() {
    var m = obj(S.maintenance);
    if (typeof m.ssh !== 'boolean') return null;
    var out = [sGroup(null, [sRow({ icon: 'wrench', label: t('ssh_label'), sw: true, on: m.ssh, k: 'ssh',
      onchange: function (e) { send(e.target.checked ? 'OJ_SSH_ON' : 'OJ_SSH_OFF', {}); } })], t('ssh_help'))];
    // while the access is open: a public key, kept on the Jooki across updates
    if (m.ssh) out.push(sGroup(t('ssh_key_l') + ' · ' + t('ssh_keys_n', Number(m.ssh_keys) || 0), [h('div', { class: 'gpad' },
      h('textarea', { class: 'input', rows: '3', 'data-k': 'sshkey', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('ssh_key_l'), style: 'font-family:monospace;font-size:12px',
        oninput: function (e) { ui.sshKey = e.target.value; } }, ui.sshKey || ''),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-top:8px' },
        h('button', { class: 'btn primary', 'data-k': 'sshkeyadd', onclick: function () {
          var k = String(ui.sshKey || '').trim();
          if (!k) return;
          var before = Number(m.ssh_keys) || 0, done = false;
          waiters.push(function (partial) {
            if (done) return true;
            if (!partial.maintenance || !(Number(obj(S.maintenance).ssh_keys) > before || before >= 5)) return false;
            done = true; ui.sshKey = ''; toast(t('ssh_key_added')); render(); return true;
          });
          onCmdError = function () { done = true; };     // refused: the usual error toast says why
          send('OJ_SSH_KEY', { key: k });
        } }, t('ssh_key_add')),
        Number(m.ssh_keys) ? h('button', { class: 'btn ghost', 'data-k': 'sshkeyclear', onclick: function () { send('OJ_SSH_KEY', { clear: true }); } }, t('ssh_key_clear')) : null))],
      t('ssh_key_help')));
    return out;
  }
  // The Wi-Fi chip firmware on trial (docs/32): the Jooki answers in /oj-chip.txt ("state: ...",
  // "step: ...", then what the checks said), read every 3 s while this page is open.
  var chip = { polling: false, state: null, step: null, lines: [], sure: false };
  // coming back to the page: ask again (the answer on file may be from before a restart)
  window.addEventListener('hashchange', function () { if (location.hash === '#/settings/chip') chip.fresh = true; });
  function chipRead(txt) {
    if (!txt) return;
    var m = /^state: *(\S+)/m.exec(txt), s = /^step: *(\S+)/m.exec(txt);
    var v = /^version: *(\S+)/m.exec(txt);
    chip.state = m ? m[1] : chip.state; chip.step = s ? s[1] : chip.step; chip.newer = !!(v && v[1] === 'older');
    chip.lines = txt.split('\n').filter(function (l) { return /^NOT OK/.test(l); }).map(function (l) { return l.replace(/^NOT OK\s+/, ''); });
  }
  // asking where it stands is harmless: quietly, and without taking the place of a command that waits for the parent code
  function chipAsk() { if (client && online) client.publish('/j/web/input/OJ_CHIP_STATUS', '{}'); }
  function chipPoll() {
    if (location.hash !== '#/settings/chip') { chip.polling = false; return; }
    getText('/oj-chip.txt', function (txt) {
      // nothing yet, or the Jooki has restarted (the file was in its memory): ask again, now and then
      if (!txt && Date.now() - (chip.asked || 0) > 15000) { chip.asked = Date.now(); chipAsk(); }
      chipRead(txt); render(); setTimeout(chipPoll, 3000);
    });
  }
  function chipPage() {
    if (!obj(S.maintenance).chip_trial) return null;
    if (!chip.polling || chip.fresh) {
      chip.fresh = false; chip.sure = false; chip.state = chip.step = null; chip.lines = []; chip.asked = Date.now(); chipAsk();
      if (!chip.polling) { chip.polling = true; setTimeout(chipPoll, 1500); }
    }
    var st = chip.state, step = chip.step, busy = step === 'downloading' || step === 'checking' || step === 'restarting';
    var label = { none: 'chip_orig', restored: 'chip_orig', staged: 'chip_trying', flashing: 'chip_trying', trying: 'chip_trying',
                  accepted: 'chip_new', restore: 'chip_going_back', restoring: 'chip_going_back', 'restore-failed': 'chip_failed', 'failed-damaged': 'chip_damaged' }[st];
    // a newer version than the one on trial comes with this OpenJooki: it can be put on trial the same way
    var newer = st === 'accepted' && chip.newer;
    var rows = [sRow({ icon: 'wifi', label: label ? t(label) : '…', sub: newer ? t('chip_newer') : null, k: 'chipstate' })];
    var note = step === 'downloading' ? t('chip_dl') : step === 'checking' ? t('chip_check') : step === 'restarting' ? t('chip_restart')
             : step === 'unavailable' ? t('chip_unavailable') : null;
    var out = [h('p', { class: 'gpad small' }, t('chip_intro')), h('p', { class: 'gpad small muted' }, t('chip_safe')), sGroup(null, rows, note)];
    if (step === 'refused' && chip.lines.length) out.push(h('div', { class: 'gpad', 'data-k': 'chiprefused' }, h('p', { class: 'small accent-text' }, t('chip_refused')),
      h('ul', { class: 'small' }, chip.lines.map(function (l) { return h('li', null, l); }))));
    var canTry = !busy && step !== 'unavailable' && (st === 'none' || st === 'restored' || st === 'failed-damaged' || newer);
    var canBack = !busy && (st === 'accepted' || st === 'restore-failed' || st === 'staged');
    var btns = [];
    if (canTry && !chip.sure) btns.push(h('button', { class: 'btn primary', 'data-k': 'chiptry', onclick: function () { chip.sure = true; render(); } }, t('chip_try')));
    if (canTry && chip.sure) btns.push(h('button', { class: 'btn primary', 'data-k': 'chiptrysure', onclick: function () { chip.sure = false; chip.step = 'downloading'; chip.lines = []; send('OJ_CHIP_TRY', {}); render(); } }, t('chip_try_sure')),
      h('button', { class: 'btn ghost', 'data-k': 'chipcancel', onclick: function () { chip.sure = false; render(); } }, t('cancel')));
    if (canBack) btns.push(h('button', { class: 'btn ghost', 'data-k': 'chipback', onclick: function () { chip.step = 'restarting'; send('OJ_CHIP_BACK', {}); render(); } }, t('chip_back')));
    if (btns.length) out.push(h('div', { class: 'row gpad', style: 'gap:8px;flex-wrap:wrap' }, btns));
    return out;
  }
  // Ask for the parent code when the Jooki refuses a protected action, then retry it.
  // Remembering it on this device is the parent's choice, off unless ticked (#53). Closed without
  // the code: nothing was changed, said so, and the page shows the Jooki's real settings again.
  function askParent(bad) {
    var code = '', keep = false, done = false;
    function submit() { if (!/^\d{4}$/.test(code)) return; done = true; rememberCode(code, keep); closeModal();
      if (pendingCmd) { var pc = pendingCmd; pc.payload.code = code; send(pc.type, pc.payload); } }
    openModal({ autofocus: 'pask', onclose: function () {
      if (done) return;
      pendingCmd = null; toast(t('parent_needed'), 'error'); render();
    }, render: function () {
      return [h('h3', null, t('parent_prompt')),
        codeInput(t('parent_label'), 'pask', code, function (v) { code = v; }, submit),
        bad ? h('p', { class: 'small accent-text' }, t('parent_bad')) : null,
        h('label', { class: 'row small', style: 'gap:8px;margin:8px 0' }, h('input', { type: 'checkbox', 'data-k': 'premember', checked: keep,
          onchange: function (e) { keep = e.target.checked; } }), t('parent_remember')),
        h('p', { class: 'small muted' }, t('parent_reset')),
        modalFoot(t('save'), submit)];
    } });
  }
  // Set, change or turn off the parent code.
  function parentModal(mode) {
    var cur = '', next = '', bad = false;
    function submit() {
      if (mode === 'off') {
        if (!/^\d{4}$/.test(cur)) { bad = true; renderModal(); return; }
        send('OJ_PARENT_CLEAR', { current: cur }); rememberCode('', false); closeModal(); return;
      }
      if (!/^\d{4}$/.test(next) || (mode === 'change' && !/^\d{4}$/.test(cur))) { bad = true; renderModal(); return; }
      send('OJ_PARENT_SET', mode === 'change' ? { code: next, current: cur } : { code: next });
      // for this visit; a device that remembered the old code remembers the new one
      rememberCode(next, !!lsGet('oj.parent')); closeModal();
    }
    openModal({ autofocus: (mode === 'set') ? 'pnew' : 'pcur', render: function () {
      var rows = [h('h3', null, t('parent_label'))];
      if (mode !== 'set') rows.push(codeInput(t('parent_cur'), 'pcur', cur, function (v) { cur = v; }, submit));
      if (mode !== 'off') rows.push(codeInput(t('parent_new'), 'pnew', next, function (v) { next = v; }, submit));
      if (bad) rows.push(h('p', { class: 'small accent-text' }, t('parent_bad')));
      rows.push(modalFoot(t('save'), submit));
      return rows;
    } });
  }
  // The Jooki's network name (2.0 core only). The Jooki's web server answers only to its own name,
  // so after a rename the page lives at the new address and the old one stops answering.
  function nameModal() {
    var d = S.device, factory = String(d.id || '').toLowerCase();
    var cur = String(d.hostname || '').replace(/\.local$/, '').toLowerCase();
    var name = cur === factory ? '' : cur, bad = false;
    function valid(v) { return v === '' || (v.length <= 32 && v !== 'localhost' && /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(v)); }
    function save() {
      var v = name.trim().toLowerCase().replace(/\.local$/, '');
      if (!valid(v)) { bad = true; renderModal(); return; }
      var eff = v || factory, url = 'http://' + eff + '.local/';
      closeModal();
      if (eff === cur) return;
      send('OJ_SET_NAME', { name: v });
      confirmBox(t('name_done', eff), t('name_text', url), t('name_open'), false).then(function (ok) { if (ok) location.href = url; });
    }
    openModal({
      autofocus: 'devname',
      render: function () {
        return [h('h3', null, t('name_title')),
          field(t('device_name'), { 'data-k': 'devname', maxlength: '40', placeholder: factory, value: name, autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false',
              oninput: function (e) { name = e.target.value; if (bad) { bad = false; renderModal(); } },
              onkeydown: function (e) { if (e.key === 'Enter') save(); } }),
          h('p', { class: 'small ' + (bad ? 'accent-text' : 'muted') }, bad ? t('name_invalid') : t('name_help', factory)),
          modalFoot(t('save'), save, { k: 'namesave' })];
      }
    });
  }
  function wifiPage() {
    var w = S.wifi, d = S.device, n = S.net, dbm = Number(w.signal);
    var has = w.signal !== undefined && w.signal !== null && !isNaN(dbm);
    var q = !has ? null : dbm >= -65 ? 'good' : dbm >= -75 ? 'fair' : 'weak';
    var drops = Number(n.drops) || 0, bars = h('span', { class: 'bars' });
    for (var i = 1; i <= 4; i++) bars.appendChild(h('i', { class: has && i <= (dbm >= -60 ? 4 : dbm >= -67 ? 3 : dbm >= -75 ? 2 : 1) ? 'on ' + q : null, style: 'height:' + (3 + i * 2.6) + 'px' }));
    return [h('div', { 'data-k': 'wifirow' }, sGroup(null, [
        sRow({ label: t('s_wifi_net'), value: w.ssid || '—' }),
        has ? sRow({ label: t('s_wifi_signal'), right: h('span', { class: 'val wifi-' + q, 'data-k': 'wifiq' }, bars, t('wifi_' + q) + ' · ' + dbm + ' dBm') }) : null,
        sRow({ label: t('s_wifi_drops'), value: String(drops) }),
        sRow({ label: t('ip'), value: d.ip || location.hostname }),
        n.name ? sRow({ label: t('s_wifi_page'), value: String(n.name) }) : null
      ], q === 'weak' ? t('wifi_advice') : null)),
      sGroup(t('s_wifi_change'), [h('a', { class: 'srow noico', href: WIFI_PAGE, target: '_blank', rel: 'noopener' },
        h('span', { class: 'lbl' }, h('span', { class: 'l1' }, 'Bluetooth')), h('span', { class: 'chev' }, icon('chev')))], wifiBluetoothLine())];
  }
  // The way back when the Jooki loses its network (docs/wifi.html, over Bluetooth): said here, while
  // the page can still be read, with the name the Jooki shows in a Bluetooth list (JOOKI2_ + its id).
  var WIFI_PAGE = 'https://guillain-rdcde.github.io/OpenJooki/wifi.html';
  function wifiBluetoothLine() {
    var id = String((S.device && S.device.id) || '');
    if (!id) return null;
    var bt = 'JOOKI2_' + id.replace(/^jooki2[-_]/i, '').toUpperCase();
    return h('span', { 'data-k': 'wifibt' }, t('wifi_bt'),
      h('a', { href: WIFI_PAGE, target: '_blank', rel: 'noopener' }, 'guillain-rdcde.github.io/OpenJooki/wifi'), ' ', t('wifi_bt_name', bt));
  }
  function setLang(l) { lang = l; lsSet('oj.lang', l); document.documentElement.lang = l; IDX = null; render(); }

