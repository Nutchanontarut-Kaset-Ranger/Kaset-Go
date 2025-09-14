import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {useNavigate} from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout.jsx";
import Card from "../components/Card.jsx";
import RatingModal from "../components/RatingModal.jsx";
import StarRating from "../components/StarRating.jsx";
import {useApp} from "../context/AppContext.jsx";

/* ---------------------------- Small utilities ---------------------------- */
const cx = (...s) => s.filter(Boolean).join(" ");

function useCountUpNumber(target = 0, duration = 600) {
    const [val, setVal] = useState(0);
    const start = useRef(0);
    useEffect(() => {
        start.current = 0;
        setVal(0);
        let raf = 0;
        const tick = (ts) => {
            if (!start.current) start.current = ts;
            const p = Math.min(1, (ts - start.current) / duration);
            setVal(Math.round(target * p));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);
    return val;
}

const formatNumber = (n) => Number(n || 0).toLocaleString();
const formatKg = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? `${Number(n).toLocaleString()} กก.` : "-");

/* ---------------------------- Reusable UI bits ---------------------------- */
const Pill = ({tone = "neutral", children}) => {
    const tones = {
        neutral: "bg-black/5 text-charcoal/80 border-black/10",
        good: "bg-emerald-50 text-emerald-700 border-emerald-200",
        warn: "bg-amber-50 text-amber-800 border-amber-200",
        danger: "bg-rose-50 text-rose-700 border-rose-200",
        mint: "bg-mint/15 text-avocado border-mint/30",
    };
    return <span
        className={cx("inline-flex items-center px-2 py-0.5 rounded-lg text-xs border", tones[tone])}>{children}</span>;
};

const Section = ({title, subtitle, right, children}) => (
    <Card className="p-4">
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

/** ProgressDonut – CSS conic-gradient ring */
const ProgressDonut = ({value = 0, size = 140, ring = 12, color = "#54BE8C", bg = "#E5E7EB", label = ""}) => {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    const style = {
        width: size,
        height: size,
        borderRadius: "9999px",
        background: `conic-gradient(${color} ${pct * 3.6}deg, ${bg} 0)`,
        display: "grid",
        placeItems: "center"
    };
    return (
        <div className="relative" aria-label={`${label ? label + " " : ""}${pct}%`}>
            <div style={style}/>
            <div className="absolute inset-0 m-auto bg-white rounded-full grid place-items-center"
                 style={{width: size - ring * 2, height: size - ring * 2}}>
                <div className="text-[12px] text-charcoal/60">{label}</div>
                <div className="text-3xl font-extrabold text-avocado">{pct}%</div>
            </div>
        </div>
    );
};

/* ---------------------------- Main component ---------------------------- */
export default function FarmerDashboardV2() {
    const {
        user,
        provinces,
        setProfileModal,
        // data selectors / actions from AppContext
        listFieldsByFarmer,
        listJobsByFarmer,
        listCompletedJobsForFarmer,
        getNextPickupForFarmer,
        getFieldById,
        getJobByField,
        getUserById,
        getBuyerRatingStats,
        getFarmerRatingStats,
        listOffers,
        addField,
        removeField,
        confirmOffer,
        rejectOffer,
        findOrCreateChat,
        openChatWith,
        updateField,
        farmerConfirmPickup,
        rateBuyer,
        JOB_STATUS,
        setRatingModal,
        submitVerification,
        updateVerification,
        banks,
        filePolicies,
        validateUpload,
        displayName,
    } = useApp();

    const navigate = useNavigate();
    const [carbonInfoOpen, setCarbonInfoOpen] = useState(false);

    /* Data slices */
    const fields = listFieldsByFarmer(user.id);
    const myCompletedJobs = useMemo(
        () => listJobsByFarmer(user.id, {status: JOB_STATUS.COMPLETED}),
        [listJobsByFarmer, user.id, JOB_STATUS]
    );
    const totalIncome = useMemo(() => myCompletedJobs.reduce((sum, j) => sum + (j.price || 0), 0), [myCompletedJobs]);

    const ratingStats = useMemo(() => getFarmerRatingStats(user.id), [getFarmerRatingStats, user.id]);

    const nextPickup = useMemo(
        () => getNextPickupForFarmer(user.id),
        [getNextPickupForFarmer, user.id]
    );

    /* KPI animation */
    const kpiFields = useCountUpNumber(fields.length);
    const kpiJobs = useCountUpNumber(myCompletedJobs.length);
    const kpiIncome = useCountUpNumber(totalIncome);

    /* --- Carbon totals across completed jobs (KPI card) --- */
    const carbonTotals = useMemo(() => {
        let credits = 0, valueTHB = 0;
        for (const j of myCompletedJobs) {
            const c = j.carbon || {};
            const total = Number((c && (c.totalCredits ?? c.totalCreditsGenerated)) ?? c?.results?.totalCreditsGenerated ?? 0);
            const farmer = Number(c?.allocation?.farmer ?? (total > 0 ? Math.max(total - Number(c?.allocation?.buyer ?? 0), 0) : 0));
            const fin = c?.financials || {};
            let unit = Number(c?.pricePerTCO2eTHB ?? fin?.unitPriceTHB ?? fin?.pricePerTCO2eTHB ?? 0);
            if (!unit && total > 0 && Number.isFinite(fin?.grossRevenue)) unit = Number(fin.grossRevenue) / total;
            credits += farmer;
            if (unit && farmer) valueTHB += farmer * unit;
        }
        return {credits, valueTHB};
    }, [myCompletedJobs]);

    const fmtCreditsShort = (x) => Number(x || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " tCO₂e";
    const fmtTHB2 = (x) => Number(x || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " บาท";

    /* Filters */
    const [filterStatus, setFilterStatus] = useState("CURRENT"); // CURRENT | IN_PROGRESS | COMPLETED
    const [sortKey, setSortKey] = useState("RECENT"); // RECENT | NAME_ASC

    const jobByField = useCallback((fid) => getJobByField(fid), [getJobByField]);

    const filteredFields = useMemo(() => {
        const keep = fields.filter((f) => {
            const j = jobByField(f.id);
            if (filterStatus === "COMPLETED") return f.status === "COMPLETED" || j?.status === JOB_STATUS.COMPLETED;
            if (filterStatus === "IN_PROGRESS") return j && [JOB_STATUS.WAIT_PICKUP_PROPOSAL, JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED].includes(j.status);
            if (filterStatus === "CURRENT") return !(f.status === "COMPLETED" || j?.status === JOB_STATUS.COMPLETED);
            return true;
        });
        if (sortKey === "NAME_ASC") keep.sort((a, b) => (a.name || "").localeCompare(b.name || "", "th-TH"));
        else keep.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        return keep;
    }, [fields, filterStatus, sortKey, JOB_STATUS, jobByField]);

    // --- Scroll sizing for fields list (show scrollbar when > 4) ---
    const fieldsListRef = useRef(null);
    const [fieldsListMaxH, setFieldsListMaxH] = useState(null);

    const recomputeFieldsListMaxH = useCallback(() => {
        const el = fieldsListRef.current;
        if (!el) return;
        if (filteredFields.length <= 4) {
            setFieldsListMaxH(null);
            return;
        }
        const cs = getComputedStyle(el);
        const rowGap = parseFloat(cs.rowGap || "0") || 0;
        const items = Array.from(el.children).slice(0, 4);
        if (!items.length) {
            setFieldsListMaxH(null);
            return;
        }
        let h = 0;
        items.forEach((c, i) => {
            h += c.getBoundingClientRect().height;
            if (i < items.length - 1) h += rowGap;
        });
        setFieldsListMaxH(Math.ceil(h));
    }, [filteredFields]);

    useLayoutEffect(() => {
        recomputeFieldsListMaxH();
        const onR = () => recomputeFieldsListMaxH();
        window.addEventListener("resize", onR);
        return () => window.removeEventListener("resize", onR);
    }, [recomputeFieldsListMaxH]);

    /* Completed jobs ordering (desc) for selector */
    const completedOrdered = useMemo(
        () => listCompletedJobsForFarmer(user.id, {order: "desc"}),
        [listCompletedJobsForFarmer, user.id]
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

    const selectedCompleted = useMemo(() => {
        if (!completedOrdered.length) return null;
        return completedOrdered.find((j) => j.id === selectedCompletedId) || completedOrdered[0] || null;
    }, [completedOrdered, selectedCompletedId]);

    // ---- Carbon summary for pie chart (farmer vs buyer) ----
    const carbon = selectedCompleted?.carbon || null;
    const totalCredits = Number((carbon && (carbon.totalCredits ?? carbon.totalCreditsGenerated)) ?? carbon?.results?.totalCreditsGenerated ?? 0);
    const farmerCredits = Number(carbon?.allocation?.farmer ?? 0);
    const buyerCredits = Number(carbon?.allocation?.buyer ?? (totalCredits > 0 ? Math.max(totalCredits - farmerCredits, 0) : 0));
    const farmerPct = totalCredits > 0 ? (farmerCredits / totalCredits) * 100 : 0;

    const dryWeightTons = Number(carbon?.dryWeightTons ?? 0);
    const ch4kg = Number(carbon?.componentsKgCO2e?.CH4 ?? 0);
    const n2okg = Number(carbon?.componentsKgCO2e?.N2O ?? 0);
    const fin = carbon?.financials || null;

    const fmtTCO2e = (x) => `${Number(x || 0).toLocaleString(undefined, {
        minimumFractionDigits: 4,
        maximumFractionDigits: 4
    })} tCO₂e`;
    const fmtTHB = (x) => `${Number(x || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })} บาท`;
    const fmtTons = (x) => `${Number(x || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })} ตันแห้ง`;

    const carbonRatePct = useMemo(() => {
        const r = Number(selectedCompleted?.carbonSaleRate);
        return Number.isFinite(r) && r >= 0 && r <= 1 ? Math.round(r * 100) : 0;
    }, [selectedCompleted]);

    const fieldOf = useCallback((job) => (getFieldById(job?.fieldId) || {}), [getFieldById]);

    /* KYC */
    const [verifyOpen, setVerifyOpen] = useState(false);
    const [verifyError, setVerifyError] = useState("");
    const verifyStatus = user?.verified ?? "unverified";

    const [kycForm, setKycForm] = useState({
        idNumber: "", bankName: "", bankNumber: "", address: "",
        idCardFile: null, selfieFile: null, landDocFile: null,
    });

    const handleFileChange = useCallback(
        (e, key) => {
            const f = e.target.files?.[0] || null;
            if (!f) {
                setKycForm((prev) => ({...prev, [`${key}File`]: null}));
                return;
            }
            const res = typeof validateUpload === "function" ? validateUpload(f, key) : {ok: true};
            if (!res.ok) {
                setVerifyError(res.reason || "ไฟล์ไม่ผ่านเงื่อนไขที่กำหนด");
                e.target.value = "";
                setKycForm((prev) => ({...prev, [`${key}File`]: null}));
                return;
            }
            setVerifyError("");
            setKycForm((prev) => ({...prev, [`${key}File`]: f}));
        },
        [validateUpload]
    );

    /* Add / Edit / Delete field */
    const [form, setForm] = useState({name: "", materialType: "", materialForm: "", weightKg: ""});
    const isAddValid = !!form.materialType && !!form.materialForm && /^\d+$/.test(form.weightKg) && Number(form.weightKg) > 0;

    const [editOpen, setEditOpen] = useState(false);
    const [editTarget, setEditTarget] = useState(null);
    const [editError, setEditError] = useState("");

    const startEdit = (f) => {
        setEditError("");
        setEditTarget({
            id: f.id,
            materialType: f.materialType || "",
            materialForm: f.materialForm || "",
            weightKg: String(f.weightKg || ""),
            area: String(f.area ?? ""),
            crop: f.crop || "",
            province: f.province || "",
        });
        setEditOpen(true);
    };

    const [confirmDelete, setConfirmDelete] = useState({open: false, field: null, text: ""});
    const canDelete = confirmDelete.text.trim() === "ลบ";

    const sanitizeInt = (v) => (v || "").replace(/\D/g, "");
    const isLockedByJob = useCallback(
        (fid) => {
            const j = jobByField(fid);
            if (!j) return false;
            return [JOB_STATUS.WAIT_PICKUP_PROPOSAL, JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED, JOB_STATUS.COMPLETED].includes(j.status);
        },
        [JOB_STATUS, jobByField]
    );

    /* ---------------------------- Render ---------------------------- */
    return (
        <DashboardLayout title="">
            {/* Sticky verification CTA */}
            {verifyStatus !== "verified" && (
                <div className="sticky top-0 z-40 -mx-3 md:-mx-6 px-3 md:px-6 pt-3 bg-gradient-to-r from-rose-100 via-white to-rose-100 backdrop-blur border-b border-rose-200">
                    <div className="flex items-start md:items-center gap-3 py-3">
                        <div className="min-w-0">
                            <div className="font-semibold text-rose-800">ยืนยันตัวตนเพื่อใช้งานได้เต็มรูปแบบ</div>
                            <div className="text-sm text-charcoal/70">เพิ่มความน่าเชื่อถือ • ดู/ซื้อได้มากขึ้น • โอนเงินไว</div>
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
                    <img src={user.avatar} alt=""
                         className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow"/>
                    <div className="min-w-0">
                        <div className="text-xs text-charcoal/60">{new Date().toLocaleDateString("th-TH")}</div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="text-lg font-semibold truncate">{user.name || "เกษตรกร"}</div>
                            <Pill
                                tone={verifyStatus === "verified" ? "mint" : verifyStatus === "pending" ? "warn" : "neutral"}>
                                {verifyStatus === "verified" ? "ยืนยันแล้ว" : verifyStatus === "pending" ? "กำลังตรวจสอบ" : "ยังไม่ยืนยัน"}
                            </Pill>
                            {ratingStats.count > 0 && (
                                <StarRating value={Number(ratingStats.avg) || 0} count={ratingStats.count} size="sm"/>)}
                        </div>
                        <div className="text-sm text-charcoal/70 mt-0.5 truncate">
                            จังหวัด: {user?.province || "-"} อำเภอ: {user?.district || "-"}
                        </div>
                    </div>
                    <div className="ml-auto flex gap-2">
                        <button className="btn-secondary px-3 py-2 text-sm"
                                onClick={() => setProfileModal(true)}>โปรไฟล์
                        </button>
                        <button className="btn-primary px-3 py-2 text-sm"
                                onClick={() => navigate("/carbon-credits")}>คาร์บอนเครดิต
                        </button>
                    </div>
                </div>
            </Card>

            {/* KPIs */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Stat label="แปลงทั้งหมด" value={`${formatNumber(kpiFields)} แปลง`}/>
                <Stat label="งานเสร็จ" value={`${formatNumber(kpiJobs)} งาน`}/>
                <Stat label="รายได้รวม" value={`${formatNumber(kpiIncome)} บาท`}/>
                <Stat
                    label="คาร์บอนเครดิตรวม"
                    value={fmtCreditsShort(carbonTotals.credits)}
                    onInfo={() => setCarbonInfoOpen(true)}
                    hint={"แตะ i เพื่อดูความหมาย"}
                />
            </div>

            {/* Carbon summary + Next pickup */}
            <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7">
                    <Section
                        title="สรุปคาร์บอนเครดิต"
                        subtitle="งานล่าสุดที่เสร็จสิ้น"
                        right={completedOrdered.length > 0 ? (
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
                                    return <option key={j.id} value={j.id}>{label}</option>;
                                })}
                            </select>
                        ) : null}
                    >
                        {selectedCompleted ? (() => {
                            const carbon = selectedCompleted?.carbon || null;
                            const totalCredits = Number((carbon && (carbon.totalCredits ?? carbon.totalCreditsGenerated)) ?? carbon?.results?.totalCreditsGenerated ?? 0);
                            const farmerCredits = Number(carbon?.allocation?.farmer ?? 0);
                            const farmerPct = totalCredits > 0 ? (farmerCredits / totalCredits) * 100 : 0;
                            const dryWeightTons = Number(carbon?.dryWeightTons ?? 0);
                            const ch4kg = Number(carbon?.componentsKgCO2e?.CH4 ?? 0);
                            const n2okg = Number(carbon?.componentsKgCO2e?.N2O ?? 0);
                            const fmtTCO2e = (x) => `${Number(x || 0).toLocaleString(undefined, {
                                minimumFractionDigits: 4,
                                maximumFractionDigits: 4
                            })} tCO₂e`;
                            const fmtTons = (x) => `${Number(x || 0).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })} ตันแห้ง`;

                            return carbon && totalCredits > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-center justify-center">
                                        <ProgressDonut value={farmerPct} label="ส่วนของเกษตรกร"/>
                                    </div>
                                    <div className="grid gap-2 content-center text-sm">
                                        <div><span
                                            className="text-charcoal/60">ประเภท:</span> {fieldOf(selectedCompleted).materialType || "ไม่ระบุ"}
                                        </div>
                                        <div><span
                                            className="text-charcoal/60">รูปแบบ:</span> {fieldOf(selectedCompleted).materialForm || "ไม่ระบุ"}
                                        </div>
                                        <div>
                                            <span
                                                className="text-charcoal/60">น้ำหนักสด:</span> {formatKg(fieldOf(selectedCompleted).weightKg)}
                                            {dryWeightTons ? <span
                                                className="text-charcoal/60"> • แห้ง: {fmtTons(dryWeightTons)}</span> : null}
                                        </div>
                                        <hr className="my-1 border-black/10"/>
                                        <div className="rounded-lg bg-mint/10 px-2 py-1">
                                            <div className="text-charcoal/60 text-[12px]">ของเกษตรกร</div>
                                            <div
                                                className="font-medium text-avocado">{fmtTCO2e(farmerCredits)} ({farmerPct.toFixed(1)}%)
                                            </div>
                                        </div>
                                        {(ch4kg || n2okg) ? (
                                            <div className="text-[12px] text-charcoal/60">
                                                CH₄: {(ch4kg / 1000).toFixed(3)} tCO₂e •
                                                N₂O: {(n2okg / 1000).toFixed(3)} tCO₂e
                                            </div>
                                        ) : null}
                                        <div className="text-[12px] text-charcoal/60">* ข้อมูลนี้จากการคำนวณ T-VER
                                            ใน <code>job.carbon</code></div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-charcoal/70">
                                    งานนี้ยังไม่มีผลคำนวณคาร์บอนเครดิต หรือเครดิตรวมเป็น 0 —
                                    เมื่อระบบปิดงานพร้อมข้อมูลครบถ้วน จะสรุปให้ที่นี่
                                </div>
                            );
                        })() : (
                            <div className="text-charcoal/70">ยังไม่มีข้อมูลคาร์บอนเครดิต —
                                เมื่อมีงานเสร็จจะสรุปให้ที่นี่</div>
                        )}
                    </Section>
                </div>

                <div className="md:col-span-5">
                    <Section
                        title="กำหนดการรับชีวมวล"
                        subtitle="งานถัดไป"
                        right={nextPickup && <Pill
                            tone={nextPickup.pickup?.confirmedByFarmer ? "mint" : "warn"}>{nextPickup.pickup?.confirmedByFarmer ? "ยืนยันแล้ว" : "รอยืนยัน"}</Pill>}
                    >
                        {nextPickup ? (
                            <div className="text-sm grid gap-2">
                                <div><span
                                    className="text-charcoal/60">วันเวลา:</span> {new Date(nextPickup.pickup.when).toLocaleString("th-TH")}
                                </div>
                                <div><span
                                    className="text-charcoal/60">ผู้รับซื้อ:</span> {displayName(nextPickup?.buyerId, "-")}
                                </div>
                                {!nextPickup.pickup?.confirmedByFarmer && (
                                    <button className="btn-primary px-3 py-2 w-fit"
                                            onClick={() => farmerConfirmPickup({jobId: nextPickup.id})}>
                                        ยืนยันนัดรับ
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="text-charcoal/70 text-sm">ยังไม่มีนัดหมาย</div>
                        )}
                    </Section>
                </div>
            </div>

            {/* Fields + Offers */}
            <Section
                title="แปลงของฉัน"
                subtitle={`รวม ${filteredFields.length} แปลง`}
                right={
                    <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-xl border border-black/10 p-0.5 bg-white" role="tablist"
                             aria-label="ตัวกรองสถานะแปลง">
                            {[
                                {key: "CURRENT", label: "ปัจจุบัน"},
                                {key: "IN_PROGRESS", label: "กำลังทำ"},
                                {key: "COMPLETED", label: "เสร็จแล้ว"},
                            ].map((b) => (
                                <button
                                    key={b.key}
                                    onClick={() => setFilterStatus(b.key)}
                                    role="tab"
                                    aria-selected={filterStatus === b.key}
                                    className={cx("px-3 py-1.5 text-sm rounded-lg transition", filterStatus === b.key ? "bg-mint/15 text-avocado font-medium" : "text-charcoal/70 hover:bg-black/5")}
                                >
                                    {b.label}
                                </button>
                            ))}
                        </div>
                        <select
                            value={sortKey}
                            onChange={(e) => setSortKey(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-black/10 bg-white text-sm hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                            aria-label="เรียงลำดับ"
                        >
                            <option value="RECENT">ล่าสุดก่อน</option>
                            <option value="NAME_ASC">ก-ฮ</option>
                        </select>
                    </div>
                }
            >
                {filteredFields.length === 0 ? (
                    <div className="text-charcoal/70 text-sm">ยังไม่มีแปลง — เพิ่มแปลงใหม่ด้านล่าง</div>
                ) : (
                    <div
                        ref={fieldsListRef}
                        className={cx("grid gap-3 overflow-x-hidden overscroll-contain", filteredFields.length > 4 && "overflow-y-auto pr-1")}
                        style={filteredFields.length > 4 && fieldsListMaxH ? {
                            maxHeight: fieldsListMaxH,
                            scrollbarGutter: "stable"
                        } : undefined}
                        aria-label="รายการแปลงของฉัน"
                    >
                        {filteredFields.map((f) => {
                            const j = jobByField(f.id);
                            const locked = isLockedByJob(f.id) || f.status === "COMPLETED" || f.status === "LOCKED";
                            const stepMap = {
                                OFFERED: "เสนอราคา",
                                WAIT_PICKUP_PROPOSAL: "รอนัดวัน",
                                WAIT_FARMER_CONFIRM: "รอยืนยัน",
                                SCHEDULED: "นัดรับแล้ว",
                                COMPLETED: "เสร็จสิ้น"
                            };
                            return (
                                <Card key={f.id} className="p-3 bg-white/80 border-black/10">
                                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-medium">เกษตรกร: {user?.name || "-"}</div>
                                            <div
                                                className="mt-1 flex flex-wrap items-center gap-2 text-sm text-charcoal/70">
                                                {f.materialType && <Pill tone="neutral">ประเภท: {f.materialType}</Pill>}
                                                {f.materialForm && <Pill tone="neutral">รูปแบบ: {f.materialForm}</Pill>}
                                                {f.weightKg &&
                                                    <Pill tone="neutral">น้ำหนัก: {formatKg(f.weightKg)}</Pill>}
                                                {!f.materialType && f.area != null &&
                                                    <Pill tone="neutral">พื้นที่ {f.area} ไร่</Pill>}
                                                {!f.materialForm && f.crop &&
                                                    <Pill tone="neutral">ชีวมวล {f.crop} ตัน</Pill>}
                                            </div>
                                            <div className="mt-2 text-sm">
                                                {j ? (
                                                    <div className="inline-flex items-center gap-2">
                                                        <span className="text-charcoal/60">สถานะ:</span>
                                                        <Pill
                                                            tone={j.status === JOB_STATUS.COMPLETED ? "mint" : "neutral"}>{stepMap[j.status] || "-"}</Pill>
                                                    </div>
                                                ) : (
                                                    <span
                                                        className="text-charcoal/60 text-[12px]">เพิ่มข้อมูลแปลงเพื่อรับข้อเสนอ</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 self-start">
                                            <button
                                                disabled={locked}
                                                className={cx("px-3 py-2 text-sm rounded-xl border transition", locked ? "border-gray-300 text-gray-400 cursor-not-allowed opacity-50" : "border-black/10 text-charcoal hover:bg-black/5")}
                                                title={locked ? "แก้ไขไม่ได้" : "แก้ไขแปลงนี้"}
                                                onClick={() => !locked && startEdit(f)}
                                            >
                                                แก้ไข
                                            </button>
                                            <button
                                                disabled={locked}
                                                className={cx("px-3 py-2 text-sm rounded-xl border transition", locked ? "border-gray-300 text-gray-400 cursor-not-allowed opacity-50" : "border-rose-300 text-rose-600 hover:bg-rose-50")}
                                                title={locked ? "ลบไม่ได้" : "ลบแปลงนี้"}
                                                onClick={() => !locked && setConfirmDelete({
                                                    open: true,
                                                    field: f,
                                                    text: ""
                                                })}
                                            >
                                                ลบ
                                            </button>
                                        </div>
                                    </div>

                                    {/* Offers inline */}
                                    {!j && f.status === "OFFERED" && (
                                        <div className="mt-3 border rounded-lg p-3 bg-white">
                                            <div className="font-medium mb-2">ข้อเสนอทั้งหมด</div>
                                            <div className="space-y-2">
                                                {(listOffers(f.id) || [])
                                                    .slice()
                                                    .sort((a, b) => b.ts - a.ts)
                                                    .map((o) => {
                                                        const buyer = getUserById(o.buyerId);
                                                        const {count, avg} = getBuyerRatingStats(buyer.id);
                                                        return (
                                                            <div key={o.id}
                                                                 className="grid grid-cols-1 md:grid-cols-[1fr,auto,auto] items-center gap-2 md:gap-4 border rounded-md p-2">
                                                                <div className="min-w-0">
                                                                    <div
                                                                        className="font-medium truncate">{buyer?.name || "-"}</div>
                                                                    <div className="text-[12px] text-charcoal/70">
                                                                        {count > 0 ?
                                                                            <StarRating value={avg} count={count}
                                                                                        size="xs"/> : "ยังไม่มีคะแนน"}
                                                                    </div>
                                                                </div>
                                                                <div
                                                                    className="text-right font-semibold text-avocado">{o.price.toLocaleString()} บาท
                                                                </div>
                                                                <div className="flex gap-2 justify-end">
                                                                    <button
                                                                        className="btn-secondary px-3 py-1.5 text-sm"
                                                                        onClick={() => {
                                                                            findOrCreateChat(buyer.id);
                                                                            openChatWith(buyer.id);
                                                                        }}
                                                                    >
                                                                        คุย
                                                                    </button>
                                                                    <button className="btn-primary px-3 py-1.5 text-sm"
                                                                            onClick={() => confirmOffer(f.id, o.id)}>
                                                                        ยืนยัน
                                                                    </button>
                                                                    <button className="btn-danger px-3 py-1.5 text-sm"
                                                                            onClick={() => rejectOffer(o.id)}>
                                                                        ยกเลิก
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Completed rating action */}
                                    {j?.status === JOB_STATUS.COMPLETED && (
                                        <div className="mt-2">
                                            {j.rating && j.rating.farmerToBuyer != null ? (
                                                <div className="flex items-center gap-2 text-xs">
                                                    <span className="muted">ให้คะแนนแล้ว:</span>
                                                    <StarRating value={Number(j.rating.farmerToBuyer) || 0} size="sm"/>
                                                </div>
                                            ) : (
                                                <button
                                                    className="btn-primary px-3 py-2 text-sm"
                                                    onClick={() =>
                                                        setRatingModal({
                                                            title: "ให้คะแนนผู้รับซื้อ",
                                                            subtitle: "เลือกจำนวนดาว",
                                                            initialScore: 5,
                                                            onSave: (score) => rateBuyer({jobId: j.id, score}),
                                                        })
                                                    }
                                                >
                                                    ให้คะแนน
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </Card>
                            );
                        })}
                    </div>
                )}

                {/* Add Field */}
                <div className="mt-4">
                    <form onSubmit={(e) => e.preventDefault()}
                          className="mx-auto w-full max-w-3xl grid gap-2 md:grid-cols-4">
                        <select
                            className="px-3 py-2 rounded-xl border border-black/10 bg-white text-sm hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                            value={form.materialType}
                            onChange={(e) => setForm((s) => ({...s, materialType: e.target.value}))}
                            aria-label="เลือกประเภท (สด/แห้ง)"
                        >
                            <option value="">เลือกประเภท</option>
                            <option value="สด">สด</option>
                            <option value="แห้ง">แห้ง</option>
                        </select>

                        <select
                            className="px-3 py-2 rounded-xl border border-black/10 bg-white text-sm hover:border-mint/60 focus:ring-2 focus:ring-mint/50 transition"
                            value={form.materialForm}
                            onChange={(e) => setForm((s) => ({...s, materialForm: e.target.value}))}
                            aria-label="เลือกรูปแบบ (อัดก้อน/เต็มต้น)"
                        >
                            <option value="">เลือกรูปแบบ</option>
                            <option value="อัดก้อน">อัดก้อน</option>
                            <option value="เต็มต้น">เต็มต้น</option>
                        </select>

                        <div className="relative">
                            <input
                                className={cx(
                                    "px-3 py-2 rounded-xl border border-black/10 bg-white text-sm w-full pr-14",
                                    (!/^\d+$/.test(form.weightKg) || Number(form.weightKg) <= 0) && form.weightKg
                                        ? "border-rose-300 ring-2 ring-rose-100"
                                        : "hover:border-mint/60 focus:ring-2 focus:ring-mint/50"
                                )}
                                placeholder="น้ำหนัก"
                                inputMode="numeric"
                                value={form.weightKg}
                                onChange={(e) => setForm((s) => ({
                                    ...s,
                                    weightKg: (e.target.value || "").replace(/\D/g, "")
                                }))}
                                aria-label="น้ำหนัก (กิโลกรัม)"
                            />
                            <span
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-black/60">กก.</span>
                        </div>

                        <button
                            type="button"
                            className={cx("btn-primary btn-lg w-full md:w-auto", !isAddValid && "opacity-50 cursor-not-allowed")}
                            disabled={!isAddValid}
                            onClick={() => {
                                const autoName = form.name?.trim() || `แปลง-${form.materialType}-${form.materialForm}-${Date.now().toString().slice(-4)}`;
                                addField({
                                    farmerId: user.id,
                                    name: autoName,
                                    materialType: form.materialType,
                                    materialForm: form.materialForm,
                                    weightKg: Number(form.weightKg),
                                    area: undefined, crop: undefined, province: undefined,
                                });
                                setForm({name: "", materialType: "", materialForm: "", weightKg: ""});
                            }}
                        >
                            เพิ่มแปลงใหม่
                        </button>
                    </form>
                    <div className="text-[12px] text-charcoal/60 mt-1">ใส่เฉพาะตัวเลข หน่วยเป็นกิโลกรัม</div>
                </div>
            </Section>

            {/* Edit Field Modal */}
            <Modal open={editOpen} onClose={() => setEditOpen(false)} maxWidth="max-w-md">
                <div className="font-semibold mb-2">แก้ไขแปลง</div>
                <div className="grid gap-2">
                    <select className="px-3 py-2 rounded-xl border border-black/10"
                            value={editTarget?.materialType || ""}
                            onChange={(e) => setEditTarget((t) => ({...t, materialType: e.target.value}))}>
                        <option value="">เลือกประเภท</option>
                        <option value="สด">สด</option>
                        <option value="แห้ง">แห้ง</option>
                    </select>
                    <select className="px-3 py-2 rounded-xl border border-black/10"
                            value={editTarget?.materialForm || ""}
                            onChange={(e) => setEditTarget((t) => ({...t, materialForm: e.target.value}))}>
                        <option value="">เลือกรูปแบบ</option>
                        <option value="อัดก้อน">อัดก้อน</option>
                        <option value="เต็มต้น">เต็มต้น</option>
                    </select>
                    <input className="px-3 py-2 rounded-xl border border-black/10" placeholder="น้ำหนัก (กิโลกรัม)"
                           inputMode="numeric" value={editTarget?.weightKg || ""}
                           onChange={(e) => setEditTarget((t) => ({
                               ...t,
                               weightKg: (e.target.value || '').replace(/\D/g, '')
                           }))}/>
                    {/* legacy fields if new spec not provided */}
                    {!editTarget?.materialType && !editTarget?.materialForm && (
                        <>
                            <input className="px-3 py-2 rounded-xl border border-black/10" placeholder="พื้นที่ (ไร่)"
                                   inputMode="numeric" value={editTarget?.area || ""}
                                   onChange={(e) => setEditTarget((t) => ({
                                       ...t,
                                       area: (e.target.value || '').replace(/\D/g, '')
                                   }))}/>
                            <input className="px-3 py-2 rounded-xl border border-black/10"
                                   placeholder="พืช/ชีวมวล (ตัน)" inputMode="numeric" value={editTarget?.crop || ""}
                                   onChange={(e) => setEditTarget((t) => ({
                                       ...t,
                                       crop: (e.target.value || '').replace(/\D/g, '')
                                   }))}/>
                            <select className="px-3 py-2 rounded-xl border border-black/10"
                                    value={editTarget?.province || ""}
                                    onChange={(e) => setEditTarget((t) => ({...t, province: e.target.value}))}>
                                <option value="">เลือกจังหวัด</option>
                                {provinces().map((p) => (<option key={p} value={p}>{p}</option>))}
                            </select>
                        </>
                    )}
                </div>
                {editError && <div className="mt-3 text-rose-600 text-sm">{editError}</div>}
                <div className="mt-4 flex items-center justify-end gap-2">
                    <button className="btn-secondary px-3 py-2" onClick={() => setEditOpen(false)}>ยกเลิก</button>
                    <button
                        className="btn-primary px-3 py-2"
                        onClick={() => {
                            setEditError("");
                            const t = editTarget || {};
                            const okNew = !!t.materialType && !!t.materialForm && /^\d+$/.test(String(t.weightKg || "")) && Number(t.weightKg) > 0;
                            const okOld = /^\d+$/.test(String(t.area || "")) && Number(t.area) > 0 && /^\d+$/.test(String(t.crop || ""));
                            if (!okNew && !okOld) {
                                setEditError("กรุณากรอกข้อมูลให้ครบและถูกต้อง");
                                return;
                            }
                            try {
                                if (okNew) updateField(t.id, {
                                    materialType: t.materialType,
                                    materialForm: t.materialForm,
                                    weightKg: Number(t.weightKg),
                                    area: undefined,
                                    crop: undefined,
                                    province: undefined
                                });
                                else updateField(t.id, {
                                    area: Number(t.area),
                                    crop: String(t.crop),
                                    province: t.province
                                });
                                setEditOpen(false);
                            } catch (e) {
                                setEditError(e.message || "บันทึกไม่สำเร็จ");
                            }
                        }}
                    >
                        บันทึก
                    </button>
                </div>
            </Modal>

            {/* Confirm Delete Modal */}
            <Modal open={confirmDelete.open} onClose={() => setConfirmDelete({open: false, field: null, text: ""})}
                   maxWidth="max-w-sm">
                <div className="font-semibold mb-2">ยืนยันการลบแปลง</div>
                <p className="text-sm text-charcoal/70">พิมพ์ <b className="text-rose-600">ลบ</b> เพื่อยืนยันการลบ
                    “{confirmDelete.field?.name || "-"}”</p>
                <input
                    autoFocus value={confirmDelete.text}
                    onChange={(e) => setConfirmDelete((s) => ({...s, text: e.target.value}))}
                    placeholder="พิมพ์: ลบ"
                    className="mt-3 w-full px-3 py-2 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-mint/60"
                />
                <div className="mt-4 flex items-center justify-end gap-2">
                    <button className="btn-secondary px-3 py-2"
                            onClick={() => setConfirmDelete({open: false, field: null, text: ""})}>ยกเลิก
                    </button>
                    <button
                        className={cx("btn-danger px-3 py-2", !canDelete && "opacity-50 cursor-not-allowed")}
                        disabled={!canDelete}
                        onClick={() => {
                            if (!confirmDelete.field) return;
                            removeField(confirmDelete.field.id);
                            setConfirmDelete({open: false, field: null, text: ""});
                        }}
                    >
                        ลบแปลง
                    </button>
                </div>
            </Modal>

            <RatingModal/>

            <Modal open={verifyOpen} onClose={() => setVerifyOpen(false)} maxWidth="max-w-xl">
                <div className="font-semibold mb-2">
                    {verifyStatus === "pending" ? "อัปเดตเอกสารยืนยันตัวตน" : "ยืนยันตัวตน"}
                </div>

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
                            {banks().map((b) => (
                                <option key={b} value={b}>{b}</option>
                            ))}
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
                                    await submitVerification(kycForm);
                                } else {
                                    await updateVerification(kycForm);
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
            </Modal>

            <Modal open={carbonInfoOpen} onClose={() => setCarbonInfoOpen(false)} maxWidth="max-w-md">
                <div className="font-semibold mb-2">คาร์บอนเครดิต (tCO₂e) คืออะไร?</div>
                <div className="text-sm space-y-3">
                    <p>
                        <b>คาร์บอนเครดิต</b> = แต้มความดีจากการ “ลดควัน/ไม่เผา” แล้วพิสูจน์ได้ ✅
                    </p>

                    <ul className="list-disc pl-5 text-charcoal/80">
                        <li>🚗 <b>1 เครดิต</b> = ไม่ขับรถ ~5–8 พันกม.</li>
                        <li>🌳 <b>1 เครดิต</b> = ต้นไม้โต ~50 ต้นดูดควัน 1 ปี</li>
                    </ul>

                    <ul className="list-disc pl-5">
                        <li>💰 ขาย/ชดเชยได้ เพิ่มรายได้</li>
                        <li>🏷️ โปรไฟล์สีเขียว น่าเชื่อถือ</li>
                        <li>🌍 ลดเผา อากาศดีขึ้น</li>
                    </ul>

                    <p className="text-charcoal/80">
                        Kaset-Go: ร่วมด้วยช่วยกันรักษาโลกของเรานะคะ 🤝
                    </p>
                </div>
                <div className="mt-4 flex justify-end">
                    <button className="btn-primary px-3 py-2" onClick={() => setCarbonInfoOpen(false)}>เข้าใจแล้ว
                    </button>
                </div>
            </Modal>

        </DashboardLayout>
    );
}

/* Simple Modal (คงของเดิม) */
const Modal = React.memo(function Modal({open, onClose, children, maxWidth = "max-w-md", center = true}) {
    if (!open) return null;
    return (
        <div
            className={`fixed inset-0 z-50 ${center ? "flex items-center justify-center" : "flex items-end md:items-center md:justify-center"}`}>
            <div className="absolute inset-0 bg-black/40" onClick={onClose}/>
            <div
                className={`relative z-10 w-[92vw] ${maxWidth} rounded-2xl bg-white shadow-2xl border border-black/10 p-4`}>{children}</div>
        </div>
    );
});