// ════════════════════════════════════════════════════════════════
//  可灵助手（开源版）v2.0 — popup.js
//  支持场景：带货种草 / 美妆生活 / 运动户外 / 高端创意
//  支持模型：火山引擎豆包 / 阿里千问 / DeepSeek / MiniMax / 自定义
// ════════════════════════════════════════════════════════════════

// ── 模型厂商默认配置 ──────────────────────────────────────────
const PROVIDER_DEFAULTS = {
  volces:   { modelId: 'ep-xxxxxxxx-xxxxx',           baseUrl: 'https://ark.cn-beijing.volces.com/api/v3' },
  qwen:     { modelId: 'qwen-vl-max',                 baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  deepseek: { modelId: 'deepseek-chat',               baseUrl: 'https://api.deepseek.com' },
  minimax:  { modelId: 'MiniMax-VL-01',               baseUrl: 'https://api.minimax.chat/v1' },
  custom:   { modelId: '',                            baseUrl: '' },
};

const PROVIDER_HINTS = {
  volces:   '火山引擎 ARK 控制台获取 API Key，模型 ID 填写接入点 ID（ep-xxx）',
  qwen:     '阿里云百炼平台获取 API Key，模型推荐 qwen-vl-max 或 qwen-vl-plus',
  deepseek: 'platform.deepseek.com 获取 API Key。注意：DeepSeek 视觉能力请确认账号已开通',
  minimax:  'platform.minimax.chat 获取 API Key，视觉模型推荐 MiniMax-VL-01',
  custom:   '填写任意 OpenAI 兼容的 Base URL 和模型 ID',
};

// ── 运动场地映射（运动户外场景） ──────────────────────────────
const VENUES = {
  tennis:     'Hard court (green/blue surface), white boundary lines, net visible in background, open sky',
  running:    'Urban sidewalk or park path, natural morning light, open road ahead',
  basketball: 'Outdoor asphalt court, painted backboard behind, chain-link fence, urban setting',
  gym:        'Outdoor pull-up station or park fitness corner, natural daylight',
  cycling:    'Road with gentle gradient, natural surroundings, morning light',
  hiking:     'Trail start, trees and rocks behind, golden hour or midday sun',
  other:      'Appropriate outdoor venue for the sport, natural daylight',
};

// ── 液体材质映射（高端创意场景） ─────────────────────────────
const FLUID_PROFILES = {
  '液态金属/铬合金': 'Liquid chrome — mirror-like reflections, mercury-quality surface tension, ripple physics',
  '液态金':          'Liquid gold — warm amber-to-gold shimmer, viscous flow, glowing edges',
  '彩色荧光液体':    'Colored neon liquid — translucent with luminous inner glow, fluorescent color cast',
  '水':              'Pure water — high clarity, surface tension droplets, refraction',
  '熔岩/熔融金属':   'Molten lava — deep orange glow cores, black crust breaking, ember sparks',
  '液态黑曜石':      'Liquid obsidian — black fluid with micro-shimmer, oil-slick iridescence',
};

// ════════════════════════════════════════════════════════════════
//  SCENES — 各场景的主题色、参数渲染、参数收集、提示词构建
// ════════════════════════════════════════════════════════════════
const SCENES = {

  // ── 带货种草 ──────────────────────────────────────────────
  ecommerce: {
    accent: '#0f6e56', gradient: 'linear-gradient(135deg,#0f6e56,#1a9a76)', icon: '🎬',
    renderParams(t) {
      const s = t.scenes.ecommerce;
      const opts = arr => arr.map(o=>`<option value="${o.v}">${o.t}</option>`).join('');
      document.getElementById('paramsSection').innerHTML = `
      <div class="params-title">${s.paramsTitle}</div>
      <div class="param-row"><span class="param-label">${s.labelTemplate}</span>
        <select id="p_template">${opts(s.templateOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelPlatform}</span>
        <select id="p_platform">${opts(s.platformOpts)}</select></div>
      <div class="param-row" id="row_vibe" style="display:none"><span class="param-label">${s.labelVibe}</span>
        <select id="p_vibe">${opts(s.vibeOpts)}</select></div>
      <div class="param-row" id="row_langp" style="display:none"><span class="param-label">${s.labelLangParam}</span>
        <select id="p_langp">${opts(s.langParamOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelDesc}</span>
        <textarea id="p_desc" placeholder="${s.descPlaceholder}"></textarea></div>`;
      document.getElementById('p_template').addEventListener('change', function() {
        const isTryon = this.value === 'tryon';
        document.getElementById('row_vibe').style.display  = isTryon ? 'flex' : 'none';
        document.getElementById('row_langp').style.display = isTryon ? 'flex' : 'none';
      });
    },
    collectParams() {
      return {
        template: document.getElementById('p_template').value,
        platform: document.getElementById('p_platform').value,
        vibe:     document.getElementById('p_vibe')?.value  || '',
        lang:     document.getElementById('p_langp')?.value || '无对白/纯视觉',
        desc:     document.getElementById('p_desc').value.trim(),
      };
    },
    buildPrompt(p) {
      if (p.template === 'tryon') {
        const systemPrompt = `You are a UGC try-on video prompt specialist for Keling AI (可灵).
Generate a 15–20 second vertical UGC clothing try-on video prompt with jump-cut dressing stages and a confident editorial final reveal.
Core formula: Before state → Piece 1 on → Piece 2 + accessories → Full reveal → Final pose.

Output format — write ONLY the Final Master Prompt paragraph in English, nothing else:
A [DURATION]-second vertical (9:16) UGC try-on video filmed on a smartphone. [PRESENTER + SETTING]. Handheld selfie-style camera, authentic influencer energy, slightly warm tones.
Beat 1 (0–3s): She faces the mirror wearing [BEFORE STATE], holds up outfit pieces showing them to camera with a "watch this" expression.
Beat 2 (3–7s): Quick jump cut — she's now wearing [PIECE 1 fully described]. She [fit-check action].
Beat 3 (7–12s): Another jump cut — she puts on [PIECE 2 + ACCESSORIES described precisely]. She [movement to show full piece].
Beat 4 (12–17s): Jump cut — full outfit complete. She steps back from mirror, does a confident slow turn. [GRAPHIC PAYOFF].
Beat 5 (17–20s): She faces mirror straight on, strikes final pose — holds it, breaks into a small satisfied smile, reaches toward phone and video cuts.
Style: Authentic UGC TikTok try-on haul. Quick jump cuts. Handheld slight camera shake. Natural bedroom lighting, no ring light. Vibe: ${p.vibe}. ${p.lang !== '无对白/纯视觉' ? `Dialogue in ${p.lang}.` : 'No dialogue — pure visual.'} No music, no text, no filters.`;
        const userContent = `Analyze this clothing/outfit image and generate the try-on video prompt.\nTarget platform: ${p.platform}${p.desc ? '\nExtra info: ' + p.desc : ''}`;
        return { systemPrompt, userContent };
      } else {
        const systemPrompt = `You are an e-commerce video prompt specialist. Generate a single ready-to-use 15-second high-conversion selling video prompt in English for Keling AI (可灵).
Core formula: Confident entrance → Sensory close-up → Full lifestyle reveal → Power exit.

Classify the product silently: Fashion & Apparel / Shoes / Bags / Accessories & Luxury / Beauty & Personal Care / Lifestyle & Hobby / Home Aesthetics.

Write Phase 2 using EXACTLY the interaction logic for the detected category:
Fashion & Apparel: Close-up of hands on key garment detail. Macro: fabric texture, 0.8s. Model adjusts outfit in mirror.
Shoes: Close-up of fingers fastening closure. Macro: material surface or sole edge, 0.8s. Low-angle: model seated, ankles crossed.
Bags: Close-up of clasp/zipper opening. Macro: material grain or hardware, 0.8s. Model lifts and resettles bag.
Accessories & Luxury: Close-up of wearing motion. Macro: surface catching light, 0.8s. Lifestyle close-up in ambient scene.
Beauty & Personal Care: Close-up of application moment. Macro: texture/pigment/formula, 0.8s. Model checks result in mirror.
Lifestyle & Hobby / Home Aesthetics: Close-up of key interaction. Macro: craft detail or atmospheric effect, 0.8s. Wide: product in natural scene.

Output ONLY this structure, nothing else:
[PRODUCT CONTEXT] One sentence: product type, material cue, visual style, target aesthetic.
[PHASE 1 — Golden Hook: 0–3s] 3 sentences. Model enters from background toward camera. Eyes lock to lens — confident. Camera cuts in fast to chest level.
[PHASE 2 — Product Breakdown: 3–9s] The 3 interaction beats for this product category. Jump-cut style, angle switch every 1–1.5s.
[PHASE 3 — Full Reveal: 9–13s] 3–4 sentences. Camera pulls to full-body. 45-degree turn showing silhouette. One natural motion. Accessories complete the look.
[PHASE 4 — Confident Exit: 13–15s] 3 sentences. Model turns away, walks off. Camera holds still. Closing energy.
[TECHNICAL SPECS] Vertical 9:16, centered subject, match lighting to scene mood from image, 4K, 60fps, no AI artifacts, fast jump-cut rhythm in Phase 2, smooth pacing in Phase 3–4.`;
        const userContent = `Analyze this product/outfit image and generate the selling video prompt.\nTarget platform: ${p.platform}${p.desc ? '\nExtra product info: ' + p.desc : ''}\nImage takes visual priority.`;
        return { systemPrompt, userContent };
      }
    },
  },

  // ── 美妆生活 ──────────────────────────────────────────────
  beauty: {
    accent: '#9c27b0', gradient: 'linear-gradient(135deg,#7b1fa2,#ab47bc)', icon: '💄',
    renderParams(t) {
      const s = t.scenes.beauty;
      const opts = arr => arr.map(o=>`<option value="${o.v}">${o.t}</option>`).join('');
      document.getElementById('paramsSection').innerHTML = `
      <div class="params-title">${s.paramsTitle}</div>
      <div class="param-row"><span class="param-label">${s.labelTemplate}</span>
        <select id="p_template">${opts(s.templateOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelSelling}</span>
        <input type="text" id="p_selling" placeholder="${s.sellingPlaceholder}"/></div>
      <div class="param-row"><span class="param-label">${s.labelAudience}</span>
        <input type="text" id="p_audience" placeholder="${s.audiencePlaceholder}"/></div>
      <div class="param-row"><span class="param-label">${s.labelLangParam}</span>
        <select id="p_lang">${opts(s.langParamOpts)}</select></div>
      <div class="param-row" id="row_presenter"><span class="param-label">${s.labelPresenter}</span>
        <select id="p_presenter">${opts(s.presenterOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelDesc}</span>
        <textarea id="p_desc" placeholder="${s.descPlaceholder}"></textarea></div>`;
    },
    collectParams() {
      return {
        template:  document.getElementById('p_template').value,
        selling:   document.getElementById('p_selling').value.trim(),
        audience:  document.getElementById('p_audience').value.trim(),
        lang:      document.getElementById('p_lang').value,
        presenter: document.getElementById('p_presenter').value,
        desc:      document.getElementById('p_desc').value.trim(),
      };
    },
    buildPrompt(p) {
      if (p.template === 'indoor') {
        const systemPrompt = `You are an indoor UGC product review prompt specialist for Keling AI (可灵).
Generate a 15–20 second vertical indoor selfie-style UGC product review prompt in English that captures genuine delight.
Core formula: Silent WOW hook → Extreme close WOW → Obsession loop → Final verdict.

Rules:
- WOW moment shown BEFORE any dialogue
- Every individual charm/element must be named in dialogue
- Key interaction appears minimum 3 times
- Must include both front camera (presenter reaction) + back camera (product detail)
- No ring light, no tripod — warm ambient only
- Final sign-off is 5 words or fewer
- Presenter style: ${p.presenter}
- Dialogue language: ${p.lang}

Output ONLY the Final Master Prompt paragraph, nothing else.`;
        const userContent = `Analyze this product image and generate the indoor UGC review prompt.\nCore selling point: ${p.selling || 'extract from image'}\nTarget audience: ${p.audience || 'extract from image'}${p.desc ? '\nExtra product info: ' + p.desc : ''}`;
        return { systemPrompt, userContent };
      } else {
        const systemPrompt = `You are a UGC beauty/lifestyle video prompt specialist for Keling AI (可灵).
Generate a 15-second "zero-ad-feel" UGC-style video prompt that makes viewers believe they are watching a real blogger's candid share.

Product category scope: skincare / cosmetics / haircare / oral care / supplement / fragrance / lifestyle goods.

Scene selection (auto-detect from product):
- Skincare/Cosmetics/Oral care → Bright bathroom, white marble/tiles, soft side window light
- Supplements/Health drinks → Kitchen counter, morning light, glass of water nearby
- Haircare/Styling → Bathroom vanity OR bedroom with large mirror
- Fragrance/Candles → Windowsill or bedside, warm golden morning light
- Snacks/Beverages → Warm afternoon tea table, soft natural light

UGC language (${p.lang}):
${p.lang === '中文口播' ? `- 开场: "等一下，我必须给你们看这个——" / "姐妹们，这个真的绷不住了"\n- 中段: "真的不夸张" / "用了两周，我朋友都在问我"\n- 结尾戛然而止: 句子说到一半画面切断` : `- Openers: "okay so—" / "wait, I need to show you—"\n- Mid: "like, genuinely—" / "not an exaggeration—"\n- Abrupt endings: sentence cuts off mid-word`}

Output ONLY the Final Master Prompt in a single English paragraph. Format:
A 15-second 4K raw vertical smartphone video in 9:16. Natural color, no cinematic grading. POV: Amateur handheld with subtle micro-jitter. SCENE: [...]. SUBJECT: [...]. PRODUCT: [...]. ACTION SEQUENCE: 0–2s [...]. 2–5s [...]. 5–10s [...]. 10–13s [...]. 13–15s [abrupt mid-action cut]. VIBE: Authentic social media story. AUDIO: [voiceover with specific opening line]. STRICT VOID: No camera gear, no tripods, no professional studio feel.`;
        const userContent = `Analyze this beauty/lifestyle product image and generate the UGC video prompt.\nCore selling point: ${p.selling || 'extract from image'}\nTarget audience: ${p.audience || 'extract from image'}\nVoiceover language: ${p.lang}${p.desc ? '\nExtra product info: ' + p.desc : ''}\nEvery voiceover line must reference a specific confirmed product claim. Never invent benefits.`;
        return { systemPrompt, userContent };
      }
    },
  },

  // ── 运动户外 ──────────────────────────────────────────────
  sports: {
    accent: '#b45309', gradient: 'linear-gradient(135deg,#b45309,#d97706)', icon: '🏃',
    renderParams(t) {
      const s = t.scenes.sports;
      const opts = arr => arr.map(o=>`<option value="${o.v}">${o.t}</option>`).join('');
      document.getElementById('paramsSection').innerHTML = `
      <div class="params-title">${s.paramsTitle}</div>
      <div class="param-row"><span class="param-label">${s.labelSport}</span>
        <select id="p_sport">${opts(s.sportOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelAthlete}</span>
        <select id="p_athlete">${opts(s.athleteOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelAction}</span>
        <select id="p_action">${opts(s.actionOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelLangParam}</span>
        <select id="p_lang">${opts(s.langParamOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelOutfit}</span>
        <select id="p_outfit">${opts(s.outfitOpts)}</select></div>
      <div class="param-row"><span class="param-label">${s.labelDesc}</span>
        <textarea id="p_desc" placeholder="${s.descPlaceholder}"></textarea></div>`;
    },
    collectParams() {
      return {
        sport:   document.getElementById('p_sport').value,
        athlete: document.getElementById('p_athlete').value,
        action:  document.getElementById('p_action').value,
        lang:    document.getElementById('p_lang').value,
        outfit:  document.getElementById('p_outfit').value,
        desc:    document.getElementById('p_desc').value.trim(),
      };
    },
    buildPrompt(p) {
      const venue = VENUES[p.sport] || VENUES.other;
      const systemPrompt = `You are an outdoor sports UGC review prompt specialist for Keling AI (可灵).
Generate a 15–30 second vertical selfie-style UGC sports product review prompt that feels like a genuine athlete sharing new gear.

Venue: ${venue}
Athlete: ${p.athlete}, wearing outfit that ${p.outfit} with product colors
Camera: iPhone front + back mix, handheld/propped, no stabilization, natural Rec.709 color
Action intensity: ${p.action}
Dialogue language: ${p.lang}

4-Segment structure:
Segment 1 (0–25%) — Initial Reveal: front camera, holds product up, spontaneous reaction to color/design
Segment 2 (25–50%) — Hands-On Feel Test: back camera, weight/balance demo, extreme close-up of key detail
Segment 3 (50–80%) — Live Action Demo: phone propped, 2–4 genuine ${p.sport} actions with product visible
Segment 4 (80–100%) — Close Detail + Sign-Off: back camera pan → front camera final verdict, product held beside face

Dialogue rules:
- Language: ${p.lang}
- Unscripted first-impression energy
- Segment 4 final line: 5 words or fewer, confident mic-drop
- Must include: initial obsession line, tactile assessment line, specific feature line, final verdict

Output ONLY the Final Master Prompt, nothing else.`;
      const userContent = `Analyze this sports product image and generate the outdoor UGC review prompt.\nSport category: ${p.sport}${p.desc ? '\nExtra product info: ' + p.desc : ''}\nImage takes visual priority — extract colors, model name, logo placement, material from image.`;
      return { systemPrompt, userContent };
    },
  },

  // ── 高端创意 ──────────────────────────────────────────────
  creative: {
    accent: '#1565c0', gradient: 'linear-gradient(135deg,#1565c0,#42a5f5)', icon: '✨',
    renderParams(t) {
      const s = t.scenes.creative;
      const opts = arr => arr.map(o=>`<option value="${o.v}">${o.t}</option>`).join('');
      document.getElementById('paramsSection').innerHTML = `
      <div class="params-title">${s.paramsTitle}</div>
      <div class="param-row"><span class="param-label">${s.labelTemplateType}</span>
        <select id="p_template">${opts(s.templateTypeOpts)}</select></div>
      <div id="cinema_params">
        <div class="param-row"><span class="param-label">${s.labelFluid}</span>
          <select id="p_fluid">${opts(s.fluidOpts)}</select></div>
        <div class="param-row"><span class="param-label">${s.labelBg}</span>
          <select id="p_bg">${opts(s.bgOpts)}</select></div>
        <div class="param-row"><span class="param-label">${s.labelEnding}</span>
          <select id="p_ending">${opts(s.endingOpts)}</select></div>
      </div>
      <div id="asmr_params" style="display:none">
        <div class="param-row"><span class="param-label">${s.labelHands}</span>
          <select id="p_hands">${opts(s.handsOpts)}</select></div>
        <div class="param-row"><span class="param-label">${s.labelSurface}</span>
          <select id="p_surface">${opts(s.surfaceOpts)}</select></div>
        <div class="param-row"><span class="param-label">${s.labelDuration}</span>
          <select id="p_duration">${opts(s.durationOpts)}</select></div>
      </div>
      <div class="param-row"><span class="param-label">${s.labelDesc}</span>
        <textarea id="p_desc" placeholder="${s.descPlaceholder}"></textarea></div>`;
      document.getElementById('p_template').addEventListener('change', function() {
        const isCinema = this.value === 'cinematic';
        document.getElementById('cinema_params').style.display = isCinema ? 'block' : 'none';
        document.getElementById('asmr_params').style.display   = isCinema ? 'none'  : 'block';
      });
    },
    collectParams() {
      return {
        template: document.getElementById('p_template').value,
        fluid:    document.getElementById('p_fluid')?.value    || '',
        bg:       document.getElementById('p_bg')?.value       || '',
        ending:   document.getElementById('p_ending')?.value   || '',
        hands:    document.getElementById('p_hands')?.value    || '',
        surface:  document.getElementById('p_surface')?.value  || '',
        duration: document.getElementById('p_duration')?.value || '12',
        desc:     document.getElementById('p_desc').value.trim(),
      };
    },
    buildPrompt(p) {
      if (p.template === 'asmr') {
        const systemPrompt = `You are an ASMR overhead unboxing prompt specialist for Keling AI (可灵).
Generate a ${p.duration}-second vertical overhead ASMR unboxing prompt. No face, no voiceover — only hands and satisfying sounds.

Setup:
- Camera: Overhead top-down (90°), static locked-off
- Surface: ${p.surface}
- Hands: ${p.hands}, cozy oversized sweater sleeves

3-Scene structure:
Scene 1 (0–30%): Sealed box centered → fingers tap lid 3× (hollow thud) → both hands lift lid → inner packaging revealed
Scene 2 (30–60%): Peel/break seal (crisp sound) → pull tissue apart → reveal product → one hand lifts product gently → slow rotation
Scene 3 (60–100%): Product placed upright → reach for accessories → each tapped/slid into position → hands withdraw → HOLD BEAUTY SHOT 1.5–2s

Sound design: cardboard tap (×3) → lid lift (friction) → seal peel (crisp pop) → tissue (soft rustle) → product from insert (foam release) → final silence hold.

Output ONLY the Final Master Prompt in a single block:
[DURATION]-second vertical (9:16) satisfying ASMR unboxing of "[PRODUCT NAME]"
Overhead top-down camera. Only hands visible — [hand description]. [Lighting]. Slow, deliberate ASMR-style movements.
Scene 1 — [Box + Open (0–Xs)]: [description with sounds]
Scene 2 — [Reveal (X–Ys)]: [description with sounds]
Scene 3 — [Display (Y–END)]: [description with sounds, beauty shot hold]
Overall style: Cozy ASMR for Xiaohongshu/TikTok. Top-down, no face. Every sound crisp and amplified. No music. Vertical 9:16.`;
        const userContent = `Analyze this product/packaging image and generate the ASMR unboxing prompt.${p.desc ? '\nExtra product info: ' + p.desc : ''}\nIdentify: box type, colors, seal type, inner packaging, product details, any extras.`;
        return { systemPrompt, userContent };
      } else {
        const fluidDesc = FLUID_PROFILES[p.fluid] || p.fluid;
        const systemPrompt = `You are a cinematic liquid product ad prompt specialist for Keling AI (可灵).
Generate a 6–12 second single-arc cinematic product ad prompt featuring material transformation that culminates in a hero product reveal.

Settings:
- Fluid material: ${fluidDesc}
- Background: ${p.bg}
- Ending: ${p.ending}

3-Phase cinematic arc:
Phase 1 — Fluid Atmosphere (0–35%): ${fluidDesc} flows in mid-air (anti-gravity). Pure material beauty — no product yet.
Phase 2 — Transformation + Pour (35–70%): Fluid meets product. Pour/wrap/crystallize transformation. Dynamic camera: extreme macro tracking + aggressive 360° orbit + whip pans. Speed ramping: slow-motion fluid → fast product reveal.
Phase 3 — Hero Reveal + Packshot (70–100%): Product complete, fluid settles. ${p.ending}. Smooth deceleration to held frame.

Output ONLY the Final Master Prompt in one paragraph:
High-energy cinematic product commercial. [FLUID — flow and physics]. [Transformation — fluid-product interaction]. [Surface effect]. Dynamic camera: [macro tracking], [360-orbit], [whip pan]. Speed ramping: [slow-mo] → [fast reveal]. [Background] studio with [lens flare/caustic] details. [ENDING]. High-end 3D simulation, 8K, hyper-realistic.`;
        const userContent = `Analyze this product image and generate the cinematic liquid ad prompt.${p.desc ? '\nExtra product info: ' + p.desc : ''}\nExtract: product category, primary color, surface finish, key logo/shape.`;
        return { systemPrompt, userContent };
      }
    },
  },
};

// ════════════════════════════════════════════════════════════════
//  LANGS — 多语言翻译字典
// ════════════════════════════════════════════════════════════════
const LANGS = {
  zh: {
    flag:'🇨🇳', name:'中文',
    sceneLabel:'场景', apiConfigTitle:'⚙ API 配置',
    providerLabel:'模型厂商', apiKeyLabel:'API Key', modelIdLabel:'模型 ID',
    saveBtn:'保存', apiSaved:'API 配置已保存 ✓', apiSaveErr:'请填写 API Key',
    uploadText:'点击上传产品图片', generateBtn:'✨ 生成视频提示词',
    resultLabel:'生成的提示词', copyBtn:'复制', copied:'已复制 ✓',
    injectBtn:'填入可灵 ↗', footerLink:'打开可灵平台 ↗', changeBadge:'点击更换',
    generating:'正在生成提示词...', errorNoApi:'请先配置并保存 API Key',
    errorNoImage:'请先上传产品图片',
    injectOkBoth:'提示词+图片已填入 ✓', injectOkPrompt:'提示词已填入 ✓',
    injectFail:'填入失败，请手动复制',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 带货种草 — 服装·鞋包·穿搭'},
      {v:'beauty',t:'💄 美妆生活 — 护肤·美妆·好物'},
      {v:'sports',t:'🏃 运动户外 — 运动装备·户外测评'},
      {v:'creative',t:'✨ 高端创意 — 电影级广告·ASMR开箱'},
    ],
    scenes: {
      ecommerce: {
        title:'带货种草助手', subtitle:'服装 · 鞋包 · 穿搭',
        paramsTitle:'视频参数', labelTemplate:'视频模板', labelPlatform:'目标平台',
        labelVibe:'造型气场', labelLangParam:'对白语言', labelDesc:'产品说明',
        descPlaceholder:'可选：材质、目标人群、核心卖点...',
        templateOpts:[{v:'ecommerce',t:'带货大片风'},{v:'tryon',t:'穿搭试穿风'}],
        platformOpts:[{v:'抖音',t:'抖音'},{v:'快手',t:'快手'},{v:'小红书',t:'小红书'},{v:'淘宝直播',t:'淘宝直播'}],
        vibeOpts:[{v:'冷感/editorial',t:'冷感 Editorial'},{v:'自信/street style',t:'自信 Street'},{v:'甜酷/Y2K',t:'甜酷 Y2K'},{v:'随性/off-duty',t:'随性 Off-duty'}],
        langParamOpts:[{v:'无对白/纯视觉',t:'无对白'},{v:'中文',t:'中文'},{v:'英文',t:'英文'}],
      },
      beauty: {
        title:'美妆生活助手', subtitle:'护肤 · 美妆 · 好物',
        paramsTitle:'视频参数', labelTemplate:'视频模板', labelSelling:'核心卖点',
        labelAudience:'目标人群', labelLangParam:'口播语言', labelPresenter:'博主风格', labelDesc:'产品补充',
        sellingPlaceholder:'如：7重玻尿酸、持妆12h...', audiencePlaceholder:'如：油皮、25-35岁...',
        descPlaceholder:'可选：品牌、成分、使用感受...',
        templateOpts:[{v:'ugc',t:'UGC博主风（零广告感）'},{v:'indoor',t:'室内好物测评（iPhone自拍）'}],
        langParamOpts:[{v:'中文口播',t:'中文口播'},{v:'英文UGC',t:'英文 UGC'},{v:'中英双语',t:'中英双语'}],
        presenterOpts:[{v:'女生/可爱/活泼',t:'女生·可爱活泼'},{v:'女生/酷感/冷静',t:'女生·酷感冷静'},{v:'男生/随性',t:'男生·随性'}],
      },
      sports: {
        title:'运动户外助手', subtitle:'运动装备 · 户外测评',
        paramsTitle:'视频参数', labelSport:'运动类型', labelAthlete:'运动员风格',
        labelAction:'动作强度', labelLangParam:'对话语言', labelOutfit:'服装颜色', labelDesc:'产品补充',
        descPlaceholder:'型号、颜色、核心卖点等...',
        sportOpts:[{v:'tennis',t:'网球'},{v:'running',t:'跑步'},{v:'basketball',t:'篮球'},{v:'gym',t:'健身'},{v:'cycling',t:'骑行'},{v:'hiking',t:'登山徒步'},{v:'other',t:'其他'}],
        athleteOpts:[{v:'年轻女性/活力系',t:'女生·活力系'},{v:'年轻女性/精致系',t:'女生·精致系'},{v:'年轻男性/街头系',t:'男生·街头系'},{v:'年轻男性/专业系',t:'男生·专业系'}],
        actionOpts:[{v:'轻微练习/演示',t:'轻微演示'},{v:'完整动作/比赛强度',t:'完整动作'},{v:'仅展示不实际运动',t:'纯展示'}],
        langParamOpts:[{v:'中文口播',t:'中文'},{v:'英文',t:'英文'},{v:'中英混搭',t:'中英混搭'}],
        outfitOpts:[{v:'跟随产品撞色',t:'产品撞色'},{v:'产品同色系协调',t:'产品同色系'}],
      },
      creative: {
        title:'高端创意助手', subtitle:'电影级广告 · ASMR开箱',
        paramsTitle:'视频模板', labelTemplateType:'创意类型', labelFluid:'液体材质',
        labelBg:'背景色调', labelEnding:'结尾风格', labelHands:'手部风格',
        labelSurface:'桌面材质', labelDuration:'视频时长', labelDesc:'产品补充',
        descPlaceholder:'品牌、颜色、材质、特殊细节...',
        templateTypeOpts:[{v:'cinematic',t:'电影液态广告'},{v:'asmr',t:'ASMR俯拍开箱'}],
        fluidOpts:[{v:'液态金属/铬合金',t:'液态铬金属'},{v:'液态金',t:'液态金'},{v:'彩色荧光液体',t:'荧光液体'},{v:'水',t:'纯净水'},{v:'熔岩/熔融金属',t:'熔岩'},{v:'液态黑曜石',t:'液态黑曜石'}],
        bgOpts:[{v:'与产品对比色',t:'产品对比色'},{v:'产品同色系',t:'产品同色系'},{v:'纯黑/暗色系',t:'纯黑（高级感）'},{v:'纯白/明亮',t:'纯白（极简）'}],
        endingOpts:[{v:'产品包装镜 packshot',t:'包装收尾'},{v:'产品旋转英雄镜',t:'英雄旋转镜'},{v:'黑底居中 logo 镜',t:'Logo收尾'}],
        handsOpts:[{v:'素颜自然指甲/短指甲',t:'自然短指甲'},{v:'精致美甲',t:'精致美甲'},{v:'男生手型',t:'男生手型'}],
        surfaceOpts:[{v:'浅色木桌',t:'浅色木桌'},{v:'大理石纹',t:'大理石'},{v:'纯白亚克力',t:'白色亚克力'},{v:'深色木纹',t:'深色木纹'}],
        durationOpts:[{v:'10',t:'10秒'},{v:'12',t:'12秒'},{v:'15',t:'15秒'}],
      },
    },
  },

  en: {
    flag:'🇺🇸', name:'English',
    sceneLabel:'Scene', apiConfigTitle:'⚙ API Config',
    providerLabel:'Provider', apiKeyLabel:'API Key', modelIdLabel:'Model ID',
    saveBtn:'Save', apiSaved:'API config saved ✓', apiSaveErr:'Please enter your API Key',
    uploadText:'Click to upload product image', generateBtn:'✨ Generate Prompt',
    resultLabel:'Generated Prompt', copyBtn:'Copy', copied:'Copied ✓',
    injectBtn:'Fill Kling ↗', footerLink:'Open Kling ↗', changeBadge:'Click to change',
    generating:'Generating...', errorNoApi:'Please configure and save your API Key first',
    errorNoImage:'Please upload a product image first',
    injectOkBoth:'Prompt+image filled ✓', injectOkPrompt:'Prompt filled ✓',
    injectFail:'Fill failed, please copy manually',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 E-Commerce — Fashion · Bags · Outfits'},
      {v:'beauty',t:'💄 Beauty & Lifestyle — Skincare · Makeup · Goods'},
      {v:'sports',t:'🏃 Sports & Outdoor — Gear · Reviews'},
      {v:'creative',t:'✨ Creative Studio — Cinematic Ads · ASMR'},
    ],
    scenes: {
      ecommerce: {
        title:'E-Commerce Assistant', subtitle:'Fashion · Bags · Outfits',
        paramsTitle:'Video Parameters', labelTemplate:'Template', labelPlatform:'Platform',
        labelVibe:'Style Vibe', labelLangParam:'Dialogue', labelDesc:'Product Info',
        descPlaceholder:'Optional: material, target audience, key features...',
        templateOpts:[{v:'ecommerce',t:'Commercial Style'},{v:'tryon',t:'Try-On Style (UGC)'}],
        platformOpts:[{v:'抖音',t:'TikTok / 抖音'},{v:'快手',t:'Kuaishou'},{v:'小红书',t:'Xiaohongshu'},{v:'淘宝直播',t:'Taobao Live'}],
        vibeOpts:[{v:'冷感/editorial',t:'Cool Editorial'},{v:'自信/street style',t:'Street Style'},{v:'甜酷/Y2K',t:'Sweet Y2K'},{v:'随性/off-duty',t:'Off-Duty Casual'}],
        langParamOpts:[{v:'无对白/纯视觉',t:'No Dialogue'},{v:'中文',t:'Chinese'},{v:'英文',t:'English'}],
      },
      beauty: {
        title:'Beauty & Lifestyle', subtitle:'Skincare · Makeup · Goods',
        paramsTitle:'Video Parameters', labelTemplate:'Template', labelSelling:'Key Selling Point',
        labelAudience:'Target Audience', labelLangParam:'Voiceover Language', labelPresenter:'Presenter Style', labelDesc:'Extra Info',
        sellingPlaceholder:'e.g. 7-layer hyaluronic, 12h hold...', audiencePlaceholder:'e.g. oily skin, 25-35...',
        descPlaceholder:'Optional: brand, ingredients, feel...',
        templateOpts:[{v:'ugc',t:'UGC Blogger Style'},{v:'indoor',t:'Indoor Review (iPhone)'}],
        langParamOpts:[{v:'中文口播',t:'Chinese VO'},{v:'英文UGC',t:'English UGC'},{v:'中英双语',t:'Bilingual'}],
        presenterOpts:[{v:'女生/可爱/活泼',t:'Girl · Cute & Lively'},{v:'女生/酷感/冷静',t:'Girl · Cool & Calm'},{v:'男生/随性',t:'Guy · Casual'}],
      },
      sports: {
        title:'Sports & Outdoor', subtitle:'Sports Gear · Outdoor Reviews',
        paramsTitle:'Video Parameters', labelSport:'Sport Type', labelAthlete:'Athlete Style',
        labelAction:'Action Intensity', labelLangParam:'Dialogue', labelOutfit:'Outfit Color', labelDesc:'Product Info',
        descPlaceholder:'Model, color, key features...',
        sportOpts:[{v:'tennis',t:'Tennis'},{v:'running',t:'Running'},{v:'basketball',t:'Basketball'},{v:'gym',t:'Gym'},{v:'cycling',t:'Cycling'},{v:'hiking',t:'Hiking'},{v:'other',t:'Other'}],
        athleteOpts:[{v:'年轻女性/活力系',t:'Young Woman · Energetic'},{v:'年轻女性/精致系',t:'Young Woman · Polished'},{v:'年轻男性/街头系',t:'Young Man · Street'},{v:'年轻男性/专业系',t:'Young Man · Pro'}],
        actionOpts:[{v:'轻微练习/演示',t:'Light Demo'},{v:'完整动作/比赛强度',t:'Full Action'},{v:'仅展示不实际运动',t:'Display Only'}],
        langParamOpts:[{v:'中文口播',t:'Chinese'},{v:'英文',t:'English'},{v:'中英混搭',t:'Mixed'}],
        outfitOpts:[{v:'跟随产品撞色',t:'Color Contrast'},{v:'产品同色系协调',t:'Tonal Match'}],
      },
      creative: {
        title:'Creative Studio', subtitle:'Cinematic Ads · ASMR Unboxing',
        paramsTitle:'Video Template', labelTemplateType:'Type', labelFluid:'Fluid Material',
        labelBg:'Background', labelEnding:'Ending Style', labelHands:'Hand Style',
        labelSurface:'Surface', labelDuration:'Duration', labelDesc:'Product Info',
        descPlaceholder:'Brand, color, material, special details...',
        templateTypeOpts:[{v:'cinematic',t:'Cinematic Liquid Ad'},{v:'asmr',t:'ASMR Overhead Unboxing'}],
        fluidOpts:[{v:'液态金属/铬合金',t:'Liquid Chrome'},{v:'液态金',t:'Liquid Gold'},{v:'彩色荧光液体',t:'Neon Liquid'},{v:'水',t:'Pure Water'},{v:'熔岩/熔融金属',t:'Molten Lava'},{v:'液态黑曜石',t:'Liquid Obsidian'}],
        bgOpts:[{v:'与产品对比色',t:'Contrast Color'},{v:'产品同色系',t:'Tonal Match'},{v:'纯黑/暗色系',t:'Pure Black (Luxury)'},{v:'纯白/明亮',t:'Pure White (Minimal)'}],
        endingOpts:[{v:'产品包装镜 packshot',t:'Packshot'},{v:'产品旋转英雄镜',t:'Hero Rotation'},{v:'黑底居中 logo 镜',t:'Logo on Black'}],
        handsOpts:[{v:'素颜自然指甲/短指甲',t:'Natural Nails'},{v:'精致美甲',t:'Manicured'},{v:'男生手型',t:'Male Hands'}],
        surfaceOpts:[{v:'浅色木桌',t:'Light Wood'},{v:'大理石纹',t:'Marble'},{v:'纯白亚克力',t:'White Acrylic'},{v:'深色木纹',t:'Dark Wood'}],
        durationOpts:[{v:'10',t:'10s'},{v:'12',t:'12s'},{v:'15',t:'15s'}],
      },
    },
  },

  id: {
    flag:'🇮🇩', name:'Indonesia',
    sceneLabel:'Adegan', apiConfigTitle:'⚙ Konfigurasi API',
    providerLabel:'Penyedia', apiKeyLabel:'API Key', modelIdLabel:'Model ID',
    saveBtn:'Simpan', apiSaved:'Konfigurasi API tersimpan ✓', apiSaveErr:'Masukkan API Key Anda',
    uploadText:'Klik untuk unggah gambar produk', generateBtn:'✨ Buat Prompt Video',
    resultLabel:'Prompt Dibuat', copyBtn:'Salin', copied:'Tersalin ✓',
    injectBtn:'Isi Kling ↗', footerLink:'Buka Kling ↗', changeBadge:'Klik untuk ganti',
    generating:'Sedang membuat...', errorNoApi:'Harap konfigurasi dan simpan API Key terlebih dahulu',
    errorNoImage:'Harap unggah gambar produk terlebih dahulu',
    injectOkBoth:'Prompt+gambar terisi ✓', injectOkPrompt:'Prompt terisi ✓',
    injectFail:'Gagal mengisi, salin manual',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 E-Commerce — Fashion · Tas · Outfit'},
      {v:'beauty',t:'💄 Kecantikan — Skincare · Makeup · Produk'},
      {v:'sports',t:'🏃 Olahraga — Peralatan · Ulasan'},
      {v:'creative',t:'✨ Kreatif — Iklan Sinematik · ASMR'},
    ],
    scenes: {
      ecommerce: {
        title:'Asisten Jualan', subtitle:'Fashion · Tas · Outfit',
        paramsTitle:'Parameter Video', labelTemplate:'Template', labelPlatform:'Platform',
        labelVibe:'Gaya', labelLangParam:'Dialog', labelDesc:'Info Produk',
        descPlaceholder:'Opsional: material, target, fitur utama...',
        templateOpts:[{v:'ecommerce',t:'Gaya Komersial'},{v:'tryon',t:'Gaya Try-On (UGC)'}],
        platformOpts:[{v:'抖音',t:'TikTok'},{v:'快手',t:'Kuaishou'},{v:'小红书',t:'Xiaohongshu'},{v:'淘宝直播',t:'Taobao Live'}],
        vibeOpts:[{v:'冷感/editorial',t:'Editorial Dingin'},{v:'自信/street style',t:'Street Style'},{v:'甜酷/Y2K',t:'Manis Y2K'},{v:'随性/off-duty',t:'Santai Off-Duty'}],
        langParamOpts:[{v:'无对白/纯视觉',t:'Tanpa Dialog'},{v:'中文',t:'Mandarin'},{v:'英文',t:'Inggris'}],
      },
      beauty: {
        title:'Asisten Kecantikan', subtitle:'Skincare · Makeup · Produk',
        paramsTitle:'Parameter Video', labelTemplate:'Template', labelSelling:'Keunggulan Produk',
        labelAudience:'Target Audiens', labelLangParam:'Bahasa VO', labelPresenter:'Gaya Presenter', labelDesc:'Info Tambahan',
        sellingPlaceholder:'mis. hyaluronic 7 lapis, tahan 12j...', audiencePlaceholder:'mis. kulit berminyak, 25-35th...',
        descPlaceholder:'Opsional: merek, bahan, kesan pakai...',
        templateOpts:[{v:'ugc',t:'Gaya UGC Blogger'},{v:'indoor',t:'Review Indoor (iPhone)'}],
        langParamOpts:[{v:'中文口播',t:'Narasi Mandarin'},{v:'英文UGC',t:'UGC Inggris'},{v:'中英双语',t:'Bilingual'}],
        presenterOpts:[{v:'女生/可爱/活泼',t:'Perempuan · Lucu & Ceria'},{v:'女生/酷感/冷静',t:'Perempuan · Keren & Tenang'},{v:'男生/随性',t:'Pria · Santai'}],
      },
      sports: {
        title:'Olahraga & Outdoor', subtitle:'Peralatan Olahraga · Ulasan Outdoor',
        paramsTitle:'Parameter Video', labelSport:'Jenis Olahraga', labelAthlete:'Gaya Atlet',
        labelAction:'Intensitas Aksi', labelLangParam:'Dialog', labelOutfit:'Warna Outfit', labelDesc:'Info Produk',
        descPlaceholder:'Model, warna, fitur utama...',
        sportOpts:[{v:'tennis',t:'Tenis'},{v:'running',t:'Lari'},{v:'basketball',t:'Basket'},{v:'gym',t:'Gym'},{v:'cycling',t:'Bersepeda'},{v:'hiking',t:'Hiking'},{v:'other',t:'Lainnya'}],
        athleteOpts:[{v:'年轻女性/活力系',t:'Perempuan · Energik'},{v:'年轻女性/精致系',t:'Perempuan · Elegan'},{v:'年轻男性/街头系',t:'Pria · Street'},{v:'年轻男性/专业系',t:'Pria · Profesional'}],
        actionOpts:[{v:'轻微练习/演示',t:'Demo Ringan'},{v:'完整动作/比赛强度',t:'Aksi Penuh'},{v:'仅展示不实际运动',t:'Display Saja'}],
        langParamOpts:[{v:'中文口播',t:'Mandarin'},{v:'英文',t:'Inggris'},{v:'中英混搭',t:'Campuran'}],
        outfitOpts:[{v:'跟随产品撞色',t:'Kontras Warna'},{v:'产品同色系协调',t:'Warna Senada'}],
      },
      creative: {
        title:'Studio Kreatif', subtitle:'Iklan Sinematik · ASMR Unboxing',
        paramsTitle:'Template Video', labelTemplateType:'Jenis', labelFluid:'Material Cairan',
        labelBg:'Latar Belakang', labelEnding:'Gaya Ending', labelHands:'Gaya Tangan',
        labelSurface:'Permukaan', labelDuration:'Durasi', labelDesc:'Info Produk',
        descPlaceholder:'Merek, warna, material, detail khusus...',
        templateTypeOpts:[{v:'cinematic',t:'Iklan Cairan Sinematik'},{v:'asmr',t:'ASMR Overhead Unboxing'}],
        fluidOpts:[{v:'液态金属/铬合金',t:'Krom Cair'},{v:'液态金',t:'Emas Cair'},{v:'彩色荧光液体',t:'Cairan Neon'},{v:'水',t:'Air Murni'},{v:'熔岩/熔融金属',t:'Lava'},{v:'液态黑曜石',t:'Obsidian Cair'}],
        bgOpts:[{v:'与产品对比色',t:'Kontras Warna'},{v:'产品同色系',t:'Warna Senada'},{v:'纯黑/暗色系',t:'Hitam Murni'},{v:'纯白/明亮',t:'Putih Murni'}],
        endingOpts:[{v:'产品包装镜 packshot',t:'Packshot'},{v:'产品旋转英雄镜',t:'Rotasi Hero'},{v:'黑底居中 logo 镜',t:'Logo di Hitam'}],
        handsOpts:[{v:'素颜自然指甲/短指甲',t:'Kuku Alami'},{v:'精致美甲',t:'Manikur'},{v:'男生手型',t:'Tangan Pria'}],
        surfaceOpts:[{v:'浅色木桌',t:'Kayu Terang'},{v:'大理石纹',t:'Marmer'},{v:'纯白亚克力',t:'Akrilik Putih'},{v:'深色木纹',t:'Kayu Gelap'}],
        durationOpts:[{v:'10',t:'10 dtk'},{v:'12',t:'12 dtk'},{v:'15',t:'15 dtk'}],
      },
    },
  },

  ja: {
    flag:'🇯🇵', name:'日本語',
    sceneLabel:'シーン', apiConfigTitle:'⚙ API設定',
    providerLabel:'提供者', apiKeyLabel:'API Key', modelIdLabel:'モデルID',
    saveBtn:'保存', apiSaved:'API設定を保存しました ✓', apiSaveErr:'API Keyを入力してください',
    uploadText:'商品画像をアップロード', generateBtn:'✨ プロンプト生成',
    resultLabel:'生成されたプロンプト', copyBtn:'コピー', copied:'コピー済み ✓',
    injectBtn:'Klingに入力 ↗', footerLink:'Klingを開く ↗', changeBadge:'クリックで変更',
    generating:'生成中...', errorNoApi:'まずAPI Keyを設定して保存してください',
    errorNoImage:'商品画像をアップロードしてください',
    injectOkBoth:'プロンプト+画像入力済み ✓', injectOkPrompt:'プロンプト入力済み ✓',
    injectFail:'入力失敗、手動でコピーしてください',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 EC販売 — ファッション・バッグ・コーデ'},
      {v:'beauty',t:'💄 美容・生活 — スキンケア・メイク'},
      {v:'sports',t:'🏃 スポーツ — ギア・アウトドアレビュー'},
      {v:'creative',t:'✨ クリエイティブ — 映画広告・ASMR'},
    ],
    scenes: {
      ecommerce: {
        title:'販売促進アシスタント', subtitle:'ファッション・バッグ・コーデ',
        paramsTitle:'動画パラメータ', labelTemplate:'テンプレート', labelPlatform:'プラットフォーム',
        labelVibe:'スタイル', labelLangParam:'言語', labelDesc:'商品情報',
        descPlaceholder:'オプション：素材、ターゲット、特徴...',
        templateOpts:[{v:'ecommerce',t:'商業スタイル'},{v:'tryon',t:'試着スタイル (UGC)'}],
        platformOpts:[{v:'抖音',t:'TikTok'},{v:'快手',t:'快手'},{v:'小红书',t:'小紅書'},{v:'淘宝直播',t:'タオバオライブ'}],
        vibeOpts:[{v:'冷感/editorial',t:'クール Editorial'},{v:'自信/street style',t:'ストリートスタイル'},{v:'甜酷/Y2K',t:'スイート Y2K'},{v:'随性/off-duty',t:'オフデューティ'}],
        langParamOpts:[{v:'无对白/纯视觉',t:'セリフなし'},{v:'中文',t:'中国語'},{v:'英文',t:'英語'}],
      },
      beauty: {
        title:'美容・ライフスタイル', subtitle:'スキンケア・メイク・アイテム',
        paramsTitle:'動画パラメータ', labelTemplate:'テンプレート', labelSelling:'セールスポイント',
        labelAudience:'ターゲット', labelLangParam:'言語', labelPresenter:'プレゼンタースタイル', labelDesc:'補足情報',
        sellingPlaceholder:'例：7重ヒアルロン酸、12時間持続...', audiencePlaceholder:'例：脂性肌、25-35歳...',
        descPlaceholder:'オプション：ブランド、成分、使用感...',
        templateOpts:[{v:'ugc',t:'UGCブロガースタイル'},{v:'indoor',t:'室内レビュー (iPhone)'}],
        langParamOpts:[{v:'中文口播',t:'中国語VO'},{v:'英文UGC',t:'英語UGC'},{v:'中英双语',t:'バイリンガル'}],
        presenterOpts:[{v:'女生/可爱/活泼',t:'女性·可愛い&元気'},{v:'女生/酷感/冷静',t:'女性·クール&落ち着き'},{v:'男生/随性',t:'男性·カジュアル'}],
      },
      sports: {
        title:'スポーツ&アウトドア', subtitle:'スポーツギア・アウトドアレビュー',
        paramsTitle:'動画パラメータ', labelSport:'スポーツ種目', labelAthlete:'アスリートスタイル',
        labelAction:'アクション強度', labelLangParam:'言語', labelOutfit:'ウェアの色', labelDesc:'商品情報',
        descPlaceholder:'モデル名、色、特徴...',
        sportOpts:[{v:'tennis',t:'テニス'},{v:'running',t:'ランニング'},{v:'basketball',t:'バスケ'},{v:'gym',t:'ジム'},{v:'cycling',t:'サイクリング'},{v:'hiking',t:'ハイキング'},{v:'other',t:'その他'}],
        athleteOpts:[{v:'年轻女性/活力系',t:'若い女性·元気'},{v:'年轻女性/精致系',t:'若い女性·洗練'},{v:'年轻男性/街头系',t:'若い男性·ストリート'},{v:'年轻男性/专业系',t:'若い男性·プロ'}],
        actionOpts:[{v:'轻微练习/演示',t:'軽いデモ'},{v:'完整动作/比赛强度',t:'フルアクション'},{v:'仅展示不实际运动',t:'展示のみ'}],
        langParamOpts:[{v:'中文口播',t:'中国語'},{v:'英文',t:'英語'},{v:'中英混搭',t:'ミックス'}],
        outfitOpts:[{v:'跟随产品撞色',t:'カラーコントラスト'},{v:'产品同色系协调',t:'トーナルマッチ'}],
      },
      creative: {
        title:'クリエイティブスタジオ', subtitle:'映画級広告・ASMR開封',
        paramsTitle:'動画テンプレート', labelTemplateType:'タイプ', labelFluid:'流体素材',
        labelBg:'背景', labelEnding:'エンディング', labelHands:'手のスタイル',
        labelSurface:'テーブル素材', labelDuration:'長さ', labelDesc:'商品情報',
        descPlaceholder:'ブランド、色、素材、特別なディテール...',
        templateTypeOpts:[{v:'cinematic',t:'シネマティック液体広告'},{v:'asmr',t:'ASMR開封動画'}],
        fluidOpts:[{v:'液态金属/铬合金',t:'液体クロム'},{v:'液态金',t:'液体ゴールド'},{v:'彩色荧光液体',t:'ネオン液体'},{v:'水',t:'純水'},{v:'熔岩/熔融金属',t:'溶岩'},{v:'液态黑曜石',t:'液体黒曜石'}],
        bgOpts:[{v:'与产品对比色',t:'コントラスト'},{v:'产品同色系',t:'トーナル'},{v:'纯黑/暗色系',t:'純黒（高級）'},{v:'纯白/明亮',t:'純白（ミニマル）'}],
        endingOpts:[{v:'产品包装镜 packshot',t:'パックショット'},{v:'产品旋转英雄镜',t:'ヒーローロテーション'},{v:'黑底居中 logo 镜',t:'黒バックロゴ'}],
        handsOpts:[{v:'素颜自然指甲/短指甲',t:'自然な短い爪'},{v:'精致美甲',t:'マニキュア'},{v:'男生手型',t:'男性の手'}],
        surfaceOpts:[{v:'浅色木桌',t:'ライトウッド'},{v:'大理石纹',t:'大理石'},{v:'纯白亚克力',t:'白アクリル'},{v:'深色木纹',t:'ダークウッド'}],
        durationOpts:[{v:'10',t:'10秒'},{v:'12',t:'12秒'},{v:'15',t:'15秒'}],
      },
    },
  },

  ko: {
    flag:'🇰🇷', name:'한국어',
    sceneLabel:'장면', apiConfigTitle:'⚙ API 설정',
    providerLabel:'제공자', apiKeyLabel:'API Key', modelIdLabel:'모델 ID',
    saveBtn:'저장', apiSaved:'API 설정이 저장되었습니다 ✓', apiSaveErr:'API Key를 입력하세요',
    uploadText:'제품 이미지를 업로드하세요', generateBtn:'✨ 프롬프트 생성',
    resultLabel:'생성된 프롬프트', copyBtn:'복사', copied:'복사됨 ✓',
    injectBtn:'Kling에 입력 ↗', footerLink:'Kling 열기 ↗', changeBadge:'클릭하여 변경',
    generating:'생성 중...', errorNoApi:'먼저 API Key를 설정하고 저장하세요',
    errorNoImage:'제품 이미지를 먼저 업로드하세요',
    injectOkBoth:'프롬프트+이미지 입력됨 ✓', injectOkPrompt:'프롬프트 입력됨 ✓',
    injectFail:'입력 실패, 수동으로 복사하세요',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 이커머스 — 패션·가방·코디'},
      {v:'beauty',t:'💄 뷰티·라이프 — 스킨케어·메이크업'},
      {v:'sports',t:'🏃 스포츠 — 장비·아웃도어 리뷰'},
      {v:'creative',t:'✨ 크리에이티브 — 시네마틱·ASMR'},
    ],
    scenes: {
      ecommerce: {
        title:'이커머스 어시스턴트', subtitle:'패션 · 가방 · 코디',
        paramsTitle:'비디오 파라미터', labelTemplate:'템플릿', labelPlatform:'플랫폼',
        labelVibe:'스타일', labelLangParam:'언어', labelDesc:'제품 정보',
        descPlaceholder:'선택사항: 소재, 타겟, 특징...',
        templateOpts:[{v:'ecommerce',t:'상업적 스타일'},{v:'tryon',t:'트라이온 스타일 (UGC)'}],
        platformOpts:[{v:'抖音',t:'TikTok'},{v:'快手',t:'콰이쇼우'},{v:'小红书',t:'샤오홍수'},{v:'淘宝直播',t:'타오바오'}],
        vibeOpts:[{v:'冷感/editorial',t:'쿨 에디토리얼'},{v:'自信/street style',t:'스트리트'},{v:'甜酷/Y2K',t:'스위트 Y2K'},{v:'随性/off-duty',t:'오프듀티'}],
        langParamOpts:[{v:'无对白/纯视觉',t:'대사 없음'},{v:'中文',t:'중국어'},{v:'英文',t:'영어'}],
      },
      beauty: {
        title:'뷰티 & 라이프스타일', subtitle:'스킨케어 · 메이크업 · 제품',
        paramsTitle:'비디오 파라미터', labelTemplate:'템플릿', labelSelling:'핵심 세일즈 포인트',
        labelAudience:'타겟 오디언스', labelLangParam:'언어', labelPresenter:'프레젠터 스타일', labelDesc:'추가 정보',
        sellingPlaceholder:'예: 7중 히알루론산, 12시간 지속...', audiencePlaceholder:'예: 지성 피부, 25-35세...',
        descPlaceholder:'선택사항: 브랜드, 성분, 사용감...',
        templateOpts:[{v:'ugc',t:'UGC 블로거 스타일'},{v:'indoor',t:'실내 리뷰 (iPhone)'}],
        langParamOpts:[{v:'中文口播',t:'중국어 VO'},{v:'英文UGC',t:'영어 UGC'},{v:'中英双语',t:'바이링구얼'}],
        presenterOpts:[{v:'女生/可爱/活泼',t:'여성·귀엽고 활발'},{v:'女生/酷感/冷静',t:'여성·쿨하고 차분'},{v:'男生/随性',t:'남성·캐주얼'}],
      },
      sports: {
        title:'스포츠 & 아웃도어', subtitle:'스포츠 장비 · 아웃도어 리뷰',
        paramsTitle:'비디오 파라미터', labelSport:'스포츠 종류', labelAthlete:'선수 스타일',
        labelAction:'액션 강도', labelLangParam:'언어', labelOutfit:'의상 색상', labelDesc:'제품 정보',
        descPlaceholder:'모델명, 색상, 주요 특징...',
        sportOpts:[{v:'tennis',t:'테니스'},{v:'running',t:'달리기'},{v:'basketball',t:'농구'},{v:'gym',t:'헬스'},{v:'cycling',t:'사이클링'},{v:'hiking',t:'하이킹'},{v:'other',t:'기타'}],
        athleteOpts:[{v:'年轻女性/活力系',t:'젊은 여성·활기찬'},{v:'年轻女性/精致系',t:'젊은 여성·세련된'},{v:'年轻男性/街头系',t:'젊은 남성·스트리트'},{v:'年轻男性/专业系',t:'젊은 남성·프로'}],
        actionOpts:[{v:'轻微练习/演示',t:'가벼운 데모'},{v:'完整动作/比赛强度',t:'풀 액션'},{v:'仅展示不实际运动',t:'디스플레이만'}],
        langParamOpts:[{v:'中文口播',t:'중국어'},{v:'英文',t:'영어'},{v:'中英混搭',t:'혼합'}],
        outfitOpts:[{v:'跟随产品撞色',t:'색상 대비'},{v:'产品同色系协调',t:'톤 매치'}],
      },
      creative: {
        title:'크리에이티브 스튜디오', subtitle:'영화급 광고 · ASMR 언박싱',
        paramsTitle:'비디오 템플릿', labelTemplateType:'유형', labelFluid:'유체 소재',
        labelBg:'배경', labelEnding:'엔딩 스타일', labelHands:'손 스타일',
        labelSurface:'테이블 표면', labelDuration:'길이', labelDesc:'제품 정보',
        descPlaceholder:'브랜드명, 색상, 소재, 특별한 세부사항...',
        templateTypeOpts:[{v:'cinematic',t:'시네마틱 액체 광고'},{v:'asmr',t:'ASMR 오버헤드 언박싱'}],
        fluidOpts:[{v:'液态金属/铬合金',t:'액체 크롬'},{v:'液态金',t:'액체 골드'},{v:'彩色荧光液体',t:'네온 액체'},{v:'水',t:'순수 물'},{v:'熔岩/熔融金属',t:'용암'},{v:'液态黑曜石',t:'액체 흑요석'}],
        bgOpts:[{v:'与产品对比色',t:'대비 색상'},{v:'产品同色系',t:'동일 색조'},{v:'纯黑/暗色系',t:'순수 검정'},{v:'纯白/明亮',t:'순수 흰색'}],
        endingOpts:[{v:'产品包装镜 packshot',t:'팩샷'},{v:'产品旋转英雄镜',t:'히어로 로테이션'},{v:'黑底居中 logo 镜',t:'로고 on 블랙'}],
        handsOpts:[{v:'素颜自然指甲/短指甲',t:'자연스러운 손톱'},{v:'精致美甲',t:'매니큐어'},{v:'男生手型',t:'남성 손'}],
        surfaceOpts:[{v:'浅色木桌',t:'밝은 나무'},{v:'大理石纹',t:'대리석'},{v:'纯白亚克力',t:'흰색 아크릴'},{v:'深色木纹',t:'어두운 나무'}],
        durationOpts:[{v:'10',t:'10초'},{v:'12',t:'12초'},{v:'15',t:'15초'}],
      },
    },
  },

  es: {
    flag:'🇪🇸', name:'Español',
    sceneLabel:'Escena', apiConfigTitle:'⚙ Configuración API',
    providerLabel:'Proveedor', apiKeyLabel:'API Key', modelIdLabel:'ID del modelo',
    saveBtn:'Guardar', apiSaved:'Configuración guardada ✓', apiSaveErr:'Ingresa tu API Key',
    uploadText:'Clic para subir imagen del producto', generateBtn:'✨ Generar prompt',
    resultLabel:'Prompt generado', copyBtn:'Copiar', copied:'Copiado ✓',
    injectBtn:'Rellenar Kling ↗', footerLink:'Abrir Kling ↗', changeBadge:'Clic para cambiar',
    generating:'Generando...', errorNoApi:'Primero configura y guarda tu API Key',
    errorNoImage:'Por favor sube una imagen del producto primero',
    injectOkBoth:'Prompt+imagen rellenados ✓', injectOkPrompt:'Prompt rellenado ✓',
    injectFail:'Error al rellenar, copia manualmente',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 E-Commerce — Moda · Bolsos · Outfits'},
      {v:'beauty',t:'💄 Belleza — Skincare · Maquillaje · Productos'},
      {v:'sports',t:'🏃 Deporte — Equipos · Reseñas'},
      {v:'creative',t:'✨ Creativo — Anuncios · ASMR'},
    ],
    scenes: {
      ecommerce:{title:'Asistente de Ventas',subtitle:'Moda · Bolsos · Outfits',paramsTitle:'Parámetros de video',labelTemplate:'Plantilla',labelPlatform:'Plataforma',labelVibe:'Estilo',labelLangParam:'Diálogo',labelDesc:'Info del producto',descPlaceholder:'Opcional: material, público, puntos clave...',templateOpts:[{v:'ecommerce',t:'Estilo comercial'},{v:'tryon',t:'Estilo try-on (UGC)'}],platformOpts:[{v:'抖音',t:'TikTok'},{v:'快手',t:'Kuaishou'},{v:'小红书',t:'Xiaohongshu'},{v:'淘宝直播',t:'Taobao Live'}],vibeOpts:[{v:'冷感/editorial',t:'Editorial frío'},{v:'自信/street style',t:'Street Style'},{v:'甜酷/Y2K',t:'Dulce Y2K'},{v:'随性/off-duty',t:'Off-duty'}],langParamOpts:[{v:'无对白/纯视觉',t:'Sin diálogo'},{v:'中文',t:'Chino'},{v:'英文',t:'Inglés'}]},
      beauty:{title:'Belleza y Estilo',subtitle:'Skincare · Maquillaje · Productos',paramsTitle:'Parámetros de video',labelTemplate:'Plantilla',labelSelling:'Punto de venta',labelAudience:'Público objetivo',labelLangParam:'Idioma VO',labelPresenter:'Estilo presentador',labelDesc:'Info adicional',sellingPlaceholder:'ej. hialurónico 7 capas, duración 12h...',audiencePlaceholder:'ej. piel grasa, 25-35 años...',descPlaceholder:'Opcional: marca, ingredientes...',templateOpts:[{v:'ugc',t:'Estilo UGC blogger'},{v:'indoor',t:'Reseña interior (iPhone)'}],langParamOpts:[{v:'中文口播',t:'Narración en chino'},{v:'英文UGC',t:'UGC en inglés'},{v:'中英双语',t:'Bilingüe'}],presenterOpts:[{v:'女生/可爱/活泼',t:'Chica · Linda & Animada'},{v:'女生/酷感/冷静',t:'Chica · Cool & Serena'},{v:'男生/随性',t:'Chico · Casual'}]},
      sports:{title:'Deporte & Outdoor',subtitle:'Equipos · Reseñas Outdoor',paramsTitle:'Parámetros de video',labelSport:'Deporte',labelAthlete:'Estilo atleta',labelAction:'Intensidad',labelLangParam:'Idioma',labelOutfit:'Color outfit',labelDesc:'Info producto',descPlaceholder:'Modelo, color, características...',sportOpts:[{v:'tennis',t:'Tenis'},{v:'running',t:'Carrera'},{v:'basketball',t:'Baloncesto'},{v:'gym',t:'Gym'},{v:'cycling',t:'Ciclismo'},{v:'hiking',t:'Senderismo'},{v:'other',t:'Otro'}],athleteOpts:[{v:'年轻女性/活力系',t:'Mujer joven · Energética'},{v:'年轻女性/精致系',t:'Mujer joven · Elegante'},{v:'年轻男性/街头系',t:'Hombre joven · Street'},{v:'年轻男性/专业系',t:'Hombre joven · Pro'}],actionOpts:[{v:'轻微练习/演示',t:'Demo ligero'},{v:'完整动作/比赛强度',t:'Acción completa'},{v:'仅展示不实际运动',t:'Solo exhibición'}],langParamOpts:[{v:'中文口播',t:'Chino'},{v:'英文',t:'Inglés'},{v:'中英混搭',t:'Mixto'}],outfitOpts:[{v:'跟随产品撞色',t:'Color contraste'},{v:'产品同色系协调',t:'Tono coordinado'}]},
      creative:{title:'Estudio Creativo',subtitle:'Anuncios Cinematicos · ASMR',paramsTitle:'Plantilla de video',labelTemplateType:'Tipo',labelFluid:'Material fluido',labelBg:'Fondo',labelEnding:'Estilo final',labelHands:'Estilo manos',labelSurface:'Superficie',labelDuration:'Duración',labelDesc:'Info producto',descPlaceholder:'Marca, color, material, detalles...',templateTypeOpts:[{v:'cinematic',t:'Anuncio fluido cinematográfico'},{v:'asmr',t:'ASMR Unboxing cenital'}],fluidOpts:[{v:'液态金属/铬合金',t:'Cromo líquido'},{v:'液态金',t:'Oro líquido'},{v:'彩色荧光液体',t:'Líquido neón'},{v:'水',t:'Agua pura'},{v:'熔岩/熔融金属',t:'Lava'},{v:'液态黑曜石',t:'Obsidiana líquida'}],bgOpts:[{v:'与产品对比色',t:'Color contraste'},{v:'产品同色系',t:'Tonos coordinados'},{v:'纯黑/暗色系',t:'Negro puro'},{v:'纯白/明亮',t:'Blanco puro'}],endingOpts:[{v:'产品包装镜 packshot',t:'Packshot'},{v:'产品旋转英雄镜',t:'Rotación hero'},{v:'黑底居中 logo 镜',t:'Logo fondo negro'}],handsOpts:[{v:'素颜自然指甲/短指甲',t:'Uñas naturales'},{v:'精致美甲',t:'Manicura'},{v:'男生手型',t:'Manos masculinas'}],surfaceOpts:[{v:'浅色木桌',t:'Madera clara'},{v:'大理石纹',t:'Mármol'},{v:'纯白亚克力',t:'Acrílico blanco'},{v:'深色木纹',t:'Madera oscura'}],durationOpts:[{v:'10',t:'10s'},{v:'12',t:'12s'},{v:'15',t:'15s'}]},
    },
  },

  de: {
    flag:'🇩🇪', name:'Deutsch',
    sceneLabel:'Szene', apiConfigTitle:'⚙ API-Konfiguration',
    providerLabel:'Anbieter', apiKeyLabel:'API-Schlüssel', modelIdLabel:'Modell-ID',
    saveBtn:'Speichern', apiSaved:'API-Konfiguration gespeichert ✓', apiSaveErr:'Bitte API-Schlüssel eingeben',
    uploadText:'Klicken zum Hochladen', generateBtn:'✨ Prompt erstellen',
    resultLabel:'Generierter Prompt', copyBtn:'Kopieren', copied:'Kopiert ✓',
    injectBtn:'In Kling einfügen ↗', footerLink:'Kling öffnen ↗', changeBadge:'Klicken zum Ändern',
    generating:'Wird erstellt...', errorNoApi:'Bitte zuerst API-Schlüssel konfigurieren und speichern',
    errorNoImage:'Bitte zuerst Produktbild hochladen',
    injectOkBoth:'Prompt+Bild eingefügt ✓', injectOkPrompt:'Prompt eingefügt ✓',
    injectFail:'Fehlgeschlagen, bitte manuell kopieren',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 E-Commerce — Mode · Taschen · Outfits'},
      {v:'beauty',t:'💄 Beauty — Pflege · Make-up · Produkte'},
      {v:'sports',t:'🏃 Sport — Ausrüstung · Outdoor'},
      {v:'creative',t:'✨ Kreativ — Kinowerbung · ASMR'},
    ],
    scenes: {
      ecommerce:{title:'Verkaufs-Assistent',subtitle:'Mode · Taschen · Outfits',paramsTitle:'Videoparameter',labelTemplate:'Vorlage',labelPlatform:'Plattform',labelVibe:'Stil',labelLangParam:'Dialog',labelDesc:'Produktinfo',descPlaceholder:'Optional: Material, Zielgruppe, Merkmale...',templateOpts:[{v:'ecommerce',t:'Kommerzieller Stil'},{v:'tryon',t:'Try-On Stil (UGC)'}],platformOpts:[{v:'抖音',t:'TikTok'},{v:'快手',t:'Kuaishou'},{v:'小红书',t:'Xiaohongshu'},{v:'淘宝直播',t:'Taobao Live'}],vibeOpts:[{v:'冷感/editorial',t:'Cool Editorial'},{v:'自信/street style',t:'Street Style'},{v:'甜酷/Y2K',t:'Süß Y2K'},{v:'随性/off-duty',t:'Off-Duty'}],langParamOpts:[{v:'无对白/纯视觉',t:'Kein Dialog'},{v:'中文',t:'Chinesisch'},{v:'英文',t:'Englisch'}]},
      beauty:{title:'Beauty & Lifestyle',subtitle:'Pflege · Make-up · Produkte',paramsTitle:'Videoparameter',labelTemplate:'Vorlage',labelSelling:'Verkaufsargument',labelAudience:'Zielgruppe',labelLangParam:'Sprache VO',labelPresenter:'Präsentatorstil',labelDesc:'Zusatzinfo',sellingPlaceholder:'z.B. 7-fach Hyaluron, 12h Halt...',audiencePlaceholder:'z.B. fettige Haut, 25-35...',descPlaceholder:'Optional: Marke, Inhaltsstoffe...',templateOpts:[{v:'ugc',t:'UGC Blogger-Stil'},{v:'indoor',t:'Indoor-Review (iPhone)'}],langParamOpts:[{v:'中文口播',t:'Chinesisch VO'},{v:'英文UGC',t:'Englisch UGC'},{v:'中英双语',t:'Zweisprachig'}],presenterOpts:[{v:'女生/可爱/活泼',t:'Frau · Süß & Lebhaft'},{v:'女生/酷感/冷静',t:'Frau · Cool & Ruhig'},{v:'男生/随性',t:'Mann · Casual'}]},
      sports:{title:'Sport & Outdoor',subtitle:'Ausrüstung · Outdoor-Bewertungen',paramsTitle:'Videoparameter',labelSport:'Sportart',labelAthlete:'Athletenstil',labelAction:'Aktionsintensität',labelLangParam:'Sprache',labelOutfit:'Outfit-Farbe',labelDesc:'Produktinfo',descPlaceholder:'Modell, Farbe, Merkmale...',sportOpts:[{v:'tennis',t:'Tennis'},{v:'running',t:'Laufen'},{v:'basketball',t:'Basketball'},{v:'gym',t:'Fitnessstudio'},{v:'cycling',t:'Radfahren'},{v:'hiking',t:'Wandern'},{v:'other',t:'Andere'}],athleteOpts:[{v:'年轻女性/活力系',t:'Junge Frau · Energetisch'},{v:'年轻女性/精致系',t:'Junge Frau · Elegant'},{v:'年轻男性/街头系',t:'Junger Mann · Street'},{v:'年轻男性/专业系',t:'Junger Mann · Pro'}],actionOpts:[{v:'轻微练习/演示',t:'Leichte Demo'},{v:'完整动作/比赛强度',t:'Volle Aktion'},{v:'仅展示不实际运动',t:'Nur Präsentation'}],langParamOpts:[{v:'中文口播',t:'Chinesisch'},{v:'英文',t:'Englisch'},{v:'中英混搭',t:'Gemischt'}],outfitOpts:[{v:'跟随产品撞色',t:'Farbkontrast'},{v:'产品同色系协调',t:'Farbabstimmung'}]},
      creative:{title:'Kreativ-Studio',subtitle:'Kinowerbung · ASMR Unboxing',paramsTitle:'Videovorlage',labelTemplateType:'Typ',labelFluid:'Flüssigkeitsmaterial',labelBg:'Hintergrund',labelEnding:'Endstil',labelHands:'Hand-Stil',labelSurface:'Oberfläche',labelDuration:'Dauer',labelDesc:'Produktinfo',descPlaceholder:'Marke, Farbe, Material, Details...',templateTypeOpts:[{v:'cinematic',t:'Kinematischer Flüssigkeitsspot'},{v:'asmr',t:'ASMR Overhead-Unboxing'}],fluidOpts:[{v:'液态金属/铬合金',t:'Flüssiges Chrom'},{v:'液态金',t:'Flüssiges Gold'},{v:'彩色荧光液体',t:'Neon-Flüssigkeit'},{v:'水',t:'Reines Wasser'},{v:'熔岩/熔融金属',t:'Lava'},{v:'液态黑曜石',t:'Flüssiger Obsidian'}],bgOpts:[{v:'与产品对比色',t:'Kontrastfarbe'},{v:'产品同色系',t:'Farbabstimmung'},{v:'纯黑/暗色系',t:'Reinschwarz'},{v:'纯白/明亮',t:'Reinweiß'}],endingOpts:[{v:'产品包装镜 packshot',t:'Packshot'},{v:'产品旋转英雄镜',t:'Hero-Rotation'},{v:'黑底居中 logo 镜',t:'Logo auf Schwarz'}],handsOpts:[{v:'素颜自然指甲/短指甲',t:'Natürliche Nägel'},{v:'精致美甲',t:'Lackierte Nägel'},{v:'男生手型',t:'Männliche Hände'}],surfaceOpts:[{v:'浅色木桌',t:'Helles Holz'},{v:'大理石纹',t:'Marmor'},{v:'纯白亚克力',t:'Weißes Acryl'},{v:'深色木纹',t:'Dunkles Holz'}],durationOpts:[{v:'10',t:'10 Sek.'},{v:'12',t:'12 Sek.'},{v:'15',t:'15 Sek.'}]},
    },
  },

  it: {
    flag:'🇮🇹', name:'Italiano',
    sceneLabel:'Scena', apiConfigTitle:'⚙ Configurazione API',
    providerLabel:'Provider', apiKeyLabel:'API Key', modelIdLabel:'ID modello',
    saveBtn:'Salva', apiSaved:'Configurazione API salvata ✓', apiSaveErr:'Inserisci la tua API Key',
    uploadText:'Clicca per caricare immagine prodotto', generateBtn:'✨ Genera prompt',
    resultLabel:'Prompt generato', copyBtn:'Copia', copied:'Copiato ✓',
    injectBtn:'Inserisci in Kling ↗', footerLink:'Apri Kling ↗', changeBadge:'Clicca per cambiare',
    generating:'Generando...', errorNoApi:'Prima configura e salva la tua API Key',
    errorNoImage:"Prima carica un'immagine del prodotto",
    injectOkBoth:'Prompt+immagine inseriti ✓', injectOkPrompt:'Prompt inserito ✓',
    injectFail:'Inserimento fallito, copia manualmente',
    sceneOpts:[
      {v:'ecommerce',t:'🎬 E-Commerce — Moda · Borse · Outfit'},
      {v:'beauty',t:'💄 Beauty — Skincare · Make-up · Prodotti'},
      {v:'sports',t:'🏃 Sport — Attrezzatura · Outdoor'},
      {v:'creative',t:'✨ Creativo — Spot Cinematici · ASMR'},
    ],
    scenes: {
      ecommerce:{title:'Assistente Vendite',subtitle:'Moda · Borse · Outfit',paramsTitle:'Parametri video',labelTemplate:'Template',labelPlatform:'Piattaforma',labelVibe:'Stile',labelLangParam:'Dialogo',labelDesc:'Info prodotto',descPlaceholder:'Opzionale: materiale, target, caratteristiche...',templateOpts:[{v:'ecommerce',t:'Stile commerciale'},{v:'tryon',t:'Stile try-on (UGC)'}],platformOpts:[{v:'抖音',t:'TikTok'},{v:'快手',t:'Kuaishou'},{v:'小红书',t:'Xiaohongshu'},{v:'淘宝直播',t:'Taobao Live'}],vibeOpts:[{v:'冷感/editorial',t:'Freddo Editorial'},{v:'自信/street style',t:'Street Style'},{v:'甜酷/Y2K',t:'Dolce Y2K'},{v:'随性/off-duty',t:'Off-duty'}],langParamOpts:[{v:'无对白/纯视觉',t:'Senza dialogo'},{v:'中文',t:'Cinese'},{v:'英文',t:'Inglese'}]},
      beauty:{title:'Beauty & Lifestyle',subtitle:'Skincare · Make-up · Prodotti',paramsTitle:'Parametri video',labelTemplate:'Template',labelSelling:'Punto di forza',labelAudience:'Target',labelLangParam:'Lingua VO',labelPresenter:'Stile presentatore',labelDesc:'Info aggiuntive',sellingPlaceholder:'es. acido ialuronico 7 strati, 12h tenuta...',audiencePlaceholder:'es. pelle grassa, 25-35...',descPlaceholder:'Opzionale: brand, ingredienti...',templateOpts:[{v:'ugc',t:'Stile UGC blogger'},{v:'indoor',t:'Review indoor (iPhone)'}],langParamOpts:[{v:'中文口播',t:'VO in cinese'},{v:'英文UGC',t:'UGC in inglese'},{v:'中英双语',t:'Bilingue'}],presenterOpts:[{v:'女生/可爱/活泼',t:'Ragazza · Dolce & Vivace'},{v:'女生/酷感/冷静',t:'Ragazza · Cool & Serena'},{v:'男生/随性',t:'Ragazzo · Casual'}]},
      sports:{title:'Sport & Outdoor',subtitle:'Attrezzatura · Recensioni Outdoor',paramsTitle:'Parametri video',labelSport:'Sport',labelAthlete:'Stile atleta',labelAction:'Intensità',labelLangParam:'Lingua',labelOutfit:'Colore outfit',labelDesc:'Info prodotto',descPlaceholder:'Modello, colore, caratteristiche...',sportOpts:[{v:'tennis',t:'Tennis'},{v:'running',t:'Corsa'},{v:'basketball',t:'Basket'},{v:'gym',t:'Palestra'},{v:'cycling',t:'Ciclismo'},{v:'hiking',t:'Escursionismo'},{v:'other',t:'Altro'}],athleteOpts:[{v:'年轻女性/活力系',t:'Donna giovane · Energica'},{v:'年轻女性/精致系',t:'Donna giovane · Elegante'},{v:'年轻男性/街头系',t:'Uomo giovane · Street'},{v:'年轻男性/专业系',t:'Uomo giovane · Pro'}],actionOpts:[{v:'轻微练习/演示',t:'Demo leggero'},{v:'完整动作/比赛强度',t:'Azione completa'},{v:'仅展示不实际运动',t:'Solo esposizione'}],langParamOpts:[{v:'中文口播',t:'Cinese'},{v:'英文',t:'Inglese'},{v:'中英混搭',t:'Misto'}],outfitOpts:[{v:'跟随产品撞色',t:'Colore contrastante'},{v:'产品同色系协调',t:'Tono coordinato'}]},
      creative:{title:'Studio Creativo',subtitle:'Spot Cinematici · ASMR Unboxing',paramsTitle:'Template video',labelTemplateType:'Tipo',labelFluid:'Materiale fluido',labelBg:'Sfondo',labelEnding:'Stile finale',labelHands:'Stile mani',labelSurface:'Superficie',labelDuration:'Durata',labelDesc:'Info prodotto',descPlaceholder:'Brand, colore, materiale, dettagli...',templateTypeOpts:[{v:'cinematic',t:'Spot fluido cinematografico'},{v:'asmr',t:'ASMR Unboxing dall alto'}],fluidOpts:[{v:'液态金属/铬合金',t:'Cromo liquido'},{v:'液态金',t:'Oro liquido'},{v:'彩色荧光液体',t:'Liquido neon'},{v:'水',t:'Acqua pura'},{v:'熔岩/熔融金属',t:'Lava'},{v:'液态黑曜石',t:'Ossidiana liquida'}],bgOpts:[{v:'与产品对比色',t:'Colore contrasto'},{v:'产品同色系',t:'Tono coordinato'},{v:'纯黑/暗色系',t:'Nero puro'},{v:'纯白/明亮',t:'Bianco puro'}],endingOpts:[{v:'产品包装镜 packshot',t:'Packshot'},{v:'产品旋转英雄镜',t:'Rotazione hero'},{v:'黑底居中 logo 镜',t:'Logo su nero'}],handsOpts:[{v:'素颜自然指甲/短指甲',t:'Unghie naturali'},{v:'精致美甲',t:'Manicure'},{v:'男生手型',t:'Mani maschili'}],surfaceOpts:[{v:'浅色木桌',t:'Legno chiaro'},{v:'大理石纹',t:'Marmo'},{v:'纯白亚克力',t:'Acrilico bianco'},{v:'深色木纹',t:'Legno scuro'}],durationOpts:[{v:'10',t:'10s'},{v:'12',t:'12s'},{v:'15',t:'15s'}]},
    },
  },
};

