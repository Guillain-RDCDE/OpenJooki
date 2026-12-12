#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
OpenJooki — safe recovery of a Jooki v2 from a computer.

Anti-brick promise (see README): never touches the bootloader nor the
factory partition; backs up before any write; system changes go through A/B
(spare partition, armed U-Boot rollback). This file: discover, info, backup, and
the A/B install of the OpenJooki core and page (`patch webui --core`).
Music and playlists are managed from the Jooki's own page.
Python 3, standard library only (paho-mqtt only to open the maintenance SSH from a 2.1+ Jooki).
"""
__version__ = "0.5.0"
import argparse, os, re, socket, struct, subprocess, sys, time, json, random, hashlib
import urllib.parse, urllib.request, concurrent.futures, datetime, io, tarfile

HOME = os.path.expanduser("~/.openjooki")
KEY  = os.path.join(HOME, "id_jooki_rsa")
BKP  = os.path.join(HOME, "backups")
DEFAULT_HOST = os.environ.get("JOOKI_HOST", "192.168.1.61")
# Hardware models OpenJooki currently supports (Jooki v2 = Ingenic X1000).
# A firmware is refused on any other model (e.g. a v1) BEFORE any write.
SUPPORTED_DEVICE_TYPES = ("ml-j2000",)
MQTT_PORT = 1883

SSH_OPTS = [
    "-o","BatchMode=yes","-o","ConnectTimeout=8","-o","StrictHostKeyChecking=accept-new",
    "-o","UserKnownHostsFile="+os.path.join(HOME,"known_hosts"),
    "-o","HostKeyAlgorithms=+ssh-rsa","-o","PubkeyAcceptedAlgorithms=+ssh-rsa",
    "-o","KexAlgorithms=+diffie-hellman-group14-sha1,diffie-hellman-group1-sha1",
    "-o","Ciphers=+aes128-ctr,aes128-cbc,3des-cbc","-o","MACs=+hmac-sha1",
    "-o","IdentitiesOnly=yes",
]
SSH_PORT = "2222"
def log(*a): print(*a, flush=True)

# ---------------- HTTP / /ll ----------------
def http_get(host, path, timeout=8):
    try:
        with urllib.request.urlopen("http://%s%s"%(host,path), timeout=timeout) as r:
            return r.status, r.read()
    except Exception as e:
        return None, str(e).encode()

def ll(host, cmd, timeout=10):
    q = urllib.parse.urlencode({"action": cmd})
    _, body = http_get(host, "/ll?"+q, timeout=timeout)
    return (body or b"").decode(errors="replace").strip()

def is_jooki(host):
    st, body = http_get(host, "/", timeout=3)
    if st == 200 and (b"jooki" in body.lower() or b"My Jooki" in body): return True
    st, _ = http_get(host, "/ping", timeout=3); return st is not None

# ---------------- SSH ----------------
def ssh(host, remote_cmd, timeout=120):
    cmd = ["ssh","-p",SSH_PORT,"-i",KEY]+SSH_OPTS+["root@"+host, remote_cmd]
    return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)

def ssh_ok(host):
    try:
        r = ssh(host, "echo OK", timeout=12); return r.returncode==0 and "OK" in (r.stdout or "")
    except Exception: return False

def ensure_key():
    os.makedirs(HOME, exist_ok=True); os.chmod(HOME, 0o700)
    if not os.path.exists(KEY):
        subprocess.run(["ssh-keygen","-t","rsa","-b","2048","-C","openjooki","-f",KEY,"-N",""],
                       check=True, capture_output=True)
    return open(KEY+".pub").read().split()[1]

def install_key(host):
    b64 = ensure_key()
    ll(host,"mkdir -p /home/root/.ssh"); ll(host,"chmod 700 /home/root/.ssh")
    ll(host,"printf 'ssh-rsa ' > /home/root/.ssh/authorized_keys")
    for i in range(0,len(b64),24):
        ll(host,"printf '%s' >> /home/root/.ssh/authorized_keys" % b64[i:i+24])
    ll(host,"echo >> /home/root/.ssh/authorized_keys"); ll(host,"chmod 600 /home/root/.ssh/authorized_keys")

def _ws_ssh_on(host, timeout=12):
    """Open maintenance SSH the way the Settings page does: OJ_SSH_ON over the MQTT WebSocket (8000)
    with the per-Jooki password from /oj-auth.json. Since 2.1 web_ctrl (and /ll) is gone, this is how
    the tool starts dropbear; the Mac's key lives on /data and survives, so no key install is needed.
    Returns True when the device reports maintenance SSH on. Needs paho-mqtt (present on the Mac)."""
    try:
        import paho.mqtt.client as mqtt
    except Exception:
        return False
    try:
        auth = json.loads((http_get(host, "/oj-auth.json", timeout=6)[1]) or b"{}")
    except Exception:
        auth = {}
    if not auth.get("mqttUser"):
        return False
    st = {}
    def on_msg(_c, _u, m):
        try: d = json.loads(m.payload.decode())
        except Exception: return
        if m.topic.endswith("/state") and isinstance(d, dict): st.update(d)
    try:
        cid = "ojtool-%d" % random.randint(0, 99999)
        try: c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, cid, transport="websockets")
        except AttributeError: c = mqtt.Client(cid, transport="websockets")
        c.username_pw_set(auth["mqttUser"], auth["mqttPass"]); c.on_message = on_msg
        c.connect(host, int(auth.get("wsPort", 8000))); c.subscribe("/j/web/output/#"); c.loop_start()
        time.sleep(0.4)
        c.publish("/j/web/input/OJ_SSH_ON", "{}")
        end = time.time() + timeout; ok = False
        while time.time() < end:
            if (st.get("maintenance") or {}).get("ssh") is True: ok = True; break
            time.sleep(0.2)
        c.loop_stop(); c.disconnect()
        return ok
    except Exception:
        return False

def ensure_ssh(host):
    if ssh_ok(host): return True
    # 2.1: no more /ll -> open dropbear over the WebSocket (the Mac's key is kept on /data)
    if _ws_ssh_on(host):
        time.sleep(2)
        if ssh_ok(host): return True
    # legacy path (a factory Jooki, or a pre-2.1 OpenJooki that still runs web_ctrl)
    for attempt in range(1,6):
        ll(host,"dropbear -p 2222 -R"); time.sleep(3)
        if ssh_ok(host): return True
        if attempt==2: install_key(host)
    return ssh_ok(host)

def read_remote_json(host, path):
    r = ssh(host, "cat %s" % path)
    if r.returncode!=0: return None
    try: return json.loads(r.stdout)
    except Exception: return None
def quick_backup(host):
    ts=datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    out=os.path.join(BKP,ts); os.makedirs(out,exist_ok=True)
    p=os.path.join(out,"content-safety.tar.gz")
    with open(p,"wb") as f:
        cmd=["ssh","-p",SSH_PORT,"-i",KEY]+SSH_OPTS+["root@"+host,
             "tar czf - /jooki/external/jooki/playlists.json /jooki/external/jooki/tokens.json /jooki/external/jooki/tracks.json 2>/dev/null"]
        subprocess.run(cmd, stdout=f, stderr=subprocess.DEVNULL, timeout=120)
    ok=subprocess.run(["gzip","-t",p]).returncode==0
    log("  safety backup: %s (%s)" % (p, "OK" if ok else "?"))
    return ok

# ---------------- Commands ----------------
def cmd_discover(args):
    s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM)
    try: s.connect(("8.8.8.8",80)); local=s.getsockname()[0]
    finally: s.close()
    base=".".join(local.split(".")[:3]); log("Scanning %s.0/24..."%base)
    def probe(i):
        ip="%s.%d"%(base,i)
        try:
            with socket.create_connection((ip,80),timeout=0.4): pass
        except Exception: return None
        return ip if is_jooki(ip) else None
    found=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=64) as ex:
        for r in ex.map(probe,range(1,255)):
            if r: found.append(r)
    log("Jooki found: "+", ".join("http://%s"%f for f in found) if found else "No Jooki found.")
    return 0

def cmd_info(args):
    host=args.host
    if not is_jooki(host): log("Jooki unreachable at %s"%host); return 2
    if not ensure_ssh(host): log("SSH access failed."); return 3
    r=ssh(host,'echo "host=$(hostname)"; echo "kernel=$(uname -r) $(uname -m)"; '
               'echo "artifact=$(cat /etc/mender/artifact_info 2>/dev/null)"; '
               'echo "esp32_fw=$(cat /sys/kernel/htdrv/fw_version 2>/dev/null)"; '
               'echo "boot_part=$(fw_printenv mender_boot_part 2>/dev/null)"; '
               'df -h | grep -E "mmcblk|/jooki|Filesystem"')
    log(r.stdout.strip()); return 0

def cmd_backup(args):
    host=args.host
    if not is_jooki(host): log("Jooki unreachable"); return 2
    if not ensure_ssh(host): log("SSH access failed."); return 3
    ts=datetime.datetime.now().strftime("%Y%m%d-%H%M%S"); out=os.path.join(BKP,ts); os.makedirs(out,exist_ok=True)
    def pull(name, tar):
        p=os.path.join(out,name); log("  -> %s ..."%name)
        with open(p,"wb") as f:
            subprocess.run(["ssh","-p",SSH_PORT,"-i",KEY]+SSH_OPTS+["root@"+host,tar],
                           stdout=f, stderr=subprocess.DEVNULL, timeout=1800)
        ok=subprocess.run(["gzip","-t",p]).returncode==0
        log("     %s (%d B) %s"%(name,os.path.getsize(p),"OK" if ok else "INTEGRITY ?"))
    log("Backup -> %s"%out)
    pull("jooki-system.tar.gz","tar czf - /jooki/app /jooki/bin /jooki/lib /jooki/internal /data /mnt/config /etc/esp32 /boot /etc/default/dropbear 2>/dev/null")
    if getattr(args,"quick",False): log("  (--quick: content skipped)")
    else: pull("jooki-content.tar.gz","tar czf - /jooki/external 2>/dev/null")
    open(os.path.join(out,"info.txt"),"w").write(ssh(host,'uname -a; cat /etc/mender/artifact_info; ls -la /boot').stdout or "")
    log("Backup finished in %s"%out); return 0

# ---------------- A/B patch (proven mechanism: clone + switch + revert) ----------------
def _device_type(host):
    """Return the Mender device_type identifying the hardware model (e.g. 'ml-j2000'
    for a Jooki v2). This is the canonical model id used to refuse a firmware meant
    for another model. Empty string if it cannot be read."""
    for path in ("/etc/mender/device_type", "/data/mender/device_type",
                 "/var/lib/mender/device_type"):
        out = ssh(host, "cat %s 2>/dev/null" % path).stdout.strip()
        if out:
            return out.split("=")[-1].strip()
    return ""


def _boot_part(host):
    r=ssh(host,"fw_printenv mender_boot_part 2>/dev/null | sed 's/.*=//'")
    return (r.stdout or "").strip()

def _spare(part): return "2" if part=="3" else "3"

def ab_status(host):
    a=_boot_part(host); s=_spare(a) if a in ("2","3") else "?"
    cur=ssh(host,"cat /etc/mender/artifact_info").stdout.strip()
    sp=ssh(host,"mkdir -p /mnt/spchk; mount -o ro /dev/mmcblk0p%s /mnt/spchk 2>/dev/null && cat /mnt/spchk/etc/mender/artifact_info; umount /mnt/spchk 2>/dev/null"%s).stdout.strip()
    log("ACTIVE partition = p%s  (%s)"%(a,cur))
    log("SPARE partition = p%s (%s)"%(s,sp))
    return a

def ab_clone(host):
    """Clone the active partition to the spare partition (verified). Does not touch boot."""
    a=_boot_part(host)
    if a not in ("2","3"): log("unexpected boot_part: %r"%a); return 1
    s=_spare(a); act="/dev/mmcblk0p"+a; spa="/dev/mmcblk0p"+s
    cl=ssh(host,"cat /proc/cmdline").stdout
    if ("root=%s"%act) not in cl: log("Safety: root!=active, aborting."); return 1
    szs={l.split()[3]:l.split()[2] for l in ssh(host,"grep -E 'mmcblk0p[23] ' /proc/partitions").stdout.splitlines()}
    if szs.get("mmcblk0p2")!=szs.get("mmcblk0p3"): log("Safety: p2/p3 sizes !=, aborting."); return 1
    cur=ssh(host,"cat /etc/mender/artifact_info").stdout.strip()
    log("Clone %s -> %s (dd on the card, ~1-2 min)..."%(act,spa))
    out=ssh(host,"sync; dd if=%s of=%s bs=4M 2>&1; sync; echo RC=$?"%(act,spa),timeout=300).stdout
    if "RC=0" not in out: log("dd failed (boot unchanged): %s"%out[-200:]); return 1
    chk=ssh(host,"mkdir -p /mnt/spchk; mount -o ro %s /mnt/spchk 2>&1 && { echo MOUNT_OK; ls /mnt/spchk/boot/uImage; echo ART=$(cat /mnt/spchk/etc/mender/artifact_info); }; umount /mnt/spchk 2>&1"%spa).stdout
    ok=("MOUNT_OK" in chk) and ("uImage" in chk) and (cur.split("=")[-1] in chk)
    log("Clone %s. Spare p%s = %s"%("VERIFIED OK" if ok else "TO VERIFY", s, "bootable clone of the active system" if ok else "?"))
    log("Boot was NOT modified (still p%s)."%a)
    return 0 if ok else 1

def _reboot(host):
    try: ssh(host,"sync; sync; (reboot || busybox reboot || /sbin/reboot || echo b > /proc/sysrq-trigger) >/dev/null 2>&1 &",timeout=8)
    except Exception: pass
    time.sleep(3)
    if is_jooki(host):
        try: ssh(host,"echo b > /proc/sysrq-trigger 2>/dev/null &",timeout=6)
        except Exception: pass

# A Jooki whose Wi-Fi starts slowly is back on the network only minutes after a restart; the Wi-Fi
# watchdog gives it 10 min before restarting it (wifi_watchdog_s, core/services/network.lua).
BOOT_WAIT_S = 600
AB_LOST = 4   # ab_switch: the Jooki did not come back, the trial is still armed

def ab_switch(host, part):
    """Switch to p<part> with U-Boot rollback ARMED (like a real Mender update).
       Counter reset to zero + monitored trial (upgrade_available=1) BEFORE the reboot:
       if the partition does not start, U-Boot (bootlimit=1) reverts to the other ON ITS OWN.
       If it starts fine, we settle the trial (commit: upgrade_available=0).
       Returns 0 when settled, AB_LOST when the Jooki is not back within BOOT_WAIT_S (nothing more
       can be sent to it), 2 when it is back but not on p<part>."""
    if part not in ("2","3"): log("invalid partition"); return 1
    log("Switching to p%s (rollback armed) ..."%part)
    # Arming identical to a Mender update: counter at 0 + monitored trial.
    arm=("echo -n 0 > /sys/kernel/htdrv/bootcount 2>/dev/null; "
         "fw_setenv bootcount 0; fw_setenv upgrade_available 1; "
         "fw_setenv mender_boot_part %s; fw_setenv mender_boot_part_hex %s")%(part,part)
    ssh(host, arm, timeout=30)
    _reboot(host)
    for _ in range(40):
        if not is_jooki(host): break
        time.sleep(1)
    log("  rebooting (~1-2 min, up to %d min while its Wi-Fi starts)..." % (BOOT_WAIT_S // 60))
    up=False; t0=time.monotonic(); said=0
    while time.monotonic() - t0 < BOOT_WAIT_S:
        if is_jooki(host): up=True; break
        if time.monotonic() - t0 >= said + 30:
            said += 30; log("  still waiting (%d s)..." % said)
        time.sleep(1)
    if not up:
        log("  !! not back on the network after %d min. The trial on p%s is still armed and not committed:"
            % (BOOT_WAIT_S // 60, part))
        log("     a restart before it is committed puts the Jooki back on p%s (U-Boot rollback)." % _spare(part))
        log("     Once it is reachable: jooki.py --host %s patch status, then patch switch %s to keep p%s."
            % (host, part, part))
        return AB_LOST
    for _ in range(6):
        if ensure_ssh(host): break
        time.sleep(5)
    bp=_boot_part(host); cl=ssh(host,"cat /proc/cmdline").stdout
    ok=(bp==part) and (("root=/dev/mmcblk0p%s"%part) in cl)
    if ok:
        # COMMIT: the partition boots correctly -> we settle the trial (no more pending rollback).
        ssh(host,"fw_setenv upgrade_available 0; /usr/bin/ht_reset_bootcount.sh >/dev/null 2>&1; echo -n 0 > /sys/kernel/htdrv/bootcount 2>/dev/null",timeout=30)
        ua=ssh(host,"fw_printenv upgrade_available 2>/dev/null").stdout.strip()
        log("  -> OK, boots on p%s, trial settled (%s)"%(part, ua or "upgrade_available=0")); return 0
    log("  -> TO VERIFY (mender_boot_part=%s) — trial NOT settled, U-Boot rollback stays armed"%bp); return 2

def switch_or_back(host, part, back):
    """ab_switch to p<part>, and to p<back> when p<part> does not boot right. Not when the Jooki is
       out of reach: nothing can be sent to it, and one that comes back on p<part> may be fine."""
    rc = ab_switch(host, part)
    if rc not in (0, AB_LOST): log("switch KO -> back to p%s" % back); ab_switch(host, back)
    return rc


# ---------------- "webui": the OpenJooki core + its web page, via A/B ----------------
WEBUI_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "webui")
WEBUI_FILES = ("volume-test.wav", "goodbye.mp3", "index.html", "app.js", "app.css", "mqtt.js",
               "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png",   # home-screen icon (make_icons.py)
               "mp3-worker.js", "lame.min.js", "lame.LICENSE.txt")   # FLAC/WAV -> MP3 in the browser (lamejs, LGPL-3.0)
# Folders of the page shipped whole (many small files): the token pictures of the library (docs/23 §5).
WEBUI_DIRS = ("tokimg",)
def webui_dir_files(d):
    """The files of one WEBUI_DIRS folder, as sorted names relative to that folder (no sub-folders)."""
    root = os.path.join(WEBUI_DIR, d)
    return sorted(f for f in os.listdir(root) if os.path.isfile(os.path.join(root, f)) and not f.startswith("."))
WEBUI_STALE = ("config.js",)   # shadowed by web_ctrl's "/config" prefix route: never ship it
WWW_PUBLIC = "/jooki/app/www/public"
WWW_ORIG = "/jooki/app/www/public-openjooki-orig"   # old 2018 web app, kept (not served)
OLD_WWW = ("index.html", "asset-manifest.json", "service-worker.js", "deezer_channel.html", "static/js", "static/css")
PLAYER_LIB = "/jooki/lib/player.lib"
# System files OpenJooki replaces (the original is kept once as <file>.openjooki-orig).
SYSTEM_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "system")
SYSTEM_FILES = {"/etc/syslog-ng/syslog-ng.conf": "syslog-ng.conf",   # logs stay on the Jooki
                "/etc/init.d/rcS": "rcS"}                             # boot timestamps in dmesg
# Only with the 2.0 core (--core): the start script without the 1 s wait before the player. The core
# says its boot orders to the ESP32 again by itself; the 1.x program does not, so it keeps the original.
# Also core-only: the boot script that applies the name chosen on the page (OJ_SET_NAME), and
# inittab, whose last sysinit line set the factory name again after rcS (now: that script, --name-only).
CORE_SYSTEM_FILES = {"/jooki/bin/ml-start-app.sh": "ml-start-app.sh",
                     "/jooki/bin/ml-jooki-hostname.sh": "ml-jooki-hostname.sh",
                     "/etc/inittab": "inittab",
                     # the speaker through the same "Softmaster" control as the headphones (docs/30)
                     "/etc/asound.conf": "asound.conf",
                     # the broker: page's WebSocket needs a per-Jooki password (docs/adr/0007)
                     "/etc/mosquitto/mosquitto.conf": "mosquitto.conf",
                     # generates that password before the broker starts (S58) and serves it to the page
                     "/etc/rcS.d/S57_oj-security.sh": "oj-security.sh",
                     # Wi-Fi start: no factory network added at every start, 30 s for the chip, no sticky factory flag
                     "/etc/rcS.d/S55_ml-start-wifi.sh": "S55_ml-start-wifi.sh",
                     # a Wi-Fi chip firmware on trial, written and undone by S55 (docs/32)
                     "/jooki/bin/oj-esp32-trial": "oj-esp32-trial.sh",
                     # OpenJooki's esp32_ctrl (volume API 2) and the script that says which one to start (docs/30)
                     "/jooki/lib/esp32_ctrl": "esp32_ctrl-oj",
                     "/jooki/bin/oj-esp32-ctrl": "oj-esp32-ctrl.sh",
                     # the broker always starts from its own settings, never from the card's FAT partition
                     "/etc/rcS.d/S58_mosquitto.sh": "S58_mosquitto.sh",
                     # a core that does not answer after the boot: back to the other partition, by itself
                     "/etc/rcS.d/S95_oj-guard.sh": "oj-guard.sh",
                     # the music partition grown unmounted, never in use: a new or bigger card starts (#57)
                     "/etc/rcS.d/S10_init_fs.sh": "S10_init_fs.sh"}
def system_files(core=None): return dict(SYSTEM_FILES, **(CORE_SYSTEM_FILES if core else {}))
# Only with the core: spotify_ctrl patched to start a playlist at a track and time
# (spotify_direct.py), built from the Jooki's own copy, and the file that tells the core so.
SPOTIFY_CTRL = "/jooki/bin/spotify_ctrl"
SPOTIFY_DIRECT_FLAG = "/jooki/lib/spotify-direct"
# Files that must stay executable (init runs rcS directly: without +x the Jooki would not start).
SYSTEM_MODES = {"/etc/init.d/rcS": "755", "/jooki/bin/ml-start-app.sh": "755", "/jooki/bin/ml-jooki-hostname.sh": "755",
                SPOTIFY_CTRL: "755",
                "/etc/rcS.d/S57_oj-security.sh": "755", "/etc/rcS.d/S55_ml-start-wifi.sh": "755",
                "/etc/rcS.d/S58_mosquitto.sh": "755", "/etc/rcS.d/S95_oj-guard.sh": "755",
                "/etc/rcS.d/S10_init_fs.sh": "755",
                "/jooki/bin/oj-esp32-trial": "755", "/jooki/lib/esp32_ctrl": "755", "/jooki/bin/oj-esp32-ctrl": "755"}
def file_mode(path): return SYSTEM_MODES.get(path, "644")

def ssh_bytes(host, remote_cmd, data=None, timeout=120):
    """ssh with binary stdin/stdout (busybox has no base64: we stream the bytes)."""
    cmd = ["ssh","-p",SSH_PORT,"-i",KEY]+SSH_OPTS+["root@"+host, remote_cmd]
    return subprocess.run(cmd, input=data, capture_output=True, timeout=timeout)

def _md5(b): return hashlib.md5(b).hexdigest()

def _mqtt_remlen(n):
    """MQTT's variable-length "remaining length" field."""
    out=b""
    while True:
        b=n%128; n//=128
        if n>0: b|=0x80
        out+=bytes([b])
        if n==0: break
    return out

