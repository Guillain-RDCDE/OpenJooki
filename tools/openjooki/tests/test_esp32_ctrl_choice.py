"""Which esp32_ctrl a Jooki starts (system/oj-esp32-ctrl.sh, docs/30): OpenJooki's own (volume API 2)
only with OpenJooki's chip firmware accepted; the original one in every other case. Also: the three
places that start it (ml-start-app.sh, oj-security.sh, the core's broker_start) ask the same script,
and the image carries the controller built by tools/firmware/build_mips.sh, byte for byte.
  python3 test_esp32_ctrl_choice.py        (needs sh; no Jooki, no core)
"""
import hashlib
import os
import shutil
import stat
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
SYSTEM = os.path.join(REPO, "tools", "openjooki", "system")
SCRIPT = os.path.join(SYSTEM, "oj-esp32-ctrl.sh")
BINARY = os.path.join(SYSTEM, "esp32_ctrl-oj")
SHA = "f194a890bd097cb0b54b901f552a4d916a4fb7c6204947b2c20fb7d80a5a337f"   # tools/firmware/README.md
fails = 0


def check(name, ok, detail=""):
    global fails
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  (%s)" % detail))
    if not ok:
        fails += 1


t = tempfile.mkdtemp(prefix="oj-ctrl-")
oj, stock, state, force = (os.path.join(t, n) for n in ("esp32_ctrl", "stock_esp32_ctrl", "state", "force"))
for p in (oj, stock):
    open(p, "w").write("#!/bin/sh\n")
    os.chmod(p, 0o755)


def choose(st=None, forced=False, oj_exec=True):
    for p in (state, force):
        if os.path.exists(p):
            os.remove(p)
    if st is not None:
        open(state, "w").write(st)
    if forced:
        open(force, "w").write("")
    if os.path.exists(oj):
        os.chmod(oj, 0o755 if oj_exec else 0o644)
    env = dict(os.environ, OJ_CTRL_OJ=oj, OJ_CTRL_STOCK=stock, OJ_CTRL_STATE=state, OJ_CTRL_FORCE_STOCK=force)
    r = subprocess.run(["sh", SCRIPT], capture_output=True, text=True, env=env)
    return r.stdout.strip(), r.returncode


check("the script parses (sh -n)", subprocess.run(["sh", "-n", SCRIPT]).returncode == 0)
check("the script is executable in git", os.stat(SCRIPT).st_mode & stat.S_IXUSR or
      "100755" in subprocess.run(["git", "-C", REPO, "ls-files", "-s", "tools/openjooki/system/oj-esp32-ctrl.sh"],
                                 capture_output=True, text=True).stdout)
check("accepted chip firmware: OpenJooki's esp32_ctrl", choose("accepted\n") == (oj, 0), choose("accepted\n"))
check("accepted, with more lines after the state: still OpenJooki's", choose("accepted\nversion: older\n") == (oj, 0))
for st in (None, "", "none\n", "staged\n", "flashing\n", "trying\n", "restore\n", "restoring\n", "restored\n",
           "failed-damaged\n", "restore-failed\n", "accepted-but-not\n", " accepted\n"):
    check("state %r: the original esp32_ctrl" % st, choose(st) == (stock, 0), choose(st))
check("the parent's file esp32_ctrl-stock: the original, even accepted", choose("accepted\n", forced=True) == (stock, 0))
check("OpenJooki's file not executable: the original", choose("accepted\n", oj_exec=False) == (stock, 0))
os.remove(oj)
check("OpenJooki's file missing: the original", choose("accepted\n") == (stock, 0))

start = open(os.path.join(SYSTEM, "ml-start-app.sh")).read()
check("ml-start-app.sh asks the script, falls back to the original, starts what it got",
      "ESP32_CTRL=$(/jooki/bin/oj-esp32-ctrl 2>/dev/null)" in start and
      '[ -x "$ESP32_CTRL" ] || ESP32_CTRL=/jooki/bin/esp32_ctrl' in start and
      '/jooki/bin/ml-launch-controller.sh "$ESP32_CTRL" -5 &' in start and
      "ml-launch-controller.sh /jooki/bin/esp32_ctrl" not in start)
sec = open(os.path.join(SYSTEM, "oj-security.sh")).read()
check("oj-security.sh starts the same one again after a broker restart",
      'e=$(/jooki/bin/oj-esp32-ctrl 2>/dev/null)' in sec and '"$L" "$p"' in sec)
check("oj-security.sh sees a launcher of either file", '*"ml-launch-controller.sh "*"/$1 "*' in sec)
core_shell = open(os.path.join(REPO, "core", "adapters", "shell.lua")).read()
check("the core's broker_start starts the same one", 'e=$(/jooki/bin/oj-esp32-ctrl 2>/dev/null)' in core_shell and '"$L" "$p" "$2"' in core_shell)
for name, text in (("ml-start-app.sh", start), ("oj-security.sh", sec)):
    check(name + " parses (sh -n)", subprocess.run(["sh", "-n", "-c", text]).returncode == 0)

sys.path.insert(0, os.path.join(REPO, "tools", "openjooki"))
import jooki  # noqa: E402
files = jooki.system_files(True)
check("the image carries OpenJooki's esp32_ctrl as /jooki/lib/esp32_ctrl (named esp32_ctrl: pidof finds it)",
      files.get("/jooki/lib/esp32_ctrl") == "esp32_ctrl-oj" and jooki.file_mode("/jooki/lib/esp32_ctrl") == "755")
check("and the script as /jooki/bin/oj-esp32-ctrl, executable",
      files.get("/jooki/bin/oj-esp32-ctrl") == "oj-esp32-ctrl.sh" and jooki.file_mode("/jooki/bin/oj-esp32-ctrl") == "755")
check("the original /jooki/bin/esp32_ctrl is not replaced", "/jooki/bin/esp32_ctrl" not in files)
check("only with the core (a 1.x install keeps everything original)", "/jooki/lib/esp32_ctrl" not in jooki.system_files(None))
data = open(BINARY, "rb").read()
check("the controller is the reproducible build (SHA-256 %s...)" % SHA[:8], hashlib.sha256(data).hexdigest() == SHA,
      hashlib.sha256(data).hexdigest())
# ELF: 32-bit, little endian, MIPS, executable, no interpreter (static): it needs nothing new on the Jooki
check("ELF 32-bit little-endian MIPS executable", data[:4] == b"\x7fELF" and data[4] == 1 and data[5] == 1 and
      int.from_bytes(data[16:18], "little") == 2 and int.from_bytes(data[18:20], "little") == 8)
check("static: no program interpreter", b"/lib/ld" not in data)
shutil.rmtree(t)
print("%d failed" % fails)
sys.exit(1 if fails else 0)
