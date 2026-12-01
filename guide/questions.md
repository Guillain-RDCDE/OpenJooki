# Questions

**Will I lose my music or my tokens?**
No. They live on a part of the Jooki that updates never touch.

**What if something goes wrong?**
If the new version does not start properly, the Jooki goes back to the previous one by itself: give it five minutes.

**My Jooki does not start at all, whatever I do.**
Nine times out of ten its memory card (the SD card inside it) is dead.
[A new card](https://guillain-rdcde.github.io/OpenJooki/sdcard.html#new) brings it back;
the music has to be added again.
A new card made before 2 December 2026 that does not start: make it again with the tool.
Meanwhile, don't keep switching the Jooki off by force on the charger: after ten times, it
goes back to its 2021 program by itself.

**Can I go back to the original Jooki?**
Yes: the [SD card tool](https://guillain-rdcde.github.io/OpenJooki/sdcard.html#original)
makes a card with the Jooki exactly as it was sold, without OpenJooki. Keep the Jooki's own
card: it is your way back. But the original program is set up only from the old official
app, which is no longer maintained: it still works on some phones, not on others.

**My Jooki is brand new (or second-hand), it has never been on our Wi-Fi.**
No need for the old app, and no need to open it: give it your Wi-Fi from the
[Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html), from an Android phone or a
computer, then [install OpenJooki](install.md) from your phone.

**Can anyone outside my home see my Jooki?**
No. No account, no cloud, no tracking.

**After switching it on, the Wi-Fi takes a minute or two.**
That's normal: about a minute and a half. Tokens and music work in the meantime.

**It restarted by itself, without its little chime.**
That's OpenJooki getting the Wi-Fi back. When the Jooki has had no Wi-Fi for ten minutes,
is on the charger and plays nothing, it restarts quietly (twice in a row at most).

**It is on the Wi-Fi at the other end of the house.**
The Jooki does not pick the strongest Wi-Fi: after a short cut it can move to another one
it knows and stay there. Keep only the Wi-Fi next to it: on the
[Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html), find the Jooki,
**Forget** every network in *Networks the Jooki remembers*, then give it the Wi-Fi next to it
again. Forgetting does not cut its Wi-Fi.

**Our mesh (or repeaters) has one Wi-Fi name, and the Jooki stays on the far access point.**
The Jooki's original Wi-Fi chip never moves to another access point while it is connected, and
when it connects again it takes the first one it hears, not the strongest. Since OpenJooki 2.5.17
every Jooki gets the new version of the chip by itself: about ten minutes after it starts, online
and playing nothing, it restarts once to write it, and it goes back to the original by itself if
anything is not right. When its access point gets weak, it then moves to a stronger one. To go back yourself:
*Settings → Advanced → Wi-Fi with several access points*. More in
[docs/20](../docs/20-network-health.md).

**It only gets on the Wi-Fi after I use the Wi-Fi page.**
After every start the side dots stay orange until you give it a network on the
[Wi-Fi page](https://guillain-rdcde.github.io/OpenJooki/wifi.html). At start the Jooki's Wi-Fi
chip only looks at the networks before the first empty place in its list: a network forgotten
before yours leaves a hole, and OpenJooki 2.0.9 to 2.4.2 forgot Muuselabs' own network, which sat
in the first place. Giving your Wi-Fi again only rewrites its place, after the hole, so it works
until the next start. On the Wi-Fi page, **Forget** every network, then give it your Wi-Fi once
more: it then finds it by itself at every start. The new version of the Wi-Fi chip, which every
Jooki gets by itself since 2.5.17, reads the whole list, holes or not.

**The page never asks for the parent code on this phone.**
This phone or computer remembers the code: someone ticked *Remember the code* when typing it.
*Settings → Parent code* says so, and one tap there forgets it. Elsewhere the page asks once per
visit. Closing the question changes nothing.

**On holiday, night mode does nothing.**
Without the Internet the Jooki does not know the time. Open its page once from your phone:
it takes your phone's time. [Away from home](travel.md).

**Why can't I reconnect the Wi-Fi from my iPhone?**
A Jooki without Wi-Fi only listens over Bluetooth, and Apple does not let any web page use
Bluetooth on an iPhone or iPad, in any browser. That one step takes an Android phone or a
computer with Chrome or Edge, once; everything else works from the iPhone.

**I installed OpenJooki, but I still see the old Jooki page.**
The old page has a menu on the left (*Playlists*, *Tokens*, *Parental controls*, *Device info*).
OpenJooki's page has four tabs at the bottom, and **Settings** is the last one.
First close the old page for good: close the browser tab, or if it is an icon on your home
screen, swipe it away from the list of open apps. Then open the address again, in a new tab.
Still the old page? Open the address followed by `/openjooki-status.txt` (like
`http://192.168.1.19/openjooki-status.txt`): it is what the installer wrote, and its last line
says how it ended. No such page means the install never started: do it again.
If you're stuck, send me that text: guillain@poulpe.us.

**What is the address of my Jooki's page?**
`http://` followed by the address your internet box shows for it (like `http://192.168.1.19`),
or by its name and `.local`. Its name is `jooki2-…` until you give it another one: in
*Settings*, tap **Rename**. With the name `jooki`, the page is at `http://jooki.local`.
Its first name, `jooki2-…`, keeps working too (OpenJooki 2.5.19 and later): that is the one the Wi-Fi page gives.
A browser that cannot open `.local` names (some on Linux or Android) can use a name from your own DNS:
names ending in `.lan`, `.home` or `.internal` always work; add any other in *Settings → Advanced → Other addresses*.

**Can I add a whole album at once?**
Yes, from a computer: **Add albums**, or drop the album's folder on the page. On a phone,
add the songs with **Add files**. [Use it](use.md).

**Does Spotify work? And Deezer?**
Spotify does: choose the Jooki in the Spotify app ([Use it](use.md#spotify)). Deezer does
not.

**A token stops the Spotify music on another speaker at home. Why?**
The Jooki plays tokens on its own Spotify account, the first one that set it up. If someone
listens to that same account on another speaker, Spotify stops it: one account plays in one place
at a time. In *Settings → Spotify*, tap **Change the Jooki's account**, then pick the Jooki in the
Spotify app from the account the tokens should use ([Use it](use.md#spotify)).

**My Spotify tokens stopped playing, after someone "forgot" the Jooki in the Spotify app.**
In the Spotify app, *Forget this device* on the Jooki removes the Jooki's own account, whichever
account does it. Pick the Jooki again in the Spotify app, from the account the tokens should use:
it becomes the Jooki's account again ([Use it](use.md#spotify)).

**What are *Home automation* and *Maintenance access* in Settings → Advanced?**
Two switches for tinkerers. Leave them off.

**How do I connect Home Assistant?**
In the Jooki's page, open Settings, then *Advanced*, then *Home automation*, and turn it on. The page then shows
four things: the host, the port (1883), the user (`jooki`) and a password. Home Assistant needs
all four: in its MQTT settings, or in a bridge from its own Mosquitto (`remote_username` and
`remote_password`). Without the user and password, the Jooki says no. Before 2.4.18, after the
Jooki was switched off and on, turn *Home automation* off and on again. In 2.4.18, with it on,
the Jooki stopped hearing its tokens and buttons: update to 2.4.19.

**And the Jooki 1?**
It's on the way, but it's a much more closed box: it takes more work.

**Who makes this?**
A parent, for his own children first. Free, not affiliated with Muuselabs / Jooki.
Contact: guillain@poulpe.us

[← Back](../README.md)
