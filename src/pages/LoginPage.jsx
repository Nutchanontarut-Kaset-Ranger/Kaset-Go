import {useEffect, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import Card from "../components/Card.jsx";
import {motion} from "framer-motion";

export default function LoginPage() {
    const {sendOTP, login} = useApp();
    const nav = useNavigate();
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [sent, setSent] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [err, setErr] = useState("");

    // --- Input security helpers (numeric-only) ---
    const onlyDigits = (v) => (v || "").replace(/\D/g, "");
    const allowDigitKeys = (e) => {
        const allowed = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"];
        if (allowed.includes(e.key)) return;
        if (e.ctrlKey || e.metaKey) return; // allow copy/paste/select all shortcuts
        if (!/^[0-9]$/.test(e.key)) {
            e.preventDefault();
        }
    };
    const handlePhoneChange = (e) => {
        const digits = onlyDigits(e.target.value).slice(0, 10); // limit to 10
        setPhone(digits);
    };
    const handleOtpChange = (e) => {
        const digits = onlyDigits(e.target.value).slice(0, 6); // 6-digit OTP
        setOtp(digits);
    };

    useEffect(() => {
        if (!sent || cooldown <= 0) return;
        const t = setInterval(() => setCooldown(c => c > 0 ? c - 1 : 0), 1000);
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
        <motion.section
            className="w-full min-h-screen bg-white flex items-center justify-center px-4"
            initial={{opacity: 0, y: 40}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -40}}
            transition={{duration: 0.45, ease: "easeInOut"}}
        >
            <Card className="w-full max-w-md">
                <h1 className="heading text-xl mb-4">เข้าสู่ระบบ</h1>
                <form onSubmit={sent ? onLogin : reqOtp} className="space-y-3">
                    <div>
                        <label className="block text-sm heading mb-1">เบอร์โทรศัพท์</label>
                        <input
                            type="tel"
                            className="w-full px-3 py-2 rounded-xl border"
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
                    {sent && (
                        <div>
                            <label className="block text-sm heading mb-1">OTP</label>
                            <input
                                className="w-full px-3 py-2 rounded-xl border tracking-widest text-center"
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
                    )}
                    {err && <p className="text-sm text-tangerine-red">{err}</p>}

                    {!sent ? (
                        <button className="w-full btn-primary">รับรหัส OTP</button>
                    ) : (
                        <>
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
                                className={`w-full mt-2 px-4 py-2 rounded-xl border ${cooldown > 0 ? "text-black/40 border-black/10 cursor-not-allowed" : "text-mint border-mint hover:bg-mint/10"}`}
                            >
                                {cooldown > 0 ? `ขอ OTP ใหม่ (${cooldown}s)` : "ขอ OTP ใหม่"}
                            </button>
                        </>
                    )}

                    <p className="text-xs muted text-center">
                        ยังไม่มีบัญชี? <Link to="/register" className="underline text-mint">สมัครสมาชิก</Link>
                    </p>
                </form>
            </Card>
        </motion.section>
    );
}