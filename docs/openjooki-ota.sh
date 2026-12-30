#!/bin/ash
# OpenJooki — update from GitHub, run ON the Jooki.
# Simple and safe: downloads the latest release, verifies the sha256, installs A/B
# (writing to the spare partition + armed U-Boot rollback). Cannot brick it.
#
# Usage: openjooki-ota.sh [--check]
#   (no arg): checks, downloads and installs if there's anything new (reboots at the end).
#   --check  : only reports whether a new version exists, installs nothing.

REPO="Guillain-RDCDE/OpenJooki"
BASE="https://github.com/$REPO/releases/latest/download"
PAGES="https://guillain-rdcde.github.io/OpenJooki"
WORK="/data/openjooki"
SELF="/data/openjooki/selfupdate.sh"
mkdir -p "$WORK"
log(){ echo "[ota] $*"; }
dl(){ _u="$1"; _o="$2"; _i=0; while :; do curl -fSL --max-time 1200 "$_u" -o "$_o" && return 0; _i=$((_i+1)); [ $_i -ge 5 ] && return 1; log "network hiccup, retry $_i/5…"; sleep 5; done; }
# The image (40 MB and more) picks up where a cut left it, until 30 tries in a row bring nothing new: on
# a weak Wi-Fi it may never come in one go (a Jooki at 2 KB/s needs hours, and each try stops after 20
# minutes). A connection gone silent (under 100 bytes/s for a minute) is dropped and tried again, not
# waited for. A server that cannot resume (curl's exit 33) starts it again from zero; a file already
# whole is known by $SHA.
dlr(){ _u="$1"; _o="$2"; _i=0; _best=0; [ -f "$_o" ] && _best=$(wc -c < "$_o"); while :; do
  curl -fSL -C - --connect-timeout 30 --speed-limit 100 --speed-time 60 --max-time 1200 "$_u" -o "$_o"; _rc=$?
  [ $_rc -eq 0 ] && return 0
  [ -f "$_o" ] && [ "$(sha256sum "$_o" | cut -d' ' -f1)" = "$SHA" ] && return 0
  [ $_rc -eq 33 ] && rm -f "$_o"
  _n=0; [ -f "$_o" ] && _n=$(wc -c < "$_o"); _k=$((_n/1024))
  [ "$_n" -gt "$_best" ] && { _best=$_n; _i=0; }
  _i=$((_i+1)); [ $_i -ge 30 ] && return 1
  log "network hiccup, going on from $_k KB, retry $_i/30…"; sleep 5; done; }

# Currently installed version = the one recorded in the running firmware.
CUR=$(cat /etc/openjooki-version 2>/dev/null || echo "0")

log "fetching manifest (version.json)…"
dl "$BASE/version.json" "$WORK/version.json" || { log "no network or no release"; exit 1; }

# Tiny JSON parser in sed (no jq on the device).
VER=$(sed -n 's/.*"version"[^"]*"\([^"]*\)".*/\1/p' "$WORK/version.json" | head -n 1)
FILE=$(sed -n 's/.*"file"[^"]*"\([^"]*\)".*/\1/p' "$WORK/version.json" | head -n 1)
SHA=$(sed -n 's/.*"sha256"[^"]*"\([^"]*\)".*/\1/p' "$WORK/version.json" | head -n 1)
[ -n "$VER" ] && [ -n "$FILE" ] && [ -n "$SHA" ] || { log "invalid manifest"; exit 1; }

# Hardware-model safety gate: compare our device model to the manifest's.
DEVDT=$(cat /data/mender/device_type 2>/dev/null || cat /var/lib/mender/device_type 2>/dev/null || cat /etc/mender/device_type 2>/dev/null)
DEVDT=${DEVDT##*=}
MANDT=$(sed -n 's/.*"device_type"[^"]*"\([^"]*\)".*/\1/p' "$WORK/version.json" | head -n 1)
if [ -n "$MANDT" ]; then
  [ -n "$DEVDT" ] || { log "SAFETY: cannot read device model — aborting"; exit 1; }
  [ "$DEVDT" = "$MANDT" ] || { log "SAFETY: this release targets '$MANDT' but device is '$DEVDT' — wrong model, aborting"; exit 1; }
  log "device model OK: $DEVDT"
fi

log "available version: $VER   (installed: $CUR)"
if [ "$VER" = "$CUR" ]; then log "already up to date."; exit 0; fi
if [ "$1" = "--check" ]; then log "UPDATE AVAILABLE: $VER"; exit 10; fi

# Make room: /data is small (120 MB) and old images are never needed again
# (the running system is on its own partition). Then pick where to download:
# /data if there is room, otherwise the big music partition.
free_kb(){ df -k "$1" 2>/dev/null | awk 'NR==2{print $4}'; }
# Except the piece of this very image that an interrupted update left (its .part-sha says which one):
# the download goes on from there.
IMGDIR=
for f in "$WORK"/*.img "$WORK"/*.img.gz /jooki/external/.openjooki/*.img.gz; do
  [ -e "$f" ] || continue
  if [ -z "$IMGDIR" ] && [ "${f##*/}" = "$FILE" ] && [ "$(cat "$f.part-sha" 2>/dev/null)" = "$SHA" ]; then IMGDIR="${f%/*}"; continue; fi
  rm -f "$f" "$f.part-sha"
done
if [ -n "$IMGDIR" ]; then
  # the room it already takes counts
  HAVE=$(( $(wc -c < "$IMGDIR/$FILE") / 1024 ))
  [ $(( $(free_kb "$IMGDIR") + HAVE )) -ge 81920 ] 2>/dev/null || { rm -f "$IMGDIR/$FILE" "$IMGDIR/$FILE.part-sha"; IMGDIR=; }
fi
if [ -z "$IMGDIR" ]; then
  HAVE=0; IMGDIR="$WORK"
  if [ "$(free_kb "$WORK")" -lt 81920 ] 2>/dev/null && [ -d /jooki/external ]; then
    IMGDIR=/jooki/external/.openjooki; mkdir -p "$IMGDIR"
  fi
  [ "$(free_kb "$IMGDIR")" -ge 81920 ] 2>/dev/null || { log "ERROR: not enough free space to download the update — nothing changed"; exit 1; }
fi
IMG="$IMGDIR/$FILE"

log "downloading $FILE…"
[ "$HAVE" -gt 0 ] && log "going on from $HAVE KB"
echo "$SHA" > "$IMG.part-sha"
# a download that gave up keeps its piece: the next update goes on from there
dlr "$BASE/$FILE" "$IMG" || { log "download failed"; exit 1; }

log "verifying sha256…"
GOT=$(sha256sum "$IMG" | cut -d' ' -f1)
if [ "$GOT" != "$SHA" ]; then
  log "INVALID SHA256 ($GOT != $SHA) — image rejected, nothing installed."
  rm -f "$IMG" "$IMG.part-sha"; exit 3
fi
log "image intact (sha256 OK)."

if [ ! -x "$SELF" ]; then
  log "fetching updater (selfupdate.sh)…"
  dl "$PAGES/openjooki-selfupdate.sh" "$SELF" && chmod +x "$SELF"
fi
[ -x "$SELF" ] || { log "selfupdate.sh not found"; exit 4; }
log "A/B install (spare partition, armed rollback)…"
sh "$SELF" "$IMG"
log "install not performed (see messages above)."
exit 5
