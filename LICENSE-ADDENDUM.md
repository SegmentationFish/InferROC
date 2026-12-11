# InferVK 许可说明与生成内容使用补充条款
# InferVK License Notes and Supplementary Terms on Generated Content

**版本 v2.1 ｜ 生效日期：2026-12-07**  
**Version 2.1 ｜ Effective Date: 2026-12-07**

> 本文件是对根目录 [LICENSE](LICENSE)（GNU AGPL v3.0）的**补充说明**，不替代、不修改、不缩减 AGPLv3 授予的任何权利。  
> 中英文版本具有同等效力；如有歧义，以中文版本为准。  
> This document is a **supplemental note** to the root [LICENSE](LICENSE) (GNU AGPL v3.0). It does not replace, modify, or reduce any rights granted by AGPLv3.  
> Both language versions are equally authentic; in case of conflict, the Chinese version prevails.

---

## 0. 定义 / Definitions

**中文**

- **"软件"**：指 InferVK，包括其源代码、二进制文件、构建脚本、GLSL 计算着色器、文档、HTTP 服务端及配套工具，但不包含第三方模型权重。
- **"生成内容"**：指用户通过本软件生成的图像、音频、文本或其他输出。生成内容不是本软件的衍生作品，不受 AGPLv3 的 copyleft 约束。
- **"模型权重"**：指 SDXL、MiniMax-Music3、GGUF 语言模型等由第三方提供、由用户自行准备并放入模型目录的文件。本软件不分发、不包含任何权重。
- **"网络用户"**：指通过网络（含本软件自带的 HTTP 服务端）与修改后的软件交互的用户。
- **"商业化"**：指以营利为目的销售软件本身、销售生成内容、提供付费推理服务、或把软件作为商业产品上架第三方市场。

**English**

- **"Software"** means InferVK, including its source code, binaries, build scripts, GLSL compute shaders, documentation, HTTP server, and accompanying tools, but excluding third-party model weights.
- **"Generated Content"** means any image, audio, text, or other output produced through the Software. Generated Content is not a derivative work of the Software and is not subject to AGPLv3 copyleft.
- **"Model Weights"** means files such as SDXL, MiniMax-Music3, and GGUF language models, provided by third parties and supplied by the user. The Software does not include or redistribute any weights.
- **"Network Users"** means users interacting with a modified version of the Software over a network, including through its built-in HTTP server.
- **"Commercialization"** means selling the Software itself, selling Generated Content, offering paid inference services for profit, or listing the Software as a commercial product on a third-party marketplace.

---

## 1. 该软件遵循什么许可 / What License the Software Follows

**中文**

自 v2.0 起，本软件以 **GNU Affero General Public License v3.0（AGPLv3）** 发布，完整许可见根目录 [LICENSE](LICENSE)。AGPLv3 在 GPLv3 基础上增加的关键一条是**第 13 条（远程网络交互）**：

- 你可以为**任何目的**使用本软件，包括研究、学习、修改、分发，也包括商业用途；
- 如果你分发修改后的版本，必须以同样的 AGPLv3 许可公开对应源代码；
- **如果你修改本软件并通过网络向用户提供服务（例如改了引擎后跑自带的 HTTP server 供他人调用），你必须向这些网络用户提供对应修改版的源代码。** 这是 AGPLv3 与 GPLv3 的核心区别：GPLv3 只管"分发二进制"，AGPLv3 连"只跑服务、不交二进制"也管；
- 本软件不提供任何担保；
- `src/Modules/GPU/volk` 为第三方组件，保留其 MIT 许可声明；
- 模型权重来自第三方，各有独立许可，**不属于本软件 AGPLv3 授权范围**，需另行遵守。

**为什么换成 AGPLv3**：GPLv3 存在一个常被利用的缺口——把改过的软件只放在服务器上提供服务，不分发二进制，就可以规避开源义务。AGPLv3 第 13 条堵住了这个缺口。本项目的 HTTP 服务端本来就是对外提供推理能力的入口，采用 AGPLv3 能确保任何基于它修改的网络服务都把改动回馈给社区。

**请注意**：AGPLv3 在法律上**仍然允许商业使用**。任何以 AGPLv3 名义追加"禁止商用"条款的做法都与 AGPLv3 第 12 条冲突。本文第 4 节所说的"不商业化"，是**作者自身的承诺与对使用者的建议**，不是对 AGPLv3 权利的限制。

