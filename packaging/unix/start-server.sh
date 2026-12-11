#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
pidfile="${XDG_RUNTIME_DIR:-/tmp}/infervk-server.pid"
log="${XDG_CACHE_HOME:-$HOME/.cache}/infervk/server.log"

if [ -f "$pidfile" ] && kill -0 "$(cat "$pidfile")" 2>/dev/null; then
    echo "InferVK server is already running: http://127.0.0.1:7500/"
    exit 0
fi

mkdir -p "$root/output" "$(dirname "$log")"
nohup "$root/bin/infervk" server --port 7500 --lan \
    --web "$root/webui" --out-dir "$root/output" --idle-unload 10 \
    > "$log" 2>&1 &
echo $! > "$pidfile"
echo "InferVK server running: http://127.0.0.1:7500/ (log: $log)"
