#!/bin/bash
# Fills the gaps in GitHub's cron: the workflow asks for every 4 h, GitHub runs it
# about twice a day (9-15 h gaps seen Nov 2026). launchd runs this every 2 h on
# whichever Mac has the timer (com.kuching.refresh); it triggers a re-bake only when the live bake is
# older than 100 min and no run is already queued. Uses the existing gh login.
# DRY_RUN=1 reports what it would do and triggers nothing.
set -u
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
REPO=Nonarkara/kuching-ioc
log() { echo "$(date -u +%FT%TZ) $*"; }
health=$(curl -fsS -m 20 --retry 2 --retry-connrefused "${HEALTH_URL:-https://kuching.nonarkara.org/health.json}"); rc=$?
# 6/7/28/35: this Mac is offline, which says nothing about the live site. A 4xx/5xx (22) does.
case $rc in 6|7|28|35) log "no connection (curl $rc); trying again at the next run"; exit 0;; esac
baked=$(printf %s "$health" | /usr/bin/python3 -c 'import sys,json;print(json.load(sys.stdin).get("baked_at",""))' 2>/dev/null)
age=$(/usr/bin/python3 -c "import sys,datetime as d;b=sys.argv[1];print(int((d.datetime.now(d.timezone.utc)-d.datetime.fromisoformat(b.replace('Z','+00:00'))).total_seconds()//60) if b else 99999)" "$baked")
busy=$(gh run list -R "$REPO" -w cloudflare-pages.yml --limit 5 --json status -q '[.[]|select(.status!="completed")]|length' 2>/dev/null || echo 0)
if [ "$age" -lt 100 ]; then log "live bake ${age} min old; nothing to do"; exit 0; fi
if [ "${busy:-0}" -gt 0 ]; then log "a run is already in flight; nothing to do"; exit 0; fi
if [ -n "${DRY_RUN:-}" ]; then log "live bake ${age} min old; would trigger a re-bake (dry run)"; exit 0; fi
gh workflow run cloudflare-pages.yml -R "$REPO" --ref main && log "live bake ${age} min old; re-bake triggered" || log "trigger failed"
