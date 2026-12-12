"""#59 on the real core and the real page: a playlist louder or quieter than the others. Chosen in the
playlist on the page, heard when it plays, the usual volume back with another playlist, kept across a
restart. With the chip's volume API 2 (OpenJooki's chip firmware and esp32_ctrl) the ESP32 gets the
level and its ceiling; on the original chain the speaker can only go below the dial (ALSA softvol).
The hardware controller is a stand-in answering on MQTT, as in test_device_controls.py.
"""
import json
import threading
import paho.mqtt.client as mqtt
from playwright.sync_api import sync_playwright
import bench as B
from pathlib import Path
from jk import PAGE

R = B.Results()
VOL = "/j/esp32/output/audio/set_volume"
lock = threading.Lock()
seen = []
state = {"knob": 60, "api": 2}
ctrl = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, "playlist-volume-hardware")


def hardware(cl, _u, m):
    if m.topic == "/j/esp32/output/knobs/state":
        cl.publish("/j/esp32/input/knobs/state", json.dumps({"volume": state["knob"], "hp_state": 0, "volume_api": state["api"]}))
    elif m.topic == VOL:
        with lock: seen.append(json.loads(m.payload))
        cl.publish("/j/esp32/input/audio/volume", "0")


ctrl.on_message = hardware
ctrl.connect("127.0.0.1", 1883)
ctrl.subscribe("/j/esp32/output/#")
ctrl.loop_start()


def last_vol():
    with lock: return seen[-1] if seen else None


def last_alsa():
    values = Path(B.VOL_LOG).read_text().split()
    return int(values[-1]) if values else None


def pre():
    json.dump({"_": {"version": 1}, "enabled": False}, open(B.DB + "/bedtime.json", "w"))


j = B.boot(seed=True, ui=True, pre=pre)
for _ in range(3): j.c.publish("/j/esp32/input/knobs/state", json.dumps({"volume": 60, "hp_state": 0, "volume_api": 2}))
j.wait_state("device.volume_api", 2)
j.send("SET_TOY_SAFE", {"enable": False}); j.wait_state("device.toy_safe", False)
j.send("SET_VOL", {"vol": 60})
R.expect("the usual volume on the chip", lambda: last_vol() == {"percent": 60, "maximum": 100}, info=last_vol)
ids = [k for k, p in j.pls.items() if (p.get("tracks") or []) and not p.get("spotify") and not p.get("audiobook")]
R.check("two playlists with songs to play", len(ids) >= 2, ids)
loud, other = ids[0], ids[1]

# --- the page
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    ctx = browser.new_context(locale="en-GB", timezone_id="UTC", viewport={"width": 375, "height": 812})
    pg = ctx.new_page(); errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(PAGE + "/#/p/" + loud); pg.wait_for_selector("[data-k=plvol]")
    R.check("a playlist shows its volume, as usual", pg.input_value("[data-k=plvol]") == "0")
    R.check("five choices with the new chip, louder ones included",
            pg.eval_on_selector_all("[data-k=plvol] option", "o => o.map(x => x.value)") == ["-20", "-10", "0", "10", "20"])
    pg.select_option("[data-k=plvol]", "-20")
    R.expect("Much quieter is saved", lambda: j.pls[loud].get("volume") == -20, info=lambda: j.pls[loud].get("volume"))
    for language, word in (("en", "Volume of this playlist"), ("fr", "Volume de cette playlist"),
                           ("nl", "Volume van deze afspeellijst"), ("de", "Lautstärke dieser Wiedergabeliste")):
        pg.evaluate("v => localStorage.setItem('oj.lang', v)", language)
        pg.goto(PAGE + "/#/p/" + loud); pg.reload(); pg.wait_for_selector("[data-k=plvol]")
        R.check(language + ": translated", word in pg.inner_text("[data-k=plvolume]"), pg.inner_text("[data-k=plvolume]"))
        R.check(language + ": fits a narrow phone", pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth"))
    pg.evaluate("() => localStorage.setItem('oj.lang', 'en')")
    pg.reload(); pg.wait_for_selector("[data-k=plvol]")
    R.check("the page shows the saved choice", pg.input_value("[data-k=plvol]") == "-20")
    R.check("no browser errors", not errors, errors)
    browser.close()

# --- heard when it plays, given back with another playlist
j.send("PLAYLIST_PLAY", {"playlistId": loud}); j.wait_state("audio.playback.state", "PLAYING")
R.expect("it plays 20 steps lower, and the knob cannot go above it", lambda: last_vol() == {"percent": 40, "maximum": 80}, info=last_vol)
R.check("the requested volume is kept", j.get("audio.config.volume") == 60)
state["knob"] = 100
j.c.publish("/j/gpio/input/vol_set", '{"vol":100}')
R.expect("the knob turned to the top: still 20 lower", lambda: last_vol() == {"percent": 80, "maximum": 80}, info=last_vol)
state["knob"] = 60
j.c.publish("/j/gpio/input/vol_set", '{"vol":60}')
R.expect("and back", lambda: last_vol() == {"percent": 40, "maximum": 80}, info=last_vol)
j.send("PLAYLIST_PLAY", {"playlistId": other}); j.wait_state("audio.playback.state", "PLAYING")
R.expect("another playlist: the usual volume", lambda: last_vol() == {"percent": 60, "maximum": 100}, info=last_vol)
j.send("PLAYLIST_UPDATE", {"playlist": {"id": other, "volume": 10}})
R.expect("changed while it plays: heard at once", lambda: last_vol() == {"percent": 70, "maximum": 100}, info=last_vol)
j.send("PLAYLIST_UPDATE", {"playlist": {"id": other, "volume": 0}})
R.expect("As usual gives it back", lambda: last_vol() == {"percent": 60, "maximum": 100} and "volume" not in j.pls[other], info=last_vol)
j.send("SET_CFG", {"max_volume": 50})
j.send("PLAYLIST_UPDATE", {"playlist": {"id": other, "volume": 20}})
R.expect("the parents' maximum still holds over a louder playlist", lambda: last_vol() == {"percent": 50, "maximum": 50}, info=last_vol)
j.send("SET_CFG", {"max_volume": 100})
j.send("DO_PAUSE", {}); j.wait_state("audio.playback.state", "PAUSED")

# --- kept across a restart
j = B.restart(j)
R.check("after a restart: kept", j.pls[loud].get("volume") == -20 and j.pls[other].get("volume") == 20,
        (j.pls[loud].get("volume"), j.pls[other].get("volume")))

# --- the original chain (no API 2): only below the dial, in ALSA
state["api"] = 0; state["knob"] = 60
for _ in range(3): j.c.publish("/j/esp32/input/knobs/state", json.dumps({"volume": 60, "hp_state": 0, "volume_api": 0}))
j.wait_state("device.volume_api", 0)
j.c.publish("/j/gpio/input/vol_set", '{"vol":60}')
j.send("PLAYLIST_PLAY", {"playlistId": loud}); j.wait_state("audio.playback.state", "PLAYING")
R.expect("original chain: the speaker 20 steps below the dial", lambda: last_alsa() == 80, info=last_alsa)
j.send("PLAYLIST_PLAY", {"playlistId": other}); j.wait_state("audio.playback.state", "PLAYING")
R.expect("original chain: a louder playlist stays at the dial", lambda: last_alsa() == 100, info=last_alsa)
j.send("DO_PAUSE", {}); j.wait_state("audio.playback.state", "PAUSED")
B.check_clean_log(R, "playlist volume")
j.close(); R.finish()