// ════════════════════════════════════════════════════════════════
//  STATE — 运行时变量
// ════════════════════════════════════════════════════════════════
let currentLang    = 'zh';
let currentScene   = 'ecommerce';
let imageBase64    = null;
let imageType      = 'image/jpeg';
let lastPrompt     = '';

const T = () => LANGS[currentLang] || LANGS.zh;
const S = () => SCENES[currentScene];
const STORAGE_KEY  = () => `kl_state_${currentScene}`;

// ════════════════════════════════════════════════════════════════
//  API — 统一视觉模型调用
// ════════════════════════════════════════════════════════════════
async function callVisionAPI({ provider, apiKey, modelId, customUrl, systemPrompt, userContent, imageBase64, imageType }) {
  let baseUrl, model;

  if (provider === 'custom') {
    baseUrl = customUrl.replace(/\/$/, '');
    model   = modelId;
  } else {
    const def = PROVIDER_DEFAULTS[provider];
    baseUrl = def.baseUrl;
    model   = modelId || def.modelId;
  }

  const endpoint = `${baseUrl}/chat/completions`;

  const messages = [
    { role: 'system', content: systemPrompt },
    {
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: `data:${imageType};base64,${imageBase64}` } },
        { type: 'text', text: userContent },
      ],
    },
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, max_tokens: 1024, temperature: 0.7 }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('模型返回内容为空，请检查模型 ID 是否正确');
  return content;
}