**English**

Since v2.0, the Software is released under the **GNU Affero General Public License v3.0 (AGPLv3)**. See the root [LICENSE](LICENSE) for the full text. The key addition over GPLv3 is **Section 13 (Remote Network Interaction)**:

- You may use the Software for **any purpose**, including research, study, modification, redistribution, and commercial use;
- If you distribute a modified version, you must release the corresponding source under the same AGPLv3 license;
- **If you modify the Software and let users interact with it over a network (for example, running the built-in HTTP server with modifications for others to call), you must offer those Network Users the Corresponding Source of your modified version.** This is the core difference from GPLv3: GPLv3 only covers distributing binaries, while AGPLv3 also covers running a modified service without distributing binaries;
- The Software is provided without any warranty;
- `src/Modules/GPU/volk` is a third-party component under its own MIT license;
- Model weights come from third parties under separate licenses and are **outside the scope of this AGPLv3 grant**.

**Why AGPLv3**: GPLv3 has a commonly exploited gap — a modified program can be run as a network service without distributing binaries, avoiding the source-disclosure obligation. AGPLv3 Section 13 closes that gap. Since this project's HTTP server is itself an entry point for inference, AGPLv3 ensures any modified network service gives its changes back to the community.

**Note**: AGPLv3 legally **still permits commercial use**. Adding a "no commercial use" clause on top of AGPLv3 would conflict with Section 12. The "non-commercialization" in Section 4 below is the **author's own commitment and a recommendation to users**, not a restriction on AGPLv3 rights.

---

## 2. 生成内容需要注意什么 / Notes on Generated Content

**中文**

通过本软件生成的图像、音频、文本等内容归你所有，且**不受 AGPLv3 copyleft 约束**。AGPLv3 第 13 条管的是"修改后的软件本身"，不是"软件跑出来的内容"。但使用时请注意：

- **不保证原创或准确**：输出由模型基于训练数据的统计规律产生，可能与其他人的结果相似，也可能包含事实错误。
- **第三方权重许可**：SDXL、MiniMax-Music3 及各 GGUF 模型各有自己的许可与使用限制（部分模型禁止特定用途或要求署名）。生成内容必须同时遵守所用模型的许可条款；若模型许可比本文更严格，以更严格者为准。
- **权利合规**：不要生成侵犯他人著作权、商标权、肖像权、声音权、隐私权的内容；不要使用未经授权的他人形象或声音作为输入。
- **用途限制**：不得用于违法、欺诈、诽谤、骚扰、色情、深度伪造冒充他人、伪造证件或误导性新闻。
- **标识义务**：公开发布时请标注"AI 生成"并保留水印（见第 3 节）。
- **责任归属**：你对生成内容的使用承担全部责任。本软件不对输出作任何明示或暗示担保，包括适销性、特定用途适用性与不侵权保证。

**English**

Generated Content produced through the Software belongs to you and is **not subject to AGPLv3 copyleft**. Section 13 governs the modified Software itself, not what the Software produces. Please note:

- **No guarantee of originality or accuracy**: Output is derived from statistical patterns in training data, may resemble other users' results, and may contain factual errors.
- **Third-party weight licenses**: SDXL, MiniMax-Music3, and each GGUF model carry their own licenses and use restrictions (some prohibit specific uses or require attribution). Generated Content must comply with the license of the model used. Where a model license is stricter, the stricter terms prevail.
- **Rights compliance**: Do not generate content that infringes copyright, trademarks, portrait rights, voice rights, or privacy. Do not use unauthorized images or voices as input.
- **Use restrictions**: No use for illegal, fraudulent, defamatory, harassing, pornographic, deepfake impersonation, document forgery, or misleading news purposes.
- **Labeling duty**: When publishing, label content as "AI-generated" and retain any watermark (see Section 3).
- **Responsibility**: You bear full responsibility for your use of Generated Content. The Software provides no warranties, express or implied, including merchantability, fitness for a particular purpose, or non-infringement.

---

## 3. 水印 / Watermarks

### 3.1 为什么会有水印 / Why Watermarks Exist

**中文**

