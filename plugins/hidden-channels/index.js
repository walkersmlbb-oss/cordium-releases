(function (exports, vendetta) {
    "use strict";
    var metro = vendetta.metro;
    var common = vendetta.metro.common;
    var patcher = vendetta.patcher;
    var ui = vendetta.ui;
    var React = common.React;
    var RN = common.ReactNative;
    var View = RN.View, Text = RN.Text, Pressable = RN.Pressable, ScrollView = RN.ScrollView;

    var unpatches = [];
    var EXCLUDED = [1, 3, 4]; // DM, GROUP_DM, GUILD_CATEGORY
    var VIEW_CHANNEL = (common.constants && common.constants.Permissions && common.constants.Permissions.VIEW_CHANNEL) || (typeof BigInt === "function" ? BigInt(1024) : 1024);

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

    function HiddenInfo(props) {
        var ch = props.channel || {};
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
            React.createElement(Text, { style: { fontSize: 13, color: mutedColor, marginBottom: 16 } }, "Tap any field below to copy."),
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
                    React.createElement(Text, { style: { fontSize: 14, color: textColor } }, (ch.name ? "#" + ch.name : "Hidden channel"))
                ),
                row("Topic", ch.topic || "No topic."),
                row("Created", fmtDate(created), ch.id),
                row("Last message", lastMsg ? fmtDate(lastMsg) : "No messages.", ch.lastMessageId || ch.last_message_id),
                row("Last pin", lastPin ? fmtDate(lastPin) : "No pins.", lastPin ? String(lastPin.getTime()) : "")
            )
        );
    }

    function onLoad() {
        var ps = getPermissionStore();
        if (ps && typeof ps.can === "function") {
            unpatches.push(patcher.after("can", ps, function (args, res) {
                var perm = args[0], target = args[1];
                if (target && target.__cordiumRealCheck) return res;
                if (perm === VIEW_CHANNEL) return true;
                if (typeof perm === "bigint" && typeof VIEW_CHANNEL === "bigint" && (perm & VIEW_CHANNEL) === VIEW_CHANNEL && !res) {
                    return true;
                }
                return res;
            }));
        }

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
    }

    function onUnload() {
        while (unpatches.length) {
            try { unpatches.pop()(); } catch (e) {}
        }
    }

    exports.default = { onLoad: onLoad, onUnload: onUnload };
    Object.defineProperty(exports, "__esModule", { value: true });
    return exports;
})({}, vendetta)