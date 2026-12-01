# A new SD card from scratch (a Jooki that no longer starts)

The most frequent breakdown of a Jooki v2 is its micro SD card: the Jooki no longer
starts, the two side dots stay dark, a reset does nothing, and the card, once taken
out, is unreadable or full of errors. Everything the Jooki is lives on that card. Until
now the only cure was a copy of someone else's card, with their family's music and
their Jooki's name on it.

OpenJooki now publishes a **complete card image**, made from scratch, with nothing
personal on it, and the SD card tool writes it on a blank card. This page is the
plain-words guide first, then what is on the card, for the curious.

## In plain words

You need a computer with a card reader (Windows, Mac or Linux), a **new micro SD card
of 4 GB or more** (8 to 32 GB is the sweet spot), and about ten minutes.

1. Open the Jooki (the four screws under it) and take its card out. Keep it.
2. Download the tool from **[the SD card page](https://guillain-rdcde.github.io/OpenJooki/sdcard.html)**
   and open it. The first screen asks what you want; choose **A new card: my Jooki
   does not start any more**.
3. Put the new card in the computer, choose it in the list, and confirm that
   everything on it may be erased.
4. Wait. The tool downloads the card image (about 200 MB), checks it, writes it, reads
   the card back and compares every byte, then gives the music all the room of the card.
5. Put the card in the Jooki and switch it on. The first start takes a little longer,
   because the Jooki prepares the card. Then open its page as after a first install
   (`http://jooki2-xxxxxx.local/`, or its address on your Wi-Fi box): the library is
   empty, ready for your music. The Jooki should find your Wi-Fi by itself, because
   the Wi-Fi settings live in its radio chip, not on the card; if it does not, set it
   up as for a new Jooki.

**A card made before 2 December 2026 that does not start** (heart lit, side dots off, no
chime): make it again with the tool, which fetches the corrected card by itself
([#57](https://github.com/Guillain-RDCDE/OpenJooki/issues/57), below). Do not keep switching it
off by force on the charger meanwhile: more than nine hard resets with the charger in start the
factory reset, which puts the 2021 program back ([24-hardware-and-lights.md](24-hardware-and-lights.md) §5).

If it does not start on the new card either, the trouble is not the card: look at
the battery and the charging port before anything else (a Jooki whose battery is
flat shows nothing at all until it has charged for a while).

## What is on the card

The card has exactly the layout of a factory card: a GPT with seven partitions,
the same sectors, the same names and the same partition identifiers as a real Jooki.

| Partition | Sectors | Content on the new card |
|---|---|---|
| bootloader (no partition) | 34 to 49151 | the Jooki's own bootloader, as read from a Jooki, and its settings put at rest (no update pending, boot counter at zero, system A first) |
| p1 `factory` | 49152 to 573439 | the factory system of 2021, as read from a Jooki (the bootloader's last resort) |
| p2 `primary` | 573440 to 2080767 | OpenJooki, the release image |
| p3 `primary` | 2080768 to 3588095 | OpenJooki again: the bootloader always has a second system to fall back on |
| p4 `swap` | 3588096 to 3719167 | a fresh swap area |
| p5 `primary` (/data) | 3719168 to 3981311 | only the files every Jooki has: where the bootloader settings are, the device model, the update hooks, and the flag that says the radio chip is already programmed |
| p6 `config` | 3981312 to 4505599 | an empty FAT16 named `config`, as the factory makes it |
| p7 `content` | 4505600 to the end | an empty music partition with the Jooki's folders, made with `uninit_bg` and one inode per 64 KiB; the tool grows the partition to the end of the card and the Jooki grows the filesystem at its first start, unmounted (OpenJooki's `S10_init_fs.sh`, see below) |

The published image stops right after a 128 MB music partition, about 2.4 GB in
all, so that it fits any card of 4 GB or more. Nothing from the family that lent
its Jooki is on it: the build refuses to finish if that Jooki's name or MAC address
appears anywhere in the result, and the Jooki writes its own name and address at
every boot from its radio chip anyway.

Two things are not on the card and do not need to be: the Wi-Fi networks (kept in
the radio chip's own memory) and the Spotify login (made again by picking the
Jooki in the Spotify app on the phone, if the family uses it).

## The first start: growing the music space (#57)

The image carries a 128 MiB music filesystem, so that it fits any card; the tool stretches the
partition to the card, and the Jooki stretches the filesystem at its first start. The original
Muuselabs `S10_init_fs.sh` did that with `resize2fs -f` on the **mounted** partition, at every
start (a no-op on a factory card, whose filesystem always filled its partition). On a new card
that online grow never finished: the start stopped there for good, before the logs (S11) and the
app, with only the heart lit. Seen on a 32 GB and an 8 GB card in the same Jooki
([#57](https://github.com/Guillain-RDCDE/OpenJooki/issues/57)): the filesystem was still 32768
blocks after a night, and the same card started once it had been grown on a computer.

Two changes, from OpenJooki 2.5.20:

- **The Jooki grows it unmounted.** OpenJooki's own `S10_init_fs.sh` (the original is kept as
  `.openjooki-orig`) compares the filesystem with its partition. With 64 MiB or more to gain it
  unmounts it (nothing uses it yet at that point), runs `e2fsck -fy` then `resize2fs`, and mounts
  it again: the way the factory grows its own partitions (`init_mender_partitions.sh`). Busy, or
  sizes it cannot read: not grown, and the start goes on. What it did is written to
  `config/log/openjooki-grow.log` on the FAT partition, readable on any computer. Otherwise it
  does nothing, so a usual start is not slowed down.
- **There is almost nothing to write.** The music filesystem of the image is made with
  `uninit_bg` and one inode per 64 KiB (`CONTENT_FEATURES`, `CONTENT_INODE_RATIO`): growing it to
  a 32 GB card writes no inode table at all, where the old one (one inode per 4 KiB, the
  small-filesystem default of `mke2fs`) meant 1.7 GB of them. Both features are known to the
  Jooki's own e2fsprogs (1.45.7); `orphan_file` and `metadata_csum`, which it does not know, stay
  off.

`tools/openjooki/tests/test_grow_content.py` checks it on a card file with the Jooki's seven
partitions, also with the Jooki's own busybox 1.31.1 and e2fsprogs 1.45.7 under `qemu-mipsel`:
grown and mounted again, clean, files kept, logged; nothing done when there is nothing to grow;
not grown when busy; grown when it was not mounted.

## How it is built and checked

`tools/sdcard/make_card_image.py` (Linux, root) assembles the image from three
pieces read on a Jooki over SSH (the first 24 MiB of the card, the factory
partition, and the generic files of `/data`) plus the release image, then checks
it with the reference tools: `sgdisk -v` finds no problem, `e2fsck -fn` is clean
on every ext4 partition, `fsck.vfat` on the FAT one, `blkid` sees the swap, p1, p2,
p3 and the bootloader read back identical to their sources, the settings are at
rest in both copies, and the forbidden strings are absent. It writes the `.img.gz`
and `sdcard.json` (name, sizes and SHA-256 of both the archive and the raw image).

The system image it starts from has been scrubbed first (`scrub_rootfs`, in the same
file, called by `scripts/add-webui-to-image.py`): the leftovers of the Jooki the base
image was read from are removed, then the free blocks are emptied with
`e2fsck -E discard`, because a deleted file's bytes live on in them. One pass is not
enough (measured: the bytes were still there after one, gone after two), so it runs at
least two, until a pass has nothing left to repair, and only then scans for the
forbidden strings.

## Where it lives, and when it changes

The two files are attached to a GitHub release of their own, **`sdcard`**, on purpose
not the "latest" one (the Jooki's updater reads `latest`). The tools read
`https://github.com/Guillain-RDCDE/OpenJooki/releases/download/sdcard/sdcard.json`
and nothing else, so someone whose Jooki died a year from now lands on the page, runs
the tool and gets a card that starts, whatever firmware releases happened meanwhile.

The address never changes; the content is kept current: **the card image is rebuilt
and republished with every OpenJooki release**, the same day, as one step of the
release procedure, so that a Jooki brought back to life starts straight on the newest
version. Should it ever lag (a release made in a hurry), the Jooki still catches up by
itself: once it starts and finds its Wi-Fi, its own page offers the newest version and
installs it, by the update path every Jooki already uses.

To rebuild: nothing is done by hand any more. `scripts/release.sh <version>` builds the
card image right after the firmware image (it runs `make_card_image.py` with the same
three pieces, kept off the repository: `OJ_NEWCARD`, `OJ_DATA_TAR`) into
`release-sdcard-<version>/`; `scripts/publish-release.sh <version>` uploads it to the
`sdcard` release, removes the previous image (one image there, always) and updates the
line in its notes saying which OpenJooki is inside; `scripts/check-card.sh <version>`
then has the SD tool fetch it from the real release and write a test "card" that is
checked. The whole procedure: [28-release.md](28-release.md).

The tools then do what they already did for a bigger card: write, read back and
compare, grow the last partition, verify both GPT headers. What has been tested is
in [tools/sdcard/README.md](../tools/sdcard/README.md).