本软件在生成内容中嵌入水印（可见水印与/或不可见水印，例如 PNG 的 `tEXt` 元数据块记录生成参数与所用 checkpoint）。水印的目的不是限制创作，而是：

- **标识来源**：让受众明确知道内容由 AI 生成；
- **防止误导**：降低把 AI 内容冒充真人作品、真实事件或他人创作的风险；
- **溯源取证**：在纠纷或滥用发生时提供内容来源线索；
- **保护生态**：帮助建立可信赖的 AI 创作环境。

**English**

The Software embeds watermarks in Generated Content (visible and/or invisible, such as the PNG `tEXt` block that records generation parameters and the checkpoint used). Watermarks are not meant to restrict creation, but to:

- **Identify origin**: Make it clear to audiences that content is AI-generated;
- **Prevent deception**: Reduce the risk of passing AI content off as human work, real events, or someone else's creation;
- **Enable tracing**: Provide origin clues in case of disputes or abuse;
- **Protect the ecosystem**: Help build a trustworthy AI creation environment.

### 3.2 为什么建议开启水印 / Why You Should Keep Watermarks Enabled

**中文**

即使可以在设置中关闭水印，我们**强烈建议保持开启**：

- **透明度**：受众有权知道内容来自 AI；
- **法规合规**：包括中国《人工智能生成合成内容标识办法》在内的法规要求对 AI 生成内容做标识；
- **自我保护**：争议中，水印是你证明内容由 AI 生成而非抄袭或伪造的直接证据；
- **社区信任**：尊重水印的作品更容易获得社区认可。

关闭水印即表示你自行承担由此产生的法律、伦理与声誉风险。

**English**

Even if watermarks can be disabled in settings, we **strongly recommend keeping them enabled**:

- **Transparency**: Audiences have the right to know content is AI-generated;
- **Legal compliance**: Regulations such as China's *Measures for Labeling AI-Generated Synthetic Content* require labeling AI-generated content;
- **Self-protection**: In a dispute, a watermark is direct evidence that content was AI-generated rather than copied or forged;
- **Community trust**: Works that respect watermarks are more likely to gain community acceptance.

Disabling watermarks means you assume all resulting legal, ethical, and reputational risks.

---

## 4. 商业化立场：建议不商用 / Commercialization Stance: Non-Commercial Use Recommended

### 4.1 会不会商业化 / Will the Software Be Commercialized?

**中文**

**不会——这是作者的承诺，也是对使用者的建议。** 分别说明：

**作者自己的选择**：作者不会将 InferVK 商业化，具体不会：

- 收取软件授权费、订阅费或推理运行时费用；
- 将软件或技能包在第三方市场付费上架（包括已收到的类似 Agensi.io 的邀请）；
- 接受以商业使用为前提的赞助或投资；
- 推出付费版、企业版或商业授权；
- 将软件闭源。

**对使用者的建议**：本项目**建议你也不要将本软件或其生成内容用于商业目的**。这是建议，不是许可限制——你仍拥有 AGPLv3 授予的全部权利，包括商业使用权。选择权在你，但请先看第 4.2 节的理由。

需要同时记住：AGPLv3 第 13 条要求，若你修改后通过网络提供服务，必须向网络用户提供修改版源码——这一点**无论是否商用都成立**。

**English**

**No — this is the author's commitment and a recommendation to users.** Separately:

**The author's own choice**: The author will not commercialize InferVK. Specifically, the author will not:

- Charge license fees, subscription fees, or runtime fees for inference;
- List the Software or skill packages for sale on third-party marketplaces (including invitations similar to the Agensi.io one already received);
- Accept sponsorship or investment conditional on commercial use;
- Release a paid edition, enterprise edition, or commercial license;
- Close the source.

**Recommendation to users**: This project **recommends that you also refrain from using the Software or its Generated Content for commercial purposes**. This is a recommendation, not a license restriction — you retain all rights granted by AGPLv3, including commercial use. The choice is yours, but please read the reasons in Section 4.2 first.

Also remember: AGPLv3 Section 13 requires that if you modify the Software and serve users over a network, you must offer those users the modified source — **this holds regardless of whether you commercialize**.

### 4.2 为什么建议不商用 / Why Non-Commercial Use Is Recommended

**中文**

