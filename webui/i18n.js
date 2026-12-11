/* ============================================================
   i18n — ZH/EN dictionary + application.
   Exposes window.I18N = { t(key), apply(), lang, theme, setLang, setTheme }
   ============================================================ */
(function () {
  'use strict';

  const DICT = {
    en: {
      'rail.workspace': 'Workspace',
      'rail.playground': 'Playground',
      'rail.models': 'Models',
      'rail.history': 'History',
      'rail.finetunes': 'Finetunes',
      'rail.monitor': 'Monitor',
      'rail.devices': 'Devices',
      'rail.usage': 'Usage',
      'rail.apiKeys': 'API keys',
      'rail.members': 'Members',
      'rail.settings': 'Settings',
      'user.operator': 'operator',
      'user.local': 'local',
      'crumb.playground': 'Playground',
      'search.placeholder': 'Type a command or search…',
      'topbar.modelDir': 'Model dir',
      'topbar.scan': 'Scan',
      'topbar.terms': 'Terms',
      'topbar.freeVram': 'Free VRAM',
      'topbar.langZh': '中',
      'state.connecting': 'connecting',
      'scan.notScanned': 'not scanned',
      'scan.scanning': 'Scanning',
      'scan.failed': 'Scan failed',
      'pane.params': 'Parameters',
      'pane.paramsHint': 'defaults apply per checkpoint',
      'card.model': 'Model',
      'card.modelHint': 'auto-filled on scan',
      'card.lora': 'LoRA',
      'card.loraHint': 'merged into Q8 UNet',
      'card.sampling': 'Sampling',
      'card.samplingHint': 'v-pred → leading',
      'card.img2img': 'Img2img · Inpaint',
      'card.latent': 'Latent → PNG',
      'card.latentHint': 'VAE only',
      'card.prompt': 'Prompt',
      'card.promptHint': 'Enter to generate · Shift+Enter newline',
      'card.device': 'Device',
      'card.lastOutput': 'Last output',
      'card.watermark': 'Watermark',
      'card.log': 'Run log',
      'card.tips': 'Tips',
      'card.decoded': 'Decoded result',
      'field.unet': 'UNet / Checkpoint',
      'field.clipL': 'CLIP-L',
      'field.clipG': 'CLIP-G',
      'field.vae': 'VAE',
      'field.loraFile': 'LoRA file',
      'field.loraStrength': 'Strength',
      'field.steps': 'Steps',
      'field.cfg': 'CFG',
      'field.sampler': 'Sampler',
      'field.schedule': 'Schedule',
      'field.seed': 'Seed',
      'field.width': 'Width',
      'field.height': 'Height',
      'field.source': 'Source (PNG / PPM)',
      'field.strength': 'Strength',
      'field.mask': 'Mask (white = repaint)',
      'field.feather': 'Feather (latent px)',
      'field.maskInvert': 'black = repaint',
      'field.latent': 'Latent (.bin / .f32)',
      'field.decodeVae': 'Decode VAE',
      'field.positive': 'Positive',
      'field.negative': 'Negative',
      'opt.none': 'none',
      'chip.vpred': 'v-pred',
      'chip.dyn': 'dyn threshold',
      'chip.zsnr': 'zero-SNR',
      'chip.steps': 'steps',
      'chip.seed': 'seed',
      'note.dora': "DoRA's dora_scale is ignored for now.",
      'note.img2img': 'Source is scaled to canvas. Mask must match source size. No mask = img2img; with mask = local repaint.',
      'btn.useLast': 'use last',
      'btn.clear': 'clear',
      'btn.decode': 'Decode',
      'btn.generate': 'Generate',
      'btn.cancel': 'Cancel',
      'btn.download': 'Download PNG',
      'btn.open': 'Open',
      'btn.clearLog': 'Clear',
      'ph.title': 'What do you want to create?',
      'ph.sub': 'Fill in the prompt, tune the parameters, then hit generate.',
      'ph.generate': 'generate',
      'ph.move': 'move',
      'ph.cancel': 'cancel',
      'progress.preparing': 'Preparing',
      'mobar.params': 'Params',
      'mobar.prompt': 'Prompt',
      'mobar.generate': 'Generate',
      'sheet.params': 'Params',
      'sheet.prompt': 'Prompt',
      'sheet.output': 'Output',
      'dev.vram': 'VRAM',
      'dev.load': 'Load',
      'state.idle': 'idle',
      'state.noneYet': 'none yet',
      'state.on': 'on',
      'state.off': 'off',
      'state.running': 'generating',
      'state.done': 'done',
      'state.failed': 'failed',
      'state.cancelled': 'cancelled',
      'meta.size': 'Size',
      'meta.seed': 'Seed',
      'meta.time': 'Time',
      'meta.speed': 'Speed',
      'wm.burn': 'Burn on export',
      'wm.style': 'Style',
      'wm.shadow': 'Shadow',
      'wm.invert': 'Invert',
      'wm.frame': 'Camera strip',
      'wm.mark': 'Mark',
      'wm.params': 'Params',
      'wm.seed': 'Seed',
      'wm.note': 'Shadow (default) / Invert / Camera strip. Preview equals export. Invert keeps the VK red.',
      'tip.1': '768×768 ≈ 4.2 s/step; 768×1024 ≈ 5.8 s/step. On 832×1216 with tight VRAM, drop scratch to 700 MB via CLI.',
      'tip.2': 'VAE-only decode unloads the resident UNet first; the next generation reloads it.',
      'terms.kicker': 'InferVK studio · Terms',
      'terms.title': 'Terms of use',
      'terms.foot': 'Watermark · License · AI image safety',
      'terms.ack': 'Got it',
      'prompt.placeholder': 'masterpiece, best quality, 1girl, solo, …',
      'negative.placeholder': 'worst quality, low quality, …',
      'err.noDir': 'Set the model directory first',
      'err.noPrompt': 'Enter a positive prompt (or pick a source image for img2img)',
      'err.maskNoInit': 'Inpaint requires a source image first',
      'err.dims': 'Width and height must be multiples of 64',
      'log.uiReady': 'UI ready',
      'log.scan': 'scan',
      'log.scanFailed': 'scan failed',
      'log.classifyNote': 'classify note',
      'log.submitTxt': 'submitting generation job…',
      'log.submitImg2img': 'submitting img2img job…',
      'log.submitInpaint': 'submitting inpaint job…',
      'log.job': 'job',
      'log.done': 'done',
      'log.cancelled': 'cancelled',
      'log.genFailed': 'generation failed',
      'log.cancelReq': 'cancel requested — will stop after the current step',
      'log.cancelFailed': 'cancel failed',
      'log.vramFreed': 'model unloaded, VRAM freed',
      'log.vramCleared': 'VRAM cleared',
      'log.cleanFailed': 'clean failed',
      'log.source': 'source',
      'log.mask': 'mask',
      'log.srcUploadFailed': 'Source upload failed',
      'log.maskUploadFailed': 'Mask upload failed',
      'log.decodeDone': 'latent decoded',
      'log.decodeFailed': 'decode failed',
      'log.pollFailed': 'poll failed',
      'log.imgLoadFailed': 'result image load failed',
      'log.exported': 'export watermarked PNG · ',
      'notice.vramShort': 'VRAM short — lower the canvas or close other GPU apps.',
      'notice.pickSourceFirst': 'Pick a source image first, then a mask',
      'notice.pickLatentFirst': 'Pick a latent file first',
      'notice.uploadingLatent': 'Uploading latent…',
      'notice.vaeDecoding': 'VAE decoding (unloading resident UNet first)…',
      'notice.doneUnit': 'done · ',
      'notice.decodeFailedShort': 'Decode failed',
      'log.uiReadyExtra': 'ready',
    },

    zh: {
      'rail.workspace': '工作台',
      'rail.playground': '生成',
      'rail.models': '模型',
      'rail.history': '历史',
      'rail.finetunes': '微调',
      'rail.monitor': '监控',
      'rail.devices': '设备',
      'rail.usage': '用量',
      'rail.apiKeys': 'API 密钥',
      'rail.members': '成员',
      'rail.settings': '设置',
      'user.operator': '操作员',
      'user.local': '本地',
      'crumb.playground': '生成',
      'search.placeholder': '输入命令或搜索…',
      'topbar.modelDir': '模型目录',
      'topbar.scan': '扫描',
      'topbar.terms': '条款',
      'topbar.freeVram': '清理显存',
      'topbar.langZh': 'EN',
      'state.connecting': '连接中',
      'scan.notScanned': '未扫描',
      'scan.scanning': '扫描中',
      'scan.failed': '扫描失败',
      'pane.params': '参数',
      'pane.paramsHint': '各 checkpoint 的默认值',
      'card.model': '模型',
      'card.modelHint': '扫描后自动填充',
      'card.lora': 'LoRA',
      'card.loraHint': '合并进 Q8 UNet',
      'card.sampling': '采样',
      'card.samplingHint': 'v-pred 推荐 leading',
      'card.img2img': '图生图 / 局部重绘',
      'card.latent': 'Latent → PNG',
      'card.latentHint': '仅 VAE',
      'card.prompt': '提示词',
      'card.promptHint': 'Enter 生成 · Shift+Enter 换行',
      'card.device': '设备',
      'card.lastOutput': '本次输出',
      'card.watermark': '水印',
      'card.log': '运行日志',
      'card.tips': '提示',
      'card.decoded': '解码结果',
      'field.unet': 'UNet / Checkpoint',
      'field.clipL': 'CLIP-L',
      'field.clipG': 'CLIP-G',
      'field.vae': 'VAE',
      'field.loraFile': 'LoRA 文件',
      'field.loraStrength': '强度',
      'field.steps': '步数',
      'field.cfg': 'CFG',
      'field.sampler': '采样器',
      'field.schedule': 'Schedule',
      'field.seed': '种子',
      'field.width': '宽',
      'field.height': '高',
      'field.source': '源图（PNG / PPM）',
      'field.strength': '重绘强度',
      'field.mask': '蒙版（白色 = 重绘）',
      'field.feather': '羽化（latent px）',
      'field.maskInvert': '黑 = 重绘',
      'field.latent': 'latent 文件（.bin / .f32）',
      'field.decodeVae': '解码 VAE',
      'field.positive': '正向',
      'field.negative': '负向',
      'opt.none': '不使用',
      'chip.vpred': 'v-pred',
      'chip.dyn': 'dynamic threshold',
      'chip.zsnr': 'zero-SNR',
      'chip.steps': '步',
      'chip.seed': '种子',
      'note.dora': 'DoRA 的 dora_scale 暂按普通 LoRA 忽略。',
      'note.img2img': '源图会缩放到当前画布；蒙版需与源图同尺寸。无蒙版 = 图生图，有蒙版 = 局部重绘。',
      'btn.useLast': '用当前结果',
      'btn.clear': '清除',
      'btn.decode': '解码',
      'btn.generate': '生成',
      'btn.cancel': '取消',
      'btn.download': '下载 PNG',
      'btn.open': '在浏览器打开',
      'btn.clearLog': '清空',
      'ph.title': '你想创作什么？',
      'ph.sub': '填好提示词、调好参数，再点生成。',
      'ph.generate': '生成',
      'ph.move': '移动',
      'ph.cancel': '取消',
      'progress.preparing': '准备中',
      'mobar.params': '参数',
      'mobar.prompt': '提示词',
      'mobar.generate': '生成',
      'sheet.params': '参数',
      'sheet.prompt': '提示词',
      'sheet.output': '输出',
      'dev.vram': '显存',
      'dev.load': '负载',
      'state.idle': '空闲',
      'state.noneYet': '尚无',
      'state.on': '开启',
      'state.off': '关闭',
      'state.running': '生成中',
      'state.done': '完成',
      'state.failed': '失败',
      'state.cancelled': '已取消',
      'meta.size': '尺寸',
      'meta.seed': '种子',
      'meta.time': '耗时',
      'meta.speed': '速度',
      'wm.burn': '导出时烧录水印',
      'wm.style': '样式',
      'wm.shadow': '阴影',
      'wm.invert': '反色',
      'wm.frame': '相机条',
      'wm.mark': '引擎标识',
      'wm.params': '参数',
      'wm.seed': '种子',
      'wm.note': '阴影（默认）/ 反色 / 相机条。预览即导出效果。反色档保留 VK 红标识。',
      'tip.1': '768×768 约 4.2 s/步；768×1024 约 5.8 s/步。832×1216 显存紧张时把 scratch 调到 700 MB（CLI）。',
      'tip.2': 'VAE-only 解码会先卸载常驻 UNet 以腾出显存；下一次生成会重新加载。',
      'terms.kicker': 'InferVK studio · 使用条款',
      'terms.title': '使用条款',
      'terms.foot': '水印 · 版权 · AI 图像安全',
      'terms.ack': '知道了',
      'prompt.placeholder': 'masterpiece, best quality, 1girl, solo, …',
      'negative.placeholder': 'worst quality, low quality, …',
      'err.noDir': '先设置模型目录',
      'err.noPrompt': '请先输入正向提示词（或选源图做图生图）',
      'err.maskNoInit': '局部重绘需要先选择源图',
      'err.dims': '宽高必须是 64 的倍数',
      'log.uiReady': '界面就绪',
      'log.scan': '扫描',
      'log.scanFailed': '扫描失败',
      'log.classifyNote': '分类提示',
      'log.submitTxt': '提交生成任务…',
      'log.submitImg2img': '提交图生图任务…',
      'log.submitInpaint': '提交局部重绘任务…',
      'log.job': '任务',
      'log.done': '完成',
      'log.cancelled': '已取消',
      'log.genFailed': '生成失败',
      'log.cancelReq': '已请求取消，当前步结束后停止',
      'log.cancelFailed': '取消失败',
      'log.vramFreed': '已卸载模型并清理显存',
      'log.vramCleared': '显存已清理',
      'log.cleanFailed': '清理失败',
      'log.source': '源图',
      'log.mask': '蒙版',
      'log.srcUploadFailed': '源图上传失败',
      'log.maskUploadFailed': '蒙版上传失败',
      'log.decodeDone': 'latent 解码完成',
      'log.decodeFailed': '解码失败',
      'log.pollFailed': '轮询失败',
      'log.imgLoadFailed': '结果图片读取失败',
      'log.exported': '导出带水印 PNG · ',
      'notice.vramShort': '显存不足：降低画布，或先关闭其他占用显卡的程序。',
      'notice.pickSourceFirst': '先选择源图，再上传蒙版',
      'notice.pickLatentFirst': '先选择一个 latent 文件',
      'notice.uploadingLatent': '上传 latent…',
      'notice.vaeDecoding': 'VAE 解码中（会先卸载常驻 UNet）…',
      'notice.doneUnit': '完成 · ',
      'notice.decodeFailedShort': '解码失败',
      'log.uiReadyExtra': '就绪',
    },
  };

  // Terms content per language (full text)
  const TERMS = {
    en: [
      { h: 'Watermark & identity', p: [
        'Images exported from this tool (in-app preview and download, CLI <code>--out</code>) carry a watermark by default: the <strong>INFERVK wordmark</strong> bottom-left, with two lines below — <code>steps_widthxheight_model</code> and <code>seed 种子</code> — set in Ubuntu Mono, scaled to the canvas. The model name is the actual checkpoint file, not a literal "model". Each character samples its background to pick light or dark ink, staying readable across light/dark regions; the wordmark is vector-filled, and VK is always the brand red, never inverted. Three styles: Shadow (default), Invert, Camera strip. Switch in the Watermark card; CLI uses <code>--wm-style shadow|invert|frame</code>. UI watermark is on by default; CLI uses <code>--no-watermark</code>. With it off, the PNG\'s <code>tEXt</code> metadata block is preserved.',
        'The watermark identifies provenance and reproducible parameters. It is not a copyright claim and grants no rights over the weights or the content. Do not remove, obscure, crop, or forge it to mislead others into thinking the image came from another engine.' ] },
      { h: 'Copyright & license', ul: [
        'The InferVK engine is released under <strong>AGPL-3.0-only</strong>; this UI, the logo and the type scheme ship with the source.',
        'If you modify the engine and offer it over a network, AGPLv3 §13 requires you to provide users with the modified source. Upstream: <a href="https://github.com/SegmentationFish/InferVk" target="_blank" rel="noopener">github.com/SegmentationFish/InferVk</a>.',
        'Model weights are third-party (NoobAI-XL / SDXL VAE / CLIP, etc.); each license follows its model card. The engine license does not cover the weights.',
        'Ownership of generated images is determined by your local law and the weights\' license; some models (Fair AI family, for example) restrict commercial use and redistribution.',
        'You are responsible for rights to the prompts, reference images and masks you supply; any resulting disputes are yours.',
        'When sharing exports, state: engine = InferVK (self-built Vulkan), weights = third-party pretrained.' ] },
      { h: 'AI image safety', ul: [
        'No generating or distributing illegal content, including sexualized minors, non-consensual intimate imagery of real people, violence, propaganda, hate, fraud, or disinformation.',
        'No using generated images to impersonate, forge documents, fabricate news, or any use that harms a person, property or reputation.',
        'Recognizable real persons require their explicit consent; public release must label "AI generated" and keep the watermark and parameters.',
        'This tool does no content moderation; output judgment and consequences are on the user and deployer.' ] },
      { h: 'Disclaimer', p: [
        'Software is provided "as-is", without warranty of any kind, express or implied. The author is not liable for the accuracy, legality, availability or any direct/indirect loss arising from it. If you do not accept these terms, stop using and delete your local copy.' ] },
    ],
    zh: [
      { h: '水印与标识', p: [
        '从本工具导出（界面预览与下载、命令行 <code>--out</code>）的图片默认带水印：左下角为 <strong>INFERVK 词标</strong>，其下两行为 <code>步数_宽x高_模型名</code> 与 <code>seed 种子</code>，使用 Ubuntu Mono 绘制，字号随画布等比缩放。模型名取实际加载的权重文件名，不是字面量 model。每个字符按自身位置采样背景决定明暗，跨明暗区域仍可读；词标为矢量路径填充，VK 固定使用品牌红，不参与反色。水印提供阴影（默认）、反色、相机条三档，界面在「水印」卡片中切换，命令行用 <code>--wm-style shadow|invert|frame</code> 切换。界面水印默认开启，可在「水印」卡片中关闭；命令行用 <code>--no-watermark</code> 关闭。关闭后下载/写出的 PNG 保留原始 <code>tEXt</code> 参数块。',
        '水印用于标识来源与复现参数，本身不构成版权声明，也不授权你对模型权重或生成内容主张任何额外权利。请勿移除、遮挡、裁剪或伪造水印，将其用于误导他人认为图片由其他引擎生成。' ] },
      { h: '版权与许可', ul: [
        '引擎 InferVK 以 <strong>AGPL-3.0-only</strong> 发布；本界面、logo 与字号方案随源码一同分发。',
        '若你修改了本引擎并通过网络提供服务，AGPLv3 第 13 条要求你向网络用户提供修改版源码。本项目原始源码：<a href="https://github.com/SegmentationFish/InferVk" target="_blank" rel="noopener">github.com/SegmentationFish/InferVk</a>。',
        '模型权重来自第三方（NoobAI-XL / SDXL VAE / CLIP 等），各自许可以模型卡为准，引擎许可不覆盖权重。',
        '生成图的著作权归属按你所在地区的法律与你所用权重的许可条款确定，部分模型（如 Fair AI 系列）限制商用与再分发。',
        '提示词、参考图与蒙版由你提供，你需确保拥有相应权利；由此产生的纠纷由使用者承担。',
        '导出分享时建议同时注明：引擎 = InferVK（自建 Vulkan 计算），权重 = 第三方预训练模型。' ] },
      { h: 'AI 图像安全', ul: [
        '禁止生成或传播违法内容，包括但不限于涉及未成年人的性化内容、非自愿的真实人物私密影像、暴力与恐怖宣传、仇恨歧视、诈骗与虚假信息。',
        '禁止将生成图用于假冒他人身份、伪造证件、误导性新闻或任何可能造成人身、财产、名誉损害的用途。',
        '涉及可识别的真人形象时，须取得本人授权；公开发布请标注「AI 生成」并保留水印与参数。',
        '本工具不做内容审核，输出的判断与后果由使用者与部署者负责。' ] },
      { h: '免责声明', p: [
        '本软件按「现状」提供，不附带任何明示或默示担保。作者不对生成内容的准确性、合法性、可用性或由此产生的任何直接、间接损失承担责任。若你不接受上述条款，请停止使用并删除本地副本。' ] },
    ],
  };

  const state = {
    lang: 'zh',
    theme: 'light',
  };

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem('InferVK.studio.i18n') || '{}');
      if (['zh','en'].includes(s.lang)) state.lang = s.lang;
      if (['dark','light'].includes(s.theme)) state.theme = s.theme;
    } catch {}
    if (!state.lang) {
      const nav = (navigator.language || 'zh').toLowerCase();
      state.lang = nav.startsWith('zh') ? 'zh' : 'en';
    }
  }

  function persist() {
    localStorage.setItem('InferVK.studio.i18n', JSON.stringify(state));
  }

  function t(key) {
    const d = DICT[state.lang] || DICT.en;
    return d[key] !== undefined ? d[key] : (DICT.en[key] !== undefined ? DICT.en[key] : key);
  }

  function apply() {
    document.documentElement.setAttribute('lang', state.lang === 'zh' ? 'zh-CN' : 'en');
    document.documentElement.setAttribute('data-lang', state.lang);
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('dir', 'ltr');

    // text content
    document.querySelectorAll('[data-i18n]:not([data-dynamic])').forEach((n) => {
      const k = n.getAttribute('data-i18n');
      if (DICT[state.lang] && DICT[state.lang][k] !== undefined) n.textContent = DICT[state.lang][k];
      else if (DICT.en[k] !== undefined) n.textContent = DICT.en[k];
    });
    // placeholders
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => {
      const k = n.getAttribute('data-i18n-ph');
      if (DICT[state.lang] && DICT[state.lang][k] !== undefined) n.placeholder = DICT[state.lang][k];
      else if (DICT.en[k] !== undefined) n.placeholder = DICT.en[k];
    });
    // aria-labels
    document.querySelectorAll('[data-i18n-aria]').forEach((n) => {
      const k = n.getAttribute('data-i18n-aria');
      if (DICT[state.lang] && DICT[state.lang][k] !== undefined) n.setAttribute('aria-label', DICT[state.lang][k]);
      else if (DICT.en[k] !== undefined) n.setAttribute('aria-label', DICT.en[k]);
    });

    // theme icons
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) {
      const sun = themeBtn.querySelector('[data-icon="sun"]');
      const moon = themeBtn.querySelector('[data-icon="moon"]');
      if (sun && moon) {
        sun.style.display = state.theme === 'dark' ? '' : 'none';
        moon.style.display = state.theme === 'light' ? '' : 'none';
        themeBtn.setAttribute('aria-pressed', String(state.theme === 'dark'));
        themeBtn.title = state.theme === 'dark' ? 'Switch to light' : 'Switch to dark';
      }
    }
    // language label
    const langBtn = document.getElementById('langBtn');
    if (langBtn) {
      langBtn.textContent = state.lang === 'zh' ? 'EN' : '中';
      langBtn.title = state.lang === 'zh' ? '切换为英文' : 'Switch to 中文';
    }

    // theme-color meta
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = state.theme === 'dark' ? '#101014' : '#f5f5f3';

    // rebuild terms body
    const body = document.getElementById('termsBody');
    if (body) {
      body.innerHTML = '';
      const T = TERMS[state.lang] || TERMS.en;
      T.forEach((sec) => {
        const s = document.createElement('section');
        const h = document.createElement('h3');
        h.textContent = sec.h;
        s.appendChild(h);
        if (sec.p) sec.p.forEach((txt) => {
          const p = document.createElement('p');
          p.innerHTML = txt;
          s.appendChild(p);
        });
        if (sec.ul) {
          const ul = document.createElement('ul');
          sec.ul.forEach((txt) => {
            const li = document.createElement('li');
            li.innerHTML = txt;
            ul.appendChild(li);
          });
          s.appendChild(ul);
        }
        body.appendChild(s);
      });
    }
  }

  function setLang(l) {
    if (!['zh','en'].includes(l)) return;
    state.lang = l;
    persist();
    apply();
    window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: l } }));
  }
  function setTheme(t) {
    if (!['dark','light'].includes(t)) return;
    state.theme = t;
    persist();
    apply();
    window.dispatchEvent(new CustomEvent('i18n:change', { detail: { theme: t } }));
  }

  // boot
  load();
  apply();

  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) themeBtn.addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));
  const langBtn = document.getElementById('langBtn');
  if (langBtn) langBtn.addEventListener('click', () => setLang(state.lang === 'zh' ? 'en' : 'zh'));

  window.I18N = { t, apply, get lang() { return state.lang; }, get theme() { return state.theme; }, setLang, setTheme, TERMS, DICT };
})();
