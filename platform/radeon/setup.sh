#!/usr/bin/env bash
# InferROC — Radeon Cloud instance bootstrap (idempotent).
#
# Safe to re-run: every step checks before acting, and the build is skipped when the
# installed binaries are newer than the sources.
#
#   sudo INFERVK_SRC=/workspace/sdvk bash platform/radeon/setup.sh
#
# Layout produced under $INFERVK_ROOT (default /workspace/infervk):
#   bin/       infervk, infervk-server, infervk-lm
#   shaders/   *.spv compiled at build time
#   webui/     the browser UI served by infervk-server
#   output/    generated images
#   models/    put checkpoints here (not shipped)

set -euo pipefail

ROOT="${INFERVK_ROOT:-/workspace/infervk}"
SRC="${INFERVK_SRC:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
JOBS="${JOBS:-$(nproc)}"

say() { printf '\033[36m[inferroc]\033[0m %s\n' "$*"; }
die() { printf '\033[31m[inferroc] error:\033[0m %s\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "run as root (apt and /usr/local writes): sudo bash $0"
[[ -f "$SRC/CMakeLists.txt" ]] || die "source tree not found at $SRC (set INFERVK_SRC)"

# ---------------------------------------------------------------- 1. packages
say "installing build and Vulkan packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y --no-install-recommends \
    build-essential cmake ninja-build pkg-config git ca-certificates curl \
    libvulkan-dev vulkan-tools mesa-vulkan-drivers >/dev/null

# glslc is the one tool CMake hard-requires. It ships in the `glslc` package on most
# distros; when it is absent we do not fake it with a glslangValidator shim, because the
# manifest passes -D<NAME>=<VALUE> defines that a shim would silently drop.
if ! command -v glslc >/dev/null 2>&1; then
    apt-get install -y --no-install-recommends glslc >/dev/null 2>&1 || true
fi
if ! command -v glslc >/dev/null 2>&1; then
    die "glslc not found. Install the Vulkan SDK (https://vulkan.lunarg.com/sdk/home) and
     re-run, or use platform/radeon/Dockerfile which pins it."
fi

# ---------------------------------------------------------------- 2. GPU check
say "checking the Vulkan device"
if [[ "${INFERVK_SKIP_GPU_CHECK:-0}" == "1" ]]; then
    say "GPU check skipped (INFERVK_SKIP_GPU_CHECK=1; image build)"
elif ! command -v vulkaninfo >/dev/null 2>&1; then
    die "vulkaninfo missing; the vulkan-tools package did not install"
elif ! vulkaninfo --summary 2>/dev/null | grep -qi 'deviceName'; then
    die "no Vulkan device visible. On Radeon Cloud the container needs /dev/kfd and /dev/dri
     passed through, and the user must be in the render/video groups:
       docker run --device=/dev/kfd --device=/dev/dri --group-add video --group-add render ..."
else
    vulkaninfo --summary 2>/dev/null | grep -i 'deviceName' | sed 's/^/    /' || true
fi

# ---------------------------------------------------------------- 3. build
BUILD="$ROOT/build"
mkdir -p "$ROOT"/{bin,shaders,webui,output,models}

STAMP="$ROOT/bin/.stamp"
NEWEST_SRC=$(find "$SRC/src" "$SRC/CMakeLists.txt" -newer "$STAMP" -print -quit 2>/dev/null || echo x)
if [[ -x "$ROOT/bin/infervk-server" && -z "$NEWEST_SRC" ]]; then
    say "binaries are up to date, skipping the build"
else
    say "configuring ($SRC -> $BUILD)"
    cmake -S "$SRC" -B "$BUILD" -G Ninja \
        -DCMAKE_BUILD_TYPE=Release \
        -DINFERVK_BUILD_CLI=ON \
        -DINFERVK_BUILD_SERVER=ON
    say "building with $JOBS jobs"
    cmake --build "$BUILD" -j "$JOBS"

    install -m 0755 "$BUILD/infervk"        "$ROOT/bin/infervk"
    install -m 0755 "$BUILD/infervk-server" "$ROOT/bin/infervk-server"
    [[ -x "$BUILD/infervk-lm" ]] && install -m 0755 "$BUILD/infervk-lm" "$ROOT/bin/infervk-lm" || true

    rm -f "$ROOT"/shaders/*.spv
    cp "$BUILD"/shaders/*.spv "$ROOT/shaders/" 2>/dev/null || true
    cp "$BUILD"/shaders/manifest.txt "$ROOT/shaders/" 2>/dev/null || true

    cp -r "$SRC/webui/." "$ROOT/webui/"
    cp "$SRC/platform/radeon/run.sh" "$ROOT/run.sh"
    chmod 0755 "$ROOT/run.sh"
    touch "$STAMP"
fi

SPV_COUNT=$(ls -1 "$ROOT"/shaders/*.spv 2>/dev/null | wc -l)
say "shaders: $SPV_COUNT spv files"
[[ "$SPV_COUNT" -ge 90 ]] || say "warning: expected ~93 shaders, found $SPV_COUNT"

# ---------------------------------------------------------------- 4. smoke test
say "engine self-check"
set +e
"$ROOT/bin/infervk" --check 2>&1 | head -20 | sed 's/^/    /'
CHECK_RC=${PIPESTATUS[0]}
set -e
if [[ $CHECK_RC -ne 0 ]]; then
    say "warning: 'infervk --check' returned $CHECK_RC; the device may still work, see the report above"
fi

cat <<EOF

[inferroc] done.

  root    $ROOT
  start   sudo $ROOT/run.sh          # or: PORT=7500 $ROOT/run.sh
  ui      http://<instance-ip>:7500/
  models  $ROOT/models               # put unet/vae/clip here, then pick the folder in the UI

  Fallbacks if the driver misbehaves on RADV:
    OFC_SAFE_BARRIERS=1   restore barrier-everything (see HANDOVER, barrier hazards)
    OFC_TIMESTAMPS=1      per-phase GPU timing
    VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/radeon_icd.x86_64.json   pin RADV explicitly

EOF