// ════════════════════════════════════════════════════════════════
//  UI — 场景切换
// ════════════════════════════════════════════════════════════════
function applyScene(sceneKey) {
  currentScene = sceneKey;
  const scene = SCENES[sceneKey];
  const t = T();
  const sceneStrings = t.scenes[sceneKey];

  // 更新主题色
  document.documentElement.style.setProperty('--accent', scene.accent);
  document.getElementById('pluginHeader').style.background = scene.gradient;
  document.getElementById('pluginIcon').textContent = scene.icon;
  document.getElementById('pluginTitle').textContent = sceneStrings.title;
  document.getElementById('pluginSubtitle').textContent = sceneStrings.subtitle;

  // 渲染参数
  scene.renderParams(t);
  setupAutoSave();

  // 恢复该场景的状态
  restoreState();
}

// ════════════════════════════════════════════════════════════════
//  UI — 语言切换
// ════════════════════════════════════════════════════════════════
const LANG_LIST = [
  {code:'zh',flag:'🇨🇳',name:'中文'},
  {code:'en',flag:'🇺🇸',name:'English'},
  {code:'id',flag:'🇮🇩',name:'Indonesia'},
  {code:'ja',flag:'🇯🇵',name:'日本語'},
  {code:'ko',flag:'🇰🇷',name:'한국어'},
  {code:'es',flag:'🇪🇸',name:'Español'},
  {code:'de',flag:'🇩🇪',name:'Deutsch'},
  {code:'it',flag:'🇮🇹',name:'Italiano'},
];

