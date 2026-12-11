# InferROC — Radeon Cloud template image.
#
#   docker build -f platform/radeon/Dockerfile -t inferroc:0.0.1 .
#   docker run --device=/dev/kfd --device=/dev/dri --group-add video --group-add render \
#              -p 7500:7500 inferroc:0.0.1
#
# Base is plain Ubuntu on purpose: the engine dispatches SPIR-V through Vulkan, so the
# runtime it needs is the Vulkan loader plus the Mesa RADV driver, not the ROCm userland.
# Swap BASE for a rocm/* image only if the platform refuses non-ROCm bases.
ARG BASE=ubuntu:22.04
FROM ${BASE}

ENV DEBIAN_FRONTEND=noninteractive \
    INFERVK_ROOT=/opt/infervk \
    INFERVK_SKIP_GPU_CHECK=1 \
    PORT=7500

# The whole repo is the build context; .dockerignore keeps the debug dumps and build/ out.
COPY . /src

RUN bash /src/platform/radeon/setup.sh && rm -rf /src/build

WORKDIR /opt/infervk
EXPOSE 7500

# No model is baked in. Mount one and point INFERVK_MODEL_DIR at it, or pick a folder in the UI.
CMD ["/opt/infervk/run.sh"]
