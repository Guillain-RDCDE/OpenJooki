#!/usr/bin/env python3
"""The music partition is grown unmounted at start (S10_init_fs.sh, oj_grow_content, #57).

A card with the Jooki's seven partitions is made in a file and attached as a loop device
(/dev/loopNp7 is named like /dev/mmcblk0p7). The start script's own function runs on it with
the real tools, in busybox ash when there is one (the Jooki's shell), else sh:
  G1 a music filesystem smaller than its partition, mounted: grown to the partition, mounted again,
     clean, the folders and a file kept, the log on the FAT partition says what was done
  G2 nothing to grow: nothing done (no unmount, no log), the usual start is not slowed down
  G3 the partition is in use: not grown, still mounted, the log says so, the start goes on
  G4 the music filesystem was not mounted: grown and mounted
  G5 the grow is done in a few seconds with the new card's settings (uninit_bg: no inode tables to write)
With --card <card.img> (scripts/check-card.sh): a whole card written by the SD tool, its own start
script from p2 run on its own partitions (C0-C2).
Linux, root (losetup, sgdisk, mke2fs, mkfs.fat). Optional, to run the device's own programs under
qemu-mipsel: OJ_GROW_TOOLS=<dir> holding wrappers for its dumpe2fs, e2fsck and resize2fs (1.45.7), and
OJ_GROW_SHELL="qemu-mipsel -L <root> <root>/bin/busybox.nosuid ash" for its busybox 1.31.1.
"""
import os, re, shutil, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
S10 = os.path.join(HERE, "..", "system", "S10_init_fs.sh")
sys.path.insert(0, os.path.join(HERE, "..", "..", "sdcard"))
import make_card_image  # noqa: E402  (the music partition exactly as the card image makes it)
MiB = 1 << 20
FAILS = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -> %s" % (detail,)))
    if not ok:
        FAILS.append(name)


def run(cmd, **kw):
    return subprocess.run(cmd, shell=isinstance(cmd, str), capture_output=True, text=True, **kw)


def must(cmd):
    r = run(cmd)
    if r.returncode != 0:
        raise SystemExit("%s: %s %s" % (cmd, r.stdout, r.stderr))
    return r.stdout


def function_text(src=None):
    """oj_grow_log and oj_grow_content, as they are in the start script (the repository's, or the text
    given: the one on a card), pointed at the test's places."""
    s = (open(S10).read() if src is None else src).replace("\r", "")
    m = re.search(r"^oj_grow_log\(\) \{.*?^\}\n^oj_grow_content\(\) \{.*?^\}\n", s, re.S | re.M)
    if not m:
        raise SystemExit("oj_grow_log / oj_grow_content not found in S10_init_fs.sh")
    return m.group(0)


def shell():
    if os.environ.get("OJ_GROW_SHELL"):
        return os.environ["OJ_GROW_SHELL"].split()
    for c in (["busybox", "ash"], ["sh"]):
        if shutil.which(c[0]) and (c[0] != "busybox" or run("busybox ash -c true").returncode == 0):
            return c
    raise SystemExit("no shell")


