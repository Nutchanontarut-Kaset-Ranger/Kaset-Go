// src/pages/BuyerDashboard.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout.jsx";
import Card from "../components/Card.jsx";
import RatingModal from "../components/RatingModal.jsx";
import StarRating from "../components/StarRating.jsx";
import { useApp, DEFAULT_AVATAR } from "../context/AppContext.jsx";

/* ---------------------------- Small utilities ---------------------------- */
const cx = (...s) => s.filter(Boolean).join(" ");
const formatNumber = (n, d = 0) =>
    Number.isFinite(Number(n)) ? Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }) : "-";
const formatTHB = (n, d = 0) =>
    Number.isFinite(Number(n)) ? `${Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })} บาท` : "-";
const formatKg = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? `${Number(n).toLocaleString()} กก.` : "-");

/* parse จังหวัด/อำเภอจาก string ที่อยู่ */
function parseThaiAddressParts(str) {
    if (!str || typeof str !== "string") return {};
    const parts = str.split(/[,\s/]+/).filter(Boolean);
    let province = parts.find((p) => p.startsWith("จ.") || p.startsWith("จังหวัด")) || null;
    let district = parts.find((p) => p.startsWith("อ.") || p.startsWith("อำเภอ")) || null;
    const norm = (v) => (v ? v.replace(/^จ\.|^จังหวัด|^อ\.|^อำเภอ/, "").trim() : null);
    return { province: norm(province), district: norm(district) };
}

/* ---------------------------- Pills/Sections/Stats ---------------------------- */
const Pill = ({ tone = "neutral", children }) => {
    const tones = {
        neutral: "bg-black/5 text-charcoal/80 border-black/10",
        good: "bg-emerald-50 text-emerald-700 border-emerald-200",
        warn: "bg-amber-50 text-amber-800 border-amber-200",
        danger: "bg-rose-50 text-rose-700 border-rose-200",
        mint: "bg-mint/15 text-avocado border-mint/30",
    };
    return <span className={cx("inline-flex items-center px-2 py-0.5 rounded-lg text-xs border", tones[tone])}>{children}</span>;
};

const Section = ({ title, subtitle, right, className = "", children }) => (
    <Card className={cx("p-4", className)}>
        <div className="flex items-start md:items-center justify-between gap-3">
            <div>
                <div className="font-semibold">{title}</div>
                {subtitle && <div className="text-sm text-charcoal/70 mt-0.5">{subtitle}</div>}
            </div>
            {right && <div className="shrink-0">{right}</div>}
        </div>
        <div className="mt-3">{children}</div>
    </Card>
);

const Stat = ({ label, value, hint }) => (
    <div className="rounded-2xl bg-white border border-black/10 p-4">
        <div className="text-xs text-charcoal/60">{label}</div>
        <div className="mt-1 text-2xl font-semibold">{value}</div>
        {hint && <div className="mt-0.5 text-[12px] text-charcoal/60">{hint}</div>}
    </div>
);

/** Safe ProgressDonut (conic-gradient) */
const ProgressDonut = ({ value = 0, size = 140, ring = 12, color = "#54BE8C", bg = "#E5E7EB", label = "" }) => {
    const pct = Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : 0;
    let background = bg;
    if (pct >= 100) background = color;
    else if (pct > 0) {
        const angle = (pct / 100) * 360;
        background = `conic-gradient(${color} 0deg ${angle}deg, ${bg} ${angle}deg 360deg)`;
    }
    const outer = { width: size, height: size, borderRadius: "9999px", background, display: "grid", placeItems: "center" };
    return (
        <div className="relative" role="img" aria-label={`${label ? label + " " : ""}${Math.round(pct)}%`}>
            <div style={outer} />
            <div className="absolute inset-0 m-auto bg-white rounded-full grid place-items-center" style={{ width: size - ring * 2, height: size - ring * 2 }}>
                {label && <div className="text-[12px] text-charcoal/60">{label}</div>}
                <div className="text-3xl font-extrabold text-avocado">{Math.round(pct)}%</div>
            </div>
        </div>
    );
};