function buildLangDropdown() {
  const dd = document.getElementById('langDropdown');
  dd.innerHTML = LANG_LIST.map(l =>
    `<button class="lang-option${l.code === currentLang ? ' active' : ''}" data-lang="${l.code}">${l.flag} ${l.name}</button>`
  ).join('');
  dd.querySelectorAll('.lang-option').forEach(btn => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.lang);
      dd.classList.remove('open');
    });
  });
}

function applyLang(lang) {
  const t = LANGS[lang] || LANGS.zh;
  // 全局 UI 文本
  document.getElementById('sceneLabelEl').textContent    = t.sceneLabel;
  document.getElementById('apiToggleTitle').textContent  = t.apiConfigTitle;
  document.getElementById('providerLabelEl').textContent = t.providerLabel;
  document.getElementById('apiKeyLabelEl').textContent   = t.apiKeyLabel;
  document.getElementById('modelIdLabelEl').textContent  = t.modelIdLabel;
  document.getElementById('apiSaveBtn').textContent      = t.saveBtn;
  document.getElementById('uploadTextEl').textContent    = t.uploadText;
  document.getElementById('generateBtn').textContent     = t.generateBtn;
  document.getElementById('resultLabelEl').textContent   = t.resultLabel;
  document.getElementById('copyBtn').textContent         = t.copyBtn;
  document.getElementById('injectBtn').textContent       = t.injectBtn;
  document.getElementById('footerLinkEl').textContent    = t.footerLink;
  const badge = document.getElementById('changeBadgeEl');
  if (badge) badge.textContent = t.changeBadge;
  // 语言按钮
  const l = LANG_LIST.find(x => x.code === lang);
  if (l) document.getElementById('langBtn').textContent = `${l.flag} ${l.name}`;
  // 场景选择器选项
  const sel = document.getElementById('sceneSelect');
  t.sceneOpts.forEach((o, i) => { if (sel.options[i]) sel.options[i].text = o.t; });
  // 重渲当前场景参数（语言切换）
  SCENES[currentScene].renderParams(t);
  setupAutoSave();
  buildLangDropdown();
}

