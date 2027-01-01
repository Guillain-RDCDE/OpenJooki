# OpenJooki — Changelog

## OpenJooki 2.7.4 (1 January 2027) — Several music servers
- **Several music servers.** In *Settings → Music server*, a new button, *Add another server*, connects one more: a second Nextcloud, a NAS, another account. The page then lists your servers: tap one to open its folders. The songs of all of them go into the same library and the same playlists. Up to eight servers (#61, thank you scheuerbauer).
- *Disconnect the server* forgets only the server on the screen. The others stay, and their songs keep playing.
- **Your server is still there after a restart.** Once the Jooki had been switched off and on, the page asked for the server's address again, although its songs still played. It now remembers your servers. If you connected one with an earlier version, it comes back by itself with this update.
- For the tinkerers: `state.webdav.servers = [{ id, url, user }]`, and `url` / `user` are the server being browsed. Each server has its own login file (`/data/openjooki/webdav.conf`, then `webdav-2.conf`…); a song is fetched with the login of the server whose address starts its own, so two accounts of one Nextcloud work. `OJ_WEBDAV_DISCONNECT { id }` / `webdav.disconnect`. The boot handler read the document instead of the boot event: that was the restart bug, there since 2.6.0. CI's cap for `app.js` goes from 360 to 384 KiB.

## OpenJooki 2.7.3 (31 December 2026) — Your server's songs in the library
- **Your server's songs in the library.** In *Settings → Music server*, a folder now has a second button: *Add … tracks to the library*. Its songs then sit in the *Library* tab, under their folder's name, and every playlist can take them one by one with *From the library*. So you can make a playlist with songs from several folders (#61, thank you scheuerbauer).
- A song from your server is listed once, even if you add its folder again. Taken off its last playlist, it stays in the library, under *Unused*: delete it there if you no longer want it. Nothing is ever deleted on your server.
- After *Add … tracks to a playlist*, the page now says how many songs were added. It said nothing before.
- For the tinkerers: `OJ_WEBDAV_ADD { url, library: true }` / `webdav.add_folder`; a `webdav` track carries its folder's name as `album` and is no longer dropped with the orphan streams.

## OpenJooki 2.7.2 (31 December 2026) — Spotify music without a token
- **Spotify music without a token.** Saving what Spotify plays asked for a character, always. *No token* is now the first choice: it just makes the playlist, which you start from the page or put on a character later. The button is now called *Save this playlist* (#70, thank you footstep86).

## OpenJooki 2.7.1 (30 December 2026) — Updates that get there on a weak Wi-Fi
- **Updates on a weak Wi-Fi.** An update could look stuck while downloading: when the connection went silent, the Jooki could wait up to twenty minutes before trying again. It now tries again after one minute, and keeps trying as long as something still arrives (#69, thank you joranwamelink-wq).
- **An update started again goes on from where it stopped.** Switching the Jooki off in the middle of a download used to throw away what had already arrived.
- **A percentage that tells the truth.** After a cut, the page counted from zero again. It now counts the whole download, and a short cut is no longer shown as a failed update.
- For the tinkerers: `openjooki-ota.sh` calls curl with `--connect-timeout 30 --speed-limit 100 --speed-time 60`, counts 30 tries in a row without a new byte, and keeps an unfinished image with its sha256 next to it (`.part-sha`); the whole image is still checked before anything is written.

## OpenJooki 2.7.0 (30 December 2026) — A playlist for each token
- **A playlist for each token.** Two whales no longer have to play the same thing: the *Tokens* tab now has one card for each token, with its name and the playlist it starts. Tap a whale to choose what that one starts. A token without a playlist of its own starts its character's, as before, so nothing changes until you choose (#65). Choosing a playlist that another one already starts asks first: *Share* it, or *Move here*. Several characters can now start the same playlist (`also` in `PLAYLIST_UPDATE`, next to `star`).
- **M4A files now play.** The page let you send M4A and AAC files, but the Jooki cannot read them, so they stayed silent. The page now turns them into MP3 before sending, with their title, artist, track number and cover, as it does for FLAC (up to an hour per file). Files already on the Jooki need to be sent again (#67, thank you footstep86).
- **Spotify playlists are no longer offered in *Add to*.** Your own songs could be put there, but would never have played (#66, thank you footstep86).
- **Tokens by kind.** The *Tokens* tab puts characters, coloured tokens, and flat tokens and tags under their own headings, when there is more than one kind. A character with several tokens has one card with its tokens inside: tap a token to manage that one, or anywhere else for the character's playlist (and *Pick up where it stopped*).
- **Windows that stay still.** A window no longer flickers, or closes the list you just opened, when a choice is saved.
- For the tinkerers: `tokens[uid].playlist`, set by `TOKEN_EDIT { tagId, playlist: "<id>" }` / `token.edit`, taken away by `playlist: false` or when that playlist is deleted; `library.ops.playlist_for` looks at it before the character's link. Old `tagId` links are still turned into character links at boot.

## OpenJooki 2.6.2 (27 December 2026) — Your playlists, your order
- **Your playlists in your order.** Under the playlists, *Change the order*: hold the handle and move a playlist up or down, with your finger or the mouse. *Back to A to Z* undoes it (#64, thank you tuami).
- **Nothing off the screen on a phone.** In a playlist, the lists to pick from stuck out to the right, above all in German, French and Dutch. On a phone they now sit under their label. Long names no longer run under the play button, long buttons wrap, page titles have more room, and the labels page has its margins back (#64, thank you tuami).

## OpenJooki 2.6.1 (26 December 2026) — One page back
- **The back arrow goes back one page.** The arrow at the top left jumped to a fixed page: from *Advanced → Maintenance* it went straight back to *Settings*. It now returns to the page you came from, and in your music server's folders to the folder above (#62, thank you Totaalgeflipt).
- **A Test button you can't press now looks it.** With kids mode off, *Test* under *Maximum volume in kids mode* stayed orange and did nothing. It is now greyed out, and says to turn kids mode on (#63, thank you Totaalgeflipt).

## OpenJooki 2.6.0 (24 December 2026) — Your own music server
- **Your own music server.** If you keep your music on a Nextcloud, ownCloud, Synology or another WebDAV server at home, the Jooki can now play straight from it, without the phone. In *Settings → Music server*, give it the address and your login once; it shows your folders, and a tap adds a whole folder to a playlist. Each song stays on your server — the Jooki fetches it itself when it plays, and your password stays with the Jooki (#61, thank you scheuerbauer).
- Only the music the Jooki can read is offered (MP3, FLAC, OGG, WAV); AAC/MP4 is left out, as the player cannot read it.
- **A Jooki waiting for music that never comes switches off.** A web radio whose address no longer works, a song missing from the card, a song from another app whose server is gone: the Jooki believed it was still playing, and on battery it stayed on until the battery ran low. It now switches off after 15 minutes without a sound, as when nothing plays. Music that really plays never switches it off, however long; plugged in, it stays on as before (#56, thank you scheuerbauer).
- For the tinkerers: a new core service `services.webdav`. The page never talks to the server (CORS, and the player has no TLS): the core lists a folder itself with `curl -X PROPFIND` (depth 1, `adapters.shell webdav_list`, in the background with a poll timer), the login in a `curl -K` config file on `/data` (mode 600, never in the document, the state or the process list; a quote or backslash escaped for curl's parser). A folder's playable files become `isUrl + webdav` stream tracks; playing one goes through the #50 relay with the login (`relay_start` now takes an optional `cred` and allows http for a server on the home network, https-only without one). Browsing is origin-locked to the account's server (anti-SSRF). New unit spec `webdav_spec.lua` and bench suite `test_webdav.py` (a fake WebDAV server: the real curl PROPFIND, the `-K` escaping, the authenticated relay serving a whole track). The page's cap is now 352 KiB.
- For the tinkerers: a Jooki on battery no longer stays on for a song that never really plays. In `device.power`, a file, a web radio or a song from an app counts as activity only while its position moves (`audio_ctrl` reports it about every second while it plays), checked every 30 s; `playing` without any position yet still counts. A song started from an app (UPnP) counts as activity once, like a token or the page, so it always has 15 minutes to be heard. Spotify and Deezer are believed as before. The log line `device.inactivity_off` then says `stalled=STREAM` (or `FILE`, `UPNP`).

## OpenJooki 2.5.23 (24 December 2026) — Moving a song in a long list
- **Moving a song in a long playlist.** When the page had to scroll, the song you were moving slipped away from your mouse or finger and stopped. It now stays under it, and the list keeps scrolling while you hold the song near the top or the bottom of the screen, faster closer to the edge (#60, thank you Stitch10925).
- For the tinkerers: `12-drag-reorder.js` counts the row's position in the page (`clientY + scrollY`), scrolls from `requestAnimationFrame` at a speed in pixels per second, and keeps the row inside the list. e2e E6b: a list of 40 songs, up and down.

## OpenJooki 2.5.22 (12 December 2026) — The knob keeps your limit
- **The knob keeps your limit, even turned fast.** With *Maximum volume* set (kids mode off), turning the knob quickly to the top could play louder for a moment before the Jooki brought it back down. On a Jooki with the new Wi-Fi chip (it comes by itself since 2.5.18), the chip now keeps the limit itself: the knob can't go above it, not even for a moment. The same for kids mode and night mode (#10, thank you vojtechj).
- **Kids mode, your own level.** On those Jookis, *Limited volume (kids mode)* gets its own *Maximum volume in kids mode* slider: the factory level to start with, higher or lower as you like.
- **A volume for each playlist.** Some playlists are louder than others: in a playlist, *Volume of this playlist* makes it quieter, or louder, than the others. The Jooki changes the level by itself when that playlist plays, and goes back to the usual one with another playlist. Louder works with the new Wi-Fi chip; quieter works on every Jooki (#59, thank you vojtechj).
- Not tried on a real Jooki yet: wired and Bluetooth headphones with the new chip. If something sounds wrong, tell us; *Settings → Advanced → Wi-Fi with several access points → Back to the original* also brings the original volume back.
- For the tinkerers: the image now carries OpenJooki's `esp32_ctrl` (`tools/firmware/build_mips.sh`, static musl MIPS32r2, SHA-256 `f194a890…`, byte for byte the one of the guarded device trial, docs/30-31) as `/jooki/lib/esp32_ctrl`, next to the untouched original. `/jooki/bin/oj-esp32-ctrl` chooses it only when the chip firmware's trial state is `accepted` (docs/32), else the original; `/data/openjooki/esp32_ctrl-stock` forces the original. `ml-start-app.sh`, `S57_oj-security.sh` and the core's `broker_start` all ask it. With it the chip advertises `volume_api = 2` and the core's existing API 2 path takes over (`SetVolume` with its ceiling). Playlists get `volume` (-30..30 steps of the volume scale, 0.4 dB each), added in `device.effective_volume` before every ceiling (zero stays zero, a quieter playlist never goes silent, not during a maximum's audition), said again on `playback.changed` (`volume_int.pl`). New bench suites `test_playlist_volume.py`, `test_esp32_ctrl_choice.py` (also in CI); the page's cap is 328 KiB.

## OpenJooki 2.5.21 (3 December 2026) — Night mode waits for you
- **Night mode is off until you turn it on.** It used to start by itself every evening from 20:00 to 07:00, and kept the volume at 30 %: in the evening the music was quiet, the knob turned it up and the Jooki took it back down, and it looked broken. It now waits for you: *Settings → Night mode*. If you had already set it up yourself, nothing changes (thank you to the family who told us).
- For the tinkerers: `services.bedtime` default `enabled = false`. A saved `bedtime.json` stores the whole setting, so a Jooki whose night settings were ever saved keeps its own `enabled`.

## OpenJooki 2.5.20 (1 December 2026) — A new card starts
- **A new SD card starts.** A Jooki given a new card with the SD card tool (*A new card: my Jooki does not start any more*) could stay with only its heart lit, no chime, side dots off, forever. At its first start the Jooki makes the music space fill the card, and it did that while already using it: it never finished. It now does it before using it, in a second or two, the way the factory does it, and the new card is made so that there is almost nothing to write. A card made before this version that does not start: make it again with the tool, it fetches the new card by itself (#57, thank you joranwamelink-wq for the detective work).
- **The same for a bigger card**, once the Jooki has this version: copy the card after updating.
- For the tinkerers: `S10_init_fs.sh` is now OpenJooki's (original kept as `.openjooki-orig`): the Muuselabs script ran `resize2fs -f` on the mounted content partition at every start, an online grow that never completed on the Jooki's 5.7 kernel. `oj_grow_content` compares the filesystem with its partition (`dumpe2fs -h`, `/sys/class/block`), and only when there is 64 MiB or more to gain: unmount, `e2fsck -fy`, `resize2fs`, mount again, logged in `config/log/openjooki-grow.log` on the FAT partition (readable on any computer, the system log only starts in S11); busy or unknown: not grown, the start goes on. The card image's content partition is made with `uninit_bg` and one inode per 64 KiB (`CONTENT_FEATURES`, `CONTENT_INODE_RATIO` in `make_card_image.py`): growing it to a 32 GB card writes no inode table (1.7 GB before). New bench suite `test_grow_content.py`, also run with the Jooki's own busybox 1.31.1 and e2fsprogs 1.45.7 under qemu-mipsel.

## OpenJooki 2.5.19 (26 November 2026) — Its first name, always
- **Its first name always works.** Once the Wi-Fi page has put a Jooki on the Wi-Fi, it sends the family to the Jooki's first name (`http://jooki2-….local`, the name it shows over Bluetooth). A Jooki renamed on its page only answered its new name, so that link led nowhere. It now answers both: the name you gave it, and its first name.
- For the tinkerers: the core's mDNS answers `services.network.local_names(doc)`: `net.name` first, then `device.id` (the factory name in `/etc/hostname`), lower case, each once. `jooki.local` and other chosen names stay answered by the renamed Jooki only.

## OpenJooki 2.5.18 (24 November 2026) — Tokens first, Wi-Fi for all
- **The new Wi-Fi chip for every Jooki.** The new version of the Wi-Fi chip, tried since 2.5.10 by families with a mesh, now comes to every Jooki by itself: about ten minutes after it starts, online and playing nothing, the Jooki restarts once to write it. It moves to a stronger access point when its own gets weak, and finds your Wi-Fi at every start. If anything is not right, it goes back to the original by itself. A Jooki whose parent went back to the original stays on it (*Settings → Advanced → Wi-Fi with several access points*) (#51, thank you scheuerbauer).
- **A token takes over, every time.** Putting on a token whose playlist is on Spotify or Deezer now stops what the Jooki was playing by itself: a song sent from another app (UPnP / DLNA) or a web radio. Before, both played at once (#56, thank you scheuerbauer).
- **Songs from Google Drive.** On an Android phone, a song picked straight from Google Drive often would not send: Chrome only hands the page a link. The page now reads the song on the phone first, then sends it. If the phone really cannot read it, the page says so, with the advice to download it to the phone first (#55, thank you Totaalgeflipt).
- For the tinkerers: `chip_auto_s` (600 s, 0 = off) after the start, `services.update` runs `chip_trial` with `op = "auto"` when the Jooki is online and nothing plays (else 10 minutes later). It takes the package only on state `none`, or `accepted` with an older package, once per package (`/data/openjooki/esp32-auto.<8 hex>`). New bench suite `test_chip_auto.py`; docs/32.
- For the tinkerers: starting a Spotify or Deezer playlist stops the engine whenever `playback.local_busy` (a file, a web radio, a song from an app), as Spotify started from the phone already did. The page reads a picked file into memory (`arrayBuffer`, up to 120 MB) before `POST /upload`; a file it cannot read gets `up_unreadable` and is not sent (e2e E20b).

## OpenJooki 2.5.16 (23 November 2026) — Keep playing, then goodbye
- **Keep playing, then switch off.** With both *Keep playing when a token is removed* and *Switch off when the token is removed* on, the Jooki plays to the end, then switches off the chosen time later if no token is put back. Before, it stayed on when the music outlasted that time. The page says so under the switch (#52, thank you Totaalgeflipt).
- **A little goodbye.** Switching off because the token was taken off, the Jooki now plays a short soft sound first, so a child knows it is going to sleep. Never when it switches off after fifteen quiet minutes or on a low battery, which can happen while a child sleeps (#52).
- For the tinkerers: `device.token_off` no longer gives up while something plays: it looks again every `token_off_poll_s` (10 s), then waits the whole delay from when it went quiet (`token_off_int`). `system.event` takes `sound`, OpenJooki's own sound when the factory catalogue has none: `goodbye.mp3` next to the page (`make_goodbye_sound.py`). A sound the engine cannot play now counts as played, so `after` (switching off) always runs. The bench's `fake_audio.py` ends a sound on stream 3 by itself.

## OpenJooki 2.5.15 (23 November 2026) — Off when you choose
- **Off when the token comes off, after the time you choose.** *Settings → Playback → Switch off when the token is removed → How long*: 15 s as before, 1 min, 5 min, 15 min or 30 min, so a Jooki forgotten without its token switches off by itself a while later (#52, thank you Totaalgeflipt).
- **No more switching off right after starting.** With that switch on, a Jooki switched on without a token switched itself off 15 seconds later: the token reader says "removed" at the start even with nothing on it. Now only a token really taken off counts.
- For the tinkerers: `audiocfg.off_token_s` (integer 5-3600; not set = `token_off_s`, 15), by `SET_CFG` / `device.set_config`; `tokens.on_removed` arms `device.token_off` only when `nfc.tagId` was set. `test_token_off.py` covers both.

## OpenJooki 2.5.14 (22 November 2026) — Two presses for the tree
- **Two presses on the heart: the Christmas tree.** *Settings → Jooki buttons → Two presses on the heart: Christmas tree*: two quick presses start or stop the tree, and the short press keeps its job (pause, next song). Only with this switch on, the short press waits half a second to know whether a second one follows. Off unless you turn it on (#54, thank you scheuerbauer).
- For the tinkerers: `audiocfg.heart_double_party` (boolean, default off), by `SET_CFG` / `device.set_config`; two releases of the heart within 0.4 s (`device.heart_single`) emit `lights.party`.

## OpenJooki 2.5.13 (22 November 2026) — The Christmas tree, your way
- **The Christmas tree, your way.** *Settings → Lights*: a tap starts the tree, another one stops it. *Christmas tree and colours → How long*: 5 s as before, 30 s, 1 min, 5 min, 15 min, or *Until stopped*. In *Jooki buttons*, the heart's short press can be the *Christmas tree*: children start and stop it themselves (#54, thank you scheuerbauer).
- **Your own colours.** The ring when nothing plays, the side dots, a token put on, switching on and switching off can each have their own colour (*Settings → Lights → Christmas tree and colours*). Purple to switch off? Why not. The warnings keep their colours, so they always mean the same thing.
- **Lights, playlist by playlist.** In a playlist, *Lights while it plays*: *One colour*, *Breathing*, *Rainbow* or *Christmas tree*, with the colour of your choice. At night they are dimmed like every other light.
- For the tinkerers: `audiocfg.party_s` (0-3600, 0 = until stopped, default 5), `audiocfg.colours` (`ring`, `dots`, `token`, `start`, `off`, each `#rrggbb`; `false` gives one back), `heart_press = "party"`, by `SET_CFG` / `device.set_config`; `OJ_PARTY` / `device.party` now stop a running tree. `playlists[id].lights = { fx = colour | breathe | rainbow | tree, colour }` by `PLAYLIST_UPDATE` / `playlist.update` (`false` takes it away), drawn by `device.pl_anim` (a frame every 0.25 s, only while an animated one plays). The page's `device` part says `party`. New bench suite `test_christmas_lights.py`.

## OpenJooki 2.5.12 (22 November 2026) — A still player at bedtime
- **A still player at bedtime.** While the sleep timer ran (at night it starts by itself with the music), the page redrew the whole player every second, so it flickered. Now only the countdown moves.
- For the tinkerers: the page compares the Jooki's parts with sorted keys and `[]` equal to `{}` (a Lua table has no key order, and an empty one comes as `[]`), and takes the countdown alone (`bedtime.sleep.remaining`) as nothing new. `test_page_steady.py` starts a sleep timer itself, so it no longer depends on the time it runs (it failed the nightly runs, at night). The endurance memory check looks at growth during the run (under 10 %) with a 9 MiB ceiling.

## OpenJooki 2.5.11 (21 November 2026) — The Wi-Fi back at every start
- **The Wi-Fi back at every start.** A Jooki that only found its Wi-Fi after it was given again over Bluetooth, at every start: a network forgotten before yours left a hole in the Wi-Fi chip's list, and the chip stopped reading there. The newer version of the chip in *Settings → Advanced → Wi-Fi with several access points* reads the whole list; a Jooki already trying the first version is offered the newer one. Without it, forgetting every network and giving yours again still works (*Questions*) (#51, thank you scheuerbauer).
- **The parent code, clearer.** The page remembers the code on a phone or computer only when you tick *Remember the code*; otherwise it asks once per visit. *Settings → Parent code* says when this device remembers it, and forgets it in one tap. Closing the question changes nothing and says so (#53, thank you scheuerbauer).
- For the tinkerers: `wifi-roaming.patch` also makes `wcm_start` skip empty slots (package `d87df74a…`, `tests/wifi_start.c`); `oj-esp32-trial status` says `version: older` when an accepted trial runs an older package. The page keeps the parent code in `localStorage` (`oj.parent`) only when asked. New bench suite `test_parent_page.py`.

## OpenJooki 2.5.10 (21 November 2026) — Wi-Fi with several access points, to try
- **Wi-Fi with several access points, to try.** At home with several Wi-Fi access points under one name (a mesh, repeaters), the Jooki tends to stay on the far one. *Settings → Advanced → Wi-Fi with several access points* puts a new version of its Wi-Fi chip on trial, which moves to the nearest one by itself. It takes about 15 minutes on the charger, and if the chip or the Wi-Fi is not right the Jooki goes back to its original version by itself. Going back is one tap too (#51).
- For the tinkerers: the page asks the core (`OJ_CHIP_STATUS` / `OJ_CHIP_TRY` / `OJ_CHIP_BACK`, v2 `chip.*`, the last two behind the parent code); the shell action `chip_trial` downloads the package from the `esp32-wifi` pre-release, hands it to `oj-esp32-trial` and restarts the Jooki; the answer is in `/oj-chip.txt` (docs/32). New bench suite `test_chip_page.py`.

## OpenJooki 2.5.9 (21 November 2026) — Off when the token comes off
- **Off when the token comes off.** A new switch, *Settings → Playback → Switch off when the token is removed*: 15 seconds after the token is taken off, the Jooki switches itself off, unless a token is put back or something plays. Off unless you turn it on (#52, thank you Totaalgeflipt).
- For the tinkerers: `audiocfg.off_on_token_removal` (boolean, default off), set by `SET_CFG` / `device.set_config`; the delay is `token_off_s` (15). New bench suite `test_token_off.py`.

## OpenJooki 2.5.8 (20 November 2026) — Mesh Wi-Fi, explained
- **Mesh Wi-Fi explained.** With several access points under one name (a mesh, repeaters), the Jooki stays on the far one: its Wi-Fi chip never changes access point while connected, and reconnects to the first one it hears. *Questions* says what helps (#51, thank you scheuerbauer).
- For the tinkerers: `tools/firmware/wifi-roaming.patch` fixes it in the chip's firmware (every connection joins the strongest access point; under -70 dBm it moves to one at least 8 dB stronger), with `test_wifi.py`. Like the volume firmware it is not installed by updates and has never run on a Jooki (docs/20).
- For the tinkerers: `oj-esp32-trial` puts a chip firmware on trial without opening the Jooki: written at the next start by the Jooki's own installer, judged on the chip and the Wi-Fi, and the original written back by itself on any failure, power cut or early restart (docs/32). It does nothing unless asked.

## OpenJooki 2.5.7 (20 November 2026) — TIDAL and Qobuz, through your apps
- **A page in a background tab stays quiet.** Left behind another tab, the Jooki's page was connecting again every couple of minutes. Now it waits until you come back to it, then connects at once. Only an update or an upload in progress keeps it connecting in the background (#47).
- **TIDAL and Qobuz from an app.** *Play from other apps* now takes secure (`https://`) songs too, which is what TIDAL and Qobuz send through BubbleUPnP or mconnect. Until now the Jooki refused them: its player cannot open them. The Jooki now fetches the song onto its card and plays it as it comes, seeks included (#50).
- For the tinkerers (https): curl fetches the song to `relay_dir` (`/jooki/external/oj-relay`, one song at a time, `relay_max_mb` 600), and `adapters.httpd` serves it to the player on `127.0.0.1` at `/relay/<n>` while it grows, with ranges. Without `relay_dir`, https is refused (714) as before. New bench step U15 (`test_upnp.py`, a real https server, redirect, range, 502).
- For the tinkerers: a hidden tab's timers run once a minute, so its MQTT pings came too late and the broker dropped it. `05-connection.js` no longer schedules a reconnection while `document.hidden`; `checkAlive` reconnects on `visibilitychange`. New bench suite `test_hidden_tab.py`.

## OpenJooki 2.5.6 (19 November 2026) — Off when nobody plays
- **A page left open no longer keeps the Jooki on.** Paused from the app with its page still open in a background tab, the Jooki never switched itself off: the tab checks its connection every couple of minutes, and each check counted as someone using the Jooki. Now only what a person does counts, so it switches off after 15 minutes as it should (#47).
- For the tinkerers: `services.device.power` no longer counts `GET_STATE`, `OJ_TIME` and v2 `state.get` as activity (`power.on_command`); every other command still does.

Thanks again to [@fredicious](https://github.com/fredicious), who tracked it down on a real Jooki and wrote the fix (#49).

## OpenJooki 2.5.5 (19 November 2026) — Moving songs around
- **Moving songs keeps the right one lit.** After moving a song in a playlist while it played, the page could show another song as playing. The playing song now stays marked where it went, and next and previous follow the new order (#46).
- For the tinkerers: `PLAYLIST_UPDATE` with new `tracks` remaps the player's places in that list by track id (`playback.on_tracks_moved`: `now.index`, `now.queue_pos`, `last`, the shuffle). A song taken out or put in draws the shuffle again.

Thanks to [@fredicious](https://github.com/fredicious), who found it and wrote the fix (#48).

## OpenJooki 2.5.4 (18 November 2026) — Back to the start, and winding too
- **Back to the start is now its own switch.** *Settings → Jooki buttons → Held left 3 s: back to the start*. It works with *Next / previous song* and with winding halfway, so a child can wind a song and also start an audiobook over. It is greyed with *Wind the song*, where holding the knob winds. Jookis set to the old choice keep it, nothing to redo (#40, thank you aosavi).
- **Plainer names.** The knob's *Both (halfway winds)* is now *Songs, and halfway winds*. Kids mode says that its limit is fixed by the factory, and how to choose your own: turn it off and set *Maximum volume*, for the speaker and the headphones (#10).
- For the tinkerers: `audiocfg.knob_restart` (boolean, default off), set by `SET_CFG` / `device.set_config`. The mode `start` of 2.5.1-2.5.3 is still accepted and read as `song` + `knob_restart`.

## OpenJooki 2.5.3 (14 November 2026) — A volume in between
- **A volume between kids mode and full.** Kids mode too quiet, and too loud without it? Turn kids mode off: *Settings → Volume and headphones → Maximum volume* appears just below. The knob won't go above it, on the speaker and on headphones. 100 % (the default) is no limit, so nothing changes until a parent moves it (#10).
- For the tinkerers: `audiocfg.max_volume` (0-100, default 100), set by `SET_CFG` / `device.set_config` behind the parent code. It caps the volume while kids mode is off, like the night maximum, under the dial (`docs/30`).

## Install page (16 November 2026)
- **Stuck during the install?** The [install page](https://guillain-rdcde.github.io/OpenJooki/) now has an *Email these details to Guillain* link under the wait. It opens a mail with what the page did (the Jooki's address, whether the small `ok` tab opened, the times). Paste in what *See what my Jooki is doing* shows, then send.

## OpenJooki 2.5.2 (13 November 2026) — Your own address
- **Plays out loud on the charger.** Plugging in the charger while a song played could send the sound to headphones that were not there, so the Jooki went silent while it seemed to play. The headphone detection reads a charger as headphones, so with the charger in it no longer switches to headphones; headphones already playing still switch back to the speaker when they come out.
- **Sound to the headphones.** With the charger in, Settings → Volume and headphones has a switch that sends the sound to wired headphones, for a splitter whose headphones were plugged in after the charger (the Jooki cannot see them then). With a splitter, plugging the headphones first still works on its own.
- **Your own address for the page.** Some browsers cannot open `.local` names (Flatpak browsers on Linux, some Android phones), so a parent points a name of their own DNS at the Jooki, and the Jooki answered "bad host". Names ending in `.lan`, `.home`, `.home.arpa`, `.internal` or `.localdomain` now always work, and any other name can be added in *Settings → Advanced → Other addresses* (up to five, behind the parent code).
- For the tinkerers: the web server's rebinding guard (`adapters.httpd`) still refuses every other domain. The list is the v1 command `OJ_WEB_NAMES {names}`, saved in `/data/openjooki/web_names`, published as `maintenance.web_names`. The page's size cap in CI goes from 288 to 296 KiB.

Thanks to Sebastian Funk ([@sbfnk](https://github.com/sbfnk)), who found the silent charger and wrote its fix (#43, #44), and to Judd Maltin ([@newgoliath](https://github.com/newgoliath)), who asked for the addresses (#45).

## OpenJooki 2.5.1 (9 November 2026) — Back to the start
- **Back to the start, from the Jooki itself.** A new choice for the track knob, in *Settings → Jooki buttons*: held to the left for three seconds, the playlist starts again from its first song, and an audiobook forgets its place. Short turns stay next and previous. Off by default (#40, thank you aosavi).
- **A tidier Settings page.** A short list of subjects, the details behind each one, plain icons instead of coloured tiles, two columns on a computer. Nothing is gone: *Volume and headphones*, *Playback*, *Jooki buttons* and *Advanced* hold what the long list had.

## Wi-Fi page (9 November 2026)
- When the Bluetooth link drops while the [Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html) looks for networks, it links again and starts over, three times. If it still fails, the networks already found, the chosen one and the password stay on the page, so the network can still be given. Tests W16, W17.

## OpenJooki 2.5.0 (9 November 2026) — Lights out, gute Nacht
Thank you to Dirk Drutschmann, who wrote nearly all of this in one weekend.
- **Deutsch.** The Jooki's page now speaks German, the names and searches of all 659 pictures included (#30).
- **All lights off.** *Settings → Turn off all lights permanently*, or *Settings → Night mode → Turn off all lights at night* for the scheduled hours only: the ring, the side lights and the heart go dark, and come back when the time is over (#31). Off by default.
- **Start with a random song.** In *Settings*, or playlist by playlist: the first song is drawn at random, then the playlist goes on in its order, Spotify playlists included. Audiobooks keep their place. Off by default (#32). Shuffle is also properly random now, even before the Jooki knows the time.
- **Saved Spotify playlists start faster** after a restart: about a second, without the five-second wait (#32).
- **Lights off, but it still says hello and goodbye.** With the lights off, the Jooki flashes white three times once it is on the Wi-Fi (or after a minute without Wi-Fi), then goes dark (#36).
- **Switching off is now silent:** three red flashes and no sound, from the heart or from the page (#36).
- **Hear a limit before bedtime.** A **Test** button next to the night mode's Maximum volume plays a short sound at that level, even during the day. Music pauses and comes back (#38, #9).
- **The page can turn the speaker down.** Until now only the knob could. The page can now lower the sound below the knob's level, never raise it above; turning the knob takes over again (#34).
- **Night mode's Maximum volume and the sleep timer's fade now work on the speaker too**, not only on headphones. If your Jooki suddenly plays quieter during its night hours, that is why: change it in *Settings → Night mode*.
- **The sleep timer stops at the end of the song.** It now says **End of song** for music and **End of chapter** for audiobooks, and Spotify and Deezer really stop there (#35).
- **Home Assistant no longer cuts the music.** When it connected, its welcome sound took the song's place, and Play or the token then played that sound again. The song now stays, playing or paused. The same fix brings a song back in its place after any other system sound (#28).
- **The player stopped flickering.** The whole page was redrawn every second while a song played (#29).
- **A safer update.** If a new version starts but its program does not, the Jooki now goes back to the previous version by itself after five minutes, without opening it. An update is only kept once the page answers.
- For the tinkerers: the global LED driver is `/j/ht/output/raw_write` register 34, checked by read-back (docs/29). Shuffle uses Park-Miller seeded from `/dev/urandom`: the old generator lost bits in Lua's doubles. #34 adds an optional ESP32 `SetVolume` command (`volume_api` 2), a parent ceiling on one global scale, and reproducible ESP32 / MIPS build scripts in `tools/firmware` (docs/30, docs/31). **No firmware is shipped**: without `volume_api` 2 the kids limit stays the factory one and the new slider is hidden. The speaker now goes through a `softvol` on `Softmaster` (`/etc/asound.conf`, docs/30). `oj-guard.sh` (S95) and the commit hook of `openjooki-selfupdate.sh` wait for the core's page (docs/15). `audio_ctrl` has one pipeline, so a system sound replaces the song: it comes back with `play` and a seek, not `cont`.

## OpenJooki 2.4.21 (6 November 2026) — Play from other apps
- **Play from other apps (UPnP / DLNA)** (#29). The Jooki can now play music sent from an app on
  your phone or from a music server at home, over your Wi-Fi: BubbleUPnP (Android), mconnect
  (iPhone), a NAS, or an app that lets TIDAL or Qobuz play on other speakers. Switch it on in
  Settings, *Play from other apps*; the Jooki then shows up in those apps under its name. It plays
  MP3, FLAC, Ogg and WAV (not AAC: most apps convert by themselves), from `http://` addresses
  only. The heart button, the page
  and the volume work as usual, and a token put on takes over. Off by default.
- For the tinkerers: a UPnP AV MediaRenderer:1 in the core, no new program. SSDP on UDP 1900
  (answers M-SEARCH, announces itself at start, on a new address and every 30 s like the `.local`
  name), the descriptions and the SOAP control under `/upnp/` on the page's own web server,
  AVTransport (set URI, play, pause, stop, seek), RenderingControl (volume and mute = the Jooki's
  volume, limits included), ConnectionManager, and GENA events (LastChange) sent without ever
  blocking the loop. The song is an `http(s)` address handed to `audio_ctrl` like a web radio
  (`now.service = "UPNP"`); an `https` address is refused at once (fault 714: the image has no GIO
  TLS module, `uridecodebin` could not open it), and a song the player cannot play
  (`/j/audio/input/error`, so far ignored) now ends as STOPPED, so the app moves on. TIDAL itself (TIDAL Connect) is only for licensed makers. New
  `audiocfg.upnp`, `services.upnp`, `adapters.upnp`; bench suite `test_upnp.py`, checked as well
  with Home Assistant's DLNA library (`async_upnp_client`, strict mode).

## Wi-Fi page (7 November 2026)
- When the Bluetooth link to the Jooki comes back without its set-up service, the
  [Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html) no longer says a bare
  *Something went wrong*. It says the Jooki may have joined the Wi-Fi already (it ends its Bluetooth
  set-up once it has), to look for a device named *jooki…* in the internet box, and what to do
  otherwise. Only closing the Jooki list without a choice still shows nothing. Test W15.

## OpenJooki 2.4.20 (6 November 2026) — Louder headphones
- **Louder headphones** (#10). Wired headphones can sound quiet on a Jooki 2, even with the knob
  all the way up: the original Jooki keeps them low. A new switch in Settings, *Louder
  headphones*, makes them louder. It only works with *Limited volume (kids mode)* off: with kids
  mode on, the headphones stay as quiet as before. Turn the volume down before putting them on.
- For the tinkerers: the headphones are the only output of the X1000's own codec (card 0; the
  speaker goes through the ESP32). Muuselabs caps their volume at -3 dB (softvol `Softmaster`,
  plus `toysafe_factor 0.3` with kids mode on) and leaves the codec's `MERCURY Playback Volume`
  at 31 (0 dB) of 63. The switch sets it to 37 (+6 dB) while `TOY_SAFE_OFF` is set, and back to
  31 otherwise; the core says it at every boot (the factory start script restores what
  `alsactl store` last saved) and before `toy_safe_update.sh` stores the mixer. New shell action
  `hp_gain` (two values only), `audiocfg.hp_boost`.

## OpenJooki 2.4.19 (6 November 2026) — Home automation, without the hiccup
- **Tokens and buttons keep working with Home automation on** (#28). In 2.4.18, with *Home
  automation* on in Settings, the Jooki stopped hearing its tokens and its heart button, and Home
  Assistant stopped hearing it, about half a minute after it was switched on (and each time the
  switch was turned on or off). Only turning the switch off and restarting brought it back. Sorry!
  It now keeps working, and Home Assistant stays connected.
- For the tinkerers: turning the network listener on or off restarts the broker
  (`S57_oj-security.sh`; mosquitto 1.6 cannot add a listener on reload), and since 2.4.18 the core
  does it once the Wi-Fi has an address. The closed hardware controllers (`gpio_ctrl`, `ht_ctrl`,
  `esp32_ctrl`) leave with exit 0 when the broker goes and `ml-launch-controller.sh` only restarts
  a crash, so they stayed gone. The script now waits for them to leave and starts them again the
  way `ml-start-app.sh` does (only a controller with no launcher left, so never twice), and it
  no longer restarts the broker when the config did not change. New bench suite
  `test_mqtt_lan.py`: the real script under busybox, a real mosquitto and stand-in controllers
  that leave like the real ones.

## OpenJooki 2.4.18 (5 November 2026) — Home Assistant after a restart
- **Home automation stays on after a restart** (#28). With *Home automation* on in Settings, Home
  Assistant could connect only until the Jooki was switched off: after a restart the switch still
  said on, but the Jooki no longer let anything in from the network. It now opens again by
  itself about half a minute after the Wi-Fi comes up, and again if the Jooki gets a new address.
- For the tinkerers: the LAN listener is bound to the Wi-Fi address, and `S57_oj-security.sh`
  runs at boot long before DHCP gives one (`udhcpc -b`), so it left the listener out. The core
  (services.security, on the `network.status` timer) now re-runs the script once the Jooki is
  online (chip connected, address known, default route present) and whenever the address changes;
  once per address, so the broker restarts at most once per new address. Home Assistant needs
  the login shown on the page (user `jooki` and the password): an integration that connects
  without one is refused.

## OpenJooki 2.4.17 (3 November 2026) — The page always comes up
- **The Jooki's page no longer disappears when the card's music space is worn out** (#27). If the
  part of the SD card that holds the music could not be written any more, every address of the
  Jooki answered "404 Not Found", even though the Jooki was on the Wi-Fi. The page now always
  comes up, so you can still see what the Jooki is doing and update it.
- For the tinkerers: `setup_web_dirs` (core/adapters/shell.lua) links the page into
  `/tmp/web_ctrl_dirs/public` before it makes `uploads/` and `artwork/` on the content partition.
  A failing `mkdir` there used to exit before the first link, leaving an empty docroot.

## OpenJooki 2.4.16 (2 November 2026) — Updates in half the time
- **Updates take about half the time** (#26), the work of oresh, thank you! The Jooki used to
  unpack the new version twice just to learn what to compare it with, then read it back in small
  pieces. On our Jooki 2 the install step went from about 9 minutes to under 5, starting with this
  very update. The check is as strict as before: every byte is still compared before anything
  changes.
- For the tinkerers: `make-release.sh` writes `img_sha256` and `img_size` (the decompressed image)
  into `version.json`. `openjooki-selfupdate.sh` takes them from the manifest when its `file` is
  the image being installed (the `.gz` itself is checked against the same manifest's `sha256`
  first), and falls back to the two decompressions for direct installs and older releases. The
  read-back goes in 1 MiB blocks; a partial last block goes through a second `dd`, since the
  Jooki's busybox has no `head -c`. Tried with `--dry` on a Jooki 2: 279 s instead of 527 s, and on
  a file one byte short of a whole MiB the partial-block read-back gave the right SHA-256.

## OpenJooki 2.4.15 (2 November 2026) — Picks up where it stopped, for real
- **A Spotify character can pick up where it stopped** (#24), the work of sbfnk (#25), thank you
  so much! Taking the character off and putting it
  back used to start its playlist from the beginning every time. Switch on *Pick up where it
  stopped*, on that playlist's page or on the character's sheet in Tokens, and it continues where
  it stopped, 15 seconds back, even after another character, or after the Jooki switched off with
  the character still on it. If the playlist was played on the phone since, the character goes
  on from the phone's place instead. Each character has its own switch. When new episodes have
  been added at the top of the playlist since, the Jooki finds the chapter it stopped in: it skips
  ahead in silence for a few seconds until that chapter comes. This switch replaces the
  *Audiobook* switch that 2.4.14 put on Spotify playlists: with it, Spotify still started the
  playlist from its first track.
- For the tinkerers: playlists gain `resume` (v1 `PLAYLIST_UPDATE`, v2 `playlist.update`). With
  it, the place goes to `resume.json` next to the audiobooks' (`preset`, the track as `id`, `pos`):
  every 30 s while it plays the time in the track is noted, counted on from Spotify's last
  `position`, and each new track asks `spotify_ctrl` for a preset (`save_preset`); the save timer
  writes it every minute. Taking the token off asks for a preset before pausing and writes at once.
  Putting the token back sends `cont`, which moves the account's playback to the Jooki. When
  Spotify then reports that playlist, it goes on from there; when it reports another one, or
  nothing within 5 s, the saved track starts at its time in one request, through `spotify_ctrl`
  patched for it. When the Jooki already plays another Spotify playlist, the saved place starts
  at once. The place keeps the track's title and album too (`album` in `resume.json`): a track that
  starts with another title or album, because tracks were added above it, is skipped (`next`,
  muted) until the saved one, at most 60 tracks or 90 s, and then the time is sought
  (`streaming.place_found`; `streaming.place_lost` when it is not found).
- Spotify starts a preset at the top of its playlist, whatever track the preset names. The update
  therefore patches the Jooki's own `spotify_ctrl` (`tools/openjooki/spotify_direct.py`, the
  original kept as `spotify_ctrl.openjooki-orig`): an 84-byte payload on `play_preset` (the
  playlist URI null-padded to 64 bytes, then five little-endian 32-bit words: track index, 0, time
  in ms, 0, 0) goes to the Spotify library's own entry for a context at a track and time; any other
  payload is a preset, as before. The patch is made only for the 2022 firmware's build, checked by
  its SHA-256, and writes `/jooki/lib/spotify-direct` for the core. With any other build nothing
  changes, and a saved place plays its preset and seeks once Spotify plays, from the playlist's
  first track.

## OpenJooki 2.4.14 (2 November 2026) — A story picks up where it stopped
- **A Spotify character can resume where it stopped** (#24, asked by sbfnk): open its playlist
  and switch **Audiobook** on. Taking its token off keeps the place, and next time it starts again
  on the same song. Not always at the same second: that part is up to Spotify. Off by default.
- For the tinkerers: Spotify's own daemon always starts a preset from its beginning
  (`SpPlayPreset` with `playback_position` 0, in Muuselabs' closed binary), so the core asks it
  for a new preset (`save_preset`) when such a token comes off and keeps it in the playlist.

## OpenJooki 2.4.13 (2 November 2026) — Shuffle your way
- **The heart no longer switches off by accident** (#20): when *Short press on the heart* does
  something (**Next song** or **Pause / play**), it must be held **5 seconds** to switch the
  Jooki off, not 2. A small child pressing a bit too long keeps the music. With **Nothing**, it
  stays 2 seconds, as on the original Jooki.
- **Shuffle and repeat, playlist by playlist** (#22, asked by vojtechj and sbfnk): in a playlist,
  **Shuffle** and **Repeat** can be its own, or **As in Settings** (the default, so nothing
  changes until you choose). The player's shuffle and repeat buttons now change the playlist
  that is playing.
- **Shuffle starts on a random song** (#22): with shuffle on, a token starts its playlist on a
  new random order, not on the last song played. Put the same token back and the song goes on.
  Audiobooks still go on where they stopped.
- For the tinkerers: `shuffle_mode` / `repeat_mode` in a playlist (`PLAYLIST_UPDATE`, v2
  `playlist.update`; `"settings"` removes them).
- The guide now describes the heart as it really is (#21): white (a little blue) when on,
  orange for a low battery (it can look greenish), and still lit while the Jooki switches off.

## OpenJooki 2.4.12 (1 November 2026) — Headphones are back
- **Wired headphones work again** (#19): since 2.1.3 OpenJooki kept the speaker on, even with
  headphones plugged into the USB-C port. They play again, as on the original Jooki, with a
  USB-C to jack adapter that has **no chip inside**. New in *Settings*: **Headphones detected**,
  to see whether the Jooki finds yours. Most adapters sold today have a small sound card inside:
  those, and USB-C headphones, can't work on a Jooki.
- For the tinkerers: the ESP32 reads the headphones on the port's CC line, a line only pulled
  up by `usb_mux`; on battery it read "plugged" with nothing there, which is why 2.1.3 switched
  the detection off. Now as Muuselabs' `player.lua`: `usb_mux` set to 1 on battery, the next
  reading skipped, two readings in a row to switch, the speaker at boot. Config
  `headphone_jack = false` keeps the speaker.

## OpenJooki 2.4.11 (30 October 2026) — Keep the story going
- **Keep playing when a token is taken off** (#17): *Settings → Keep playing when a token is
  removed*. Off by default: taking a token off still pauses, as on the original Jooki. Added by
  oresh (#18), thank you!
- **Two NFC stickers in a row**: the Jooki often does not notice the second one, even a
  different sticker, until a real Jooki token has been on it (#15). The page and the guide now
  say so; **Make it a real Jooki token** avoids it.
- For the tinkerers: `continue_on_token_removal` in `audiocfg.json` (`SET_CFG`, v2
  `device.set_config`). The ESP32 logs a foreign tag only when its read error changes
  (`hw_nfc.c`), not when its UID does (`docs/23` §1).

## OpenJooki 2.4.10 (28 October 2026) — Many songs, one list
- **Adding several songs from the library is easy again** (#13): in *From the library*, ticking
  a song no longer sends the list back to the top. Fixed by oresh (#14), thank you!

## OpenJooki 2.4.9 (28 October 2026) — The track knob, your way
- **The track knob, your way** (#11): *Settings → The track knob*. **Next / previous song** is
  back as the default, as on the original Jooki (in 2.4.8, holding it halfway always wound the
  song). **Both (halfway winds)** is the 2.4.8 behaviour. **Wind the song**: the knob only winds
  the song, held halfway or all the way, and the heart can change the song.
- For the tinkerers: `knob_mode` in `audiocfg.json` (`song`, `both`, `wind`; `SET_CFG`, v2
  `device.set_config`). In `wind`, a short turn all the way winds once by 10 s.

## OpenJooki 2.4.8 (28 October 2026) — Ideas from a dad
Ideas from a dad whose daughter got her Jooki for her second birthday (thank you, vojtechj).
- **A new playlist straight from a token** (#12): tap the character in Tokens, then
  **+ New playlist…** in its list. The playlist is made for that token and opens, ready for music.
- **The heart can skip a song** (#11): *Settings → Short press on the heart*: **Nothing** (as
  before), **Next song**, or **Pause / play**. Held two seconds, it still switches the Jooki off.
- **Hold the track knob halfway to wind a song** forward or back (#11). Turned all the way, it
  still goes to the next or the previous song.
- For the tinkerers: the knob's halfway zones reach the bus as `/j/gpio/input/fwd` and `rew`
  (`esp32_ctrl.c`); the core read `rev`, so winding back was never seen. After 1 s held, 10 s
  per half second. The heart's choice is `heart_press` in `audiocfg.json` (`SET_CFG`, v2
  `device.set_config`).

## OpenJooki 2.4.7 (26 October 2026) — What the Jooki's source taught us
- **Forgot the parent code? A gesture that works.** The old one (hold ◀ and ▶ together) could
  not be done: on a Jooki 2 they are the two ends of one knob. Now: turn the volume all the way
  down, then hold the track knob to the left for ten seconds ([Use it](guide/use.md)).
- **The battery never runs flat mid-song any more.** The Jooki switches itself off cleanly a
  little earlier (3.50 V), before the battery chip cuts the power at once, which can damage the
  memory card. Plugged in, it never switches off for a low battery.
- **Audiobooks: ±15 seconds** in the player, to go back a little after a nap. Shuffle and repeat
  are no longer shown where they do nothing (an audiobook, a radio).
- **Repeat this one**: the repeat button now goes off, all, this song.
- **The lights**: the network check no longer cuts the light signals short (a red flash for an
  empty token, for example).
- **Bluetooth**: a speaker found without a name can be connected.
- **What the heart's colours mean**, from the Jooki's own source: orange = battery low, blinking
  red = very low, orange or red on the charger = the battery does not charge
  ([the lights](guide/lights-and-battery.md)).
- For the tinkerers, all read in Muuselabs' source: `ht_ctrl` keeps the top 4 bits of each light
  value (night mode is off, not 5 %); the temperature is a fixed 40 °C on a Jooki 2 (the overheat
  rule never fires); airplane mode is the knob held on *Previous* (on) or *Next* (off) at
  start-up; the factory test tokens read as "decimal hex" (0x0410 = test.10); and holding the heart
  ten seconds counts in the HT chip, where more than nine, plugged in, starts a factory reset (not
  checked on our Jookis). Details in docs/24.

## SD card tools (28 October 2026) — every card reader, and a brand-new Jooki
- **Windows: the card shows up, whatever the card reader.** The tool only looked at USB card
  readers and the ones Windows calls "SD". The readers built into many laptops (Realtek, for
  example) go by another name, so the card was never offered ("No card found"), although
  Windows showed it as a removable disk. Now every card Windows calls removable is offered;
  the computer's own disk and external hard disks are still kept out. Thanks to vojtechj for
  the report and the screenshots (issue #8).
- **A brand-new Jooki, never on your Wi-Fi?** No need for the old app, and no need to open it:
  the [Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html) gives it your Wi-Fi,
  then [install OpenJooki](guide/install.md). Said now in the README, the install guide and
  the Questions.
- **The original Jooki card, said right.** The tool said the original program could no longer
  be set up from a phone. In fact the old official app is no longer maintained but still works
  on some phones: the tool, the SD card page and the Questions now say so. The tool's window is
  now called "The Jooki's SD card", whatever you choose.
- **Mac (23 October): the window shows its words again.** Since 29 September its titles, texts
  and buttons stayed empty, on every Mac (issue #7).
- For the tinkerers: Windows puts built-in readers on a SCSI bus, so the tool now trusts the
  disk's "Removable media" type, whatever the bus. A removable disk that `Get-Disk` does not
  list is taken from `Win32_DiskDrive`, its exact size asked from the disk itself, and its
  volumes locked through WMI before the write. `JOOKI_SD_TEST=cards` shows how Windows sees
  every disk. Checked on 23 simulated disks and, on a virtual 8 GB FAT32 card, a full write of
  the original card read back, through both paths.

## OpenJooki 2.4.6 (26 October 2026) — A sticker becomes a Jooki token
- **A sticker becomes a real Jooki token.** In Tokens, tap an NFC sticker, then **Make it a real
  Jooki token**: from an Android phone, hold it against the phone; from an iPhone, the page gives
  what to write with an NFC app. Then taking it off pauses, it works twice in a row, it works on
  any Jooki, and it keeps its name, picture and playlist ([Use it](guide/use.md#tokens)).
- **Spotify**: "Forget this device" in the Spotify app removes the Jooki's own account, whichever
  account does it; the questions say how to get it back ([questions](guide/questions.md)).
- Thanks to Muuselabs, who published the Jooki's source in October 2026: it confirmed the token
  format and how the Jooki keeps its Spotify account.
- For the tinkerers: `docs/tokens.html` (Web NFC) writes the flat-token code 512 for the sticker's
  own UID; `library.ops.retag` moves a foreign tag's playlist from `tag.<UID>` to `flat.<UID>` the
  first time it comes back as a genuine token; `test_tokens_page.py` in CI and nightly; docs/23 §7.

## OpenJooki 2.4.5 (25 October 2026) — Installs on a weak Wi-Fi
- **Installing and updating on a weak Wi-Fi.** The new system (about 40 MB) used to start again
  from zero every time the connection dropped, so a Jooki far from its internet box could never
  finish. Now each try goes on from where the last one stopped.
- **The Install button reaches every Jooki.** The small tab it opens was closed at once, sometimes
  before a slow Jooki had even heard the command, and the install then never started while the
  page said it was done. The tab now shows the Jooki's `ok`, and the waiting screen has
  **See what my Jooki is doing**: the install, line by line.
- The install log (`http://` + the Jooki's address + `/openjooki-status.txt`) can be read on a
  Jooki with its original program, it explains why a download failed, and an install started
  twice at once runs only once ([questions](guide/questions.md)).
- Thanks to the parent who went through every step with us until their Jooki got there.
- For the tinkerers: `openjooki-ota.sh` downloads the image with `curl -C -`, up to 30 tries; a
  server that cannot resume (curl's exit 33) starts again from zero, and a file whose sha256 is
  already the manifest's is kept (`test_updater.py` section 8: the real curl under busybox against
  a server that cuts every answer). `b.sh` takes a lock in `/tmp/openjooki-install`, writes curl's
  own error to the log, and links the log into `/tmp/web_ctrl_dirs/public`: the factory `web_ctrl`
  only serves the links made at start. The factory `/ll` refuses commands over about 100
  characters ("Invalid request").

## OpenJooki 2.4.4 (19 October 2026) — The Jooki's own Spotify account
- **Settings → Spotify: the Jooki's own Spotify account.** Spotify only remembers the first
  account that sets the Jooki up. Another account can play on it too, but only until the Jooki
  restarts: then it goes back to its own account, and tokens play on that one. In a home with
  several Spotify accounts, a token could then stop the music of another Spotify speaker playing
  on that account. The new *Settings → Spotify* page shows which account is the Jooki's, says
  when another one is playing, and **Change the Jooki's account** makes the next account that
  picks the Jooki in the Spotify app its own, even after a restart
  ([Use it](guide/use.md#spotify)).
- Thanks to the parent who saw a token stop their hi-fi, and narrowed it down to "after the
  Jooki restarts" with careful tests on their own Jooki.
- For the tinkerers: this is the original `spotify_ctrl`'s own rule, not a change in OpenJooki: it
  writes `/data/spotify/credentials.bin` only when an account reaches it with no account at all
  (`CallbackNewCredentials: User switching from '' to '<id>' (Primary user)`); a ZeroConf login
  over an existing account is never saved, and the daemon logs back into the saved one at every
  start. The core reads the account name from the head of that file at boot and after every login
  (`state.spotify.saved`); `spotify.forget_account` (v2) / `OJ_SPOTIFY_FORGET` (v1, parent code)
  runs the shell action `spotify_forget`: stop the daemon, remove the file, start it again as
  `S51_ml-start-app-audio.sh` does. Changes of `state.spotify` now reach the page in v1 partial
  states (before, only in the full state). Spotify's device id is `sha1` of the Jooki's MAC address.

## OpenJooki 2.4.3 (15 October 2026) — The Wi-Fi at every start
- **The Jooki finds its Wi-Fi by itself at every start again.** Since 2.0.9 a Jooki could stay
  offline after each start, side dots chasing orange, until someone gave it its Wi-Fi on the
  Wi-Fi page. At start the Wi-Fi chip only looks at the networks before the first empty slot,
  and OpenJooki forgot Muuselabs' own network, which sat in the first slot. OpenJooki keeps it now.
  A Jooki already in that state needs one repair on the Wi-Fi page: **Forget** every network,
  then give it your Wi-Fi again ([questions](guide/questions.md)).
- **Your Wi-Fi password no longer stays in the Jooki's logs.** When it was given a network, the
  Wi-Fi chip wrote the password into the log on the memory card. The Jooki no longer keeps those
  lines, and wipes the ones already there at its next start.
- The Wi-Fi page and `jooki_wifi.py` say to give the near network again after forgetting one,
  and the guide's advice to forget the far networks now says the same.
- Thanks to Sebastian Funk ([@sbfnk](https://github.com/sbfnk)), who found the first-slot
  problem on their own Jooki, traced it in the chip's start-up log, and sent the fixes for it and
  for `jooki.py` below.
- For the tinkerers: `services.network` no longer runs `wifi_forget_factory` (removed from
  `adapters.shell`). The chip's start-up log, how to capture it, and what it says are in
  `docs/20-network-health.md`. `syslog-ng.conf` drops the chip's slot dumps (`WCM_NVS: [idx N]
  settings:` and the hex lines after it) and `log_cleanup` wipes them from `jooki-*.log` and
  `syslog-ng.old.log` at boot.
- `jooki.py patch webui` and `patch switch` wait up to 10 minutes for the Jooki to come back after
  switching partitions, instead of three, and say every 30 s that they are still waiting. A Jooki
  whose Wi-Fi starts slowly came back after they had given up; they then tried to switch back over a
  connection they no longer had and left an uncommitted trial, which the next restart rolled back.
  When the Jooki stays out of reach, they now say that the trial is still armed and what a restart
  does, and send nothing more. The installer says the same.

## OpenJooki 2.4.2 (12 October 2026) — Updates check their own tools
- **Seven more sounds behind the voice** in Jookistory (already online, the studio lives on the
  site): *The sea* (waves that swell and withdraw, a gull now and then), *Fireside* (crackles, a
  pop), *Stream* (running water, a frog), *Castle* (drops that echo in the halls, a draught),
  *Train* (the wheels on the rails, a whistle far away), *Farm morning* (hens, the rooster, a cow)
  and *Snow* (a muffled wind, sleigh bells far away). All made by the page, like the first three.
- **Finding the second to cut, without listening to the whole page.** In Jookistory's *Cut* (advanced
  mode): a cursor runs along the wave while it plays and the button says where it is; tap the wave to
  listen from there; *The start, 10 s* and *The end, 10 s* play just those. On the pages list, *Listen*
  now says where it is too (*Stop · 3:12 / 15:00*).
- For the tinkerers: `ambience()` in `docs/studio.html`, `AMBS` has ten kinds; seven pictures
  copied from `webui/tokimg/` into `docs/img/studio/`. The cutter: `playCut(from, to)`, `cutPos()`,
  the cursor drawn by `drawCut` on each animation frame.
- **Updates check their own tools.** From this version on, before it runs the two small
  programs that install an update, the Jooki checks that they are exactly the ones of that
  version. If one is not, it installs nothing and says so.
- For the tinkerers: `version.json` gains `ota_sha256`, `selfupdate_sha256` and `o_sha256`
  (`scripts/make-release.sh`), and the release carries `openjooki-ota.sh` and
  `openjooki-selfupdate.sh` (`scripts/publish-release.sh` downloads them again and compares).
  `o.sh` and `b.sh` read `version.json` first, take each script from the release (Pages when the
  release has no copy with that sha256), and refuse a mismatch: *updater rejected, nothing changed*,
  exit 3, the old scripts kept. A release without these fields (2.4.1 and before) still gets the
  Pages copies, unchecked, with *updater not verified* in the log. `check_versions.py --manifest`
  and the bench suite `test_updater.py` (busybox, in CI) guard it.
- For the tinkerers: `docs/img/studio/LICENSE.txt` carries the Fluent Emoji MIT notice next to
  Jookistory's pictures; `lame.LICENSE.txt` now says its sha256 is the one of `lame.min.js`, not
  of the npm tarball.

## OpenJooki 2.4.1 (7 October 2026) — Send to the Jooki, after a long reading
- **Send to the Jooki, after a long reading.** A story sent from Jookistory could vanish: the
  phone came back to the Jooki's page by itself, and no playlist appeared. The Jooki's tab had
  slept behind Jookistory for the whole book; its link to the Jooki looked open and was dead, and
  the story fell into that hole. Now the page first makes sure the Jooki answers (and connects
  again if not), only then makes the playlist, asks once more if the Jooki stays silent, and
  tells Jookistory only when the story really is there. Jookistory says *Sending to the Jooki…*,
  closes itself once the story has arrived, and if the Jooki could not take it, says so and keeps
  the story so you can try again or keep the file. A second tap while the first is on its way
  no longer vanishes either.
- For the tinkerers: `whenAnswering` in `05-connection.js` (ask for the state, 5 s, connect
  again, four times); `storyArrives` in `08b-story.js` answers the studio `oj-story-got` or
  `oj-story-failed` after the fact, and looks for a playlist already made before asking again.
  A story's playlist is born an audiobook (`PLAYLIST_NEW` with `audiobook: true`): the answer to
  a separate `PLAYLIST_UPDATE` could pass for the end of the first page's upload. Test E31 plays
  the dead connection with Playwright's `route_web_socket` (e2e = 107).

## OpenJooki 2.4.0 (7 October 2026) — From the book to the token, a story as one file, sounds behind the voice
- **From the book to the token in one go.** When a story arrives from Jookistory, the page asks
  *Which token starts this story?* and waits: put a flat token or an NFC sticker on the Jooki, it
  is picked by itself (or choose it in the list, or *Later*). The same works in a playlist's
  *Choose the character* sheet. In Jookistory, *The book's cover*: take a photo of it, and it
  becomes the picture of that token (flat tokens and NFC stickers; the characters keep their
  figure). The cover also travels inside each page's file.
- **Labels for the books.** On the *Tokens* tab, *Print the labels*: one round label per token of
  its own (25, 30 or 40 mm), with its picture, its name and the story it starts, to print, cut out
  and stick on the book over its NFC sticker.
- **A story is one file.** *Send or save the story* now gives a single file, `Title.zip`, with
  the pages, the cover and a small description. Grandma sends it by message; at home, on the
  playlists page, *Open a story* (next to Jookistory) makes it a playlist with the right title,
  the pages in order, an audiobook, and asks which token starts it. The file also goes through
  *Add files* in a playlist, or dropped on the page from a computer.
- **Invite someone far away to read.** In Jookistory, on the first screen: a QR code and *Send
  the link*, so Grandma opens the studio without typing anything.
- **A sound behind the voice.** Rain, forest or night under the whole story, made by the page
  (no file, no rights), well under the voice. *Falls asleep at the end*: no sound after the last
  page, the voice fades away and the ambience dies down slowly.
- **Sound effects while reading** (advanced mode): knock, thunder, owl, magic, wind; tap one while
  reading a page, it is put in the story at that very moment.
- For the tinkerers: `webui/src/08c-story-file.js` reads the zip in the browser (stored entries,
  or deflated ones through `DecompressionStream`); `watchToken` in `08b-story.js` watches
  `state.nfc` and the tokens' `seen` counts; `coverToToken` sends a 128 px circle of the cover as
  the token's photo (`TOKEN_SET_IMAGE`); `#/tokens/labels` prints with `@media print`. The
  studio's message is `v: 2` with an optional `cover`. Tests E28 to E30 (e2e = 101).

## OpenJooki 2.3.2 (5 October 2026) — Jookistory, and a story is never shuffled
- **The story studio has a name: Jookistory.** Its card on the playlists page says so.
- **A story is never shuffled any more.** Its pages, added by hand with *Add files* (the files
  saved from Jookistory), now go in order whatever order the phone hands them over, and their
  playlist becomes an audiobook by itself: it resumes where the child stopped and is never
  shuffled. (A story sent with *Send to the Jooki* already was.)
- **Shuffle in the Spotify app no longer shuffles the tokens.** Shuffle or repeat switched on in
  the Spotify app, while Spotify played on the Jooki, became the Jooki's own setting: afterwards
  every token's playlist was shuffled, and nothing said why. The Jooki's *Shuffle* and *Repeat*
  (in *Settings*) now only change when you change them there.
- Files chosen together with *Add files* go in name order.
- In Jookistory: a silence before the reading and before the sound at the end of the page
  (1, 2 or 4 seconds, your choice).
- For the tinkerers: `services.streaming` ignores the Spotify daemon's `set_cfg` (test SP11);
  `pickedFiles` in `webui/src/08-uploads.js` sorts a pick with the page's collator and recognises
  a story by its file names, `01 Title.mp3`, `02 Title.mp3`… (test E27).

## OpenJooki 2.3.1 (5 October 2026) — Record a story, easier to find
- ***Record a story* is easier to find.** It was a button at the very bottom of the playlists
  page, under all the playlists. It is now a card of its own, right next to *New playlist*.

## OpenJooki 2.3.0 (5 October 2026) — read a story yourself, the Jooki plays it back
- **Read a story yourself, the Jooki plays it back.** On the playlists page, *Record a story* opens
  the story studio on your phone: give the story a title, read it page by page, choose the sound
  that tells the child to turn the page (a little bell, chimes, a music box, or none). The studio
  checks your voice (too loud, too far, noise around), sets every reader at the same volume and
  cuts the silences. *Send to the Jooki* brings the story back as a playlist, as an audiobook: it
  resumes where the child stopped. Give it a token, and Grandma reads the bedtime story.
- **A grandparent far away can read too**: the studio is a page of the OpenJooki site, it works
  without a Jooki. *Send or save the story* gives one file per page, to send by message; at home,
  *New playlist*, then *Add files*.
- An *Advanced mode* in the studio: cut the start or the end of a page, continue a page, a
  shorter or longer pause after each page.
- Nothing is sent anywhere: the voice stays on the phone until it goes to the Jooki. The phone
  needs the Internet to open the studio; the Jooki does not.
- For the tinkerers: the studio is `docs/studio.html` (https, hence the microphone; the Jooki's
  page is http and has none). It measures the take (voice and noise levels, clipping), filters and
  levels it (high-pass 90 Hz, compressor, about -19 dB), resamples to 44.1 kHz and encodes each
  page as MP3 mono 96 kbps with lamejs in a Web Worker; the end of a page (silence, sound, pause)
  is encoded once and put after the voice, frame after frame. The draft lives in IndexedDB. The
  page opens it with `window.open(…/studio.html#jooki=<its origin>)`; the studio answers with
  `postMessage({type: 'oj-story', title, files})` to that origin only, the page accepts it from
  `https://guillain-rdcde.github.io` only, answers `oj-story-got`, creates the playlist and
  queues the files (`webui/src/08b-story.js`, test E26).
- The page's own text and the guides now say how long an update really takes: ten to twenty minutes.
- The install page (guillain-rdcde.github.io/OpenJooki) no longer has an *Update* button: it had
  stopped working with 2.1. Updating is done from the Jooki's own page, *Settings > Update*.
- The Wi-Fi page gives the Jooki's real address once it is connected (its own name, not always
  `jooki.local`).
- The guides were rewritten for the page as it is today (Use it, Update it, Questions, the lights).

## OpenJooki 2.2.7 (4 October 2026) — the update screen no longer looks stuck
- **The update screen no longer looks stuck for ever.** On a phone that went to sleep during an
  update (an iPhone above all), the page stayed on "Installing" long after the Jooki was back.
  It now finds the Jooki again by itself. If nothing has moved for three minutes, it says why
  that can happen and offers *Reload the page*, which stops nothing.
- For the tinkerers: the page asks for the state when it comes back in front and every ten
  seconds during an update, and connects again when nothing answers (iOS drops a sleeping tab's
  WebSocket without a close event); the phone that started the update remembers it
  (`localStorage oj.upd`) and shows it again after a reload. The page's script (3 000 lines in
  one file) is now edited as 28 small files in `webui/src/`, put end to end by `webui/build.py`
  into the same single `app.js` the Jooki serves.

## OpenJooki 2.2.6 (3 October 2026) — tidied inside, and a handful of fixes
- **Shuffle really shuffles.** A playlist played in the same "random" order after every start.
- **Dutch names for the characters.** The Dragon, the Fox and the others showed up in French on
  a page in Dutch.
- **An audiobook says at once where it will resume.** The "will resume at chapter…" line was
  missing just after opening the page.
- **A change made right after another one shows at once.** Renaming twice in a row, or adding two
  things quickly, could leave the page one step behind until something else happened.
- **The parent code guards every way of sending a command to the Jooki**, not only the page.
- In English and Dutch the page no longer puts a French space before a colon ("Playlist : X").
- **A big tidy-up inside**, nothing visible: about 2 000 lines of old code removed, the same thing
  written once instead of several times, many more automatic tests.
- For the tinkerers:
  - the parent-code gate also answers the v2 channel (`/j/web/v2/cmd`: `"code"` in the envelope,
    error `forbidden` / `PARENT_CODE_REQUIRED`);
  - the shuffle seed comes from the clock at start-up (it was never set);
  - the full v1 state carries `bedtime.resume` like the partial updates;
  - the loop wakes up when the state-publication window ends, instead of at the next event;
  - the updater's addresses come from the configuration (`update_manifest_url`,
    `update_script_url`, restricted to our GitHub or 127.0.0.1): the bench no longer reaches
    GitHub and the CI no longer runs the real `o.sh` as root;
  - the 1.x patched program and its tooling are retired (ADR-0012): `lua_patches.py`, `patches/`,
    the 1.x bench and `jooki.py`'s `playlist` / `music add` / `patch cut-cloud` / `patch harden`
    are gone; `patch webui` and `add-webui-to-image.py` require `--core`; the `player.lib` codec is
    `tools/openjooki/playerlib.py`;
  - the core: `services/util.lua`, `device` and `playback` split into sub-modules, timers by
    name, no file reading in `security`, one `device.update_config`, no private sub-tree
    published on v2, 250 unit specs;
  - dead code removed (unused kernel helpers, the shell actions `artwork`, `errorbeep`,
    `factory_reset` and `reboot`, the `mender` and `net.dhcp` subscriptions, three config keys,
    48 unused translations, the service worker that only unregistered itself, an abandoned Tk
    installer, duplicate copies of the device scripts);
  - the bench has one shared module and no fixed sleep; CI checks the version number, the
    page's size and syntax, and runs each suite as its own step; a nightly run adds endurance;
    releases are built and published by scripts (docs/28-release.md);
  - the release build cleans the free blocks of the firmware image until nothing of the Jooki
    it was built from is left (the new-card image was already checked for it);
  - tools: `openjooki-selfupdate.sh --force-model --dry` really is a dry run; `installer.py`
    checks the active partition and the twin sizes before writing; the "original card" tool also
    removes `/jooki/lib/core.lua`.

## OpenJooki 2.2.5 (3 October 2026) — Settings pages stay still
- **The pages inside Settings no longer blink.** Night mode, Update, Bluetooth, Wi-Fi and the
  other pages opened from Settings flickered, again and again, since 2.2.0: their small fade-in
  played each time the Jooki sent news, which is often. It now plays once, when you open the page.

## OpenJooki 2.2.4 (2 October 2026) — discs keep going behind another tab
- **A disc keeps converting while you do something else.** Left behind another browser tab, a disc
  seemed to stop: Chrome slows the timers of a hidden tab, after five minutes to one a minute, and
  the page waited up to a minute between two tracks. The steps now follow one another without a
  timer. If your browser's energy saver still freezes the tab, add `jooki.local` to its sites that
  always stay active (in Chrome: *Settings > Performance*).

## OpenJooki 2.2.3 (2 October 2026) — your FLAC discs, three times lighter
- **Your discs in FLAC, three times lighter.** FLAC and WAV files are now turned into MP3 on your
  computer or phone, in the page, before they are sent: an album takes about 100 MB instead of
  300, and goes over three times faster. Title, artist, album, track number and the cover are kept
  (the cover made small, 300 px). Quality: 256 kbps, or 192 / 320 in *Settings > MP3 quality*.
  Your FLAC files stay at home, untouched.
- **Drop a disc, get a playlist.** On a computer, *Add albums* (or drop the folders on the
  playlists page): each folder becomes a playlist named after its album, its tracks in the disc's
  order, ready to be given a token. The cover.jpg, .cue and .log files are left out.
- For the tinkerers: decoding by the browser (resampled to 44.1 kHz), encoding by lamejs 1.2.1
  (LGPL-3.0, `webui/lame.min.js`, `lame.LICENSE.txt`) in a Web Worker (`mp3-worker.js`), ID3v2.3
  tags written by the page. Nothing changes on the Jooki itself.

## OpenJooki 2.2.2 (2 October 2026) — http://jooki.local/ works every time
- **`http://jooki.local/` works every time.** Opening the page by its name often failed while the
  address (192.168.1.x) worked. The Jooki's Wi-Fi chip misses most of the questions "who is
  jooki.local?" that phones send to the whole network: one in five got through on our Jooki. Now
  the Jooki says its name by itself, every 30 seconds, and the phone remembers it. On a phone, type
  `http://` in front of `jooki.local`.
- For the tinkerers: unsolicited mDNS announcements (A, cache-flush, TTL 120) at once, 1 s and 3 s
  after getting an address, then every 30 s; questions written with name compression (A + AAAA in
  one packet) are now read, and echoed in full in unicast answers. Details in docs/20.

## OpenJooki 2.2.1 (1 October 2026) — a Christmas tree, dark or light
- **Dark or light, your choice.** The page already turned dark when the phone was in dark mode.
  Now *Settings > Appearance* lets you choose: *Automatic* (like the phone, as before), *Light* or
  *Dark*. The choice is kept on that phone only: each parent can have their own.
- **A Christmas tree, just for fun.** In *Settings*, *Christmas tree* makes the ring and the two
  side lights run through all their colours for 5 seconds, then they go back to normal. It changes
  nothing else. At night, with night mode on, it stays dimmed like every other light.
- For the tinkerers: message `OJ_PARTY {}`, v2 command `device.party` (not behind the parent
  code). The heart is left to the light controller.

## OpenJooki 2.2.0 (1 October 2026) — every flat token its own, a picture library, new Settings
- **Each flat token can start its own story.** The round flat tokens (a cat, an elephant, a
  rocket printed on them) all carry the same code, so the Jooki saw them as one single token and
  they all started the same playlist. Now each one is a token of its own: give the cat one story
  and the elephant another. Taking one off pauses, like any Jooki token. Until a flat token has a
  playlist of its own, it keeps playing the one all the flat tokens played before. The Thank-you
  token works the same way.
- **659 ready-made pictures for your tokens.** On the *Tokens* screen, a flat token, an amiibo or
  an NFC sticker gets a picture in two taps: *Choose a picture*, then pick one — animals, tales,
  vehicles, food, music, space… with a search that knows children's words. A token without a name
  takes the picture's name. *My photo* is still there for your own picture. The pictures are on
  the Jooki: no Internet needed.
- **A new Settings page.** Shorter: a card with your Jooki's name, battery, storage and version,
  then one line per setting, with its value at a glance. The details (night mode, Bluetooth,
  airplane mode, Wi-Fi, update, language, parent code) open on their own page. Small texts no
  longer touch the edges of the cards.
- For the tinkerers: per-token characters `flat.<UID>` / `thanks.<UID>` (codes 512 and 260),
  migrated at boot, falling back to the shared `Jooki.Flat` playlist
  ([docs/23](docs/23-nfc-tags.md) §4). A token's `image` is now checked by the core: `lib:<id>` or
  the page's own `/artwork/tok_<UID>.png?v=<n>`, nothing else. The pictures are Fluent Emoji 3D
  (Microsoft, MIT), 128 px WebP in `webui/tokimg/` (2.5 MB), served with a long cache by the core's
  web server, which now knows WebP. `jooki.py patch webui` sends that folder as one tar;
  `add-webui-to-image.py` writes it in one debugfs run.

## OpenJooki 2.1.5 (1 October 2026) — Spotify's album covers
- **Spotify's album covers on the page.** While Spotify plays on the Jooki, the page showed a grey
  disc instead of the cover: the page's own safety rules blocked pictures coming from Spotify.
  Covers now show, in the bar at the bottom and in the big player. Tested on a family Jooki with
  Spotify on an iPhone.
- For the tinkerers: the page's CSP now allows `img-src https://*.scdn.co https://*.spotifycdn.com`
  (the daemon sends `https://i.scdn.co/image/…`; a `spotify:image:<id>` would be turned into that
  address too). The test bench now tests the page as the Jooki serves it since 2.1.0 (the
  core's own web server, port 8090 on the bench) instead of an emulation of the old `web_ctrl`.
  That showed the core's web server could not restart on LuaSocket 3 (reuseaddr set before the
  socket existed): fixed with `tcp4()`, and if the port is ever busy at start the server now tries
  again by itself (5 s, then up to every 60 s) instead of staying down. The Jooki itself
  (LuaSocket 2.0.2) was not affected.

## OpenJooki 2.1.4 (30 September 2026) — night mode away from home
- **Night mode works away from the Internet.** The Jooki has no clock of its own: it takes the
  time from the Internet, and forgets it when switched off. On holiday, without the Internet,
  it did not know whether it was night, so night mode (low volume, dim lights, sleep timer) did
  nothing. Now, when you open the Jooki's page, it takes your phone's time. A Jooki that
  already knows the time is left alone. Tested on a family Jooki.
- **A new page: [Away from home](guide/travel.md)** — what works without Wi-Fi, what to do
  before leaving, and how to use the page on holiday.
- For the tinkerers: the page sends `OJ_TIME {utc}` at every connection (v2 `device.clock`, no
  parent code); the core runs `date -u -s @utc` only while its clock is before 2024. `SET_WIFI` /
  `device.set_wifi` are now refused with `WIFI_OVER_BLUETOOTH`: they ran the Jooki 1's
  `wifi_add_network.sh`, which never reaches a Jooki 2's Wi-Fi chip and first switched the voice
  to English. The page never used them. A network is given over
  Bluetooth ([wifi.html](https://guillain-rdcde.github.io/OpenJooki/wifi.html)).

## OpenJooki 2.1.3 (30 September 2026) — the real fix for no sound from the speaker
- **Fully fixes the Jooki going silent** (2.1.2 only half-fixed it). The Jooki v2 has no wired
  headphone jack, but it still reported one as "plugged" when nothing was there — so it sent the
  sound to a jack that does not exist and switched the speaker off. A token or Spotify then looked
  like it was playing, in silence, whatever you did with the volume, until you plugged in a cable.
  The Jooki no longer listens to that false headphone detection: the speaker stays on. (Bluetooth
  speakers and headphones are unaffected.) Tested on a family Jooki, on battery.

## OpenJooki 2.1.2 (30 September 2026) — sound from the speaker on battery
- **Fixes no sound from the speaker after a start-up on battery.** The Jooki turned its
  amplifier on only when you plugged or unplugged headphones, not at start-up — so if it
  started with no headphones, a token or Spotify looked like it was playing but nothing came
  out of the speaker, until you plugged in a cable (which happened to switch the amplifier on).
  The amplifier is now switched on at start-up, like the original firmware. Tested on a family
  Jooki on battery.

## OpenJooki 2.1.1 (30 September 2026) — the side lights show it's waking up
- **While the Jooki looks for its Wi-Fi after you switch it on, the two side dots now glow
  back and forth, left then right, instead of sitting still orange.** A steady pair looked
  like it had frozen; the little animation says plainly "I'm waking up, hold on". It takes
  the chip about a minute to join the network at start-up (that part is inside the closed
  Wi-Fi chip, we can't speed it up) — meanwhile your tokens and music already work. The
  glow stops on its own the moment the Wi-Fi is found, or as soon as you play something.

## OpenJooki 2.1.0 (30 September 2026) — the Jooki serves its own page; a hidden door is closed
- **A hidden way to control the Jooki over Wi-Fi is closed.** Until now a small built-in
  program (from the original maker) answered, to anyone on your Wi-Fi and with no password,
  a request that ran commands on the Jooki as the top user, and requests that could reboot it
  or wipe it. That program is no longer started. Nothing you do changes; this only closes a
  door that should never have been open.
- **The Jooki now serves its own page.** OpenJooki shows the page and receives the songs and
  pictures you send, itself. It answers only those two things — the page and your uploads —
  and refuses a request coming from another website.
- **Room to grow again.** The program had reached the size the Jooki could load. It is now
  kept in its own file, so it is no longer boxed in, and new features have room. Nothing
  changes for you; the Jooki starts and runs just as fast (measured on a family Jooki).
- For the tinkerers: `web_ctrl` is not launched any more (`/ll` and `/cmd/*` are gone); the
  core serves the page and `POST /upload` over a small non-blocking server (`adapters.httpd`,
  port 80). `player.lib` is a <1 KiB loader that reads the real core from `/jooki/lib/core.lua`
  (ADR-0011, no more 200 KiB ceiling on the core). Maintenance SSH is opened from the page over
  the WebSocket. See ADR-0007 (now fully built) and ADR-0011.

## OpenJooki 2.0.9 (29 September 2026) — a steadier Wi-Fi
- **The Jooki stays on the Wi-Fi next to it.** Until now, every time it was switched on,
  the Jooki's Wi-Fi chip crashed once (an old Muuselabs setting did it), and it could come
  back on another Wi-Fi of the house, even a far one. That is gone. Tried ten times on a
  family Jooki: always on the right Wi-Fi.
- **About a minute and a half to get the Wi-Fi after switching it on**: that's normal.
  Tokens and music work in the meantime.
- **Keep only the Wi-Fi next to the Jooki.** The Jooki does not pick the strongest Wi-Fi:
  after a short cut it can move to another one it knows and stay there. On the
  [Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html), forget the others.
- **The Wi-Fi page no longer disconnects a Jooki that works.** Finding the Jooki, seeing
  the networks it remembers and forgetting one leave its Wi-Fi alone. Only *Look for
  Wi-Fi networks* takes it off its Wi-Fi for a moment, and the page says so.
- **It gets its Wi-Fi back by itself, in more cases.** It now also notices when it
  believes it is connected but is not, and restarts quietly, as below.
- **Tokens and buttons keep working** even when a part of the Jooki has to restart.
- For the tinkerers: `esp32_cmd add_ap` crashes the chip (the original start script ran
  it at every boot); a Bluetooth set-up session takes the chip off its Wi-Fi; the chip
  keeps the last network it reconnected to by itself. Details in docs/20.

## OpenJooki 2.0.8 (29 September 2026) — a safer start
- **The Jooki gets its Wi-Fi back by itself.** Sometimes the Jooki stayed off its Wi-Fi
  until someone switched it off and on. Now, after ten minutes without Wi-Fi, on the
  charger and with nothing playing, it restarts by itself, without its chime. Twice at
  most in a row: if the Wi-Fi is really gone (moved house, new box), the
  [Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html) is the way. Never
  in airplane mode, never during an update.
- **No more Muuselabs factory Wi-Fi.** The Jooki no longer tries a Wi-Fi that no home
  has.
- **Nothing goes deaf.** If the part of the Jooki that carries the tokens, the buttons
  and the page stops, the Jooki starts it again by itself.
- **Safer SD card.** A file put on the card from a computer can no longer change the
  Jooki's security settings.
- For the tinkerers: the maintenance access (Settings, one hour) takes an SSH public
  key, kept on the Jooki across updates, only while the access is open and behind the
  parent code when one is set. The broker (mosquitto) is started again after 20 s
  without it, with the hardware controllers. Details in docs/20.

## OpenJooki 2.0.7 (29 September 2026) — a character for your Spotify playlist
- **Spotify connects again after a restart.** After some restarts, the phone saw the
  Jooki in its list of devices but could not connect to it. Fixed, and checked on a
  family Jooki.
- **Put your Spotify music on a character.** While Spotify plays on the Jooki, open
  the player at the bottom of the page and tap *Put on a character*: pick a name and
  a character. Then the character plays that Spotify playlist, even without the
  phone; taking it off pauses it. The Muuselabs app had this; OpenJooki's page did
  not. The Spotify account must stay connected to the Jooki.
- **Who sings it.** Under a Spotify song the page now shows the artist and the album
  ("Albin de la Simone / Happy End"), where it showed only the album.
- **Settings on a big screen.** On a wide screen the page background stopped halfway
  down long pages such as Settings. It now goes to the bottom.
- For the tinkerers: the core now tells spotify_ctrl the network state at every Wi-Fi
  report (it answered only once, at start, sometimes before the Wi-Fi was up).

## OpenJooki 2.0.6 (29 September 2026) — Spotify from the phone
- **Spotify still works on the Jooki.** Pick the Jooki in the Spotify app on your
  phone (the devices button): the music comes out of the Jooki. Checked on a family
  Jooki on 29 September 2026.
- **The page now shows it.** While Spotify plays, the page shows the song, the artist
  and where it plays from, instead of "Nothing playing", and its pause and play
  buttons work.
- **One sound at a time.** Put a token on while Spotify plays: Spotify pauses and the
  token plays alone. Press play on the phone again: Spotify takes over and the
  token's music stops. Before, both played at once. Taking a token off does not
  pause Spotify started from the phone; the sleep timer does.
- **Headphones.** Plug headphones in while Spotify plays: the sound goes to the
  headphones, as it did before OpenJooki.
- **The page is never out of date.** After an update, a phone could keep showing the
  old page (Settings said "OpenJooki 2.0.5, page 2.0.4", and the new settings were
  missing). Now the page sees it and loads itself again, once, on its own.
- For the tinkerers: checked on the bench with a stand-in for the Spotify program, in
  both orders its messages can come in (`tools/openjooki/tests/test_spotify.py`, in CI).

## SD card tools (29 September 2026) — back to the original Jooki
- **The original Jooki, on a card.** The SD card tool (Windows, Mac, Linux) has a third
  choice, *The original Jooki: back to the program it was sold with*: a complete card with
  Muuselabs' own program of December 2022, without OpenJooki and without anyone's music. For
  whoever wants a Jooki back exactly as it was sold. The Jooki's own card stays the way back.
  Honest note shown in the tool: the official app and Jooki's servers are gone, so the
  original program can no longer be set up from a phone.
- For the tinkerers: it is rebuilt from an OpenJooki image, which keeps every file it replaced
  (`tools/sdcard/make_original_rootfs.py`), then checked against a Jooki backed up before
  OpenJooki: every system file identical, nothing extra. It lives in its own GitHub release,
  `original`. Not yet started in a real Jooki. Details in docs/27.

## OpenJooki 2.0.5 (29 September 2026) — Bluetooth speakers, airplane mode, Wi-Fi without the app
- **Airplane mode, the way parents asked for it, without the trap.** Settings →
  *Airplane mode* switches the Jooki's Wi-Fi and Bluetooth off (no radio next to
  the bed, or on a plane). You choose for how long: a few hours, until the morning
  (the end of night mode), or until the Jooki is switched off and on again. The
  Jooki switches them back on by itself at that time, and in every case its next
  start brings the Wi-Fi back: a tap on the page can never leave a Jooki with its
  two side dots orange for good, which the knob gesture can (the chip remembers
  it across restarts, and the way back is a trick few owners know).
- **The page says what is going on.** While the Jooki is in airplane mode the page
  cannot reach it, on purpose. Instead of "the Jooki is not answering", it tells
  you the Jooki is in airplane mode and when the Wi-Fi returns. Tokens and music
  carry on the whole time. Protected by the parent code when one is set.
- For the tinkerers: message `OJ_AIRPLANE {minutes}` (1–1440, none = until the next
  start, `cancel: true` = back now), state `device.airplane`, flag
  `/data/mode/OJ_AIRPLANE`, v2 command `device.airplane`. Details in docs/24.
- **A Jooki that lost its Wi-Fi gets it back without the app.** Moved house, new box,
  new password: the Jooki only ever learnt its network from the old app, and stayed red
  and silent. Its Wi-Fi chip also listens over Bluetooth, and a new page,
  https://guillain-rdcde.github.io/OpenJooki/wifi.html, speaks to it from Chrome on an
  Android phone or a computer (Windows, Mac, Linux): it shows the networks the Jooki
  sees and the ones it remembers, you pick one, type the password, done in ten seconds.
  A network can be forgotten there too. Not from an iPhone or iPad: Apple keeps
  Bluetooth away from web pages, so that one step takes an Android phone or a computer,
  once. The Jooki's page now says so under *Settings → Wi-Fi*, with the name the Jooki
  shows in a Bluetooth list (`JOOKI2_…`). For a terminal: `tools/wifi/jooki_wifi.py`.
  Proven on a real Jooki, moved between two networks, wrong password reported.
- **Bluetooth speakers and headphones.** Jooki had built them into the Jooki 2
  (late 2022) and never put the button in the app. Settings → *Bluetooth speaker or
  headphones*: put the speaker in pairing mode, tap *Search*, then *Connect*. The
  sound moves to the speaker; if it switches off, the sound comes back to the Jooki,
  and when it is switched on again the Jooki reconnects by itself. *Stop using this
  speaker* forgets it. Connecting and forgetting are protected by the parent code.
  Proven on a real Jooki with a Sony SRS-X11. A connected speaker no longer keeps an
  idle Jooki awake (it used to), so the battery still switches off after 15 minutes.
  For the tinkerers: messages `OJ_BT_SCAN`, `OJ_BT_CONNECT {mac}`, `OJ_BT_FORGET {mac}`,
  state `bluetooth`; the ESP32's own protocol is in docs/26.

## SD card tools (28 September 2026) — a new card from scratch
- **A Jooki that no longer starts because its card died gets a new card**, with
  nothing to copy from anyone: the SD card tool (Windows, Mac, Linux) now starts with
  a choice, *a bigger card* or *a new card*. The second downloads OpenJooki's complete
  card image (seven partitions, the Jooki's own bootloader and factory system, the
  2.0.4 release on both system slots, empty data and music), checks it, writes it,
  reads it back and grows the music partition to the card. The image lives in a GitHub
  release of its own, `sdcard` (`openjooki-sdcard-2.0.4.img.gz` + `sdcard.json`),
  at a fixed address independent of the firmware releases, and rebuilt with every
  release so that a card always starts on the newest OpenJooki. Built by
  `tools/sdcard/make_card_image.py`. Plain-words guide: docs/25-new-sd-card.md and
  https://guillain-rdcde.github.io/OpenJooki/sdcard.html
- Fixed in the Windows tool: copying more than 2 GB stopped with a number-too-large
  error (a 32-bit arithmetic slip), so a real 8 GB card could not be copied. Found by
  the new-card bench; the bigger-card path benefits too.
- Release images: the build now removes the run-time leftovers of the Jooki an image is
  made from (`/tmp`, `/start`, stray files, authorized SSH keys) and zeroes the free
  blocks, and can be told strings that must not remain (`--forget`). **The 2.0.4 image
  was republished the same evening, scrubbed this way** (same program, new SHA-256 in
  `version.json`): the images from 1.3.0 to 2.0.4 carried the name and MAC address of
  the Jooki they were made from, and an authorized SSH key. A Jooki already on 2.0.4
  has nothing to do; its next update removes them.
- Not part of the firmware: nothing changes on a Jooki that works.

## OpenJooki 2.0.4 (28 September 2026) — any NFC tag, with its name and its photo
- **An amiibo, a sticker, any NFC tag can start a playlist.** Put it on the
  Jooki: it shows up on the *Tokens* screen as "NFC tag", and you pick its
  playlist there like for a character. From then on, putting it on starts that
  playlist. Two limits come from the Jooki's own NFC chip: taking the tag off
  does not pause (use the button), and the same tag twice in a row needs
  something else put on in between. Details in docs/23-nfc-tags.md.
- **The Tokens screen is now a wall of visuals, searched by name.** One tile per
  character or tag: its picture, its name, the playlist it starts. A search box
  above filters by name (a character's, a token's nickname, a tag's name or its
  playlist). Tap a tile to open its sheet: choose the playlist, name each token,
  forget one. Choosing a playlist another character already starts now asks
  first instead of taking it silently.
- **A photo for each tag.** In a tag's sheet, *Photo* takes a picture (or picks one
  from the gallery, or a file on a computer). The page then does the work itself,
  before anything is sent: *Remove the background* clears what touches the edges,
  a tap on any zone clears it too (a magic wand, with a tolerance slider), and
  rotation, zoom and drag frame the object in a circle. The Jooki only receives
  a 128-pixel picture of about 10 KB, kept on the memory card next to the album
  covers, so two hundred tags cost less than one song. *Remove the photo* drops it.
- **Name your tags.** A tag's tile is named by the end of its id until you type
  a name in its sheet ("Name this tag"); that name is then what the whole page
  shows for it, on the playlist cards too. With many tags, name them.

## OpenJooki 2.0.3 (28 September 2026) — a parent code, and switches you control
- **A parent code (optional, off by default).** In Settings, turn on a 4-digit
  code. Once it is on, each phone or computer asks for it once, then remembers it.
  Children and guests can still play music and change the volume, but can no
  longer delete playlists, change the Wi-Fi or start an update without the code.
  Forgot it? Hold the two arrows (◀ and ▶) together for ten seconds on the Jooki
  to clear it — whoever holds the Jooki is allowed.
- **Home automation (MQTT on the network), off by default.** For Home Assistant
  and the like: a switch in Settings opens the message bus to your network,
  protected by the Jooki's own password (shown right there: host, port, user,
  password). Off, the bus stays private to the Jooki.
- **A one-hour maintenance access (SSH), off by default.** For tinkerers: a
  switch opens SSH for an hour, then it closes on its own.
- **"Select all" in the library.** Above the list of tracks (all, or the unused
  ones the banner opens) a button selects every track shown, then flips to
  "Deselect all". Deleting the unused tracks no longer means ticking them one by
  one. It follows the search box: with a search typed, it selects only the matches.
- **Sort a playlist by file name, title, artist, album or duration.** Files
  numbered 1 to 6 land in a playlist in the order the uploads finish. The
  playlist page now has a *Sort* button: pick a criterion (a second tap reverses
  it), check the preview, then *Keep this order*. It replaces the old *Put back
  in order (1, 2, 3…)* button, which sorted by the title inside the file and so
  did nothing useful when the number was only in the file name.
- **Each playlist card shows its total length** next to the number of tracks
  (for example "6 tracks · 42 min").
- **The page speaks English first, and now Dutch.** English is the default; the
  page switches to French or Dutch on its own when the phone or computer is set
  to that language, and Settings has the three of them. A language chosen by hand
  is remembered.

## OpenJooki 2.0.2 (28 September 2026) — the page is the only way in
- **A booby-trapped website can no longer command your Jooki.** Until now any
  program on your Wi-Fi, including a web page open in a browser on a phone or
  computer at home, could reach the Jooki's message bus and, for example, delete
  playlists. The bus now listens only on the Jooki itself; over the network it is
  reached only through the page, and only with a password unique to your Jooki.
- **The password is created on the Jooki at first start and never leaves it.** The
  page reads it at the Jooki's own address; another website cannot read it and so
  cannot open the connection. Nothing changes for you: the page just works.
- No new setting, no account, no cloud. Your music, playlists and tokens are
  untouched. Checked on a family Jooki: the bus is refused from the network, the
  page connects with its password, a wrong password is refused.

## OpenJooki 2.0.1 (27 September 2026) — an update you can follow
- **While updating from the Jooki's page**: the steps in plain words under the
  spinner (looking for the new version, downloading with its percentage, checking,
  installing, checking the installation, restarting), instead of the installer's own
  output (the download meter was copied as is: unreadable and frightening on a phone).
- **No false "the update could not be done"**: a short loss of the connection while
  the Jooki is busy writing is no longer taken for a restart; the page waits for the
  installer to announce the restart, and recognises the new version when it comes
  back even if it missed that line. Seen on our Jooki: the page said the update had
  failed while it was still checking what it had written, then went on and succeeded.

## OpenJooki 2.0.0 (27 September 2026) — a brand new program inside
- **Our own program for the Jooki**, rewritten from scratch in readable Lua, in
  place of the original one: one event loop, pure handlers, all input and output
  behind adapters, a versioned contract (v2) with the page and the 1.x one kept,
  atomic data files shared with 1.x. Design: `docs/21-architecture-2.0.md`; what it
  replaces: `docs/22-core-inventory.md`; decisions: `docs/adr/`; the contract,
  generated from the code: `docs/api-v2.md`.
- **Faster start**: ready about a third sooner than 1.x (about 6.5 s instead of 8.9 s
  after the kernel on our Jooki). The player no longer waits 1 s at boot (the core
  repeats its orders to the Wi-Fi/NFC chip until it answers, so tokens never stay
  deaf), and the web server's folders are prepared in the background.
- **A name of your own** for the Jooki on the network (Settings → Name → Rename, e.g.
  `http://jooki.local`), kept across updates and restarts.
- **A home-screen icon** of our own and a web app manifest: full screen on iPhone, a
  sharp icon on Android.
- **The page on large screens** sits in a centred column.
- Everything 1.3.0 does is kept: the integration checks of the 1.x bench (backend,
  bedtime, network, page) pass unchanged on the new program, with its own unit specs,
  lint, size and memory budgets and an endurance run, all in CI. Spotify Connect and
  Deezer kept (optional `streaming` module, ADR-0009).
- Checked on a family Jooki since the morning of the release (six A/B installs, boot
  timeline measured in `dmesg` and in the program's own state, memory within budget),
  and a factory Jooki's data checked to survive the move to 2.0 and the way back to
  the factory program. Found and fixed on the device: a Jooki switched on while
  plugged in used to believe it was on battery (the charger is now read at boot).
- Release images no longer carry the name and MAC address of the Jooki they were
  made from.
- **A bigger SD card** (not part of the firmware): tools for Windows, Mac and Linux,
  https://guillain-rdcde.github.io/OpenJooki/sdcard.html

## Firmware 1.3.0 (26 September 2026) — bedtime
- **Audiobooks resume where the child fell asleep**: chapter and position are
  saved on the Jooki and survive it turning itself off; it starts again 15 s
  earlier (60 s after the sleep timer); the end of the book goes back to
  chapter 1; *Start again from the beginning* on the playlist page.
- **Sleep timer** (10–60 min or *end of chapter*) from the player, with a gentle
  fade of the volume before the pause.
- **Night mode** (default 20:00–07:00, Europe/Paris with summer time): automatic
  timer (20 min), volume limited (30 %) whatever the knob says, dimmed lights.
- **Put back in order (1, 2, 3…)** for playlists whose uploads arrived out of order.
- New messages `OJ_SLEEP`, `OJ_BEDTIME_SET`, `OJ_RESUME_RESET`; see `docs/19-bedtime.md`.
- **Network health** (`docs/20-network-health.md`): uploads retry on their own
  when the Wi-Fi drops (and a **Retry** button after 4 tries); Wi-Fi quality in
  Settings; **logs no longer sent to Muuselabs' Papertrail** and kept to one week
  on the Jooki (the old 39 MB log and 11 MB send queue are cleaned); the page
  answers at **`http://<its-name>.local/`** (e.g. `jooki2-a1b2c3.local`, shown
  in Settings), whatever address the router gives it.
- Bench: 57 unit + 24 bedtime + 13 network + 38 backend + 47 page checks;
  installed and checked on a real Jooki v2.

## Firmware 1.2.0 (2026-09-25) — update from the Jooki's own page
- **Settings** shows the installed OpenJooki version and checks GitHub for a
  newer release. When there is one, a banner appears on the home page and
  **Update now** installs it from the page itself (same safe A/B install as the
  phone installer, progress shown, the page reconnects by itself and confirms
  the new version). No need to go back to the installer page.
- Application: the state now carries the OpenJooki version (`device.openjooki`);
  two new messages `OJ_UPDATE_CHECK` / `OJ_UPDATE_START` (see `docs/18-web-ui.md`).
- Bench: 38 backend + 30 page checks.

## Firmware 1.1.0 (2026-09-25) — everything from the phone
- The **firmware now includes the new web page and the application fixes** of
  v0.4.0: a parent installs or updates from the phone installer page and gets
  the page, nothing else to do. Built from 1.0.0 by
  `scripts/add-webui-to-image.py` (edits the ext4 image with `debugfs`, checks
  it with `e2fsck`, reads every file back).
- Installer page: the end screen links to the Jooki's own page; realistic update
  time (a full image, up to 10 minutes); simpler "where is the IP" help.
- README: a simple guide for parents first, technical details below.

## v0.4.0 (2026-09-25) — a new web page, and the Jooki's own bugs fixed
New `jooki.py patch webui` (A/B, rollback armed, verified on a live device):
- **New local web page** at `http://<jooki-ip>/`: playlists, tokens, library,
  player and settings; **upload from a phone** (file picker) or a computer
  (drag and drop); reorder by touch or mouse; French/English; light/dark; no
  tracker, no external request, no dead-cloud link. Replaces the 2018 app
  (kept on the device, not served).
- **One rule for tokens**: every token of the same character starts the same
  playlist; a name is only a label. Old per-token links are migrated at boot.
- **Application fixes** in `player.lib` (patched in place, original kept):
  no more "No update required"; "Unused tracks" protected and always up to date;
  removing a song from it can no longer delete a file used elsewhere; failed
  uploads never delete existing files; a bad message can no longer crash the
  player; safer database writes; web radio validation; stale resume position,
  empty playlists, "previous" while paused, repeat/shuffle saving… See
  `docs/18-web-ui.md`.
- Tested on a bench running the real application (38 backend + 26 page checks)
  and on a real Jooki v2 (install + 12 non-destructive checks).

## v0.3.0 (2026-09-10) — phone-first install, proven end-to-end
The "factory Jooki → OpenJooki from a phone, no computer" path is now real and
**verified on a live device**: a factory Muuselabs Jooki v2, one tap on the
installer page, self-download → sha256 verify → A/B write → self-reboot →
OpenJooki 1.0.0 running, music and Wi-Fi intact.
- **Robust downloads**: every `curl` in the on-device scripts retries up to 5×
  (re-resolving DNS). Fixes a real failure — a **transient DNS drop** on the
  release CDN aborted the 39 MB firmware download; the retry recovers from it.
- **Simpler distribution**: the updater scripts (`o.sh`, `b.sh`,
  `openjooki-ota.sh`, `openjooki-selfupdate.sh`) are now served from **GitHub
  Pages**, so a fix ships with a plain `git push` — no release upload, no `gh`
  login. The firmware image + `version.json` stay as Release assets.
- **Installer page, rebuilt for non-technical users** (`docs/index.html`):
  much less text; a **confirmation** that sets expectations ("nothing shows on
  screen for ~10–15 min, that's normal, it restarts itself, don't unplug"); then
  a full-screen **spinner + countdown**; auto-closes the throwaway `ok` tab where
  the browser allows; accepts comma-or-dot IPs (iOS keypad) and remembers the IP.
- **Documented** the hard browser constraint (HTTPS page ↔ HTTP device =
  mixed-content: the command can only be fired via a visible tab, and status
  can't be read back), the SD partition map with real numbers, and the
  **reversible factory-revert** procedure — see `docs/16-phone-install.md` and
  `docs/04-architecture.md`.

## v0.2.1 (2026-09-09) — cross-platform (web) installer + "phone" groundwork
- **Local web installer** (`installer_web.py`) replacing the Tk GUI (macOS Tk does
  not render): page served locally, firmware **drag-and-drop**, progress bar,
  reliable rendering everywhere. **Mac / PC / Linux, one codebase.** Rendering
  verified (Safari) and upload (`/upload`) verified server-side.
- **`--lan`**: the server listens on the local network → you can **drive the
  install from your phone** (the computer does the work).
- **Optimized transfer** kept: a `.gz` image is sent compressed and decompressed on
  the device (~15× lighter on the network).
- **On-device self-install core**: `device/openjooki-selfupdate.sh` (validated with
  `ash -n`) — for the upcoming "phone, no PC" path via the Jooki's internal web
  server (web_ctrl/Mongoose, doc root `/jooki/app/www/public/`).
- Docs: `docs/14-cross-platform-installer.md` (status, feasibility, Bluetooth
  verdict: not suitable for firmware).

## v0.2.0 (2026-09-09) — "zero-effort" graphical installer
A real double-clickable Mac app to install a firmware **with no technical
knowledge**, with all the proven anti-brick protections.
- **OpenJooki Installer.app** (Tkinter, no dependencies): choose a firmware file,
  click, a progress bar does the rest. Clear result ("Done, your Jooki is running"
  / "automatic return to the previous version").
- **`installer.py` engine** — end-to-end safety:
  * writes only to the **spare** partition (never the active one or the boot);
  * **bit-perfect verification** (SHA-256 read back from the partition == source) —
    exact byte read via `dd` (this busybox has no `head -c`);
  * checks the image is a **bootable system** before activating;
  * **activation** via A/B with **armed U-Boot rollback** (auto return if it does
    not boot);
  * cleanly refuses (without activating anything) an image that is too big, too
    small, or not bootable.
- **Optimized transfer**: a compressed image (.gz) only sends the compressed bytes;
  **the Jooki decompresses** while writing (~15× lighter on the network).
- Verified 100% on the device: bit-perfect self-test (source hash = file =
  exact byte region); real end-to-end install of a real image (compressed transfer
  → bit-perfect check → activation p3→p2 → return to p3), Jooki intact.

## v0.1.2 (2026-09-09) — automatic rollback locked in
- `patch switch` (and therefore `cut-cloud`/`harden`) now **arms the U-Boot
  rollback** before each switch, exactly like a real Mender update: boot counter
  reset (`htdrv/bootcount` + env), trial boot (`upgrade_available=1`). If the new
  partition **does not boot**, U-Boot (`bootlimit=1`, `mender_altbootcmd`)
  **returns on its own** to the other partition — no computer, just a power-cycle.
- **Commit** automatically when the partition boots correctly
  (`upgrade_available=0` + `ht_reset_bootcount.sh`): no "pending" state lingers
  after a successful switch.
- Verified 100% on the device: armed cycle p3→p2→p3, `upgrade_available` flag going
  to 1 (armed) then 0 (committed) at each step, Jooki back to identical.

## v0.1.1 (2026-09-09) — security + robustness audit
Fixes from a professional audit of the existing firmware, applied and
**verified 100% on the device** (A/B partition, rollback preserved).
- New command `patch harden`: applies the fixes from the `patches/` folder via the
  A/B mechanism (clone → write to the copy → switch → per-file verification),
  **idempotent** ("already applied" when there is nothing to do) and **anti-brick**
  (automatic rollback if a file diverges, the spare partition is always unmounted
  even on failure).
- 5 fixes, delivered as **auditable** files in `patches/`:
  - `ble.sh` — neutralizes two backdoors (arbitrary code execution via the `u)`
    userset and `_)` custom cases); the legitimate functions are kept.
  - `run_rpc_cmd.sh` — refuses remote command execution (removes a TOCTOU
    "verify then execute" flaw).
  - `check_online.sh` — removes the infinite ping loop to the dead server.
  - `is_mounted.sh` — anchored mount test (`grep -qF " $1 "`), no more false
    positives.
  - `wait_for_file.sh` — adds a timeout (no more infinite wait).
- Fixed: `patches/ble.sh` contained an erroneous double backslash
  (`grep 'SSID\\|Not'`); realigned byte-for-byte with the verified version running
  on the device (`grep 'SSID\|Not'`).
- Reliability: file transfer via `cat`/heredoc (this busybox has no `base64`
  applet).

## v0.1.0 (2026-09-09) — first version
Safely taking back control of a Jooki v2 after the Muuselabs servers shut down.
- `openjooki` CLI tool (Python, no dependencies):
  - `discover`, `info`, `backup` (+`--quick`) — tested on a real Jooki.
  - `playlist list/new`, `music add` — re-adding music (upload + MQTT).
  - `patch status/clone/switch` — A/B firmware patch (clone + switch, proven).
  - `patch cut-cloud` — cuts the cloud heartbeat (phone-home + `## ML_OTA`
    backdoor), applied and verified on the device, with rollback.
- Full firmware analysis (docs/): architecture, MQTT bus, ESP32 protocol,
  content API, anti-brick A/B mechanism.
- Anti-brick promise: never touches bootloader/factory partition, backs up before
  writing, OS patches via A/B with rollback.
