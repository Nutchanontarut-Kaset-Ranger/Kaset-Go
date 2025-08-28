import {useState} from "react";
import {useApp} from "../context/AppContext.jsx";
import Card from "./Card.jsx";

export default function ProfileModal() {
    const {user, setProfileModal, editProfile} = useApp();

    // ---------- Input helpers ----------
    function onlyDigits(s = "") {
        return (s || "").replace(/\D/g, "");
    }

    /**
     * Format DOB as DD/MM/YYYY while user types.
     * - Keep only digits
     * - Insert "/" after day (2) and month (4)
     * - Limit to 8 digits -> "DDMMYYYY" -> "DD/MM/YYYY"
     */
    function formatDobInput(raw = "") {
        const digits = onlyDigits(raw).slice(0, 8);
        const parts = [];
        if (digits.length <= 2) return digits;
        parts.push(digits.slice(0, 2));
        if (digits.length <= 4) {
            parts.push(digits.slice(2));
        } else {
            parts.push(digits.slice(2, 4));
            parts.push(digits.slice(4));
        }
        return parts.filter(Boolean).join("/");
    }

    /**
     * Validate DD/MM/YYYY roughly (Thai BE year allowed 2400-2600),
     * but does not consider leap-year complexity beyond 29/02.
     */
    function validateDob(dobStr = "") {
        const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dobStr);
        if (!m) return {ok: false, reason: "รูปแบบไม่ถูกต้อง"};
        const d = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const y = parseInt(m[3], 10);
        if (d < 1 || d > 31) return {ok: false, reason: "วันไม่ถูกต้อง"};
        if (mo < 1 || mo > 12) return {ok: false, reason: "เดือนไม่ถูกต้อง"};
        // Thai Buddhist year range (approx)
        if (y < 2400 || y > 2600) return {ok: false, reason: "ปี พ.ศ. ไม่ถูกต้อง"};
        // Basic month-day bounds
        const thirty = [4, 6, 9, 11];
        if (thirty.includes(mo) && d > 30) return {ok: false, reason: "วันเกินจำนวนของเดือน"};
        if (mo === 2 && d > 29) return {ok: false, reason: "ก.พ. มีได้ไม่เกิน 29 วัน"};
        return {ok: true};
    }

    const [firstName, setFirstName] = useState(user.firstName || (user.name?.split(' ')[0] || ''));
    const [lastName, setLastName] = useState(user.lastName || (user.name?.split(' ').slice(1).join(' ') || ''));
    const [dob, setDob] = useState(user.dob || ''); // เก็บรูปแบบ "วัน/เดือน/ปี พ.ศ." ตาม UI
    const [phone, setPhone] = useState(user.phone || '');
    const [email, setEmail] = useState(user.email || ''); // optional
    const [file, setFile] = useState(null);

    const [dobError, setDobError] = useState("");
    const [phoneError, setPhoneError] = useState("");
    const [emailError, setEmailError] = useState("");

    // ---- Name validation (Thai/English letters, spaces, hyphen, apostrophe) ----
    const NAME_CHAR = /^[\p{Script=Thai}A-Za-z\s'\-]$/u; // single allowed char
    const NAME_FULL = /^[\p{Script=Thai}A-Za-z\s'\-]{1,80}$/u; // full string rule
    const NAME_SANITIZE = /[^\p{Script=Thai}A-Za-z\s'\-]/gu;
    const sanitizeName = (v = "") => v.replace(NAME_SANITIZE, "");

    const [firstNameError, setFirstNameError] = useState("");
    const [lastNameError, setLastNameError] = useState("");

    const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2MB
    const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"];
    const ALLOWED_IMAGE_EXT = /(\.jpe?g|\.png|\.webp)$/i;

    const [fileError, setFileError] = useState("");

    function save() {
        const name = `${(firstName || "").trim()} ${(lastName || "").trim()}`.trim();
        if (fileError) {
            return;
        }
        // Final validations
        let hasError = false;

        // Name validations (Thai/English only)
        if (!NAME_FULL.test((firstName || "").trim())) {
            setFirstNameError("กรุณากรอกชื่อเป็นภาษาไทย/อังกฤษเท่านั้น (ไม่เกิน 80 ตัวอักษร)");
            hasError = true;
        }
        if (!NAME_FULL.test((lastName || "").trim())) {
            setLastNameError("กรุณากรอกนามสกุลเป็นภาษาไทย/อังกฤษเท่านั้น (ไม่เกิน 80 ตัวอักษร)");
            hasError = true;
        }

        if (dob) {
            const v = validateDob(dob);
            if (!v.ok) {
                setDobError(v.reason);
                hasError = true;
            }
        }

        if (!phone || phone.length < 9 || phone.length > 12) {
            setPhoneError("กรุณากรอกเบอร์ 9-12 หลัก");
            hasError = true;
        }

        if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                setEmailError("รูปแบบอีเมลไม่ถูกต้อง");
                hasError = true;
            } else {
                setEmailError("");
            }
        }

        if (hasError) return;

        editProfile({
            name,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            dob,
            phone,
            email,
            avatarFile: file
        });
        setProfileModal(false);
    }

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => setProfileModal(false)}/>
            <div className="relative z-10 w-[90vw] max-w-md">
                <Card>
                    <div className="heading mb-2">แก้ไขโปรไฟล์</div>

                    <div className="grid gap-3 text-sm">
                        <div className="flex items-center gap-3">
                            <img src={user.avatar} alt="avatar" className="h-14 w-14 rounded-full object-cover"/>
                            <div className="flex-1">
                                <label className="muted">รูปโปรไฟล์ (ถ้ามี)</label>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="mt-1 block w-full text-xs"
                                    onChange={(e) => {
                                        const f = e.target.files && e.target.files[0] ? e.target.files[0] : null;
                                        if (!f) {
                                            setFile(null);
                                            setFileError("");
                                            return;
                                        }
                                        // Basic validations: MIME, extension, size
                                        if (!ALLOWED_IMAGE_MIME.includes(f.type)) {
                                            setFile(null);
                                            setFileError("รองรับเฉพาะไฟล์ JPG/PNG/WEBP เท่านั้น");
                                            return;
                                        }
                                        if (!ALLOWED_IMAGE_EXT.test(f.name)) {
                                            setFile(null);
                                            setFileError("นามสกุลไฟล์ไม่ถูกต้อง (ต้องเป็น .jpg .jpeg .png หรือ .webp)");
                                            return;
                                        }
                                        if (f.size > MAX_AVATAR_SIZE) {
                                            setFile(null);
                                            setFileError("ไฟล์ใหญ่เกินไป (สูงสุด 2MB)");
                                            return;
                                        }
                                        setFileError("");
                                        setFile(f);
                                    }}
                                />
                                {fileError && <div className="text-xs text-tangerine-red mt-1">{fileError}</div>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="muted">ชื่อ</label>
                                <input
                                    className={`mt-1 w-full px-3 py-2 rounded-xl border ${firstNameError ? "border-tangerine-red" : "border-black/10"}`}
                                    value={firstName}
                                    onChange={(e) => {
                                        const v = sanitizeName(e.target.value).slice(0, 80);
                                        setFirstName(v);
                                        setFirstNameError(v.trim() ? "" : "กรุณากรอกชื่อ (ห้ามใช้อักขระพิเศษ)");
                                    }}
                                    onBlur={() => {
                                        const ok = NAME_FULL.test((firstName || "").trim());
                                        setFirstNameError(ok ? "" : "กรุณากรอกชื่อเป็นภาษาไทย/อังกฤษเท่านั้น (ไม่เกิน 80 ตัวอักษร)");
                                    }}
                                    placeholder="เช่น สมชาย"
                                    autoComplete="given-name"
                                    maxLength={80}
                                    inputMode="text"
                                />
                                {firstNameError &&
                                    <div className="text-xs text-tangerine-red mt-1">{firstNameError}</div>}
                            </div>
                            <div>
                                <label className="muted">นามสกุล</label>
                                <input
                                    className={`mt-1 w-full px-3 py-2 rounded-xl border ${lastNameError ? "border-tangerine-red" : "border-black/10"}`}
                                    value={lastName}
                                    onChange={(e) => {
                                        const v = sanitizeName(e.target.value).slice(0, 80);
                                        setLastName(v);
                                        setLastNameError(v.trim() ? "" : "กรุณากรอกนามสกุล (ห้ามใช้อักขระพิเศษ)");
                                    }}
                                    onBlur={() => {
                                        const ok = NAME_FULL.test((lastName || "").trim());
                                        setLastNameError(ok ? "" : "กรุณากรอกนามสกุลเป็นภาษาไทย/อังกฤษเท่านั้น (ไม่เกิน 80 ตัวอักษร)");
                                    }}
                                    placeholder="เช่น ใจดี"
                                    autoComplete="family-name"
                                    maxLength={80}
                                    inputMode="text"
                                />
                                {lastNameError &&
                                    <div className="text-xs text-tangerine-red mt-1">{lastNameError}</div>}
                            </div>
                        </div>

                        <div>
                            <label className="muted">วัน/เดือน/ปี พ.ศ.</label>
                            <input
                                className={`mt-1 w-full px-3 py-2 rounded-xl border ${dobError ? "border-tangerine-red" : "border-black/10"}`}
                                inputMode="numeric"
                                autoComplete="bday"
                                placeholder="เช่น 01/01/2540"
                                maxLength={10} // DD/MM/YYYY
                                value={dob}
                                onChange={(e) => {
                                    const formatted = formatDobInput(e.target.value);
                                    setDob(formatted);
                                    // soft validate while typing (only when length complete)
                                    if (formatted.length === 10) {
                                        const v = validateDob(formatted);
                                        setDobError(v.ok ? "" : v.reason);
                                    } else {
                                        setDobError("");
                                    }
                                }}
                                onBlur={() => {
                                    if (!dob) {
                                        setDobError("");
                                        return;
                                    }
                                    const v = validateDob(dob);
                                    setDobError(v.ok ? "" : v.reason);
                                }}
                            />
                            {dobError && <div className="text-xs text-tangerine-red mt-1">{dobError}</div>}
                        </div>

                        <div>
                            <label className="muted">เบอร์โทรศัพท์</label>
                            <input
                                className={`mt-1 w-full px-3 py-2 rounded-xl border ${phoneError ? "border-tangerine-red" : "border-black/10"}`}
                                inputMode="numeric"
                                autoComplete="tel"
                                placeholder="เช่น 0800000000"
                                value={phone}
                                maxLength={12}
                                onChange={(e) => {
                                    const digits = (e.target.value || "").replace(/\D/g, "").slice(0, 12);
                                    setPhone(digits);
                                    if (digits.length < 9 || digits.length > 12) {
                                        setPhoneError("กรุณากรอกเบอร์ 9-12 หลัก");
                                    } else {
                                        setPhoneError("");
                                    }
                                }}
                                onBlur={() => {
                                    if (!phone || phone.length < 9 || phone.length > 12) {
                                        setPhoneError("กรุณากรอกเบอร์ 9-12 หลัก");
                                    }
                                }}
                            />
                            {phoneError && <div className="text-xs text-tangerine-red mt-1">{phoneError}</div>}
                        </div>

                        <div>
                            <label className="muted">อีเมล (ไม่บังคับ)</label>
                            <input
                                className={`mt-1 w-full px-3 py-2 rounded-xl border ${emailError ? "border-tangerine-red" : "border-black/10"}`}
                                value={email}
                                onChange={(e) => setEmail(e.target.value.trim())}
                                placeholder="name@example.com"
                                type="email"
                                autoComplete="email"
                                inputMode="email"
                                onBlur={() => {
                                    if (email) {
                                        const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
                                        setEmailError(emailRegex.test(email) ? "" : "รูปแบบอีเมลไม่ถูกต้อง");
                                    } else {
                                        setEmailError("");
                                    }
                                }}
                            />
                            {emailError && <div className="text-xs text-tangerine-red mt-1">{emailError}</div>}
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-2">
                        <button className="btn-secondary" onClick={() => setProfileModal(false)}>ยกเลิก</button>
                        <button
                            className={`btn-primary ${(phoneError || dobError || fileError || emailError || firstNameError || lastNameError) ? "opacity-60 cursor-not-allowed" : ""}`}
                            onClick={save}
                            disabled={Boolean(phoneError || dobError || fileError || emailError || firstNameError || lastNameError) || !firstName.trim() || !lastName.trim() || !phone}
                        >
                            บันทึก
                        </button>
                    </div>
                </Card>
            </div>
        </div>
    );
}