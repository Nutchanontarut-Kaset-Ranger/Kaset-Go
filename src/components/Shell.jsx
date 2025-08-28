import {BellRing, MessagesSquare} from "lucide-react";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import NotificationsPopover from "./NotificationsPopover.jsx";
import ChatSidebar from "./ChatSidebar.jsx";
import logoHero from "../assets/1000050318.webp";
import {useEffect, useState} from "react";

export default function Shell({children}) {
    const {user, logout, unreadCount, ui, openChat, openNotif, closeNotif} = useApp();
    const {pathname} = useLocation();
    const nav = useNavigate();
    const isLanding = pathname === "/";

    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        function onScroll() {
            setScrolled(window.scrollY > 0);
        }

        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const unread = user ? unreadCount(user.id) : 0;

    function goHome() {
        if (!user) nav("/");
        else nav(`/${user.role}-dashboard`);
    }

    return (
        <div className="w-full min-h-screen bg-white">
            <header
                className={`sticky top-0 z-50 w-full bg-[#F7DDAD] transition-shadow ${scrolled ? "shadow-md" : ""}`}>
                <div className="text-charcoal">
                    <div className="w-full flex items-center justify-between px-6 sm:px-8 lg:px-12 py-3">
                        <button onClick={goHome} className="flex items-center gap-2">
                            <img src={logoHero} alt="Kaset-Go Logo" className="h-10 w-auto"/>
                            <div className="flex flex-col leading-tight">
                                <span className="text-base font-semibold text-charcoal">Kaset-Go</span>
                                <span className="text-[0.65rem] text-mint">by Kaset-Ranger</span>
                            </div>
                        </button>

                        <div className="flex items-center gap-3 pr-2 sm:pr-4 lg:pr-6">
                            {user ? (
                                <>
                                    <button
                                        onClick={() => ui.notifOpen ? closeNotif() : openNotif()}
                                        className="relative px-2 hover:text-avocado"
                                        title="แจ้งเตือน"
                                    >
                                        <span className="sr-only">แจ้งเตือน</span>
                                        <BellRing className="w-5 h-5"/>
                                        {!!unread && (
                                            <span
                                                className="absolute -top-1 -right-0 text-[10px] leading-none bg-tangerine-red text-white rounded-full px-1.5 py-0.5">
                        {unread}
                      </span>
                                        )}
                                    </button>
                                    <button onClick={openChat} className="px-2 hover:text-avocado" title="แชท">
                                        <MessagesSquare className="w-5 h-5"/>
                                    </button>
                                    <div className="hidden sm:flex items-center gap-2">
                                        <img src={user.avatar} alt="" className="h-8 w-8 rounded-full object-cover"/>
                                        <span className="text-sm">{user.name}</span>
                                    </div>
                                    <button
                                        onClick={() => nav('/dev-bypass')}
                                        className="px-3 py-1.5 rounded-xl border text-sm hover:bg-black/5"
                                        title="Developer Bypass"
                                    >
                                        DevBypass
                                    </button>
                                    <button
                                        onClick={() => {
                                            logout();
                                            nav("/");
                                        }}
                                        className="px-3 py-1.5 rounded-xl bg-tangerine-red text-white text-sm hover:opacity-95"
                                    >
                                        ออกจากระบบ
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => nav('/dev-bypass')}
                                            className="text-sm px-2 py-1 rounded-xl border hover:bg-black/5"
                                            title="Developer Bypass">DevBypass
                                    </button>
                                    <Link to="/login" className="text-sm hover:text-avocado">เข้าสู่ระบบ</Link>
                                    <Link to="/register" className="text-sm text-mint font-semibold">สมัครสมาชิก</Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <main className="w-full min-h-screen">{children}</main>

            {ui.notifOpen && <NotificationsPopover/>}
            {ui.showChat && <ChatSidebar/>}
        </div>
    );
}