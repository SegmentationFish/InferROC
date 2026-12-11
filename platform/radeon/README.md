# InferROC — Radeon Cloud 部署包

`InferROC 0.0.1 "Bulldozer" · smolder · F0`

Radeon Cloud 作品集模板的构建与启动文件。三条文件各管一件事：

| 文件 | 作用 |
|---|---|
| `setup.sh` | 实例内一键部署，幂等，可反复执行 |
| `run.sh` | 启动 `infervk-server`，把 Web UI 和 API 放在同一个端口 |
| `Dockerfile` | 自定义镜像路线（平台允许推镜像时用） |

---

## 1. 先说清楚这是什么

**这个包让 InferVK 引擎在 Radeon GPU 上跑起来，通过 Vulkan（Mesa RADV）。它不是 HIP 内核移植。**

这件事不是偷懒，而是有依据的：项目一直跑在 **RX 580 + AMDVLK** 上（HANDOVER 里的 8 GB 显存配方、768² 实测、6234 token 的 image→3D，全部是那张卡跑出来的）。同一份 SPIR-V、同一套 dispatch，在 Linux 上换成 RADV 即可执行。也就是说：

> **引擎本来就在 AMD 硬件上运行，缺的只是 Linux 容器里的驱动栈。**

真 HIP 后端的代价，按仓库现状量过：

| 项 | 数量 | 说明 |
|---|---|---|
| 计算内核 | **93 个 `.comp`** | `src/Modules/GPU/shaders/manifest.txt` 共 108 行配方 |
| 后端接口 | **8 个方法** | `dispatch` / `dispatchIndirect` / `fill` / `copyBuf` / `beginStep` / `endStep` / `waitStep` / arena 分配 |
| 平台条件编译 | **26 处 `_WIN32`** | 分布在 7 个文件，全部有 guard，Linux 可编译的概率高 |

后端接口只有 8 个方法，这是个好消息——**抽象层很薄，HIP 后端可以一个方法一个方法换**。坏消息是内核有 93 个，而且 `gemm*` 那几个在 ROCm 上应该直接交给 rocBLAS，`conv` 交给 MIOpen，不该手写。

所以路线是：

```
A. 容器 + RADV        ← 本包，今天就能上传
B. 抽出 IBackend      ← 纯重构，零行为变化，可用现有对拍验证
C. HIP 后端           ← 按热路径逐个内核移植，rocBLAS/MIOpen 接管 GEMM/conv
```

---

## 2. 上传模板

### 2.1 如果平台只给"预设镜像 + 启动命令"

用 **vLLM · Stable** 这类带 CUDA/ROCm 运行时的 Ubuntu 镜像，启动命令：

```bash
bash /workspace/sdvk/platform/radeon/setup.sh && exec /workspace/infervk/run.sh
```

需要把仓库放到持久化工作区（`/workspace`），否则每次开机都要重新拉代码。`setup.sh` 是幂等的，重复执行只会跳过已完成的部分。

### 2.2 如果平台允许自定义镜像

```bash
docker build -f platform/radeon/Dockerfile -t <registry>/inferroc:0.0.1 .
docker push <registry>/inferroc:0.0.1
```

启动命令直接 `/opt/infervk/run.sh`，端口 `7500`。

### 2.3 表单字段建议

| 字段 | 建议值 |
|---|---|
| 名称 | `InferROC` |
| 简介 | 单卡跑 SDXL 出图与 image→3D（GLB），Vulkan 计算，无需 CUDA |
| 分类 | Generative & embedded |
| 标签 | `image-generation` `3d` `sdxl` `vulkan` `rocm` |
| GPU | 1×（8 GB 可跑 SDXL 768²；3D 建议 16 GB+） |
| 端口 | `7500` |
| 启动命令 | 见 2.1 / 2.2 |
| 环境变量 | `PORT=7500`，可选 `INFERVK_MODEL_DIR` |

> 平台的具体字段和审核口径我没法从外部确认（作品集上传页是登录态）。表单里有对不上的字段，把截图给我，我按实际字段改。

---

## 3. 已验证 / 未验证

**已验证（仓库内可查）**：引擎在 RX 580 上跑通 SDXL、Flux、image→3D；`infervk-server` 自带 Web UI，`--host 0.0.0.0` 支持对外绑定；26 处平台分支全部有 guard。

**未验证（需要你在 Radeon Cloud 上跑一次）**：

1. **Linux 首次编译**。CMake 里只有 `shell32` 是 Windows 专属，理论上没问题，但没跑过。
2. **`glslc` 在目标镜像里的可得性**。`setup.sh` 会先试 `apt install glslc`，失败就明确报错退出，**不做 glslangValidator 假替身**——manifest 里的 `-D<NAME>=<VALUE>` 会被假替身静默丢掉，编出来的内核是错的，比编不过更糟。
3. **RADV 上的 barrier 行为**。引擎有依赖感知的 barrier（`OFC_SAFE_BARRIERS=1` 可退回全屏障）。AMDVLK 上调好的东西，RADV 上可能要重调。先开 `OFC_SAFE_BARRIERS=1` 跑通，再关掉看性能。
4. **W7900D 是 gfx1100**，subgroup 宽度和 RX 580（gfx803）不同。fused attention 内核假设 subgroup ≥ 32，RDNA3 是 32 或 64，需要实测。

---

## 4. 已知的坑

- **模型不进镜像**。权重几个 GB，塞进镜像会让拉取时间失控。用持久化工作区挂载，`INFERVK_MODEL_DIR` 指过去。
- **`infervk-server --version` 打印的是 `0.4.0`**，而 CMake 里是 `0.4.6`。`kVersion` 是硬编码的，和构建系统脱钩了——上架前应该改成从 CMake 注入。
- **HTTP API 没有鉴权**（源码里自己写了这句提示）。公网实例上不要放敏感数据。
- **首次请求会编译 shader**。`ShaderCache` 在首次使用时把 SPIR-V 落到用户目录，第一次出图会明显慢，第二次才是真实速度。

---

## 5. 版本身份

按 `VERSIONING.md`：`InferROC` 是独立产品线，语域是工程机械，第 0 代是 `Bulldozer`。

```
InferROC 0.0.1 "Bulldozer" · smolder · F0 · ash <7hex>
```

- `smolder`：能跑，接口还在动（`IBackend` 还没抽）
- `F0`：目前是新增产品线，不动任何既有产物
- 真正接上 HIP 后端那天，`F` 要改成 `6`（shader ABI 不兼容），并且 `ash` 会变
