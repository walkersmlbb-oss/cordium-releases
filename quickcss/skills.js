/*
 * Cordium QuickCSS Studio Design Skills
 * Exact port of PC Cordium browser/designSkills.ts (all 10 skills + Android CSS-token note)
 */
window.CORDIUM_DESIGN_SKILLS = [
    {
        name: "unslop",
        label: "Unslop (by @heydamir, CC BY 4.0)",
        shortDesc: "Anti-slop craft, graphite/warm/ink ramps, 4px grid",
        body: `UNSLOP — 9-pass visual craft (credit: Damir Sokolovsky @heydamir, CC BY 4.0):
- Fix in order: spacing -> color -> icons -> copy -> type -> layout -> details -> visuals -> motion.
- Make REAL, unmistakable visual improvements — don't just add a 1px border and call it done. Rebalance surface separation, card/row geometry, active states, and hierarchy so the redesign clearly looks crafted.
- Spacing: stick to a 4px grid (4, 8, 12, 16, 20, 24, 32). Equal elements share equal height/padding/gap. Space groups tightly inside and further apart between groups.
- Color: build from ONE coherent neutral ramp (graphite dark: #0f0f10 / #141415 / #19191b / #232325, text #ededed / #a1a1a6 / #85858b; warm dark: #12110f / #161513 / #1c1a18 / #262421; ink dark: #07080d / #0b0d14 / #11141c / #1a1e28). Hairlines = primary text at 6–10% opacity.
- NO cheesy hue gradients on cards/panels, NO gradient text, NO neon glows, NO loud colored box-shadows, NO pulsing idle elements.
- One restrained accent for key selections/actions only, with >= 4.5:1 contrast. On dark UIs, crisp off-white highlights or muted tone-matched pills feel sharper than harsh purple.
- Depth on dark comes from clear surface steps + quiet hairlines + subtle top inner highlight (inset 0 1px 0 rgba(255,255,255,0.06)), NOT heavy drop shadows.
- Type: 2 weights (400 and 500, 600 rarely). Sentence case (no loud ALL-CAPS tracked labels). Use tabular-nums for numeric figures.
- Nested radius: inner = outer - padding (never < 4px). Controls 8–10px, cards 12–16px, panels 14–20px.
- Motion: single curve cubic-bezier(0.22, 1, 0.36, 1). Transition color, background, border, opacity, transform only. Press scale 0.97–0.98.`
    },
    {
        name: "apple-design",
        label: "Apple Design",
        shortDesc: "Fluid motion, translucency hierarchy, optical type",
        body: `APPLE DESIGN — Fluid interfaces & materials:
- Response: instant feedback on :active (transform: scale(0.97); transition: transform 100ms ease-out). Kill unnecessary delays.
- Motion feel: critically damped settle (no gratuitous bounce) using cubic-bezier(0.22, 1, 0.36, 1), 120–180ms for hover/press, 220–360ms for reveals. Animate ONLY transform and opacity (never width/height/margin/top/left).
- Translucent materials: use backdrop-filter: blur(18px) saturate(160%) with semi-transparent dark backgrounds on chrome/bars/popouts where content actually scrolls underneath. Add a delicate lit top edge: border-top: 1px solid rgba(255,255,255,0.09).
- Hierarchy of weight: darker/heavier surfaces separate structural panes (sidebars/guilds); lighter surfaces mark interactive controls. Never stack two bright translucent surfaces directly on top of each other.
- Vibrancy: over translucent surfaces, lift text contrast slightly so nothing fades into muddy gray.
- Typography: optical tracking (tighter -0.01em to -0.02em on large headings, 0 on body, +0.01em on tiny labels). Inverse leading (tighter on titles, ~1.45–1.55 on body).
- Restraint & forgiveness: quiet chrome, clear focus states, symmetric enter/exit transitions, respect prefers-reduced-motion where appropriate.`
    },
    {
        name: "astryx",
        label: "Astryx System",
        shortDesc: "Token-first theming & 7 mood palettes",
        body: `ASTRYX — Token-first theming system:
- Theme with CSS custom property overrides instead of scattering hardcoded #hex/px everywhere.
- Keep components open and composable; override cleanly via tokens and minimal targeted selectors.
- Consistent spacing, radius, and surface hierarchy so every panel feels built from the same system.
- Available Astryx mood directions you can translate into Discord CSS variables:
  * neutral: crisp balanced matte graphite/zinc, minimal saturation.
  * butter: soft warm cream/amber highlights paired with muted warm charcoal.
  * chocolate: rich deep espresso dark surfaces with subtle cocoa-tinted hairlines and warm ivory text.
  * matcha: calm sage/moss muted green accent over soft neutral-warm darks.
  * stone: cool slate-mineral grays with understated tactile borders.
  * gothic: deep obsidian blacks, crisp high-contrast bone text, razor hairlines, zero playful bloat.
  * y2k: clean glossy technical nostalgia (subtle metallic highlights, crisp monospaced meta, restrained cool accent).`
    },
    {
        name: "ui-ux-pro-max",
        label: "UI/UX Pro Max",
        shortDesc: "Contrast, hierarchy, states, and visual balance",
        body: `UI/UX PRO MAX — Core design intelligence:
- Contrast: body/primary text >= 4.5:1 against its background; muted meta readable and never invisible.
- Hierarchy: differentiate regions through surface step, spacing, and typography size/color — not heavy borders around every element.
- Interactive states: style :hover, :active, :focus-visible, and disabled states cohesively inside the palette.
- Density & scannability: align icons/labels on crisp columns, avoid cramped padding or random one-off margins, keep long text lines comfortable.
- Consistency: reuse one accent role, one radius system, one hairline opacity, and consistent scrollbar styling across the whole Discord UI.`
    },
    {
        name: "frontend-design",
        label: "Frontend Design",
        shortDesc: "Deliberate direction, character, no generic templates",
        body: `FRONTEND DESIGN — Distinctive aesthetic direction:
- Commit to ONE clear aesthetic direction before writing CSS (write a brief thought plan first).
- Avoid generic "default Discord + purple gradient + glowing borders".
- Create one or two memorable focal moments (e.g. a refined composer card, subtle translucent floating header, or crisp member list rhythm) while keeping surrounding chrome calm.
- Every property should serve the chosen world/character; cut decorative noise that fights chat readability.`
    },
    {
        name: "impeccable",
        label: "Impeccable",
        shortDesc: "Polish vocabulary: quieter, bolder, distill, typeset",
        body: `IMPECCABLE — Editorial design director checklist:
- Vocabulary modes to apply when asked:
  * polish: align spacing, unify borders/radii, refine hover/focus states without changing the layout.
  * quieter: lower border contrast, mute loud pills/badges, flatten noisy boxes into calm surface steps.
  * bolder: strengthen typography contrast, deepen canvas-vs-surface separation, sharpen primary actions.
  * distill: remove redundant borders, nested cards-in-cards, visual clutter, and harsh dividers.
  * typeset: improve font sizing, line-height, weight restraint, and alignment rhythm.
  * animate: add subtle GPU-only hover/active/reveal micro-interactions.
- Anti-patterns to remove: status-chip soup, cards nested inside cards with heavy borders, muddy dark-on-dark contrast, jagged uneven margins.`
    },
    {
        name: "web-design-guidelines",
        label: "Web Design Guidelines",
        shortDesc: "Accessibility, focus rings, overflow & layout safety",
        body: `WEB DESIGN GUIDELINES — Compliance & safety checklist:
- Preserve visible :focus-visible outlines for keyboard navigation.
- Never hide critical controls or break hit targets / pointer-events.
- Prevent horizontal overflow traps (min-width: 0 on flex children, overflow-x: clip/hidden carefully).
- Ensure modals, dropdowns, tooltips, and context menus keep readable opaque/frosted backgrounds and intact z-index stacking.
- Do not break text selection inside messages or input areas.
- Style thin dark scrollbars cleanly without making them impossible to grab.`
    },
    {
        name: "discord-theming",
        label: "Discord Theming",
        shortDesc: "Hash-resilient selectors, safe tokens, Android JSON map",
        body: `DISCORD QUICKCSS ARCHITECTURE & ANDROID TOKEN MAPPING RULES:
- Always put color palettes inside :root { ... } using Discord's CSS custom properties first, because Cordium Mobile compiles those exact tokens straight into Android Discord's native theme JSON (spec 2):
  --background-primary, --background-secondary, --background-secondary-alt, --background-tertiary,
  --background-floating, --background-base-lowest, --background-base-lower, --background-base-low,
  --channeltextarea-background, --background-modifier-hover, --background-modifier-selected,
  --text-normal, --text-muted, --header-primary, --header-secondary,
  --interactive-normal, --interactive-hover, --interactive-active,
  --brand-500, --border-subtle, --border-normal.
- Optional Android background image tokens inside :root:
  --cordium-bg-url: "https://...";
  --cordium-bg-blur: 12;
  --cordium-bg-alpha: 0.45;
- Optional metadata comments at the top of the file:
  /* @name My Theme */
  /* @description Short summary */
- You may also add resilient CSS rules ([class*="channelTextArea_"], [class*="sidebar_"], [class*="guilds_"], [class*="chat_"], [class*="membersWrap_"]) — they render live inside the Shadow DOM preview and on desktop Cordium!
- Never hardcode random hash suffixes like _f75fb0. Avoid blanket * { ... } resets and minimize !important.`
    },
    {
        name: "design-examples",
        label: "Design Reference Dump",
        shortDesc: "Concrete high-craft CSS patterns & real theme palettes",
        body: `DESIGN REFERENCE DUMP — MATCH THIS QUALITY BAR:

=== PALETTE 1: MATTE GRAPHITE (precision developer tool feel) ===
  :root {
    --background-base-lowest: #0c0c0e;
    --background-tertiary: #0f0f10;
    --background-secondary-alt: #121215;
    --background-secondary: #141415;
    --background-primary: #17171b;
    --background-floating: #19191b;
    --channeltextarea-background: #202026;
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
  }

=== PALETTE 2: WARM ESPRESSO (calm editorial feel) ===
  :root {
    --background-base-lowest: #0d0c0a;
    --background-tertiary: #11100e;
    --background-secondary-alt: #14120f;
    --background-secondary: #171512;
    --background-primary: #1f1c18;
    --background-floating: #24201c;
    --channeltextarea-background: #292520;
    --header-primary: #f4ece0;
    --text-normal: #ece2d3;
    --text-muted: #8c8174;
    --brand-500: #e7c89b;
  }

=== REAL BETTERDISCORD THEME 1: "midnight" by refact0r ===
  Cool slate ramp (hue 220°), balanced accents, quiet borders:
  --background-base-lowest: #0d1015;
  --background-tertiary: #11151d;
  --background-secondary: #151922;
  --background-primary: #1a202c;
  --channeltextarea-background: #212836;
  --header-primary: #ebf1fc;
  --text-normal: #d0daf0;
  --text-muted: #7c89a3;
  --brand-500: #5eaad6;

=== REAL BETTERDISCORD THEME 2: "Dark Matter" by Tropical ===
  Deep navy-slate + icy cyan accent:
  --background-base-lowest: #080a0e;
  --background-tertiary: #0c0e12;
  --background-secondary: #101218;
  --background-primary: #161921;
  --channeltextarea-background: #1c202a;
  --header-primary: #ffffff;
  --text-normal: #cfd6e0;
  --text-muted: #8a8e94;
  --brand-500: #25ace8;`
    },
    {
        name: "css-icons",
        label: "CSS Icon Design",
        shortDesc: "Mask-image SVGs, stroke craft, custom Android icon overrides",
        body: `CSS ICON DESIGN — Replacing & Styling Discord Icons (Desktop + Android):
- For Cordium Mobile (Android), declare custom icons right inside :root { ... } using Discord asset names:
  --icon-HomeIcon: url("data:image/svg+xml,...");
  --icon-ChatIcon: url("data:image/svg+xml,...");
  --icon-MagnifyingGlassIcon: url("data:image/svg+xml,...");
  --icon-SettingsIcon: url("data:image/svg+xml,...");
  --icon-BellIcon: url("data:image/svg+xml,...");
  --icon-PlusLargeIcon: url("data:image/svg+xml,...");
  --icon-SendMessageIcon: url("data:image/svg+xml,...");
  --icon-MicrophoneIcon: url("data:image/svg+xml,...");
  --icon-HeadphonesIcon: url("data:image/svg+xml,...");
  --icon-PinIcon: url("data:image/svg+xml,...");
  --icon-TrashIcon: url("data:image/svg+xml,...");
  --icon-LinkIcon: url("data:image/svg+xml,...");
  --icon-PuzzlePieceIcon: url("data:image/svg+xml,...");
  --icon-PaintPaletteIcon: url("data:image/svg+xml,...");
- QuickCSS Studio automatically rasterizes any data:image/svg+xml icon into a 64x64 transparent PNG on Save so Discord Android renders and tints it natively!
- Always draw monochrome icons in pure white (stroke='%23ffffff') with a single 24x24 viewBox (2px safe inner padding), unified stroke-width 1.6-1.85, stroke-linecap='round', stroke-linejoin='round', so Android tintColor recolors active/muted/destructive states automatically.
- URL-encode < as %3C, > as %3E, # as %23, single quotes inside url("...").
- Do NOT replace multi-color brand/emoji/status badges or avatar SVG masks.
- On desktop CSS / live preview, you may also use mask-image + currentColor with absolute dead-centering (position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%)).`
    }
];