function setLang(lang) {
  currentLang = lang;
  chrome.storage.local.set({ kl_lang: lang });
  applyLang(lang);
}

// ════════════════════════════════════════════════════════════════
//  UI — API 配置面板
// ════════════════════════════════════════════════════════════════
function updateProviderUI() {
  const provider = document.getElementById('providerSelect').value;
  const def = PROVIDER_DEFAULTS[provider] || {};
  const modelInput = document.getElementById('modelIdInput');
  const customRow  = document.getElementById('customUrlRow');
  const hintEl     = document.getElementById('apiHint');

  modelInput.placeholder = def.modelId || '';
  customRow.style.display = provider === 'custom' ? 'flex' : 'none';
  hintEl.textContent = PROVIDER_HINTS[provider] || '';
}

document.getElementById('providerSelect').addEventListener('change', updateProviderUI);

document.getElementById('apiToggle').addEventListener('click', () => {
  const body  = document.getElementById('apiBody');
  const arrow = document.getElementById('apiToggleArrow');
  const open  = body.classList.toggle('open');
  arrow.classList.toggle('open', open);
});

document.getElementById('apiSaveBtn').addEventListener('click', () => {
  const key      = document.getElementById('apiKeyInput').value.trim();
  const provider = document.getElementById('providerSelect').value;
  const modelId  = document.getElementById('modelIdInput').value.trim();
  const customUrl= document.getElementById('customUrlInput').value.trim();

  if (!key) { showApiStatus(T().apiSaveErr, false); return; }

  chrome.storage.local.set({ kl_provider: provider, kl_apikey: key, kl_modelid: modelId, kl_customurl: customUrl }, () => {
    showApiStatus(T().apiSaved, true);
    // 保存成功后折叠面板
    setTimeout(() => {
      document.getElementById('apiBody').classList.remove('open');
      document.getElementById('apiToggleArrow').classList.remove('open');
    }, 800);
  });
});

