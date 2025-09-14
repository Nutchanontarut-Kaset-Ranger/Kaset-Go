// src/pages/CarbonCreditsPage.jsx
import React, { useMemo, useState } from "react";
import DashboardLayout from "../components/DashboardLayout.jsx";
import Card from "../components/Card.jsx";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import {
    ResponsiveContainer,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    AreaChart,
    Area,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
} from "recharts";

/** ===== UI/Locale config ===== */
const TIMEFRAMES = [
    { key: "30d", label: "30 วัน", days: 30 },
    { key: "90d", label: "90 วัน", days: 90 },
    { key: "1y", label: "1 ปี", days: 365 },
    { key: "all", label: "ทั้งหมด", days: null },
];
const COLORS = [
    "#54BE8C",
    "#6E8AFB",
    "#F59E0B",
    "#10B981",
    "#EF4444",
    "#8B5CF6",
    "#00A8A8",
    "#7C3AED",
    "#6366F1",
];
const LOCALE = "th-TH";
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

// ตั้งค่าโหมดแหล่งที่มาของรายการ "ได้รับ"
// 'farmer' = แสดงชื่อเกษตรกร (ค่าเดิมตามสเปคล่าสุด)
// 'buyer'  = แสดงชื่อผู้รับซื้อ
const EARN_SOURCE_MODE = 'buyer'; // เปลี่ยนเป็น 'buyer' หากอยากโชว์ผู้รับซื้อ

const startOfDay = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
};
const startOfWeek = (d) => {
    const x = startOfDay(d);
    const day = (x.getDay() + 6) % 7;
    x.setDate(x.getDate() - day);
    return x;
}; // Mon
const startOfMonth = (d) => {
    const x = startOfDay(d);
    x.setDate(1);
    return x;
};
const fmtDate = (d, withTime = false) =>
    new Intl.DateTimeFormat(
        LOCALE,
        withTime
            ? { dateStyle: "medium", timeStyle: "short" }
            : { day: "2-digit", month: "short", year: "numeric" }
    ).format(d);

/** ========= Helpers: deterministic & robust lookups ========= */

// ทายว่าเป็น id (อังกฤษ/ตัวเลข ติดกันยาว ๆ ไม่มีช่องว่าง และไม่ใช่อักษรไทย)
const looksLikeId = (s) =>
    typeof s === "string" && /^[A-Za-z0-9_-]{5,}$/.test(s) && !/[ก-๙]/.test(s);

// สกัด display name จาก object หลายฟิลด์ที่พบบ่อย (ใช้ได้ทั้ง buyer/user/farmer)
function displayName(obj) {
    return (
        obj?.displayName ||
        obj?.nameTH ||
        obj?.name ||
        obj?.companyName ||
        obj?.orgName ||
        obj?.title ||
        obj?.shortName ||
        null
    );
}

/**
 * สร้างดัชนีจากแหล่งข้อมูลหลายแบบ และ "อัปเดตทุกครั้ง"
 * - รวมข้อมูลจาก objects และ arrays → *ById
 * - รองรับ usersById / fieldsById เพิ่มเติมเพื่อหาชื่อเกษตรกร/เจ้าของแปลง
 */