/* ---------------------------- Legacy Pricing (Ladder) ---------------------------- */
const LADDER_SCHEMES = {
    corn_cob: [
        { kg: 10000, rate: 0.5 },
        { kg: 10000, rate: 0.45 },
        { kg: 10000, rate: 0.4 },
        { kg: 20000, rate: 0.35 },
        { kg: Infinity, rate: 0.3 },
    ],
};
const CROP_SCHEME_MAP = (crop) => {
    const key = (crop || "").toLowerCase();
    if (key.includes("ข้าวโพด") || key.includes("ซัง") || key.includes("corn")) return "corn_cob";
    return "corn_cob";
};
function calculateTieredPrice(weightTons = 0, schemeKey = "corn_cob") {
    const scheme = LADDER_SCHEMES[schemeKey] || LADDER_SCHEMES.corn_cob;
    const weightKG = Math.max(0, Number(weightTons) || 0) * 1000;
    let remaining = weightKG;
    let total = 0;
    for (const step of scheme) {
        if (remaining <= 0) break;
        const chargeable = Math.min(remaining, step.kg);
        total += chargeable * step.rate;
        remaining -= chargeable;
    }
    const unit = weightKG > 0 ? total / weightKG : 0;
    return { totalTHB: total, unitTHBPerKG: unit };
}
function toTons(value, unitHint = null) {
    if (value == null) return null;
    const raw = String(value).replace(/,/g, "").trim();
    const num = parseFloat(raw.match(/-?\d+(\.\d+)?/)?.[0] ?? NaN);
    if (Number.isNaN(num)) return null;
    const lower = raw.toLowerCase();
    const isKg = unitHint === "kg" || /กก|กิโล|kg|kilogram/.test(lower);
    const isTon = unitHint === "ton" || /ตัน|ton|metric\s*ton|\bt\b/.test(lower);
    if (isKg) return num / 1000;
    if (isTon) return num;
    return num > 200 ? num / 1000 : num;
}
function getFieldWeightTons(f) {
    if (!f) return 0;
    const candidates = [
        { val: f.weightTons, hint: "ton" },
        { val: f.estimatedTons, hint: "ton" },
        { val: f.tons, hint: "ton" },
        { val: f.weight, hint: null },
        { val: f.weightKg, hint: "kg" },
        { val: f.weight_kg, hint: "kg" },
        { val: f.estimatedWeightKg, hint: "kg" },
        { val: f.estimated_weight_kg, hint: "kg" },
    ];
    for (const c of candidates) {
        const tons = toTons(c.val, c.hint);
        if (tons != null && !Number.isNaN(tons) && tons >= 0) return tons;
    }
    return 0;
}
const fixedPriceInfoOfField = (f) => {
    const tons = getFieldWeightTons(f);
    const schemeKey = CROP_SCHEME_MAP(f?.crop || f?.materialType);
    const { totalTHB, unitTHBPerKG } = calculateTieredPrice(tons, schemeKey);
    return { tons, totalTHB, unitTHBPerKG, schemeKey };
};

/* ---------------------------- Carbon helper ---------------------------- */
function computeCarbonSplit(carbon) {
    const n = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
    const total = n(carbon?.totalCredits) || n(carbon?.totalCreditsGenerated) || n(carbon?.results?.totalCreditsGenerated);
    let farmer = n(carbon?.allocation?.farmer);
    let buyer = n(carbon?.allocation?.buyer);
    if (total > 0) {
        if (!farmer && buyer) farmer = Math.max(total - buyer, 0);
        if (!buyer && farmer) buyer = Math.max(total - farmer, 0);
    }
    farmer = Math.max(0, Math.min(farmer, total || Infinity));
    buyer = Math.max(0, Math.min(buyer, total || Infinity));
    const buyerPct = total > 0 ? (buyer / total) * 100 : 0;
    return { total, farmer, buyer, buyerPct };
}

/* ---------------------------- Small UI bits ---------------------------- */
const PickupPropose = ({ onPropose }) => {
    const [when, setWhen] = useState("");
    return (
        <div className="flex items-center gap-2">
            <input
                type="datetime-local"
                className="px-2 py-1 rounded-lg border text-xs"
                aria-label="เลือกวันและเวลาเพื่อนัดรับ"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
            />
            <button className="btn-secondary px-2 py-1 text-xs" onClick={() => when && onPropose?.(new Date(when).toISOString())}>
                เสนอนัดวัน
            </button>
        </div>
    );
};

