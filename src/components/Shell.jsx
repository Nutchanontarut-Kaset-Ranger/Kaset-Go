// src/layouts/Shell.jsx
import {
    BellRing,
    MessagesSquare,
    ChevronDown,
    LogOut,
    User as UserIcon,
    PencilLine,
    LogIn,
    UserPlus
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import NotificationsPopover from "./NotificationsPopover.jsx";
import ChatSidebar from "./ChatSidebar.jsx";
import ProfileModal from "../components/ProfileModal.jsx";
import logoHero from "../assets/1000050318.webp";
import { useEffect, useRef, useState } from "react";

export default function Shell({ children }) {
    // ⬇️ เพิ่ม closeChat เพื่อปิดแชทก่อนเปิดโมดัล
    const {
        user,
        logout,
        unreadCount,
        ui,
        openChat,
        closeChat,       // <— NEW (ควรมีใน AppContext; ถ้าไม่มีจะเช็ค typeof ด้านล่าง)
        openNotif,
        closeNotif,
        openProfileModal
    } = useApp();

    const { pathname } = useLocation();
    const nav = useNavigate();

    const hideNav = pathname === "/login" || pathname === "/register";
    const isLanding = pathname === "/";

    const [scrolled, setScrolled] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [profileModalOpen, setProfileModalOpen] = useState(false); // fallback-only
    const profileRef = useRef(null);

    // helper: ปิด overlay ทั้งหมดก่อนเปิด ProfileModal
    const hideOverlays = () => {
        if (ui?.notifOpen) closeNotif?.();
        // ปิดแชทถ้าเปิดอยู่
        if (typeof closeChat === "function") closeChat();
    };

    // helper: เปิด editor ด้วย priority = context -> local
    const openProfileEditor = () => {
        hideOverlays();
        if (typeof openProfileModal === "function") {
            openProfileModal();
        } else {
            setProfileModalOpen(true);
        }
    };

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 2);
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        setProfileOpen(false);
    }, [pathname]);

    useEffect(() => {
        function onDocClick(e) {
            if (!profileRef.current) return;
            if (!profileRef.current.contains(e.target)) setProfileOpen(false);
        }
        if (profileOpen) document.addEventListener("mousedown", onDocClick);
        return () => document.removeEventListener("mousedown", onDocClick);
    }, [profileOpen]);

    useEffect(() => {
        function onKey(e) {
            const tag = (e.target?.tagName || "").toLowerCase();
            const typing =
                tag === "input" || tag === "textarea" || e.target?.isContentEditable;

            if (!typing && (e.key === "n" || e.key === "N")) {
                e.preventDefault();
                ui?.notifOpen ? closeNotif?.() : openNotif?.();
            }
            if (!typing && (e.key === "c" || e.key === "C")) {
                e.preventDefault();
                openChat?.();
            }
            // quality of life: Esc closes overlays/dropdown
            if (!typing && e.key === "Escape") {
                if (ui?.notifOpen) closeNotif?.();
                closeChat?.();
                setProfileOpen(false);
            }
        }

        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [ui?.notifOpen, openChat, openNotif, closeNotif, closeChat]);

    const unread = user ? unreadCount(user.id) : 0;

    function goHome() {
        if (!user) nav("/");
        else nav(`/${user.role}-dashboard`);
    }

    const modalOpen = Boolean(ui?.profileModalOpen || profileModalOpen);

    return (
        <div className="w-full min-h-screen bg-white text-charcoal">
            {!hideNav && (
                <header
                    className={`sticky top-0 z-50 w-full transition-all ${scrolled ? "shadow-md" : ""}`}
                    aria-label="Primary Navigation"
                >
                    <div className="bg-gradient-to-r from-[#F7DDAD] via-[#F4E8C9] to-[#E9F7F0]">
                        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="flex h-16 items-center justify-between">
                                {/* Brand */}
                                <button
                                    onClick={goHome}
                                    className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint rounded-lg px-1 py-1"
                                    aria-label="Go to homepage"
                                >
                                    <img src={logoHero} alt="Kaset-Go Logo" className="h-10 w-auto rounded-sm" />
                                    <div className="hidden sm:flex flex-col leading-tight text-left">
                                        <span className="text-base font-semibold text-charcoal">Kaset-Go</span>
                                        <span className="text-[0.7rem] text-mint">by Kaset-Ranger</span>
                                    </div>
                                </button>

                                {/* Right actions */}
                                <div className="flex items-center gap-1 sm:gap-2 flex-nowrap">
                                    {user ? (
                                        <>
                                            {/* Notifications */}
                                            <button
                                                onClick={() => (ui.notifOpen ? closeNotif() : openNotif())}
                                                className="relative p-2 rounded-lg hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-mint"
                                                title="แจ้งเตือน"
                                                aria-label="Notifications"
                                                aria-haspopup="dialog"
                                                aria-expanded={ui.notifOpen}
                                            >
                                                <BellRing className="w-5 h-5" />
                                                {!!unread && (
                                                    <>
                            <span
                                className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center rounded-full bg-tangerine-red text-white text-[10px] h-4 min-w-[16px] px-1 shadow-md"
                                aria-live="polite"
                            >
                              {unread}
                            </span>
                                                        <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 w-4 rounded-full animate-ping bg-tangerine-red/50" />
                                                    </>
                                                )}
                                            </button>

                                            {/* Chat */}
                                            <button
                                                onClick={openChat}
                                                className="p-2 rounded-lg hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-mint"
                                                title="แชท"
                                                aria-label="Open chat"
                                            >
                                                <MessagesSquare className="w-5 h-5" />
                                            </button>

                                            {/* Profile dropdown */}
                                            <div className="relative" ref={profileRef}>
                                                <button
                                                    onClick={() => setProfileOpen((s) => !s)}
                                                    className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-mint"
                                                    aria-haspopup="menu"
                                                    aria-expanded={profileOpen}
                                                    title={user.name}
                                                >
                                                    <img src={user.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                                                    <span className="hidden sm:inline text-sm max-w-[10rem] truncate">
                            {user.name}
                          </span>
                                                    <ChevronDown className="hidden sm:block h-4 w-4 opacity-70" />
                                                </button>

                                                {profileOpen && (
                                                    <div
                                                        role="menu"
                                                        className="absolute right-0 mt-2 w-52 rounded-xl border border-black/10 bg-white/95 backdrop-blur shadow-lg overflow-hidden"
                                                    >
                                                        <div className="px-3 py-2 text-xs text-charcoal/70 border-b border-black/5">
                                                            เข้าสู่ระบบเป็น <span className="font-semibold">{user.role}</span>
                                                        </div>

                                                        {/* หน้าหลักของฉัน */}
                                                        <button
                                                            role="menuitem"
                                                            onClick={() => {
                                                                setProfileOpen(false);
                                                                nav(`/${user.role}-dashboard`);
                                                            }}
                                                            className="w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-black/5"
                                                        >
                                                            <UserIcon className="h-4 w-4" />
                                                            หน้าหลักของฉัน
                                                        </button>

                                                        {/* แก้ไขโปรไฟล์ -> เปิด ProfileModal (ปิด overlays ก่อน) */}
                                                        <button
                                                            role="menuitem"
                                                            onClick={() => {
                                                                setProfileOpen(false);
                                                                setTimeout(openProfileEditor, 0);
                                                            }}
                                                            className="w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-black/5"
                                                        >
                                                            <PencilLine className="h-4 w-4" />
                                                            แก้ไขโปรไฟล์
                                                        </button>

                                                        {/* DevBypass – เฉพาะใน dropdown และซ่อนบนหน้า Landing */}
                                                        {!isLanding && (
                                                            <button
                                                                role="menuitem"
                                                                onClick={() => {
                                                                    setProfileOpen(false);
                                                                    nav("/dev-bypass");
                                                                }}
                                                                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-black/5"
                                                            >
                                                                <UserIcon className="h-4 w-4" />
                                                                เฉพาะแอดมิน
                                                            </button>
                                                        )}

                                                        {/* ออกจากระบบ */}
                                                        <button
                                                            role="menuitem"
                                                            onClick={() => {
                                                                setProfileOpen(false);
                                                                logout();
                                                                nav("/");
                                                            }}
                                                            className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-tangerine-red hover:bg-tangerine-red/5"
                                                        >
                                                            <LogOut className="h-4 w-4" />
                                                            ออกจากระบบ
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            {/* guest */}
                                            <Link
                                                to="/login"
                                                className="inline-flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-black/5"
                                                title="เข้าสู่ระบบ"
                                            >
                                                <LogIn className="h-4 w-4 sm:hidden" />
                                                <span className="hidden sm:inline">เข้าสู่ระบบ</span>
                                                <span className="sm:hidden">เข้า</span>
                                            </Link>
                                            <Link
                                                to="/register"
                                                className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-mint px-3 py-1.5 rounded-lg hover:opacity-95"
                                                title="สมัครสมาชิก"
                                            >
                                                <UserPlus className="h-4 w-4 sm:hidden" />
                                                <span className="hidden sm:inline">สมัครสมาชิก</span>
                                                <span className="sm:hidden">สมัคร</span>
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        </nav>
                    </div>
                </header>
            )}

            <main className="w-full min-h-screen">{children}</main>

            {/* 🔒 ระหว่างโมดัลเปิด ไม่แสดง overlays เพื่อกันคลิกทับ */}
            {!hideNav && ui.notifOpen && !modalOpen && <NotificationsPopover />}
            {!hideNav && ui.showChat && !modalOpen && <ChatSidebar />}

            {/* Fallback modal: ครอบด้วย container z สูง เพื่อชนะ header/z อื่น ๆ */}
            {profileModalOpen && (
                <div className="fixed inset-0 z-[200]">
                    <ProfileModal
                        open={profileModalOpen}
                        isOpen={profileModalOpen}
                        user={user}
                        onClose={() => setProfileModalOpen(false)}
                    />
                </div>
            )}
        </div>
    );
}