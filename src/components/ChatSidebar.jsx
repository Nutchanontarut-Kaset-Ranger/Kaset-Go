import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { motion, AnimatePresence } from "framer-motion";

/**
 * ChatSidebar – UI ลื่น + framer-motion
 * - แก้จอขาว: ย้าย onSend ไว้ก่อน onKeyDownInput (เลี่ยง TDZ error)
 * - อนิเมชัน: Backdrop, Slide-in Panel, Chat item hover, Message bubble pop
 */

function classNames(...xs) {
    return xs.filter(Boolean).join(" ");
}
function initials(name = "") {
    const parts = name.trim().split(/\s+/);
    if (!parts.length) return "??";
    const [a, b] = [parts[0]?.[0], parts[1]?.[0]];
    return (a || "").toUpperCase() + (b || "").toUpperCase();
}
function formatTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function lastMessagePreview(c) {
    const m = c?.messages?.[c.messages.length - 1];
    if (!m) return "";
    const t = (m.text || "").replace(/\s+/g, " ").trim();
    return t.length > 36 ? t.slice(0, 36) + "…" : t;
}
function Avatar({ name, size = 36 }) {
    return (
        <div
            className="flex items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-semibold select-none shadow-inner"
            style={{ width: size, height: size, fontSize: Math.max(12, Math.floor(size / 3)) }}
            aria-hidden="true"
        >
            {initials(name)}
        </div>
    );
}
function TypingDots({ className = "" }) {
    return (
        <span className={classNames("inline-flex items-center gap-1 text-xs text-emerald-700", className)}>
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.2s]" />
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:0s]" />
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.2s]" />
      <span className="sr-only">กำลังพิมพ์…</span>
    </span>
    );
}