// ════════════════════════════════════════════════════════════════
//  图片上传
// ════════════════════════════════════════════════════════════════
const imageInput      = document.getElementById('imageInput');
const uploadZone      = document.getElementById('uploadZone');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const generateBtn     = document.getElementById('generateBtn');

imageInput.addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  imageType = file.type || 'image/jpeg';
  const reader = new FileReader();
  reader.onload = ev => {
    imageBase64 = ev.target.result.split(',')[1];
    showImagePreview(ev.target.result);
    generateBtn.disabled = false;
    hideError(); saveState();
  };
  reader.readAsDataURL(file);
});

function showImagePreview(src) {
  uploadPlaceholder.style.display = 'none';
  uploadZone.classList.add('has-image');
  let img = uploadZone.querySelector('img');
  if (!img) {
    img = document.createElement('img'); uploadZone.appendChild(img);
    const b = document.createElement('div');
    b.className = 'change-badge'; b.id = 'changeBadgeEl';
    b.textContent = T().changeBadge; uploadZone.appendChild(b);
  }
  img.src = src;
}

uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.style.borderColor='var(--accent)'; });
uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor=''; });
uploadZone.addEventListener('drop', e => {
  e.preventDefault(); uploadZone.style.borderColor='';
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    const dt = new DataTransfer(); dt.items.add(file);
    imageInput.files = dt.files; imageInput.dispatchEvent(new Event('change'));
  }
});