function ensureIndexes(db) {
    if (!db) {
        return { jobsById: null, buyersById: null, usersById: null, fieldsById: null };
    }

    // ----- jobsById -----
    const jobsById = { ...(db.jobsById || {}) };
    const jobKeyOf = (j) => j?.id ?? j?.jobId ?? j?.code ?? j?.ref ?? j?.key ?? j?.sourceId;

    const keyedJobs = db.jobById || db.jobIndex || db.tasksById || db.ordersById || null;
    if (keyedJobs && !Array.isArray(keyedJobs)) {
        Object.entries(keyedJobs).forEach(([k, v]) => {
            if (k && !jobsById[k]) jobsById[k] = v;
        });
    }
    [db.jobs, db.tasks, db.orders].filter(Array.isArray).forEach((arr) => {
        arr.forEach((j) => {
            const id = jobKeyOf(j);
            if (id && !jobsById[id]) jobsById[id] = j;
        });
    });
    if (!Object.keys(jobsById).length) {
        if (db.tasks && !Array.isArray(db.tasks))
            Object.entries(db.tasks).forEach(([k, v]) => (jobsById[k] = v));
        if (db.orders && !Array.isArray(db.orders))
            Object.entries(db.orders).forEach(([k, v]) => (jobsById[k] = v));
    }
    db.jobsById = jobsById;

    // ----- buyersById -----
    const buyersById = { ...(db.buyersById || {}) };
    const buyerKeyOf = (b) => b?.id ?? b?.uid ?? b?.key ?? b?.orgId ?? b?.accountId;

    const keyedBuyers =
        db.buyers || db.partners || db.organizations || db.customers || db.orgs || db.accounts;
    if (keyedBuyers && !Array.isArray(keyedBuyers)) {
        Object.entries(keyedBuyers).forEach(([k, v]) => {
            if (k && !buyersById[k]) buyersById[k] = v;
        });
    }
    [db.buyers, db.partners, db.organizations, db.customers, db.orgs, db.accounts]
        .filter(Array.isArray)
        .forEach((arr) => {
            arr.forEach((b) => {
                const id = buyerKeyOf(b);
                if (id && !buyersById[id]) buyersById[id] = b;
            });
        });
    db.buyersById = buyersById;

    // ----- usersById (เกษตรกร/ผู้ใช้ทั่วไป) -----
    const usersById = { ...(db.usersById || {}) };
    const userKeyOf = (u) => u?.id ?? u?.uid;
    if (Array.isArray(db.users)) {
        db.users.forEach((u) => {
            const id = userKeyOf(u);
            if (id && !usersById[id]) usersById[id] = u;
        });
    } else if (db.users && !Array.isArray(db.users)) {
        Object.entries(db.users).forEach(([k, v]) => {
            if (k && !usersById[k]) usersById[k] = v;
        });
    }
    // รองรับ farmers แยก
    if (Array.isArray(db.farmers)) {
        db.farmers.forEach((u) => {
            const id = userKeyOf(u);
            if (id && !usersById[id]) usersById[id] = u;
        });
    } else if (db.farmers && !Array.isArray(db.farmers)) {
        Object.entries(db.farmers).forEach(([k, v]) => {
            if (k && !usersById[k]) usersById[k] = v;
        });
    }
    db.usersById = usersById;

    // ----- fieldsById (สำหรับหา owner/เจ้าของแปลง) -----
    const fieldsById = { ...(db.fieldsById || {}) };
    const fieldKeyOf = (f) => f?.id ?? f?.fieldId ?? f?.code ?? f?.key;
    if (Array.isArray(db.fields)) {
        db.fields.forEach((f) => {
            const id = fieldKeyOf(f);
            if (id && !fieldsById[id]) fieldsById[id] = f;
        });
    } else if (db.fields && !Array.isArray(db.fields)) {
        Object.entries(db.fields).forEach(([k, v]) => {
            if (k && !fieldsById[k]) fieldsById[k] = v;
        });
    }
    db.fieldsById = fieldsById;

    return { jobsById, buyersById, usersById, fieldsById };
}
function resolveBuyerName(db, r) {
    let buyerName =
        r.buyerName ||
        displayName(r.buyer) ||
        (r.buyerId ? getBuyerNameById(db, r.buyerId) : null) ||
        (r.partnerId ? getBuyerNameById(db, r.partnerId) : null) ||
        (r.counterpartyId ? getBuyerNameById(db, r.counterpartyId) : null) ||
        (r.organizationId ? getBuyerNameById(db, r.organizationId) : null);

    if (!buyerName && r.jobId) {
        const job = getJobById(db, r.jobId);
        buyerName =
            job?.buyerName ||
            displayName(job?.buyer) ||
            (job?.buyerId ? getBuyerNameById(db, job.buyerId) : null) ||
            job?.counterpartyName ||
            job?.partnerName ||
            job?.customerName;
    }

    if (!buyerName && looksLikeId(r.source)) {
        const job = getJobById(db, r.source);
        if (job) {
            buyerName =
                job?.buyerName ||
                displayName(job?.buyer) ||
                (job?.buyerId ? getBuyerNameById(db, job.buyerId) : null);
        }
    }
    return buyerName;
}

