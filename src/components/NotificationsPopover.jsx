// src/components/NotificationsPopover.jsx
import React, {useEffect, useMemo, useRef, useState} from "react";
import {useApp} from "../context/AppContext.jsx";
import {useNavigate} from "react-router-dom";

const LOCALE = "th-TH";
const fmtDate = (d) =>
    new Intl.DateTimeFormat(LOCALE, {dateStyle: "medium", timeStyle: "short"}).format(d);

function timeAgo(ts) {
    const d = typeof ts === "number" ? new Date(ts) : ts;
    const s = Math.floor((Date.now() - d.getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const day = Math.floor(h / 24);
    if (day === 1) return "yesterday";
    if (day < 7) return `${day}d ago`;
    return new Intl.DateTimeFormat(LOCALE, {dateStyle: "medium"}).format(d);
}

function sectionLabel(dateObj) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const today = new Date(); today.setHours(0,0,0,0);
    const yesterday = new Date(today); yesterday.setDate(today.getDate()-1);
    if (d.getTime() === today.getTime()) return "วันนี้";
    if (d.getTime() === yesterday.getTime()) return "เมื่อวาน";
    return new Intl.DateTimeFormat(LOCALE, {dateStyle: "medium"}).format(d);
}

function TypeIcon({type}) {
    const map = {
        success: {bg:"#E6F7EF", fg:"#059669", path:"M5 13l4 4L19 7"},
        warning: {bg:"#FEF3C7", fg:"#D97706", path:"M12 9v4m0 4h.01"},
        danger:  {bg:"#FEE2E2", fg:"#DC2626", path:"M6 18L18 6M6 6l12 12"},
        info:    {bg:"#DBEAFE", fg:"#2563EB", path:"M13 16h-1v-4h-1m1-4h.01"},
        credit:  {bg:"#E8F5E9", fg:"#2E7D32", path:"M12 6v12m6-6H6"},
    };
    const {bg, fg, path} = map[type] ?? map.info;
    return (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg" style={{background:bg}}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={path}/>
      </svg>
    </span>
    );
}

export default function NotificationsPopover() {
    const {db, user, closeNotif} = useApp();
    const navigate = useNavigate();
    const boxRef = useRef(null);

    // base list (sorted desc)
    const list = useMemo(() => (db?.notifications ?? [])
        .filter(n => n.userId === user?.id)
        .sort((a,b) => b.ts - a.ts), [db, user?.id]);

    // local read-state (ไม่ไปแก้ db เพื่อกันพัง)
    const [readIds, setReadIds] = useState(() => new Set(list.filter(n => n.read).map(n => n.id)));
    useEffect(() => {
        // sync เมื่อมี noti ใหม่
        setReadIds(prev => {
            const next = new Set(prev);
            list.forEach(n => { if (n.read) next.add(n.id); });
            return next;
        });
    }, [list]);

    const unreadCount = useMemo(() => list.filter(n => !readIds.has(n.id)).length, [list, readIds]);

    const [tab, setTab] = useState("all"); // all | unread
    const [q, setQ] = useState("");

    // filter + search
    const filtered = useMemo(() => {
        const kw = q.trim().toLowerCase();
        const src = tab === "unread" ? list.filter(n => !readIds.has(n.id)) : list;
        if (!kw) return src;
        return src.filter(n => (n.text ?? "").toLowerCase().includes(kw) || (n.type ?? "").toLowerCase().includes(kw));
    }, [list, tab, q, readIds]);

    // group by section (Today/Yesterday/Date)
    const sections = useMemo(() => {
        const groups = [];
        let currentKey = null;
        let bucket = null;
        filtered.forEach(n => {
            const d = new Date(n.ts);
            const label = sectionLabel(d);
            if (label !== currentKey) {
                bucket = {key: label, items: []};
                groups.push(bucket);
                currentKey = label;
            }
            bucket.items.push(n);
        });
        return groups;
    }, [filtered]);

    // —— UX: close on ESC & click outside
    useEffect(() => {
        const onKey = (e) => { if (e.key === "Escape") closeNotif(); };
        const onClick = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) closeNotif(); };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onClick);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("mousedown", onClick);
        };
    }, [closeNotif]);

    const markAllRead = () => setReadIds(new Set(list.map(n => n.id)));
    const markOneRead = (id) => setReadIds(prev => new Set(prev).add(id));

    const onItemClick = (n) => {
        markOneRead(n.id);
        if (n.href) navigate(n.href);
        closeNotif();
    };

    return (
        <div className="fixed inset-0 z-[59] pointer-events-none">
            {/* backdrop (click-through disabled except on panel via pointer-events) */}
            <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px]"></div>

            <div
                ref={boxRef}
                role="dialog"
                aria-modal="true"
                className="pointer-events-auto absolute top-16 right-4 w-[min(92vw,420px)] rounded-2xl shadow-2xl border border-emerald-100 bg-white/95 ring-1 ring-emerald-50"
            >
                {/* Header */}
                <div className="p-3 border-b bg-gradient-to-r from-emerald-50/80 to-white rounded-t-2xl">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="text-base font-semibold text-emerald-900">การแจ้งเตือน</div>
                            {unreadCount > 0 && (
                                <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-600 text-white">{unreadCount} ใหม่</span>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <button onClick={markAllRead}
                                    className="text-xs px-2 py-1 rounded-md border border-emerald-200 text-emerald-700 hover:bg-emerald-50">
                                Mark all read
                            </button>
                            <button onClick={closeNotif}
                                    className="text-xs px-2 py-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700">
                                ปิด
                            </button>
                        </div>
                    </div>

                    {/* Tabs + Search */}
                    <div className="mt-3 flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-emerald-200 p-0.5 bg-white">
                            <button
                                className={`px-3 py-1.5 text-xs rounded-md ${tab==='all' ? 'bg-emerald-600 text-white' : 'text-emerald-700 hover:bg-emerald-50'}`}
                                onClick={()=>setTab('all')}
                            >ทั้งหมด</button>
                            <button
                                className={`px-3 py-1.5 text-xs rounded-md ${tab==='unread' ? 'bg-emerald-600 text-white' : 'text-emerald-700 hover:bg-emerald-50'}`}
                                onClick={()=>setTab('unread')}
                            >ยังไม่อ่าน</button>
                        </div>
                        <div className="flex-1"/>
                        <div className="relative">
                            <input
                                className="pl-9 pr-3 py-1.5 text-xs rounded-md border border-emerald-200 w-[180px] focus:outline-none focus:ring-2 focus:ring-emerald-400"
                                placeholder="ค้นหาแจ้งเตือน…"
                                value={q}
                                onChange={e=>setQ(e.target.value)}
                            />
                            <svg className="absolute left-2 top-1/2 -translate-y-1/2" width="16" height="16" viewBox="0 0 24 24" stroke="#2C444C" fill="none" strokeWidth="2">
                                <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>
                            </svg>
                        </div>
                    </div>
                </div>

                {/* List */}
                <div className="max-h-[65vh] overflow-auto p-2">
                    {sections.map(sec => (
                        <div key={sec.key} className="mb-3">
                            <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm px-2 py-1 text-[11px] font-medium text-emerald-700">
                                {sec.key}
                            </div>
                            <ul className="space-y-1.5">
                                {sec.items.map(n => {
                                    const unread = !readIds.has(n.id);
                                    const type = n.type || "info";
                                    return (
                                        <li key={n.id}>
                                            <button
                                                onClick={()=>onItemClick(n)}
                                                className={`w-full text-left p-2 rounded-xl border transition hover:-translate-y-0.5 hover:shadow-sm
                                   ${unread ? 'border-emerald-200 bg-emerald-50/60' : 'border-emerald-100 bg-white hover:bg-emerald-50/40'}`}
                                            >
                                                <div className="flex gap-2">
                                                    <TypeIcon type={type}/>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="font-medium text-sm text-charcoal truncate">
                                                                {n.title || n.text?.slice(0, 80) || "การแจ้งเตือน"}
                                                            </div>
                                                            <div className="shrink-0 text-[11px] text-charcoal/60">{timeAgo(n.ts)}</div>
                                                        </div>
                                                        {n.text && (
                                                            <div className="text-xs text-charcoal/80 line-clamp-2">
                                                                {n.text}
                                                            </div>
                                                        )}
                                                        <div className="mt-1 text-[11px] text-charcoal/50">{fmtDate(new Date(n.ts))}</div>
                                                    </div>
                                                    {unread && <span className="mt-1 h-2.5 w-2.5 rounded-full bg-emerald-500 self-start"/>}
                                                </div>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}

                    {!sections.length && (
                        <div className="p-6 text-center text-sm text-charcoal/60">
                            ยังไม่มีการแจ้งเตือน
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}