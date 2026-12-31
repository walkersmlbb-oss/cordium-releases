/*
 * Cordium QuickCSS Studio for Android
 * Mirrors PC Cordium browser/monaco.ts + website/theme.js with CSS -> Vendetta spec 2 compilation,
 * Shadow DOM live Discord preview, all 10 design skills, AI XML tool loop, and localStorage caching.
 */
(() => {
    const STORAGE = {
        draft: "cordium.quickcss.draft",
        history: "cordium.quickcss.history",
        saved: "cordium.quickcss.savedThemes",
        aiCfg: "cordium.quickcss.aiConfig",
        aiMem: "cordium.quickcss.aiMemory",
    };

    const STARTER_PROMPTS = [
        "Polish Discord using unslop graphite tokens and clean spacing",
        "Create a warm espresso theme with restrained sand accents",
        "Build a midnight slate theme inspired by refact0r/midnight",
        "Audit my current QuickCSS tokens and preview structure",
    ];

    const DEFAULT_STARTER_CSS = `/* @name Obsidian Graphite */
/* @description Clean matte graphite dark theme crafted with Cordium unslop tokens */

:root {
    --background-base-lowest: #0c0c0e;
    --background-tertiary: #0f0f10;
    --background-secondary-alt: #121215;
    --background-secondary: #141415;
    --background-primary: #17171b;
    --background-floating: #19191b;
    --channeltextarea-background: #202026;
    --background-modifier-hover: rgba(255, 255, 255, 0.055);
    --background-modifier-selected: rgba(255, 255, 255, 0.10);
    --border-subtle: rgba(255, 255, 255, 0.07);
    --border-normal: rgba(255, 255, 255, 0.14);
    --header-primary: #f2f2f5;
    --header-secondary: #c5c5ce;
    --text-normal: #ededed;
    --text-muted: #85858b;
    --interactive-normal: #a1a1a6;
    --interactive-hover: #ededed;
    --interactive-active: #ffffff;
    --brand-500: #ededed;
    /* Optional Android chat background image */
    /* --cordium-bg-url: "https://..."; */
    /* --cordium-bg-blur: 8; */
    /* --cordium-bg-alpha: 0.4; */
}

/* Desktop & Live Preview rules */
div[class*="channelTextArea_"] {
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
}
`;

    // Maps Discord CSS variables -> Vendetta/Cordium Android spec 2 semanticColors & rawColors
    const SEMANTIC_VAR_MAP = {
        "--background-primary": ["BACKGROUND_PRIMARY", "BG_BASE_PRIMARY", "CHAT_BACKGROUND"],
        "--background-base-low": ["BACKGROUND_PRIMARY", "BG_BASE_PRIMARY"],
        "--background-secondary": ["BACKGROUND_SECONDARY", "BG_BASE_SECONDARY"],
        "--background-base-lower": ["BACKGROUND_SECONDARY", "BG_BASE_SECONDARY"],
        "--background-secondary-alt": ["BACKGROUND_SECONDARY_ALT", "BG_BASE_TERTIARY"],
        "--background-base-lowest": ["BACKGROUND_TERTIARY", "BG_BASE_TERTIARY"],
        "--background-tertiary": ["BACKGROUND_TERTIARY", "BG_BASE_TERTIARY"],
        "--background-floating": ["BACKGROUND_FLOATING", "BG_SURFACE_OVERLAY", "MODAL_BACKGROUND"],
        "--channeltextarea-background": ["CHANNELTEXTAREA_BACKGROUND", "INPUT_BACKGROUND"],
        "--background-modifier-hover": ["BACKGROUND_MODIFIER_HOVER"],
        "--background-modifier-selected": ["BACKGROUND_MODIFIER_SELECTED", "BACKGROUND_MODIFIER_ACTIVE"],
        "--border-subtle": ["BORDER_SUBTLE", "BACKGROUND_MODIFIER_ACCENT"],
        "--border-normal": ["BORDER_NORMAL"],
        "--header-primary": ["HEADER_PRIMARY"],
        "--header-secondary": ["HEADER_SECONDARY"],
        "--text-normal": ["TEXT_NORMAL"],
        "--text-muted": ["TEXT_MUTED"],
        "--interactive-normal": ["INTERACTIVE_NORMAL", "CHANNELS_DEFAULT"],
        "--interactive-hover": ["INTERACTIVE_HOVER"],
        "--interactive-active": ["INTERACTIVE_ACTIVE"],
        "--text-link": ["TEXT_LINK"],
    };

    const RAW_VAR_MAP = {
        "--background-primary": ["PRIMARY_600", "PRIMARY_630"],
        "--background-secondary": ["PRIMARY_660"],
        "--background-secondary-alt": ["PRIMARY_700"],
        "--background-tertiary": ["PRIMARY_800"],
        "--background-base-lowest": ["PRIMARY_830", "PRIMARY_900"],
        "--background-floating": ["PRIMARY_730"],
        "--channeltextarea-background": ["PRIMARY_560", "PRIMARY_530"],
        "--text-normal": ["PRIMARY_100", "PRIMARY_130"],
        "--text-muted": ["PRIMARY_360", "PRIMARY_400"],
        "--header-primary": ["WHITE", "PRIMARY_100"],
        "--brand-500": ["BRAND_500", "BRAND_560", "BRAND_460"],
    };

    // Helper: Base64UTF8 encode/decode
    function b64EncodeUtf8(str) {
        const bytes = new TextEncoder().encode(str);
        let bin = "";
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin);
    }
    function b64DecodeUtf8(b64) {
        const norm = b64.replace(/-/g, "+").replace(/_/g, "/");
        const pad = norm.length % 4 ? "=".repeat(4 - (norm.length % 4)) : "";
        const bin = atob(norm + pad);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    }

    function escapeHtml(s) {
        return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function readJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch { return fallback; }
    }
    function writeJson(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* quota */ }
    }

    // Extract CSS metadata comments & custom vars -> Android Vendetta spec 2 JSON
    function parseMeta(css) {
        const grab = (tag) => {
            const m = String(css || "").match(new RegExp(`@${tag}\\s+([^\\n*]+)`, "i"));
            return m ? m[1].trim() : "";
        };
        return {
            name: grab("name") || "My QuickCSS Theme",
            description: grab("description") || "Created in Cordium QuickCSS Studio",
            author: grab("author") || "Leon",
        };
    }

    function parseCssVars(css) {
        const vars = {};
        const stripped = String(css || "").replace(/\/\*[\s\S]*?\*\//g, "");
        // Preserve semicolons inside quoted strings / url("data:image/png;base64,...")
        const re = /(--[a-zA-Z0-9_-]+)\s*:\s*((?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*'|[^;}{]+))/gi;
        let m;
        while ((m = re.exec(stripped)) !== null) {
            vars[m[1].trim().toLowerCase()] = m[2].trim();
        }
        // Resolve simple var(--ref) chains
        const resolve = (val, depth = 0) => {
            if (!val || depth > 5) return val;
            return val.replace(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g, (_w, ref, fb) => {
                const target = vars[ref.toLowerCase()];
                return target ? resolve(target, depth + 1) : (fb ? fb.trim() : _w);
            });
        };
        const out = {};
        for (const [k, v] of Object.entries(vars)) out[k] = resolve(v);
        return out;
    }

    function normalizeColorForAndroid(raw) {
        const s = String(raw || "").trim().replace(/^["']|["']$/g, "");
        if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
        if (/^rgba?\(/i.test(s) || /^hsla?\(/i.test(s) || /^oklch\(/i.test(s)) return s;
        return null;
    }

    function compileCssToTheme(css, overrides = {}) {
        const meta = parseMeta(css);
        const vars = parseCssVars(css);
        const semanticColors = {};
        const rawColors = {};
        const icons = {};
        let mappedCount = 0;

        for (const [cssVar, colorRaw] of Object.entries(vars)) {
            if (cssVar.startsWith("--icon-")) {
                const iconName = cssVar.slice("--icon-".length).trim();
                const uri = String(colorRaw || "")
                    .replace(/^url\(\s*(['"]?)/i, "")
                    .replace(/(['"]?)\s*\)$/i, "")
                    .replace(/^["']|["']$/g, "")
                    .trim();
                if (iconName && (uri.startsWith("https://") || uri.startsWith("http://") || uri.startsWith("data:image/"))) {
                    icons[iconName] = uri;
                }
                continue;
            }
            const color = normalizeColorForAndroid(colorRaw);
            if (!color) continue;
            const semTargets = SEMANTIC_VAR_MAP[cssVar];
            if (semTargets) {
                for (const key of semTargets) semanticColors[key] = [color];
                mappedCount++;
            }
            const rawTargets = RAW_VAR_MAP[cssVar];
            if (rawTargets) {
                for (const key of rawTargets) rawColors[key] = color;
            }
        }

        const bgUrl = (vars["--cordium-bg-url"] || "").replace(/^url\((['"]?)|(['"]?)\)$/gi, "").replace(/^["']|["']$/g, "").trim();
        const theme = {
            spec: 2,
            name: (overrides.name || meta.name).trim(),
            description: (overrides.description || meta.description).trim(),
            authors: [{ name: (overrides.author || meta.author).trim() }],
            semanticColors,
            rawColors,
        };
        if (bgUrl && /^https?:\/\//i.test(bgUrl)) {
            theme.background = {
                url: bgUrl,
                blur: Math.max(0, Number(vars["--cordium-bg-blur"]) || 0),
                alpha: Math.min(1, Math.max(0, vars["--cordium-bg-alpha"] !== undefined ? Number(vars["--cordium-bg-alpha"]) : 0.4)),
            };
        }
        return { theme, icons, iconCount: Object.keys(icons).length, vars, mappedCount, semCount: Object.keys(semanticColors).length, rawCount: Object.keys(rawColors).length };
    }

    // Reconstructed true-scale Discord preview (Shadow DOM isolated, straight from PC website/theme.js)
    const VIRTUAL_W = 960;
    const VIRTUAL_H = 560;
    const DISCORD_BASE_CSS = `
        @layer base {
            :host {
                display: block; position: relative; width: 100%; height: 100%; overflow: hidden; background: #0e0e11;
                --background-base-lowest: #121214; --background-base-lower: #1a1a1e; --background-base-low: #202025;
                --background-primary: #1a1a1e; --background-secondary: #151518; --background-secondary-alt: #121214;
                --background-tertiary: #101012; --background-floating: #111214;
                --background-modifier-hover: rgba(255,255,255,0.05); --background-modifier-selected: rgba(255,255,255,0.09);
                --channeltextarea-background: #232328; --border-subtle: rgba(255,255,255,0.07); --border-normal: rgba(255,255,255,0.12);
                --text-normal: #dbdee1; --text-muted: #8b8f98; --header-primary: #f2f3f5; --header-secondary: #b5bac1;
                --interactive-normal: #a1a6b0; --interactive-hover: #e3e5e8; --interactive-active: #ffffff; --brand-500: #5865f2;
                --font-primary: "Inter", system-ui, sans-serif;
            }
            * { box-sizing: border-box; }
            .dc-scale-wrap { position: absolute; top: 0; left: 0; width: ${VIRTUAL_W}px; height: ${VIRTUAL_H}px; transform-origin: top left; }
            .dc-shell { width: 100%; height: 100%; display: flex; font-family: var(--font-primary); font-size: 14px; background: var(--background-tertiary); color: var(--text-normal); overflow: hidden; }
            nav[class*="guilds_"] { width: 72px; flex: 0 0 72px; background: var(--background-base-lowest); display: flex; flex-direction: column; align-items: center; padding: 12px 0; gap: 8px; border-right: 1px solid var(--border-subtle); }
            .dc-guild { width: 44px; height: 44px; border-radius: 50%; background: var(--background-primary); display: grid; place-items: center; font-size: 14px; font-weight: 600; color: var(--header-primary); }
            .dc-guild.is-home { background: var(--brand-500); border-radius: 15px; color: #0f0f10; }
            .dc-guild-sep { width: 30px; height: 1px; background: var(--border-subtle); margin: 2px 0; }
            div[class*="sidebar_"] { width: 240px; flex: 0 0 240px; display: flex; flex-direction: column; background: var(--background-secondary); border-right: 1px solid var(--border-subtle); min-height: 0; }
            header[class*="header_"] { height: 48px; flex: 0 0 48px; padding: 0 14px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); color: var(--header-primary); font-weight: 600; font-size: 15px; }
            ul[class*="content_"], ul[aria-label="Direct Messages"] { list-style: none; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; }
            li a { display: flex; align-items: center; gap: 10px; height: 38px; padding: 0 10px; border-radius: 8px; text-decoration: none; color: var(--interactive-normal); font-size: 14px; font-weight: 500; }
            li.is-selected a { background: var(--background-modifier-selected); color: var(--interactive-active); }
            li.is-unread a { color: var(--header-primary); font-weight: 600; }
            h2, .dc-cat { margin: 14px 8px 4px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: 600; }
            section[class*="panels_"] { height: 54px; flex: 0 0 54px; display: flex; align-items: center; justify-content: space-between; padding: 0 10px; background: var(--background-secondary-alt); border-top: 1px solid var(--border-subtle); }
            .dc-av { width: 30px; height: 30px; border-radius: 50%; background: var(--brand-500); opacity: 0.85; flex: 0 0 30px; display: grid; place-items: center; font-size: 12px; font-weight: 600; color: #111; }
            .dc-msg-av { width: 40px; height: 40px; border-radius: 50%; flex: 0 0 40px; display: grid; place-items: center; font-weight: 600; color: #fff; background: #4f46e5; }
            .dc-msg-av.a2 { background: #10b981; }
            div[class*="chat_"] { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; background: var(--background-primary); }
            section[class*="title_"] { height: 48px; flex: 0 0 48px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border-bottom: 1px solid var(--border-subtle); background: var(--background-primary); font-weight: 600; color: var(--header-primary); }
            .dc-chat-body { flex: 1 1 auto; display: flex; min-height: 0; }
            .dc-chat-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
            ol[data-list-id="chat-messages"] { list-style: none; margin: 0; padding: 16px; display: flex; flex-direction: column; gap: 16px; flex: 1 1 auto; overflow: hidden; }
            li[id^="chat-messages-"] { display: flex; gap: 14px; align-items: flex-start; padding: 2px 6px; border-radius: 8px; }
            .dc-msg-author { font-size: 15px; font-weight: 600; color: var(--header-primary); }
            .dc-msg-time { font-size: 11.5px; color: var(--text-muted); margin-left: 8px; }
            .dc-msg-text { font-size: 14.5px; line-height: 1.42; color: var(--text-normal); margin-top: 3px; }
            .dc-react { display: inline-flex; padding: 3px 8px; border-radius: 8px; font-size: 12px; margin-top: 6px; margin-right: 6px; background: var(--background-modifier-hover); border: 1px solid var(--border-subtle); color: var(--header-secondary); }
            form[class*="form_"] { padding: 0 16px 16px; }
            div[class*="channelTextArea_"] { display: flex; align-items: center; height: 44px; padding: 0 14px; border-radius: 10px; background: var(--channeltextarea-background); color: var(--text-muted); font-size: 14px; }
            aside[class*="membersWrap_"] { width: 180px; flex: 0 0 180px; background: var(--background-secondary); border-left: 1px solid var(--border-subtle); padding: 14px 12px; display: flex; flex-direction: column; gap: 10px; }
            .dc-mem-row { display: flex; align-items: center; gap: 10px; font-size: 13.5px; color: var(--interactive-normal); }
            .dc-shell.is-dm aside[class*="membersWrap_"] { display: none; }
        }
    `;

    function buildDiscordHtml(mode) {
        const isDm = mode === "dm";
        const sideInner = isDm
            ? `<nav aria-label="Private channels"><div style="padding:10px;border-bottom:1px solid var(--border-subtle)"><button class="searchBarComponent_mock" style="width:100%;height:30px;border:1px solid var(--border-subtle);border-radius:6px;background:var(--background-tertiary);color:var(--text-muted);text-align:left;padding:0 10px">Find or start a conversation</button></div><ul aria-label="Direct Messages"><li class="channel_mock"><a>Friends</a></li><li class="channel_mock"><a>Shop</a></li><h2>Direct Messages</h2><li class="channel_mock is-selected"><a><span class="dc-av" style="width:26px;height:26px;flex-basis:26px">M</span>Member</a></li></ul></nav>`
            : `<header class="header_mock"><span>Cordium HQ</span></header><ul class="content_mock"><div class="dc-cat">Community</div><li class="containerDefault_mock is-unread"><a># announcements</a></li><li class="containerDefault_mock is-selected"><a># themes</a></li><li class="containerDefault_mock"><a># showcase</a></li><div class="dc-cat">Voice</div><li class="containerDefault_mock"><a>Lounge</a></li></ul>`;
        return `<div class="dc-scale-wrap"><div class="dc-shell theme-dark${isDm ? " is-dm" : ""}" id="app-mount">
            <nav class="guilds_mock"><div class="dc-guild is-home">C</div><div class="dc-guild-sep"></div><div class="dc-guild">D</div><div class="dc-guild">UI</div><div class="dc-guild">TS</div></nav>
            <div class="sidebar_mock">${sideInner}<section class="panels_mock"><div style="display:flex;align-items:center;gap:8px"><div class="dc-av">L</div><div><div style="font-size:13px;font-weight:600;color:var(--header-primary)">Leon</div><div style="font-size:11px;color:var(--text-muted)">Online</div></div></div></section></div>
            <div class="chat_mock"><section class="title_mock"><span>${isDm ? "@ Member" : "# themes"}</span></section><div class="dc-chat-body"><div class="dc-chat-main"><ol data-list-id="chat-messages">
                <li id="chat-messages-1"><div class="dc-msg-av">M</div><div><div><span class="dc-msg-author">Member</span><span class="dc-msg-time">9:40 PM</span></div><div class="dc-msg-text">Testing Cordium QuickCSS Studio live preview.</div><div><span class="dc-react">🔥 4</span><span class="dc-react">✓ 2</span></div></div></li>
                <li id="chat-messages-2"><div class="dc-msg-av a2">L</div><div><div><span class="dc-msg-author">Leon</span><span class="dc-msg-time">9:41 PM</span></div><div class="dc-msg-text">Clean tokens compile directly to Android Discord!</div></div></li>
            </ol><form class="form_mock"><div class="channelTextArea_mock">Message ${isDm ? "@Member" : "#themes"}</div></form></div>
            <aside class="membersWrap_mock"><div class="dc-cat" style="margin:0 0 4px">Online — 2</div><div class="dc-mem-row"><div class="dc-av" style="width:26px;height:26px;flex-basis:26px">L</div><span>Leon</span></div><div class="dc-mem-row"><div class="dc-av" style="width:26px;height:26px;flex-basis:26px;background:#4f46e5;color:#fff">M</div><span>Member</span></div></aside></div></div>
        </div></div>`;
    }

    function scopeThemeCss(rawCss) {
        return String(rawCss || "")
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/@import\s+[^;]+;/gi, "")
            .replace(/:root\b/g, ":host")
            .replace(/(^|[},;\s])html\b(?=\s*[,{.#[:])/g, "$1.dc-shell")
            .replace(/(^|[},;\s])body\b(?=\s*[,{.#[:])/g, "$1.dc-shell");
    }

    // State
    let previewMode = "server";
    let savedThemes = readJson(STORAGE.saved, []);
    if (!Array.isArray(savedThemes)) savedThemes = [];
    let undoStack = readJson(STORAGE.history, []);
    if (!Array.isArray(undoStack)) undoStack = [];
    let redoStack = [];
    let aiConfig = readJson(STORAGE.aiCfg, { provider: "gemini", apiKey: "", model: "gemini-2.0-flash" });
    let memory = readJson(STORAGE.aiMem, []);
    if (!Array.isArray(memory)) memory = [];
    let pendingImages = [];
    let abortCtrl = null;
    let busy = false;
    let monacoEditor = null;
    let usingFallback = false;
    let saveDotTimer = null;

    // Elements
    const $ = id => document.getElementById(id);
    const fallbackEl = $("fallback-editor");
    const statusPill = $("verify-status");
    const statusLabel = $("verify-label");
    const saveDot = $("save-dot");
    const saveLabel = $("save-label");
    const cursorPosEl = $("cursor-pos");
    const pvStage = $("pv-stage");
    const pvTokens = $("pv-tokens");
    const savedList = $("saved-list");
    const sideSavedCount = $("side-saved-count");
    const aiModelLabel = $("ai-model-label");
    const messagesEl = $("ai-messages");
    const aiInput = $("ai-input");
    const statusLine = $("ai-status-line");
    const statusText = $("ai-status-text");
    const btnSend = $("btn-send-ai");
    const btnStop = $("btn-stop-ai");

    let toastTimer = null;
    function showToast(msg) {
        const el = $("toast");
        if (!el) return;
        el.textContent = msg;
        el.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
    }

    function getCss() {
        return monacoEditor ? monacoEditor.getValue() : fallbackEl.value;
    }

    function setCssValue(next, pushUndo = false) {
        latestInitialCss = next;
        if (pushUndo) {
            const cur = getCss();
            if (undoStack[undoStack.length - 1] !== cur) {
                undoStack.push(cur);
                if (undoStack.length > 25) undoStack.shift();
                writeJson(STORAGE.history, undoStack.slice(-10));
            }
            redoStack = [];
            syncHistoryButtons();
        }
        if (monacoEditor) {
            const model = monacoEditor.getModel();
            if (model) {
                monacoEditor.pushUndoStop();
                monacoEditor.executeEdits("cordium-qcss", [{ range: model.getFullModelRange(), text: next, forceMoveMarkers: true }]);
                monacoEditor.pushUndoStop();
            } else monacoEditor.setValue(next);
        } else {
            fallbackEl.value = next;
            if (typeof syncGutter === "function") syncGutter();
        }
        onCssChanged(next);
    }

    function syncHistoryButtons() {
        $("btn-undo").disabled = undoStack.length === 0;
        $("btn-redo").disabled = redoStack.length === 0;
    }

    function setVerifyBadge(text, level = "neutral") {
        statusLabel.textContent = text;
        statusPill.classList.remove("is-ok", "is-warn", "is-err");
        if (level === "ok") statusPill.classList.add("is-ok");
        else if (level === "warn") statusPill.classList.add("is-warn");
        else if (level === "err") statusPill.classList.add("is-err");
    }

    function applyPreviewScale() {
        const shadow = pvStage?.shadowRoot;
        const wrap = shadow?.querySelector(".dc-scale-wrap");
        if (!wrap) return;
        const rect = pvStage.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const scale = Math.min(rect.width / VIRTUAL_W, rect.height / VIRTUAL_H);
        const ox = Math.max(0, (rect.width - VIRTUAL_W * scale) / 2);
        const oy = Math.max(0, (rect.height - VIRTUAL_H * scale) / 2);
        wrap.style.transform = `translate(${ox}px, ${oy}px) scale(${scale})`;
    }

    function updatePreview(css) {
        if (!pvStage) return;
        let shadow = pvStage.shadowRoot;
        if (!shadow || pvStage.dataset.pvMode !== previewMode) {
            if (!shadow) shadow = pvStage.attachShadow({ mode: "open" });
            pvStage.dataset.pvMode = previewMode;
            shadow.innerHTML = `<style id="base">${DISCORD_BASE_CSS}</style><style id="user-theme"></style>${buildDiscordHtml(previewMode)}`;
        }
        const styleEl = shadow.getElementById("user-theme");
        if (styleEl) styleEl.textContent = scopeThemeCss(css);
        requestAnimationFrame(applyPreviewScale);

        const compiled = compileCssToTheme(css);
        const iconBadge = compiled.iconCount > 0 ? ` · ${compiled.iconCount} icons` : "";
        if (compiled.mappedCount === 0 && compiled.iconCount === 0) setVerifyBadge("0 tokens", "neutral");
        else setVerifyBadge(`${compiled.mappedCount} tokens${iconBadge}`, "ok");

        $("sb-theme-meta").textContent = `${compiled.theme.name} · ${compiled.semCount} tokens${iconBadge}`;
        pvTokens.innerHTML = Object.entries(compiled.vars)
            .filter(([, v]) => normalizeColorForAndroid(v))
            .slice(0, 14)
            .map(([k, v]) => `<div class="pv-swatch" title="${escapeHtml(k)}: ${escapeHtml(v)}"><span class="pv-swatch-box" style="background:${escapeHtml(v)}"></span><span class="pv-swatch-name">${escapeHtml(k.replace(/^--/, ""))}</span></div>`)
            .join("");

        // Live preview custom Home icon if set!
        const homeGlyph = shadow?.querySelector(".dc-guild.is-home");
        if (homeGlyph) {
            const customHome = compiled.icons["homeicon"] || compiled.icons["home"];
            if (customHome) {
                homeGlyph.innerHTML = `<img src="${escapeHtml(customHome)}" style="width:24px;height:24px;object-fit:contain" alt="" />`;
            } else {
                homeGlyph.textContent = "C";
            }
        }
    }

    // Detect live Cordium Mobile bridge (embedded Monaco tab inside Discord Android!)
    const bridge = (window.quickCssBridge && window.quickCssBridge.isNativeCordium) ? window.quickCssBridge : null;
    let bridgeAiConfig = null;

    let cacheTimer = null;
    function onCssChanged(css) {
        saveDot.style.background = "#e5a93d";
        saveLabel.textContent = bridge ? "Syncing..." : "Caching...";
        clearTimeout(cacheTimer);
        cacheTimer = setTimeout(() => {
            try { localStorage.setItem(STORAGE.draft, css); } catch { /* ignore */ }
            if (bridge) {
                void bridge.saveDraft(css).catch(() => {});
                saveLabel.textContent = "Synced";
            } else {
                saveLabel.textContent = "Cached";
            }
            saveDot.style.background = "#4cc38a";
        }, 180);
        updatePreview(css);
    }

    // Immediate draft save on unload/refresh
    window.addEventListener("beforeunload", () => {
        try { localStorage.setItem(STORAGE.draft, getCss()); } catch { /* ignore */ }
    });
    window.addEventListener("pagehide", () => {
        try { localStorage.setItem(STORAGE.draft, getCss()); } catch { /* ignore */ }
    });
    // Keep viewport synced cleanly with Android soft keyboards (SwiftKey / Gboard)
    // so the composer never hides behind a black resize gap.
    function syncVisualViewport() {
        const vv = window.visualViewport;
        if (vv && vv.height > 120) {
            document.body.style.height = `${Math.round(vv.height)}px`;
        } else {
            document.body.style.height = "";
        }
        applyPreviewScale();
        monacoEditor?.layout();
    }
    window.addEventListener("resize", syncVisualViewport);
    window.visualViewport?.addEventListener("resize", syncVisualViewport);
    aiInput?.addEventListener("focus", () => {
        setTimeout(() => {
            syncVisualViewport();
            if (messagesEl) messagesEl.scrollTop = messagesEl.scrollHeight;
            aiInput.scrollIntoView({ block: "nearest" });
        }, 120);
    });

    // Check #import=<base64url> from Cordium Mobile "Edit in QuickCSS" button
    function loadInitialCss() {
        const hash = location.hash || "";
        const m = hash.match(/import=([A-Za-z0-9+/_=-]+)/);
        if (m) {
            try {
                const payload = JSON.parse(b64DecodeUtf8(m[1]));
                if (payload && typeof payload.css === "string") {
                    try { localStorage.setItem(STORAGE.draft, payload.css); } catch { /* ignore */ }
                    history.replaceState({}, "", location.pathname);
                    setTimeout(() => showToast(`Loaded "${payload.name || "theme"}" from Cordium`), 350);
                    return payload.css;
                }
            } catch { /* fallback to draft */ }
        }
        try {
            const cached = localStorage.getItem(STORAGE.draft);
            if (cached !== null) return cached;
        } catch { /* ignore */ }
        return DEFAULT_STARTER_CSS;
    }

    // Initialize editor: default to native IME textarea on Android/touch phones (fixes Monaco Backspace/IME bug!)
    const initialCss = loadInitialCss();
    let latestInitialCss = initialCss;
    const isMobileTouch = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        window.matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    const nativeWrap = $("native-wrap");
    const gutterEl = $("editor-gutter");
    const editorModeBtn = $("btn-editor-mode");

    function syncGutter() {
        if (!gutterEl) return;
        const lines = (fallbackEl.value || "").split("\n").length;
        const nums = [];
        for (let i = 1; i <= Math.max(1, lines); i++) nums.push(String(i));
        gutterEl.textContent = nums.join("\n");
    }

    function updateNativeCursor() {
        const pos = fallbackEl.selectionStart || 0;
        const before = fallbackEl.value.slice(0, pos);
        const ln = before.split("\n").length;
        const col = pos - before.lastIndexOf("\n");
        cursorPosEl.textContent = `Ln ${ln}, Col ${col}`;
    }

    let nativeBound = false;
    function activateNativeEditor() {
        usingFallback = true;
        if (monacoEditor) {
            try { monacoEditor.dispose(); } catch { /* ignore */ }
            monacoEditor = null;
        }
        $("container").hidden = true;
        if (nativeWrap) nativeWrap.hidden = false;
        fallbackEl.hidden = false;
        fallbackEl.value = latestInitialCss;
        if (editorModeBtn) editorModeBtn.textContent = "Native";
        if (!nativeBound) {
            nativeBound = true;
            fallbackEl.addEventListener("input", () => {
                latestInitialCss = fallbackEl.value;
                syncGutter();
                updateNativeCursor();
                onCssChanged(fallbackEl.value);
            });
            fallbackEl.addEventListener("scroll", () => {
                if (gutterEl) gutterEl.scrollTop = fallbackEl.scrollTop;
            });
            fallbackEl.addEventListener("click", updateNativeCursor);
            fallbackEl.addEventListener("keyup", updateNativeCursor);
            fallbackEl.addEventListener("keydown", e => {
                if (e.key === "Tab") {
                    e.preventDefault();
                    const s = fallbackEl.selectionStart;
                    const end = fallbackEl.selectionEnd;
                    fallbackEl.value = fallbackEl.value.slice(0, s) + "    " + fallbackEl.value.slice(end);
                    fallbackEl.selectionStart = fallbackEl.selectionEnd = s + 4;
                    latestInitialCss = fallbackEl.value;
                    syncGutter();
                    onCssChanged(fallbackEl.value);
                }
            });
        }
        syncGutter();
        updateNativeCursor();
        onCssChanged(latestInitialCss);
    }

    function initMonacoEditor() {
        usingFallback = false;
        if (nativeWrap) nativeWrap.hidden = true;
        fallbackEl.hidden = true;
        $("container").hidden = false;
        if (editorModeBtn) editorModeBtn.textContent = "Monaco";

        const fallbackTimer = setTimeout(activateNativeEditor, 4500);
        const mount = monaco => {
            clearTimeout(fallbackTimer);
            if (usingFallback) return;
            monaco.editor.defineTheme("cordium-graphite", {
                base: "vs-dark",
                inherit: true,
                rules: [
                    { token: "comment", foreground: "6b6b73" },
                    { token: "tag", foreground: "ededed" },
                    { token: "attribute.name.css", foreground: "a1a1a6" },
                    { token: "attribute.value.css", foreground: "ededed" },
                    { token: "attribute.value.number.css", foreground: "4cc38a" },
                    { token: "attribute.value.unit.css", foreground: "85858b" },
                    { token: "attribute.value.hex.css", foreground: "e5a93d" },
                    { token: "string", foreground: "a9d6b9" },
                    { token: "keyword", foreground: "c7c7cc" },
                ],
                colors: {
                    "editor.background": "#141415",
                    "editor.foreground": "#ededed",
                    "editor.lineHighlightBackground": "#1a1a1d",
                    "editor.selectionBackground": "#2f3036",
                    "editorCursor.foreground": "#ededed",
                    "editorLineNumber.foreground": "#4d4d54",
                    "editorLineNumber.activeForeground": "#a1a1a6",
                    "editorGutter.background": "#141415",
                    "editorWidget.background": "#19191b",
                    "editorWidget.border": "#2a2a2e",
                },
            });
            monacoEditor = monaco.editor.create($("container"), {
                value: latestInitialCss,
                language: "css",
                theme: "cordium-graphite",
                fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
                fontSize: 13,
                lineHeight: 21,
                tabSize: 4,
                minimap: { enabled: false },
                smoothScrolling: true,
                automaticLayout: true,
                padding: { top: 14, bottom: 14 },
                scrollBeyondLastLine: false,
                wordWrap: "on",
                editContext: false,
            });
            monacoEditor.onDidChangeCursorPosition(e => {
                cursorPosEl.textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`;
            });
            monacoEditor.onDidChangeModelContent(() => {
                latestInitialCss = monacoEditor.getValue();
                onCssChanged(latestInitialCss);
            });
            onCssChanged(latestInitialCss);
        };

        if (window.monaco) {
            mount(window.monaco);
            return;
        }
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/loader.js";
        s.async = true;
        s.onerror = () => { clearTimeout(fallbackTimer); activateNativeEditor(); };
        s.onload = () => {
            try {
                window.require.config({ paths: { vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs" } });
                window.require(["vs/editor/editor.main"], m => { window.monaco = m; mount(m); });
            } catch { clearTimeout(fallbackTimer); activateNativeEditor(); }
        };
        document.head.appendChild(s);
    }

    function initEditor() {
        if (isMobileTouch) activateNativeEditor();
        else initMonacoEditor();
    }

    editorModeBtn?.addEventListener("click", () => {
        if (usingFallback) initMonacoEditor();
        else activateNativeEditor();
    });

    // Saved Themes rendering
    function renderSavedThemes() {
        sideSavedCount.textContent = `${savedThemes.length} saved`;
        if (savedThemes.length === 0) {
            savedList.innerHTML = bridge
                ? `<div class="saved-empty">No saved QuickCSS themes yet.<br/>Tap <strong>Save</strong> in the top bar to save straight into Cordium → Themes → QuickCSS Themes and apply live.</div>`
                : `<div class="saved-empty">No saved QuickCSS themes yet.<br/>Tap <strong>Save</strong> in the top bar to save into browser cache and copy to Cordium Mobile.</div>`;
            return;
        }
        savedList.innerHTML = "";
        for (const item of savedThemes) {
            const card = document.createElement("div");
            card.className = "saved-card";
            card.innerHTML = `
                <div class="saved-head">
                    <span class="saved-name">${escapeHtml(item.name)}</span>
                    <span class="saved-meta">${new Date(item.updatedAt || Date.now()).toLocaleDateString()}</span>
                </div>
                <div class="saved-desc">${escapeHtml(item.description || "Saved QuickCSS theme")}</div>
                <div class="saved-actions">
                    <button type="button" class="tb-btn" data-act="load">Load</button>
                    <button type="button" class="tb-btn tb-btn-primary" data-act="apply">${bridge ? "Apply Live" : "Copy for Cordium"}</button>
                    <button type="button" class="tb-btn tb-btn-danger" data-act="del">Delete</button>
                </div>`;
            card.querySelector('[data-act="load"]').addEventListener("click", () => {
                setCssValue(item.css, true);
                switchMobileView("editor");
                showToast(`Loaded "${item.name}"`);
            });
            card.querySelector('[data-act="apply"]').addEventListener("click", async () => {
                if (bridge) {
                    try {
                        await bridge.applyTheme(item.id);
                        showToast(`Applied "${item.name}" live!`);
                    } catch (e) { showToast(`Apply failed: ${e?.message || e}`); }
                    return;
                }
                const payload = "CORDIUM_QCSS:" + b64EncodeUtf8(JSON.stringify({ v: 1, name: item.name, description: item.description, css: item.css, theme: item.theme, icons: item.icons || {} }));
                try { await navigator.clipboard.writeText(payload); showToast(`Copied "${item.name}" — tap Import in Cordium`); } catch { showToast("Clipboard copy failed"); }
            });
            card.querySelector('[data-act="del"]').addEventListener("click", async () => {
                if (!confirm(`Delete "${item.name}"?`)) return;
                if (bridge) {
                    try {
                        const res = await bridge.deleteTheme(item.id);
                        savedThemes = Array.isArray(res?.savedThemes) ? res.savedThemes : savedThemes.filter(t => t.id !== item.id);
                        renderSavedThemes();
                        showToast(`Deleted "${item.name}"`);
                    } catch (e) { showToast(`Delete failed: ${e?.message || e}`); }
                    return;
                }
                savedThemes = savedThemes.filter(t => t.id !== item.id);
                writeJson(STORAGE.saved, savedThemes);
                renderSavedThemes();
            });
            savedList.appendChild(card);
        }
    }

    // Save Modal
    function openSaveModal() {
        const css = getCss();
        const compiled = compileCssToTheme(css);
        $("save-name").value = compiled.theme.name;
        $("save-desc").value = compiled.theme.description;
        $("save-stats").textContent = `${compiled.semCount} Android semantic tokens, ${compiled.rawCount} raw colors & ${compiled.iconCount} custom icons compiled${compiled.theme.background ? " + background image" : ""}.`;
        $("save-modal").hidden = false;
    }

    function downloadFile(filename, content, mime) {
        const blob = new Blob([content], { type: mime });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    $("btn-open-save").addEventListener("click", openSaveModal);
    $("btn-save-cancel").addEventListener("click", () => { $("save-modal").hidden = true; });
    $("save-modal").addEventListener("click", e => { if (e.target.id === "save-modal") $("save-modal").hidden = true; });
    $("btn-download-json").addEventListener("click", () => {
        const name = $("save-name").value.trim() || "Cordium Theme";
        const desc = $("save-desc").value.trim();
        const { theme } = compileCssToTheme(getCss(), { name, description: desc });
        downloadFile(`${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`, JSON.stringify(theme, null, 2), "application/json");
    });
    $("btn-download-css").addEventListener("click", () => {
        const name = $("save-name").value.trim() || "cordium-theme";
        downloadFile(`${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.theme.css`, getCss(), "text/css");
    });
    async function rasterizeSvgIconsForAndroid(iconsMap) {
        const out = {};
        for (const [k, rawUri] of Object.entries(iconsMap || {})) {
            const uri = String(rawUri || "").trim();
            if (!uri.toLowerCase().startsWith("data:image/svg+xml")) {
                out[k] = uri;
                continue;
            }
            try {
                const png = await new Promise((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => {
                        const c = document.createElement("canvas");
                        c.width = 64;
                        c.height = 64;
                        const ctx = c.getContext("2d");
                        if (!ctx) return reject(new Error("Canvas unavailable"));
                        ctx.drawImage(img, 0, 0, 64, 64);
                        resolve(c.toDataURL("image/png"));
                    };
                    img.onerror = () => reject(new Error("SVG load failed"));
                    img.src = uri;
                });
                out[k] = png;
            } catch {
                // Skip invalid SVG rather than sending unrenderable data URI to Android
            }
        }
        return out;
    }

    $("btn-save-confirm").addEventListener("click", async () => {
        const css = getCss();
        const name = $("save-name").value.trim() || "My QuickCSS Theme";
        const description = $("save-desc").value.trim() || "Created in Cordium QuickCSS Studio";
        const { theme, icons: rawIcons } = compileCssToTheme(css, { name, description });
        const icons = await rasterizeSvgIconsForAndroid(rawIcons);
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || `theme-${Date.now()}`;
        const entry = { id, name, description, css, theme, icons, updatedAt: Date.now() };
        const icTxt = Object.keys(icons).length ? ` + ${Object.keys(icons).length} icons` : "";
        if (bridge) {
            try {
                const res = await bridge.saveTheme({ name, description, css, theme, icons });
                savedThemes = Array.isArray(res?.savedThemes) ? res.savedThemes : [entry, ...savedThemes.filter(t => t.id !== id)];
                renderSavedThemes();
                showToast(`Saved & applied "${name}"${icTxt} live in Cordium!`);
            } catch (e) {
                showToast(`Save failed: ${e?.message || e}`);
            }
            $("save-modal").hidden = true;
            return;
        }
        savedThemes = [entry, ...savedThemes.filter(t => t.id !== id)].slice(0, 40);
        writeJson(STORAGE.saved, savedThemes);
        localStorage.setItem(STORAGE.draft, css);
        renderSavedThemes();
        const payload = "CORDIUM_QCSS:" + b64EncodeUtf8(JSON.stringify({ v: 1, name, description, css, theme, icons }));
        try {
            await navigator.clipboard.writeText(payload);
            showToast(`Saved "${name}"${icTxt} & copied! Open Cordium → Themes → Import`);
        } catch {
            showToast(`Saved "${name}" in browser cache`);
        }
        $("save-modal").hidden = true;
    });

    // Import .css / .json
    $("btn-import-json").addEventListener("click", () => $("import-file-input").click());
    $("import-file-input").addEventListener("change", async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        if (file.name.endsWith(".json")) {
            try {
                const j = JSON.parse(text);
                const lines = [`/* @name ${j.name || "Imported Theme"} */`, `/* @description ${j.description || ""} */`, "", ":root {"];
                if (j.semanticColors?.BACKGROUND_PRIMARY?.[0]) lines.push(`    --background-primary: ${j.semanticColors.BACKGROUND_PRIMARY[0]};`);
                if (j.semanticColors?.BACKGROUND_SECONDARY?.[0]) lines.push(`    --background-secondary: ${j.semanticColors.BACKGROUND_SECONDARY[0]};`);
                if (j.semanticColors?.BACKGROUND_TERTIARY?.[0]) lines.push(`    --background-tertiary: ${j.semanticColors.BACKGROUND_TERTIARY[0]};`);
                if (j.semanticColors?.TEXT_NORMAL?.[0]) lines.push(`    --text-normal: ${j.semanticColors.TEXT_NORMAL[0]};`);
                if (j.semanticColors?.TEXT_MUTED?.[0]) lines.push(`    --text-muted: ${j.semanticColors.TEXT_MUTED[0]};`);
                if (j.semanticColors?.HEADER_PRIMARY?.[0]) lines.push(`    --header-primary: ${j.semanticColors.HEADER_PRIMARY[0]};`);
                if (j.rawColors?.BRAND_500) lines.push(`    --brand-500: ${j.rawColors.BRAND_500};`);
                lines.push("}");
                setCssValue(lines.join("\n"), true);
            } catch { showToast("Invalid JSON theme"); return; }
        } else {
            setCssValue(text, true);
        }
        e.target.value = "";
        showToast(`Imported ${file.name}`);
    });

    // Tabs & Split Handle
    function switchSideTab(tab) {
        document.querySelectorAll("[data-stab]").forEach(b => b.classList.toggle("is-active", b.dataset.stab === tab));
        document.querySelectorAll(".side-panel").forEach(p => p.classList.toggle("is-active", p.id === `panel-${tab}`));
        if (tab === "preview") requestAnimationFrame(applyPreviewScale);
    }
    function switchMobileView(view) {
        document.body.dataset.mobileView = view;
        document.querySelectorAll("[data-mview]").forEach(b => b.classList.toggle("is-active", b.dataset.mview === view));
        if (view !== "editor") switchSideTab(view);
        else requestAnimationFrame(() => monacoEditor?.layout());
    }
    document.querySelectorAll("[data-stab]").forEach(b => b.addEventListener("click", () => switchSideTab(b.dataset.stab)));
    document.querySelectorAll("[data-mview]").forEach(b => b.addEventListener("click", () => switchMobileView(b.dataset.mview)));
    document.querySelectorAll("[data-pv-mode]").forEach(b => b.addEventListener("click", () => {
        previewMode = b.dataset.pvMode;
        document.querySelectorAll("[data-pv-mode]").forEach(x => x.classList.toggle("is-active", x === b));
        updatePreview(getCss());
    }));

    $("btn-side-toggle").addEventListener("click", () => {
        const hidden = $("side-pane").classList.toggle("is-hidden");
        $("split-handle").classList.toggle("is-hidden", hidden);
        $("btn-side-toggle").classList.toggle("is-active", !hidden);
        requestAnimationFrame(() => { monacoEditor?.layout(); applyPreviewScale(); });
    });

    // Draggable split divider
    const splitHandle = $("split-handle");
    const sidePane = $("side-pane");
    splitHandle.addEventListener("pointerdown", e => {
        e.preventDefault();
        splitHandle.setPointerCapture(e.pointerId);
        splitHandle.classList.add("is-dragging");
        const startX = e.clientX;
        const startW = sidePane.getBoundingClientRect().width;
        const onMove = ev => {
            const next = Math.min(620, Math.max(300, Math.round(startW + (startX - ev.clientX))));
            sidePane.style.width = `${next}px`;
            monacoEditor?.layout();
            applyPreviewScale();
        };
        const onUp = () => {
            splitHandle.classList.remove("is-dragging");
            splitHandle.removeEventListener("pointermove", onMove);
            splitHandle.removeEventListener("pointerup", onUp);
        };
        splitHandle.addEventListener("pointermove", onMove);
        splitHandle.addEventListener("pointerup", onUp);
    });

    // Toolbar Actions
    $("btn-format").addEventListener("click", () => {
        if (monacoEditor) void monacoEditor.getAction("editor.action.formatDocument")?.run();
        else showToast("Auto-format available when Monaco loads");
    });
    $("btn-undo").addEventListener("click", () => {
        if (!undoStack.length) return;
        redoStack.push(getCss());
        const prev = undoStack.pop();
        writeJson(STORAGE.history, undoStack.slice(-10));
        syncHistoryButtons();
        setCssValue(prev, false);
    });
    $("btn-redo").addEventListener("click", () => {
        if (!redoStack.length) return;
        undoStack.push(getCss());
        const next = redoStack.pop();
        writeJson(STORAGE.history, undoStack.slice(-10));
        syncHistoryButtons();
        setCssValue(next, false);
    });
    $("btn-copy").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(getCss()); showToast("Copied CSS"); } catch { showToast("Copy failed"); }
    });
    $("btn-clear").addEventListener("click", () => {
        if (!getCss().trim() || !confirm("Clear QuickCSS editor?")) return;
        setCssValue("", true);
    });

    // AI Config UI (auto-linked to AI Command plugin when inside Cordium!)
    function refreshAiHeader() {
        if (bridge && bridgeAiConfig) {
            $("btn-ai-cfg").hidden = true;
            $("ai-config-bar").hidden = true;
            aiModelLabel.textContent = bridgeAiConfig.hasKey
                ? `AI Command · ${bridgeAiConfig.providerLabel} · ${bridgeAiConfig.model || "no model"}`
                : `Set key in Plugins → AI Command (${bridgeAiConfig.providerLabel})`;
            return;
        }
        $("cfg-provider").value = aiConfig.provider || "gemini";
        $("cfg-model").value = aiConfig.model || "";
        $("cfg-key").value = aiConfig.apiKey || "";
        aiModelLabel.textContent = aiConfig.apiKey && aiConfig.model ? `${aiConfig.provider} · ${aiConfig.model}` : "Tap API to add key";
    }
    $("ai-model-select")?.addEventListener("change", async e => {
        if (!bridge) return;
        const nextModel = e.target.value;
        if (!nextModel) return;
        try {
            bridgeAiConfig = await bridge.setModel(nextModel);
            refreshAiHeader();
            showToast(`Model set to ${nextModel}`);
        } catch { /* ignore */ }
    });
    $("btn-ai-cfg").addEventListener("click", () => { $("ai-config-bar").hidden = !$("ai-config-bar").hidden; });
    $("btn-cfg-save").addEventListener("click", () => {
        aiConfig = {
            provider: $("cfg-provider").value,
            model: $("cfg-model").value.trim() || "gemini-2.0-flash",
            apiKey: $("cfg-key").value.trim(),
        };
        writeJson(STORAGE.aiCfg, aiConfig);
        refreshAiHeader();
        $("ai-config-bar").hidden = true;
        showToast("AI config saved to browser cache");
    });

    // AI Provider caller (mirrors Cordium Mobile providers.ts)
    async function callAi(messages, signal) {
        if (bridge) {
            const res = await bridge.runAiChat(messages);
            if (!res || !res.ok) throw new Error(res?.error || "AI Command request failed.");
            return String(res.text || "");
        }
        const key = (aiConfig.apiKey || "").replace(/^Bearer\s+/i, "").trim();
        const model = (aiConfig.model || "").trim();
        const p = aiConfig.provider || "gemini";
        if (!key) throw new Error("Add your API key via the API button above.");
        if (!model) throw new Error("Set a model ID via the API button above.");

        if (p === "anthropic") {
            const sys = messages.filter(m => m.role === "system").map(m => m.content).join("\n\n");
            const body = {
                model, max_tokens: 4096, system: sys,
                messages: messages.filter(m => m.role !== "system").map(m => ({
                    role: m.role,
                    content: Array.isArray(m.content)
                        ? m.content.map(pt => pt.type === "text" ? pt : { type: "image", source: { type: "url", url: pt.image_url.url } })
                        : m.content
                })),
            };
            const res = await fetch("https://api.anthropic.com/v1/messages", {
                method: "POST", signal,
                headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
                body: JSON.stringify(body),
            });
            const j = await res.json();
            if (!res.ok) throw new Error(j?.error?.message || `HTTP ${res.status}`);
            return (j.content || []).filter(c => c.type === "text").map(c => c.text).join("\n");
        }

        if (p === "gemini") {
            const sys = messages.filter(m => m.role === "system").map(m => m.content).join("\n\n");
            const contents = messages.filter(m => m.role !== "system").map(m => {
                if (typeof m.content === "string") {
                    return { role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] };
                }
                const parts = m.content.map(pt => {
                    if (pt.type === "text") return { text: pt.text };
                    const dataUrl = String(pt.image_url?.url || "");
                    const dm = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
                    if (dm) return { inlineData: { mimeType: dm[1], data: dm[2] } };
                    return { text: "[image]" };
                });
                return { role: m.role === "assistant" ? "model" : "user", parts };
            });
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
                method: "POST", signal,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ systemInstruction: sys ? { parts: [{ text: sys }] } : undefined, contents, generationConfig: { temperature: 0.25 } }),
            });
            const j = await res.json();
            if (!res.ok) throw new Error(j?.error?.message || `HTTP ${res.status}`);
            return j?.candidates?.[0]?.content?.parts?.map(pt => pt.text || "").join("") || "";
        }

        const endpoints = {
            openai: "https://api.openai.com/v1/chat/completions",
            openrouter: "https://openrouter.ai/api/v1/chat/completions",
            tokenrouter: "https://api.tokenrouter.io/v1/chat/completions",
            groq: "https://api.groq.com/openai/v1/chat/completions",
        };
        const url = endpoints[p] || endpoints.openai;
        const doPost = target => fetch(target, {
            method: "POST", signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
            body: JSON.stringify({ model, messages, temperature: 0.25 }),
        });
        let res;
        try {
            res = await doPost(url);
            if (p === "tokenrouter" && (res.status === 404 || res.status >= 500)) res = await doPost(url.replace("api.tokenrouter.io", "api.tokenrouter.com"));
        } catch (e) {
            if (p === "tokenrouter") res = await doPost(url.replace("api.tokenrouter.io", "api.tokenrouter.com"));
            else throw e;
        }
        const j = await res.json();
        if (!res.ok) throw new Error(j?.error?.message || `HTTP ${res.status}`);
        return j?.choices?.[0]?.message?.content || "";
    }

    // Exact 10 Design Skills + XML tool loop from PC browser/monaco.ts
    const SKILLS = window.CORDIUM_DESIGN_SKILLS || [];
    const SKILL_INDEX_TEXT = SKILLS.map(s => `  - ${s.name}: ${s.shortDesc}`).join("\n");
    const AGENT_SYSTEM_PROMPT = `You are the Cordium QuickCSS Studio Agent running in the user's browser with live access to the CSS editor, live Shadow DOM Discord preview, Android token compiler, and bundled design skills via XML tools.

THINKING:
- Plan briefly inside <think>...</think> before calling tools or writing CSS.

AVAILABLE DESIGN SKILLS (load on demand with <load_skill name="..." />):
${SKILL_INDEX_TEXT}

RULES:
1. Load <load_skill name="discord-theming" /> and <load_skill name="design-examples" /> before writing themes. Load <load_skill name="css-icons" /> whenever the user asks for custom icons.
2. Put core palette colors in :root { ... } using Discord CSS custom properties (--background-base-lowest, --background-tertiary, --background-secondary, --background-secondary-alt, --background-primary, --background-floating, --channeltextarea-background, --border-subtle, --border-normal, --header-primary, --header-secondary, --text-normal, --text-muted, --interactive-normal, --interactive-hover, --interactive-active, --brand-500) so Cordium Mobile compiles them directly to Android spec 2 JSON! Include /* @name ... */ and /* @description ... */ comments at the top.
3. For custom icons, write --icon-<AssetName>: url("data:image/svg+xml,..."); (24x24, pure white stroke='%23ffffff') inside :root { ... }. Verify asset names with <query_assets /> first. On Save, QuickCSS Studio automatically rasterizes them to 64x64 transparent PNGs for Android Discord!
4. NEVER dump CSS code blocks in chat! ALWAYS write your CSS directly into the editor using <apply_css mode="replace|append">, <patch_css>, or <edit_lines>. After editing the editor, reply with ONLY a concise 2-4 line summary of what changed (no full CSS dump, no tool tags, no <think> tags).
5. Output plain XML tool tags only (never DSML tags).

TOOLS:
- <list_skills />
- <load_skill name="..." />
- <inspect_layout /> — dumps live running Discord layout, theme, channel & verified icon names
- <parse_ui /> — dumps semantic live Discord surface, token & asset tree
- <get_css_vars filter="..." limit="100" offset="0" /> — dumps ALL live Discord SemanticColor, RawColor, TextStyleSheet typography & layout tokens (paginated)
- <query_assets filter="..." limit="60" offset="0" /> — browses ALL registered icon assets in this Discord APK build (paginated with totalMatching & hasMore)
- <read_css start="1" end="200" /> — reads the live editor with line numbers
- <edit_lines start="1" end="20">/* new css */</edit_lines> — replaces 1-indexed inclusive line range in the editor
- <verify_css>/* css */</verify_css>
- <patch_css><find>old</find><replace>new</replace></patch_css>
- <apply_css mode="append|replace">/* css */</apply_css>`;

    const TOOL_NAMES = "list_skills|load_skill|inspect_layout|parse_ui|get_css_vars|query_assets|read_css|edit_lines|verify_css|patch_css|apply_css";
    const TOOL_NAME_SET = new Set(TOOL_NAMES.split("|"));
    // Handles DeepSeek DSML tool syntax (<｜DSML｜invoke name="...">) just like PC browser/monaco.ts
    const DSML_PREFIX = "(?:\\s*[|｜]\\s*)+DSML(?:\\s*[|｜]\\s*)+";
    const decodeXml = s => String(s || "")
        .replace(/&quot;/gi, '"').replace(/&#34;/g, '"')
        .replace(/&apos;/gi, "'").replace(/&#39;/g, "'")
        .replace(/&lt;/gi, "<").replace(/&gt;/g, ">").replace(/&amp;/gi, "&");
    const parseAttrs = raw => {
        const attrs = {};
        const ar = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let am;
        while ((am = ar.exec(raw || "")) !== null) attrs[am[1]] = decodeXml(am[2] ?? am[3] ?? "");
        return attrs;
    };
    const stripThink = s => String(s || "").replace(/<(think|thinking|reasoning|thought)[\s\S]*?<\/\1\s*>/gi, "").replace(/<(think|thinking|reasoning|thought)[\s\S]*$/i, "");
    const extractThoughts = s => {
        const out = [];
        const re = /<(think|thinking|reasoning|thought)>([\s\S]*?)<\/\1\s*>/gi;
        let m;
        while ((m = re.exec(String(s || ""))) !== null) if (m[2].trim()) out.push(m[2].trim());
        return out;
    };
    const parseTools = s => {
        const clean = stripThink(s);
        const calls = [];
        // 1. Standard XML tool tags
        const re = new RegExp(`<(${TOOL_NAMES})(\\s[^>]*)?(?:\\/>|>([\\s\\S]*?)<\\/\\1>)`, "gi");
        let m;
        while ((m = re.exec(clean)) !== null) {
            const name = m[1].toLowerCase();
            const rawBody = (m[3] || "").trim();
            calls.push({ name, attrs: parseAttrs(m[2] || ""), body: name === "patch_css" ? rawBody : decodeXml(rawBody) });
        }
        // 2. DeepSeek DSML tool tags
        const parseDsmlParams = block => {
            const attrs = {};
            const pr = new RegExp(`<${DSML_PREFIX}parameter\\s+([^>]*)>([\\s\\S]*?)<\\/${DSML_PREFIX}parameter\\s*>`, "gi");
            let pm;
            while ((pm = pr.exec(block)) !== null) {
                const pa = parseAttrs(pm[1] || "");
                if (pa.name) attrs[pa.name] = decodeXml((pm[2] || "").trim());
            }
            return { attrs, body: attrs.css || attrs.code || attrs.content || "" };
        };
        const dsmlSelf = new RegExp(`<${DSML_PREFIX}invoke\\s+([^>]*?)\\/>`, "gi");
        const dsmlBlock = new RegExp(`<${DSML_PREFIX}invoke\\s+([^>]*?)(?<!\\/)>([\\s\\S]*?)<\\/${DSML_PREFIX}invoke\\s*>`, "gi");
        while ((m = dsmlSelf.exec(clean)) !== null) {
            const ra = parseAttrs(m[1] || "");
            const name = (ra.name || "").trim().toLowerCase();
            if (!TOOL_NAME_SET.has(name)) continue;
            delete ra.name;
            calls.push({ name, attrs: ra, body: "" });
        }
        while ((m = dsmlBlock.exec(clean)) !== null) {
            const ra = parseAttrs(m[1] || "");
            const name = (ra.name || "").trim().toLowerCase();
            if (!TOOL_NAME_SET.has(name)) continue;
            delete ra.name;
            const { attrs: pa, body } = parseDsmlParams(m[2] || "");
            calls.push({ name, attrs: { ...ra, ...pa }, body });
        }
        return calls;
    };
    const stripTools = s => stripThink(s)
        .replace(new RegExp(`<(${TOOL_NAMES})(\\s[^>]*)?(?:\\/>|>([\\s\\S]*?)<\\/\\1>)`, "gi"), "")
        .replace(new RegExp(`<${DSML_PREFIX}invoke\\s+[^>]*>[\\s\\S]*?<\\/${DSML_PREFIX}invoke\\s*>`, "gi"), "")
        .replace(new RegExp(`<${DSML_PREFIX}parameter\\s+[^>]*>[\\s\\S]*?<\\/${DSML_PREFIX}parameter\\s*>`, "gi"), "")
        .replace(new RegExp(`<\\/?${DSML_PREFIX}[a-zA-Z0-9_-]*[^>]*>`, "gi"), "")
        .replace(/<\/?(?:tool_call|function_calls|invoke|parameter)[^>]*>/gi, "")
        .trim();

    async function execTool(call) {
        if (call.name === "list_skills") {
            return { ok: true, summary: `${SKILLS.length} skills`, xml: `<tool_result ok="true">${JSON.stringify(SKILLS.map(s => ({ name: s.name, shortDesc: s.shortDesc })))}</tool_result>` };
        }
        if (call.name === "load_skill") {
            const sk = SKILLS.find(s => s.name.toLowerCase() === (call.attrs.name || call.body).toLowerCase());
            if (!sk) return { ok: false, summary: "not found", xml: `<tool_result ok="false">Unknown skill</tool_result>` };
            return { ok: true, summary: sk.name, detail: sk.body, xml: `<tool_result ok="true" skill="${sk.name}">\n${sk.body}\n</tool_result>` };
        }
        if (call.name === "inspect_layout") {
            if (bridge) {
                const layout = await bridge.inspectLayout();
                return { ok: true, summary: `${layout.theme} · live`, xml: `<tool_result ok="true">${JSON.stringify(layout)}</tool_result>` };
            }
            return { ok: true, summary: "preview only", xml: `<tool_result ok="true">Standalone preview mode (no live Cordium bridge).</tool_result>` };
        }
        if (call.name === "parse_ui") {
            if (bridge) {
                const ui = await bridge.parseUi();
                return { ok: true, summary: `${ui.nodeCount || 0} nodes`, detail: ui.tree, xml: `<tool_result ok="true">${JSON.stringify(ui)}</tool_result>` };
            }
            return { ok: true, summary: "preview only", xml: `<tool_result ok="true">Standalone preview mode (no live Cordium bridge).</tool_result>` };
        }
        if (call.name === "query_assets") {
            if (bridge) {
                const res = await bridge.queryAssets(
                    call.attrs.filter || call.body || "",
                    Number(call.attrs.limit) || 60,
                    Number(call.attrs.offset) || 0
                );
                return { ok: true, summary: `${res.returned ?? res.count}/${res.totalMatching ?? res.count} icons`, xml: `<tool_result ok="true">${JSON.stringify(res)}</tool_result>` };
            }
            return { ok: false, summary: "no bridge", xml: `<tool_result ok="false">query_assets requires live Cordium bridge.</tool_result>` };
        }
        if (call.name === "read_css") {
            const lines = getCss().split("\n");
            const start = Math.max(1, Number(call.attrs.start || call.attrs.start_line) || 1);
            const end = Math.min(lines.length, Number(call.attrs.end || call.attrs.end_line) || lines.length);
            const numbered = lines.slice(start - 1, end).map((l, i) => `${start + i}| ${l}`).join("\n");
            return { ok: true, summary: `${lines.length} lines`, xml: `<tool_result ok="true" lines="${lines.length}">\n${numbered}\n</tool_result>` };
        }
        if (call.name === "edit_lines") {
            const start = Math.max(1, Number(call.attrs.start || call.attrs.start_line) || 0);
            const end = Math.max(start, Number(call.attrs.end || call.attrs.end_line) || start);
            if (!start) return { ok: false, summary: "bad range", xml: `<tool_result ok="false">Missing start line</tool_result>` };
            const cur = getCss();
            const lines = cur ? cur.split("\n") : [];
            const repl = call.body.replace(/^```css\s*|\s*```$/gi, "");
            const replLines = repl ? repl.split("\n") : [];
            const next = [...lines.slice(0, Math.min(start, lines.length + 1) - 1), ...replLines, ...lines.slice(Math.min(end, lines.length))].join("\n").trimEnd() + "\n";
            setCssValue(next, true);
            const c = compileCssToTheme(next);
            showToast(`Updated lines ${start}-${end} (${c.semCount} tokens)`);
            return { ok: true, applied: true, summary: `L${start}-${end}`, xml: `<tool_result ok="true">Replaced lines ${start}-${end} in editor (${c.semCount} Android tokens live, ${c.iconCount} icons).</tool_result>` };
        }
        if (call.name === "get_css_vars") {
            if (bridge) {
                const live = await bridge.getCssVars(
                    call.attrs.filter || call.body || "",
                    Number(call.attrs.limit) || 100,
                    Number(call.attrs.offset) || 0
                );
                return { ok: true, summary: `${live.returned ?? live.count}/${live.totalMatching ?? live.count} tokens`, xml: `<tool_result ok="true">${JSON.stringify(live)}</tool_result>` };
            }
            const c = compileCssToTheme(getCss());
            return { ok: true, summary: `${c.mappedCount} mapped`, xml: `<tool_result ok="true">${JSON.stringify(c.vars)}</tool_result>` };
        }
        if (call.name === "verify_css") {
            const c = compileCssToTheme(call.body || getCss());
            return { ok: true, summary: `${c.semCount} Android tokens`, xml: `<tool_result ok="true">${JSON.stringify({ mappedCount: c.mappedCount, semanticTokens: Object.keys(c.theme.semanticColors) })}</tool_result>` };
        }
        if (call.name === "patch_css") {
            const fm = call.body.match(/<find>([\s\S]*?)<\/find>/i);
            const rm = call.body.match(/<replace>([\s\S]*?)<\/replace>/i);
            if (!fm || !rm) return { ok: false, summary: "bad syntax", xml: `<tool_result ok="false">Use <find> and <replace></tool_result>` };
            const cur = getCss();
            const f = fm[1].replace(/^\n|\n$/g, "");
            if (!cur.includes(f)) return { ok: false, summary: "not found", xml: `<tool_result ok="false">Snippet not found</tool_result>` };
            const next = cur.replace(f, rm[1].replace(/^\n|\n$/g, ""));
            setCssValue(next, true);
            const c = compileCssToTheme(next);
            showToast(`Patched editor (${c.semCount} tokens${c.iconCount ? `, ${c.iconCount} icons` : ""})`);
            return { ok: true, applied: true, summary: `${c.semCount} tokens`, xml: `<tool_result ok="true">Patched editor (${c.semCount} Android tokens live, ${c.iconCount} icons).</tool_result>` };
        }
        if (call.name === "apply_css") {
            const snip = call.body.replace(/^```css\s*|\s*```$/gi, "").trim();
            const next = call.attrs.mode === "append" && getCss().trim() ? `${getCss().trimEnd()}\n\n${snip}\n` : `${snip}\n`;
            setCssValue(next, true);
            const c = compileCssToTheme(next);
            showToast(`Applied to editor (${c.semCount} tokens${c.iconCount ? `, ${c.iconCount} icons` : ""})`);
            return { ok: true, applied: true, summary: `${c.semCount} tokens`, xml: `<tool_result ok="true">Applied directly to editor (${c.semCount} Android tokens live, ${c.iconCount} icons).</tool_result>` };
        }
        return { ok: false, summary: "unknown", xml: `<tool_result ok="false">Unknown tool</tool_result>` };
    }

    function renderMessages() {
        messagesEl.innerHTML = "";
        if (!memory.length) {
            const w = document.createElement("div");
            w.className = "ai-welcome";
            w.innerHTML = `<div><div class="ai-welcome-title">Style Discord themes with AI</div><div class="ai-welcome-desc">Uses all 10 Cordium design skills (unslop, apple-design, astryx, midnight, Dark Matter &amp; more). Changes update the live preview immediately.</div></div><div class="ai-starters"><div class="ai-starter-label">Try a prompt</div></div>`;
            const list = w.querySelector(".ai-starters");
            for (const p of STARTER_PROMPTS) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "ai-starter";
                btn.innerHTML = `<span>${escapeHtml(p)}</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>`;
                btn.addEventListener("click", () => { aiInput.value = p; void handleSend(); });
                list.appendChild(btn);
            }
            messagesEl.appendChild(w);
            return;
        }
        for (const msg of memory) {
            const card = document.createElement("div");
            card.className = `ai-msg ${msg.role === "user" ? "ai-msg-user" : "ai-msg-assistant"}`;
            if (msg.thoughts?.length) {
                const g = document.createElement("div");
                g.className = "ai-think-group";
                g.innerHTML = `<button type="button" class="ai-think-toggle"><svg class="ai-think-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg><span>Thought</span></button><div class="ai-think-panel">${escapeHtml(msg.thoughts.join("\n\n"))}</div>`;
                g.querySelector("button").addEventListener("click", () => g.classList.toggle("is-open"));
                card.appendChild(g);
            }
            if (msg.tools?.length) {
                const g = document.createElement("div");
                g.className = "ai-trace-group";
                g.innerHTML = `<button type="button" class="ai-trace-toggle"><svg class="ai-trace-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg><span>Used ${msg.tools.length} step${msg.tools.length === 1 ? "" : "s"}</span></button><div class="ai-trace-list"></div>`;
                g.querySelector("button").addEventListener("click", () => g.classList.toggle("is-open"));
                const list = g.querySelector(".ai-trace-list");
                for (const t of msg.tools) {
                    const row = document.createElement("div");
                    row.className = `ai-tool-row ${t.ok ? "is-ok" : "is-fail"}${t.name === "load_skill" ? " is-skill" : ""}`;
                    row.innerHTML = `<div class="ai-tool-row-head"><span class="ai-tool-left"><span class="ai-tool-label">${escapeHtml(t.name)}</span></span><span class="ai-tool-detail">${escapeHtml(t.summary)}</span></div>`;
                    list.appendChild(row);
                }
                card.appendChild(g);
            }
            if (msg.content) {
                if (msg.role === "assistant" && window.cordiumRenderMarkdown) {
                    card.appendChild(window.cordiumRenderMarkdown(stripTools(msg.content), {
                        onInsertCss: snip => setCssValue(getCss().trim() ? `${getCss().trimEnd()}\n\n${snip.trim()}\n` : `${snip.trim()}\n`, true)
                    }));
                } else {
                    const d = document.createElement("div");
                    d.textContent = msg.content;
                    card.appendChild(d);
                }
            }
            messagesEl.appendChild(card);
        }
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    async function handleSend() {
        if (busy) return;
        const text = aiInput.value.trim();
        if (!text && !pendingImages.length) return;
        if (bridge) {
            bridgeAiConfig = await bridge.getAiConfig();
            refreshAiHeader();
            if (!bridgeAiConfig.hasKey) {
                showToast("Configure API key in Plugins → AI Command first");
                return;
            }
        } else if (!aiConfig.apiKey) {
            $("ai-config-bar").hidden = false;
            showToast("Add your API key first");
            return;
        }
        aiInput.value = "";
        const imgs = [...pendingImages];
        pendingImages = [];
        $("ai-attachments").innerHTML = "";
        $("ai-attachments").classList.remove("has-items");

        memory.push({ role: "user", content: text || "Style based on this image", images: imgs.length ? imgs : undefined, ts: Date.now() });
        writeJson(STORAGE.aiMem, memory.slice(-24));
        if (bridge) void bridge.setAiMemory(memory.slice(-24)).catch(() => {});
        renderMessages();

        const conv = [
            { role: "system", content: AGENT_SYSTEM_PROMPT + `\n\nCURRENT CSS:\n\`\`\`css\n${getCss()}\n\`\`\`` },
            ...memory.slice(-12).map(m => ({
                role: m.role,
                content: m.role === "user" && m.images?.length
                    ? [{ type: "text", text: m.content }, ...m.images.map(im => ({ type: "image_url", image_url: { url: im.dataUrl } }))]
                    : (m.role === "assistant" ? stripTools(m.content) : m.content)
            }))
        ];

        busy = true;
        abortCtrl = new AbortController();
        btnSend.disabled = true;
        btnStop.style.display = "inline-flex";
        statusLine.classList.add("is-visible");
        statusText.textContent = "Planning...";

        const thoughts = [];
        const traces = [];
        let finalReply = "";
        let appliedAny = false;
        let autoAppliedFence = false;
        try {
            for (let turn = 0; turn < 10; turn++) {
                const reply = await callAi(conv, abortCtrl.signal);
                thoughts.push(...extractThoughts(reply));
                const calls = parseTools(reply);
                if (!calls.length) {
                    const cleaned = stripTools(reply);
                    // Fallback: if the model dumped a full CSS block in chat instead of calling <apply_css>,
                    // apply it directly to the editor so it never gets stuck in chat!
                    const cssFence = cleaned.match(/```css\s*\n([\s\S]*?)```/i);
                    const fenceBody = cssFence?.[1]?.trim() || "";
                    if (!appliedAny && fenceBody && /(:root|--background-|--icon-)/.test(fenceBody) && fenceBody.includes("{")) {
                        const mode = /@name\b|:root\b/.test(fenceBody) ? "replace" : "append";
                        const next = mode === "append" && getCss().trim()
                            ? `${getCss().trimEnd()}\n\n${fenceBody}\n`
                            : `${fenceBody}\n`;
                        setCssValue(next, true);
                        const c = compileCssToTheme(next);
                        traces.push({ name: "apply_css", summary: `${c.semCount} tokens (auto)`, ok: true });
                        appliedAny = true;
                        autoAppliedFence = true;
                        showToast(`Applied AI CSS to editor (${c.semCount} tokens${c.iconCount ? `, ${c.iconCount} icons` : ""})`);
                        // Strip giant raw CSS dump from the chat bubble since it's now right in the editor!
                        const withoutFence = cleaned.replace(/```css\s*\n[\s\S]*?```/i, "").trim();
                        finalReply = withoutFence || `Applied directly to the editor (${c.semCount} Android tokens${c.iconCount ? `, ${c.iconCount} custom icons` : ""}). Switch to **Editor** or **Preview** to inspect, or tap **Save** to apply live.`;
                    } else {
                        finalReply = cleaned;
                    }
                    break;
                }
                conv.push({ role: "assistant", content: reply });
                const results = [];
                for (const c of calls) {
                    statusText.textContent = `Running ${c.name}...`;
                    const r = await execTool(c);
                    if (r.applied) appliedAny = true;
                    traces.push({ name: c.name, summary: r.summary, ok: r.ok });
                    results.push(r.xml);
                }
                conv.push({ role: "user", content: `<tool_results>\n${results.join("\n")}\n</tool_results>\nContinue and edit the editor directly with <apply_css>, <patch_css>, or <edit_lines> (never dump full CSS code blocks in chat). Output plain XML tool tags only.` });
            }
            if (autoAppliedFence && !finalReply) {
                finalReply = "Applied your CSS directly to the editor.";
            }
            memory.push({ role: "assistant", content: finalReply || (appliedAny ? "Updated the editor." : "Finished without editing the editor."), thoughts, tools: traces, ts: Date.now() });
            writeJson(STORAGE.aiMem, memory.slice(-24));
            if (bridge) void bridge.setAiMemory(memory.slice(-24)).catch(() => {});
            renderMessages();
        } catch (err) {
            const card = document.createElement("div");
            card.className = "ai-msg ai-msg-assistant ai-msg-error";
            card.textContent = err?.name === "AbortError" ? "Stopped." : String(err?.message || err);
            messagesEl.appendChild(card);
        } finally {
            busy = false;
            abortCtrl = null;
            btnSend.disabled = false;
            btnStop.style.display = "none";
            statusLine.classList.remove("is-visible");
        }
    }

    btnSend.addEventListener("click", () => void handleSend());
    btnStop.addEventListener("click", () => abortCtrl?.abort());
    $("btn-ai-reset").addEventListener("click", () => {
        memory = [];
        writeJson(STORAGE.aiMem, []);
        if (bridge) void bridge.setAiMemory([]).catch(() => {});
        renderMessages();
    });
    aiInput.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void handleSend(); } });

    $("btn-attach-image").addEventListener("click", () => $("ai-file-input").click());
    $("ai-file-input").addEventListener("change", e => {
        for (const f of Array.from(e.target.files || []).slice(0, 3)) {
            if (!f.type.startsWith("image/")) continue;
            const reader = new FileReader();
            reader.onload = () => {
                pendingImages.push({ name: f.name, dataUrl: String(reader.result || "") });
                const strip = $("ai-attachments");
                strip.classList.add("has-items");
                const chip = document.createElement("div");
                chip.className = "ai-attach-chip";
                chip.innerHTML = `<img src="${String(reader.result || "")}" alt="" />`;
                strip.appendChild(chip);
            };
            reader.readAsDataURL(f);
        }
        e.target.value = "";
    });

    $("ai-lightbox").addEventListener("click", () => $("ai-lightbox").classList.remove("is-open"));

    syncHistoryButtons();
    refreshAiHeader();
    renderSavedThemes();
    renderMessages();
    initEditor();

    // Hydrate from live Cordium Mobile bridge when embedded inside Discord Android
    if (bridge) {
        const sheetBtn = $("btn-sheet-mode");
        const isSheetNow = new URLSearchParams(location.search).get("sheet") === "1";
        if (sheetBtn) {
            sheetBtn.hidden = false;
            sheetBtn.classList.toggle("is-active", isSheetNow);
            sheetBtn.title = isSheetNow ? "Expand to full-screen" : "Switch to floating half-sheet over Discord";
            const labelSpan = sheetBtn.querySelector("span");
            if (labelSpan) labelSpan.textContent = isSheetNow ? "Full" : "Sheet";
            sheetBtn.addEventListener("click", () => {
                void bridge.setSheetMode(isSheetNow ? "full" : "sheet");
            });
        }
        const saveBtnLabel = $("btn-save-confirm");
        if (saveBtnLabel) saveBtnLabel.textContent = "Save & Apply Live";
        const modalSub = document.querySelector("#save-modal .modal-sub");
        if (modalSub) modalSub.textContent = "Connected to Cordium — saves straight into Themes → QuickCSS Themes and applies colors + custom icons live.";

        bridge.getInitialState().then(async st => {
            if (st?.aiConfig) {
                bridgeAiConfig = st.aiConfig;
                refreshAiHeader();
            }
            if (Array.isArray(st?.savedThemes)) {
                savedThemes = st.savedThemes;
                renderSavedThemes();
            }
            if (Array.isArray(st?.aiMemory)) {
                memory = st.aiMemory;
                renderMessages();
            }
            if (typeof st?.css === "string" && st.css.trim()) {
                setCssValue(st.css, false);
            }
            setVerifyBadge("Connected", "ok");
            // Fetch live models list from AI Command provider
            try {
                const mRes = await bridge.listModels();
                const sel = $("ai-model-select");
                if (sel && mRes?.ok && Array.isArray(mRes.models) && mRes.models.length > 0) {
                    sel.innerHTML = mRes.models.slice(0, 120).map(m =>
                        `<option value="${escapeHtml(m)}"${m === bridgeAiConfig?.model ? " selected" : ""}>${escapeHtml(m)}</option>`
                    ).join("");
                    sel.hidden = false;
                }
            } catch { /* ignore */ }
        }).catch(() => {});
    }
})();