export default function ChatSidebar() {
    const { db, user, listChats, sendMessage, closeChat } = useApp();

    // ----- Data -----
    const allChats = useMemo(() => (user ? listChats() : []), [listChats, user]);

    // Search/filter
    const [q, setQ] = useState("");
    const chats = useMemo(() => {
        const term = q.trim().toLowerCase();
        if (!term) return allChats;
        return allChats.filter((c) => {
            const name = membersNameFrom(c, db?.users, user)?.toLowerCase() || "";
            const last = lastMessagePreview(c).toLowerCase();
            return name.includes(term) || last.includes(term) || String(c.id).includes(term);
        });
    }, [q, allChats, db?.users, user]);

    // Active chat + unread tracking
    const [active, setActive] = useState(allChats[0]?.id ?? null);
    useEffect(() => {
        if (!allChats.length) {
            setActive(null);
            return;
        }
        if (!active || !allChats.some((c) => c.id === active)) {
            setActive(allChats[0].id);
        }
    }, [allChats, active]);

    // lastSeen per chatId (in-memory badge)
    const [lastSeen, setLastSeen] = useState({});
    const markSeen = useCallback((cid) => setLastSeen((s) => ({ ...s, [cid]: Date.now() })), []);

    // Resolve active chat
    const chat = useMemo(() => chats.find((c) => c.id === active) ?? null, [chats, active]);

    // ----- Input/UX -----
    const [text, setText] = useState("");
    const [showActionsFor, setShowActionsFor] = useState(null);
    const textareaRef = useRef(null);
    const listRef = useRef(null);
    const bottomRef = useRef(null);

    // Scroll to bottom when chat/messages change
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
        if (chat?.id) markSeen(chat.id);
    }, [chat?.id, chat?.messages?.length, markSeen]);

    // Auto-resize textarea
    // Auto-resize textarea (min 44px, max 160px)
    const autosize = useCallback(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = "auto";
        const min = 44;   // 44px = h-11
        const max = 160;  // ~8 บรรทัด
        const next = Math.min(Math.max(el.scrollHeight, min), max);
        el.style.height = next + "px";
    }, []);
    useEffect(() => {
        autosize();
    }, [text, autosize, chat?.id]);

    const onChangeInput = useCallback((e) => setText(e.target.value), []);

    // --- Send message (ประกาศก่อน onKeyDownInput เพื่อเลี่ยง TDZ) ---
    const onSend = useCallback(() => {
        const msg = (text || "").trim();
        if (!chat || !msg) return;
        sendMessage(chat.id, msg);
        setText("");
        textareaRef.current?.focus();
    }, [chat, sendMessage, text]);

    // Keyboard: send / close / navigate chats
    const onKeyDownInput = useCallback(
        (e) => {
            // Don't send while an IME (Thai/Japanese/etc) is composing
            if (e.isComposing || e.keyCode === 229) return;

            // Enter = send (Shift+Enter for newline)
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
                return;
            }

            // Esc = close chat (only if a chat is open)
            if (e.key === "Escape") {
                if (chat && confirm("ปิดหน้าต่างแชทตอนนี้หรือไม่?")) {
                    closeChat();
                }
                return;
            }

            // Focus search
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                document.getElementById("chat-search")?.focus();
                return;
            }

            // ArrowUp/Down: only navigate chats when caret is at start/end (avoid hijacking multiline edit)
            if (["ArrowUp", "ArrowDown"].includes(e.key) && chats.length) {
                const el = textareaRef.current;
                if (!el) return;

                const atStart =
                    e.key === "ArrowUp" && el.selectionStart === 0 && el.selectionEnd === 0;
                const atEnd =
                    e.key === "ArrowDown" &&
                    el.selectionStart === el.value.length &&
                    el.selectionEnd === el.value.length;

                if (!e.shiftKey && (atStart || atEnd)) {
                    e.preventDefault();
                    const idx = chats.findIndex((c) => c.id === active);
                    if (idx >= 0) {
                        const nextIdx =
                            e.key === "ArrowDown"
                                ? Math.min(idx + 1, chats.length - 1)
                                : Math.max(idx - 1, 0);
                        setActive(chats[nextIdx].id);
                    }
                }
            }
        },
        [onSend, closeChat, chats, active, chat]
    );

    // Derived
    const membersName = useCallback((c) => membersNameFrom(c, db?.users, user) || "ไม่ทราบชื่อ", [db?.users, user]);
    const otherName = membersName(chat);
    const lastTs = chat?.messages?.[chat.messages.length - 1]?.ts;

    // Fake "other-typing" indicator
    const [otherTyping, setOtherTyping] = useState(false);
    useEffect(() => {
        if (!chat) return;
        let prev = 0;
        const id = setInterval(() => {
            const len = text.length;
            if (len > prev + 3) {
                setOtherTyping(true);
                setTimeout(() => setOtherTyping(false), 2000);
            }
            prev = len;
        }, 600);
        return () => clearInterval(id);
    }, [chat, text]);

    // Helpers
    function isUnread(c) {
        const last = c?.messages?.[c.messages.length - 1];
        if (!last) return false;
        if (last.from === user?.id) return false;
        const seen = lastSeen[c.id] || 0;
        return (last.ts || 0) > seen;
    }
    function membersNameFrom(c, users, u) {
        if (!c || !u) return null;
        const otherId = c.members.find((m) => m !== u.id);
        return users?.find((x) => x.id === otherId)?.name || null;
    }

    // Message actions
    const onCopy = (txt) => {
        navigator.clipboard?.writeText(txt).then(() => {
            const el = document.createElement("div");
            el.textContent = "คัดลอกแล้ว";
            el.className =
                "fixed bottom-5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-sm px-3 py-1.5 rounded-md shadow-lg transition opacity-0";
            document.body.appendChild(el);
            requestAnimationFrame(() => (el.style.opacity = "1"));
            setTimeout(() => {
                el.style.opacity = "0";
                setTimeout(() => el.remove(), 200);
            }, 900);
        });
    };
    const onDelete = (cid, ts, from) => {
        if (from !== user?.id) return;
        if (!confirm("ลบข้อความนี้หรือไม่?")) return;
        const chatIdx = db.chats.findIndex((c) => c.id === cid);
        if (chatIdx >= 0) {
            const mm = db.chats[chatIdx].messages || [];
            const idx = mm.findIndex((m) => m.ts === ts);
            if (idx >= 0) mm.splice(idx, 1);
        }
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 0);
    };

    // --- motion variants ---
    const backdrop = { hidden: { opacity: 0 }, visible: { opacity: 1 } };
    const panel = {
        hidden: { x: "100%" },
        visible: { x: 0, transition: { type: "spring", stiffness: 420, damping: 34 } },
        exit: { x: "100%", transition: { type: "tween", duration: 0.2 } }
    };
    const msgBubble = {
        hidden: { opacity: 0, y: 10, scale: 0.98 },
        visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 520, damping: 26 } }
    };

    return (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="หน้าต่างแชท">
            {/* Backdrop */}
            <motion.div
                className="absolute inset-0 bg-black/40 backdrop-blur-[1.5px]"
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={backdrop}
                onClick={closeChat}
            />

            {/* Panel */}
            <AnimatePresence initial={false}>
                <motion.div
                    key="chat-panel"
                    className="absolute right-0 top-0 h-full w-[min(92vw,420px)] bg-white border-l shadow-2xl flex flex-col"
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    variants={panel}
                >
                    {/* Topbar */}
                    <div className="px-3 py-2 border-b bg-gradient-to-r from-emerald-50 via-emerald-50/60 to-transparent">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <Avatar name={otherName} size={32} />
                                <div className="min-w-0">
                                    <div className="font-semibold truncate">{otherName || "เลือกห้อง"}</div>
                                    <div className="text-xs text-emerald-700/80">
                                        อัพเดตล่าสุด {lastTs ? formatTime(lastTs) : "-"}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    className="text-sm px-2 py-1 rounded-md border border-emerald-200 text-emerald-700 hover:bg-emerald-50 transition"
                                    onClick={() => {
                                        closeChat();
                                    }}
                                    aria-label="ปิดแชท"
                                    title="ปิด"
                                >
                                    ปิด
                                </button>
                            </div>
                        </div>

                        {/* Search */}
                        <div className="mt-2">
                            <label htmlFor="chat-search" className="sr-only">ค้นหา</label>
                            <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400">🔎</span>
                                <input
                                    id="chat-search"
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="ค้นหาชื่อ/ข้อความ… (Ctrl/⌘+K)"
                                    className="w-full pl-8 pr-2 py-1.5 rounded-md border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                                />
                                {q && (
                                    <button
                                        className="absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        onClick={() => setQ("")}
                                        aria-label="ล้างการค้นหา"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Body */}
                    <div className="flex-1 grid grid-cols-3 min-h-0">
                        {/* Sidebar: chat list */}
                        <div ref={listRef} className="border-r overflow-auto bg-slate-50/60">
                            {chats.map((c) => {
                                const name = membersName(c);
                                const preview = lastMessagePreview(c);
                                const ts = c?.messages?.[c.messages.length - 1]?.ts;
                                const isActive = active === c.id;
                                const unread = isUnread(c);

                                return (
                                    <motion.button
                                        key={c.id}
                                        whileHover={{ backgroundColor: "rgba(255,255,255,1)" }}
                                        whileTap={{ scale: 0.99 }}
                                        onClick={() => {
                                            setActive(c.id);
                                            markSeen(c.id);
                                        }}
                                        className={classNames(
                                            "w-full text-left px-3 py-2 border-b flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
                                            isActive ? "bg-white" : ""
                                        )}
                                        aria-current={isActive ? "true" : "false"}
                                    >
                                        <div className="relative">
                                            <Avatar name={name} />
                                            {unread && (
                                                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <div className="text-sm font-medium truncate">{name}</div>
                                                <div className="ml-auto text-[11px] text-slate-500">{ts ? formatTime(ts) : ""}</div>
                                            </div>
                                            <div className="text-xs text-slate-500 truncate">{preview || "เริ่มการสนทนา"}</div>
                                        </div>
                                    </motion.button>
                                );
                            })}
                            {!chats.length && <div className="p-3 text-slate-500 text-sm">ยังไม่มีการสนทนา</div>}
                        </div>

                        {/* Chat window */}
                        <div className="col-span-2 flex flex-col min-h-0">
                            {/* Messages */}
                            <div className="flex-1 overflow-auto p-3 space-y-2 bg-white">
                                <AnimatePresence initial={false}>
                                    {chat?.messages?.map((m, i) => {
                                        const mine = user && m.from === user.id;
                                        const showMenu = showActionsFor === m.ts;
                                        return (
                                            <motion.div
                                                key={`${m.ts ?? i}-${m.from}`}
                                                className={classNames("flex", mine ? "justify-end" : "justify-start")}
                                                initial="hidden"
                                                animate="visible"
                                                exit="hidden"
                                                variants={msgBubble}
                                            >
                                                <div
                                                    className={classNames(
                                                        "group relative max-w-[80%] px-3 py-2 rounded-2xl shadow-sm break-words ring-1",
                                                        mine
                                                            ? "bg-emerald-500 text-white rounded-br-md ring-emerald-600/50"
                                                            : "bg-slate-100 text-slate-900 rounded-bl-md ring-slate-200"
                                                    )}
                                                >
                                                    <div className="whitespace-pre-wrap">{m.text}</div>
                                                    <div className={classNames("mt-1 text-[11px]", mine ? "text-emerald-50/90" : "text-slate-500/90")}>
                                                        {m.ts ? formatTime(m.ts) : ""}
                                                    </div>

                                                    {/* Hover actions */}
                                                    <div
                                                        className={classNames(
                                                            "absolute top-1",
                                                            mine ? "left-1" : "right-1",
                                                            "opacity-0 group-hover:opacity-100 transition-opacity"
                                                        )}
                                                    >
                                                        <div className="flex items-center gap-1 bg-white/80 backdrop-blur px-1 py-0.5 rounded shadow ring-1 ring-slate-200">
                                                            <button
                                                                className="text-[11px] px-1 rounded hover:bg-slate-100"
                                                                onClick={() => onCopy(m.text)}
                                                                title="คัดลอก"
                                                            >
                                                                คัดลอก
                                                            </button>
                                                            {mine && (
                                                                <button
                                                                    className="text-[11px] px-1 rounded hover:bg-slate-100 text-rose-600"
                                                                    onClick={() => onDelete(chat.id, m.ts, m.from)}
                                                                    title="ลบ"
                                                                >
                                                                    ลบ
                                                                </button>
                                                            )}
                                                            <button
                                                                className="text-[11px] px-1 rounded hover:bg-slate-100"
                                                                onClick={() => setShowActionsFor(showMenu ? null : m.ts)}
                                                                title="เพิ่มเติม"
                                                            >
                                                                ⋯
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>

                                {/* Typing indicator */}
                                <AnimatePresence>
                                    {chat && otherTyping && (
                                        <motion.div
                                            className="flex justify-start"
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 6 }}
                                        >
                                            <div className="max-w-[70%] px-3 py-2 rounded-2xl bg-slate-100 text-slate-900 rounded-bl-md shadow-sm ring-1 ring-slate-200">
                                                <TypingDots />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {!chat && <div className="p-3 text-slate-500 text-sm">เลือกห้องทางซ้าย</div>}
                                <div ref={bottomRef} />
                            </div>

                            {/* Composer */}
                            <div className="p-2 border-t bg-slate-50">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        className="h-11 w-11 shrink-0 grid place-items-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                                        title="อีโมจิ (ยังไม่รองรับ)"
                                        aria-label="อีโมจิ"
                                    >
                                        😊
                                    </button>

                                    <div className="flex-1">
      <textarea
          ref={textareaRef}
          className="w-full resize-none px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 leading-5"
          style={{ minHeight: 44, maxHeight: 160 }}
          value={text}
          onChange={onChangeInput}
          onInput={autosize}
          onKeyDown={onKeyDownInput}
          placeholder="พิมพ์ข้อความ…"
          aria-label="พิมพ์ข้อความ"
          rows={1}
          autoComplete="off"
      />
                                    </div>

                                    <button
                                        className={classNames(
                                            "h-11 px-4 shrink-0 rounded-lg font-medium text-white shadow-sm transition",
                                            text.trim()
                                                ? "bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                                                : "bg-emerald-400/50 cursor-not-allowed"
                                        )}
                                        onClick={onSend}
                                        disabled={!text.trim()}
                                        aria-label="ส่ง"
                                    >
                                        ส่ง
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}