/* ---------------------------- Main component ---------------------------- */
export default function BuyerDashboard() {
    const {
        user,
        db,
        JOB_STATUS,

        // profile & comms
        setProfileModal,
        findOrCreateChat,
        openChat,

        // KYC
        banks,
        filePolicies,
        validateUpload,
        submitVerification,
        updateVerification,

        // marketplace workflow (BUY NOW only)
        listMarketFields,
        myOfferOn,
        createOrUpdateOffer,
        cancelOffer,

        // job flow
        buyerProposePickup,
        buyerCompleteJob,

        // ratings
        setRatingModal,
        rateFarmer,

        // feedback
        setToast,
    } = useApp();

    const navigate = useNavigate();

    // ให้ user override db snapshot เพื่อให้ UI อัปเดตหลังบันทึกโปรไฟล์ทันที
    const currentUser = useMemo(() => {
        const inDb = db.users?.find((u) => u.id === user?.id) || {};
        return { ...inDb, ...user };
    }, [db.users, user]);

    /* ---------------------------- Verify/KYC ---------------------------- */
    const verifyStatus = currentUser?.verified ?? "unverified";
    const [verifyOpen, setVerifyOpen] = useState(false);
    const [verifyError, setVerifyError] = useState("");
    const [kycForm, setKycForm] = useState({
        idNumber: "",
        bankName: "",
        bankNumber: "",
        address: "",
        idCardFile: null,
        selfieFile: null,
        landDocFile: null,
    });

    const handleFileChange = useCallback(
        (e, key) => {
            const f = e.target.files?.[0] || null;
            if (!f) {
                setKycForm((prev) => ({ ...prev, [`${key}File`]: null }));
                return;
            }
            const res = typeof validateUpload === "function" ? validateUpload(f, key) : { ok: true };
            if (!res.ok) {
                setVerifyError(res.reason || "ไฟล์ไม่ผ่านเงื่อนไขที่กำหนด");
                e.target.value = "";
                setKycForm((prev) => ({ ...prev, [`${key}File`]: null }));
                return;
            }
            setVerifyError("");
            setKycForm((prev) => ({ ...prev, [`${key}File`]: f }));
        },
        [validateUpload]
    );

    /* ---------------------------- Status map ---------------------------- */
    const JOBS = useMemo(
        () => ({
            WAIT_PICKUP_PROPOSAL: JOB_STATUS?.WAIT_PICKUP_PROPOSAL || "WAIT_PICKUP_PROPOSAL",
            WAIT_FARMER_CONFIRM: JOB_STATUS?.WAIT_FARMER_CONFIRM || "WAIT_FARMER_CONFIRM",
            SCHEDULED: JOB_STATUS?.SCHEDULED || "SCHEDULED",
            COMPLETED: JOB_STATUS?.COMPLETED || "COMPLETED",
        }),
        [JOB_STATUS]
    );

    /* ---------------------------- Data slices ---------------------------- */
    const myJobs = useMemo(() => (db.jobs || []).filter((j) => j.buyerId === user.id), [db.jobs, user.id]);
    const myCompleted = useMemo(() => myJobs.filter((j) => j.status === JOBS.COMPLETED), [myJobs, JOBS]);
    const myActive = useMemo(
        () => myJobs.filter((j) => [JOBS.WAIT_PICKUP_PROPOSAL, JOBS.WAIT_FARMER_CONFIRM, JOBS.SCHEDULED].includes(j.status)),
        [myJobs, JOBS]
    );

    const openFields = useMemo(() => {
        const listed =
            typeof listMarketFields === "function"
                ? listMarketFields()
                : (db.fields || []).filter((f) => ["OFFERED", "OPEN", "AVAILABLE", "POSTED", "PUBLISHED"].includes(f.status));
        const allJobs = db.jobs || [];
        return listed
            .filter((f) => {
                const jf = allJobs.find((j) => j.fieldId === f.id);
                if (!jf) return true;
                return !jf.buyerId;
            })
            .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    }, [db.fields, db.jobs, listMarketFields]);

    const totalSpent = useMemo(
        () =>
            myJobs
                .filter((j) => [JOBS.SCHEDULED, JOBS.COMPLETED].includes(j.status))
                .reduce((s, j) => s + (Number(j.price) || 0), 0),
        [myJobs, JOBS]
    );
    const distinctSuppliers = useMemo(() => new Set(myJobs.map((j) => j.farmerId)).size, [myJobs]);

    const totalBuyerCredits = useMemo(() => {
        let credits = 0;
        for (const j of myCompleted) {
            const c = j.carbon || {};
            const total =
                Number(c.totalCredits ?? c.totalCreditsGenerated) ||
                Number(c?.results?.totalCreditsGenerated) ||
                0;
            const buyer =
                Number(c?.allocation?.buyer) ||
                (total > 0 ? Math.max(total - Number(c?.allocation?.farmer || 0), 0) : 0);
            credits += buyer;
        }
        return credits;
    }, [myCompleted]);

    const completedOrdered = useMemo(
        () => myCompleted.slice().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)),
        [myCompleted]
    );
    const [selectedCompletedId, setSelectedCompletedId] = useState(completedOrdered[0]?.id || null);
    useEffect(() => {
        if (!completedOrdered.length) {
            setSelectedCompletedId(null);
            return;
        }
        if (!selectedCompletedId || !completedOrdered.find((j) => j.id === selectedCompletedId)) {
            setSelectedCompletedId(completedOrdered[0].id);
        }
    }, [completedOrdered, selectedCompletedId]);
    const selectedCompleted = useMemo(
        () => completedOrdered.find((j) => j.id === selectedCompletedId) || completedOrdered[0] || null,
        [completedOrdered, selectedCompletedId]
    );

    const nextPickup = useMemo(() => {
        const upcoming = myJobs
            .filter((j) => j.pickup?.when && [JOBS.WAIT_FARMER_CONFIRM, JOBS.SCHEDULED].includes(j.status))
            .sort((a, b) => (a.pickup.when || 0) - (b.pickup.when || 0));
        return upcoming[0] || null;
    }, [myJobs, JOBS]);

    const fieldOf = useCallback((job) => db.fields.find((x) => x.id === job?.fieldId) || {}, [db.fields]);
    const farmerOf = useCallback((job) => db.users.find((u) => u.id === job?.farmerId) || {}, [db.users]);

    /* ---------------------------- Ratings summary ---------------------------- */
    const ratingStats = useMemo(() => {
        const arr = (db.jobs || [])
            .filter((j) => j.buyerId === user.id && j.rating && j.rating.farmerToBuyer != null)
            .map((j) => Number(j.rating.farmerToBuyer) || 0);
        const count = arr.length;
        const avg = count ? arr.reduce((a, b) => a + b, 0) / count : 0;
        return { avg, count };
    }, [db.jobs, user.id]);

    const farmerRatings = useMemo(() => {
        const acc = new Map();
        (db.jobs || []).forEach((j) => {
            const s = j?.rating?.buyerToFarmer;
            if (j?.farmerId && s != null) {
                const prev = acc.get(j.farmerId) || { sum: 0, count: 0 };
                acc.set(j.farmerId, { sum: prev.sum + Number(s || 0), count: prev.count + 1 });
            }
        });
        const out = {};
        acc.forEach((v, k) => {
            out[k] = { avg: v.count ? v.sum / v.count : 0, count: v.count };
        });
        return out;
    }, [db.jobs]);

    /* ---------------------------- Address display for profile ---------------------------- */
    const addrFromText = useMemo(() => parseThaiAddressParts(currentUser?.address || ""), [currentUser?.address]);
    const showProvince = currentUser?.province || addrFromText.province || "-";
    const showDistrict = currentUser?.district || addrFromText.district || "-";

    /* ---------------------------- Render ---------------------------- */
    return (
        <DashboardLayout title="">
            {/* Sticky verification CTA */}
            {verifyStatus !== "verified" && (
                <div className="sticky top-0 z-30 -mx-3 md:-mx-6 px-3 md:px-6 pt-3 bg-gradient-to-r from-rose-100 via-white to-rose-100 backdrop-blur border-b border-rose-200">
                    <div className="flex items-start md:items-center gap-3 py-3">
                        <div className="min-w-0">
                            <div className="font-semibold text-rose-800">ยืนยันตัวตนเพื่อใช้งานได้เต็มรูปแบบ</div>
                            <div className="text-sm text-charcoal/70">เพิ่มความน่าเชื่อถือ • ดู/เสนอราคาได้มากขึ้น • โอนเงินไว</div>
                        </div>
                        <div className="ml-auto">
                            <button className="btn-danger px-4 py-2 text-sm" onClick={() => setVerifyOpen(true)}>
                                เริ่มยืนยัน
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Profile strip */}
            <Card className="mt-3 p-4">
                <div className="flex items-center gap-4">
                    <img
                        src={currentUser.avatar || DEFAULT_AVATAR}
                        alt="avatar"
                        className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow"
                        onError={(e) => {
                            e.currentTarget.src = DEFAULT_AVATAR;
                        }}
                    />
                    <div className="min-w-0">
                        <div className="text-xs text-charcoal/60">{new Date().toLocaleDateString("th-TH")}</div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="text-lg font-semibold truncate">{currentUser.name || "ผู้รับซื้อ/โรงงาน"}</div>
                            <Pill tone={verifyStatus === "verified" ? "mint" : verifyStatus === "pending" ? "warn" : "neutral"}>
                                {verifyStatus === "verified" ? "ยืนยันแล้ว" : verifyStatus === "pending" ? "กำลังตรวจสอบ" : "ยังไม่ยืนยัน"}
                            </Pill>
                            {ratingStats?.count > 0 ? (
                                <StarRating size="sm" value={Number(ratingStats.avg) || 0} count={ratingStats.count} />
                            ) : (
                                <span className="text-xs text-charcoal/60">ยังไม่มีคะแนน</span>
                            )}
                        </div>
                        <div className="text-sm text-charcoal/70 mt-0.5 truncate">{currentUser?.company || "-"}</div>
                        {/* ✅ Province/District */}
                        <div className="text-sm text-charcoal/70 mt-0.5">
                            พื้นที่: {showProvince} {showDistrict !== "-" ? `• ${showDistrict}` : ""}
                        </div>
                    </div>
                    <div className="ml-auto flex gap-2">
                        <button className="btn-secondary px-3 py-2 text-sm" onClick={() => setProfileModal?.(true)}>
                            โปรไฟล์
                        </button>
                        {/* ✅ ไป CarbonCreditPage */}
                        <button className="btn-primary px-3 py-2 text-sm" onClick={() => navigate("/carboncreditpage")}>
                            คาร์บอนเครดิต
                        </button>
                    </div>
                </div>
            </Card>

            {/* KPIs */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Stat label="คู่ค้าทั้งหมด" value={`${formatNumber(distinctSuppliers)} ราย`} />
                <Stat label="งานเสร็จ" value={`${formatNumber(myCompleted.length)} งาน`} />
                <Stat label="ยอดใช้จ่ายรวม" value={formatTHB(totalSpent)} />
                <Stat
                    label="เครดิตที่ได้รับ (ผู้ซื้อ)"
                    value={`${totalBuyerCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} tCO₂e`}
                />
            </div>

            {/* Carbon snapshot + Next pickup */}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7">
                    <Section
                        title="สรุปคาร์บอนเครดิต (ฝั่งผู้ซื้อ)"
                        subtitle="งานล่าสุดที่เสร็จสิ้น"
                        right={
                            completedOrdered.length > 0 ? (
                                <select
                                    className="px-3 py-2 rounded-xl border border-black/10 bg-white text-sm hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                                    aria-label="เลือกงานที่เสร็จสิ้น"
                                    value={selectedCompletedId || completedOrdered[0]?.id || ""}
                                    onChange={(e) => setSelectedCompletedId(e.target.value)}
                                >
                                    {completedOrdered.map((j) => {
                                        const f = fieldOf(j);
                                        const d = new Date(j.updatedAt || j.createdAt || Date.now()).toLocaleDateString("th-TH");
                                        const label = `${d} • ${f.materialType || f.crop || "ไม่ระบุ"} • ${formatKg(f.weightKg)}`;
                                        return (
                                            <option key={j.id} value={j.id}>
                                                {label}
                                            </option>
                                        );
                                    })}
                                </select>
                            ) : (
                                <button className="btn-secondary px-3 py-2 text-sm" onClick={() => navigate("/carboncreditpage")}>
                                    ดูทั้งหมด
                                </button>
                            )
                        }
                    >
                        {selectedCompleted ? (
                            (() => {
                                const carbon = selectedCompleted?.carbon || null;
                                const { total, buyer, buyerPct } = computeCarbonSplit(carbon);
                                const farmer = db.users.find((u) => u.id === selectedCompleted.farmerId);
                                return carbon && total > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="flex items-center justify-center">
                                            <ProgressDonut value={buyerPct} label="ส่วนของผู้ซื้อ" />
                                        </div>
                                        <div className="grid gap-2 content-center text-sm">
                                            <div>
                                                <span className="text-charcoal/60">เกษตรกร:</span> {farmer?.name || "-"}
                                            </div>
                                            <div>
                                                <span className="text-charcoal/60">เครดิตรวม:</span>{" "}
                                                {total.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })} tCO₂e
                                            </div>
                                            <div className="rounded-lg bg-mint/10 px-2 py-1">
                                                <div className="text-charcoal/60 text-[12px]">ของผู้ซื้อ</div>
                                                <div className="font-medium text-avocado">
                                                    {buyer.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })} tCO₂e ({buyerPct.toFixed(1)}%)
                                                </div>
                                            </div>
                                            <div className="text-[12px] text-charcoal/60">* ข้อมูลจาก <code>job.carbon</code></div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-charcoal/70">งานนี้ยังไม่มีผลคำนวณคาร์บอนเครดิต</div>
                                );
                            })()
                        ) : (
                            <div className="text-charcoal/70">ยังไม่มีข้อมูลคาร์บอนเครดิต — เมื่อมีงานเสร็จจะสรุปให้ที่นี่</div>
                        )}
                    </Section>
                </div>

                <div className="md:col-span-5">
                    <Section
                        title="กำหนดการรับชีวมวล"
                        subtitle="งานถัดไป"
                        right={nextPickup && <Pill tone={nextPickup.pickup?.confirmedByFarmer ? "mint" : "warn"}>{nextPickup.pickup?.confirmedByFarmer ? "ยืนยันแล้ว" : "รอยืนยัน"}</Pill>}
                    >
                        {nextPickup ? (
                            <div className="text-sm grid gap-2">
                                <div>
                                    <span className="text-charcoal/60">วันเวลา:</span> {new Date(nextPickup.pickup.when).toLocaleString("th-TH")}
                                </div>
                                <div>
                                    <span className="text-charcoal/60">แปลง:</span> {fieldOf(nextPickup).province || "-"}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        className="px-3 py-2 text-sm rounded-xl border border-black/10 text-charcoal hover:bg-black/5"
                                        onClick={() => {
                                            const f = farmerOf(nextPickup);
                                            if (typeof findOrCreateChat === "function" && typeof openChat === "function") {
                                                findOrCreateChat(f?.id);
                                                openChat();
                                            } else {
                                                navigate("/chat");
                                            }
                                        }}
                                    >
                                        คุยกับเกษตรกร
                                    </button>
                                    {/* ❌ ลบปุ่มเปิดงาน */}
                                </div>
                            </div>
                        ) : (
                            <div className="text-charcoal/70 text-sm">ยังไม่มีนัดหมาย</div>
                        )}
                    </Section>
                </div>
            </div>

            {/* งานใหม่จากเกษตรกร */}
            <Section className="mt-5" title="งานใหม่จากเกษตรกร" subtitle={`มีทั้งหมด ${openFields.length} รายการที่เปิดรับข้อเสนอ`}>
                {openFields.length === 0 ? (
                    <div className="text-charcoal/70 text-sm">ยังไม่มีงานใหม่จากเกษตรกรในขณะนี้</div>
                ) : (
                    <div className="grid gap-3">
                        {openFields.map((f) => {
                            const farmer = db.users.find((u) => u.id === f.farmerId);
                            const fr = farmerRatings[f.farmerId];
                            const mine = typeof myOfferOn === "function" ? myOfferOn(f.id, user.id) : false;
                            const { tons, totalTHB, unitTHBPerKG } = fixedPriceInfoOfField(f);
                            return (
                                <Card key={f.id} className="p-3 bg-white/80 border-black/10">
                                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-medium flex items-center gap-2 flex-wrap">
                                                <span>{farmer?.name || "-"}</span>
                                                <span>• {f.province || "-"}</span>
                                                {fr && fr.count > 0 ? <StarRating size="sm" value={fr.avg} count={fr.count} /> : <span className="text-xs text-charcoal/60">ยังไม่มีคะแนน</span>}
                                                {farmer?.verified ? (
                                                    <Pill tone={farmer.verified === "verified" ? "mint" : farmer.verified === "pending" ? "warn" : "neutral"}>
                                                        {farmer.verified === "verified" ? "ยืนยันแล้ว" : farmer.verified === "pending" ? "กำลังตรวจสอบ" : "ยังไม่ยืนยัน"}
                                                    </Pill>
                                                ) : null}
                                            </div>
                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-charcoal/70">
                                                {f.materialType && <Pill tone="neutral">ประเภท: {f.materialType}</Pill>}
                                                {f.materialForm && <Pill tone="neutral">รูปแบบ: {f.materialForm}</Pill>}
                                                {f.weightKg && <Pill tone="neutral">น้ำหนัก: {formatKg(f.weightKg)}</Pill>}
                                                {Number.isFinite(tons) && tons > 0 && <Pill tone="good">เฉลี่ย ~ {unitTHBPerKG.toFixed(2)} บาท/กก.</Pill>}
                                            </div>
                                            {f.updatedAt && <div className="mt-1 text-[12px] text-charcoal/60">อัปเดตล่าสุด: {new Date(f.updatedAt).toLocaleString("th-TH")}</div>}
                                            {Number.isFinite(totalTHB) && totalTHB > 0 && (
                                                <div className="mt-2 text-sm">
                                                    ราคา: <b>{formatTHB(totalTHB, 2)}</b>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2 self-start">
                                            <button
                                                className="px-3 py-2 text-sm rounded-xl border border-black/10 text-charcoal hover:bg-black/5"
                                                onClick={() => {
                                                    if (typeof findOrCreateChat === "function" && typeof openChat === "function") {
                                                        findOrCreateChat(farmer?.id);
                                                        openChat();
                                                    } else {
                                                        navigate("/chat");
                                                    }
                                                }}
                                            >
                                                คุย
                                            </button>

                                            {/* ❌ เอาปุ่มเสนอราคาออก */}
                                            {/* ✅ ซื้อเลย (fixed ladder) */}
                                            {typeof createOrUpdateOffer === "function" && !mine && Number.isFinite(totalTHB) && totalTHB > 0 && (
                                                <button
                                                    className="btn-primary px-3 py-2 text-sm"
                                                    onClick={() => {
                                                        createOrUpdateOffer({ fieldId: f.id, buyerId: user.id, price: totalTHB, fixed: true });
                                                        setToast?.("เพิ่มรายการซื้อแล้ว");
                                                    }}
                                                >
                                                    ซื้อเลย
                                                </button>
                                            )}

                                            {/* ยกเลิกข้อเสนอของฉัน */}
                                            {mine && typeof cancelOffer === "function" && (
                                                <button
                                                    className="px-3 py-2 text-sm rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50"
                                                    onClick={() => {
                                                        cancelOffer({ fieldId: f.id, buyerId: user.id });
                                                        setToast?.("ยกเลิกรายการซื้อแล้ว");
                                                    }}
                                                >
                                                    ยกเลิกรายการ
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </Section>

            {/* งานของฉัน */}
            <Section className="mt-5" title="งานของฉัน" subtitle={`ปัจจุบัน ${myActive.length} งาน`}>
                {myActive.length === 0 ? (
                    <div className="text-charcoal/70 text-sm">ยังไม่มีงานที่กำลังดำเนินการ</div>
                ) : (
                    <div className="grid gap-3">
                        {myActive.map((j) => {
                            const f = fieldOf(j);
                            const farmer = farmerOf(j);
                            const stepMap = {
                                [JOBS.WAIT_PICKUP_PROPOSAL]: "รอนัดวัน",
                                [JOBS.WAIT_FARMER_CONFIRM]: "รอยืนยันจากเกษตรกร",
                                [JOBS.SCHEDULED]: "นัดรับแล้ว",
                                [JOBS.COMPLETED]: "เสร็จสิ้น",
                            };
                            return (
                                <Card key={j.id} className="p-3 bg-white/80 border-black/10">
                                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-medium">
                                                {farmer?.name || "-"} • {f?.province || "-"}
                                            </div>
                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-charcoal/70">
                                                {f?.materialType && <Pill tone="neutral">ประเภท: {f.materialType}</Pill>}
                                                {f?.materialForm && <Pill tone="neutral">รูปแบบ: {f.materialForm}</Pill>}
                                                {f?.weightKg && <Pill tone="neutral">น้ำหนัก: {formatKg(f.weightKg)}</Pill>}
                                            </div>
                                            <div className="mt-2 text-sm">
                                                <div className="inline-flex items-center gap-2">
                                                    <span className="text-charcoal/60">สถานะ:</span>
                                                    <Pill tone={j.status === JOBS.SCHEDULED ? "warn" : "neutral"}>{stepMap[j.status] || "-"}</Pill>
                                                    {j.pickup?.when && <Pill tone="warn">นัดรับ: {new Date(j.pickup.when).toLocaleString("th-TH")}</Pill>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 self-start flex-wrap">
                                            {/* เสนอวันรับ */}
                                            {j.status === JOBS.WAIT_PICKUP_PROPOSAL && typeof buyerProposePickup === "function" && (
                                                <PickupPropose onPropose={(when) => buyerProposePickup({ jobId: j.id, when })} />
                                            )}

                                            {/* รอยืนยัน */}
                                            {j.status === JOBS.WAIT_FARMER_CONFIRM && <span className="text-xs text-charcoal/60">รอเกษตรกรยืนยันนัดวัน…</span>}

                                            {/* นัดแล้ว -> สำเร็จงาน (ไม่มีเปิด modal ให้คะแนนอัตโนมัติ) */}
                                            {j.status === JOBS.SCHEDULED && typeof buyerCompleteJob === "function" && (
                                                <button className="btn-primary px-3 py-2 text-sm" onClick={() => buyerCompleteJob({ jobId: j.id })}>
                                                    สำเร็จงาน
                                                </button>
                                            )}

                                            {/* ❌ ลบปุ่มเปิดงาน */}
                                            <button
                                                className="px-3 py-2 text-sm rounded-xl border border-black/10 text-charcoal hover:bg-black/5"
                                                onClick={() => {
                                                    if (typeof findOrCreateChat === "function" && typeof openChat === "function") {
                                                        findOrCreateChat(farmer?.id);
                                                        openChat();
                                                    } else {
                                                        navigate("/chat");
                                                    }
                                                }}
                                            >
                                                คุย
                                            </button>
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </Section>

            {/* ให้คะแนนงานที่เสร็จ (manual only) */}
            {myJobs.filter((j) => j.status === JOBS.COMPLETED).length > 0 && (
                <Section className="mt-5" title="ให้คะแนนเกษตรกร" subtitle="งานที่เสร็จสิ้นแล้ว">
                    <div className="grid gap-3">
                        {myJobs
                            .filter((j) => j.status === JOBS.COMPLETED)
                            .map((j) => {
                                const existing = j.rating?.buyerToFarmer;
                                const farmer = farmerOf(j);
                                return (
                                    <Card key={j.id} className="p-3 bg-white/80 border-black/10">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="font-medium">{farmer?.name || "-"}</div>
                                                <div className="text-xs text-charcoal/60">งาน #{j.id.slice?.(0, 6) || j.id}</div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {existing != null ? (
                                                    <div className="flex items-center gap-2 text-xs">
                                                        <span className="text-charcoal/60">ให้คะแนนแล้ว:</span>
                                                        <StarRating value={Number(existing) || 0} size="sm" />
                                                    </div>
                                                ) : (
                                                    <button
                                                        className="btn-primary px-3 py-2 text-sm"
                                                        onClick={() => {
                                                            if (!setRatingModal) return;
                                                            setRatingModal({
                                                                open: true,
                                                                title: "ให้คะแนนเกษตรกร",
                                                                role: "buyer_to_farmer",
                                                                jobId: j.id,
                                                                targetUserId: j.farmerId,
                                                                onSubmit: (score, note) => {
                                                                    rateFarmer?.({ jobId: j.id, score, note });
                                                                    setRatingModal({ open: false });
                                                                    setToast?.("ขอบคุณสำหรับการให้คะแนน");
                                                                },
                                                            });
                                                        }}
                                                    >
                                                        ให้คะแนน
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </Card>
                                );
                            })}
                    </div>
                </Section>
            )}

            {/* KYC Modal */}
            {verifyOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setVerifyOpen(false)} />
                    <div className="relative z-10 w-[92vw] max-w-xl rounded-2xl bg-white shadow-2xl border border-black/10 p-4">
                        <div className="font-semibold mb-2">ยืนยันตัวตน</div>
                        <div className="grid md:grid-cols-2 gap-3 text-sm">
                            <div className="md:col-span-2">
                                <label className="text-charcoal/70">เลขบัตรประชาชน</label>
                                <input
                                    className="mt-1 w-full px-3 py-2 rounded-xl border hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                                    placeholder="xxxxxxxxxxxxx"
                                    inputMode="numeric"
                                    pattern="\\d*"
                                    maxLength={13}
                                    value={kycForm.idNumber}
                                    onChange={(e) => setKycForm((f) => ({ ...f, idNumber: (e.target.value || "").replace(/\D/g, "") }))}
                                />
                            </div>
                            <div>
                                <label className="text-charcoal/70">ธนาคาร</label>
                                <select
                                    className="mt-1 w-full px-3 py-2 rounded-xl border hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                                    value={kycForm.bankName}
                                    onChange={(e) => setKycForm((f) => ({ ...f, bankName: e.target.value }))}
                                >
                                    <option value="">เลือกธนาคาร</option>
                                    {typeof banks === "function" ? banks().map((b) => <option key={b} value={b}>{b}</option>) : null}
                                </select>
                            </div>
                            <div>
                                <label className="text-charcoal/70">เลขที่บัญชี</label>
                                <input
                                    className="mt-1 w-full px-3 py-2 rounded-xl border hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                                    placeholder="เช่น 10-12 หลัก"
                                    inputMode="numeric"
                                    pattern="\\d*"
                                    maxLength={12}
                                    value={kycForm.bankNumber}
                                    onChange={(e) => setKycForm((f) => ({ ...f, bankNumber: (e.target.value || "").replace(/\D/g, "") }))}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-charcoal/70">ที่อยู่ (ตำบล/อำเภอ/จังหวัด)</label>
                                <input
                                    className="mt-1 w-full px-3 py-2 rounded-xl border hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                                    placeholder="กรอกที่อยู่ของคุณ"
                                    value={kycForm.address}
                                    onChange={(e) => setKycForm((f) => ({ ...f, address: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-charcoal/70">อัปโหลดรูปบัตรประชาชน</label>
                                <input
                                    type="file"
                                    className="mt-1 block w-full text-xs file:mr-2 file:px-2 file:py-1 file:border file:rounded file:border-black/10 hover:file:bg-black/5"
                                    accept={
                                        filePolicies?.idCard?.mime?.length
                                            ? filePolicies.idCard.mime.join(",")
                                            : filePolicies?.idCard?.ext?.map((x) => "." + x).join(",") || ".jpg,.jpeg,.png,.pdf"
                                    }
                                    onChange={(e) => handleFileChange(e, "idCard")}
                                />
                            </div>
                            <div>
                                <label className="text-charcoal/70">อัปโหลดรูปเซลฟี่คู่บัตร</label>
                                <input
                                    type="file"
                                    className="mt-1 block w-full text-xs file:mr-2 file:px-2 file:py-1 file:border file:rounded file:border-black/10 hover:file:bg-black/5"
                                    accept={
                                        filePolicies?.selfie?.mime?.length
                                            ? filePolicies.selfie.mime.join(",")
                                            : filePolicies?.selfie?.ext?.map((x) => "." + x).join(",") || ".jpg,.jpeg,.png"
                                    }
                                    onChange={(e) => handleFileChange(e, "selfie")}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-charcoal/70">เอกสารสิทธิ์ที่ดิน (ถ้ามี)</label>
                                <input
                                    type="file"
                                    className="mt-1 block w-full text-xs file:mr-2 file:px-2 file:py-1 file:border file:rounded file:border-black/10 hover:file:bg-black/5"
                                    accept={
                                        filePolicies?.landDoc?.mime?.length
                                            ? filePolicies.landDoc.mime.join(",")
                                            : filePolicies?.landDoc?.ext?.map((x) => "." + x).join(",") || ".jpg,.jpeg,.png,.pdf"
                                    }
                                    onChange={(e) => handleFileChange(e, "landDoc")}
                                />
                            </div>
                        </div>
                        {verifyError && <div className="mt-3 text-rose-600 text-sm">{verifyError}</div>}
                        <div className="mt-4 flex items-center justify-end gap-2">
                            <button className="btn-secondary px-3 py-2" onClick={() => setVerifyOpen(false)}>
                                ยกเลิก
                            </button>
                            <button
                                className="btn-primary px-3 py-2"
                                onClick={async () => {
                                    try {
                                        setVerifyError("");
                                        if (verifyStatus === "unverified") {
                                            await (typeof submitVerification === "function" ? submitVerification(kycForm) : Promise.resolve());
                                        } else {
                                            await (typeof updateVerification === "function" ? updateVerification(kycForm) : Promise.resolve());
                                        }
                                        setVerifyOpen(false);
                                    } catch (e) {
                                        setVerifyError(e?.message || "ไม่สามารถส่งข้อมูลได้");
                                    }
                                }}
                            >
                                {verifyStatus === "unverified" ? "ส่งตรวจสอบ" : "บันทึกการอัปเดต"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <RatingModal />
        </DashboardLayout>
    );
}