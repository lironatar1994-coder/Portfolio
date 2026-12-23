#!/usr/bin/env bash
# Puts server/ of one site release live under /live/, beside the static site: bash deploy-live.sh <release folder>
# Run as root by the site's deploy, after the static site is already up. Safe to run again. The first run also makes the
# service's user, its settings with a fresh owner's key, the unit and the Nginx route. The key is never printed.
# The static site is never touched here. If anything fails, the previous service and the previous Nginx settings return.
set -Eeuo pipefail
exec </dev/null                       # the site's deploy reads its own script from stdin: nothing here may eat it
umask 077
SRC=$(readlink -f "${1:?release folder required}"); REV=$(basename "$SRC")
APP=lawebs-live; PORT=3195; SITE_URL=https://lawebs.co.il
BASE=/opt/$APP; ENV=$BASE/shared/$APP.env; REL=$BASE/releases/$REV; KEEP=$BASE/backups
UNIT=/etc/systemd/system/$APP.service; SNIPPET=/etc/nginx/snippets/$APP.conf
BESIDE=/etc/nginx/snippets/pizza-manager-platform.conf
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
say(){ echo "$APP: $*"; }
fail(){ local code=$1; shift; echo "$APP: $*" >&2; exit "$code"; }
[[ "$REV" =~ ^[0-9a-f]{40}$ && -f "$SRC/server/live.mjs" ]] || fail 2 "not a release folder"
[[ $EUID -eq 0 ]] || fail 2 "run as root"
exec 9>/run/$APP-deploy.lock; flock -n 9 || fail 3 "another deploy is running"

