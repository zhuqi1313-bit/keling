# 可灵助手（开源版）v2.0

> AI 视频提示词生成器 — 上传产品图，生成可直接用于可灵 AI 的视频提示词。
> 支持带货种草 / 美妆生活 / 运动户外 / 高端创意四大场景，使用你自己的大模型 API Key。
> promt不局限于可灵，市面上的视频大模型都支持，可灵目前经过大量测试效果最好

---

## 支持的模型厂商

| 厂商 | 推荐模型 | API Key 申请地址 |
|------|---------|----------------|
| 🌋 火山引擎（豆包）| `ep-xxxxxxxx-xxxxx`（接入点 ID）| [console.volcengine.com](https://console.volcengine.com/ark) |
| 🟠 阿里千问 | `qwen-vl-max` / `qwen-vl-plus` | [bailian.console.aliyun.com](https://bailian.console.aliyun.com) |
| 🐬 DeepSeek | `deepseek-chat` / `deepseek-vl2` | [platform.deepseek.com](https://platform.deepseek.com) |
| 🟣 MiniMax | `MiniMax-VL-01` | [platform.minimax.chat](https://platform.minimax.chat) |
| 🔧 自定义 | 任意 OpenAI 兼容端点 | — |

> **注意**：生成视频提示词需要模型具备**视觉（Vision）能力**。DeepSeek 的视觉 API 请在申请前确认你的账号已开通。

---

## 安装方法（Chrome / Edge）

1. 下载或克隆本仓库到本地：
   ```bash
   git clone https://github.com/zhuqi1313-bit/keling/tree/main/keling-prompt-helper
   ```

2. 打开浏览器，进入扩展管理页面：
   - Chrome：地址栏输入 `chrome://extensions`
   - Edge：地址栏输入 `edge://extensions`

3. 右上角开启 **开发者模式**

4. 点击 **加载已解压的扩展程序**，选择本项目文件夹（`keling-prompt-helper`）

5. 插件图标出现在工具栏，点击即可打开侧边栏

---

## 使用方法

### 1. 配置 API
点击侧边栏顶部的 **⚙ API 配置**，选择模型厂商，填入你的 API Key 和模型 ID，保存即可。

### 2. 选择场景
在顶部场景下拉框选择你的业务类型：
- 🎬 **带货种草** — 服装、鞋包、穿搭，商业大片风或试穿 UGC 风
- 💄 **美妆生活** — 护肤、美妆、生活好物，零广告感 UGC
- 🏃 **运动户外** — 运动装备、户外测评，真实运动员分享感
- ✨ **高端创意** — 电影级液态广告 或 ASMR 俯拍开箱

### 3. 上传图片
点击上传区或拖拽产品图片（JPG / PNG / WEBP）。

### 4. 填写参数
根据场景设置视频模板、平台、风格等参数。

### 5. 生成 & 使用
点击 **✨ 生成视频提示词**，生成后可以：
- **复制** 提示词，手动粘贴到可灵
- **填入可灵 ↗** 自动注入提示词和图片到可灵 AI 平台

---

## 文件结构

```
keling-prompt-helper/
├── manifest.json       # 插件配置
├── background.js       # 侧边栏启动 + 消息中转
├── content.js          # 注入提示词和图片到可灵页面
├── popup/
│   ├── popup.html      # 侧边栏 UI
│   └── popup.js        # 核心逻辑（场景 / 多厂商 API / 多语言）
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 支持语言

中文 · English · Indonesia · 日本語 · 한국어 · Español · Deutsch · Italiano

---

## 技术说明

- 所有 API 调用直接从浏览器发出，**不经过任何中间服务器**，API Key 只存储在本地 Chrome Storage 中
- 使用 OpenAI 兼容格式（`/chat/completions`），支持所有兼容厂商
- 图片以 base64 格式通过 `image_url` 传入模型

---

联系作者 
微信：gxgx952
邮箱：zhuqi1313@gmail.com/884143387@qq.com

## 开源协议

MIT License — 自由使用、修改、分发。

---

# Keling Prompt Helper (Open Source) v2.0

> AI video prompt generator — upload a product image, get ready-to-use prompts for Keling AI.
> Supports E-Commerce / Beauty / Sports / Creative scenes. Use your own model API key.

## Supported Providers

| Provider | Recommended Model | Get API Key |
|----------|------------------|-------------|
| 🌋 Volcano Engine (Doubao) | Endpoint ID (`ep-xxx`) | [console.volcengine.com](https://console.volcengine.com/ark) |
| 🟠 Alibaba Qwen | `qwen-vl-max` / `qwen-vl-plus` | [bailian.console.aliyun.com](https://bailian.console.aliyun.com) |
| 🐬 DeepSeek | `deepseek-chat` / `deepseek-vl2` | [platform.deepseek.com](https://platform.deepseek.com) |
| 🟣 MiniMax | `MiniMax-VL-01` | [platform.minimax.chat](https://platform.minimax.chat) |
| 🔧 Custom | Any OpenAI-compatible endpoint | — |

> **Note**: Generating video prompts requires a model with **vision capability**. Check your account access before using DeepSeek's vision API.

## Installation

1. Clone this repo locally
2. Open `chrome://extensions` (or `edge://extensions`)
3. Enable **Developer mode**
4. Click **Load unpacked**, select the `keling-prompt-helper` folder
5. The plugin icon appears in your toolbar — click to open the side panel

## How to Use

1. **Configure API** — Click ⚙ API Config, select your provider, enter API Key and Model ID
2. **Select Scene** — Choose from E-Commerce / Beauty / Sports / Creative
3. **Upload Image** — Drag & drop or click to upload your product image
4. **Set Parameters** — Fill in template, platform, style options
5. **Generate** — Click ✨ Generate Prompt, then Copy or Fill into Kling

## Privacy

All API calls go directly from your browser to the model provider. **No proxy server, no data collection.** Your API Key is stored only in Chrome's local storage.

## License

MIT
