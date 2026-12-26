#!/bin/bash
# Install the 2-hourly refresh timer on THIS Mac, pointing at THIS clone.
# macOS stops launchd jobs reading an external drive, so from a clone under /Volumes the timer
# runs a copy of refresh-pages.sh kept in ~/Library/Application Support (it reads nothing else
# from the repo). Re-run this after changing refresh-pages.sh to update the copy.
#   bash scripts/install-refresh-timer.sh           install and start
#   bash scripts/install-refresh-timer.sh --print   show the launchd file, change nothing
# Safe to re-run. Two Macs running it is harmless: refresh-pages.sh only triggers
# a build when the live one is older than 100 minutes and none is in flight.
set -euo pipefail
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
LABEL=com.kuching.refresh
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUN="$ROOT/scripts/refresh-pages.sh"
case "$ROOT" in "${EXTERNAL_PREFIX:-/Volumes}"/*) RUN="$HOME/Library/Application Support/kuching-refresh/refresh-pages.sh";; esac
XRUN="$(printf %s "$RUN" | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g')"
LOG="$HOME/Library/Logs/kuching-refresh.log"
DEST="$HOME/Library/LaunchAgents/$LABEL.plist"
plist() { cat <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$XRUN</string></array>
  <key>StartInterval</key><integer>7200</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
P
}
if [ "${1:-}" = "--print" ]; then plist; exit 0; fi
command -v gh >/dev/null || { echo "GitHub CLI missing. Run: brew install gh"; exit 1; }
gh api user >/dev/null 2>&1 || { echo "GitHub login has expired on this Mac. Run: gh auth login"; exit 1; }
mkdir -p "$(dirname "$DEST")" "$(dirname "$LOG")"
if [ "$RUN" != "$ROOT/scripts/refresh-pages.sh" ]; then
  mkdir -p "$(dirname "$RUN")"; cp "$ROOT/scripts/refresh-pages.sh" "$RUN"; echo "Timer runs a copy at: $RUN"
fi
plist > "$DEST"; plutil -lint "$DEST" >/dev/null
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
# bootout returns before the old job has gone; bootstrap fails until it has.
for _ in $(seq 40); do launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1 || break; sleep 0.5; done
touch "$LOG"; before=$(wc -l < "$LOG")
launchctl bootstrap "gui/$(id -u)" "$DEST"
# Prove the first run by a line that was not there before.
for _ in $(seq 60); do
  if [ "$(wc -l < "$LOG")" -gt "$before" ]; then echo "Timer installed and running:"; tail -1 "$LOG"; exit 0; fi
  sleep 1
done
echo "Timer installed, but its first run wrote nothing in 60 s. Check: $LOG"
exit 1
