import Card from "../components/Card.jsx";
import {useEffect, useRef, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import {motion} from "framer-motion";

export default function RegisterPage() {
    const {register, sendOTP, login} = useApp();
    const nav = useNavigate();
    const [step, setStep] = useState(1);
    const [form, setForm] = useState({phone: "", firstName: "", lastName: "", dob: "", email: "", role: "farmer"});
    const [otp, setOtp] = useState("");
    const [serverOtp, setServerOtp] = useState("");
    const [err, setErr] = useState("");
    const [cooldown, setCooldown] = useState(0);
    // Terms modal state
    const [showTerms, setShowTerms] = useState(false);
    const [canCheckTerms, setCanCheckTerms] = useState(false);
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [phoneErr, setPhoneErr] = useState("");
    const PHONE_RE = /^0\d{9}$/; // Thai mobile: 10 digits starting with 0
    const [dobErr, setDobErr] = useState("");
    const DOB_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/; // DD/MM/YYYY (พ.ศ.)
    // --- Email helpers ---
    const [emailErr, setEmailErr] = useState("");
    const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    const EMAIL_SAN = /[^A-Za-z0-9._%+\-@]/g;
    // --- Name helpers ---
    const NAME_RE = /^[A-Za-zก-๙\s]{1,50}$/; // Thai/English letters and spaces, 1-50 chars
    const NAME_SAN = /[^A-Za-zก-๙\s]/g;      // remove any special characters/digits
    const [firstNameErr, setFirstNameErr] = useState("");
    const [lastNameErr, setLastNameErr] = useState("");
    useEffect(() => {
        const v = (form.email || '').trim();
        if (!v) {
            setEmailErr('');
            return;
        } // optional field
        if (!EMAIL_RE.test(v)) {
            setEmailErr('รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com');
        } else {
            setEmailErr('');
        }
    }, [form.email]);
    useEffect(() => {
        const v = (form.firstName || "").trim();
        if (!v) {
            setFirstNameErr("กรอกชื่อ");
            return;
        }
        if (!NAME_RE.test(v)) {
            setFirstNameErr("ชื่อห้ามมีอักขระพิเศษ และต้องเป็นอักษรไทย/อังกฤษเท่านั้น");
        } else {
            setFirstNameErr("");
        }
    }, [form.firstName]);
    useEffect(() => {
        const v = (form.lastName || "").trim();
        if (!v) {
            setLastNameErr("กรอกนามสกุล");
            return;
        }
        if (!NAME_RE.test(v)) {
            setLastNameErr("นามสกุลห้ามมีอักขระพิเศษ และต้องเป็นอักษรไทย/อังกฤษเท่านั้น");
        } else {
            setLastNameErr("");
        }
    }, [form.lastName]);
    // --- Input format helpers ---
    const onlyDigits = (s) => (s || "").replace(/\D/g, "");
    const formatDobInput = (raw) => {
        // Accept only digits, build DD/MM/YYYY progressively
        const d = onlyDigits(raw).slice(0, 8); // DDMMYYYY
        if (!d) return "";
        if (d.length <= 2) return d;
        if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
        return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`; // up to 10 chars total
    };
    useEffect(() => {
        const v = (form.dob || "").trim();
        if (!v) {
            setDobErr("กรอกวัน/เดือน/ปีเกิด รูปแบบ DD/MM/YYYY (พ.ศ.)");
            return;
        }
        const m = v.match(DOB_RE);
        if (!m) {
            setDobErr("รูปแบบไม่ถูกต้อง เช่น 12/08/2548");
            return;
        }
        let [_, dd, mm, yyyy] = m;
        const d = parseInt(dd, 10), mth = parseInt(mm, 10), yBE = parseInt(yyyy, 10);
        if (mth < 1 || mth > 12) {
            setDobErr("เดือนไม่ถูกต้อง (01-12)");
            return;
        }
        // แปลง พ.ศ. -> ค.ศ. สำหรับตรวจวันจริง
        const yCE = yBE - 543;
        // ช่วงปีสมเหตุสมผล (พ.ศ. 2400-2600)
        if (yBE < 2400 || yBE > 2600) {
            setDobErr("ปีไม่สมเหตุสมผล (พ.ศ. 2400-2600)");
            return;
        }
        const lastDay = new Date(yCE, mth, 0).getDate();
        if (d < 1 || d > lastDay) {
            setDobErr(`วันไม่ถูกต้อง (1-${lastDay})`);
            return;
        }
        setDobErr("");
    }, [form.dob]);
    const termsBoxRef = useRef(null);

    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setInterval(() => setCooldown(c => c > 0 ? c - 1 : 0), 1000);
        return () => clearInterval(t);
    }, [cooldown]);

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
        if (!form.phone) {
            setPhoneErr("กรอกเบอร์โทร 10 หลัก");
        } else if (!PHONE_RE.test(form.phone)) {
            setPhoneErr("รูปแบบไม่ถูกต้อง: ต้องขึ้นต้นด้วย 0 และมี 10 หลัก เช่น 0812345678");
        } else {
            setPhoneErr("");
        }
    }, [form.phone]);

    function doSendOtp() {
        setErr("");
        try {
            const code = sendOTP(form.phone);
            setServerOtp(code);
            setStep(2);
            setCooldown(60);
            alert(`OTP (ทดสอบ): ${code}`);
        } catch (ex) {
            setErr(ex.message);
        }
    }

    function onSendOtp(e) {
        e.preventDefault();
        setErr("");
        if (phoneErr) {
            setErr(phoneErr);
            return;
        }
        if (dobErr) {
            setErr(dobErr);
            return;
        }
        if (emailErr) {
            setErr(emailErr);
            return;
        }
        setShowTerms(true);
        setAcceptedTerms(false);
        setCanCheckTerms(false);
        // ensure scroll resets
        setTimeout(() => {
            if (termsBoxRef.current) termsBoxRef.current.scrollTop = 0;
        }, 0);
    }

    async function onVerify(e) {
        e.preventDefault();
        setErr("");
        try {
            const payload = {
                role: form.role,
                firstName: form.firstName,
                lastName: form.lastName,
                dob: form.dob,
                phone: form.phone,
                email: form.email
            };
            const u = await register(payload);
            // ให้ state ของ DB อัปเดตให้เสร็จก่อน (ป้องกัน login หา user ไม่เจอ)
            await new Promise(r => setTimeout(r, 50));
            await login({phone: form.phone, otp});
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
                <h1 className="heading text-xl mb-4">สมัครสมาชิก</h1>

                {step === 1 && (
                    <form onSubmit={onSendOtp} className="space-y-3">
                        <div>
                            <label className="block text-sm heading mb-1">คุณคือใคร</label>
                            <select
                                className="w-full px-3 py-2 rounded-xl border"
                                value={form.role}
                                onChange={e => setForm({...form, role: e.target.value})}
                                required
                            >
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
                                        const allow = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
                                        const isLetterOrSpace = /^[A-Za-zก-๙ ]$/.test(e.key);
                                        if (!isLetterOrSpace && !allow.includes(e.key)) e.preventDefault();
                                    }}
                                    inputMode="text"
                                    pattern="[A-Za-zก-๙\\s]{1,50}"
                                    title="อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค ไม่เกิน 50 ตัวอักษร"
                                    aria-invalid={!!firstNameErr}
                                    aria-describedby="firstNameHelp"
                                    required
                                />
                                <p id="firstNameHelp"
                                   className={`text-xs mt-1 ${firstNameErr ? 'text-tangerine-red' : 'muted'}`}>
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
                                        const allow = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
                                        const isLetterOrSpace = /^[A-Za-zก-๙ ]$/.test(e.key);
                                        if (!isLetterOrSpace && !allow.includes(e.key)) e.preventDefault();
                                    }}
                                    inputMode="text"
                                    pattern="[A-Za-zก-๙\\s]{1,50}"
                                    title="อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค ไม่เกิน 50 ตัวอักษร"
                                    aria-invalid={!!lastNameErr}
                                    aria-describedby="lastNameHelp"
                                    required
                                />
                                <p id="lastNameHelp"
                                   className={`text-xs mt-1 ${lastNameErr ? 'text-tangerine-red' : 'muted'}`}>
                                    {lastNameErr || 'อนุญาตเฉพาะอักษรไทย/อังกฤษและเว้นวรรค'}
                                </p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm heading mb-1">วัน/เดือน/ปี (พ.ศ.)</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={10}
                                className={`w-full px-3 py-2 rounded-xl border ${dobErr ? 'border-tangerine-red' : ''}`}
                                value={form.dob}
                                onChange={e => setForm({...form, dob: formatDobInput(e.target.value)})}
                                onKeyDown={(e) => {
                                    const allow = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
                                    if (!/^\d$/.test(e.key) && !allow.includes(e.key)) e.preventDefault();
                                }}
                                placeholder="เช่น 12/08/2548 (วัน/เดือน/ปี)"
                                aria-describedby="dobHelp"
                                aria-invalid={!!dobErr}
                                required
                            />
                            <p id="dobHelp"
                               className={`text-xs mt-1 ${dobErr ? 'text-tangerine-red' : 'muted'}`}>{dobErr || 'กรอกเป็นรูปแบบ DD/MM/YYYY (พ.ศ.)'}</p>
                        </div>

                        <div>
                            <label className="block text-sm heading mb-1">เบอร์โทรศัพท์</label>
                            <input
                                type="tel"
                                inputMode="numeric"
                                pattern="\d{10}"
                                title="กรอกหมายเลขโทรศัพท์ 10 หลัก เช่น 0812345678"
                                maxLength={10}
                                className={`w-full px-3 py-2 rounded-xl border ${phoneErr ? 'border-tangerine-red' : ''}`}
                                value={form.phone}
                                onChange={e => {
                                    const v = (e.target.value || '').replace(/\D/g, '').slice(0, 10);
                                    setForm({...form, phone: v});
                                }}
                                onKeyDown={(e) => {
                                    const allow = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
                                    if (!/^\d$/.test(e.key) && !allow.includes(e.key)) e.preventDefault();
                                }}
                                placeholder="เช่น 0812345678"
                                aria-invalid={!!phoneErr}
                                aria-describedby="phoneHelp"
                                required
                            />
                            <p id="phoneHelp" className={`text-xs mt-1 ${phoneErr ? 'text-tangerine-red' : 'muted'}`}>
                                {phoneErr || 'กรอกหมายเลขโทรศัพท์ 10 หลัก เช่น 0812345678'}
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm heading mb-1">อีเมล (ไม่บังคับ)</label>
                            <input
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                pattern="[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"
                                title="รูปแบบอีเมล เช่น name@example.com"
                                className={`w-full px-3 py-2 rounded-xl border ${emailErr ? 'border-tangerine-red' : ''}`}
                                value={form.email || ''}
                                onChange={e => {
                                    const sanitized = (e.target.value || '').replace(EMAIL_SAN, '');
                                    setForm({...form, email: sanitized});
                                }}
                                onKeyDown={(e) => {
                                    const allow = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
                                    const ok = /[A-Za-z0-9@._%+\-]/.test(e.key) || allow.includes(e.key);
                                    if (!ok) e.preventDefault();
                                }}
                                aria-invalid={!!emailErr}
                                aria-describedby="emailHelp"
                                placeholder="name@example.com"
                            />
                            <p id="emailHelp" className={`text-xs mt-1 ${emailErr ? 'text-tangerine-red' : 'muted'}`}>
                                {emailErr || 'ใช้อักษร a–z, 0–9 และ . _ % + - เท่านั้น'}
                            </p>
                        </div>

                        {err && <p className="text-sm text-tangerine-red">{err}</p>}
                        <button disabled={!!phoneErr || !!dobErr || !!emailErr || !!firstNameErr || !!lastNameErr}
                                className={`w-full btn-primary ${(phoneErr || dobErr || emailErr || firstNameErr || lastNameErr) ? 'opacity-50 cursor-not-allowed' : ''}`}>รับรหัส
                            OTP
                        </button>
                        <p className="text-xs muted text-center">มีบัญชีแล้ว? <Link to="/login"
                                                                                    className="underline text-mint">เข้าสู่ระบบ</Link>
                        </p>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={onVerify} className="space-y-3">
                        <div className="muted text-sm">ส่งรหัส OTP ไปที่ <b className="text-avocado">{form.phone}</b>
                        </div>
                        <div>
                            <label className="block text-sm heading mb-1">กรอกรหัส OTP</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                pattern="\d{6}"
                                title="กรอกรหัส OTP 6 หลัก"
                                maxLength={6}
                                className="w-full px-3 py-2 rounded-xl border"
                                value={otp}
                                onChange={e => {
                                    const v = (e.target.value || '').replace(/\D/g, '').slice(0, 6);
                                    setOtp(v);
                                }}
                                onKeyDown={(e) => {
                                    const allow = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
                                    if (!/^\d$/.test(e.key) && !allow.includes(e.key)) e.preventDefault();
                                }}
                                onPaste={(e) => {
                                    e.preventDefault();
                                    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
                                    setOtp(text);
                                }}
                                placeholder="เช่น 123456"
                                required
                            />
                            <p className="text-xs muted mt-1">กรอกตัวเลข 6 หลักเท่านั้น (ทดสอบ: {serverOtp})</p>
                        </div>
                        {err && <p className="text-sm text-tangerine-red">{err}</p>}
                        <button
                            className="w-full px-4 py-2 rounded-xl bg-charcoal text-white font-semibold hover:opacity-95">ยืนยัน
                            & เข้าใช้งาน
                        </button>
                        <button
                            type="button"
                            disabled={cooldown > 0}
                            onClick={() => {
                                try {
                                    const code = sendOTP(form.phone);
                                    setServerOtp(code);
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
                    </form>
                )}
            </Card>
            {showTerms && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center`}>
                    {/* Backdrop */}
                    <motion.div
                        initial={{opacity: 0}}
                        animate={{opacity: 1}}
                        exit={{opacity: 0}}
                        transition={{duration: 0.2, ease: "easeOut"}}
                        className="absolute inset-0 bg-black/40"
                        onClick={() => setShowTerms(false)}
                    />
                    {/* Panel */}
                    <motion.div
                        initial={{opacity: 0, y: 24}}
                        animate={{opacity: 1, y: 0}}
                        exit={{opacity: 0, y: 12}}
                        transition={{duration: 0.24, ease: "easeOut"}}
                        className={`relative z-10 w-[90vw] max-w-lg rounded-2xl bg-white shadow-xl border border-black/10 p-4`}
                    >
                        <div className="heading text-lg mb-2">นโยบายความเป็นส่วนตัว (Privacy Policy) & ข้อตกลงการใช้งาน
                            (Terms of Service)
                        </div>
                        <div ref={termsBoxRef}
                             className="h-56 overflow-y-auto rounded-xl border p-3 text-sm leading-relaxed space-y-3">
                            <div>
                                <div className="font-semibold">นโยบายความเป็นส่วนตัว (Privacy Policy)</div>
                                <div className="mt-1">
                                    <div className="font-medium">1. ข้อมูลที่เก็บรวบรวม</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li><span className="font-medium">ข้อมูลบัญชีผู้ใช้:</span> ชื่อ, อีเมล,
                                            เบอร์โทรศัพท์
                                        </li>
                                        <li><span
                                            className="font-medium">ข้อมูลการใช้งาน:</span> ประวัติการเข้าชมเว็บไซต์,
                                            คุกกี้, IP Address, ประเภทอุปกรณ์
                                        </li>
                                        <li><span className="font-medium">ข้อมูลธุรกรรม:</span> รายละเอียดการซื้อขาย,
                                            มูลค่าสินค้า
                                        </li>
                                        <li><span className="font-medium">ข้อมูลการติดต่อ:</span> ข้อซักถาม, ข้อเสนอแนะ,
                                            การสื่อสารกับทีมงาน Kaset Go
                                        </li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">2. วัตถุประสงค์ในการใช้ข้อมูล</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li>เพื่อสร้างและดูแลบัญชีผู้ใช้</li>
                                        <li>เพื่อเชื่อมโยงเกษตรกร ผู้ซื้อ และผู้ขนส่ง</li>
                                        <li>เพื่อพัฒนาการให้บริการ ฟีเจอร์ และเนื้อหาภายในแพลตฟอร์ม</li>
                                        <li>เพื่อวิเคราะห์แนวโน้มตลาดและพฤติกรรมผู้ใช้</li>
                                        <li>เพื่อส่งข้อมูล ข่าวสาร โปรโมชั่น และกิจกรรมที่เกี่ยวข้องกับ Kaset Go
                                            โดยผู้ใช้สามารถเลือกยกเลิกการรับได้
                                        </li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">3. การแบ่งปันข้อมูล</div>
                                    <div className="mt-1">ข้อมูลอาจถูกเปิดเผยต่อบุคคลภายนอกตามความจำเป็น ได้แก่</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li>ผู้ให้บริการด้านโลจิสติกส์เพื่อการจัดส่งสินค้า</li>
                                        <li>ผู้ให้บริการด้านการชำระเงินและระบบสนับสนุน</li>
                                        <li>หน่วยงานที่มีอำนาจตามที่กฎหมายกำหนด</li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">4. สิทธิของผู้ใช้</div>
                                    <div className="mt-1">ผู้ใช้มีสิทธิในการกระทำดังต่อไปนี้</div>
                                    <ul className="list-disc pl-5 space-y-1 mt-1">
                                        <li>ขอเข้าถึงและแก้ไขข้อมูลส่วนบุคคลของตนเอง</li>
                                        <li>ขอให้ลบหรือระงับการใช้ข้อมูลส่วนบุคคล</li>
                                        <li>ปฏิเสธการใช้คุกกี้ที่ไม่จำเป็น</li>
                                        <li>ถอนความยินยอมที่เคยให้ไว้ในการรับข้อมูลทางการตลาด</li>
                                    </ul>
                                </div>

                                <div className="mt-2">
                                    <div className="font-medium">5. การรักษาความปลอดภัยของข้อมูล</div>
                                    <div className="mt-1">Kaset Go
                                        ใช้มาตรการทางเทคนิคและการจัดการเพื่อปกป้องข้อมูลของผู้ใช้
                                        และไม่ขายข้อมูลส่วนบุคคลให้กับบุคคลที่สาม
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 border-t">
                                <div className="font-semibold">ข้อตกลงการใช้งาน (Terms of Service)</div>
                                <ul className="list-disc pl-5 space-y-1 mt-1">
                                    <li>ผู้ใช้ต้องลงทะเบียนด้วยข้อมูลที่ถูกต้องและเป็นความจริง</li>
                                    <li>การซื้อขายที่ดำเนินการผ่านแพลตฟอร์ม Kaset Go
                                        อาจอยู่ภายใต้ค่าธรรมเนียมที่บริษัทกำหนด
                                    </li>
                                    <li>ห้ามนำแพลตฟอร์มไปใช้เพื่อการซื้อขายสินค้าที่ผิดกฎหมายหรือขัดต่อศีลธรรมอันดี</li>
                                    <li>Kaset Go ขอสงวนสิทธิ์ในการเปลี่ยนแปลงเงื่อนไข นโยบาย หรือค่าธรรมเนียม
                                        โดยจะแจ้งให้ผู้ใช้ทราบล่วงหน้า
                                    </li>
                                    <li>การใช้งาน Kaset Go ถือว่าผู้ใช้ยอมรับข้อตกลงและนโยบายทั้งหมดนี้</li>
                                </ul>
                                <p className="mt-2">ผู้ใช้จะต้องติ๊กเครื่องหมายยอมรับด้านล่างเพื่อดำเนินการสมัครต่อ</p>
                            </div>
                        </div>
                        <div className="mt-3 flex items-start gap-2">
                            <input
                                id="acceptTerms"
                                type="checkbox"
                                className="mt-1"
                                disabled={!canCheckTerms}
                                checked={acceptedTerms}
                                onChange={e => setAcceptedTerms(e.target.checked)}
                            />
                            <label htmlFor="acceptTerms" className={`text-sm ${canCheckTerms ? '' : 'text-black/40'}`}>
                                ติ๊กถูก: ฉันยอมรับและเริ่มใช้งาน
                            </label>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => setShowTerms(false)}
                            >ยกเลิก
                            </button>
                            <button
                                type="button"
                                className={`btn-primary ${acceptedTerms ? '' : 'opacity-50 cursor-not-allowed'}`}
                                disabled={!acceptedTerms}
                                onClick={() => {
                                    setShowTerms(false);
                                    doSendOtp();
                                }}
                            >ยอมรับและรับรหัส OTP
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </motion.section>
    );
}