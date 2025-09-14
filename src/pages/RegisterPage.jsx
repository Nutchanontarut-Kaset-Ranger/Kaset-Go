// src/pages/RegisterPage.jsx
import Card from "../components/Card.jsx";
import {useEffect, useRef, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import {motion} from "framer-motion";

import farmerImg from "../assets/young-farmer-posing-with-fresh-vegetables.png";
import buyerImg from "../assets/Young_businessman_showing_ok_sign_hand_drawn_cartoon_art_illustration-removebg-preview.png";
import { UserPlus, MapPin, BadgeCheck, Leaf } from "lucide-react";

/* ---------- Small reusable item ---------- */
function FeatureItem({icon, children}) {
    return (
        <div className="flex items-center gap-3">
            <span className="w-8 h-8 grid place-items-center rounded-full bg-mint/10 text-mint">{icon}</span>
            <span className="heading text-sm text-black/80">{children}</span>
        </div>
    );
}

/* ---------- Left promo (same as login) ---------- */
function LeftHero() {
    return (
        <motion.aside initial={{opacity:0, y:24}} animate={{opacity:1, y:0}} transition={{duration:0.5}}
                      className="hidden lg:flex flex-col justify-center px-8 xl:px-10">
            <div className="max-w-[420px]">
                <h1 className="heading text-3xl xl:text-4xl mb-2">ใช้งานแอป <span className="text-mint">Kaset-Go</span></h1>
                <p className="text-xl text-black/70 mb-8">The digital platform for farm-to-market sustainability.</p>

                <div className="relative mb-8 h-44" aria-hidden>
                    <div className="absolute left-1/3 top-1 w-40 h-40 rounded-full bg-mint/10 border border-mint/20 grid place-items-center">
                        <div className="px-4 py-2 rounded-full bg-white shadow border text-mint heading">Kaset-Go</div>
                    </div>
                    <div className="absolute left-4 bottom-0 flex items-center gap-2">
                        <div className="w-14 h-14 rounded-full overflow-hidden ring-1 ring-black/10 shadow-sm bg-white">
                            <img src={farmerImg} alt="เกษตรกร" className="w-full h-full object-cover" loading="lazy" />
                        </div>
                        <span className="text-xs bg-white/90 backdrop-blur shadow px-2 py-1 rounded-full">เกษตรกร</span>
                    </div>
                    <div className="absolute right-4 top-0 flex items-center gap-2">
                        <span className="text-xs bg-white/90 backdrop-blur shadow px-2 py-1 rounded-full">ผู้รับซื้อ/โรงงาน</span>
                        <div className="w-14 h-14 rounded-full overflow-hidden ring-1 ring-black/10 shadow-sm bg-white">
                            <img src={buyerImg} alt="ผู้รับซื้อ/โรงงาน" className="w-full h-full object-contain" loading="lazy" />
                        </div>
                    </div>
                </div>

                <ul className="space-y-3">
                    <FeatureItem icon={<UserPlus size={18} strokeWidth={1.8} />}>สมัครสมาชิก</FeatureItem>
                    <FeatureItem icon={<MapPin size={18} strokeWidth={1.8} />}>โพสต์แปลง / ค้นหาแปลง</FeatureItem>
                    <FeatureItem icon={<BadgeCheck size={18} strokeWidth={1.8} />}>ยืนยันตัวตนและตกลงงาน</FeatureItem>
                    <FeatureItem icon={<Leaf size={18} strokeWidth={1.8} />}>รับรายได้/คาร์บอนเครดิต</FeatureItem>
                </ul>
            </div>
        </motion.aside>
    );
}

/* ---------------- Register Page ---------------- */
export default function RegisterPage() {
    const nav = useNavigate();
    const {
        // API
        sendOTP, register, login,
        // OTP selectors (context-managed)
        cooldown, canResendOtp,
        // shared utils / data
        onlyDigits,
        northProvinces, amphoeOf
    } = useApp();

    const [step, setStep] = useState(1);
    const [form, setForm] = useState({
        phone: "", firstName: "", lastName: "", dob: "", email: "",
        role: "farmer", province: "", district: ""
    });
    const [otp, setOtp] = useState("");
    const [serverOtp, setServerOtp] = useState("");
    const [err, setErr] = useState("");

    // Terms modal
    const [showTerms, setShowTerms] = useState(false);
    const [canCheckTerms, setCanCheckTerms] = useState(false);
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const termsBoxRef = useRef(null);

    // Validators
    const [phoneErr, setPhoneErr] = useState("");
    const PHONE_RE = /^0\d{9}$/;

    const [dobErr, setDobErr] = useState("");
    const DOB_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

    const [emailErr, setEmailErr] = useState("");
    const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    const EMAIL_SAN = /[^A-Za-z0-9._%+\-@]/g;

    const NAME_RE = /^[A-Za-zก-๙\s]{1,50}$/;
    const NAME_SAN = /[^A-Za-zก-๙\s]/g;
    const [firstNameErr, setFirstNameErr] = useState("");
    const [lastNameErr, setLastNameErr] = useState("");

    const [provinceErr, setProvinceErr] = useState("");
    const [districtErr, setDistrictErr] = useState("");

    useEffect(() => {
        const v = (form.email || '').trim();
        if (!v) { setEmailErr(''); return; }
        setEmailErr(EMAIL_RE.test(v) ? '' : 'รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com');
    }, [form.email]);

    useEffect(() => {
        const v = (form.firstName || "").trim();
        if (!v) { setFirstNameErr("กรอกชื่อ"); return; }
        setFirstNameErr(NAME_RE.test(v) ? "" : "ชื่อห้ามมีอักขระพิเศษ และต้องเป็นอักษรไทย/อังกฤษเท่านั้น");
    }, [form.firstName]);

    useEffect(() => {
        const v = (form.lastName || "").trim();
        if (!v) { setLastNameErr("กรอกนามสกุล"); return; }
        setLastNameErr(NAME_RE.test(v) ? "" : "นามสกุลห้ามมีอักขระพิเศษ และต้องเป็นอักษรไทย/อังกฤษเท่านั้น");
    }, [form.lastName]);

    const formatDobInput = (raw) => {
        const d = onlyDigits(raw).slice(0, 8); // DDMMYYYY
        if (!d) return "";
        if (d.length <= 2) return d;
        if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
        return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
    };

    useEffect(() => {
        const v = (form.dob || "").trim();
        if (!v) { setDobErr("กรอกวัน/เดือน/ปีเกิด รูปแบบ DD/MM/YYYY (พ.ศ.)"); return; }
        const m = v.match(DOB_RE);
        if (!m) { setDobErr("รูปแบบไม่ถูกต้อง เช่น 12/08/2548"); return; }
        const [, dd, mm, yyyy] = m;
        const d = parseInt(dd, 10), mth = parseInt(mm, 10), yBE = parseInt(yyyy, 10);
        if (mth < 1 || mth > 12) { setDobErr("เดือนไม่ถูกต้อง (01-12)"); return; }
        const yCE = yBE - 543;
        if (yBE < 2400 || yBE > 2600) { setDobErr("ปีไม่สมเหตุสมผล (พ.ศ. 2400-2600)"); return; }
        const lastDay = new Date(yCE, mth, 0).getDate();
        if (d < 1 || d > lastDay) { setDobErr(`วันไม่ถูกต้อง (1-${lastDay})`); return; }
        setDobErr("");
    }, [form.dob]);

    useEffect(() => {
        if (!showTerms) return;
        const el = termsBoxRef.current;
        if (!el) return;
        function onScroll() {
            const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
            if (atBottom) setCanCheckTerms(true);
        }
        el.addEventListener('scroll', onScroll);
        return () => el.removeEventListener('scroll', onScroll);
    }, [showTerms]);

    useEffect(() => {
        if (!form.phone) setPhoneErr("กรอกเบอร์โทร 10 หลัก");
        else if (!PHONE_RE.test(form.phone)) setPhoneErr("รูปแบบไม่ถูกต้อง: ต้องขึ้นต้นด้วย 0 และมี 10 หลัก เช่น 0812345678");
        else setPhoneErr("");
    }, [form.phone]);

    /* ---------- province/district validation + dependency ---------- */
    useEffect(() => {
        const north = northProvinces();
        if (!form.province) setProvinceErr("เลือกจังหวัด");
        else if (!north.includes(form.province)) setProvinceErr("เลือกได้เฉพาะจังหวัดในภาคเหนือ");
        else setProvinceErr("");

        // reset district when province changes
        setForm(prev => (prev.province && prev.province !== form.province) ? { ...prev, district: "" } : prev);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.province]);

    useEffect(() => {
        if (!form.district) { setDistrictErr("เลือกอำเภอ"); return; }
        const list = amphoeOf(form.province);
        setDistrictErr(list.includes(form.district) ? "" : "เลือกอำเภอในจังหวัดที่เลือก");
    }, [form.province, form.district, amphoeOf]);

    function doSendOtp() {
        setErr("");
        try {
            const code = sendOTP(form.phone);          // ⬅️ context triggers cooldown
            setServerOtp(code);
            setStep(2);
            alert(`OTP (ทดสอบ): ${code}`);
        } catch (ex) {
            setErr(ex.message);
        }
    }

    function onSendOtp(e) {
        e.preventDefault();
        setErr("");
        if (phoneErr) { setErr(phoneErr); return; }
        if (dobErr) { setErr(dobErr); return; }
        if (emailErr) { setErr(emailErr); return; }
        if (firstNameErr || lastNameErr) { setErr("กรุณาตรวจสอบชื่อและนามสกุล"); return; }
        if (provinceErr) { setErr(provinceErr); return; }
        if (districtErr) { setErr(districtErr); return; }
        setShowTerms(true);
        setAcceptedTerms(false);
        setCanCheckTerms(false);
        setTimeout(() => { if (termsBoxRef.current) termsBoxRef.current.scrollTop = 0; }, 0);
    }

    async function onVerify(e) {
        e.preventDefault();
        setErr("");
        try {
            const payload = {
                role: form.role, firstName: form.firstName, lastName: form.lastName,
                dob: form.dob, phone: form.phone, email: form.email,
                province: form.province, district: form.district
            };
            const u = await register(payload);
            await login({ phone: form.phone, otp });
            nav(`/${u.role}-dashboard`);
        } catch (ex) {
            setErr(ex.message);
        }
    }

    const amphoeOptions = form.province ? amphoeOf(form.province) : [];

    return (
        <section className="w-full min-h-svh bg-mint/5">
            <div className="mx-auto max-w-[1400px] min-h-svh px-4 sm:px-6 grid grid-cols-1 lg:[grid-template-columns:420px_minmax(0,_1fr)] gap-8">
                <LeftHero />

                <motion.div className="flex items-center justify-center lg:justify-end py-10"
                            initial={{opacity:0, y:24}} animate={{opacity:1, y:0}} transition={{duration:0.45, ease:"easeInOut"}}>
                    <Card className="w-full max-w-[560px] sm:max-w-[480px] lg:max-w-[560px] bg-white">
                        <h1 className="heading text-xl mb-4 text-center">สมัครสมาชิก</h1>

                        {step === 1 && (
                            <form onSubmit={onSendOtp} className="space-y-3">
                                <div>
                                    <label className="block text-sm heading mb-1">คุณคือใคร</label>
                                    <select className="w-full px-3 py-2 rounded-xl border" value={form.role}
                                            onChange={e => setForm({...form, role: e.target.value})} required>
                                        <option value="farmer">เกษตรกร</option>
                                        <option value="buyer">ผู้รับซื้อ/โรงงาน</option>
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm heading mb-1">ชื่อ</label>
                                        <input
                                            className={`w-full px-3 py-2 rounded-xl border ${firstNameErr ? 'border-tangerine-red' : ''}`}
                                            value={form.firstName}
                                            onChange={e => {
                                                const sanitized = (e.target.value || "").replace(NAME_SAN, "").slice(0, 50);
                                                setForm({...form, firstName: sanitized});
                                            }}
                                            onKeyDown={(e) => {
                                                const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
                                                const ok = /^[A-Za-zก-๙ ]$/.test(e.key) || allow.includes(e.key);
                                                if (!ok) e.preventDefault();
                                            }}
                                            inputMode="text" pattern="[A-Za-zก-๙\\s]{1,50}"
                                            title="อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค ไม่เกิน 50 ตัวอักษร"
                                            aria-invalid={!!firstNameErr} aria-describedby="firstNameHelp" required
                                        />
                                        <p id="firstNameHelp" className={`text-xs mt-1 ${firstNameErr ? 'text-tangerine-red' : 'muted'}`}>
                                            {firstNameErr || 'อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค'}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-sm heading mb-1">นามสกุล</label>
                                        <input
                                            className={`w-full px-3 py-2 rounded-xl border ${lastNameErr ? 'border-tangerine-red' : ''}`}
                                            value={form.lastName}
                                            onChange={e => {
                                                const sanitized = (e.target.value || "").replace(NAME_SAN, "").slice(0, 50);
                                                setForm({...form, lastName: sanitized});
                                            }}
                                            onKeyDown={(e) => {
                                                const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
                                                const ok = /^[A-Za-zก-๙ ]$/.test(e.key) || allow.includes(e.key);
                                                if (!ok) e.preventDefault();
                                            }}
                                            inputMode="text" pattern="[A-Za-zก-๙\\s]{1,50}"
                                            title="อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค ไม่เกิน 50 ตัวอักษร"
                                            aria-invalid={!!lastNameErr} aria-describedby="lastNameHelp" required
                                        />
                                        <p id="lastNameHelp" className={`text-xs mt-1 ${lastNameErr ? 'text-tangerine-red' : 'muted'}`}>
                                            {lastNameErr || 'อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค'}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm heading mb-1">วัน/เดือน/ปี (พ.ศ.)</label>
                                    <input
                                        type="text" inputMode="numeric" maxLength={10}
                                        className={`w-full px-3 py-2 rounded-xl border ${dobErr ? 'border-tangerine-red' : ''}`}
                                        value={form.dob}
                                        onChange={e => setForm({...form, dob: formatDobInput(e.target.value)})}
                                        onKeyDown={(e) => {
                                            const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
                                            if (!/^\d$/.test(e.key) && !allow.includes(e.key)) e.preventDefault();
                                        }}
                                        placeholder="เช่น 12/08/2548 (วัน/เดือน/ปี)"
                                        aria-describedby="dobHelp" aria-invalid={!!dobErr} required
                                    />
                                    <p id="dobHelp" className={`text-xs mt-1 ${dobErr ? 'text-tangerine-red' : 'muted'}`}>
                                        {dobErr || 'กรอกเป็นรูปแบบ DD/MM/YYYY (พ.ศ.)'}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm heading mb-1">เบอร์โทรศัพท์</label>
                                    <input
                                        type="tel" inputMode="numeric" pattern="0[0-9]{9}" maxLength={10}
                                        title="กรอกหมายเลขโทรศัพท์ 10 หลัก และต้องขึ้นต้นด้วย 0 เช่น 0812345678"
                                        className={`w-full px-3 py-2 rounded-xl border ${phoneErr ? 'border-tangerine-red' : ''}`}
                                        value={form.phone}
                                        onChange={e => setForm({...form, phone: onlyDigits(e.target.value).slice(0,10)})}
                                        onKeyDown={(e) => {
                                            const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
                                            if (!/^\d$/.test(e.key) && !allow.includes(e.key)) e.preventDefault();
                                        }}
                                        onInvalid={(e) => e.target.setCustomValidity('รูปแบบไม่ถูกต้อง: ต้องขึ้นต้นด้วย 0 และมี 10 หลัก เช่น 0812345678')}
                                        onInput={(e) => e.target.setCustomValidity('')}
                                        placeholder="เช่น 0812345678" aria-invalid={!!phoneErr} aria-describedby="phoneHelp" required
                                    />
                                    <p id="phoneHelp" className={`text-xs mt-1 ${phoneErr ? 'text-tangerine-red' : 'muted'}`}>
                                        {phoneErr || 'กรอกหมายเลขโทรศัพท์ 10 หลัก เช่น 0812345678'}
                                    </p>
                                </div>

                                {/* ภาคเหนือ จังหวัด + อำเภอ (dependent) */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm heading mb-1">จังหวัด (เฉพาะภาคเหนือ)</label>
                                        <select
                                            className={`w-full px-3 py-2 rounded-xl border ${provinceErr ? 'border-tangerine-red' : ''}`}
                                            value={form.province}
                                            onChange={e => setForm({...form, province: e.target.value})}
                                            aria-invalid={!!provinceErr} aria-describedby="provinceHelp" required
                                        >
                                            <option value="">เลือกจังหวัด</option>
                                            {northProvinces().map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                        <p id="provinceHelp" className={`text-xs mt-1 ${provinceErr ? 'text-tangerine-red' : 'muted'}`}>
                                            {provinceErr || 'เลือกได้เฉพาะจังหวัดในภาคเหนือ'}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-sm heading mb-1">อำเภอ</label>
                                        <select
                                            className={`w-full px-3 py-2 rounded-xl border ${districtErr ? 'border-tangerine-red' : ''}`}
                                            value={form.district}
                                            onChange={e => setForm({...form, district: e.target.value})}
                                            disabled={!form.province}
                                            aria-invalid={!!districtErr} aria-describedby="districtHelp" required
                                        >
                                            <option value="">{form.province ? "เลือกอำเภอ" : "เลือกจังหวัดก่อน"}</option>
                                            {amphoeOptions.map(a => <option key={a} value={a}>{a}</option>)}
                                        </select>
                                        <p id="districtHelp" className={`text-xs mt-1 ${districtErr ? 'text-tangerine-red' : 'muted'}`}>
                                            {districtErr || (form.province ? 'เลือกอำเภอที่อยู่ในจังหวัดที่เลือก' : 'โปรดเลือกจังหวัดก่อน')}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm heading mb-1">อีเมล (ไม่บังคับ)</label>
                                    <input
                                        type="email" inputMode="email" autoComplete="email"
                                        pattern="[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"
                                        title="รูปแบบอีเมล เช่น name@example.com"
                                        className={`w-full px-3 py-2 rounded-xl border ${emailErr ? 'border-tangerine-red' : ''}`}
                                        value={form.email || ''}
                                        onChange={e => {
                                            const sanitized = (e.target.value || '').replace(EMAIL_SAN, '');
                                            setForm({...form, email: sanitized});
                                        }}
                                        onKeyDown={(e) => {
                                            const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
                                            const ok = /[A-Za-z0-9@._%+\-]/.test(e.key) || allow.includes(e.key);
                                            if (!ok) e.preventDefault();
                                        }}
                                        aria-invalid={!!emailErr} aria-describedby="emailHelp" placeholder="name@example.com"
                                    />
                                    <p id="emailHelp" className={`text-xs mt-1 ${emailErr ? 'text-tangerine-red' : 'muted'}`}>
                                        {emailErr || 'ใช้อักษร a–z, 0–9 และ . _ % + - เท่านั้น'}
                                    </p>
                                </div>

                                {err && <p className="text-sm text-tangerine-red">{err}</p>}

                                <button
                                    disabled={!!phoneErr || !!dobErr || !!emailErr || !!firstNameErr || !!lastNameErr || !!provinceErr || !!districtErr}
                                    className={`w-full btn-primary ${(phoneErr || dobErr || emailErr || firstNameErr || lastNameErr || provinceErr || districtErr) ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    รับรหัส OTP
                                </button>

                                <p className="text-xs muted text-center">
                                    มีบัญชีแล้ว? <Link to="/login" className="underline text-mint">เข้าสู่ระบบ</Link>
                                </p>
                            </form>
                        )}

                        {step === 2 && (
                            <form onSubmit={onVerify} className="space-y-3">
                                <div className="muted text-sm">ส่งรหัส OTP ไปที่ <b className="text-avocado">{form.phone}</b></div>
                                <div>
                                    <label className="block text-sm heading mb-1">กรอกรหัส OTP</label>
                                    <input
                                        type="text" inputMode="numeric" pattern="[0-9]{6}" title="กรอกรหัส OTP 6 หลัก" maxLength={6}
                                        className="w-full px-3 py-2 rounded-xl border"
                                        value={otp}
                                        onChange={e => setOtp(onlyDigits(e.target.value).slice(0, 6))}
                                        onKeyDown={(e) => {
                                            const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
                                            if (!/^\d$/.test(e.key) && !allow.includes(e.key)) e.preventDefault();
                                        }}
                                        onPaste={(e) => { e.preventDefault(); setOtp(onlyDigits(e.clipboardData.getData('text')).slice(0, 6)); }}
                                        onInvalid={(e) => e.target.setCustomValidity('กรอกรหัส OTP ให้ครบ 6 หลัก (ตัวเลขเท่านั้น)')}
                                        onInput={(e) => e.target.setCustomValidity('')}
                                        placeholder="เช่น 123456" required
                                    />
                                    <p className="text-xs muted mt-1">กรอกตัวเลข 6 หลักเท่านั้น (ทดสอบ: {serverOtp})</p>
                                </div>

                                {err && <p className="text-sm text-tangerine-red">{err}</p>}

                                <button className="w-full px-4 py-2 rounded-xl bg-charcoal text-white font-semibold hover:opacity-95">
                                    ยืนยัน & เข้าใช้งาน
                                </button>
                                <button
                                    type="button"
                                    disabled={!canResendOtp}
                                    onClick={() => {
                                        try {
                                            const code = sendOTP(form.phone);
                                            setServerOtp(code);
                                            alert(`OTP (ทดสอบ): ${code}`);
                                        } catch (e) { setErr(e.message); }
                                    }}
                                    className={`w-full mt-2 px-4 py-2 rounded-xl border ${!canResendOtp ? "text-black/40 border-black/10 cursor-not-allowed" : "text-mint border-mint hover:bg-mint/10"}`}
                                >
                                    {canResendOtp ? "ขอ OTP ใหม่" : `ขอ OTP ใหม่ (${cooldown}s)`}
                                </button>
                            </form>
                        )}
                    </Card>
                </motion.div>
            </div>

            {/* Terms Modal */}
            {showTerms && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.2}} className="absolute inset-0 bg-black/40" onClick={() => setShowTerms(false)} />
                    <motion.div initial={{opacity:0, y:24}} animate={{opacity:1, y:0}} transition={{duration:0.24}}
                                className="relative z-10 w-[92vw] max-w-lg rounded-2xl bg-white shadow-xl border border-black/10 p-4">
                        <div className="heading text-lg mb-2">นโยบายความเป็นส่วนตัว (Privacy Policy) & ข้อตกลงการใช้งาน (Terms of Service)</div>
                        <div ref={termsBoxRef} className="h-56 overflow-y-auto rounded-xl border p-3 text-sm leading-relaxed space-y-3">
                            {/* (เนื้อหานโยบายแบบย่อ) */}
                            <div>
                                <div className="font-semibold">นโยบายความเป็นส่วนตัว (Privacy Policy)</div>
                                <div className="mt-1">
                                    <div className="font-medium">1. ข้อมูลที่เก็บรวบรวม</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li><span className="font-medium">ข้อมูลบัญชีผู้ใช้:</span> ชื่อ, อีเมล, เบอร์โทรศัพท์</li>
                                        <li><span className="font-medium">ข้อมูลการใช้งาน:</span> ประวัติการเข้าชมเว็บไซต์, คุกกี้, IP Address, ประเภทอุปกรณ์</li>
                                        <li><span className="font-medium">ข้อมูลธุรกรรม:</span> รายละเอียดการซื้อขาย, มูลค่าสินค้า</li>
                                        <li><span className="font-medium">ข้อมูลการติดต่อ:</span> ข้อซักถาม, ข้อเสนอแนะ, การสื่อสารกับทีมงาน Kaset Go</li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">2. วัตถุประสงค์ในการใช้ข้อมูล</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li>เพื่อสร้างและดูแลบัญชีผู้ใช้</li>
                                        <li>เพื่อเชื่อมโยงเกษตรกร ผู้ซื้อ และผู้ขนส่ง</li>
                                        <li>เพื่อพัฒนาการให้บริการ ฟีเจอร์ และเนื้อหาภายในแพลตฟอร์ม</li>
                                        <li>เพื่อวิเคราะห์แนวโน้มตลาดและพฤติกรรมผู้ใช้</li>
                                        <li>เพื่อส่งข้อมูล ข่าวสาร โปรโมชั่น และกิจกรรมที่เกี่ยวข้องกับ Kaset Go (เลือกยกเลิกได้)</li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">3. การแบ่งปันข้อมูล</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li>ผู้ให้บริการโลจิสติกส์</li>
                                        <li>ผู้ให้บริการชำระเงินและระบบสนับสนุน</li>
                                        <li>หน่วยงานที่มีอำนาจตามกฎหมาย</li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">4. สิทธิของผู้ใช้</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li>ขอเข้าถึง/แก้ไข/ลบข้อมูล</li>
                                        <li>ปฏิเสธคุกกี้ที่ไม่จำเป็น</li>
                                        <li>ถอนความยินยอมด้านการตลาด</li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">5. ความปลอดภัยข้อมูล</div>
                                    <div className="mt-1">ใช้มาตรการทางเทคนิคและการจัดการเพื่อปกป้องข้อมูล ไม่จำหน่ายข้อมูลให้บุคคลที่สาม</div>
                                </div>
                            </div>

                            <div className="pt-2 border-t">
                                <div className="font-semibold">ข้อตกลงการใช้งาน (Terms of Service)</div>
                                <ul className="list-disc pl-5 space-y-1 mt-1">
                                    <li>ใช้ข้อมูลจริงในการลงทะเบียน</li>
                                    <li>ธุรกรรมผ่านแพลตฟอร์มอาจมีค่าธรรมเนียมตามที่กำหนด</li>
                                    <li>ห้ามใช้งานในทางที่ผิดกฎหมาย</li>
                                    <li>อาจมีการปรับเปลี่ยนนโยบาย/เงื่อนไขโดยจะแจ้งให้ทราบ</li>
                                    <li>การใช้งานถือว่ายอมรับเงื่อนไขทั้งหมด</li>
                                </ul>
                                <p className="mt-2">โปรดเลื่อนอ่านข้อความจนสุดเพื่อเปิดใช้งานการยอมรับ</p>
                            </div>
                        </div>
                        <div className="mt-3 flex items-start gap-2">
                            <input id="acceptTerms" type="checkbox" className="mt-1" disabled={!canCheckTerms}
                                   checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} />
                            <label htmlFor="acceptTerms" className={`text-sm ${canCheckTerms ? '' : 'text-black/40'}`}>ติ๊กถูก: ฉันยอมรับและเริ่มใช้งาน</label>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <button type="button" className="btn-secondary" onClick={() => setShowTerms(false)}>ยกเลิก</button>
                            <button type="button" className={`btn-primary ${acceptedTerms ? '' : 'opacity-50 cursor-not-allowed'}`}
                                    disabled={!acceptedTerms} onClick={() => { setShowTerms(false); doSendOtp(); }}>
                                ยอมรับและรับรหัส OTP
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </section>
    );
}