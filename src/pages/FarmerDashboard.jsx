import DashboardLayout from "../components/DashboardLayout.jsx";
import Card from "../components/Card.jsx";
import {useApp} from "../context/AppContext.jsx";
import {useEffect, useMemo, useState} from "react";
import {Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip} from "recharts";
import {useNavigate} from "react-router-dom";
import RatingModal from "../components/RatingModal.jsx";

export default function FarmerDashboard() {
    const {
        user,
        db,
        provinces,
        setProfileModal,
        listFieldsByFarmer,
        addField,
        removeField,
        listOffers,
        confirmOffer,
        rejectOffer,
        findOrCreateChat,
        openChat,
        updateField,
        farmerConfirmPickup,
        rateBuyer,
        JOB_STATUS,
        setRatingModal,
        // Verification helpers from AppContext
        getVerificationStatus,
        submitVerification,
        updateVerification,
        // Bank list for dropdown
        banks,
        // Secure upload policies & validator from AppContext
        filePolicies,
        validateUpload
    } = useApp();
    const fields = listFieldsByFarmer(user.id);
    const navigate = useNavigate();

    // --- Verification (KYC) UI state ---
    const [verifyOpen, setVerifyOpen] = useState(false);
    const [verifyError, setVerifyError] = useState("");
    const verifyStatus = user?.verified ?? 'unverified';

    function VerifyPill({status}) {
        const map = {
            verified: {text: 'ยืนยันแล้ว', cls: 'bg-mint/15 text-avocado border-mint/30'},
            pending: {text: 'กำลังตรวจสอบ', cls: 'bg-yellow-100 text-yellow-800 border-yellow-200'},
            unverified: {text: 'ยังไม่ยืนยัน', cls: 'bg-black/5 text-charcoal/70 border-black/10'},
        };
        const cur = map[status] || map.unverified;
        return <span
            className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs border ${cur.cls}`}>{cur.text}</span>;
    }

    const jobByField = (fid) => db.jobs.find(j => j.fieldId === fid) || null;
    const isLockedByJob = (fid) => {
        const j = jobByField(fid);
        if (!j) return false;
        return [JOB_STATUS.WAIT_PICKUP_PROPOSAL, JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED, JOB_STATUS.COMPLETED].includes(j.status);
    };

    const [filterStatus, setFilterStatus] = useState("CURRENT"); // CURRENT | COMPLETED | IN_PROGRESS
    const [sortKey, setSortKey] = useState("RECENT"); // RECENT | NAME_ASC

    const filteredFields = useMemo(() => {
        const arr = [...fields];
        const keep = arr.filter(f => {
            const j = jobByField(f.id);
            if (filterStatus === 'COMPLETED') return (f.status === 'COMPLETED') || (j?.status === JOB_STATUS.COMPLETED);
            if (filterStatus === 'IN_PROGRESS') return j && [JOB_STATUS.WAIT_PICKUP_PROPOSAL, JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED].includes(j.status);
            if (filterStatus === 'CURRENT') return !((f.status === 'COMPLETED') || (j?.status === JOB_STATUS.COMPLETED));
            return true;
        });
        if (sortKey === 'NAME_ASC') {
            keep.sort((a, b) => (a.name || "").localeCompare(b.name || "", 'th-TH'));
        } else {
            // RECENT: try ts/updatedAt desc, fallback by id
            keep.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        }
        return keep;
    }, [fields, filterStatus, sortKey]);


    const wallet = db.carbonWallet[user.id] || 0;

    // Memoized farmer rating stats (average, count) from buyer ratings in jobs
    const ratingStats = useMemo(() => {
        const arr = (db.jobs || [])
            .filter(j => j.farmerId === user.id && j.rating && j.rating.buyerToFarmer != null)
            .map(j => Number(j.rating.buyerToFarmer) || 0);
        const count = arr.length;
        const avg = count ? arr.reduce((a, b) => a + b, 0) / count : 0;
        return {avg, count};
    }, [db.jobs, user.id]);

    // Quick stats for the profile card
    const myCompletedJobs = useMemo(() => (db.jobs || []).filter(j => j.farmerId === user.id && j.status === JOB_STATUS.COMPLETED), [db.jobs, user.id]);
    const totalIncome = useMemo(() => myCompletedJobs.reduce((sum, j) => sum + (j.price || 0), 0), [myCompletedJobs]);
    const myFieldCount = fields.length;


    const [range, setRange] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'yearly'

    function getWeekNumber(d) {
        const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        const dayNum = date.getUTCDay() || 7;
        date.setUTCDate(date.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
        return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    }

    function formatLabel(date, granularity) {
        const d = new Date(date);
        if (granularity === 'daily') return d.toLocaleDateString('th-TH', {day: '2-digit', month: 'short'});
        if (granularity === 'weekly') return `สัปดาห์ ${getWeekNumber(d)}`;
        if (granularity === 'yearly') return d.getFullYear().toString();
        return d.toLocaleDateString('th-TH', {month: 'short', year: '2-digit'}); // monthly
    }

    const chartData = useMemo(() => {
        if (!db || !user) return [];
        const myFieldIds = db.fields.filter(f => f.farmerId === user.id).map(f => f.id);
        const jobs = db.jobs.filter(
            (j) => myFieldIds.includes(j.fieldId) && j.status === JOB_STATUS.COMPLETED
        );
        const buckets = new Map();
        for (const j of jobs) {
            const ts = j.updatedAt || j.createdAt || Date.now();
            const key = formatLabel(ts, range);
            buckets.set(key, (buckets.get(key) || 0) + (j.price || 0));
        }
        return Array.from(buckets.entries()).map(([label, amount]) => ({label, amount}));
    }, [db.jobs, db.fields, user?.id, range]);

    const [form, setForm] = useState({name: "", area: "", crop: "", province: ""});
    // --- Input sanitization helpers ---
    const sanitizeFieldName = (v) => (v || "").replace(/[^0-9A-Za-zก-๙\s]/g, "").slice(0, 80);
    const sanitizeInt = (v) => (v || "").replace(/\D/g, "");
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirmField, setConfirmField] = useState(null); // { id, name }
    const [confirmText, setConfirmText] = useState("");
    const canDelete = confirmText.trim() === "ลบ";

    const [confirmAddOpen, setConfirmAddOpen] = useState(false);
    const [addError, setAddError] = useState("");
    const isValid = (
        !!form.name.trim() &&
        !!form.province.trim() &&
        /^[0-9A-Za-zก-๙\s]+$/.test(form.name) &&
        /^\d+$/.test(form.area) && Number(form.area) > 0 &&
        /^\d+$/.test(form.crop) && Number(form.crop) >= 0
    );
    const [editOpen, setEditOpen] = useState(false);
    const [editTarget, setEditTarget] = useState(null); // { id, name, area, crop, province }
    const [editError, setEditError] = useState("");

    // Animation state for confirm add modal
    const [addAnim, setAddAnim] = useState(false);
    useEffect(() => {
        if (confirmAddOpen) {
            // ensure transition runs on mount
            requestAnimationFrame(() => setAddAnim(true));
        } else {
            setAddAnim(false);
        }
    }, [confirmAddOpen]);

    const [kycForm, setKycForm] = useState({
        idNumber: '',
        bankName: '',
        bankNumber: '',
        address: '',
        idCardFile: null,
        selfieFile: null,
        landDocFile: null,
    });

    // --- Secure file input helper (uses central policies from AppContext) ---
    function handleFileChange(e, key) { // key: 'idCard' | 'selfie' | 'landDoc'
        const f = e.target.files?.[0] || null;
        if (!f) {
            setKycForm(prev => ({...prev, [`${key}File`]: null}));
            return;
        }
        // Validate against central policy (defense-in-depth)
        const res = typeof validateUpload === 'function' ? validateUpload(f, key) : {ok: true};
        if (!res.ok) {
            setVerifyError(res.reason || "ไฟล์ไม่ผ่านเงื่อนไขที่กำหนด");
            // reset input to avoid keeping invalid file
            e.target.value = "";
            setKycForm(prev => ({...prev, [`${key}File`]: null}));
            return;
        }
        setVerifyError("");
        setKycForm(prev => ({...prev, [`${key}File`]: f}));
    }

    function onAdd(e) {
        e.preventDefault();
        addField({farmerId: user.id, ...form});
        setForm({name: "", area: "", crop: "", province: ""});
    }

    function Stepper({status}) {
        const steps = ["OFFERED", "WAIT_PICKUP_PROPOSAL", "WAIT_FARMER_CONFIRM", "SCHEDULED", "COMPLETED"];
        const labels = {
            OFFERED: "เสนอราคา",
            WAIT_PICKUP_PROPOSAL: "รอนัดวัน",
            WAIT_FARMER_CONFIRM: "รอยืนยัน",
            SCHEDULED: "นัดรับแล้ว",
            COMPLETED: "เสร็จสิ้น"
        };
        if (!status) {
            return (
                <div className="text-[11px] md:text-xs text-charcoal/60">เพิ่มแปลง</div>
            );
        }
        const idx = steps.indexOf(status);
        return (
            <div className="flex items-center gap-1 text-[11px] md:text-xs">
                {steps.map((s, i) => (
                    <div key={s} className="flex items-center">
              <span className={i <= idx ? "text-mint font-medium" : "text-charcoal/60"}>
                {labels[s]}
              </span>
                        {i < steps.length - 1 && (
                            <div
                                className={`ml-1 w-8 md:w-10 border-t ${i < idx ? "border-mint/60" : "border-black/20"}`}/>
                        )}
                    </div>
                ))}
            </div>
        );
    }

    function Offers({field}) {
        const offers = listOffers(field.id).sort((a, b) => b.ts - a.ts);
        if (!offers.length) return null;
        return (
            <div className="mt-3 border rounded-xl2 p-3">
                <div className="heading mb-2">ข้อเสนอทั้งหมด</div>
                <div className="space-y-2">
                    {offers.map(o => {
                        const buyer = db.users.find(u => u.id === o.buyerId);
                        return (
                            <div key={o.id} className="border rounded-lg p-3">
                                <div className="grid grid-cols-[1fr,auto,auto] items-center gap-3">
                                    {/* Left: buyer info */}
                                    <div className="flex items-center gap-3">
                                        <img src={buyer.avatar} className="h-8 w-8 rounded-full"/>
                                        <div className="flex flex-col">
                                            <div className="flex items-center gap-2 text-sm">
                                                <span className="font-medium">{buyer.name}</span>
                                                <VerifyPill status={buyer?.verified ?? 'unverified'}/>
                                            </div>
                                            {(() => {
                                                const ratedJobs = (db.jobs || []).filter(j => j.buyerId === buyer.id && j.rating && j.rating.farmerToBuyer != null);
                                                const count = ratedJobs.length;
                                                const avg = count ? ratedJobs.reduce((a, j) => a + Number(j.rating.farmerToBuyer || 0), 0) / count : 0;
                                                return (
                                                    <div
                                                        className="mt-0.5 text-[12px] text-charcoal/70 flex items-center gap-1">
                                                        {count > 0 ? (
                                                            <>
                                                                <StarRating value={avg}/>
                                                                <span>({count} รีวิว)</span>
                                                            </>
                                                        ) : (
                                                            <span>ยังไม่มีคะแนน</span>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    </div>

                                    {/* Middle: price column */}
                                    <div className="text-right text-base font-semibold text-avocado">
                                        {o.price.toLocaleString()} บาท
                                    </div>

                                    {/* Right: actions */}
                                    <div className="flex gap-2 justify-self-end">
                                        <button className="btn-secondary px-2.5 py-1.5 text-sm" onClick={() => {
                                            findOrCreateChat(buyer.id);
                                            openChat();
                                        }}>คุยกับผู้รับซื้อ
                                        </button>
                                        <button className="btn-primary px-2.5 py-1.5 text-sm"
                                                onClick={() => confirmOffer(field.id, o.id)}>ยืนยันข้อเสนอ
                                        </button>
                                        <button className="btn-danger px-2.5 py-1.5 text-sm"
                                                onClick={() => rejectOffer(o.id)}>ยกเลิกข้อเสนอ
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <DashboardLayout title="หน้าแรก">
            {verifyStatus !== 'verified' && (
                <div
                    className="mb-4 rounded-xl2 border border-tangerine-red/30 bg-tangerine-red/10 px-4 py-3 flex items-center justify-between">
                    <div className="text-sm">
                        <span className="font-medium text-tangerine-red">ยืนยันตัวตน</span>
                        <span
                            className="ml-2 text-charcoal/70">เพื่อเพิ่มความน่าเชื่อถือและปลดล็อกสิทธิ์เต็มรูปแบบ</span>
                    </div>
                    <button
                        className="btn-primary px-3 py-1.5 text-sm"
                        onClick={() => setVerifyOpen(true)}
                    >
                        {verifyStatus === 'pending' ? 'ดู/อัปเดตเอกสาร' : 'เริ่มยืนยัน'}
                    </button>
                </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {/* โปรไฟล์ */}
                <Card className="md:col-span-3">
                    <div className="grid grid-cols-[auto,1fr,auto] items-center gap-4">
                        {/* Avatar */}
                        <img src={user.avatar} alt="avatar" className="h-14 w-14 rounded-full object-cover"/>

                        {/* Middle: name, verify, rating, chips */}
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <div className="heading truncate">สวัสดี, {user.name}</div>
                                <VerifyPill status={verifyStatus}/>
                            </div>
                            <div
                                className="text-xs text-charcoal/60 mt-0.5">{new Date().toLocaleDateString('th-TH')}</div>

                            {/* Rating */}
                            <div className="mt-1">
                                {ratingStats.count > 0 ? (
                                    <div className="flex items-center gap-2 text-xs">
                                        <StarRating value={ratingStats.avg}/>
                                        <span className="text-charcoal/60">({ratingStats.count} รีวิว)</span>
                                    </div>
                                ) : (
                                    <div className="text-xs text-charcoal/60">ยังไม่มีคะแนน</div>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col gap-2 justify-self-end">
                            <button className="btn-secondary px-2 py-1 text-xs"
                                    onClick={() => setProfileModal(true)}>แก้ไขโปรไฟล์
                            </button>
                            <button className="btn-primary px-2 py-1 text-xs"
                                    onClick={() => navigate('/carbon-credits')}>ประวัติ
                            </button>
                        </div>
                    </div>
                </Card>

                {/* กราฟรายได้ของเกษตรกร */}

                {/* กราฟรายได้ของเกษตรกร */}
                <Card className="md:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                        <div className="heading">รายได้ของเกษตรกร</div>
                        <div className="flex items-center gap-2 text-sm">
                            <select
                                className="px-2 py-1 rounded-lg border"
                                value={range}
                                onChange={e => setRange(e.target.value)}
                            >
                                <option value="daily">รายวัน</option>
                                <option value="weekly">รายสัปดาห์</option>
                                <option value="monthly">รายเดือน</option>
                                <option value="yearly">รายปี</option>
                            </select>
                        </div>
                    </div>
                    <div className="h-64">
                        {chartData.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center">
                                <div className="text-charcoal/70 mb-3">คุณยังไม่มีรายได้จากการค้าขาย</div>
                                <button
                                    className="btn-primary px-3 py-2 text-sm"
                                    onClick={() => {
                                        const el = document.getElementById('add-field-form');
                                        if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
                                    }}
                                >
                                    + เพิ่มแปลงใหม่
                                </button>
                            </div>
                        ) : (
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie dataKey="amount" data={chartData} nameKey="label" outerRadius={90} label>
                                        {chartData.map((_, idx) => (
                                            <Cell key={idx}
                                                  fill={["#54BE8C", "#3EA676", "#2F8F64", "#7AD4B0", "#97E0C3", "#1F6F4D"][idx % 6]}/>
                                        ))}
                                    </Pie>
                                    <Tooltip/>
                                    <Legend/>
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </Card>

                {/* แปลง + ขั้นตอน + ข้อเสนอ */}
                <Card className="md:col-span-5">
                    {/* Header / Toolbar */}
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                            <div className="heading">แปลงของฉัน</div>
                            <div className="mt-1 inline-flex items-center gap-2 text-sm text-charcoal/70">
                                รวมทั้งหมด <span
                                className="inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full bg-black/5 text-charcoal/80">{filteredFields.length}</span> แปลง
                            </div>
                        </div>

                        {/* Segmented filter + sort */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex rounded-xl border border-black/10 p-0.5 bg-white">
                                <button
                                    onClick={() => setFilterStatus('CURRENT')}
                                    className={`px-3 py-1.5 text-sm rounded-lg transition ${filterStatus === 'CURRENT' ? 'bg-mint/15 text-avocado font-medium' : 'text-charcoal/70 hover:bg-black/5'}`}
                                >แปลงปัจจุบัน
                                </button>
                                <button
                                    onClick={() => setFilterStatus('IN_PROGRESS')}
                                    className={`px-3 py-1.5 text-sm rounded-lg transition ${filterStatus === 'IN_PROGRESS' ? 'bg-mint/15 text-avocado font-medium' : 'text-charcoal/70 hover:bg-black/5'}`}
                                >กำลังดำเนินการ
                                </button>
                                <button
                                    onClick={() => setFilterStatus('COMPLETED')}
                                    className={`px-3 py-1.5 text-sm rounded-lg transition ${filterStatus === 'COMPLETED' ? 'bg-mint/15 text-avocado font-medium' : 'text-charcoal/70 hover:bg-black/5'}`}
                                >งานที่สำเร็จแล้ว
                                </button>
                            </div>

                            <select
                                value={sortKey}
                                onChange={(e) => setSortKey(e.target.value)}
                                className="px-3 py-2 rounded-xl border border-black/10 bg-white text-sm"
                                aria-label="เรียงลำดับ"
                            >
                                <option value="RECENT">ล่าสุดก่อน</option>
                                <option value="NAME_ASC">เรียงรายชื่อจาก ก-ฮ</option>
                            </select>
                        </div>
                    </div>

                    {/* Field list */}
                    <div className="mt-4 space-y-3">
                        {filteredFields.map(f => (
                            <Card key={f.id} className="p-3">
                                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                    {/* Left : title + meta */}
                                    <div>
                                        <div className="font-medium text-charcoal text-base">แปลง
                                            : {f.name} • {user?.name || '-'} • {f.province}</div>
                                        <div className="mt-1 flex items-center gap-2 text-sm text-charcoal/70">
                                            <span
                                                className="inline-flex items-center px-2 py-0.5 rounded-lg bg-black/5">พื้นที่ {f.area} ไร่</span>
                                            {f.crop && <span
                                                className="inline-flex items-center px-2 py-0.5 rounded-lg bg-black/5">ชีวมวล {f.crop} ตัน</span>}
                                        </div>
                                        <div className="mt-2"><Stepper
                                            status={(db.jobs.find(j => j.fieldId === f.id) || null)?.status}/></div>
                                    </div>

                                    {/* Right : actions */}
                                    <div className="flex items-center gap-2 self-start">
                                        <button
                                            disabled={isLockedByJob(f.id) || f.status === 'COMPLETED' || f.status === 'LOCKED'}
                                            className={`px-3 py-1.5 text-sm rounded-xl border ${(isLockedByJob(f.id) || f.status === 'COMPLETED' || f.status === 'LOCKED') ? 'border-gray-300 text-gray-400 cursor-not-allowed opacity-50' : 'border-black/10 text-charcoal hover:bg-black/5'}`}
                                            onClick={() => {
                                                if (isLockedByJob(f.id) || f.status === 'COMPLETED' || f.status === 'LOCKED') return;
                                                setEditError("");
                                                setEditTarget({
                                                    id: f.id,
                                                    name: f.name,
                                                    area: String(f.area ?? ''),
                                                    crop: f.crop || '',
                                                    province: f.province || ''
                                                });
                                                setEditOpen(true);
                                            }}
                                            title={isLockedByJob(f.id) || f.status === 'LOCKED' ? 'ไม่สามารถแก้ไขหลังยืนยันข้อเสนอแล้ว' : (f.status === 'COMPLETED' ? 'ไม่สามารถแก้ไขงานที่เสร็จสิ้นแล้ว' : 'แก้ไขแปลงนี้')}
                                        >แก้ไขแปลง
                                        </button>

                                        <button
                                            disabled={isLockedByJob(f.id) || f.status === 'COMPLETED' || f.status === 'LOCKED'}
                                            className={`px-3 py-1.5 text-sm rounded-xl border ${(isLockedByJob(f.id) || f.status === 'COMPLETED' || f.status === 'LOCKED') ? 'border-gray-300 text-gray-400 cursor-not-allowed opacity-50' : 'border-tangerine-red text-tangerine-red hover:bg-tangerine-red/10'}`}
                                            onClick={() => {
                                                if (isLockedByJob(f.id) || f.status === 'COMPLETED' || f.status === 'LOCKED') return;
                                                setConfirmField({id: f.id, name: f.name});
                                                setConfirmText("");
                                                setConfirmOpen(true);
                                            }}
                                            title={isLockedByJob(f.id) || f.status === 'LOCKED' ? 'ไม่สามารถลบหลังยืนยันข้อเสนอแล้ว' : (f.status === 'COMPLETED' ? 'ไม่สามารถลบงานที่เสร็จสิ้นแล้ว' : 'ลบแปลงนี้')}
                                        >ลบ
                                        </button>
                                    </div>
                                </div>

                                {/* Offers remain the same */}
                                {(() => {
                                    const j = db.jobs.find(j => j.fieldId === f.id) || null;
                                    return (
                                        <>
                                            {!j && f.status === 'OFFERED' && <Offers field={f}/>}
                                            {j?.pickup?.when && (
                                                <div
                                                    className="mt-2 text-xs text-charcoal/70">นัดรับชีวมวล: {new Date(j.pickup.when).toLocaleString('th-TH')} {j.pickup.confirmedByFarmer ? '• ยืนยันแล้ว' : '• รอการยืนยัน'}</div>
                                            )}
                                            {j?.status === JOB_STATUS.WAIT_FARMER_CONFIRM && (
                                                <div className="mt-2">
                                                    <button className="btn-primary px-2.5 py-1.5 text-sm"
                                                            onClick={() => farmerConfirmPickup({jobId: j.id})}>ยืนยันนัดรับชีวมวล
                                                    </button>
                                                </div>
                                            )}
                                            {j?.status === JOB_STATUS.COMPLETED && (
                                                <div className="mt-2">
                                                    {j.rating && j.rating.farmerToBuyer != null ? (
                                                        <div className="flex items-center gap-2 text-xs"><span
                                                            className="muted">ให้คะแนนแล้ว:</span><StarRating
                                                            value={Number(j.rating.farmerToBuyer) || 0}/></div>
                                                    ) : (
                                                        <button
                                                            className="btn-primary px-2.5 py-1.5 text-sm"
                                                            onClick={() => {
                                                                setRatingModal({
                                                                    title: 'ให้คะแนนผู้รับซื้อ',
                                                                    subtitle: 'คลิกเลือกจำนวนดาวเพื่อให้คะแนน',
                                                                    initialScore: 5,
                                                                    onSave: (score) => rateBuyer({jobId: j.id, score}),
                                                                });
                                                            }}
                                                        >ให้คะแนนผู้รับซื้อ</button>
                                                    )}
                                                </div>
                                            )}
                                        </>
                                    );
                                })()}
                            </Card>
                        ))}

                        {!fields.length && (
                            <div className="text-charcoal/70">ยังไม่มีแปลง</div>
                        )}
                    </div>

                    {/* Add Field Form - balanced center */}
                    <div className="mt-6">
                        <form id="add-field-form" onSubmit={(e) => e.preventDefault()}
                              className="mx-auto w-full max-w-3xl grid md:grid-cols-5 gap-2 items-end">
                            <div className="flex flex-col">
                                <input
                                    className="px-2.5 py-2 text-sm rounded-xl border"
                                    placeholder="ชื่อแปลง"
                                    value={form.name}
                                    onChange={e => setForm({...form, name: sanitizeFieldName(e.target.value)})}
                                />
                            </div>
                            <select className="px-2.5 py-2 text-sm rounded-xl border" value={form.province}
                                    onChange={e => setForm({...form, province: e.target.value})}>
                                <option value="">เลือกจังหวัด</option>
                                {provinces().map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                            <div className="flex flex-col">
                                <input
                                    className="px-2.5 py-2 text-sm rounded-xl border"
                                    placeholder="พื้นที่ (ไร่)"
                                    type="text"
                                    inputMode="numeric"
                                    value={form.area}
                                    onChange={e => setForm({...form, area: sanitizeInt(e.target.value)})}
                                />
                            </div>
                            <div className="flex flex-col">
                                <input
                                    className="px-2.5 py-2 text-sm rounded-xl border"
                                    placeholder="ชีวมวล (ตัน)"
                                    type="text"
                                    inputMode="numeric"
                                    value={form.crop}
                                    onChange={e => setForm({...form, crop: sanitizeInt(e.target.value)})}
                                />
                            </div>
                            <button
                                type="button"
                                className={`btn-primary w-full md:w-auto px-3 py-2 text-sm ${!isValid ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={!isValid}
                                onClick={() => setConfirmAddOpen(true)}
                            >+ เพิ่มแปลงใหม่
                            </button>
                        </form>
                    </div>
                </Card>
            </div>
            {confirmOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    {/* Backdrop */}
                    <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmOpen(false)}/>

                    {/* Modal Card */}
                    <div
                        className="relative z-10 w-[90vw] max-w-sm rounded-2xl bg-white shadow-xl border border-black/10 p-4">
                        <div className="heading mb-2">ยืนยันการลบแปลง</div>
                        <p className="text-sm text-charcoal/70">พิมพ์ <b
                            className="text-tangerine-red">ลบ</b> เพื่อยืนยันการลบแปลง “{confirmField?.name}”
                            การกระทำนี้ไม่สามารถย้อนคืนได้</p>

                        <input
                            autoFocus
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            placeholder="พิมพ์คำว่า ลบ"
                            className="mt-3 w-full px-3 py-2 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-mint/60"
                        />

                        <div className="mt-4 flex items-center justify-end gap-2">
                            <button className="btn-secondary" onClick={() => setConfirmOpen(false)}>ยกเลิก</button>
                            <button
                                className={`btn-danger ${!canDelete ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={!canDelete}
                                onClick={() => {
                                    if (!confirmField) return;
                                    removeField(confirmField.id);
                                    setConfirmOpen(false);
                                }}
                            >ลบแปลง
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {confirmAddOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    {/* Backdrop with fade-in */}
                    <div
                        className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${addAnim ? 'opacity-100' : 'opacity-0'}`}
                        onClick={() => setConfirmAddOpen(false)}
                    />
                    {/* Panel with scale/translate/opacity animation */}
                    <div
                        className={`relative z-10 w-[90vw] max-w-md rounded-2xl bg-white shadow-xl border border-black/10 p-4 transform transition-all duration-200 ease-out ${addAnim ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'}`}
                    >
                        <div className="heading mb-2">ยืนยันการเพิ่มแปลง</div>
                        <p className="text-sm text-charcoal/70">ตรวจสอบข้อมูลให้ถูกต้องก่อนบันทึก</p>
                        <div className="mt-3 grid gap-2 text-sm">
                            <div><span className="muted">ชื่อแปลง:</span> {form.name || "-"}</div>
                            <div><span className="muted">พื้นที่ (ไร่):</span> {form.area || "-"}</div>
                            <div><span className="muted">พืช/ชีวมวล:</span> {form.crop || "-"}</div>
                            <div><span className="muted">จังหวัด:</span> {form.province || "-"}</div>
                        </div>
                        {addError && <div className="mt-3 text-tangerine-red text-sm">{addError}</div>}
                        <div className="mt-4 flex items-center justify-end gap-2">
                            <button className="btn-secondary" onClick={() => setConfirmAddOpen(false)}>ยกเลิก</button>
                            <button
                                className="btn-primary"
                                onClick={() => {
                                    setAddError("");
                                    try {
                                        addField({
                                            farmerId: user.id,
                                            name: form.name,
                                            area: Number(form.area),
                                            crop: String(form.crop),
                                            province: form.province
                                        });
                                        setConfirmAddOpen(false);
                                        setForm({name: "", area: "", crop: "", province: ""});
                                    } catch (e) {
                                        setAddError(e.message || "เพิ่มแปลงไม่สำเร็จ");
                                    }
                                }}
                            >ยืนยันเพิ่ม
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {editOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setEditOpen(false)}/>
                    <div
                        className="relative z-10 w-[90vw] max-w-md rounded-2xl bg-white shadow-xl border border-black/10 p-4">
                        <div className="heading mb-2">แก้ไขแปลง</div>
                        <div className="grid gap-2">
                            <div className="flex flex-col">
                                <input
                                    className="px-3 py-2 rounded-xl border border-black/10"
                                    placeholder="ชื่อแปลง"
                                    value={editTarget?.name || ''}
                                    onChange={e => setEditTarget(t => ({
                                        ...t,
                                        name: sanitizeFieldName(e.target.value)
                                    }))}
                                />
                                <div className="text-[11px] text-charcoal/60">ชื่อแปลง: ใส่ได้เฉพาะตัวอักษร/ตัวเลข
                                    ห้ามอักขระพิเศษ
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <input
                                    className="px-3 py-2 rounded-xl border border-black/10"
                                    placeholder="พื้นที่ (ไร่)"
                                    type="text"
                                    inputMode="numeric"
                                    value={editTarget?.area || ''}
                                    onChange={e => setEditTarget(t => ({...t, area: sanitizeInt(e.target.value)}))}
                                />
                                <div className="text-[11px] text-charcoal/60">ใส่เฉพาะตัวเลข</div>
                            </div>
                            <div className="flex flex-col">
                                <input
                                    className="px-3 py-2 rounded-xl border border-black/10"
                                    placeholder="พืช/ชีวมวล"
                                    type="text"
                                    inputMode="numeric"
                                    value={editTarget?.crop || ''}
                                    onChange={e => setEditTarget(t => ({...t, crop: sanitizeInt(e.target.value)}))}
                                />
                                <div className="text-[11px] text-charcoal/60">ใส่เฉพาะตัวเลข (ตัน)</div>
                            </div>
                            <select
                                className="px-3 py-2 rounded-xl border border-black/10"
                                value={editTarget?.province || ''}
                                onChange={e => setEditTarget(t => ({...t, province: e.target.value}))}
                            >
                                <option value="">เลือกจังหวัด</option>
                                {provinces().map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        {editError && <div className="mt-3 text-tangerine-red text-sm">{editError}</div>}
                        <div className="mt-4 flex items-center justify-end gap-2">
                            <button className="btn-secondary" onClick={() => setEditOpen(false)}>ยกเลิก</button>
                            <button
                                className="btn-primary"
                                onClick={() => {
                                    setEditError('');
                                    const draft = editTarget || {};
                                    const ok = (
                                        (draft.name || '').trim() &&
                                        (draft.province || '').trim() &&
                                        /^[0-9A-Za-zก-๙\s]+$/.test(draft.name || '') &&
                                        /^\d+$/.test(String(draft.area || '')) && Number(draft.area) > 0 &&
                                        /^\d+$/.test(String(draft.crop || ''))
                                    );
                                    if (!ok) {
                                        setEditError('กรุณากรอกข้อมูลให้ครบและข้อมูลต้องถูกต้อง');
                                        return;
                                    }
                                    if (typeof updateField === 'function') {
                                        try {
                                            updateField(draft.id, {
                                                name: draft.name,
                                                area: Number(draft.area),
                                                crop: String(draft.crop),
                                                province: draft.province,
                                            });
                                            setEditOpen(false);
                                        } catch (e) {
                                            setEditError(e.message || 'บันทึกไม่สำเร็จ');
                                        }
                                    } else {
                                        setEditError('ยังไม่ได้เชื่อมฟังก์ชันแก้ไขแปลงใน AppContext');
                                    }
                                }}
                            >บันทึก
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {verifyOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setVerifyOpen(false)}/>
                    <div className="relative z-10 w-[90vw] max-w-xl">
                        <Card>
                            <div className="heading mb-2">ยืนยันตัวตน</div>
                            <div className="grid md:grid-cols-2 gap-3 text-sm">
                                <div className="col-span-2">
                                    <label className="muted">เลขบัตรประชาชน</label>
                                    <input
                                        className="mt-1 w-full px-3 py-2 rounded-xl border"
                                        placeholder="xxxxxxxxxxxxx"
                                        inputMode="numeric"
                                        pattern="\\d*"
                                        maxLength={13}
                                        value={kycForm.idNumber}
                                        onChange={e => {
                                            const v = (e.target.value || '').replace(/\D/g, '');
                                            setKycForm(f => ({...f, idNumber: v}));
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="muted">ธนาคาร</label>
                                    <select
                                        className="mt-1 w-full px-3 py-2 rounded-xl border"
                                        value={kycForm.bankName}
                                        onChange={e => setKycForm(f => ({...f, bankName: e.target.value}))}
                                    >
                                        <option value="">เลือกธนาคาร</option>
                                        {banks().map(b => <option key={b} value={b}>{b}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="muted">เลขที่บัญชี</label>
                                    <input
                                        className="mt-1 w-full px-3 py-2 rounded-xl border"
                                        placeholder="เช่น 10-12 หลัก"
                                        inputMode="numeric"
                                        pattern="\\d*"
                                        maxLength={12}
                                        value={kycForm.bankNumber}
                                        onChange={e => {
                                            const v = (e.target.value || '').replace(/\D/g, '');
                                            setKycForm(f => ({...f, bankNumber: v}));
                                        }}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="muted">ที่อยู่ (ตำบล/อำเภอ/จังหวัด)</label>
                                    <input className="mt-1 w-full px-3 py-2 rounded-xl border"
                                           placeholder="กรอกที่อยู่ของคุณ" value={kycForm.address}
                                           onChange={e => setKycForm(f => ({...f, address: e.target.value}))}/>
                                </div>
                                <div>
                                    <label className="muted">อัปโหลดรูปบัตรประชาชน</label>
                                    <input
                                        type="file"
                                        className="mt-1 block w-full text-xs"
                                        accept={(filePolicies?.idCard?.mime?.length
                                            ? filePolicies.idCard.mime.join(",")
                                            : (filePolicies?.idCard?.ext?.map(x => "." + x).join(",") || ".jpg,.jpeg,.png,.pdf"))}
                                        onChange={(e) => handleFileChange(e, "idCard")}
                                    />
                                </div>
                                <div>
                                    <label className="muted">อัปโหลดรูปเซลฟี่คู่บัตร</label>
                                    <input
                                        type="file"
                                        className="mt-1 block w-full text-xs"
                                        accept={(filePolicies?.selfie?.mime?.length
                                            ? filePolicies.selfie.mime.join(",")
                                            : (filePolicies?.selfie?.ext?.map(x => "." + x).join(",") || ".jpg,.jpeg,.png"))}
                                        onChange={(e) => handleFileChange(e, "selfie")}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="muted">เอกสารสิทธิ์ที่ดิน (ถ้ามี)</label>
                                    <input
                                        type="file"
                                        className="mt-1 block w-full text-xs"
                                        accept={(filePolicies?.landDoc?.mime?.length
                                            ? filePolicies.landDoc.mime.join(",")
                                            : (filePolicies?.landDoc?.ext?.map(x => "." + x).join(",") || ".jpg,.jpeg,.png,.pdf"))}
                                        onChange={(e) => handleFileChange(e, "landDoc")}
                                    />
                                </div>
                            </div>
                            {verifyError && <div className="mt-3 text-tangerine-red text-sm">{verifyError}</div>}
                            <div className="mt-4 flex items-center justify-end gap-2">
                                <button className="btn-secondary" onClick={() => setVerifyOpen(false)}>ยกเลิก</button>
                                <button
                                    className="btn-primary"
                                    onClick={async () => {
                                        try {
                                            setVerifyError("");
                                            if (verifyStatus === 'unverified') {
                                                await submitVerification(kycForm);
                                            } else {
                                                await updateVerification(kycForm);
                                            }
                                            setVerifyOpen(false); // user.verified will update via AppContext.setUser and trigger re-render
                                        } catch (e) {
                                            setVerifyError(e?.message || 'ไม่สามารถส่งข้อมูลได้');
                                        }
                                    }}
                                > {verifyStatus === 'unverified' ? 'ส่งตรวจสอบ' : 'บันทึกการอัปเดต'} </button>
                            </div>
                        </Card>
                    </div>
                </div>
            )}
            <RatingModal/>
        </DashboardLayout>
    );
}

function StarRating({value = 0}) {
    const full = Math.floor(value);
    const half = value - full >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return (
        <div className="flex items-center gap-0.5 text-amber-500">
            {Array.from({length: full}).map((_, i) => (<span key={"f" + i}>★</span>))}
            {half && <span>☆</span>}
            {Array.from({length: Math.max(0, empty)}).map((_, i) => (<span key={"e" + i}>☆</span>))}
            <span className="ml-1 text-[11px] text-charcoal/70">{value.toFixed(1)}</span>
        </div>
    );
}