def mqtt_get_state(host, timeout=8):
    """Ask the Jooki app for its state (proves the patched application runs).
    OpenJooki 2.1 binds the broker to 127.0.0.1 (docs/adr/0007), so 1883 is no
    longer reachable from the network: try it directly (1.x / un-hardened), then
    through an SSH tunnel to the Jooki's own localhost."""
    st = _mqtt_state_at(host, MQTT_PORT, timeout)
    if st is not None:
        return st
    return _mqtt_state_tunneled(host, timeout)

def _mqtt_state_tunneled(host, timeout=8):
    """Query the broker on the Jooki's 127.0.0.1:1883 through an SSH local forward."""
    lport = 21883
    tun = ["ssh","-p",SSH_PORT,"-i",KEY]+SSH_OPTS+["-N","-L","127.0.0.1:%d:127.0.0.1:%d" % (lport, MQTT_PORT),"root@"+host]
    p = subprocess.Popen(tun, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        deadline = time.time() + 6
        while time.time() < deadline:
            try:
                socket.create_connection(("127.0.0.1", lport), timeout=1).close(); break
            except Exception: time.sleep(0.3)
        return _mqtt_state_at("127.0.0.1", lport, timeout)
    finally:
        try: p.terminate()
        except Exception: pass

def _mqtt_state_at(host, port, timeout=8):
    cid = ("openjooki%d" % random.randint(0, 99999)).encode()
    vh = struct.pack("!H",4)+b"MQTT"+bytes([4,2])+struct.pack("!H",30)
    pl = struct.pack("!H",len(cid))+cid
    try:
        s = socket.create_connection((host, port), timeout=timeout)
    except Exception:
        return None
    try:
        s.sendall(bytes([0x10])+_mqtt_remlen(len(vh)+len(pl))+vh+pl)
        if s.recv(4)[:1] != b"\x20": return None
        t = b"/j/web/output/state"
        body = struct.pack("!H",1)+struct.pack("!H",len(t))+t+b"\x00"
        s.sendall(bytes([0x82])+_mqtt_remlen(len(body))+body)
        tp = b"/j/web/input/GET_STATE"; msg = b"{}"
        body = struct.pack("!H",len(tp))+tp+msg
        s.sendall(bytes([0x30])+_mqtt_remlen(len(body))+body)
        buf = b""; end = time.time()+timeout
        while time.time() < end:
            try: chunk = s.recv(65536)
            except socket.timeout: break
            if not chunk: break
            buf += chunk
            while len(buf) >= 2:
                mult, ln, i, done = 1, 0, 1, False
                while i < len(buf) and i <= 4:
                    b = buf[i]; i += 1; ln += (b & 127)*mult; mult *= 128
                    if not b & 128: done = True; break
                if not done or len(buf) < i+ln: break
                head, pk, buf = buf[0], buf[i:i+ln], buf[i+ln:]
                if head >> 4 == 3:
                    tl = struct.unpack("!H", pk[:2])[0]
                    try:
                        d = json.loads(pk[2+tl:].decode("utf-8"))
                        if isinstance(d, dict) and "db" in d: return d
                    except Exception: pass
        return None
    finally:
        try: s.sendall(bytes([0xE0,0x00]))
        except Exception: pass
        s.close()

CORE_FILE = "/jooki/lib/core.lua"   # the real core since ADR-0011; player.lib is only the loader

def load_core(path):
    """A 2.0 core built by tools/build/bundle.py (build/player.lib): same container as the
       original program (XOR + zlib), checked here before anything is written. Since ADR-0011
       this is the LOADER; the real core is delivered separately (see core_side_files)."""
    import playerlib as L
    lib = open(path, "rb").read()
    try: src = L.decode(lib)
    except Exception as e: raise RuntimeError("not a player.lib: %s" % e)
    if "_OPENJOOKI_CORE=" not in src[:300]: raise RuntimeError("%s is not an OpenJooki 2.0 core" % path)
    if len(src) >= 200 * 1024: raise RuntimeError("player.lib too large for the host (%d B)" % len(src))
    return lib

def core_side_files(path):
    """Files that must be installed next to player.lib. Since ADR-0011 a loader-style player.lib
       needs the real core at /jooki/lib/core.lua (build/core.min.lua, sibling of `path`), and the
       loader carries that file's exact byte length, so a stale build is caught here before install.
       A legacy single-file player.lib returns {} (nothing extra)."""
    import playerlib as L
    src = L.decode(open(path, "rb").read())
    if "_OPENJOOKI_LOADER" not in src[:400]:
        return {}
    core_path = os.path.join(os.path.dirname(os.path.abspath(path)), "core.min.lua")
    if not os.path.exists(core_path):
        raise RuntimeError("loader player.lib but no core.min.lua next to it (%s)" % core_path)
    data = open(core_path, "rb").read()
    m = re.search(r"local EXPECT=(\d+)", src)
    if m and int(m.group(1)) != len(data):
        raise RuntimeError("core.min.lua is %d B but the loader expects %d B (stale build?)"
                           % (len(data), int(m.group(1))))
    return {CORE_FILE: data}

def _webui_build(host, core):
    """The core (build/player.lib, the loader) + the web files + the system files to install;
       the Jooki's ORIGINAL player.lib is read first and kept (reversibility, ADR-0004)."""
    import playerlib as L
    r = ssh_bytes(host, "cat %s.openjooki-orig 2>/dev/null || cat %s" % (PLAYER_LIB, PLAYER_LIB))
    if r.returncode != 0 or len(r.stdout) < 1000: raise RuntimeError("cannot read player.lib")
    if L.is_openjooki(L.decode(r.stdout)): raise RuntimeError("the base player.lib is already OpenJooki's (original missing)")
    lib = load_core(core)
    files = {}
    for f in WEBUI_FILES:
        with open(os.path.join(WEBUI_DIR, f), "rb") as fh: files[WWW_PUBLIC+"/"+f] = fh.read()
    for d in WEBUI_DIRS:
        for f in webui_dir_files(d):
            with open(os.path.join(WEBUI_DIR, d, f), "rb") as fh: files[WWW_PUBLIC+"/"+d+"/"+f] = fh.read()
    for path, f in system_files(core).items():
        with open(os.path.join(SYSTEM_DIR, f), "rb") as fh: files[path] = fh.read()
    files.update(core_side_files(core))   # /jooki/lib/core.lua for a loader player.lib (ADR-0011)
    if core: files.update(spotify_direct_files(host))
    return r.stdout, lib, files

def spotify_direct_files(host):
    """The patched spotify_ctrl and its flag, built from the Jooki's original; nothing for a build
       the patch was not made for (Spotify characters then start their playlist from the top)."""
    import spotify_direct
    r = ssh_bytes(host, "cat %s.openjooki-orig 2>/dev/null || cat %s" % (SPOTIFY_CTRL, SPOTIFY_CTRL))
    data = r.stdout if r.returncode == 0 else b""
    patched = data if spotify_direct.is_patched(data) else spotify_direct.patch(data)
    if not patched:
        log("spotify_ctrl: unknown build (%d bytes), left as it is" % len(data)); return {}
    return {SPOTIFY_CTRL: patched, SPOTIFY_DIRECT_FLAG: b"spotify_ctrl patched by spotify_direct.py\n"}

def _webui_expected(lib, files, root=""):
    exp = {root+PLAYER_LIB: _md5(lib)}
    for path, b in files.items(): exp[root+path] = _md5(b)
    return exp

def _md5_match(host, exp, prefix=""):
    # the files of a WEBUI_DIRS folder are summed from inside it ("cd dir && md5sum *"): their ~700
    # full paths on one command line were too long for the Jooki's shell
    dirs = sorted({k.rsplit("/", 1)[0] for k in exp if any(k.rsplit("/", 1)[0].endswith(WWW_PUBLIC + "/" + d) for d in WEBUI_DIRS)})
    single = [k for k in sorted(exp) if k.rsplit("/", 1)[0] not in dirs]
    cmd = "md5sum " + " ".join(single) + " 2>/dev/null"
    for d in dirs:
        cmd += "; echo '@@ %s'; (cd %s && md5sum * 2>/dev/null)" % (d, d)
    out = ssh(host, prefix + cmd).stdout
    got, cur = {}, None
    for l in out.splitlines():
        if l.startswith("@@ "): cur = l[3:].strip(); continue
        p = l.split()
        if len(p) == 2: got[(cur + "/" + p[1]) if cur else p[1]] = p[0]
    return all(got.get(k) == v for k, v in exp.items())

def webui_active_ok(host, lib, files):
    return _md5_match(host, _webui_expected(lib, files))

def ab_webui(host, dry_run=False, core=None):
    """Install the new web page + application fixes via A/B (clone, write on the spare,
       switch with armed rollback, verify; back to the previous partition if anything is off).
       `core`: path of a 2.0 core (build/player.lib) installed instead of the patched program."""
    a = _boot_part(host)
    if a not in ("2","3"): log("unexpected boot_part: %r" % a); return 1
    s = _spare(a); sdev = "/dev/mmcblk0p"+s; MP = "/mnt/p2patch"
    try: orig, lib, files = _webui_build(host, core)
    except Exception as e: log("build failed: %s" % e); return 1
    log("player.lib: %d -> %d bytes (%s); web files: %s; system files: %s"
        % (len(orig), len(lib), "2.0 core " + os.path.basename(core) if core else "patched",
           ", ".join(WEBUI_FILES + tuple("%s/ (%d)" % (d, len(webui_dir_files(d))) for d in WEBUI_DIRS)),
           ", ".join(sorted(system_files(core)))))
    if webui_active_ok(host, lib, files):
        log("Web UI and fixes already installed (active partition). Nothing to do."); return 0
    if dry_run: log("[dry-run] build OK, nothing written"); return 0
    log("[1] backup"); quick_backup(host)
    log("[2] clone p%s -> p%s" % (a, s))
    if ab_clone(host) != 0: log("clone failed -> aborting (boot unchanged)"); return 1
    log("[3] writing on the spare partition")
    mnt = "set -e; mkdir -p %s; mount %s %s; trap 'umount %s 2>/dev/null' EXIT; " % (MP, sdev, MP, MP)
    # keep the originals once (never overwritten afterwards)
    prep = mnt + ("R=%s; test -f $R%s.openjooki-orig || cp -a $R%s $R%s.openjooki-orig; mkdir -p $R%s; "
                  % (MP, PLAYER_LIB, PLAYER_LIB, PLAYER_LIB, WWW_ORIG))
    for o in OLD_WWW:
        d = os.path.dirname(o)
        prep += ("if [ -e $R%s/%s ] && [ ! -e $R%s/%s ]; then mkdir -p $R%s/%s; mv $R%s/%s $R%s/%s; fi; "
                 % (WWW_PUBLIC, o, WWW_ORIG, o, WWW_ORIG, d, WWW_PUBLIC, o, WWW_ORIG, o))
    for o in WEBUI_STALE:
        prep += "rm -f $R%s/%s; " % (WWW_PUBLIC, o)
    for path in list(system_files(core)) + ([SPOTIFY_CTRL] if SPOTIFY_CTRL in files else []):
        # keep the original once; a file OpenJooki adds (no original on the base image) has none
        prep += "if [ -e $R%s ] && [ ! -e $R%s.openjooki-orig ]; then cp -a $R%s $R%s.openjooki-orig; fi; " % (path, path, path, path)
    prep += "sync; echo PREP_OK"
    r = ssh(host, prep, timeout=60)
    if "PREP_OK" not in r.stdout: log("prepare failed -> aborting (boot unchanged): %s" % (r.stdout+r.stderr)[-300:]); return 1
    in_dir = lambda p: any(p.startswith(WWW_PUBLIC + "/" + d + "/") for d in WEBUI_DIRS)
    targets = [(PLAYER_LIB, lib)] + sorted((p, b) for p, b in files.items() if not in_dir(p))
    for path, data in targets:
        m = file_mode(path)
        r = ssh_bytes(host, mnt+"cat > %s%s.new && chmod %s %s%s.new && mv %s%s.new %s%s && sync && echo PUT_OK"
                      % (MP, path, m, MP, path, MP, path, MP, path), data=data, timeout=60)
        if b"PUT_OK" not in r.stdout: log("write failed (%s) -> aborting (boot unchanged)" % path); return 1
    # a folder of many small files (the token pictures) goes as one tar, replacing the folder whole
    for d in WEBUI_DIRS:
        pre = WWW_PUBLIC + "/" + d + "/"
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w", format=tarfile.USTAR_FORMAT) as tf:
            for path, data in sorted(files.items()):
                if not path.startswith(pre): continue
                ti = tarfile.TarInfo(path[len(pre):]); ti.size = len(data); ti.mode = 0o644; ti.mtime = int(time.time())
                tf.addfile(ti, io.BytesIO(data))
        dst = MP + WWW_PUBLIC + "/" + d
        r = ssh_bytes(host, mnt+"rm -rf %s.new && mkdir -p %s.new && tar -xf - -C %s.new && rm -rf %s && mv %s.new %s && sync && echo PUT_OK"
                      % (dst, dst, dst, dst, dst, dst), data=buf.getvalue(), timeout=180)
        if b"PUT_OK" not in r.stdout: log("write failed (%s/) -> aborting (boot unchanged)" % d); return 1
    exp = _webui_expected(lib, files, root=MP)
    if not _md5_match(host, exp, prefix=mnt.replace("set -e; ", "")+" "):
        log("verification on the spare partition failed -> aborting (boot unchanged)"); return 1
    exe = [p for p in SYSTEM_MODES if SYSTEM_MODES[p] == "755" and p in files]
    if exe:
        r = ssh(host, mnt.replace("set -e; ", "") + " " + " && ".join("test -x %s%s" % (MP, p) for p in exe) + " && echo EXEC_OK")
        if "EXEC_OK" not in r.stdout: log("executable check on the spare partition failed -> aborting (boot unchanged)"); return 1
    log("    spare partition verified (md5 of %d files)" % len(exp))
    log("[4] switch to p%s (patched)" % s)
    rc = switch_or_back(host, s, a)
    if rc != 0: return AB_LOST if rc == AB_LOST else 2
    log("[5] verification on the running Jooki")
    # the reboot dropped the maintenance SSH; reopen it (over the WebSocket since 2.1 has no /ll)
    for _ in range(20):
        if is_jooki(host): break
        time.sleep(3)
    ensure_ssh(host)
    ok_files = webui_active_ok(host, lib, files)
    st = None
    for _ in range(20):
        try: st = mqtt_get_state(host)
        except Exception: st = None
        if st: break
        time.sleep(3)
    code, body = http_get(host, "/")
    ok_http = code == 200 and b"/app.js" in (body or b"")
    ok_app = bool(st) and isinstance(st.get("db"), dict)
    log("    files=%s  application=%s  web page=%s" % (ok_files, ok_app, ok_http))
    if ok_files and ok_app and ok_http:
        pls = st["db"].get("playlists") or {}
        n = len([k for k in pls if k != "TRASH"]) if isinstance(pls, dict) else 0
        log("WEBUI OK — Jooki on p%s, %d playlists, page http://%s/ . Rollback: jooki patch switch %s" % (s, n, host, a))
        return 0
    log("verify KO -> back to p%s" % a); ab_switch(host, a); return 2

def cmd_patch(args):
    host=args.host
    if not is_jooki(host): log("Jooki unreachable"); return 2
    if not ensure_ssh(host): log("SSH access failed."); return 3
    if args.action=="status": ab_status(host); return 0
    if args.action=="webui":
        if not args.core: log("patch webui needs --core build/player.lib (python3 tools/build/bundle.py builds it; ADR-0012)"); return 1
        return ab_webui(host, dry_run=args.dry_run, core=args.core)
    if args.action=="clone":  return ab_clone(host)
    if args.action=="switch":
        if not args.part: log("specify the partition: patch switch 2|3"); return 1
        return ab_switch(host, args.part)
    return 1

def main():
    ap=argparse.ArgumentParser(prog="jooki", description="OpenJooki — safe recovery of a Jooki.")
    ap.add_argument("--host", default=DEFAULT_HOST)
    ap.add_argument("--version", action="version", version="OpenJooki "+__version__)
    sub=ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("discover", help="find the Jooki")
    sub.add_parser("info", help="device info")
    pb=sub.add_parser("backup", help="backup"); pb.add_argument("--quick",action="store_true")
    pa=sub.add_parser("patch", help="A/B system change (clone/switch/webui, anti-brick)")
    pa.add_argument("action", choices=["status","clone","switch","webui"])
    pa.add_argument("--dry-run", action="store_true", help="webui: build and check only")
    pa.add_argument("--core", metavar="PLAYER_LIB", help="webui: the core to install (build/player.lib, with core.min.lua next to it)")
    pa.add_argument("part", nargs="?", choices=["2","3"], help="for switch: target partition")
    args=ap.parse_args()
    return {"discover":cmd_discover,"info":cmd_info,"backup":cmd_backup,"patch":cmd_patch}[args.cmd](args)

if __name__=="__main__":
    sys.exit(main() or 0)