这是**建议而非许可限制**——AGPLv3 不禁止商业化，作者建议不商用，理由如下：

**对使用者的理由**

- **法律风险**：生成内容涉及模型权重许可、训练数据、肖像与声音等复杂权利，商业化会显著放大纠纷概率。你拥有的只是引擎的 AGPL 授权，它不授予你对权重或生成内容的额外权利。
- **模型限制**：SDXL、NoobAI-XL（Fair AI Public License）等模型的许可通常带有禁止特定用途、要求署名或限制再分发等条件，商业场景更容易触碰红线。
- **透明度成本**：商业发布更容易产生误导性宣传，水印与"AI 生成"标识在商业场景下更难坚持，也更容易成为争议焦点。
- **社区关系**：把开源工具直接变现，容易损害与贡献者和用户之间的信任；免费分享反而更容易建立长期声誉。
- **合规成本**：AGPLv3 第 13 条下，修改后的网络服务必须开放源码，商业闭源运维模式与本许可天然冲突，实际可执行性很低。

**作者自己的理由**

- **保持独立**：商业化会引入客户需求与资本压力，干扰以技术本身为导向的路线。
- **避免滥用**：把生成工具包装成可售卖产品，会放大深度伪造、侵权和欺诈风险。
- **维护信任**：免费开源更容易获得社区信任，也符合 AGPLv3 的自由软件精神。
- **专注技术**：个人项目精力有限，商业化运营成本会挤占核心引擎开发时间。
- **降低责任**：一旦收费并提供服务，作者对下游用途的责任边界会显著变复杂。

**English**

This is **advice, not a license restriction** — AGPLv3 does not prohibit commercialization. The author recommends non-commercial use for the following reasons:

**Reasons for users**

- **Legal risk**: Generated Content involves complex rights in model weights, training data, portraits, and voices; commercialization greatly increases dispute exposure. What you hold is only the AGPL grant to the engine — it grants no additional rights to weights or generated content.
- **Model restrictions**: Licenses such as SDXL's and NoobAI-XL's (Fair AI Public License) typically prohibit specific uses, require attribution, or restrict redistribution; commercial settings are more likely to cross those lines.
- **Transparency cost**: Commercial publishing is more prone to misleading claims; watermarks and "AI-generated" labels are harder to maintain in commercial contexts and more likely to become points of dispute.
- **Community relations**: Directly monetizing an open-source tool can damage trust with contributors and users; free sharing is more likely to build long-term reputation.
- **Compliance cost**: Under AGPLv3 Section 13, a modified network service must offer its source; a proprietary closed-source hosting model is inherently in tension with this license and rarely practical.

**The author's own reasons**

- **Independence**: Commercialization brings customer demands and capital pressure that can distract from a technology-first roadmap.
- **Abuse prevention**: Packaging a generation tool as a sellable product amplifies risks of deepfakes, infringement, and fraud.
- **Trust**: Free and open source earns more community trust and aligns with the free-software spirit of AGPLv3.
- **Focus**: A personal project has limited energy; commercial operations would crowd out core engine development.
- **Liability**: Charging for a service significantly complicates the author's responsibility boundary for downstream use.

---

## 5. 免责声明 / Disclaimer

**中文**

本软件按"原样"提供，不提供任何明示或暗示担保，包括但不限于适销性、特定用途适用性和不侵权保证。作者不对因使用本软件或生成内容而产生的任何直接、间接、附带或后果性损害承担责任。模型权重由第三方提供，其安全性、合法性与可用性由权重提供方负责。

**English**

The Software is provided "as is", without warranty of any kind, express or implied, including but not limited to merchantability, fitness for a particular purpose, and non-infringement. The author is not liable for any direct, indirect, incidental, or consequential damages arising from use of the Software or Generated Content. Model weights are provided by third parties, who are responsible for their safety, legality, and availability.

---

## 6. 联系 / Contact

**中文**

关于许可与本文说明的问题，请通过项目仓库的 issue 或作者公布的联系渠道提出。  
项目地址：https://github.com/（以 README 中实际仓库地址为准）

**English**

For questions about the license or this supplemental note, please use the project repository's issue tracker or the author's published contact channels.  
Project URL: https://github.com/ (refer to the actual repository URL in README)
