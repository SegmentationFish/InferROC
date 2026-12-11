#!/usr/bin/env bash
set -uo pipefail
pidfile="${XDG_RUNTIME_DIR:-/tmp}/infervk-server.pid"
if command -v curl >/dev/null 2>&1; then
    curl -fsS -X POST http://127.0.0.1:7500/api/unload >/dev/null 2>&1 || true
fi
if [ -f "$pidfile" ]; then
    kill "$(cat "$pidfile")" 2>/dev/null || true
    rm -f "$pidfile"
fi
echo "InferVK server stopped."
