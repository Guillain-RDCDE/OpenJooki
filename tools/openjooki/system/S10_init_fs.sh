#!/bin/ash
# OpenJooki: the original Muuselabs start script (kept as S10_init_fs.sh.openjooki-orig), with one
# change: the music partition is grown unmounted, never while in use (oj_grow_content below, #57).

if [ -e /etc/jooki.conf ]; then
  source /etc/jooki.conf
fi

# OpenJooki: the music partition is grown with the filesystem NOT mounted (#57).
# The original ran `resize2fs -f` on it while mounted, at every start. On a Jooki whose card is bigger
# than its music filesystem (a new card, a bigger card), that grow inside the kernel never finished:
# the start stopped here for good, heart lit, side dots off, no chime. resize2fs on the unmounted
# filesystem is the way the factory itself grows its partitions (init_mender_partitions.sh).
# Nothing uses the music partition yet at this point (the logs start in S11, the app later).
# When there is nothing to grow, nothing is done: the usual start is not slowed down.
# Its log goes to the card's FAT partition (config/log/openjooki-grow.log): the system log only starts
# in S11, and that partition can be read on any computer.
oj_grow_log() {
  logger -s "OpenJooki: $*"
  echo "$(date) $*" >> /mnt/config/log/openjooki-grow.log
}
oj_grow_content() {
  local dev="${JOOKI_SDCARD_DEV}p${JOOKI_PART_CONTENT}"
  local part fs bcount bsize
  part=$(cat "/sys/class/block/${JOOKI_SDCARD_DEV##*/}p${JOOKI_PART_CONTENT}/size" 2>/dev/null)
  bcount=$(/sbin/dumpe2fs -h "$dev" 2>/dev/null | sed -n 's/^Block count: *//p')
  bsize=$(/sbin/dumpe2fs -h "$dev" 2>/dev/null | sed -n 's/^Block size: *//p')
  if [ -z "$part" ] || [ -z "$bcount" ] || [ -z "$bsize" ]; then
    oj_grow_log "music partition size unknown (partition '$part', blocks '$bcount' x '$bsize'), not grown"
    return 0
  fi
  fs=$((bcount * (bsize / 512)))
  # less than 64 MiB to gain: nothing to do (resize2fs leaves a small tail when the last group would be too small)
  if [ $((part - fs)) -lt 131072 ]; then
    return 0
  fi
  oj_grow_log "growing the music partition, unmounted ($fs -> $part sectors)"
  if grep -q " /jooki/external " /proc/mounts; then
    if ! umount /jooki/external; then
      oj_grow_log "the music partition is busy, not grown this time"
      return 0
    fi
  fi
  /sbin/e2fsck -fy "$dev" >>/mnt/config/log/openjooki-grow.log 2>&1
  oj_grow_log "e2fsck: $?"
  /sbin/resize2fs "$dev" >>/mnt/config/log/openjooki-grow.log 2>&1
  oj_grow_log "resize2fs: $?"
  mount /jooki/external || oj_grow_log "the music partition did not mount again"
  sync
}

STRAP_VALUE=$(</sys/kernel/htdrv/test_strapping)
export STRAP_VALUE
if [ "${STRAP_VALUE}" == "1" ]; then
  JOOKI_MODE="selftest"
  /jooki/factorytest/factory_set_led_state.sh selftest_start_init_filesystems
fi

/bin/mount -t debugfs none /sys/kernel/debug/

/bin/mount -t configfs none /sys/kernel/config/

echo 0  > /proc/sys/vm/watermark_boost_factor

echo 10 > /proc/sys/vm/dirty_expire_centisecs
echo 10 > /proc/sys/vm/dirty_writeback_centisecs

mkdir -p /cgroup/cpu_and_mem || true
mount -t cgroup -o cpu,memory cpu_and_mem /cgroup/cpu_and_mem
cgcreate -g cpu:/normal
cgcreate -g cpu:/realtime
cgcreate -g cpu:/background
cgcreate -g cpu:/ota

echo -n 4M > /cgroup/cpu_and_mem/background/memory.soft_limit_in_bytes
echo -n 5M > /cgroup/cpu_and_mem/background/memory.limit_in_bytes

echo -n 10000 > /cgroup/cpu_and_mem/background/cpu.cfs_period_us
echo -n  2000 > /cgroup/cpu_and_mem/background/cpu.cfs_quota_us

echo -n 4M > /cgroup/cpu_and_mem/ota/memory.soft_limit_in_bytes
echo -n 8M > /cgroup/cpu_and_mem/ota/memory.limit_in_bytes

echo -n 10000 > /cgroup/cpu_and_mem/ota/cpu.cfs_period_us
echo -n  1000 > /cgroup/cpu_and_mem/ota/cpu.cfs_quota_us

echo -n 10000 > /cgroup/cpu_and_mem/realtime/cpu.rt_period_us
echo -n  9000 > /cgroup/cpu_and_mem/realtime/cpu.rt_runtime_us

echo -n 0 > /cgroup/cpu_and_mem/realtime/memory.swappiness

if [ "x${JOOKI_SDCARD_MMC_SPEED}" != "x" ]; then
  logger -s "${JOOKI_SDCARD_MMC_SPEED}" > "/sys/kernel/debug/${JOOKI_SDCARD_MMC_DEV}/clock"
fi
CLK=$(cat "/sys/kernel/debug/${JOOKI_SDCARD_MMC_DEV}/clock")
logger -s "SD card clock: ${CLK}"

/sbin/swapon ${JOOKI_SDCARD_DEV}p${JOOKI_PART_SWAP}

rm -rf /tmp/*

mkdir -p /mnt/config/log || true
rm -rf /var/log
ln -s /mnt/config/log /var/log

last_log_idx=$(ls -1 /tmp/messages.* | sort -n | tail -1 | cut -d "." -f 2)
msg_file="/mnt/config/log/messages"
if [ "$last_log_idx" == "" ]; then
  last_log_idx=0
fi
new_log_idx=$((last_log_idx + 1))
if [ -e "${msg_file}" ]; then
  mv "${msg_file}" "${msg_file}.$new_log_idx"
fi

mkdir /run/lock
mkdir -p /data/mode || true

echo "checking content partition filesystem"
oj_grow_content

fsck.vfat -b ${JOOKI_SDCARD_DEV}p${JOOKI_PART_CONFIG}
