// src/components/ProfileModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import Card from "./Card.jsx";
import { useApp } from "../context/AppContext.jsx";

/** ใช้ชุดจังหวัดภาคเหนือ + อำเภอ เพื่อ scope dropdown (เหมือนหน้า Register) */
const NORTHERN_PROVINCES = [
    "เชียงราย","เชียงใหม่","ลำพูน","ลำปาง","แม่ฮ่องสอน","แพร่","น่าน","พะเยา",
    "อุตรดิตถ์","พิษณุโลก","สุโขทัย","พิจิตร","กำแพงเพชร","ตาก","นครสวรรค์","อุทัยธานี","เพชรบูรณ์"
];

const AMPHE_MAP = {
    "เชียงราย": ["เมืองเชียงราย","เวียงชัย","เชียงของ","เทิง","พาน","ป่าแดด","แม่จัน","เชียงแสน","แม่สาย","แม่สรวย","เวียงป่าเป้า","พญาเม็งราย","เวียงแก่น","ขุนตาล","แม่ฟ้าหลวง","แม่ลาว","เวียงเชียงรุ้ง","ดอยหลวง"],
    "เชียงใหม่": ["เมืองเชียงใหม่","จอมทอง","แม่แจ่ม","เชียงดาว","ดอยสะเก็ด","แม่แตง","แม่ริม","สะเมิง","ฝาง","แม่อาย","พร้าว","สันป่าตอง","สันกำแพง","สันทราย","หางดง","ฮอด","ดอยเต่า","อมก๋อย","สารภี","เวียงแหง","ไชยปราการ","แม่วาง","แม่ออน","ดอยหล่อ"],
    "ลำพูน": ["เมืองลำพูน","แม่ทา","บ้านโฮ่ง","ลี้","ทุ่งหัวช้าง","ป่าซาง","บ้านธิ","เวียงหนองล่อง"],
    "ลำปาง": ["เมืองลำปาง","แม่เมาะ","เกาะคา","เสริมงาม","งาว","แจ้ห่ม","วังเหนือ","เถิน","แม่พริก","แม่ทะ","สบปราบ","ห้างฉัตร","เมืองปาน"],
    "แม่ฮ่องสอน": ["เมืองแม่ฮ่องสอน","ขุนยวม","ปาย","แม่สะเรียง","แม่ลาน้อย","สบเมย","ปางมะผ้า"],
    "แพร่": ["เมืองแพร่","ร้องกวาง","ลอง","สูงเม่น","เด่นชัย","สอง","วังชิ้น","หนองม่วงไข่"],
    "น่าน": ["เมืองน่าน","แม่จริม","บ้านหลวง","นาน้อย","ปัว","ท่าวังผา","เวียงสา","ทุ่งช้าง","เชียงกลาง","นาหมื่น","สันติสุข","บ่อเกลือ","สองแคว","ภูเพียง","เฉลิมพระเกียรติ"],
    "พะเยา": ["เมืองพะเยา","จุน","เชียงคำ","เชียงม่วน","ดอกคำใต้","ปง","แม่ใจ","ภูซาง","ภูกามยาว"],
    "อุตรดิตถ์": ["เมืองอุตรดิตถ์","ตรอน","ท่าปลา","น้ำปาด","ฟากท่า","บ้านโคก","พิชัย","ลับแล","ทองแสนขัน"],
    "พิษณุโลก": ["เมืองพิษณุโลก","นครไทย","ชาติตระการ","บางระกำ","บางกระทุ่ม","พรหมพิราม","วัดโบสถ์","วังทอง","เนินมะปราง"],
    "สุโขทัย": ["เมืองสุโขทัย","บ้านด่านลานหอย","คีรีมาศ","กงไกรลาศ","ศรีสัชนาลัย","ศรีสำโรง","สวรรคโลก","ศรีนคร","ทุ่งเสลี่ยม"],
    "พิจิตร": ["เมืองพิจิตร","วังทรายพูน","โพธิ์ประทับช้าง","ตะพานหิน","บางมูลนาก","โพทะเล","สามง่าม","ทับคล้อ","สากเหล็ก","บึงนาราง","ดงเจริญ","วชิรบารมี"],
    "กำแพงเพชร": ["เมืองกำแพงเพชร","ไทรงาม","คลองลาน","ขาณุวรลักษบุรี","คลองขลุง","พรานกระต่าย","ลานกระบือ","ทรายทองวัฒนา","ปางศิลาทอง","บึงสามัคคี","โกสัมพีนคร"],
    "ตาก": ["เมืองตาก","บ้านตาก","สามเงา","แม่ระมาด","ท่าสองยาง","แม่สอด","พบพระ","อุ้มผาง","วังเจ้า"],
    "นครสวรรค์": ["เมืองนครสวรรค์","โกรกพระ","ชุมแสง","หนองบัว","บรรพตพิสัย","เก้าเลี้ยว","ตาคลี","ท่าตะโก","ไพศาลี","พยุหะคีรี","ลาดยาว","ตากฟ้า","แม่วงก์","แม่เปิน","ชุมตาบง"],
    "อุทัยธานี": ["เมืองอุทัยธานี","ทัพทัน","สว่างอารมณ์","หนองฉาง","หนองขาหย่าง","บ้านไร่","ลานสัก","ห้วยคต"],
    "เพชรบูรณ์": ["เมืองเพชรบูรณ์","ชนแดน","หล่มสัก","หล่มเก่า","วิเชียรบุรี","ศรีเทพ","หนองไผ่","บึงสามพัน","น้ำหนาว","วังโป่ง","เขาค้อ"]
};

