// Minimalist buyer dashboard (aligned with FarmerDashboard UX)
// - text-first UI, clear actions
// - responsive + accessible
// - safe fallbacks + defensive guards

import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {useNavigate} from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout.jsx";
import Card from "../components/Card.jsx";
import RatingModal from "../components/RatingModal.jsx";
import StarRating from "../components/StarRating.jsx";
import {DEFAULT_AVATAR, useApp} from "../context/AppContext.jsx";

/* ---------------------------- Stable fallbacks (outside component) ---------------------------- */
const NOOP = () => {};
const NOOP_ASYNC = async () => {};
const RET_ARR = () => [];
const RET_OBJ = () => ({});
const RET_NULL = () => null;
const RET_ZERO = () => 0;
const RET_FALSE = () => false;
const RET_STATS = () => ({ avg: 0, count: 0 });
const RET_MAP = () => new Map();
const VALIDATE_OK = () => ({ ok: true });

/* ---------------------------- Small utilities ---------------------------- */
const cx = (...s) => s.filter(Boolean).join(" ");
const formatNumber = (n, d = 0) =>
    Number.isFinite(Number(n))
        ? Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })
        : "-";
const formatTHB = (n, d = 0) =>
    Number.isFinite(Number(n))
        ? `${Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })} บาท`
        : "-";
const formatKg = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? `${Number(n).toLocaleString()} กก.` : "-");

/* ---------------------------- Simple UI atoms ---------------------------- */
const Pill = ({tone = "neutral", children}) => {
    const tones = {
        neutral: "bg-black/5 text-charcoal/80 border-black/10",
        good: "bg-emerald-50 text-emerald-700 border-emerald-200",
        warn: "bg-amber-50 text-amber-800 border-amber-200",
        danger: "bg-rose-50 text-rose-700 border-rose-200",
        mint: "bg-mint/15 text-avocado border-mint/30",
    };
    return <span className={cx("inline-flex items-center px-2 py-0.5 rounded-lg text-xs border", tones[tone])}>{children}</span>;
};

const Section = ({title, subtitle, right, className = "", children}) => (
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

const Stat = ({label, value, hint, onInfo}) => (
    <div className="relative rounded-2xl bg-white border border-black/10 p-4">
        {typeof onInfo === "function" && (
            <button
                type="button"
                onClick={onInfo}
                aria-label={`ข้อมูล: ${label}`}
                title="ข้อมูล"
                className="absolute top-2 right-2 inline-flex items-center justify-center h-6 w-6 rounded-full
                   border border-black/10 bg-black/5 text-[12px] text-charcoal/70
                   hover:bg-black/10 focus:outline-none focus:ring-2 focus:ring-mint/50"
            >
                i
            </button>
        )}
        <div className="text-xs text-charcoal/60">{label}</div>
        <div className="mt-1 text-2xl font-semibold">{value}</div>
        {hint && <div className="mt-0.5 text-[12px] text-charcoal/60">{hint}</div>}
    </div>
);

/** ---------------------------- Pagination UI ---------------------------- **/
const PageButton = ({children, onClick, active = false, disabled = false}) => (
    <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={cx(
            "px-2.5 h-9 min-w-[36px] rounded-lg text-sm border transition",
            active ? "bg-charcoal text-white border-charcoal" : "bg-white text-charcoal border-black/10 hover:bg-black/5",
            disabled && "opacity-50 cursor-not-allowed"
        )}
    >
        {children}
    </button>
);

const Pagination = ({page, totalPages, onChange, windowSize = 5}) => {
    if (!totalPages || totalPages <= 1) return null;
    const curr = Math.max(1, Math.min(page || 1, totalPages));
    const blockStart = Math.floor((curr - 1) / windowSize) * windowSize + 1;
    const blockEnd = Math.min(totalPages, blockStart + windowSize - 1);
    const midPages = [];
    for (let p = blockStart; p <= blockEnd; p++) midPages.push(p);
    const hasFirst = midPages[0] !== 1;
    const hasLast = midPages[midPages.length - 1] !== totalPages;

    return (
        <div className="mt-3 flex items-center gap-1 flex-wrap">
            <PageButton disabled={curr === 1} onClick={() => onChange(curr - 1)}>‹</PageButton>
            <PageButton active={curr === 1} onClick={() => onChange(1)}>1</PageButton>
            {hasFirst && <span className="px-1 text-charcoal/50">…</span>}
            {midPages.filter((p) => p !== 1 && p !== totalPages).map((p) => (
                <PageButton key={p} active={curr === p} onClick={() => onChange(p)}>{p}</PageButton>
            ))}
            {hasLast && <span className="px-1 text-charcoal/50">…</span>}
            {totalPages > 1 && (
                <PageButton active={curr === totalPages} onClick={() => onChange(totalPages)}>{totalPages}</PageButton>
            )}
            <PageButton disabled={curr === totalPages} onClick={() => onChange(curr + 1)}>›</PageButton>
        </div>
    );
};

/** Safe ProgressDonut (conic-gradient) */
const ProgressDonut = ({value = 0, size = 140, ring = 12, color = "#54BE8C", bg = "#E5E7EB", label = ""}) => {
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
            <div style={outer}/>
            <div className="absolute inset-0 m-auto bg-white rounded-full grid place-items-center" style={{width: size - ring * 2, height: size - ring * 2}}>
                {label && <div className="text-[12px] text-charcoal/60">{label}</div>}
                <div className="text-3xl font-extrabold text-avocado">{Math.round(pct)}%</div>
            </div>
        </div>
    );
};

