(function (exports, vendetta) {
    "use strict";
    var metro = vendetta.metro;
    var common = vendetta.metro.common;
    var patcher = vendetta.patcher;
    var ui = vendetta.ui;
    var storage = (vendetta.plugin && vendetta.plugin.storage) || {};
    var React = common.React;
    var RN = common.ReactNative;
    var View = RN.View, Text = RN.Text, Pressable = RN.Pressable, ScrollView = RN.ScrollView;

    if (typeof storage.hideObfuscated !== "boolean") storage.hideObfuscated = false;

    var unpatches = [];
    var unregCmd = null;
    var EXCLUDED = [1, 3, 4]; // DM, GROUP_DM, GUILD_CATEGORY
    var VIEW_CHANNEL = (common.constants && common.constants.Permissions && common.constants.Permissions.VIEW_CHANNEL) || (typeof BigInt === "function" ? BigInt(1024) : 1024);

    function isHidingExp(id) {
        if (!id) return false;
        var s = String(id).toLowerCase();
        return s.indexOf("private-channel-hiding") !== -1 || s.indexOf("private_channel_hiding") !== -1 || s.indexOf("obfuscat") !== -1;
    }

    function disableObfuscationConfig(res) {
        if (!res || typeof res !== "object") return res;
        var copy = {};
        for (var k in res) {
            if (Object.prototype.hasOwnProperty.call(res, k)) copy[k] = res[k];
        }
        if ("enableObfuscation" in copy) copy.enableObfuscation = false;
        if ("enableIntegrityCheck" in copy) copy.enableIntegrityCheck = false;
        if (copy.config && typeof copy.config === "object") {
            copy.config = disableObfuscationConfig(copy.config);
        }
        return copy;
    }

    function isViewChannelPerm(perm) {
        if (perm == null) return false;
        if (perm === VIEW_CHANNEL || perm === 1024) return true;
        try {
            if (typeof BigInt === "function" && perm === BigInt(1024)) return true;
        } catch (e) {}
        try {
            if (typeof perm === "object") {
                if (typeof perm.equals === "function" && perm.equals(VIEW_CHANNEL)) return true;
                if (perm.low === 1024 && !perm.high) return true;
                if (typeof perm.toString === "function" && perm.toString() === "1024") return true;
            }
        } catch (e) {}
        return false;
    }

    function isObfuscatedStub(ch) {
        if (!ch) return false;
        var name = String(ch.name || "").trim().toLowerCase();
        return !name || name === "no access" || name === "hidden" || ch.isObfuscated === true;
    }

    function snowflakeToDate(id) {
        try {
            if (!id) return null;
            return new Date(Number((BigInt(String(id)) >> BigInt(22)) + BigInt(1420070400000)));
        } catch (e) {
            return null;
        }
    }

    function fmtDate(d) {
        if (!d) return "Unknown";
        try {
            if (common.moment) return common.moment(d).fromNow() + " (" + common.moment(d).format("MMM D, YYYY h:mm A") + ")";
            return d.toLocaleString();
        } catch (e) {
            return d.toString();
        }
    }

    function getChannelStore() {
        return metro.findByStoreName("ChannelStore") || metro.findByProps("getChannel");
    }

    function getPermissionStore() {
        return metro.findByStoreName("PermissionStore") || metro.findByProps("getChannelPermissions", "can");
    }

    function isHidden(chOrId) {
        try {
            if (chOrId == null) return false;
            var cs = getChannelStore();
            var ch = typeof chOrId === "string" ? (cs && cs.getChannel ? cs.getChannel(chOrId) : null) : chOrId;
            if (!ch || EXCLUDED.indexOf(ch.type) !== -1) return false;
            var ps = getPermissionStore();
            if (!ps || typeof ps.can !== "function") return false;
            ch.__cordiumRealCheck = true;
            var allowed = ps.can(VIEW_CHANNEL, ch);
            delete ch.__cordiumRealCheck;
            return !allowed;
        } catch (e) {
            return false;
        }
    }

    function collectHiddenInGuild(guildId) {
        var out = [];
        try {
            var cs = getChannelStore();
            var raw = null;
            if (cs && typeof cs.getMutableGuildChannelsForGuild === "function") {
                raw = cs.getMutableGuildChannelsForGuild(guildId);
            } else if (cs && typeof cs.getGuildChannels === "function") {
                raw = cs.getGuildChannels(guildId);
            } else {
                var gs = metro.findByProps("getChannels");
                raw = gs && gs.getChannels ? gs.getChannels(guildId) : null;
            }
            var seen = {};
            function walk(x) {
                if (!x) return;
                if (Array.isArray(x)) { x.forEach(walk); return; }
                if (typeof x === "object") {
                    if (x.id && x.guild_id && typeof x.type === "number") {
                        if (!seen[x.id]) {
                            seen[x.id] = true;
                            if (isHidden(x)) out.push(x);
                        }
                        return;
                    }
                    Object.keys(x).forEach(function (k) { walk(x[k]); });
                }
            }
            walk(raw);
        } catch (e) {}
        return out;
    }

    function HiddenInfo(props) {
        var ch = props.channel || {};
        var obfuscated = isObfuscatedStub(ch);
        var created = snowflakeToDate(ch.id);
        var lastMsg = snowflakeToDate(ch.lastMessageId || ch.last_message_id);
        var lastPin = ch.lastPinTimestamp || ch.last_pin_timestamp ? new Date(ch.lastPinTimestamp || ch.last_pin_timestamp) : null;
        var textColor = (ui.semanticColors && ui.semanticColors.HEADER_PRIMARY) || "#f2f3f5";
        var mutedColor = (ui.semanticColors && ui.semanticColors.TEXT_MUTED) || "#949ba4";

        function copyVal(val) {
            if (!val) return;
            try { common.clipboard && common.clipboard.setString(String(val)); } catch (e) {}
            try { ui.toasts && ui.toasts.showToast("Copied to clipboard"); } catch (e) {}
        }

        function row(label, val, rawCopy) {
            return React.createElement(
                Pressable,
                {
                    onPress: function () { copyVal(rawCopy || val); },
                    style: {
                        paddingVertical: 10,
                        paddingHorizontal: 14,
                        borderTopWidth: 1,
                        borderTopColor: "rgba(255,255,255,0.08)"
                    }
                },
                React.createElement(Text, { style: { fontSize: 12, color: mutedColor, marginBottom: 2 } }, label),
                React.createElement(Text, { style: { fontSize: 14, color: textColor } }, val)
            );
        }

        return React.createElement(
            ScrollView,
            { style: { flex: 1 }, contentContainerStyle: { padding: 16, justifyContent: "center" } },
            React.createElement(Text, { style: { fontSize: 20, fontWeight: "600", color: textColor, marginBottom: 4 } }, "This channel is hidden"),
            React.createElement(
                Text,
                { style: { fontSize: 13, color: mutedColor, marginBottom: 16 } },
                obfuscated
                    ? "Discord masked this channel's name server-side ('No Access'). Tap any field below to copy."
                    : "Tap any field below to copy."
            ),
            React.createElement(
                View,
                {
                    style: {
                        borderRadius: 12,
                        backgroundColor: "rgba(255,255,255,0.03)",
                        borderWidth: 1,
                        borderColor: "rgba(255,255,255,0.08)",
                        overflow: "hidden"
                    }
                },
                React.createElement(
                    View,
                    { style: { paddingVertical: 10, paddingHorizontal: 14 } },
                    React.createElement(Text, { style: { fontSize: 12, color: mutedColor, marginBottom: 2 } }, "Channel"),
                    React.createElement(Text, { style: { fontSize: 14, color: textColor } }, obfuscated ? "No Access (masked by server)" : ("#" + ch.name))
                ),
                row("Channel ID", String(ch.id || "Unknown"), String(ch.id || "")),
                row("Topic", ch.topic || (obfuscated ? "Hidden by Discord server" : "No topic.")),
                row("Created", fmtDate(created), ch.id),
                row("Last message", lastMsg ? fmtDate(lastMsg) : "No messages.", ch.lastMessageId || ch.last_message_id),
                row("Last pin", lastPin ? fmtDate(lastPin) : "No pins.", lastPin ? String(lastPin.getTime()) : "")
            )
        );
    }

    function HiddenListSheet(props) {
        var guildId = props.guildId;
        var list = collectHiddenInGuild(guildId);
        var ActionSheetComp = (metro.findByProps("ActionSheet") && metro.findByProps("ActionSheet").ActionSheet) || View;
        var textColor = (ui.semanticColors && ui.semanticColors.HEADER_PRIMARY) || "#f2f3f5";
        var mutedColor = (ui.semanticColors && ui.semanticColors.TEXT_MUTED) || "#949ba4";

        return React.createElement(
            ActionSheetComp,
            { scrollable: true },
            React.createElement(
                ScrollView,
                { style: { maxHeight: 500 }, contentContainerStyle: { padding: 16, gap: 8 } },
                React.createElement(Text, { style: { fontSize: 18, fontWeight: "600", color: textColor } },
                    "Hidden Channels (" + list.length + ")"),
                React.createElement(Text, { style: { fontSize: 12, color: mutedColor, marginBottom: 4 } },
                    "2026-02-private-channel-hiding override active. Channels still showing 'No Access' are masked by Discord's server."),
                list.length === 0
                    ? React.createElement(Text, { style: { fontSize: 13, color: mutedColor, paddingVertical: 16 } }, "No hidden channels cached for this server.")
                    : list.map(function (c) {
                        var obf = isObfuscatedStub(c);
                        return React.createElement(
                            Pressable,
                            {
                                key: String(c.id),
                                onPress: function () {
                                    try { common.clipboard && common.clipboard.setString(String(c.id)); } catch (e) {}
                                    try { ui.toasts && ui.toasts.showToast("Copied ID " + c.id); } catch (e) {}
                                },
                                style: {
                                    paddingVertical: 10,
                                    paddingHorizontal: 12,
                                    borderRadius: 8,
                                    backgroundColor: "rgba(255,255,255,0.04)"
                                }
                            },
                            React.createElement(Text, { style: { fontSize: 14, fontWeight: "500", color: textColor } },
                                obf ? "No Access (server-masked)" : ("#" + c.name)),
                            React.createElement(Text, { style: { fontSize: 11, color: mutedColor } },
                                "ID: " + c.id + (c.topic ? (" · " + c.topic) : ""))
                        );
                    })
            )
        );
    }

    function permHook(args, res) {
        var perm = args[0], target = args[1];
        if (target && target.__cordiumRealCheck) return res;
        if (res) return res;
        if (!isViewChannelPerm(perm)) return res;
        if (storage.hideObfuscated && isObfuscatedStub(target)) return false;
        return true;
    }

    function patchExperiments() {
        var targets = [
            metro.findByStoreName("ExperimentStore"),
            metro.findByStoreName("ApexExperimentStore"),
            metro.findByProps("getExperimentConfig"),
            metro.findByProps("getCurrentConfig"),
        ];
        var methods = ["getUserExperimentDescriptor", "getGuildExperimentDescriptor", "getExperimentConfig", "getCurrentConfig", "getConfig", "useExperiment"];
        for (var i = 0; i < targets.length; i++) {
            var mod = targets[i];
            if (!mod) continue;
            for (var j = 0; j < methods.length; j++) {
                var mName = methods[j];
                if (typeof mod[mName] === "function") {
                    try {
                        unpatches.push(patcher.after(mName, mod, function (args, res) {
                            var expId = args && args[0];
                            if (isHidingExp(expId)) {
                                return disableObfuscationConfig(res);
                            }
                            if (res && typeof res === "object" && (res.enableObfuscation === true || res.enableIntegrityCheck === true)) {
                                return disableObfuscationConfig(res);
                            }
                            return res;
                        }));
                    } catch (e) {}
                }
            }
        }
    }

    function onLoad() {
        // 1. Disable Discord's 2026-02-private-channel-hiding client obfuscation (from PC Cordium ShowHiddenChannels!)
        patchExperiments();

        // 2. Reveal hidden channels in ChannelStore / PermissionStore
        var ps = getPermissionStore();
        if (ps && typeof ps.can === "function") {
            unpatches.push(patcher.after("can", ps, permHook));
        }
        if (ps && typeof ps.canBasicChannel === "function") {
            unpatches.push(patcher.after("canBasicChannel", ps, permHook));
        }

        // 3. Block joining/fetching hidden channels & show info screen
        var nav = metro.findByProps("transitionToGuild") || metro.findByProps("transitionTo");
        if (nav && typeof nav.transitionToGuild === "function") {
            unpatches.push(patcher.instead("transitionToGuild", nav, function (args, orig) {
                if (isHidden(args[1])) return;
                return orig.apply(this, args);
            }));
        }

        var msgMod = metro.findByProps("stores", "fetchMessages") || metro.findByProps("fetchMessages");
        if (msgMod && typeof msgMod.fetchMessages === "function") {
            unpatches.push(patcher.instead("fetchMessages", msgMod, function (args, orig) {
                var chId = (args[0] && typeof args[0] === "object") ? args[0].channelId : args[0];
                if (isHidden(chId)) return;
                return orig.apply(this, args);
            }));
        }

        var wrapper = metro.findByName("MessagesWrapperConnected", false);
        if (wrapper && typeof wrapper.default === "function") {
            unpatches.push(patcher.instead("default", wrapper, function (args, orig) {
                var ch = args[0] && args[0].channel;
                if (!isHidden(ch)) return orig.apply(this, args);
                return React.createElement(HiddenInfo, { channel: ch });
            }));
        }

        // 4. Add /hidden command to inspect raw cached names vs server-masked stubs
        try {
            if (vendetta.commands && typeof vendetta.commands.registerCommand === "function") {
                unregCmd = vendetta.commands.registerCommand({
                    name: "hidden",
                    displayName: "hidden",
                    description: "List cached hidden channels in this server (real names vs server-masked)",
                    displayDescription: "List cached hidden channels in this server (real names vs server-masked)",
                    options: [],
                    inputType: 1,
                    type: 1,
                    applicationId: "-1",
                    execute: function (args, ctx) {
                        var gid = (ctx && ctx.guild && ctx.guild.id) || null;
                        if (!gid) {
                            var sgs = metro.findByStoreName("SelectedGuildStore");
                            gid = sgs && sgs.getGuildId ? sgs.getGuildId() : null;
                        }
                        if (!gid) {
                            ui.toasts && ui.toasts.showToast("Open a server first");
                            return;
                        }
                        var sheets = metro.findByProps("openLazy", "hideActionSheet") || metro.findByProps("hideActionSheet");
                        if (sheets && typeof sheets.openLazy === "function") {
                            sheets.openLazy(Promise.resolve({ default: HiddenListSheet }), "CordiumHiddenListSheet", { guildId: gid });
                        } else {
                            var list = collectHiddenInGuild(gid);
                            ui.toasts && ui.toasts.showToast(list.length + " hidden channel(s) cached");
                        }
                    }
                });
            }
        } catch (e) {}
    }

    function onUnload() {
        if (typeof unregCmd === "function") {
            try { unregCmd(); } catch (e) {}
            unregCmd = null;
        }
        while (unpatches.length) {
            try { unpatches.pop()(); } catch (e) {}
        }
    }

    function Settings() {
        var Forms = ui.components && ui.components.Forms;
        var st = React.useState(Boolean(storage.hideObfuscated));
        var hideObf = st[0], setHideObf = st[1];
        if (Forms && Forms.FormSwitchRow) {
            return React.createElement(
                ScrollView,
                { style: { flex: 1 } },
                React.createElement(Forms.FormSwitchRow, {
                    label: "Hide 'No Access' stubs",
                    subLabel: "Skip channels whose names Discord masks server-side",
                    value: hideObf,
                    onValueChange: function (v) {
                        storage.hideObfuscated = Boolean(v);
                        setHideObf(Boolean(v));
                    }
                })
            );
        }
        return React.createElement(
            Pressable,
            {
                onPress: function () {
                    var next = !storage.hideObfuscated;
                    storage.hideObfuscated = next;
                    setHideObf(next);
                },
                style: { padding: 16 }
            },
            React.createElement(Text, { style: { fontSize: 14, color: "#f2f3f5" } },
                "Hide 'No Access' stubs: " + (hideObf ? "ON" : "OFF"))
        );
    }

    exports.default = { onLoad: onLoad, onUnload: onUnload, settings: Settings };
    Object.defineProperty(exports, "__esModule", { value: true });
    return exports;
})({}, vendetta)