# Before anything changes: the code parses, and this Node has its own SQLite.
for f in "$SRC"/server/*.mjs; do /usr/bin/node --check "$f" || fail 4 "$(basename "$f") does not parse"; done
/usr/bin/node -e "require('node:sqlite')" 2>/dev/null || fail 4 "/usr/bin/node has no node:sqlite, Node 22.13 or later is needed"

id "$APP" &>/dev/null || useradd --system --home-dir "$BASE" --shell /usr/sbin/nologin "$APP"
install -d -m 755 "$BASE" "$BASE/releases"; install -d -m 700 "$BASE/shared" "$KEEP"
if ! grep -qs '^ADMIN_KEY=.' "$ENV"; then
  printf 'ADMIN_KEY=%s\n' "$(openssl rand -hex 24)" >>"$ENV"
  say "made the owner's key. It is only in $ENV; the page is $SITE_URL/live/admin#k=<ADMIN_KEY>"
fi
chown root:root "$ENV"; chmod 600 "$ENV"

# This release's copy, complete before anything points at it.
same(){ diff -rq -x REVISION "$1" "$2" >/dev/null 2>&1; }
PREV=""; if [[ -L "$BASE/current" ]]; then PREV=$(readlink -f "$BASE/current"); [[ "$PREV" == "$BASE/releases/"* && -d "$PREV" ]] || PREV=""; fi
changed=1; if [[ -n "$PREV" ]] && same "$PREV" "$SRC/server"; then changed=0; fi
rm -rf "$BASE"/releases/.new.*
if [[ ! -d "$REL" ]] || ! same "$REL" "$SRC/server"; then
  NEW=$(mktemp -d "$BASE/releases/.new.XXXXXX"); cp -R "$SRC/server/." "$NEW/"; printf '%s\n' "$REV" >"$NEW/REVISION"
  chown -R root:root "$NEW"; chmod -R u=rwX,go=rX "$NEW"
  if [[ -e "$REL" ]]; then mv "$REL" "$BASE/releases/$REV.$STAMP"; [[ "$PREV" != "$REL" ]] || PREV=$BASE/releases/$REV.$STAMP; fi
  mv "$NEW" "$REL"
fi
touch "$REL"

point(){ ln -sfn "$1" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"; }
start(){                              # <release>: its own unit and its own code
  cmp -s "$1/$APP.service" "$UNIT" || { install -m 644 "$1/$APP.service" "$UNIT" && systemctl daemon-reload; } || return 1
  point "$1" && systemctl enable --quiet "$APP.service" && systemctl restart "$APP.service"
}
healthy(){                            # <commit>: up, and it is this one that answers
  local i said
  for i in $(seq 1 24); do
    said=$(curl -fsS -m 2 "http://127.0.0.1:$PORT/live/api/health" 2>/dev/null || true)
    [[ "$said" == *'"ok":true'* && "$said" == *"\"revision\":\"$1\""* ]] && return 0
    sleep 0.5
  done
  return 1
}
# Open rooms live in memory, so the service restarts only when its own code changed.
restarted=no
if [[ $changed == 0 ]] && systemctl is-active --quiet "$APP.service" && cmp -s "$REL/$APP.service" "$UNIT"; then
  point "$REL"; healthy "$REV" || { restarted=yes; start "$REL" || true; }
else
  restarted=yes; start "$REL" || true
fi
if ! healthy "$REV"; then
  echo "$APP: health check failed" >&2; journalctl -u "$APP.service" -n 15 --no-pager -o cat >&2 || true
  if [[ -n "$PREV" && "$PREV" != "$REL" ]]; then
    start "$PREV" || true
    if healthy "$(cat "$PREV/REVISION")"; then echo "$APP: rolled back to $(basename "$PREV")" >&2; else echo "$APP: the previous release does not answer either" >&2; fi
  else
    systemctl disable --quiet --now "$APP.service" || true; rm -f "$BASE/current"
  fi
  fail 8 "$REV is not live. The static site is not affected"
fi

# The route. Only when it is missing or its file changed, and only over Nginx settings that already pass their test.
routed(){ grep -qE "^[[:space:]]*include ${SNIPPET//./\\.};" "$1"; }
mapfile -t SITES < <(grep -RlF "include $BESIDE;" /etc/nginx/sites-enabled 2>/dev/null | xargs -r -d '\n' readlink -f | sort -u | xargs -r -d '\n' grep -lE 'server_name[^;]*lawebs\.co\.il')
[[ ${#SITES[@]} -eq 1 ]] || fail 7 "the service is up, but ${#SITES[@]} files in sites-enabled hold the PizzaManager include for lawebs.co.il (expected 1), so the route was not added"
SITE=${SITES[0]}
if ! routed "$SITE" || ! cmp -s "$REL/nginx-$APP.conf" "$SNIPPET"; then
  nginx -t 2>/dev/null || fail 7 "Nginx's settings were already failing their test, so they were left alone"
  # How this machine reaches the site: through itself, or by its public address.
  home(){ curl -fsS -m 5 -o /dev/null "${via[@]}" "$SITE_URL/" 2>/dev/null; }
  via=(--resolve lawebs.co.il:443:127.0.0.1); home || via=(); can_look=yes; home || can_look=no
  # The copies are outside sites-enabled: Nginx reads every file there.
  SITE_COPY=$KEEP/$(basename "$SITE").$STAMP; SNIPPET_COPY=$KEEP/$APP.conf.$STAMP
  cp -p "$SITE" "$SITE_COPY"; if [[ -f "$SNIPPET" ]]; then cp -p "$SNIPPET" "$SNIPPET_COPY"; fi
  restore(){
    trap - EXIT
    cp -p "$SITE_COPY" "$SITE"; if [[ -f "$SNIPPET_COPY" ]]; then cp -p "$SNIPPET_COPY" "$SNIPPET"; else rm -f "$SNIPPET"; fi
    if nginx -t 2>/dev/null; then systemctl reload nginx || true; fi
    echo "$APP: Nginx is back to its previous settings" >&2
  }
  trap restore EXIT                   # also when the connection drops in the middle
  install -m 644 "$REL/nginx-$APP.conf" "$SNIPPET"
  routed "$SITE" || sed -i -E "s|^([[:space:]]*)include ${BESIDE//./\\.};.*\$|&\n\1include $SNIPPET;|" "$SITE"
  routed "$SITE" || fail 7 "could not add the route to $SITE"
  if ! nginx -t 2>"$KEEP/nginx-test.log"; then cat "$KEEP/nginx-test.log" >&2; fail 7 "Nginx refused the route"; fi
  systemctl reload nginx
  if [[ $can_look == yes ]]; then
    seen=no
    for i in $(seq 1 20); do
      sleep 0.5
      if home && [[ "$(curl -fsS -m 5 "${via[@]}" "$SITE_URL/live/api/health" 2>/dev/null || true)" == *'"ok":true'* ]]; then seen=yes; break; fi
    done
    [[ $seen == yes ]] || fail 7 "the site or /live/ did not answer after the change"
  else
    say "could not reach $SITE_URL from this machine to look, check it from outside"
  fi
  trap - EXIT
  say "route in place, the file as it was is in $SITE_COPY"
fi

# Five releases are enough. The one in use always stays.
for old in $(ls -1dt "$BASE"/releases/* | tail -n +6); do [[ "$old" == "$REL" ]] || rm -rf -- "$old"; done
say "$REV live (restarted: $restarted)"