/* Helpers for address display */
function parseThaiAddressParts(str) {
    if (!str || typeof str !== "string") return {};
    const parts = str.split(/[,\s/]+/).filter(Boolean);
    let province = parts.find((p) => p.startsWith("จ.") || p.startsWith("จังหวัด")) || null;
    let district = parts.find((p) => p.startsWith("อ.") || p.startsWith("อำเภอ")) || null;
    const norm = (v) => (v ? v.replace(/^จ\.|^จังหวัด|^อ\.|^อำเภอ/, "").trim() : null);
    return {province: norm(province), district: norm(district)};
}

/* Carbon helper */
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
    return {total, farmer, buyer, buyerPct};
}

/** Simple pickup propose input */
function PickupPropose({onPropose}) {
    const [when, setWhen] = useState("");
    return (
        <div className="flex items-center gap-2">
            <input
                type="datetime-local"
                className="px-2 py-2 rounded-lg border text-sm"
                aria-label="เลือกวันและเวลาเพื่อนัดรับ"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
            />
            <button className="btn-secondary px-3 py-2 text-sm" onClick={() => when && onPropose?.(new Date(when).toISOString())}>
                เสนอนัดวัน
            </button>
        </div>
    );
}

/* ---------------------------- Main component ---------------------------- */
export default function BuyerDashboard() {
    const {
        // Core
        user,
        db = { users: [] },
        JOB_STATUS,

        // UI/actions
        setProfileModal = NOOP,
        findOrCreateChat = NOOP,
        openChat = NOOP,
        openChatWith = NOOP,

        // Buyer actions
        createOrUpdateOffer = NOOP,
        myOfferOn = RET_FALSE,
        cancelOffer = NOOP,
        buyerProposePickup = NOOP,
        buyerCompleteJob = NOOP,

        // Rating
        setRatingModal = NOOP,
        rateFarmer = NOOP,
        setToast = NOOP,

        // KYC
        banks = RET_ARR,
        filePolicies = {},
        validateUpload = VALIDATE_OK,
        submitVerification = NOOP_ASYNC,
        updateVerification = NOOP_ASYNC,

        // Pagination API / constants
        fetchCompletedJobsForBuyer = null,
        PAGE_SIZE_DEFAULT = 3,
        PAGE_WINDOW = 5,

        // Selectors (must be stable from context)
        selectUserById = RET_OBJ,
        selectFieldById = RET_OBJ,
        selectBuyerJobs = RET_ARR,
        selectBuyerCompletedJobs = RET_ARR,
        selectBuyerActiveJobs = RET_ARR,
        selectBuyerNextPickup = RET_NULL,
        selectOpenFieldsForBuyer = RET_ARR,
        selectTotalSpentByBuyer = RET_ZERO,
        selectDistinctSuppliersByBuyer = RET_ZERO,
        selectBuyerRatingStats = RET_STATS,
        selectFarmerRatingsMap = RET_MAP,
        selectTotalBuyerCredits = RET_ZERO,
    } = useApp();

    const navigate = useNavigate();
    const [carbonInfoOpen, setCarbonInfoOpen] = useState(false);

    const uid = user?.id ?? null;

    // always use latest user snapshot from db
    const currentUser = useMemo(
        () => db.users?.find((u) => u.id === user?.id) || user || {},
        [db.users, user]
    );

    /* ---------------------------- Verify/KYC ---------------------------- */
    const verifyStatus = currentUser?.verified ?? "unverified";
    const [verifyOpen, setVerifyOpen] = useState(false);
    const [verifyError, setVerifyError] = useState("");
    const [kycForm, setKycForm] = useState({
        idNumber: "", bankName: "", bankNumber: "", address: "",
        idCardFile: null, selfieFile: null, landDocFile: null,
    });

    const handleFileChange = useCallback((e, key) => {
        const f = e.target.files?.[0] || null;
        if (!f) { setKycForm((prev) => ({...prev, [`${key}File`]: null})); return; }
        const res = typeof validateUpload === "function" ? validateUpload(f, key) : {ok: true};
        if (!res.ok) {
            setVerifyError(res.reason || "ไฟล์ไม่ผ่านเงื่อนไขที่กำหนด");
            e.target.value = ""; setKycForm((prev) => ({...prev, [`${key}File`]: null}));
            return;
        }
        setVerifyError(""); setKycForm((prev) => ({...prev, [`${key}File`]: f}));
    }, [validateUpload]);

    /* ---------------------------- Status map ---------------------------- */
    const JOBS = useMemo(() => ({
        WAIT_PICKUP_PROPOSAL: JOB_STATUS?.WAIT_PICKUP_PROPOSAL || "WAIT_PICKUP_PROPOSAL",
        WAIT_FARMER_CONFIRM: JOB_STATUS?.WAIT_FARMER_CONFIRM || "WAIT_FARMER_CONFIRM",
        SCHEDULED: JOB_STATUS?.SCHEDULED || "SCHEDULED",
        COMPLETED: JOB_STATUS?.COMPLETED || "COMPLETED",
    }), [JOB_STATUS]);

    /* ---------------------------- Data slices (via selectors) ---------------------------- */
    // NOTE: selectors ควร stable จาก AppContext; ถ้าไม่ ใช้ fallbacks ที่ stable แทน → ไม่มีลูป
    const myJobs      = useMemo(() => (uid ? selectBuyerJobs(uid) : []), [selectBuyerJobs, uid]);
    const myCompleted = useMemo(() => (uid ? selectBuyerCompletedJobs(uid) : []), [selectBuyerCompletedJobs, uid]);
    const myActive    = useMemo(() => (uid ? selectBuyerActiveJobs(uid) : []), [selectBuyerActiveJobs, uid]);

    // --- Scroll sizing for "งานของฉัน" list ---
    const myActiveListRef = useRef(null);
    const [myActiveListMaxH, setMyActiveListMaxH] = useState(null);

    const recomputeMyActiveListMaxH = useCallback(() => {
        const el = myActiveListRef.current;
        if (!el) return;
        if (!myActive || myActive.length <= 4) { setMyActiveListMaxH(null); return; }
        const cs = getComputedStyle(el);
        const rowGap = parseFloat(cs.rowGap || "0") || 0;
        const items = Array.from(el.children).slice(0, 4);
        if (!items.length) { setMyActiveListMaxH(null); return; }
        let h = 0;
        items.forEach((c, i) => { h += c.getBoundingClientRect().height; if (i < items.length - 1) h += rowGap; });
        setMyActiveListMaxH(Math.ceil(h));
    }, [myActive]);

    useLayoutEffect(() => {
        recomputeMyActiveListMaxH();
        window.addEventListener("resize", recomputeMyActiveListMaxH);
        return () => window.removeEventListener("resize", recomputeMyActiveListMaxH);
    }, [recomputeMyActiveListMaxH]);

    const openFields = useMemo(() => (uid ? selectOpenFieldsForBuyer(uid) : []), [selectOpenFieldsForBuyer, uid]);

    // --- Scroll sizing for "งานใหม่จากเกษตรกร" list ---
    const openListRef = useRef(null);
    const [openListMaxH, setOpenListMaxH] = useState(null);

    const recomputeOpenListMaxH = useCallback(() => {
        const el = openListRef.current;
        if (!el) return;
        if (!openFields || openFields.length <= 4) { setOpenListMaxH(null); return; }
        const cs = getComputedStyle(el);
        const rowGap = parseFloat(cs.rowGap || "0") || 0;
        const items = Array.from(el.children).slice(0, 4);
        if (!items.length) { setOpenListMaxH(null); return; }
        let h = 0;
        items.forEach((c, i) => { h += c.getBoundingClientRect().height; if (i < items.length - 1) h += rowGap; });
        setOpenListMaxH(Math.ceil(h));
    }, [openFields]);

    useLayoutEffect(() => {
        recomputeOpenListMaxH();
        window.addEventListener("resize", recomputeOpenListMaxH);
        return () => window.removeEventListener("resize", recomputeOpenListMaxH);
    }, [recomputeOpenListMaxH]);

    const totalSpent        = useMemo(() => (uid ? selectTotalSpentByBuyer(uid) : 0), [selectTotalSpentByBuyer, uid]);
    const distinctSuppliers = useMemo(() => (uid ? selectDistinctSuppliersByBuyer(uid) : 0), [selectDistinctSuppliersByBuyer, uid]);
    const totalBuyerCredits = useMemo(() => (uid ? selectTotalBuyerCredits(uid) : 0), [selectTotalBuyerCredits, uid]);

    const completedOrdered = useMemo(
        () => myCompleted.slice().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)),
        [myCompleted]
    );

    const [selectedCompletedId, setSelectedCompletedId] = useState(completedOrdered[0]?.id || null);
    // ✅ guard: เซ็ตเฉพาะเมื่อจำเป็นจริงๆ
    useEffect(() => {
        if (!completedOrdered.length) {
            if (selectedCompletedId !== null) setSelectedCompletedId(null);
            return;
        }
        const firstId = completedOrdered[0]?.id ?? null;
        const exists = completedOrdered.some((j) => j.id === selectedCompletedId);
        if (!exists && selectedCompletedId !== firstId) setSelectedCompletedId(firstId);
    }, [completedOrdered, selectedCompletedId]);

    const selectedCompleted = useMemo(
        () => completedOrdered.find((j) => j.id === selectedCompletedId) || completedOrdered[0] || null,
        [completedOrdered, selectedCompletedId]
    );

    const nextPickup = useMemo(() => (uid ? selectBuyerNextPickup(uid) : null), [selectBuyerNextPickup, uid]);

    const fieldOf  = useCallback((job) => selectFieldById(job?.fieldId) || {}, [selectFieldById]);
    const farmerOf = useCallback((job) => selectUserById(job?.farmerId) || {}, [selectUserById]);

    /* Ratings summary for profile strip (via selector) */
    const ratingStats = useMemo(() => (uid ? selectBuyerRatingStats(uid) : {avg:0, count:0}), [selectBuyerRatingStats, uid]);

    const farmerRatings = useMemo(() => {
        const m = typeof selectFarmerRatingsMap === "function" ? selectFarmerRatingsMap() : new Map();
        const out = {};
        m.forEach((v, k) => (out[k] = {avg: v.count ? v.sum / v.count : 0, count: v.count}));
        return out;
    }, [selectFarmerRatingsMap]);

    /* Show province/district */
    const addrFromText = useMemo(() => parseThaiAddressParts(currentUser?.address || ""), [currentUser?.address]);
    const showProvince = currentUser?.province || addrFromText.province || "-";
    const showDistrict = currentUser?.district || addrFromText.district || "-";

    /* ---------------------------- ให้คะแนนเกษตรกร: Pagination data ---------------------------- */
    const [ratePage, setRatePage] = useState(1);
    const ratePageSize = PAGE_SIZE_DEFAULT || 3;
    const [rateData, setRateData] = useState({items: [], page: 1, pageSize: ratePageSize, total: 0, totalPages: 1});
    const [rateLoading, setRateLoading] = useState(false);

    useEffect(() => {
        let alive = true;
        if (!uid) { // ไม่มีผู้ใช้ → เคลียร์
            setRateData({ items: [], page: 1, pageSize: ratePageSize, total: 0, totalPages: 1 });
            return;
        }
        (async () => {
            setRateLoading(true);
            try {
                if (typeof fetchCompletedJobsForBuyer === "function") {
                    const res = await fetchCompletedJobsForBuyer({ buyerId: uid, page: ratePage, pageSize: ratePageSize });
                    if (alive && res) setRateData(res); // ✅ กลับมาใช้งาน
                } else {
                    // Fallback: compute locally if API missing
                    const list = myCompleted.slice().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
                    const total = list.length;
                    const totalPages = Math.max(1, Math.ceil(total / ratePageSize));
                    const safe = Math.min(Math.max(1, ratePage), totalPages);
                    const start = (safe - 1) * ratePageSize;
                    const items = list.slice(start, start + ratePageSize);
                    if (alive) setRateData({items, page: safe, pageSize: ratePageSize, total, totalPages});
                }
            } finally {
                if (alive) setRateLoading(false);
            }
        })();
        return () => { alive = false; };
    }, [uid, ratePage, ratePageSize, fetchCompletedJobsForBuyer, myCompleted]);

    /* ---------------------------- NEW: Tabs ---------------------------- */
    const [activeTab, setActiveTab] = useState("jobs"); // 'jobs' | 'ratings'
    const tabSubtitle = activeTab === "jobs"
        ? `ปัจจุบัน ${myActive.length} งาน`
        : `งานที่เสร็จสิ้นแล้ว • ทั้งหมด ${rateData.total} งาน`;

    /* ---------------------------- Render ---------------------------- */
    const bankOptions = useMemo(() => (typeof banks === "function" ? banks() : []), [banks]);

    return (
        <DashboardLayout title="">
            {/* Sticky verification CTA */}
            {verifyStatus !== "verified" && (
                <div className="sticky top-0 z-30 -mx-3 md:-mx-6 px-3 md:px-6 pt-3 bg-gradient-to-r from-rose-100 via-white to-rose-100 backdrop-blur border-b border-rose-200">
                    <div className="flex items-start md:items-center gap-3 py-3">
                        <div className="min-w-0">
                            <div className="font-semibold text-rose-800">ยืนยันตัวตนเพื่อใช้งานได้เต็มรูปแบบ</div>
                            <div className="text-sm text-charcoal/70">เพิ่มความน่าเชื่อถือ • ดู/ซื้อได้มากขึ้น • โอนเงินไว</div>
                        </div>
                        <div className="ml-auto">
                            <button className="btn-danger px-4 py-2 text-sm" onClick={() => setVerifyOpen(true)}>เริ่มยืนยัน</button>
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
                        onError={(e) => { e.currentTarget.src = DEFAULT_AVATAR; }}
                    />
                    <div className="min-w-0">
                        <div className="text-xs text-charcoal/60">{new Date().toLocaleDateString("th-TH")}</div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="text-lg font-semibold truncate">{currentUser.name || "ผู้รับซื้อ/โรงงาน"}</div>
                            <Pill tone={verifyStatus === "verified" ? "mint" : verifyStatus === "pending" ? "warn" : "neutral"}>
                                {verifyStatus === "verified" ? "ยืนยันแล้ว" : verifyStatus === "pending" ? "กำลังตรวจสอบ" : "ยังไม่ยืนยัน"}
                            </Pill>
                            {ratingStats?.count > 0 ? (
                                <StarRating size="sm" value={Number(ratingStats.avg) || 0} count={ratingStats.count}/>
                            ) : (
                                <span className="text-xs text-charcoal/60">ยังไม่มีคะแนน</span>
                            )}
                        </div>
                        <div className="text-sm text-charcoal/70 mt-0.5">
                            จังหวัด: {showProvince} {showDistrict !== "-" ? `อำเภอ: ${showDistrict}` : ""}
                        </div>
                    </div>
                    <div className="ml-auto flex gap-2">
                        <button className="btn-secondary px-3 py-2 text-sm" onClick={() => setProfileModal?.(true)}>โปรไฟล์</button>
                        <button className="btn-primary px-3 py-2 text-sm" onClick={() => navigate("/carboncreditpage")}>คาร์บอนเครดิต</button>
                    </div>
                </div>
            </Card>

            {/* KPIs */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Stat label="คู่ค้าทั้งหมด" value={`${formatNumber(distinctSuppliers)} ราย`}/>
                <Stat label="งานเสร็จ" value={`${formatNumber(myCompleted.length)} งาน`}/>
                <Stat label="ยอดใช้จ่ายรวม" value={formatTHB(totalSpent)}/>
                <Stat
                    label="เครดิตที่ได้รับ (ผู้ซื้อ)"
                    value={`${Number(totalBuyerCredits || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} tCO₂e`}
                    hint="แตะ i เพื่อดูความหมาย"
                    onInfo={() => setCarbonInfoOpen(true)}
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
                                        const label = `${d} • ${f?.materialType || f?.crop || "ไม่ระบุ"} • ${formatKg(f?.weightKg)}`;
                                        return <option key={j.id} value={j.id}>{label}</option>;
                                    })}
                                </select>
                            ) : (
                                <button className="btn-secondary px-3 py-2 text-sm" onClick={() => navigate("/carboncreditpage")}>ดูทั้งหมด</button>
                            )
                        }
                    >
                        {selectedCompleted ? (
                            (() => {
                                const carbon = selectedCompleted?.carbon || null;
                                const {total, buyer, buyerPct} = computeCarbonSplit(carbon);
                                const farmer = selectUserById(selectedCompleted.farmerId);
                                return carbon && total > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="flex items-center justify-center">
                                            <ProgressDonut value={buyerPct} label="ส่วนของผู้ซื้อ"/>
                                        </div>
                                        <div className="grid gap-2 content-center text-sm">
                                            <div><span className="text-charcoal/60">เกษตรกร:</span> {farmer?.name || "-"}</div>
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
                                <div><span className="text-charcoal/60">วันเวลา:</span> {new Date(nextPickup.pickup.when).toLocaleString("th-TH")}</div>
                                <div><span className="text-charcoal/60">คุณ: </span>{farmerOf(nextPickup)?.name || "-"}</div>
                                <div className="flex gap-2">
                                    <button
                                        className="px-3 py-2 text-sm rounded-xl border border-black/10 text-charcoal hover:bg-black/5"
                                        onClick={() => {
                                               const f = farmerOf(nextPickup);
                                               if (typeof openChatWith === "function") {
                                                     openChatWith(f?.id);                   // ✅ สร้างห้อง + โฟกัสทันที
                                                   } else if (typeof findOrCreateChat === "function" && typeof openChat === "function") {
                                                     findOrCreateChat(f?.id); openChat();   // fallback
                                                   } else {
                                                     navigate("/chat");                     // fallback สุดท้าย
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

            {/* ---------------------------- Tabs: งานของฉัน | ให้คะแนนเกษตรกร ---------------------------- */}
            <Section
                className="mt-5"
                title="ตลาดชีวมวล"
                subtitle={tabSubtitle}
                right={
                    <div role="tablist" aria-label="สลับมุมมองงานและการให้คะแนน" className="inline-flex rounded-xl border border-black/10 overflow-hidden">
                        <button
                            role="tab"
                            aria-selected={activeTab === "jobs"}
                            className={cx(
                                "px-3 py-1.5 text-sm transition border-r border-black/10 focus:outline-none focus:ring-2 focus:ring-mint/50",
                                activeTab === "jobs" ? "bg-charcoal text-white" : "bg-white text-charcoal hover:bg-black/5"
                            )}
                            onClick={() => setActiveTab("jobs")}
                        >
                            รายการ ({myActive.length})
                        </button>
                        <button
                            role="tab"
                            aria-selected={activeTab === "ratings"}
                            className={cx(
                                "px-3 py-1.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-mint/50",
                                activeTab === "ratings" ? "bg-charcoal text-white" : "bg-white text-charcoal hover:bg-black/5"
                            )}
                            onClick={() => setActiveTab("ratings")}
                        >
                            ล่าสุด ({rateData.total})
                        </button>
                    </div>
                }
            >
                {activeTab === "jobs" ? (
                    myActive.length === 0 ? (
                        <div className="text-charcoal/70 text-sm">ยังไม่มีงานที่กำลังดำเนินการ</div>
                    ) : (
                        <div
                            ref={myActiveListRef}
                            className={cx("grid gap-3 overflow-x-hidden overscroll-contain", myActive.length > 4 && "overflow-y-auto pr-1")}
                            style={myActive.length > 4 && myActiveListMaxH ? { maxHeight: myActiveListMaxH, scrollbarGutter: "stable" } : undefined}
                        >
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
                                                <div className="font-medium">เกษตรกร: {farmer?.name || "-"}</div>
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
                                                {j.status === JOBS.WAIT_PICKUP_PROPOSAL && typeof buyerProposePickup === "function" && (
                                                    <PickupPropose onPropose={(when) => buyerProposePickup({jobId: j.id, when})}/>
                                                )}
                                                {j.status === JOBS.WAIT_FARMER_CONFIRM && <span className="text-xs text-charcoal/60">รอเกษตรกรยืนยันนัดวัน…</span>}
                                                {j.status === JOBS.SCHEDULED && typeof buyerCompleteJob === "function" && (
                                                    <button className="btn-primary px-3 py-2 text-sm" onClick={() => buyerCompleteJob({jobId: j.id})}>
                                                        สำเร็จงาน
                                                    </button>
                                                )}
                                                <button
                                                    className="px-3 py-2 text-sm rounded-xl border border-black/10 text-charcoal hover:bg-black/5"
                                                    onClick={() => {
                                                           if (typeof openChatWith === "function") {
                                                                 openChatWith(farmer?.id);
                                                               } else if (typeof findOrCreateChat === "function" && typeof openChat === "function") {
                                                                 findOrCreateChat(farmer?.id); openChat();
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
                    )
                ) : (
                    <>
                        {rateLoading ? (
                            <div className="grid gap-3">
                                {[...Array(rateData.pageSize)].map((_, i) => (
                                    <Card key={i} className="p-3 bg-white/80 border-black/10 animate-pulse">
                                        <div className="h-5 w-1/3 bg-black/10 rounded mb-2"/>
                                        <div className="h-4 w-1/4 bg-black/5 rounded"/>
                                    </Card>
                                ))}
                            </div>
                        ) : rateData.total === 0 ? (
                            <div className="text-charcoal/70 text-sm">ยังไม่มีงานที่เสร็จสิ้นเพื่อให้คะแนน</div>
                        ) : (
                            <>
                                <div className="grid gap-3">
                                    {rateData.items.map((j) => {
                                        const existing = j.rating?.buyerToFarmer;
                                        const farmer = farmerOf(j);
                                        return (
                                            <Card key={j.id} className="p-3 bg-white/80 border-black/10">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <div className="font-medium">เกษตรกร: {j.farmerName || farmer?.name || "-"}</div>
                                                        <div className="text-xs text-charcoal/60">
                                                            วันที่: {new Date(j.updatedAt || j.createdAt || Date.now()).toLocaleDateString("th-TH")}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {existing != null ? (
                                                            <div className="flex items-center gap-2 text-xs">
                                                                <span className="text-charcoal/60">ให้คะแนนแล้ว:</span>
                                                                <StarRating value={Number(existing) || 0} size="sm"/>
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
                                                                            rateFarmer?.({jobId: j.id, score, note});
                                                                            setRatingModal({open: false});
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
                                <Pagination page={rateData.page} totalPages={rateData.totalPages} onChange={(p) => setRatePage(p)} windowSize={PAGE_WINDOW || 5}/>
                            </>
                        )}
                    </>
                )}
            </Section>

            {/* งานใหม่จากเกษตรกร */}
            <Section className="mt-5" title="งานใหม่จากเกษตรกร" subtitle={`มีทั้งหมด ${openFields.length} รายการที่เปิดรับข้อเสนอ`}>
                {openFields.length === 0 ? (
                    <div className="text-charcoal/70 text-sm">ยังไม่มีงานใหม่จากเกษตรกรในขณะนี้</div>
                ) : (
                    <div
                        ref={openListRef}
                        className={cx("grid gap-3 overflow-x-hidden overscroll-contain", openFields.length > 4 && "overflow-y-auto pr-1")}
                        style={openFields.length > 4 && openListMaxH ? { maxHeight: openListMaxH, scrollbarGutter: "stable" } : undefined}
                    >
                        {openFields.map((f) => {
                            const farmer = selectUserById(f.farmerId);
                            const fr = farmerRatings[f.farmerId];
                            const mine = typeof myOfferOn === "function" ? myOfferOn(f.id, user.id) : false;
                            return (
                                <Card key={f.id} className="p-3 bg-white/80 border-black/10">
                                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-medium flex items-center gap-2 flex-wrap">
                                                แปลงจาก: {farmer?.name || "-"}
                                                {fr && fr.count > 0 ? <StarRating size="sm" value={fr.avg} count={fr.count}/> : <span className="text-xs text-charcoal/60">ยังไม่มีคะแนน</span>}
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
                                            </div>
                                            {f.updatedAt && <div className="mt-1 text-[12px] text-charcoal/60">อัปเดตล่าสุด: {new Date(f.updatedAt).toLocaleString("th-TH")}</div>}
                                        </div>

                                        <div className="flex items-center gap-2 self-start">
                                            <button
                                                className="px-3 py-2 text-sm rounded-xl border border-black/10 text-charcoal hover:bg-black/5"
                                                onClick={() => {
                                                       if (typeof openChatWith === "function") {
                                                             openChatWith(farmer?.id);
                                                           } else if (typeof findOrCreateChat === "function" && typeof openChat === "function") {
                                                             findOrCreateChat(farmer?.id); openChat();
                                                          } else {
                                                            navigate("/chat");
                                                           }
                                                }}
                                            >
                                                คุย
                                            </button>

                                            {/* ✅ ซื้อเลย (fixed ladder handled in context) */}
                                            {typeof createOrUpdateOffer === "function" && !mine && (
                                                <button
                                                    className="btn-primary px-3 py-2 text-sm"
                                                    onClick={() => {
                                                        createOrUpdateOffer({ fieldId: f.id, buyerId: user.id, fixed: true });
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
                                                    onClick={() => { cancelOffer({fieldId: f.id, buyerId: user.id}); setToast?.("ยกเลิกรายการซื้อแล้ว"); }}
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

            {/* KYC Modal */}
            {verifyOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setVerifyOpen(false)}/>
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
                                    onChange={(e) => setKycForm((f) => ({...f, bankName: e.target.value}))}
                                >
                                    <option value="">เลือกธนาคาร</option>
                                    {bankOptions.map((b) => <option key={b} value={b}>{b}</option>)}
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
                                    onChange={(e) => setKycForm((f) => ({...f, address: e.target.value}))}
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
                            <button className="btn-secondary px-3 py-2" onClick={() => setVerifyOpen(false)}>ยกเลิก</button>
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

            {carbonInfoOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="carbon-modal-title">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setCarbonInfoOpen(false)}/>
                    <div className="relative z-10 w-[92vw] max-w-md rounded-2xl bg-white shadow-2xl border border-black/10 p-4">
                        <div id="carbon-modal-title" className="font-semibold mb-2">
                            คาร์บอนเครดิตสำหรับผู้ซื้อคืออะไร?
                        </div>
                        <div className="text-sm space-y-3">
                            <p>
                                <b>คาร์บอนเครดิต</b> = แต้มสิ่งแวดล้อมที่คุณได้ เมื่อซื้อชีวมวลจากงานที่ “ไม่เผา/ลดควัน” ✅
                            </p>

                            <ul className="list-disc pl-5">
                                <li>💰 เพิ่มมูลค่าแบรนด์ ใช้สื่อสารความเป็นมิตรต่อสิ่งแวดล้อม</li>
                                <li>📊 ใช้ทำรายงานความยั่งยืน/กิจกรรม CSR ได้</li>
                                <li>🤝 ช่วยเกษตรกรมีรายได้เพิ่ม จากการแบ่งเครดิต</li>
                            </ul>

                            <div className="rounded-lg border border-black/10 p-2 bg-black/5">
                                <div className="font-medium">นึกภาพง่าย ๆ</div>
                                <ul className="list-disc pl-5 text-charcoal/80">
                                    <li>🚗 <b>1 เครดิต</b> ≈ ไม่ขับรถ ~5–8 พันกม.</li>
                                    <li>🌳 <b>1 เครดิต</b> ≈ ต้นไม้โต ~50 ต้นทำงาน 1 ปี</li>
                                </ul>
                            </div>

                            <div>
                                <div className="font-medium">ในแอปทำงานยังไง?</div>
                                <ol className="list-decimal pl-5">
                                    <li>เลือกซื้อจากงานที่ไม่เผา</li>
                                    <li>ปิดงาน → ระบบคำนวณเครดิตอัตโนมัติ</li>
                                    <li>เครดิตถูกแบ่งระหว่างคุณกับเกษตรกรตามสัดส่วน</li>
                                </ol>
                            </div>

                            <p className="text-charcoal/80">
                                🌍 ผลลัพธ์: อากาศดีขึ้น ธุรกิจคุณมี “แต้มสีเขียว” เพิ่มขึ้นด้วย
                            </p>
                        </div>
                        <div className="mt-4 flex justify-end gap-2">
                            <button className="btn-secondary px-3 py-2" onClick={() => setCarbonInfoOpen(false)}>ปิด</button>
                        </div>
                    </div>
                </div>
            )}

            <RatingModal/>
        </DashboardLayout>
    );
}