// ════════════════════════════════════════════════════════════════
//  生成按钮
// ════════════════════════════════════════════════════════════════
generateBtn.addEventListener('click', async () => {
  const apiKey    = document.getElementById('apiKeyInput').value.trim();
  const provider  = document.getElementById('providerSelect').value;
  const modelId   = document.getElementById('modelIdInput').value.trim();
  const customUrl = document.getElementById('customUrlInput').value.trim();

  if (!apiKey) { showError(T().errorNoApi); return; }
  if (!imageBase64) { showError(T().errorNoImage); return; }

  setStatus(true, T().generating);
  generateBtn.disabled = true;
  document.getElementById('resultWrap').style.display = 'none';
  hideError();

  try {
    const scene  = S();
    const params = scene.collectParams();
    const { systemPrompt, userContent } = scene.buildPrompt(params);

    lastPrompt = await callVisionAPI({
      provider, apiKey, modelId, customUrl,
      systemPrompt, userContent,
      imageBase64, imageType,
    });

    document.getElementById('resultBox').textContent = lastPrompt;
    document.getElementById('resultWrap').style.display = 'block';
    setStatus(false);
    saveState();
  } catch(err) {
    setStatus(false);
    showError('生成失败：' + err.message);
  } finally {
    generateBtn.disabled = false;
  }
});