function resolveFarmerName(db, r) {
    let farmerName =
        r.farmerName ||
        displayName(r.farmer) ||
        (r.farmerId ? getUserNameById(db, r.farmerId) : null);

    if (!farmerName && r.jobId) {
        const job = getJobById(db, r.jobId);
        farmerName =
            job?.farmerName ||
            displayName(job?.farmer) ||
            (job?.farmerId ? getUserNameById(db, job.farmerId) : null);

        if (!farmerName && job?.fieldId) {
            const field = getFieldById(db, job.fieldId);
            farmerName =
                field?.ownerName ||
                displayName(field?.owner) ||
                (field?.ownerId ? getUserNameById(db, field.ownerId) : null);
        }
    }

    if (!farmerName && looksLikeId(r.source)) {
        const job = getJobById(db, r.source);
        if (job) {
            farmerName =
                job?.farmerName ||
                displayName(job?.farmer) ||
                (job?.farmerId ? getUserNameById(db, job.farmerId) : null);

            if (!farmerName && job?.fieldId) {
                const field = getFieldById(db, job.fieldId);
                farmerName =
                    field?.ownerName ||
                    displayName(field?.owner) ||
                    (field?.ownerId ? getUserNameById(db, field.ownerId) : null);
            }
        }
    }
    return farmerName;
}
function getJobById(db, jobId) {
    const { jobsById } = ensureIndexes(db);
    return jobsById?.[jobId] ?? null;
}
function getBuyerNameById(db, buyerId) {
    const { buyersById } = ensureIndexes(db);
    if (!buyersById || !buyerId) return null;
    return displayName(buyersById[buyerId]);
}
function getUserNameById(db, userId) {
    const { usersById } = ensureIndexes(db);
    if (!usersById || !userId) return null;
    return displayName(usersById[userId]);
}
function getFieldById(db, fieldId) {
    const { fieldsById } = ensureIndexes(db);
    return fieldsById?.[fieldId] ?? null;
}

// label สำหรับฝั่ง spend
const SPEND_LABELS = {
    transfer_out: "โอนออก",
    transfer: "โอนออก",
    send: "โอนออก",
    redeem: "แลกสิทธิ์",
    exchange: "แลกสิทธิ์",
    burn: "ตัดจ่าย",
    usage: "การใช้/ตัดจ่าย",
    fee: "ค่าธรรมเนียม",
    service_fee: "ค่าธรรมเนียม",
    admin: "ปรับปรุงระบบ",
    adjustment: "ปรับปรุงระบบ",
    purchase: "ซื้อเครดิต",
    sale: "ขายเครดิต",
    other: "อื่นๆ",
};
function toPrettySpendLabel(keyRaw) {
    const key = String(keyRaw ?? "")
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/-/g, "_");
    return SPEND_LABELS[key] || SPEND_LABELS.other;
}
function humanizeSourceSpend(r) {
    return toPrettySpendLabel(r.categoryKey ?? r.category ?? r.source);
}

