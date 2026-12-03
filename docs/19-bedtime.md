# Bedtime: audiobook resume, sleep timer, night mode

Since firmware 1.3.0 the Jooki helps at bedtime, without a phone in the room.

## What it does

**Audiobooks resume where the child fell asleep.** For a playlist marked
*Audiobook*, the Jooki remembers the chapter **and** the position in it, on its
own storage (`/jooki/external/jooki/resume.json`). This survives the Jooki
turning itself off (it does after 15 minutes of silence on battery). It starts
again a little earlier so the child gets back into the story:

| How it stopped | Next start |
|---|---|
| Token lifted and put back within a minute | exactly where it was |
| Paused for more than a minute, or the Jooki was turned off | 15 s earlier |
| Stopped by the sleep timer | 60 s earlier (the minute when the volume was going down) |
| End of a chapter | beginning of the next chapter |
| End of the book | chapter 1 |

The playlist page shows *"Will resume at chapter 12 · 3:25"* and a button
*Start again from the beginning*. Before 1.3.0 the Jooki only remembered the
chapter, in memory: after turning itself off, a book always started over.

**Sleep timer.** From the player on the page: 10, 20, 30, 45 or 60 minutes, or
*End of song* (*End of chapter* for audiobooks). The volume goes down gently during
the last minute (the last 20 seconds of the track in end-of-track mode), then the Jooki pauses and
its volume goes back to normal for the next time. The player bar shows a moon and
the time left or the matching end-of-song/chapter label. Local tracks and Deezer
stop without advancing to the next track. Spotify Connect uses the track duration
and its playback clock; if the duration is missing, it pauses when Spotify reports
the next track instead.

**Night mode** (Settings → Night mode), off by default since 2.5.21 (a Jooki whose parent saved its night settings keeps them). During a time window (default 20:00–07:00):

- every playback started with a token gets the sleep timer on its own
  (default 20 minutes, *None* to disable);
- the volume is limited (default 30 %), **whatever the position of the knob**;
- the lights are dimmed (about 5 % of their normal brightness), or all lights can
  be switched off for the scheduled hours, including the heart.

The main Settings page has a separate permanent lights-off switch. It overrides the
schedule and remains available when night mode is disabled. Both switches and
the saved dimming preference survive a restart; see [all device lights](29-device-lights-off.md).

The Jooki keeps UTC time from the Internet (ntpd). The page tells it the
family's time zone the first time it is opened; for Europe the summer-time rule
(last Sunday of March / October) is applied on the Jooki itself, so the window
stays right all year. The Jooki has no clock of its own (no RTC: without Internet it
starts in 1970). Since 2.1.4 the page gives it the phone's time at every connection
(`OJ_TIME {utc}` / v2 `device.clock`, no parent code): the core runs `date -u -s @utc`
only while its own clock is unset (before 2024), so a clock set by NTP is never moved, and
night mode is evaluated again at once. If the clock is still not set (no Internet and no
page opened since boot), night mode stays off. Away from home: [guide/travel.md](../guide/travel.md).

**Sort.** Uploads arrive in the order they finish, not in the order of the
files. The playlist page has a *Sort* button: file name (1, 2, 3…, natural
order: 2 before 10), title, artist, album or duration, a second tap reverses,
a preview shows the result and *Keep this order* saves it. Web radios stay at
the end.

## How it is built

Since 2.0, `core/services/bedtime.lua` (its spec: `core/spec/bedtime_spec.lua`). In 1.x it was a
small module hooked into the Jooki's program ([ADR-0012](adr/0012-retire-1x.md)).

- **Volume**: the knob sends its position every second and the program applies
  it at once, so a limit or a fade set anywhere else would be overwritten. They
  are applied where the volume reaches the hardware (`c_alsa_set_volume`); the
  volume the knob asked for is kept unchanged and comes back as soon as the limit
  or the fade ends.
- **Clock**: the main loop (every 0.5 s) checks the night window every 15 s,
  drives the fade and saves the resume position at most once a minute while
  playing (and at every pause, stop, end of chapter and power-off).
- **Files**: `bedtime.json` (settings) and `resume.json` (positions), written with
  the program's own safe method (temporary file, `.bak`, rename).

Messages from the page (`/j/web/input/...`), all answered in the state under
`bedtime` (`cfg`, `night`, `sleep`, `resume`):

| Message | Payload |
|---|---|
| `OJ_SLEEP` | `{"minutes": 20}` · `{"mode": "track"}` · `{"cancel": true}` |
| `OJ_BEDTIME_SET` | any of `enabled`, `start`/`stop` (`"20:00"`), `timer` (0–180 min), `maxvol` (5–100), `dim`, `lights_off` (boolean, during the night window), `tzbase` (minutes), `tzdst` (`"EU"`/`"none"`) |
| `OJ_RESUME_RESET` | `{"playlistId": "..."}` |

Invalid values are refused with a message on `/j/web/output/error`; nothing is
changed.

## Tests

- `core/spec/bedtime_spec.lua`: the module alone with a fake clock: 14 unit specs
  (the resume rules have their own, `core/spec/playback_resume_spec.lua`). The 1.x
  module had a Python harness of 57 checks, `unit_bedtime.py`; it left with the 1.x
  program (ADR-0012).
- `tools/openjooki/tests/test_bedtime.py`: the core on the bench (volume sent to the
  hardware, lights, timer, end of song/chapter, Spotify/Deezer, resume across a restart): 31 checks.
- `tools/openjooki/tests/e2e.py`: the page, bedtime included (settings, timer,
  countdown, resume, sorting), 83 checks in all.
- On a real Jooki v2: resume after pause and after a long pause, dimmed lights,
  timer pausing the real player, settings saved.