// Email ตรวจแบบพื้นฐาน
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const EMAIL_SAN = /[^A-Za-z0-9._%+\-@]/g;

// แยกชื่อ-นามสกุลจาก full name (เพื่อรองรับข้อมูลเดิม)
function splitFullName(fullName = "") {
    const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { first: "", last: "" };
    if (parts.length === 1) return { first: parts[0], last: "" };
    return { first: parts[0], last: parts.slice(1).join(" ") };
}

export default function ProfileModal(props) {
    const { user, setProfileModal, editProfile, ui } = useApp();

    // ---- derive "open" จาก props หรือ context ----
    const open = props.open ?? props.isOpen ?? ui?.profileModalOpen ?? true;

    // ---- ทำฟังก์ชันปิดแบบ fallback: props.onClose -> context.setProfileModal(false) ----
    const handleClose = () => {
        if (typeof props.onClose === "function") {
            props.onClose();
        } else if (typeof setProfileModal === "function") {
            setProfileModal(false);
        }
    };

    // ปิดด้วยปุ่ม ESC
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault();
                handleClose();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    if (!open) return null;

    // ---- เตรียมค่าเริ่มต้น: ใช้ firstName/lastName ถ้ามี; ถ้าไม่มีแตกจาก name ----
    const derived = splitFullName(user?.name || "");
    const initialFirstName = (user?.firstName ?? derived.first) || "";
    const initialLastName = (user?.lastName ?? derived.last) || "";

    const [firstName, setFirstName] = useState(initialFirstName);
    const [lastName, setLastName] = useState(initialLastName);

    const [province, setProvince] = useState(user?.province || "");
    const [district, setDistrict] = useState(user?.district || "");
    const [email, setEmail] = useState(user?.email || "");
    const [emailErr, setEmailErr] = useState("");

    // เบอร์โทร “ล็อกแก้ไม่ได้”
    const phone = user?.phone || "";

    // ตัวเลือกจังหวัด/อำเภอ
    const provinceOptions = NORTHERN_PROVINCES;
    const districtOptions = useMemo(() => {
        return province && AMPHE_MAP[province] ? AMPHE_MAP[province] : [];
    }, [province]);

    // reset อำเภอถ้าไม่อยู่ในลิสต์
    useEffect(() => {
        setDistrict((cur) => (districtOptions.includes(cur) ? cur : ""));
    }, [districtOptions]);

    // ตรวจ email
    useEffect(() => {
        const v = (email || "").trim();
        if (!v) { setEmailErr(""); return; }
        setEmailErr(EMAIL_RE.test(v) ? "" : "รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com");
    }, [email]);

    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState("");

    // Avatar preview
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(user?.avatar || "");

    function onPickAvatar(e) {
        const f = e.target.files?.[0];
        if (!f) { setAvatarFile(null); setAvatarPreview(user?.avatar || ""); return; }
        const okType = /^image\/(jpe?g|png|webp|heic|heif)$/i.test(f.type);
        if (!okType) { setErr("กรุณาเลือกรูปภาพ jpg/png/webp/heic"); return; }
        if (f.size > 5 * 1024 * 1024) { setErr("ไฟล์ใหญ่เกิน 5MB"); return; }
        setErr("");
        setAvatarFile(f);
        const reader = new FileReader();
        reader.onload = () => setAvatarPreview(reader.result);
        reader.readAsDataURL(f);
    }

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="แก้ไขโปรไฟล์"
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40" onClick={handleClose} />

            {/* Modal panel */}
            <div
                className="relative z-10 w-[90vw] max-w-md"
                onClick={(e) => e.stopPropagation()}
            >
                <Card>
                    <div className="heading mb-2">แก้ไขโปรไฟล์</div>

                    <div className="grid gap-3">
                        {/* Avatar */}
                        <div className="flex items-center gap-3">
                            <img
                                src={avatarPreview || user?.avatar}
                                alt="avatar"
                                className="h-16 w-16 rounded-full object-cover border border-black/10"
                            />
                            <label className="inline-flex items-center px-3 py-2 rounded-xl border cursor-pointer hover:bg-black/5">
                                อัปโหลดรูปใหม่
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={onPickAvatar}
                                />
                            </label>
                            {avatarFile && (
                                <span className="text-xs text-charcoal/60 truncate max-w-[10rem]">
                  {avatarFile.name}
                </span>
                            )}
                        </div>

                        {/* First / Last name */}
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="muted block mb-1">ชื่อ</label>
                                <input
                                    className="w-full px-3 py-2 rounded-xl border"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    placeholder="เช่น สมชาย"
                                    autoComplete="given-name"
                                />
                            </div>
                            <div>
                                <label className="muted block mb-1">นามสกุล</label>
                                <input
                                    className="w-full px-3 py-2 rounded-xl border"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    placeholder="เช่น เกษตรดี"
                                    autoComplete="family-name"
                                />
                            </div>
                        </div>

                        {/* Phone (read-only) */}
                        <div>
                            <label className="muted block mb-1">เบอร์โทรศัพท์ (แก้ไขไม่ได้)</label>
                            <input
                                className="w-full px-3 py-2 rounded-xl border bg-black/5 text-black/60 cursor-not-allowed"
                                value={user?.phone || ""}
                                readOnly
                                disabled
                            />
                        </div>

                        {/* Email */}
                        <div>
                            <label className="muted block mb-1">อีเมล</label>
                            <input
                                type="email"
                                inputMode="email"
                                pattern="[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
                                title="รูปแบบอีเมล เช่น name@example.com"
                                className={`w-full px-3 py-2 rounded-xl border ${emailErr ? "border-tangerine-red" : ""}`}
                                value={email}
                                onChange={(e) => setEmail((e.target.value || "").replace(EMAIL_SAN, ""))}
                                placeholder="name@example.com"
                                aria-invalid={!!emailErr}
                                autoComplete="email"
                            />
                            <div className={`text-xs mt-1 ${emailErr ? "text-tangerine-red" : "muted"}`}>
                                {emailErr || "ใช้อักษร a–z, 0–9 และ . _ % + - เท่านั้น"}
                            </div>
                        </div>

                        {/* Province */}
                        <div>
                            <label className="muted block mb-1">จังหวัด (ภาคเหนือ)</label>
                            <select
                                className="w-full px-3 py-2 rounded-xl border"
                                value={province}
                                onChange={(e) => setProvince(e.target.value)}
                            >
                                <option value="">เลือกจังหวัด</option>
                                {NORTHERN_PROVINCES.map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                        </div>

                        {/* District */}
                        <div>
                            <label className="muted block mb-1">อำเภอ</label>
                            <select
                                className="w-full px-3 py-2 rounded-xl border"
                                value={district}
                                onChange={(e) => setDistrict(e.target.value)}
                                disabled={!province}
                            >
                                <option value="">{province ? "เลือกอำเภอ" : "เลือกจังหวัดก่อน"}</option>
                                {districtOptions.map((d) => (
                                    <option key={d} value={d}>{d}</option>
                                ))}
                            </select>
                        </div>

                        {err && <div className="text-tangerine-red text-sm">{err}</div>}

                        {/* Actions */}
                        <div className="mt-1 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                className="btn-secondary px-3 py-2"
                                onClick={handleClose}
                            >
                                ยกเลิก
                            </button>

                            <button
                                type="button"
                                className={`btn-primary px-3 py-2 ${saving ? "opacity-60 cursor-not-allowed" : ""}`}
                                disabled={saving}
                                onClick={async () => {
                                    setErr("");
                                    // validate
                                    if (!province) { setErr("กรุณาเลือกจังหวัด"); return; }
                                    if (!district) { setErr("กรุณาเลือกอำเภอ"); return; }
                                    if (emailErr) { setErr(emailErr); return; }

                                    try {
                                        setSaving(true);
                                        await editProfile({
                                            firstName: (firstName || "").trim(),
                                            lastName: (lastName || "").trim(),
                                            name: `${(firstName || "").trim()}${(lastName ? " " : "")}${(lastName || "").trim()}`,
                                            province,
                                            district,
                                            email: (email || "").trim(),
                                            avatarFile: avatarFile || null
                                        });
                                        handleClose(); // ปิดหลังบันทึกสำเร็จ
                                    } catch (e) {
                                        setErr(e?.message || "บันทึกไม่สำเร็จ");
                                    } finally {
                                        setSaving(false);
                                    }
                                }}
                            >
                                บันทึก
                            </button>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}