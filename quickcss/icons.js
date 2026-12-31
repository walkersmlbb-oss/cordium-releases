/*
 * Cordium QuickCSS Custom Icon Pack Generator
 * Rasterizes crisp 24x24 Lucide-style SVGs onto 64x64 transparent white PNGs
 * so Discord Android tints them natively (active/inactive/muted/danger).
 */
window.CORDIUM_ICON_DEFS = [
    { name: "HomeIcon", label: "Home", svg: "<path d='M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H4.5A1.5 1.5 0 0 1 3 20z'/>" },
    { name: "ChatIcon", label: "Chat", svg: "<path d='M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8A2.5 2.5 0 0 1 17.5 16H9l-5 4z'/>" },
    { name: "MagnifyingGlassIcon", label: "Search", svg: "<circle cx='11' cy='11' r='7'/><path d='m20 20-3.5-3.5'/>" },
    { name: "SettingsIcon", label: "Settings", svg: "<circle cx='12' cy='12' r='3'/><path d='M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'/>" },
    { name: "BellIcon", label: "Notifications", svg: "<path d='M6 8.5a6 6 0 0 1 12 0c0 6.5 2.5 8 2.5 8H3.5s2.5-1.5 2.5-8M10 20.5a2.2 2.2 0 0 0 4 0'/>" },
    { name: "PlusLargeIcon", label: "Plus / Attach", svg: "<path d='M12 4.5v15M4.5 12h15'/>" },
    { name: "SendMessageIcon", label: "Send", svg: "<path d='m5 12 7-7 7 7M12 19V5'/>" },
    { name: "MicrophoneIcon", label: "Mic", svg: "<rect x='9' y='3' width='6' height='11' rx='3'/><path d='M5 10.5v1a7 7 0 0 0 14 0v-1M12 18.5V21'/>" },
    { name: "HeadphonesIcon", label: "Headphones", svg: "<path d='M3.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 6.5 20H5a1.5 1.5 0 0 1-1.5-1.5v-6a8.5 8.5 0 0 1 17 0v6A1.5 1.5 0 0 1 19 20h-1.5a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5h3'/>" },
    { name: "PinIcon", label: "Pin", svg: "<path d='M12 17v5M9 10.8a2 2 0 0 1-1.1 1.8L6 13.5V16h12v-2.5l-1.9-.9a2 2 0 0 1-1.1-1.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z'/>" },
    { name: "TrashIcon", label: "Delete", svg: "<path d='M4 6.5h16M9 6.5V4h6v2.5M6.5 6.5l1 13.5a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13.5'/>" },
    { name: "LinkIcon", label: "Link", svg: "<path d='M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5'/>" },
    { name: "PuzzlePieceIcon", label: "Plugins", svg: "<path d='M9 3.5a2 2 0 1 1 4 0V5h4.5A1.5 1.5 0 0 1 19 6.5V11h-1.5a2 2 0 1 0 0 4H19v4.5a1.5 1.5 0 0 1-1.5 1.5H13v-1.5a2 2 0 1 0-4 0V21H5.5A1.5 1.5 0 0 1 4 19.5V15h1.5a2 2 0 1 0 0-4H4V6.5A1.5 1.5 0 0 1 5.5 5H9z'/>" },
    { name: "PaintPaletteIcon", label: "Themes", svg: "<path d='M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1-2-2 2 2 0 0 1 2-2h5a4 4 0 0 0 4-4c0-2.8-4-5-9-5z'/><circle cx='7.5' cy='10.5' r='1'/><circle cx='10.5' cy='7' r='1'/><circle cx='14.5' cy='7' r='1'/>" },
];

window.CORDIUM_ICON_PACKS = [
    { id: "thin", label: "Minimal Thin", desc: "Airy 1.35px rounded stroke", stroke: 1.35, color: "#ffffff", cap: "round", join: "round" },
    { id: "crisp", label: "Studio Crisp", desc: "Balanced 1.85px Lucide stroke", stroke: 1.85, color: "#ffffff", cap: "round", join: "round" },
    { id: "bold", label: "Bold Geometric", desc: "Punchy 2.4px heavy stroke", stroke: 2.4, color: "#ffffff", cap: "round", join: "round" },
    { id: "sharp", label: "Sharp Wire", desc: "Crisp square miter corners", stroke: 1.65, color: "#ffffff", cap: "butt", join: "miter" },
];

window.cordiumRasterizeSvgToPng = function rasterizeSvgToPng(svgInner, opts = {}) {
    const size = opts.size || 64;
    const stroke = opts.stroke || 1.85;
    const color = opts.color || "#ffffff";
    const cap = opts.cap || "round";
    const join = opts.join || "round";
    const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="${cap}" stroke-linejoin="${join}">${svgInner}</svg>`;
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement("canvas");
            c.width = size;
            c.height = size;
            const ctx = c.getContext("2d");
            if (!ctx) return reject(new Error("Canvas unavailable"));
            ctx.drawImage(img, 0, 0, size, size);
            resolve(c.toDataURL("image/png"));
        };
        img.onerror = () => reject(new Error("Failed to rasterize SVG icon"));
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fullSvg);
    });
};

window.cordiumImageFileToPng = function imageFileToPng(file, size = 64) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Read failed"));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error("Unsupported image"));
            img.onload = () => {
                const c = document.createElement("canvas");
                c.width = size;
                c.height = size;
                const ctx = c.getContext("2d");
                if (!ctx) return reject(new Error("Canvas unavailable"));
                const scale = Math.min(size / (img.width || size), size / (img.height || size));
                const w = Math.max(1, Math.round(img.width * scale));
                const h = Math.max(1, Math.round(img.height * scale));
                ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
                resolve(c.toDataURL("image/png"));
            };
            img.src = String(reader.result || "");
        };
        reader.readAsDataURL(file);
    });
};
