#!/bin/ash
# OpenJooki: which esp32_ctrl to start (docs/30, docs/32). Prints its path.
#
# esp32_ctrl is the program between Linux and the Wi-Fi chip (ESP32): buttons, knobs, Bluetooth,
# the speaker's volume. OpenJooki's own build (/jooki/lib/esp32_ctrl, tools/firmware/build_mips.sh,
# SHA-256 f194a890...) also passes on the chip's volume API 2: the chip then keeps every volume
# limit itself, even while the knob turns (#10). It only makes sense with OpenJooki's chip firmware,
# so it is started only when that firmware's trial was accepted (oj-esp32-trial, state "accepted").
# Anything else, or the file /data/openjooki/esp32_ctrl-stock: the Jooki's original esp32_ctrl.
# Both are named esp32_ctrl, so pidof finds either.
OJ=${OJ_CTRL_OJ:-/jooki/lib/esp32_ctrl}
STOCK=${OJ_CTRL_STOCK:-/jooki/bin/esp32_ctrl}
STATE=${OJ_CTRL_STATE:-/data/openjooki/esp32/state}
FORCE_STOCK=${OJ_CTRL_FORCE_STOCK:-/data/openjooki/esp32_ctrl-stock}
if [ -x "$OJ" ] && [ ! -e "$FORCE_STOCK" ] && [ "$(head -n 1 "$STATE" 2>/dev/null)" = accepted ]; then
  echo "$OJ"
else
  echo "$STOCK"
fi
