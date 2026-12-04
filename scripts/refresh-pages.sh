#!/bin/bash
# Fills the gaps in GitHub's cron: the workflow asks for every 4 h, GitHub runs it
# about twice a day (9-15 h gaps seen Nov 2026). launchd runs this every 2 h on
# the M5 (com.kuching.refresh); it triggers a re-bake only when the live bake is
# older than 100 min and no run is already queued. Uses the existing gh login.
set -u
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
REPO=Nonarkara/kuching-ioc
log() { echo "$(date -u +%FT%TZ) $*"; }
baked=$(curl -fsS -m 20 https://kuching.nonarkara.org/health.json | /usr/bin/python3 -c 'import sys,json;print(json.load(sys.stdin).get("baked_at",""))' 2>/dev/null)
age=$(/usr/bin/python3 -c "import sys,datetime as d;b=sys.argv[1];print(int((d.datetime.now(d.timezone.utc)-d.datetime.fromisoformat(b.replace('Z','+00:00'))).total_seconds()//60) if b else 99999)" "$baked")
busy=$(gh run list -R "$REPO" -w cloudflare-pages.yml --limit 5 --json status -q '[.[]|select(.status!="completed")]|length' 2>/dev/null || echo 0)
if [ "$age" -lt 100 ]; then log "live bake ${age} min old; nothing to do"; exit 0; fi
if [ "${busy:-0}" -gt 0 ]; then log "a run is already in flight; nothing to do"; exit 0; fi
gh workflow run cloudflare-pages.yml -R "$REPO" --ref main && log "live bake ${age} min old; re-bake triggered" || log "trigger failed"
