/*
 * Cordium QuickCSS Markdown Renderer
 * Direct port of PC Cordium browser/markdown.ts
 */
(() => {
    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function highlightCss(code) {
        let out = "";
        let i = 0;
        const len = code.length;
        let inBlock = false;
        while (i < len) {
            if (code[i] === "/" && code[i + 1] === "*") {
                const end = code.indexOf("*/", i + 2);
                const slice = end === -1 ? code.slice(i) : code.slice(i, end + 2);
                out += `<span class="tok-com">${escapeHtml(slice)}</span>`;
                i += slice.length;
                continue;
            }
            if (code[i] === '"' || code[i] === "'") {
                const quote = code[i];
                let j = i + 1;
                while (j < len && code[j] !== quote) {
                    if (code[j] === "\\") j++;
                    j++;
                }
                const slice = code.slice(i, Math.min(len, j + 1));
                out += `<span class="tok-str">${escapeHtml(slice)}</span>`;
                i += slice.length;
                continue;
            }
            if (code[i] === "{") { inBlock = true; out += `<span class="tok-punc">{</span>`; i++; continue; }
            if (code[i] === "}") { inBlock = false; out += `<span class="tok-punc">}</span>`; i++; continue; }
            if (code[i] === "@") {
                const m = code.slice(i).match(/^@[a-zA-Z-]+/);
                if (m) { out += `<span class="tok-at">${escapeHtml(m[0])}</span>`; i += m[0].length; continue; }
            }
            if (inBlock) {
                if (code[i] === "!") {
                    const m = code.slice(i).match(/^!important\b/i);
                    if (m) { out += `<span class="tok-imp">${escapeHtml(m[0])}</span>`; i += m[0].length; continue; }
                }
                const propMatch = code.slice(i).match(/^(--?[a-zA-Z][a-zA-Z0-9-]*)(\s*:)/);
                if (propMatch && (i === 0 || /[\s{;]/.test(code[i - 1]))) {
                    out += `<span class="tok-prop">${escapeHtml(propMatch[1])}</span><span class="tok-punc">${escapeHtml(propMatch[2])}</span>`;
                    i += propMatch[0].length;
                    continue;
                }
                const hexMatch = code.slice(i).match(/^#[0-9a-fA-F]{3,8}\b/);
                if (hexMatch) { out += `<span class="tok-hex">${escapeHtml(hexMatch[0])}</span>`; i += hexMatch[0].length; continue; }
                const fnMatch = code.slice(i).match(/^([a-zA-Z-]+)(\()/);
                if (fnMatch) { out += `<span class="tok-fn">${escapeHtml(fnMatch[1])}</span><span class="tok-punc">(</span>`; i += fnMatch[0].length; continue; }
                const numMatch = code.slice(i).match(/^-?\d+(?:\.\d+)?(px|rem|em|%|vh|vw|s|ms|deg|fr)?\b/);
                if (numMatch && (i === 0 || /[\s:,(]/.test(code[i - 1]))) {
                    out += `<span class="tok-num">${escapeHtml(numMatch[0])}</span>`;
                    i += numMatch[0].length;
                    continue;
                }
                const varMatch = code.slice(i).match(/^--[a-zA-Z0-9-]+/);
                if (varMatch) { out += `<span class="tok-var">${escapeHtml(varMatch[0])}</span>`; i += varMatch[0].length; continue; }
            } else {
                const selMatch = code.slice(i).match(/^([a-zA-Z0-9_.:#[\]*~^$|="'(),+>-]+)/);
                if (selMatch) { out += `<span class="tok-sel">${escapeHtml(selMatch[0])}</span>`; i += selMatch[0].length; continue; }
            }
            out += escapeHtml(code[i]);
            i++;
        }
        return out;
    }

    function renderInline(raw) {
        const codeSlots = [];
        let s = raw.replace(/`([^`\n]+)`/g, (_m, code) => {
            const idx = codeSlots.length;
            codeSlots.push(`<code class="md-inline-code">${escapeHtml(code)}</code>`);
            return `\u0000CODE${idx}\u0000`;
        });
        s = escapeHtml(s);
        s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label, url) => `<a class="md-link" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`);
        s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
        s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
        s = s.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx) => codeSlots[Number(idx)] ?? "");
        return s;
    }

    function isTableDivider(line) {
        const trimmed = line.trim();
        return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed) && trimmed.includes("-");
    }

    function splitTableCells(line) {
        let t = line.trim();
        if (t.startsWith("|")) t = t.slice(1);
        if (t.endsWith("|")) t = t.slice(0, -1);
        return t.split("|").map(c => c.trim());
    }

    window.cordiumRenderMarkdown = function renderMarkdown(markdown, opts) {
        const frag = document.createDocumentFragment();
        const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
        let i = 0;
        const container = document.createElement("div");
        container.className = "md-root";

        while (i < lines.length) {
            const trimmed = lines[i].trim();
            if (!trimmed) { i++; continue; }

            const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)$/);
            if (fenceMatch) {
                const lang = (fenceMatch[1] || "text").toLowerCase();
                const codeLines = [];
                i++;
                while (i < lines.length && !lines[i].trim().startsWith("```")) {
                    codeLines.push(lines[i]);
                    i++;
                }
                if (i < lines.length) i++;
                const rawCode = codeLines.join("\n");
                const block = document.createElement("div");
                block.className = "md-code-block";

                const head = document.createElement("div");
                head.className = "md-code-head";
                const langSpan = document.createElement("span");
                langSpan.className = "md-code-lang";
                langSpan.textContent = lang;
                head.appendChild(langSpan);

                const actions = document.createElement("div");
                actions.className = "md-code-actions";
                if (lang === "css" && opts && opts.onInsertCss) {
                    const insertBtn = document.createElement("button");
                    insertBtn.type = "button";
                    insertBtn.className = "md-code-btn";
                    insertBtn.textContent = "Append";
                    insertBtn.addEventListener("click", () => opts.onInsertCss(rawCode));
                    actions.appendChild(insertBtn);
                }
                const copyBtn = document.createElement("button");
                copyBtn.type = "button";
                copyBtn.className = "md-code-btn";
                copyBtn.textContent = "Copy";
                copyBtn.addEventListener("click", async () => {
                    try {
                        await navigator.clipboard.writeText(rawCode);
                        copyBtn.textContent = "Copied";
                        setTimeout(() => { copyBtn.textContent = "Copy"; }, 1000);
                    } catch { /* ignore */ }
                });
                actions.appendChild(copyBtn);
                head.appendChild(actions);

                const pre = document.createElement("pre");
                pre.className = "md-code-pre";
                const codeEl = document.createElement("code");
                codeEl.innerHTML = lang === "css" ? highlightCss(rawCode) : escapeHtml(rawCode);
                pre.appendChild(codeEl);

                block.append(head, pre);
                container.appendChild(block);
                continue;
            }

            const hMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
            if (hMatch) {
                const level = Math.min(4, hMatch[1].length);
                const h = document.createElement(`h${level + 1}`);
                h.className = `md-h md-h${level}`;
                h.innerHTML = renderInline(hMatch[2]);
                container.appendChild(h);
                i++;
                continue;
            }

            if (/^([-*_]){3,}$/.test(trimmed)) {
                const hr = document.createElement("hr");
                hr.className = "md-hr";
                container.appendChild(hr);
                i++;
                continue;
            }

            if (trimmed.includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
                const headers = splitTableCells(trimmed);
                i += 2;
                const rows = [];
                while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
                    rows.push(splitTableCells(lines[i]));
                    i++;
                }
                const wrap = document.createElement("div");
                wrap.className = "md-table-wrap";
                const table = document.createElement("table");
                table.className = "md-table";
                const thead = document.createElement("thead");
                const htr = document.createElement("tr");
                headers.forEach(h => {
                    const th = document.createElement("th");
                    th.innerHTML = renderInline(h);
                    htr.appendChild(th);
                });
                thead.appendChild(htr);
                table.appendChild(thead);
                const tbody = document.createElement("tbody");
                rows.forEach(row => {
                    const tr = document.createElement("tr");
                    for (let c = 0; c < Math.max(headers.length, row.length); c++) {
                        const td = document.createElement("td");
                        td.innerHTML = renderInline(row[c] ?? "");
                        tr.appendChild(td);
                    }
                    tbody.appendChild(tr);
                });
                table.appendChild(tbody);
                wrap.appendChild(table);
                container.appendChild(wrap);
                continue;
            }

            if (trimmed.startsWith(">")) {
                const qLines = [];
                while (i < lines.length && lines[i].trim().startsWith(">")) {
                    qLines.push(lines[i].trim().replace(/^>\s?/, ""));
                    i++;
                }
                const bq = document.createElement("blockquote");
                bq.className = "md-quote";
                bq.innerHTML = qLines.map(renderInline).join("<br>");
                container.appendChild(bq);
                continue;
            }

            if (/^([-*+]|\d+\.)\s+/.test(trimmed)) {
                const ordered = /^\d+\.\s+/.test(trimmed);
                const list = document.createElement(ordered ? "ol" : "ul");
                list.className = "md-list";
                while (i < lines.length && /^([-*+]|\d+\.)\s+/.test(lines[i].trim())) {
                    const li = document.createElement("li");
                    li.innerHTML = renderInline(lines[i].trim().replace(/^([-*+]|\d+\.)\s+/, ""));
                    list.appendChild(li);
                    i++;
                }
                container.appendChild(list);
                continue;
            }

            const pLines = [];
            while (
                i < lines.length &&
                lines[i].trim() !== "" &&
                !lines[i].trim().startsWith("```") &&
                !/^(#{1,4})\s+/.test(lines[i].trim()) &&
                !/^([-*+]|\d+\.)\s+/.test(lines[i].trim()) &&
                !lines[i].trim().startsWith(">") &&
                !(lines[i].trim().includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1]))
            ) {
                pLines.push(lines[i].trim());
                i++;
            }
            const p = document.createElement("p");
            p.className = "md-p";
            p.innerHTML = pLines.map(renderInline).join("<br>");
            container.appendChild(p);
        }

        frag.appendChild(container);
        return frag;
    };
})();