/** ===== CSV (ตัด id ออกทั้งหมด) ===== */
function downloadCsv(rows, filename = "carbon-history.csv") {
    const headers = [
        "datetime_iso",
        "ประเภท",
        "ที่มา/หมวด",
        "จำนวนเครดิต",
        "หมายเหตุ",
        "คงเหลือหลังรายการ",
    ];
    const body = rows.map((r) => [
        new Date(r.ts).toISOString(),
        r.amount >= 0 ? "ได้รับ" : "ใช้ไป",
        (r.displaySource ?? "").toString().replace(/"/g, '""'),
        r.amount,
        (r.note ?? "").toString().replace(/"/g, '""'),
        r.balanceAfter ?? "",
    ]);
    const csv = [headers, ...body]
        .map((cols) => cols.map((v) => `"${v}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

/** ===== Data shaping hook ===== */
function useCarbon(db, userId, tfKey) {
    return useMemo(() => {
        const raw = (db?.carbonHistory?.[userId] ?? [])
            .slice()
            .sort((a, b) => a.ts - b.ts);

        // enrich + running balance + display source (deterministic)
        let running = 0;
        const all = raw.map((r) => {
            const type = (r.type ?? (r.amount >= 0 ? "earn" : "spend")).toLowerCase();
            let displaySource = "";

            if (type === "earn") {
                // เดิม: resolve เป็น farmerName อย่างเดียว
                // แทนด้วย:
                const farmerName = resolveFarmerName(db, r);
                const buyerName  = resolveBuyerName(db, r);
                displaySource =
                    (EARN_SOURCE_MODE === 'buyer' ? buyerName : farmerName) ||
                    (EARN_SOURCE_MODE === 'buyer' ? "ผู้รับซื้อ (ไม่ทราบชื่อ)" : "เจ้าของแปลง (ไม่ทราบชื่อ)");
            } else {
                displaySource = humanizeSourceSpend(r);
            }

            running += Number(r.amount || 0);
            return {
                ...r,
                date: new Date(r.ts),
                type,
                displaySource,
                note: r.note ?? "",
                balanceAfter: running,
            };
        });

        const tf = TIMEFRAMES.find((t) => t.key === tfKey) ?? TIMEFRAMES[1];
        const now = new Date();
        const from = tf.days ? new Date(now.getTime() - tf.days * 24 * 3600 * 1000) : new Date(0);

        const startingBalance = all.filter((r) => r.date < from).reduce((s, r) => s + r.amount, 0);
        const inRange = all.filter((r) => r.date >= from);

        const totals = {
            balance: all.reduce((s, r) => s + r.amount, 0),
            earned: all.filter((r) => r.amount >= 0).reduce((s, r) => s + r.amount, 0),
            spent: Math.abs(all.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0)),
            count: inRange.length,
            lastTs: all.at(-1)?.ts ?? Date.now(),
        };

        // choose bucket
        let bucketFn = startOfDay;
        if (tf.key === "1y" || tf.key === "all" || (tf.days && tf.days > 120)) bucketFn = startOfMonth;
        else if (tf.days && tf.days > 35) bucketFn = startOfWeek;

        // cumulative
        const cum = [];
        let acc = startingBalance;
        cum.push({ x: from, name: fmtDate(from), value: acc });
        inRange.forEach((r) => {
            acc += r.amount;
            cum.push({ x: r.date, name: fmtDate(r.date), value: acc });
        });

        // per-period
        const map = new Map();
        inRange.forEach((r) => {
            const k = bucketFn(r.date).getTime();
            const v = map.get(k) ?? { x: new Date(k), name: "", earn: 0, spend: 0, net: 0 };
            if (r.amount >= 0) v.earn += r.amount;
            else v.spend += Math.abs(r.amount);
            v.net += r.amount;
            v.name =
                bucketFn === startOfMonth
                    ? new Intl.DateTimeFormat(LOCALE, { month: "short", year: "2-digit" }).format(v.x)
                    : fmtDate(v.x);
            map.set(k, v);
        });
        const period = Array.from(map.values()).sort((a, b) => a.x - b.x);

        // pies (ใช้ displaySource ที่เป็นมิตร)
        const earnBy = {};
        const spendBy = {};
        all.forEach((r) => {
            if (r.amount >= 0) {
                const key = r.displaySource || "อื่นๆ";
                earnBy[key] = (earnBy[key] ?? 0) + r.amount;
            } else {
                const key = r.displaySource || "การใช้/ตัดจ่าย";
                spendBy[key] = (spendBy[key] ?? 0) + Math.abs(r.amount);
            }
        });
        const earnPie = Object.entries(earnBy).map(([name, value]) => ({ name, value }));
        const spendPie = Object.entries(spendBy).map(([name, value]) => ({ name, value }));

        return {
            all,
            inRange,
            from,
            now,
            totals,
            cum,
            period,
            earnPie,
            spendPie,
            bucket: bucketFn === startOfMonth ? "เดือน" : bucketFn === startOfWeek ? "สัปดาห์" : "วัน",
        };
    }, [db, userId, tfKey]);
}

/** ===== Tooltip component (shared) ===== */
function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;

    const formatLabel = (v) => {
        if (v == null) return "";
        if (v instanceof Date) return fmtDate(v);
        if (typeof v === "number" && !Number.isNaN(v)) {
            if (v > 1e11) return fmtDate(new Date(v));
            return nf.format(v);
        }
        if (typeof v === "object" && "getTime" in v) return fmtDate(new Date(v));
        return String(v);
    };

    return (
        <div className="rounded-md border bg-white/95 shadow px-3 py-2 text-xs text-charcoal">
            <div className="font-medium mb-1">{formatLabel(label)}</div>
            {payload.map((x, i) => (
                <div key={i} className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded" style={{ background: x.color }} />
                    <span className="min-w-14">{x.name}:</span>
                    <span className="font-semibold">{nf.format(Number(x.value ?? 0))}</span>
                </div>
            ))}
        </div>
    );
}

/** ===== Page ===== */
export default function CarbonCreditsPage() {
    const { db, user } = useApp();
    const navigate = useNavigate();

    const [tf, setTf] = useState("90d");
    const [mode, setMode] = useState("cum"); // cum | period
    const [pieTab, setPieTab] = useState("earn"); // earn | spend
    const [q, setQ] = useState("");
    const [desc, setDesc] = useState(true);

    const { all, inRange, from, now, totals, cum, period, earnPie, spendPie, bucket } =
        useCarbon(db, user.id, tf);

    const filtered = useMemo(() => {
        const kw = q.trim().toLowerCase();
        const rows = all.slice().sort((a, b) => (desc ? b.ts - a.ts : a.ts - b.ts));
        if (!kw) return rows;
        return rows.filter(
            (r) =>
                (r.displaySource ?? "").toLowerCase().includes(kw) ||
                (r.note ?? "").toLowerCase().includes(kw) ||
                new Date(r.ts).toLocaleString(LOCALE).toLowerCase().includes(kw)
        );
    }, [all, q, desc]);

    const pie = pieTab === "earn" ? earnPie : spendPie;

    return (
        <DashboardLayout title="คาร์บอนเครดิตของฉัน">
            {/* Top actions */}
            <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-charcoal/70">
                    ช่วงเวลา: {fmtDate(from)} – {fmtDate(now)} • รายการ {inRange.length}
                </div>
                <div className="flex items-center gap-2">
                    {TIMEFRAMES.map((t) => (
                        <button
                            key={t.key}
                            className={`px-3 py-1.5 rounded-md text-xs border ${
                                tf === t.key
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-white hover:bg-emerald-50 border-emerald-200 text-emerald-700"
                            }`}
                            onClick={() => setTf(t.key)}
                        >
                            {t.label}
                        </button>
                    ))}
                    <button
                        className="px-3 py-1.5 rounded-md text-xs border bg-white hover:bg-emerald-50 border-emerald-200 text-emerald-700"
                        onClick={() => downloadCsv(all)}
                    >
                        ส่งออก CSV
                    </button>
                    <button
                        className="btn-primary px-3 py-1.5 text-xs"
                        onClick={() => navigate("/farmer-dashboard")}
                    >
                        กลับหน้าแรก
                    </button>
                </div>
            </div>

            {/* KPI */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <Card>
                    <div className="text-xs text-charcoal/60 mb-1">ยอดคงเหลือ</div>
                    <div className="text-2xl font-semibold text-emerald-700">
                        {nf.format(totals.balance)} เครดิต
                    </div>
                    <div className="text-xs text-charcoal/60">
                        อัปเดตล่าสุด: {fmtDate(new Date(totals.lastTs), true)}
                    </div>
                </Card>
                <Card>
                    <div className="text-xs text-charcoal/60 mb-1">ได้รับทั้งหมด</div>
                    <div className="text-xl font-semibold text-emerald-600">
                        +{nf.format(totals.earned)} เครดิต
                    </div>
                    <div className="text-xs text-charcoal/60">นับตั้งแต่เริ่มใช้งาน</div>
                </Card>
                <Card>
                    <div className="text-xs text-charcoal/60 mb-1">ใช้ไปทั้งหมด</div>
                    <div className="text-xl font-semibold text-red-600">
                        -{nf.format(totals.spent)} เครดิต
                    </div>
                    <div className="text-xs text-charcoal/60">รวมการแลก/โอน/ตัดจ่าย</div>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="lg:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                        <div className="heading">แนวโน้มคาร์บอนเครดิต</div>
                        <div className="flex gap-1">
                            <button
                                className={`px-2 py-1 text-xs rounded ${
                                    mode === "cum" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"
                                }`}
                                onClick={() => setMode("cum")}
                            >
                                สะสม
                            </button>
                            <button
                                className={`px-2 py-1 text-xs rounded ${
                                    mode === "period" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"
                                }`}
                                onClick={() => setMode("period")}
                            >
                                ตาม{bucket}
                            </button>
                        </div>
                    </div>
                    <div className="h-80">
                        <ResponsiveContainer>
                            {mode === "cum" ? (
                                <AreaChart data={cum}>
                                    <defs>
                                        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#54BE8C" stopOpacity={0.6} />
                                            <stop offset="100%" stopColor="#54BE8C" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="x"
                                        tickFormatter={(v) =>
                                            new Intl.DateTimeFormat(LOCALE, {
                                                day: "2-digit",
                                                month: "short",
                                            }).format(new Date(v))
                                        }
                                        stroke="#2C444C"
                                    />
                                    <YAxis stroke="#2C444C" tickFormatter={(v) => nf.format(v)} />
                                    <Tooltip content={<ChartTooltip />} />
                                    <Area
                                        type="monotone"
                                        dataKey="value"
                                        name="ยอดสะสม"
                                        stroke="#618F00"
                                        fill="url(#g1)"
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            ) : (
                                <BarChart data={period}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" stroke="#2C444C" />
                                    <YAxis stroke="#2C444C" tickFormatter={(v) => nf.format(v)} />
                                    <Legend />
                                    <Tooltip content={<ChartTooltip />} />
                                    <Bar dataKey="earn" name="ได้รับ" stackId="s" fill="#54BE8C" />
                                    <Bar dataKey="spend" name="ใช้ไป" stackId="s" fill="#EF4444" />
                                    <Bar dataKey="net" name="สุทธิ" fill="#6E8AFB" />
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                    <div className="text-xs text-charcoal/60 mt-2">
                        ยอดเริ่มต้นช่วงที่เลือก: {nf.format(cum[0]?.value ?? 0)} เครดิต
                    </div>
                </Card>

                <Card>
                    <div className="flex items-center justify-between mb-2">
                        <div className="heading">สัดส่วนเครดิต</div>
                        <div className="flex gap-1">
                            <button
                                className={`px-2 py-1 text-xs rounded ${
                                    pieTab === "earn" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"
                                }`}
                                onClick={() => setPieTab("earn")}
                            >
                                ที่มาเครดิต
                            </button>
                            <button
                                className={`px-2 py-1 text-xs rounded ${
                                    pieTab === "spend" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"
                                }`}
                                onClick={() => setPieTab("spend")}
                            >
                                การใช้เครดิต
                            </button>
                        </div>
                    </div>
                    <div className="h-80">
                        <ResponsiveContainer>
                            <PieChart>
                                <Tooltip content={<ChartTooltip />} />
                                <Legend />
                                <Pie
                                    data={pie}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={55}
                                    outerRadius={95}
                                    paddingAngle={2}
                                >
                                    {pie.map((e, i) => (
                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    {!pie.length && (
                        <div className="text-center text-sm text-charcoal/50">ยังไม่มีข้อมูลสำหรับสัดส่วน</div>
                    )}
                </Card>
            </div>

            {/* History */}
            <Card className="mt-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-2">
                    <div className="heading">ประวัติทุกรายการ</div>
                    <div className="flex items-center gap-2">
                        <input
                            id="history-search"
                            className="px-3 py-2 rounded-md text-sm border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                            placeholder="ค้นหา (ที่มา/หมายเหตุ/วันที่)"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                        />
                        <button
                            className="px-3 py-2 rounded-md text-sm border bg-white hover:bg-emerald-50 border-emerald-200 text-emerald-700"
                            onClick={() => setDesc((v) => !v)}
                        >
                            เรียงวันที่ {desc ? "ใหม่ → เก่า" : "เก่า → ใหม่"}
                        </button>
                    </div>
                </div>

                <div className="max-h-[28rem] overflow-auto rounded-md border border-emerald-100">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-emerald-25/80 backdrop-blur-sm">
                        <tr className="text-left text-charcoal/70">
                            <th className="py-2 px-2">วันที่</th>
                            <th className="px-2">ประเภท</th>
                            <th className="px-2">ที่มา/หมวด</th>
                            <th className="px-2">หมายเหตุ</th>
                            <th className="px-2 text-right">จำนวน</th>
                            <th className="px-2 text-right">คงเหลือหลังรายการ</th>
                        </tr>
                        </thead>
                        <tbody>
                        {filtered.map((r) => (
                            <tr key={r.id} className="border-t hover:bg-emerald-50/40">
                                <td className="py-2 px-2 whitespace-nowrap">{fmtDate(new Date(r.ts), true)}</td>
                                <td className="px-2">
                    <span
                        className={`px-2 py-0.5 rounded-full text-xs ${
                            r.type === "earn" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                        }`}
                    >
                      {r.type === "earn" ? "ได้รับ" : "ใช้ไป"}
                    </span>
                                </td>
                                <td className="px-2">{r.displaySource}</td>
                                <td className="px-2 max-w-[26rem] truncate" title={r.note || ""}>
                                    {r.note || <span className="text-charcoal/40">—</span>}
                                </td>
                                <td className={`px-2 text-right ${r.type === "earn" ? "text-emerald-700" : "text-red-600"}`}>
                                    {r.type === "earn" ? "+" : "-"}
                                    {nf.format(Math.abs(r.amount))}
                                </td>
                                <td className="px-2 text-right">{nf.format(r.balanceAfter)}</td>
                            </tr>
                        ))}
                        {!filtered.length && (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-charcoal/50">
                                    ยังไม่มีข้อมูล
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </DashboardLayout>
    );
}

/** ===== Utilities for one-time migration (optional to use elsewhere) ===== */
export function buildIndexesFromLegacy(db) {
    if (!db) return db;
    if (!db.jobsById && Array.isArray(db.jobs)) {
        db.jobsById = Object.fromEntries(
            db.jobs.map((j) => [j.id ?? j.jobId ?? j.code, j]).filter(([k]) => !!k)
        );
    }
    if (!db.buyersById) {
        if (Array.isArray(db.buyers)) {
            db.buyersById = Object.fromEntries(
                db.buyers.map((b) => [b.id ?? b.uid, b]).filter(([k]) => !!k)
            );
        } else if (db.buyers && !Array.isArray(db.buyers)) {
            db.buyersById = db.buyers;
        } else if (db.organizations && !Array.isArray(db.organizations)) {
            db.buyersById = db.organizations;
        }
    }
    return db;
}

export function backfillHistoryBuyerFromJobs(db) {
    if (!db?.carbonHistory || !db.jobsById) return;
    Object.keys(db.carbonHistory).forEach((uid) => {
        db.carbonHistory[uid].forEach((r) => {
            const isEarn = (r.type ?? (r.amount >= 0 ? "earn" : "spend")) === "earn";
            if (!isEarn) return;
            if (r.buyerId && r.buyerName) return;

            const job = r.jobId ? db.jobsById[r.jobId] : null;
            const buyerId = r.buyerId ?? job?.buyerId ?? r?.buyer?.id ?? r?.buyer?.uid ?? null;
            const buyerName =
                r.buyerName ??
                job?.buyerName ??
                r?.buyer?.displayName ??
                r?.buyer?.name ??
                null;

            if (buyerId) r.buyerId = buyerId;
            if (buyerName) r.buyerName = buyerName;
        });
    });
}