class Card:
    """A card file with the Jooki's 7 partitions (small), attached with its partitions."""

    def __init__(self, work, total_mib=0, content_fs_mib=0, image=None):
        self.work = work
        self.s10 = None
        if image:
            self._attach(image)
            return
        self.img = os.path.join(work, "card.img")
        with open(self.img, "wb") as f:
            f.truncate(total_mib * MiB)
        sizes = ["8M", "8M", "8M", "4M", "8M", "16M"]   # p1..p6, small: only p6 (FAT) and p7 are used
        cmd = ["sgdisk", "-Z", self.img]
        for i, sz in enumerate(sizes, 1):
            cmd += ["-n", "%d:0:+%s" % (i, sz)]
        cmd += ["-n", "7:0:0"]
        must(cmd)
        self.dev = must(["losetup", "-f", "--show", "-P", self.img]).strip()
        for _ in range(50):
            if os.path.exists(self.dev + "p7"):
                break
            time.sleep(0.1)
        self.p6, self.p7 = self.dev + "p6", self.dev + "p7"
        must(["mkfs.fat", "-F", "16", "-n", "config", self.p6])
        # the music filesystem as the card image makes it, smaller than its partition
        st = os.path.join(work, "st")
        for d in ("jooki/artwork", "jooki/uploads", "jooki/assets", "logs/syslog-ng", "ota2"):
            os.makedirs(os.path.join(st, d), exist_ok=True)
        open(os.path.join(st, "jooki", "uploads", "song.mp3"), "wb").write(b"ID3" + os.urandom(4096))
        fsimg = os.path.join(work, "p7.img")
        make_card_image.mk_ext4(fsimg, content_fs_mib * MiB, st, features=make_card_image.CONTENT_FEATURES,
                                extra=("-i", str(make_card_image.CONTENT_INODE_RATIO)))
        must(["dd", "if=" + fsimg, "of=" + self.p7, "bs=1M", "conv=fsync,notrunc", "status=none"])
        self.ext = os.path.join(work, "external")
        self.cfg = os.path.join(work, "config")
        os.makedirs(self.ext)
        os.makedirs(self.cfg)
        must(["mount", self.p6, self.cfg])
        os.makedirs(os.path.join(self.cfg, "log"))
        self.log = os.path.join(self.cfg, "log", "openjooki-grow.log")

    def _attach(self, image):
        """A whole card written by the SD tool: its own start script (p2) runs on its own partitions."""
        self.img = image
        self.dev = must(["losetup", "-f", "--show", "-P", self.img]).strip()
        for _ in range(50):
            if os.path.exists(self.dev + "p7"):
                break
            time.sleep(0.1)
        self.p6, self.p7 = self.dev + "p6", self.dev + "p7"
        sysdir = os.path.join(self.work, "p2")
        os.makedirs(sysdir)
        must(["mount", "-o", "ro", self.dev + "p2", sysdir])
        try:
            self.s10 = open(os.path.join(sysdir, "etc", "rcS.d", "S10_init_fs.sh")).read()
        finally:
            run(["umount", sysdir])
        self.ext = os.path.join(self.work, "external")
        self.cfg = os.path.join(self.work, "config")
        os.makedirs(self.ext)
        os.makedirs(self.cfg)
        must(["mount", self.p6, self.cfg])
        os.makedirs(os.path.join(self.cfg, "log"), exist_ok=True)
        self.log = os.path.join(self.cfg, "log", "openjooki-grow.log")

    def part_sectors(self):
        return int(open("/sys/class/block/%s/size" % os.path.basename(self.p7)).read())

    def fs_sectors(self):
        out = run(["dumpe2fs", "-h", self.p7]).stdout
        bc = int(re.search(r"^Block count:\s+(\d+)", out, re.M).group(1))
        bs = int(re.search(r"^Block size:\s+(\d+)", out, re.M).group(1))
        return bc * bs // 512

    def mounted(self):
        return any(line.split()[1] == self.ext for line in open("/proc/mounts") if len(line.split()) > 1)

    def mount(self):
        must(["mount", self.p7, self.ext])

    def grow(self, tools=None):
        """Run the start script's function, as S10 does (after `mount -a` and `mkdir -p /mnt/config/log`)."""
        fn = function_text(self.s10)
        fn = fn.replace("/mnt/config", self.cfg).replace("/jooki/external", self.ext)
        # the Jooki's fstab mounts /jooki/external by its name; here, the loop partition
        fn = fn.replace("mount %s ||" % self.ext, "mount %s %s ||" % (self.p7, self.ext))
        if tools:
            fn = fn.replace("/sbin/", tools.rstrip("/") + "/")
        script = "JOOKI_SDCARD_DEV=%s\nJOOKI_PART_CONTENT=7\n%s\noj_grow_content\necho END\n" % (self.dev, fn)
        t0 = time.time()
        r = subprocess.run(shell() + ["-c", script], capture_output=True, text=True, timeout=600)
        return r, time.time() - t0

    def close(self):
        for m in (self.ext, self.cfg):
            run(["umount", m])
        run(["losetup", "-d", self.dev])


def check_card(image, tools):
    """A card written by the SD tool (scripts/check-card.sh): the Jooki's first start, the step that
    stopped in #57. Its own S10 (from p2) grows its music partition, mounted as `mount -a` leaves it."""
    w = tempfile.mkdtemp()
    c = Card(w, image=image)
    try:
        check("C0 the card's start script grows unmounted",
              c.s10 and "oj_grow_content" in c.s10 and not re.search(r"^\s*/sbin/resize2fs -f", c.s10, re.M))
        c.mount()
        before, part = c.fs_sectors(), c.part_sectors()
        r, secs = c.grow(tools)
        log = open(c.log).read() if os.path.exists(c.log) else ""
        check("C1 the first start goes past the grow (%.1f s)" % secs, "END" in r.stdout and secs < 60, (r.stdout, r.stderr))
        check("C1 the music space fills the card (%d -> %d of %d sectors)" % (before, c.fs_sectors(), part),
              part - c.fs_sectors() < 131072)
        check("C1 ... mounted again, with the Jooki's folders",
              c.mounted() and all(os.path.isdir(os.path.join(c.ext, d)) for d in ("jooki/uploads", "jooki/artwork", "logs/syslog-ng")))
        check("C1 ... and logged", "resize2fs: 0" in log, log)
        run(["umount", c.ext])
        e = run(["e2fsck", "-fn", c.p7])
        check("C1 the music filesystem is clean", e.returncode == 0, e.stdout[-400:])
        c.mount()
        r, _ = c.grow(tools)
        check("C2 the next start does nothing", "END" in r.stdout and c.mounted() and "resize2fs: 0" in log
              and open(c.log).read() == log)
    finally:
        c.close()
        shutil.rmtree(w, ignore_errors=True)


