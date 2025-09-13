// src/pages/LoginPage.jsx
import {useEffect, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {motion} from "framer-motion";
import {useApp} from "../context/AppContext.jsx";
import Card from "../components/Card.jsx";

// NEW: promo avatars
import farmerImg from "../assets/young-farmer-posing-with-fresh-vegetables.png";
import buyerImg from "../assets/Young_businessman_showing_ok_sign_hand_drawn_cartoon_art_illustration-removebg-preview.png";

// ✅ icons that match context
import { UserPlus, MapPin, BadgeCheck, Leaf } from "lucide-react";

/* --- Small UI bits kept for the left panel --- */
function FeatureItem({icon, children}) {
    return (
        <div className="flex items-center gap-3">
      <span className="w-8 h-8 grid place-items-center rounded-full bg-mint/10 text-mint">
        {/* Icons inherit color from text-mint */}
          {icon}
      </span>
            <span className="heading text-sm text-black/80">{children}</span>
        </div>
    );
}

/* --- Left promo panel (HIDDEN below desktop) --- */
function LeftHero() {
    return (
        <motion.aside
            initial={{opacity: 0, y: 24}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.5}}
            className="hidden lg:flex flex-col justify-center px-8 xl:px-10"
        >
            <div className="max-w-[420px]">
                <h1 className="heading text-3xl xl:text-4xl mb-2">
                    ใช้งานแอป <span className="text-mint">Kaset-Go</span>
                </h1>
                <p className="text-xl text-black/70 mb-8">The digital platform for farm-to-market sustainability.</p>

                {/* promo art: center bubble + image avatars (farmer/buyer) */}
                <div className="relative mb-8 h-44" aria-hidden>
                    {/* center brand bubble stays */}
                    <div className="absolute left-1/3 top-1 w-40 h-40 rounded-full bg-mint/10 border border-mint/20 grid place-items-center">
                        <div className="px-4 py-2 rounded-full bg-white shadow border text-mint heading">
                            Kaset-Go
                        </div>
                    </div>

                    {/* LEFT avatar: เกษตรกร (farmer) */}
                    <div className="absolute left-4 bottom-0 flex items-center gap-2">
                        <div className="w-14 h-14 rounded-full overflow-hidden ring-1 ring-black/10 shadow-sm bg-white">
                            <img
                                src={farmerImg}
                                alt="เกษตรกร"
                                className="w-full h-full object-cover"
                                loading="lazy"
                            />
                        </div>
                        <span className="text-xs bg-white/90 backdrop-blur shadow px-2 py-1 rounded-full">
              เกษตรกร
            </span>
                    </div>

                    {/* RIGHT avatar: ผู้รับซื้อ/โรงงาน (buyer/factory) */}
                    <div className="absolute right-4 top-0 flex items-center gap-2">
            <span className="text-xs bg-white/90 backdrop-blur shadow px-2 py-1 rounded-full">
              ผู้รับซื้อ/โรงงาน
            </span>
                        <div className="w-14 h-14 rounded-full overflow-hidden ring-1 ring-black/10 shadow-sm bg-white">
                            <img
                                src={buyerImg}
                                alt="ผู้รับซื้อ/โรงงาน"
                                className="w-full h-full object-contain"
                                loading="lazy"
                            />
                        </div>
                    </div>
                </div>

                {/* ✅ Context-matching icons */}
                <div className="grid grid-cols-1 gap-4">
                    <FeatureItem icon={<UserPlus size={18} strokeWidth={1.8} />}>
                        สมัครสมาชิก
                    </FeatureItem>
                    <FeatureItem icon={<MapPin size={18} strokeWidth={1.8} />}>
                        โพสต์แปลง หรือ ค้นหาแปลง
                    </FeatureItem>
                    <FeatureItem icon={<BadgeCheck size={18} strokeWidth={1.8} />}>
                        ยืนยันตัวตนและตกลงงาน
                    </FeatureItem>
                    <FeatureItem icon={<Leaf size={18} strokeWidth={1.8} />}>
                        รับรายได้/คาร์บอนเครดิต
                    </FeatureItem>
                </div>
            </div>
        </motion.aside>
    );
}

