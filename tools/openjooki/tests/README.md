# Test bench (off-device)

A Jooki without the Jooki: the **real OpenJooki core** (built from `core/`) runs on a Linux
machine with a real mosquitto, fake hardware around it and a headless Chromium, to test the core
and the web page end to end. It needs root (it creates `/jooki`, `/data/mode`,
`/tmp/web_ctrl_dirs` like on the device): use a throwaway VM, container or WSL distribution.
The CI runs exactly this (`.github/workflows/ci.yml`, job *oracle*).

Requirements: `lua5.1`, `lua-socket`, `lua-filesystem`, `mosquitto`, `ffmpeg`/`ffprobe`,
`busybox` (`test_updater.py` runs the device's updater scripts under it), Python 3 with `paho-mqtt` and `playwright` (Chromium), at the versions pinned in
`requirements.txt` (what CI installs, `.github/actions/bench`).

| On the device | On the bench |
|---|---|
| the core (`/jooki/lib/core.lua`), serving the page on port 80 | the same core (`build/`), page on **8090** (`start_player.sh core`) |
| mosquitto, 1883 local + WebSocket 8000 with a password | `up.sh`: the same, fixed password `jooki`/`benchsecret` |
| audio, ESP32, power controllers (closed binaries) | `fake_audio.py`; the tests play the others' part on the bus (`jk.py`: tokens, buttons…) |
| the system scripts it calls (`/jooki/app/services/*.sh`) | stubs written by `setup.sh`, each call logged in `/tmp/bench_services.log` |
| the clock (Internet time, none without it) | the machine's clock, always set: the "no time" case is in the specs (`core/spec`) |

The tests find the page through `jk.PAGE` (`OJ_PAGE_URL` to override). Only the core runs here:
the 1.x patched program and its `web_ctrl` emulator left with ADR-0012.

```sh
(cd ../../.. && python3 tools/build/bundle.py)   # the core, into build/ at the repository root
export PLAYER_LUA=core CORE_BUILD=$(cd ../../.. && pwd)/build
./make_media.sh && ./up.sh                    # test audio, broker, fake audio
python3 test_volume_test.py                    # settings audition buttons, real core + MQTT/PCM peer + narrow German UI
python3 test_device_controls.py               # web/dial arbitration, kids/night ceilings, legacy headphones and live capability changes
python3 test_lights_off.py                    # scheduled/permanent darkness, global driver, persistence, parent code and browser
python3 test_lights_cues.py                   # connected ten-second startup cue and immediate short heart presses
python3 test_shutdown_lights.py               # three red flashes, silent manual shutdown; actual poweroff intercepted
node test_i18n.js
python3 test_german.py                        # German browser, narrow layout, picture search
python3 test_backend.py && python3 test_bedtime.py && python3 test_net.py
python3 test_security_backend.py && python3 e2e.py && python3 test_security.py
python3 test_mqtt_lan.py                      # S57_oj-security.sh, real mosquitto: no core needed (gcc)
python3 test_knob_start.py                     # the knob held left: back to the start, an audiobook forgets its place, short turns unchanged
python3 test_guard.py                          # oj-guard.sh under busybox: a core that does not answer, back to the other partition, never in a loop
python3 test_esp32_trial.py                    # oj-esp32-trial.sh under busybox: a chip firmware written at the start, judged, the original back on any failure (not in CI yet)
python3 test_grow_content.py                   # S10_init_fs.sh: the music partition grown unmounted at the start (#57), on a card file with the 7 partitions (root; not in CI yet). --card <img>: a whole card from the SD tool (check-card.sh)
sudo -E python3 test_token_off.py              # switch off when the token is taken off (#52): off by default, after token_off_s or the delay chosen, not with a token back, not when none was on; with keep playing, after the music, with the goodbye (not in CI yet)
sudo -E python3 test_christmas_lights.py       # the Christmas tree, the parents' colours, a playlist's lights (#54): core, heart, restart and browser (not in CI yet)
python3 test_chip_page.py                      # Settings > Advanced > Wi-Fi with several access points: try, download, refusal, going back (stand-in tool and restart; not in CI yet)
python3 test_parent_page.py                    # the parent code in the page (#53): closing the question, remembering it on a device or not, forgetting it (not in CI yet)
sudo OJ_ROOTFS=rootfs.img OJ_CANDIDATE=pkg.tgz bash device_esp32_trial.sh   # the same inside the Jooki's own system and its whole S55 (qemu-mipsel, bench only)
python3 test_ha_connect.py                     # Home Assistant connecting: a loaded song stays, a sound gives it back
python3 test_page_steady.py                    # a position report redraws nothing, a real change does
python3 test_hidden_tab.py                     # a page in a background tab does not connect again by itself (#47); back in front it does
python3 test_random_playlist_ui.py             # repeated playlist Play, inherited overrides and audiobook positions
python3 test_web_names_page.py                # other addresses (#45): own DNS names, refused then listed, in Chromium
python3 test_random_spotify_bus.py             # confirmed mute, delayed metadata/shuffle, fresh starts and fast resume
python3 test_spotify.py && python3 test_robustness.py && python3 test_loader.py
python3 test_httpd.py && python3 test_clock.py && python3 test_wifi_page.py
python3 test_tokens_page.py                   # docs/tokens.html: no core needed
python3 test_updater.py                       # docs/o.sh, docs/b.sh: no core needed
python3 test_spotify_direct.py                # the spotify_ctrl patch: no core needed
python3 test_ab_switch.py                     # jooki.py's A/B switch, scripted Jooki: no core needed
python3 ../../../core/spec/integration/endurance.py 3     # minutes (default 10, what nightly.yml runs)
```

What runs where: the suites above on every push to `main` and every pull request (CI job
*oracle*); the endurance run only in `nightly.yml` (every night and on release tags), for
10 minutes.

Each suite runs on its own as well as in this order: it builds its own fresh Jooki (`setup.sh`),
starts its own core and waits for it, and `test_security.py` deploys the page itself when `e2e.py`
did not run before it. `smoke.py` (the CI's *core* job) is the exception: it starts a core of its
own, so no bench core may be running (`pkill -f harness.lua`), and a fake audio left playing by a
suite counts against its idle-traffic budget (`pkill -f fake_audio.py`, then `./up.sh` again).

The unit specs run without any of this: `lua5.1 core/spec/run.lua` from the repository root.

`setup.sh` also supplies a fake `/usr/bin/amixer` for the headphone gain and
kids-mode override controls; calls are recorded in `/tmp/bench_services.log`.
These checks establish the requested mixer settings and routing, not audible
headphone or Bluetooth gain. Those still need a physical Jooki and headphones.

## Writing a test

Two modules carry what the suites share; a suite keeps only its checks.

- `jk.py`, the client: `Jooki()` connects, subscribes and asks for the state until the core answers
  (it raises, with the end of the core's log, when it does not). `j.get("audio.nowPlaying.trackIndex")`
  reads the state; `j.pls`, `j.tracks`, `j.tokens`, `j.np`, `j.pb`, `j.maint`, `j.bt`, `j.nfc_state`
  are the usual parts. `j.newpl()`, `j.upload(..., wait=True)`, `j.v2()` send and wait.
- `bench.py`, the bench: `B.boot(seed=, ui=, pre=, config=)` (fresh Jooki + core + client),
  `B.restart(j)`, `B.Results()` (`check`, `expect`, `finish`), `B.Spy(topics...)` (what goes over the
  bus), the broker (`kill_brokers`, `start_broker`), the core's log (`log_mark`, `wait_log`,
  `check_clean_log`), `wait_line` for a child process.

No fixed sleep: wait for the thing the next line reads.

| The next line reads… | Write |
|---|---|
| a value the command sets | `j.wait(lambda: j.pls[p].get("star") == "Jooki.Fox")` or `j.wait_state("audio.playback.state", "PAUSED")`: raises `WaitTimeout` saying what it waited for and what the core shows |
| the same condition as the check | `R.expect("T2 …", lambda: …, 5, lambda: info)`: waits, then prints PASS/FAIL, never raises |
| something that may legitimately not come | `j.poll(cond, t)` / `B.poll(cond, t)`, then `check(...)` |
| nothing new in the state (a refusal, an ignored message) | `j.barrier()`: a full state asked after our messages, so they were all handled |
| what another bus client sends | `spy.mark()` before, `B.poll(lambda: spy.since(n, "/j/…"))` after |
| that something did NOT happen | `B.quiet(seconds, "why")`: the only sleep left, and it says why |

Two things to know about the state. The core sends whole top-level parts (`audio`, `bedtime`, `nfc`…),
at most every 0.25 s: the client replaces them, an empty part reads as `{}`. The full answer to
`GET_STATE` (what `barrier()` waits for) carries the same parts as the partial updates.