def main():
    if os.geteuid() != 0:
        raise SystemExit("run as root")
    tools = os.environ.get("OJ_GROW_TOOLS")
    if len(sys.argv) == 3 and sys.argv[1] == "--card":
        check_card(sys.argv[2], tools)
        print("\n%d failure(s)" % len(FAILS) if FAILS else "\nall passed")
        sys.exit(1 if FAILS else 0)
    fn = function_text()
    check("G0 the start script no longer grows the mounted partition",
          not re.search(r"^\s*/sbin/resize2fs -f", open(S10).read(), re.M)
          and re.search(r"^oj_grow_content$", open(S10).read(), re.M),
          "the mounted grow is still there, or oj_grow_content is not called")
    check("G0 ... and the function only uses the device's busybox and e2fsprogs",
          not re.search(r"\b(blockdev|lsblk|findmnt|stat -c)\b", fn), fn)

    # G1 + G5: mounted, smaller than its partition
    w = tempfile.mkdtemp()
    c = Card(w, 2048, 128)
    try:
        c.mount()
        before, part = c.fs_sectors(), c.part_sectors()
        r, secs = c.grow(tools)
        log = open(c.log).read() if os.path.exists(c.log) else ""
        check("G1 the function ran to its end", "END" in r.stdout, (r.stdout, r.stderr))
        check("G1 the music filesystem fills its partition", part - c.fs_sectors() < 131072,
              (before, c.fs_sectors(), part))
        check("G1 ... and it is mounted again", c.mounted())
        check("G1 the song and the folders are still there",
              os.path.getsize(os.path.join(c.ext, "jooki", "uploads", "song.mp3")) == 4099
              and os.path.isdir(os.path.join(c.ext, "logs", "syslog-ng")))
        check("G1 the log on the FAT partition says what was done",
              "growing the music partition" in log and "resize2fs: 0" in log and "e2fsck: 0" in log, log)
        check("G5 it takes a few seconds (%.1f s)" % secs, secs < 30, secs)
        run(["umount", c.ext])
        e = run(["e2fsck", "-fn", c.p7])
        check("G1 the filesystem is clean", e.returncode == 0, e.stdout[-400:])
        c.mount()

        # G2: nothing to grow now
        os.remove(c.log)
        mounts_before = open("/proc/mounts").read()
        r, secs = c.grow(tools)
        check("G2 nothing to grow: the function ends", "END" in r.stdout, (r.stdout, r.stderr))
        check("G2 ... without unmounting or writing a log", not os.path.exists(c.log) and c.mounted()
              and open("/proc/mounts").read() == mounts_before)
    finally:
        c.close()
        shutil.rmtree(w, ignore_errors=True)

    # G3: in use
    w = tempfile.mkdtemp()
    c = Card(w, 1024, 128)
    try:
        c.mount()
        before = c.fs_sectors()
        holder = open(os.path.join(c.ext, "jooki", "uploads", "song.mp3"), "rb")
        r, _ = c.grow(tools)
        holder.close()
        log = open(c.log).read() if os.path.exists(c.log) else ""
        check("G3 in use: the function ends", "END" in r.stdout, (r.stdout, r.stderr))
        check("G3 ... not grown, still mounted", c.fs_sectors() == before and c.mounted(), (before, c.fs_sectors()))
        check("G3 ... and the log says so", "busy" in log, log)
    finally:
        c.close()
        shutil.rmtree(w, ignore_errors=True)

    # G4: not mounted
    w = tempfile.mkdtemp()
    c = Card(w, 1024, 128)
    try:
        r, _ = c.grow(tools)
        check("G4 not mounted at first: grown", c.part_sectors() - c.fs_sectors() < 131072, (r.stdout, r.stderr))
        check("G4 ... and mounted", c.mounted())
    finally:
        c.close()
        shutil.rmtree(w, ignore_errors=True)

    print("\n%d failure(s)" % len(FAILS) if FAILS else "\nall passed")
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