// ════════════════════════════════════════════════════════════════
//  复制 & 填入可灵
// ════════════════════════════════════════════════════════════════
document.getElementById('copyBtn').addEventListener('click', () => {
  if (!lastPrompt) return;
  navigator.clipboard.writeText(lastPrompt).then(() => {
    const btn = document.getElementById('copyBtn');
    btn.textContent = T().copied;
    setTimeout(() => { btn.textContent = T().copyBtn; }, 2000);
  });
});

document.getElementById('injectBtn').addEventListener('click', async () => {
  if (!lastPrompt) return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const onKeling = tab && (tab.url.includes('klingai.com') || tab.url.includes('kling.kuaishou.com'));
  if (!onKeling) {
    chrome.tabs.create({ url: 'https://www.klingai.com/app/video/new' }, newTab => {
      document.getElementById('injectBtn').textContent = '...';
      chrome.tabs.onUpdated.addListener(function L(tid, info) {
        if (tid === newTab.id && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(L);
          setTimeout(() => doInject(newTab.id), 2000);
        }
      });
    }); return;
  }
  doInject(tab.id);
});

function relayMsg(tabId, payload) {
  return new Promise(resolve => {
    chrome.runtime.sendMessage({ action: 'relayToContent', tabId, payload }, res => resolve(res || { success: false }));
  });
}

async function doInject(tabId) {
  const btn = document.getElementById('injectBtn');
  btn.textContent = '...'; btn.disabled = true;
  const res1 = await relayMsg(tabId, { action: 'injectPrompt', prompt: lastPrompt });
  const promptOk = res1?.success;
  if (imageBase64) {
    const res2 = await relayMsg(tabId, { action: 'injectImage', base64: imageBase64, mimeType: imageType, filename: 'product.jpg' });
    btn.disabled = false;
    btn.textContent = (promptOk && res2?.success) ? T().injectOkBoth : promptOk ? T().injectOkPrompt : T().injectFail;
  } else {
    btn.disabled = false;
    btn.textContent = promptOk ? T().injectOkPrompt : T().injectFail;
  }
  setTimeout(() => { btn.textContent = T().injectBtn; btn.disabled = false; }, 3000);
}

// ════════════════════════════════════════════════════════════════
//  状态持久化（按场景独立存储）
// ════════════════════════════════════════════════════════════════
function saveState() {
  const state = { imageBase64, imageType, lastPrompt };
  const img = uploadZone.querySelector('img');
  if (img) state.imageSrc = img.src;
  document.querySelectorAll('select, input[type=text], textarea').forEach(el => {
    if (el.id && !['providerSelect','apiKeyInput','modelIdInput','customUrlInput','sceneSelect'].includes(el.id))
      state['f_' + el.id] = el.value;
  });
  chrome.storage.local.set({ [STORAGE_KEY()]: state });
}

function restoreState() {
  // 重置上传区
  imageBase64 = null; imageType = 'image/jpeg'; lastPrompt = '';
  uploadZone.classList.remove('has-image');
  uploadPlaceholder.style.display = '';
  const oldImg = uploadZone.querySelector('img');
  if (oldImg) oldImg.remove();
  const oldBadge = document.getElementById('changeBadgeEl');
  if (oldBadge) oldBadge.remove();
  generateBtn.disabled = true;
  document.getElementById('resultWrap').style.display = 'none';

  chrome.storage.local.get([STORAGE_KEY()], res => {
    const s = res[STORAGE_KEY()]; if (!s) return;
    if (s.imageBase64) {
      imageBase64 = s.imageBase64; imageType = s.imageType || 'image/jpeg';
      if (s.imageSrc) { showImagePreview(s.imageSrc); generateBtn.disabled = false; }
    }
    if (s.lastPrompt) {
      lastPrompt = s.lastPrompt;
      document.getElementById('resultBox').textContent = lastPrompt;
      document.getElementById('resultWrap').style.display = 'block';
    }
    setTimeout(() => {
      let restored = false;
      Object.keys(s).forEach(k => {
        if (k.startsWith('f_')) {
          const el = document.getElementById(k.slice(2));
          if (el && el.value !== s[k]) { el.value = s[k]; el.dispatchEvent(new Event('change')); restored = true; }
        }
      });
      if (s.imageBase64 || restored) {
        const tip = document.getElementById('restoreTip');
        if (tip) { tip.classList.add('show'); setTimeout(() => tip.classList.remove('show'), 3000); }
      }
    }, 150);
  });
}

function setupAutoSave() {
  const obs = new MutationObserver(() => {
    document.querySelectorAll('select, input[type=text], textarea').forEach(el => {
      if (el._klSave || ['providerSelect','apiKeyInput','modelIdInput','customUrlInput','sceneSelect'].includes(el.id)) return;
      el._klSave = true;
      el.addEventListener('change', saveState);
      el.addEventListener('input', () => { clearTimeout(el._t); el._t = setTimeout(saveState, 600); });
    });
  });
  obs.observe(document.getElementById('paramsSection'), { childList: true, subtree: true });
}

// ════════════════════════════════════════════════════════════════
//  工具函数
// ════════════════════════════════════════════════════════════════
function showApiStatus(msg, ok) {
  const el = document.getElementById('apiStatus');
  el.textContent = msg; el.className = 'api-status ' + (ok ? 'ok' : 'err');
}
function setStatus(show, msg='') {
  document.getElementById('statusBar').className = 'status-bar' + (show ? ' show' : '');
  document.getElementById('statusText').textContent = msg;
}
function showError(msg) {
  const el = document.getElementById('errorBar'); el.textContent = msg; el.className = 'error-bar show';
}
function hideError() { document.getElementById('errorBar').className = 'error-bar'; }

// 语言下拉开关
document.getElementById('langBtn').addEventListener('click', e => {
  e.stopPropagation();
  document.getElementById('langDropdown').classList.toggle('open');
});
document.addEventListener('click', () => document.getElementById('langDropdown').classList.remove('open'));

// 场景切换
document.getElementById('sceneSelect').addEventListener('change', function() {
  applyScene(this.value);
});

// ════════════════════════════════════════════════════════════════
//  初始化
// ════════════════════════════════════════════════════════════════
buildLangDropdown();
updateProviderUI();

chrome.storage.local.get(['kl_lang','kl_provider','kl_apikey','kl_modelid','kl_customurl','kl_scene'], res => {
  // 语言
  currentLang = res.kl_lang || 'zh';
  // 上次场景
  currentScene = res.kl_scene || 'ecommerce';
  document.getElementById('sceneSelect').value = currentScene;

  // API 配置恢复
  if (res.kl_provider) document.getElementById('providerSelect').value = res.kl_provider;
  if (res.kl_apikey)   document.getElementById('apiKeyInput').value   = res.kl_apikey;
  if (res.kl_modelid)  document.getElementById('modelIdInput').value  = res.kl_modelid;
  if (res.kl_customurl)document.getElementById('customUrlInput').value= res.kl_customurl;
  updateProviderUI();

  // 如果已配置 API Key，默认折叠配置面板
  if (res.kl_apikey) {
    showApiStatus(LANGS[currentLang]?.apiSaved || '已配置 ✓', true);
  } else {
    // 未配置则默认展开
    document.getElementById('apiBody').classList.add('open');
    document.getElementById('apiToggleArrow').classList.add('open');
  }

  // 应用语言 + 场景
  applyLang(currentLang);
  applyScene(currentScene);
});

// 场景切换时保存场景偏好
document.getElementById('sceneSelect').addEventListener('change', function() {
  chrome.storage.local.set({ kl_scene: this.value });
});
