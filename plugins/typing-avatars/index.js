(function (exports, vendetta) {
    "use strict";
    var metro = vendetta.metro;
    var common = vendetta.metro.common;
    var ui = vendetta.ui;
    var React = common.React;
    var RN = common.ReactNative;
    var View = RN.View, Text = RN.Text, Image = RN.Image, Pressable = RN.Pressable, ScrollView = RN.ScrollView;

    var unregCmd = null;

    function getAvatarUrl(user) {
        try {
            if (user && typeof user.getAvatarURL === "function") {
                var u = user.getAvatarURL(undefined, 80);
                if (typeof u === "string" && u.indexOf("http") === 0) return u;
            }
        } catch (e) {}
        if (user && user.id && user.avatar) {
            return "https://cdn.discordapp.com/avatars/" + user.id + "/" + user.avatar + ".png?size=80";
        }
        return null;
    }

    function getTypingIds(channelId) {
        try {
            var TypingStore = metro.findByStoreName("TypingStore");
            if (TypingStore && typeof TypingStore.getTypingUsers === "function") {
                var map = TypingStore.getTypingUsers(channelId);
                if (map && typeof map === "object") {
                    var selfId = null;
                    try {
                        var UserStore = metro.findByStoreName("UserStore");
                        var me = UserStore && UserStore.getCurrentUser && UserStore.getCurrentUser();
                        selfId = me ? String(me.id) : null;
                    } catch (e) {}
                    return Object.keys(map).filter(function (id) { return id !== selfId; });
                }
            }
        } catch (e) {}
        return [];
    }

    function TypingSheet(props) {
        var channel = props.channel || {};
        var chId = String(channel.id || "");
        var UserStore = metro.findByStoreName("UserStore");
        var RelStore = metro.findByStoreName("RelationshipStore");
        var MemberStore = metro.findByStoreName("GuildMemberStore");
        var ActionSheetComp = (metro.findByProps("ActionSheet") && metro.findByProps("ActionSheet").ActionSheet) || View;

        var state = React.useState(0);
        var setTick = state[1];
        React.useEffect(function () {
            var timer = setInterval(function () { setTick(function (t) { return t + 1; }); }, 1500);
            return function () { clearInterval(timer); };
        }, []);

        var ids = getTypingIds(chId);
        var users = ids.map(function (id) {
            return UserStore && UserStore.getUser ? UserStore.getUser(id) : null;
        }).filter(Boolean);

        var textColor = (ui.semanticColors && ui.semanticColors.HEADER_PRIMARY) || "#f2f3f5";
        var mutedColor = (ui.semanticColors && ui.semanticColors.TEXT_MUTED) || "#949ba4";

        function openProfile(uid) {
            try {
                var mod = metro.findByProps("showUserProfile") || metro.findByProps("showUserProfileActionSheet");
                var fn = mod && (mod.showUserProfile || mod.showUserProfileActionSheet);
                if (typeof fn === "function") fn({ userId: uid, channelId: chId });
            } catch (e) {}
        }

        return React.createElement(
            ActionSheetComp,
            { scrollable: true },
            React.createElement(
                ScrollView,
                { style: { maxHeight: 460 }, contentContainerStyle: { padding: 16, gap: 10 } },
                React.createElement(
                    View,
                    { style: { marginBottom: 4 } },
                    React.createElement(Text, { style: { fontSize: 18, fontWeight: "600", color: textColor } },
                        "Typing in " + (channel.name ? "#" + channel.name : "this channel")),
                    React.createElement(Text, { style: { fontSize: 12, color: mutedColor } },
                        users.length + " user" + (users.length === 1 ? "" : "s") + " typing right now")
                ),
                users.length === 0
                    ? React.createElement(
                        View,
                        { style: { paddingVertical: 24, alignItems: "center" } },
                        React.createElement(Text, { style: { fontSize: 13, color: mutedColor } }, "Nobody is typing right now.")
                    )
                    : users.map(function (u) {
                        var display = null;
                        try {
                            if (channel.guild_id && MemberStore && MemberStore.getNick) {
                                display = MemberStore.getNick(channel.guild_id, u.id);
                            } else if (RelStore && RelStore.getNickname) {
                                display = RelStore.getNickname(u.id);
                            }
                        } catch (e) {}
                        display = display || u.globalName || u.username || String(u.id);
                        var av = getAvatarUrl(u);
                        return React.createElement(
                            Pressable,
                            {
                                key: String(u.id),
                                onPress: function () { openProfile(String(u.id)); },
                                style: {
                                    flexDirection: "row",
                                    alignItems: "center",
                                    gap: 12,
                                    paddingVertical: 8,
                                    paddingHorizontal: 10,
                                    borderRadius: 10,
                                    backgroundColor: "rgba(255,255,255,0.04)"
                                }
                            },
                            av
                                ? React.createElement(Image, { source: { uri: av }, style: { width: 34, height: 34, borderRadius: 17 } })
                                : React.createElement(View, { style: { width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" } },
                                    React.createElement(Text, { style: { fontSize: 14, fontWeight: "600", color: textColor } }, display.charAt(0).toUpperCase())),
                            React.createElement(
                                View,
                                { style: { flex: 1 } },
                                React.createElement(Text, { style: { fontSize: 14, fontWeight: "500", color: textColor } }, display),
                                React.createElement(Text, { style: { fontSize: 11, color: mutedColor } }, "@" + (u.username || u.id))
                            ),
                            React.createElement(Text, { style: { fontSize: 12, color: mutedColor } }, "Profile")
                        );
                    })
            )
        );
    }

    function openTypingSheet(channel) {
        try {
            var sheets = metro.findByProps("openLazy", "hideActionSheet") || metro.findByProps("hideActionSheet");
            if (sheets && typeof sheets.openLazy === "function") {
                sheets.openLazy(Promise.resolve({ default: TypingSheet }), "CordiumTypingAvatarsSheet", { channel: channel });
                return;
            }
            var count = getTypingIds(channel && channel.id).length;
            ui.toasts && ui.toasts.showToast(count + " user(s) typing");
        } catch (e) {
            ui.toasts && ui.toasts.showToast("Could not open typing list");
        }
    }

    function onLoad() {
        try {
            if (vendetta.commands && typeof vendetta.commands.registerCommand === "function") {
                unregCmd = vendetta.commands.registerCommand({
                    name: "typing",
                    displayName: "typing",
                    description: "View avatars of everyone currently typing in this channel",
                    displayDescription: "View avatars of everyone currently typing in this channel",
                    options: [],
                    inputType: 1,
                    type: 1,
                    applicationId: "-1",
                    execute: function (args, ctx) {
                        var ch = (ctx && ctx.channel) || null;
                        if (!ch) {
                            var sel = metro.findByStoreName("SelectedChannelStore");
                            var cs = metro.findByStoreName("ChannelStore");
                            var cid = sel && sel.getChannelId && sel.getChannelId();
                            ch = (cid && cs && cs.getChannel && cs.getChannel(cid)) || { id: cid, name: "" };
                        }
                        openTypingSheet(ch);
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
    }

    exports.default = {
        onLoad: onLoad,
        onUnload: onUnload,
        settings: function () {
            var sel = metro.findByStoreName("SelectedChannelStore");
            var cs = metro.findByStoreName("ChannelStore");
            var cid = sel && sel.getChannelId && sel.getChannelId();
            var ch = (cid && cs && cs.getChannel && cs.getChannel(cid)) || { id: cid || "", name: "" };
            return React.createElement(
                View,
                { style: { padding: 16, gap: 10 } },
                React.createElement(Text, { style: { fontSize: 14, color: "#d4d4d8" } }, "Run /typing in any channel to open the live typing avatars sheet."),
                React.createElement(
                    Pressable,
                    {
                        onPress: function () { openTypingSheet(ch); },
                        style: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, backgroundColor: "#5865f2", alignItems: "center" }
                    },
                    React.createElement(Text, { style: { fontSize: 13, fontWeight: "600", color: "#ffffff" } }, "Preview active channel")
                )
            );
        }
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    return exports;
})({}, vendetta)