/* --- Page --- */
export default function LoginPage() {
    const {sendOTP, login} = useApp();
    const nav = useNavigate();

    const [phone, setPhone] = useState("");

    const [otp, setOtp] = useState("");
    const [sent, setSent] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [err, setErr] = useState("");

    // numeric-only helpers
    const onlyDigits = (v) => (v || "").replace(/\D/g, "");
    const allowDigitKeys = (e) => {
        const allowed = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"];
        if (allowed.includes(e.key)) return;
        if (e.ctrlKey || e.metaKey) return;
        if (!/^[0-9]$/.test(e.key)) e.preventDefault();
    };
    const handlePhoneChange = (e) => setPhone(onlyDigits(e.target.value).slice(0, 10));
    const handleOtpChange = (e) => setOtp(onlyDigits(e.target.value).slice(0, 6));

    useEffect(() => {
        if (!sent || cooldown <= 0) return;
        const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
        return () => clearInterval(t);
    }, [sent, cooldown]);

    function reqOtp(e) {
        e.preventDefault();
        setErr("");
        try {
            const ph = onlyDigits(phone);
            if (ph.length !== 10) throw new Error("กรุณากรอกเบอร์โทรศัพท์ 10 หลักให้ถูกต้อง");
            const code = sendOTP(ph);
            setSent(true);
            setCooldown(60);
            alert(`OTP (ทดสอบ): ${code}`);
        } catch (ex) {
            setErr(ex.message);
        }
    }

    async function onLogin(e) {
        e.preventDefault();
        setErr("");
        try {
            const ph = onlyDigits(phone);
            const code = onlyDigits(otp);
            if (ph.length !== 10) throw new Error("กรุณากรอกเบอร์โทรศัพท์ 10 หลักให้ถูกต้อง");
            if (code.length !== 6) throw new Error("กรุณากรอกรหัส OTP 6 หลัก");
            const u = await login({phone: ph, otp: code});
            nav(`/${u.role}-dashboard`);
        } catch (ex) {
            setErr(ex.message);
        }
    }

    return (
        <section className="w-full min-h-svh bg-mint/5">
            {/* One column on mobile/tablet; two columns from desktop up */}
            <div className="mx-auto max-w-[1400px] min-h-svh px-4 sm:px-6
                      grid grid-cols-1 lg:[grid-template-columns:420px_minmax(0,_1fr)] gap-8">
                {/* LEFT: promo (desktop only) */}
                <LeftHero />

                {/* RIGHT: login card (always visible) */}
                <motion.div
                    className="flex items-center justify-center lg:justify-end py-10"
                    initial={{opacity: 0, y: 24}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -24}}
                    transition={{duration: 0.45, ease: "easeInOut"}}
                >
                    <Card className="w-full max-w-[560px] sm:max-w-[480px] lg:max-w-[560px] bg-white">
                        <h2 className="heading text-xl mb-1 text-center">เข้าสู่ระบบ / สร้างบัญชี</h2>
                        <p className="text-xs text-black/50 text-center mb-6">
                            ระบุเบอร์โทรศัพท์เพื่อดำเนินการต่อ
                        </p>

                        <form onSubmit={sent ? onLogin : reqOtp} className="space-y-3">
                            <div>
                                <label className="block text-sm heading mb-1">เบอร์โทรศัพท์</label>
                                <input
                                    type="tel"
                                    className="w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-mint/30"
                                    value={phone}
                                    onChange={handlePhoneChange}
                                    onKeyDown={allowDigitKeys}
                                    inputMode="numeric"
                                    autoComplete="tel-national"
                                    pattern="[0-9]{10}"
                                    maxLength={10}
                                    placeholder="เช่น 0812345678"
                                    required
                                />
                            </div>

                            {!sent ? (
                                <button className="w-full btn-primary">ดำเนินการต่อ</button>
                            ) : (
                                <>
                                    <div>
                                        <label className="block text-sm heading mb-1">OTP</label>
                                        <input
                                            className="w-full px-3 py-2 rounded-xl border tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-mint/30"
                                            value={otp}
                                            onChange={handleOtpChange}
                                            onKeyDown={allowDigitKeys}
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            pattern="[0-9]{6}"
                                            maxLength={6}
                                            placeholder="รหัส 6 หลัก"
                                            required
                                        />
                                    </div>
                                    <button className="w-full btn-primary">เข้าสู่ระบบ</button>

                                    <button
                                        type="button"
                                        disabled={cooldown > 0}
                                        onClick={() => {
                                            try {
                                                const ph = onlyDigits(phone);
                                                if (ph.length !== 10) throw new Error("กรุณากรอกเบอร์โทรศัพท์ 10 หลักให้ถูกต้อง");
                                                const code = sendOTP(ph);
                                                setCooldown(60);
                                                alert(`OTP (ทดสอบ): ${code}`);
                                            } catch (e) {
                                                setErr(e.message);
                                            }
                                        }}
                                        className={`w-full mt-1 px-4 py-2 rounded-xl border transition-colors ${
                                            cooldown > 0
                                                ? "text-black/40 border-black/10 cursor-not-allowed"
                                                : "text-mint border-mint hover:bg-mint/10"
                                        }`}
                                    >
                                        {cooldown > 0 ? `ขอ OTP ใหม่ (${cooldown}s)` : "ขอ OTP ใหม่"}
                                    </button>
                                </>
                            )}

                            {err && <p className="text-sm text-tangerine-red">{err}</p>}

                            {/* Social logins removed */}
                            <p className="text-xs muted text-center pt-2">
                                ยังไม่มีบัญชี?{" "}
                                <Link to="/register" className="underline text-mint">
                                    สมัครสมาชิก
                                </Link>
                            </p>
                        </form>
                    </Card>
                </motion.div>
            </div>
        </section>
    );
}