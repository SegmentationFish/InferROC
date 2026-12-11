#!/usr/bin/env bash
# InferROC launcher — serves the web UI and the HTTP API on one port.
#
#   PORT=7500 INFERVK_MODEL_DIR=/workspace/models ./run.sh
#
# Everything the Radeon Cloud template needs is in these env vars:
#   PORT                 public port (default 7500)
#   INFERVK_MODEL_DIR    folder loaded on first request (optional)
#   INFERVK_IDLE_MIN     unload the model after N idle minutes (0 = keep resident)

set -euo pipefail

ROOT="${INFERVK_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
PORT="${PORT:-7500}"
MODEL_DIR="${INFERVK_MODEL_DIR:-}"
IDLE="${INFERVK_IDLE_MIN:-10}"

[[ -x "$ROOT/bin/infervk-server" ]] || {
    echo "infervk-server not built; run setup.sh first" >&2
    exit 1
}

args=(--host 0.0.0.0 --port "$PORT" --web "$ROOT/webui" --spv "$ROOT/shaders"
      --out-dir "$ROOT/output" --idle-unload "$IDLE")
[[ -n "$MODEL_DIR" ]] && args+=(-m "$MODEL_DIR")

printf 'InferROC 0.0.1 "Bulldozer" · smolder · F0 · ash %s\n' \
    "${INFERVK_ASH:-$(git -C "$ROOT" rev-parse --short=7 HEAD 2>/dev/null || echo 0000000)}"
printf 'root=%s port=%s model=%s\n' "$ROOT" "$PORT" "${MODEL_DIR:-<none>}"

exec "$ROOT/bin/infervk-server" "${args[@]}"
