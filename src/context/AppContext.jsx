// src/context/AppContext.jsx
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import {calculateTVERCreditProfit} from "../lib/carbon";

/* -------------------- Mock Seed & Local Storage Helpers -------------------- */
const DBKEY = "kg_v4_db";
const AUTHKEY = "kg_v4_auth";
const now = () => Date.now();

// รายชื่อจังหวัดไทย (ครบ)
const provincesTH = Object.freeze([
    "กรุงเทพมหานคร", "กระบี่", "กาญจนบุรี", "กาฬสินธุ์", "กำแพงเพชร", "ขอนแก่น", "จันทบุรี", "ฉะเชิงเทรา", "ชลบุรี", "ชัยนาท", "ชัยภูมิ", "ชุมพร", "เชียงราย", "เชียงใหม่", "ตรัง", "ตราด", "ตาก", "นครนายก", "นครปฐม", "นครพนม", "นครราชสีมา", "นครศรีธรรมราช", "นครสวรรค์", "นนทบุรี", "นราธิวาส", "น่าน", "บึงกาฬ", "บุรีรัมย์", "ปทุมธานี", "ประจวบคีรีขันธ์", "ปราจีนบุรี", "ปัตตานี", "พระนครศรีอยุธยา", "พะเยา", "พังงา", "พัทลุง", "พิจิตร", "พิษณุโลก", "เพชรบุรี", "เพชรบูรณ์", "แพร่", "ภูเก็ต", "มหาสารคาม", "มุกดาหาร", "แม่ฮ่องสอน", "ยโสธร", "ยะลา", "ร้อยเอ็ด", "ระนอง", "ระยอง", "ราชบุรี", "ลพบุรี", "ลำปาง", "ลำพูน", "เลย", "ศรีสะเกษ", "สกลนคร", "สงขลา", "สตูล", "สมุทรปราการ", "สมุทรสงคราม", "สมุทรสาคร", "สระแก้ว", "สระบุรี", "สิงห์บุรี", "สุโขทัย", "สุพรรณบุรี", "สุราษฎร์ธานี", "สุรินทร์", "หนองคาย", "หนองบัวลำภู", "อ่างทอง", "อุดรธานี", "อุตรดิตถ์", "อุทัยธานี", "อุบลราชธานี"
]);

// รายชื่อธนาคารไทย (ครบ)
const BANKS_TH = Object.freeze([
    "กรุงเทพ", "กสิกรไทย", "ไทยพาณิชย์", "กรุงไทย", "ทหารไทยธนชาต (TTB)", "กรุงศรีอยุธยา",
    "ออมสิน", "ธ.ก.ส.", "ยูโอบี", "ซีไอเอ็มบี ไทย", "ทิสโก้", "เกียรตินาคินภัทร",
    "ไทยเครดิต", "แลนด์แอนด์เฮ้าส์", "ไอซีบีซี (ไทย)", "สแตนดาร์ดชาร์เตอร์ด (ไทย)",
    "เมกะ สากลพาณิชย์", "ซิตี้แบงก์", "ดอยซ์แบงก์"
]);

// --- Region data for Register ---
const NORTHERN_PROVINCES = [
    "เชียงราย", "เชียงใหม่", "ลำพูน", "ลำปาง", "แม่ฮ่องสอน", "แพร่", "น่าน", "พะเยา",
    "อุตรดิตถ์", "พิษณุโลก", "สุโขทัย", "พิจิตร", "กำแพงเพชร", "ตาก", "นครสวรรค์", "อุทัยธานี", "เพชรบูรณ์"
];

const AMPHE_MAP = {
    "เชียงราย": ["เมืองเชียงราย", "เวียงชัย", "เชียงของ", "เทิง", "พาน", "ป่าแดด", "แม่จัน", "เชียงแสน", "แม่สาย", "แม่สรวย", "เวียงป่าเป้า", "พญาเม็งราย", "เวียงแก่น", "ขุนตาล", "แม่ฟ้าหลวง", "แม่ลาว", "เวียงเชียงรุ้ง", "ดอยหลวง"],
    "เชียงใหม่": ["เมืองเชียงใหม่", "จอมทอง", "แม่แจ่ม", "เชียงดาว", "ดอยสะเก็ด", "แม่แตง", "แม่ริม", "สะเมิง", "ฝาง", "แม่อาย", "พร้าว", "สันป่าตอง", "สันกำแพง", "สันทราย", "หางดง", "ฮอด", "ดอยเต่า", "อมก๋อย", "สารภี", "เวียงแหง", "ไชยปราการ", "แม่วาง", "แม่ออน", "ดอยหล่อ"],
    "ลำพูน": ["เมืองลำพูน", "แม่ทา", "บ้านโฮ่ง", "ลี้", "ทุ่งหัวช้าง", "ป่าซาง", "บ้านธิ", "เวียงหนองล่อง"],
    "ลำปาง": ["เมืองลำปาง", "แม่เมาะ", "เกาะคา", "เสริมงาม", "งาว", "แจ้ห่ม", "วังเหนือ", "เถิน", "แม่พริก", "แม่ทะ", "สบปราบ", "ห้างฉัตร", "เมืองปาน"],
    "แม่ฮ่องสอน": ["เมืองแม่ฮ่องสอน", "ขุนยวม", "ปาย", "แม่สะเรียง", "แม่ลาน้อย", "สบเมย", "ปางมะผ้า"],
    "แพร่": ["เมืองแพร่", "ร้องกวาง", "ลอง", "สูงเม่น", "เด่นชัย", "สอง", "วังชิ้น", "หนองม่วงไข่"],
    "น่าน": ["เมืองน่าน", "แม่จริม", "บ้านหลวง", "นาน้อย", "ปัว", "ท่าวังผา", "เวียงสา", "ทุ่งช้าง", "เชียงกลาง", "นาหมื่น", "สันติสุข", "บ่อเกลือ", "สองแคว", "ภูเพียง", "เฉลิมพระเกียรติ"],
    "พะเยา": ["เมืองพะเยา", "จุน", "เชียงคำ", "เชียงม่วน", "ดอกคำใต้", "ปง", "แม่ใจ", "ภูซาง", "ภูกามยาว"],
    "อุตรดิตถ์": ["เมืองอุตรดิตถ์", "ตรอน", "ท่าปลา", "น้ำปาด", "ฟากท่า", "บ้านโคก", "พิชัย", "ลับแล", "ทองแสนขัน"],
    "พิษณุโลก": ["เมืองพิษณุโลก", "นครไทย", "ชาติตระการ", "บางระกำ", "บางกระทุ่ม", "พรหมพิราม", "วัดโบสถ์", "วังทอง", "เนินมะปราง"],
    "สุโขทัย": ["เมืองสุโขทัย", "บ้านด่านลานหอย", "คีรีมาศ", "กงไกรลาศ", "ศรีสัชนาลัย", "ศรีสำโรง", "สวรรคโลก", "ศรีนคร", "ทุ่งเสลี่ยม"],
    "พิจิตร": ["เมืองพิจิตร", "วังทรายพูน", "โพธิ์ประทับช้าง", "ตะพานหิน", "บางมูลนาก", "โพทะเล", "สามง่าม", "ทับคล้อ", "สากเหล็ก", "บึงนาราง", "ดงเจริญ", "วชิรบารมี"],
    "กำแพงเพชร": ["เมืองกำแพงเพชร", "ไทรงาม", "คลองลาน", "ขาณุวรลักษบุรี", "คลองขลุง", "พรานกระต่าย", "ลานกระบือ", "ทรายทองวัฒนา", "ปางศิลาทอง", "บึงสามัคคี", "โกสัมพีนคร"],
    "ตาก": ["เมืองตาก", "บ้านตาก", "สามเงา", "แม่ระมาด", "ท่าสองยาง", "แม่สอด", "พบพระ", "อุ้มผาง", "วังเจ้า"],
    "นครสวรรค์": ["เมืองนครสวรรค์", "โกรกพระ", "ชุมแสง", "หนองบัว", "บรรพตพิสัย", "เก้าเลี้ยว", "ตาคลี", "ท่าตะโก", "ไพศาลี", "พยุหะคีรี", "ลาดยาว", "ตากฟ้า", "แม่วงก์", "แม่เปิน", "ชุมตาบง"],
    "อุทัยธานี": ["เมืองอุทัยธานี", "ทัพทัน", "สว่างอารมณ์", "หนองฉาง", "หนองขาหย่าง", "บ้านไร่", "ลานสัก", "ห้วยคต"],
    "เพชรบูรณ์": ["เมืองเพชรบูรณ์", "ชนแดน", "หล่มสัก", "หล่มเก่า", "วิเชียรบุรี", "ศรีเทพ", "หนองไผ่", "บึงสามพัน", "น้ำหนาว", "วังโป่ง", "เขาค้อ"]
};

// ไอคอนคนแบบ SVG (น้ำหนักเบา)
export const DEFAULT_AVATAR = `data:image/svg+xml;utf8,
<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'>
  <defs><linearGradient id='g' x1='0' x2='0' y1='0' y2='1'><stop stop-color='%23e8f5ef' offset='0'/><stop stop-color='%23d9efe6' offset='1'/></linearGradient></defs>
  <rect width='160' height='160' fill='url(%23g)'/>
  <circle cx='80' cy='58' r='28' fill='%2389c9ac'/>
  <path d='M26 140c6-28 30-44 54-44s48 16 54 44' fill='%2389c9ac'/>
</svg>`;

// -------------------- Carbon Config (defaults) --------------------
const CARBON_CONFIG = {
    defaultMoisturePercentage: 15,
    creditPricePerTon: 280,
    projectCosts: {registration: 30000, vvb: 80000, monitoring: 15000},
    share: {farmer: 40, buyer: 60}
};

/* -------------------- Pricing Helpers (Fixed, Tiered) -------------------- */
const PRICE_SCHEMES = {
    corn_cob: [
        {kg: 10000, rate: 0.50},
        {kg: 10000, rate: 0.45},
        {kg: 10000, rate: 0.40},
        {kg: 20000, rate: 0.35},
        {kg: Infinity, rate: 0.30}
    ]
};

function schemeKeyForField(field) {
    const name = (field?.crop || field?.materialType || "").toLowerCase();
    if (name.includes("ข้าวโพด") || name.includes("ซัง") || name.includes("corn")) return "corn_cob";
    return "corn_cob";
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
    return num > 200 ? num / 1000 : num; // heuristic
}

function getFieldWeightTons(field) {
    const cands = [
        {val: field?.weightTons, hint: "ton"},
        {val: field?.estimatedTons, hint: "ton"},
        {val: field?.tons, hint: "ton"},
        {val: field?.weight, hint: null},
        {val: field?.weightKg, hint: "kg"},
        {val: field?.weight_kg, hint: "kg"},
        {val: field?.estimatedWeightKg, hint: "kg"},
        {val: field?.estimated_weight_kg, hint: "kg"}
    ];
    for (const c of cands) {
        const t = toTons(c.val, c.hint);
        if (t != null && !Number.isNaN(t) && t >= 0) return t;
    }
    return 0;
}

function calculateTieredPrice(weightTons = 0, schemeKey = "corn_cob") {
    const scheme = PRICE_SCHEMES[schemeKey] || PRICE_SCHEMES.corn_cob;
    const weightKG = Math.max(0, Number(weightTons) || 0) * 1000;
    let remaining = weightKG, total = 0;

    for (const step of scheme) {
        if (remaining <= 0) break;
        const charge = Math.min(remaining, step.kg);
        total += charge * step.rate;
        remaining -= charge;
    }
    const unit = weightKG > 0 ? total / weightKG : 0;
    return {totalTHB: total, unitTHBPerKG: unit};
}

function ensureDefaultAvatars(input) {
    const initialDb = input || {users: []};
    return {
        ...initialDb,
        users: (initialDb.users || []).map(u => ({...u, avatar: u.avatar || DEFAULT_AVATAR}))
    };
}

/* -------------------- Legacy → Current Schema Migration -------------------- */
function migrateLegacyDb(input) {
    const db = input && typeof input === "object" ? {...input} : {};
    db.users = Array.isArray(db.users) ? db.users.slice() : [];
    db.jobs = Array.isArray(db.jobs) ? db.jobs.slice() : [];
    db.carbonHistory = db.carbonHistory && typeof db.carbonHistory === "object" ? {...db.carbonHistory} : {};

    if (db.buyersById && typeof db.buyersById === "object") {
        const buyers = Object.values(db.buyersById);
        for (const b of buyers) {
            const id = String(b?.id || "").trim();
            if (!id) continue;
            const exists = db.users.some((u) => u.id === id);
            if (!exists) {
                db.users.push({
                    id,
                    role: "buyer",
                    name: b.displayName || b.nameTH || b.name || b.fullName || b.companyName || b.orgName || "ผู้รับซื้อ",
                    phone: b.phone || "",
                    avatar: DEFAULT_AVATAR,
                    verified: "unverified"
                });
            }
        }
    }

    if (db.jobsById && typeof db.jobsById === "object") {
        const js = Object.values(db.jobsById);
        for (const j of js) {
            const id = String(j?.id || "").trim();
            if (!id) continue;
            const exists = db.jobs.some((x) => x.id === id);
            if (!exists) db.jobs.push({...j});
        }
    }

    const jobsIndex = db.jobs.reduce((acc, j) => {
        if (j?.id) acc[j.id] = j;
        return acc;
    }, {});
    const usersIndex = db.users.reduce((acc, u) => {
        if (u?.id) acc[u.id] = u;
        return acc;
    }, {});

    for (const uid of Object.keys(db.carbonHistory)) {
        const list = Array.isArray(db.carbonHistory[uid]) ? db.carbonHistory[uid] : [];
        db.carbonHistory[uid] = list.map((r) => {
            const row = {...r};
            row.ts = typeof row.ts === "number" ? row.ts : (Date.parse(row.ts) || Date.now());
            const job = row.jobId ? jobsIndex[row.jobId] : null;
            if (job) {
                if (!row.buyerId && job.buyerId) row.buyerId = job.buyerId;
                if (!row.farmerId && job.farmerId) row.farmerId = job.farmerId;
            }
            if (!row.buyerName && row.buyerId) row.buyerName = usersIndex[row.buyerId]?.name || row.buyerName;
            if (!row.farmerName && row.farmerId) row.farmerName = usersIndex[row.farmerId]?.name || row.farmerName;
            if (typeof row.amount === "number" && typeof row.type === "string") {
                const t = row.type.toLowerCase();
                if (t === "earn" && row.amount < 0) row.amount = Math.abs(row.amount);
                if (t === "spend" && row.amount > 0) row.amount = -Math.abs(row.amount);
            }
            return row;
        });
    }

    return ensureDefaultAvatars(db);
}

function loadDB() {
    const exists = localStorage.getItem(DBKEY);
    if (exists) {
        const raw = JSON.parse(exists);
        return migrateLegacyDb(ensureDefaultAvatars(raw));
    }
    const db = {
        users: [/* seed initial users if needed */],
        fields: [],
        offers: [],
        jobs: [],
        notifications: [],
        chats: [],
        carbonWallet: {},
        carbonHistory: {},
        verificationRequests: [],
        otp: {}
    };
    localStorage.setItem(DBKEY, JSON.stringify(db));
    return migrateLegacyDb(ensureDefaultAvatars(db));
}

function saveDB(db) {
    localStorage.setItem(DBKEY, JSON.stringify(db));
}

/* -------------------- Job Status Flow Constants -------------------- */
export const JOB_STATUS = {
    OFFERED: "OFFERED",
    WAIT_PICKUP_PROPOSAL: "WAIT_PICKUP_PROPOSAL",
    WAIT_FARMER_CONFIRM: "WAIT_FARMER_CONFIRM",
    SCHEDULED: "SCHEDULED",
    WAIT_PROVIDER: "WAIT_PROVIDER",
    ASSIGNED: "ASSIGNED",
    WAIT_PAYMENT: "WAIT_PAYMENT",
    COMPLETED: "COMPLETED"
};

/* -------------------- Context -------------------- */
const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export function AppProvider({children}) {
    /* ---------- Core DB / UI state ---------- */
    const [db, setDb] = useState(() => loadDB());
    const [user, setUser] = useState(JSON.parse(localStorage.getItem(AUTHKEY) || "null"));
    const [ui, setUi] = useState({
        notifOpen: false,
        showChat: false,
        profileModal: false,
        profileModalOpen: false,
        ratingModal: null,
        creditPopup: null,
        currentChatId: null,
    });

    /* ---------- Auth(OTP) + cooldown (single source of truth) ---------- */
    const [authStatus, setAuthStatus] = useState("idle"); // idle | otp-sent | verifying | authenticated | error
    const [error, setError] = useState("");
    const [cooldown, setCooldown] = useState(0);
    const cooldownTimerRef = useRef(null);

    const startCooldown = useCallback((sec = 60) => setCooldown(sec), []);
    useEffect(() => {
        if (cooldown <= 0) {
            if (cooldownTimerRef.current) {
                clearInterval(cooldownTimerRef.current);
                cooldownTimerRef.current = null;
            }
            return;
        }
        if (!cooldownTimerRef.current) {
            cooldownTimerRef.current = setInterval(() => {
                setCooldown((c) => (c > 0 ? c - 1 : 0));
            }, 1000);
        }
    }, [cooldown]);
    useEffect(() => () => cooldownTimerRef.current && clearInterval(cooldownTimerRef.current), []);

    /* ---------- Persistence ---------- */
    useEffect(() => {
        setDb(d => ensureDefaultAvatars(d));
    }, []);
    useEffect(() => {
        saveDB(db);
    }, [db]);
    useEffect(() => {
        user ? localStorage.setItem(AUTHKEY, JSON.stringify(user)) : localStorage.removeItem(AUTHKEY);
    }, [user]);

    /* -------------------- Helpers -------------------- */
    const onlyDigits = (v) => String(v || "").replace(/\D/g, "");
    const isValidPhone = (v) => onlyDigits(v).length === 10;
    const isValidOtp = (v) => onlyDigits(v).length === 6;

    function isValidThaiCitizenId(id) {
        const s = onlyDigits(id);
        if (s.length !== 13) return false;
        let sum = 0;
        for (let i = 0; i < 12; i++) sum += Number(s[i]) * (13 - i);
        const check = (11 - (sum % 11)) % 10;
        return check === Number(s[12]);
    }

    const isAllowedBank = (name) => {
        const n = String(name || "").trim();
        return !n || BANKS_TH.includes(n);
    };
    const isValidAccountNumber = (n) => {
        const s = onlyDigits(n);
        return s.length === 0 || (s.length >= 10 && s.length <= 12);
    };
    const sanitizeText = (s) => String(s || "").replace(/[<>]/g, "");

    function validateFile(file, {allowedExts = [], allowedTypes = [], maxMB = 5} = {}) {
        if (!file) return {ok: true, safeName: ""};
        const name = String(file.name || "");
        const size = Number(file.size || 0);
        const type = String(file.type || "");
        const ext = name.toLowerCase().split(".").pop() || "";
        const okExt = allowedExts.length ? allowedExts.includes(ext) : true;
        const okType = allowedTypes.length ? allowedTypes.includes(type) : true;
        if (!okExt || !okType) throw new Error("ชนิดไฟล์ไม่ถูกต้อง");
        if (size > maxMB * 1024 * 1024) throw new Error(`ไฟล์มีขนาดเกิน ${maxMB}MB`);
        return {ok: true, safeName: name};
    }

    /* -------------------- OTP / Auth (integrated with DB) -------------------- */
    function sendOTP(phone) {
        const ph = onlyDigits(phone);
        if (!/^\d{10}$/.test(ph)) throw new Error("เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก");
        const code = (Math.floor(100000 + Math.random() * 900000)).toString();
        setDb((d) => ({...d, otp: {...d.otp, [ph]: code}}));
        setAuthStatus("otp-sent");
        setError("");
        startCooldown(60);
        return code; // dev/demo
    }

    async function register({
                                role = "farmer",
                                firstName = "",
                                lastName = "",
                                dob = "",
                                phone = "",
                                email = "",
                                province = "",
                                district = ""
                            }) {
        const ph = onlyDigits(phone);
        if (!/^\d{10}$/.test(ph)) throw new Error("กรุณากรอกเบอร์โทรศัพท์ 10 หลัก");
        if (db.users.some((u) => onlyDigits(u.phone) === ph)) throw new Error("หมายเลขนี้ถูกใช้งานแล้ว");

        const fn = String(firstName || "").trim();
        const ln = String(lastName || "").trim();
        const nm = `${fn} ${ln}`.trim() || "ผู้ใช้ใหม่";

        const pv = String(province || "").trim();
        const pvSafe = provincesTH.includes(pv) ? pv : "";
        const dt = String(district || "").trim().replace(/[<>]/g, "");

        const id = "u" + Math.random().toString(36).slice(2, 8);
        const avatar = DEFAULT_AVATAR;
        const u = {
            id,
            role,
            name: nm,
            firstName: fn,
            lastName: ln,
            dob: dob || "",
            phone: ph,
            email: String(email || "").trim(),
            avatar,
            verified: "unverified",
            province: pvSafe,
            district: dt,
            ...(role === "provider" ? {ratings: []} : {})
        };

        setDb((d) => ({...d, users: [...d.users, u]}));
        return u;
    }

    async function login({phone, otp}) {
        const ph = onlyDigits(phone);
        const code = db.otp[ph];
        if (!code || code !== otp) {
            setAuthStatus("error");
            throw new Error("OTP ไม่ถูกต้อง");
        }

        const snapshot = JSON.parse(localStorage.getItem(DBKEY) || "null");
        const users = snapshot && Array.isArray(snapshot.users) ? snapshot.users : db.users;
        const u = users.find((x) => onlyDigits(x.phone) === ph);
        if (!u) throw new Error("ไม่พบบัญชีผู้ใช้");

        setUser(u);
        setDb((d) => {
            const o = {...d.otp};
            delete o[ph];
            return {...d, otp: o};
        });
        setAuthStatus("authenticated");
        setError("");
        return u;
    }

    function logout() {
        setUser(null);
        setUi({notifOpen: false, showChat: false, profileModal: false, ratingModal: null, creditPopup: null});
        setAuthStatus("idle");
        setError("");
    }

    const canResendOtp = useMemo(() => cooldown === 0, [cooldown]);
    const isOtpSent = useMemo(
        () => authStatus === "otp-sent" || authStatus === "verifying",
        [authStatus]
    );

    /* -------------------- Notifications -------------------- */
    function pushNotif(userId, text) {
        setDb((d) => ({
            ...d,
            notifications: [
                ...d.notifications,
                {id: "n" + Math.random().toString(36).slice(2, 8), userId, text, read: false, ts: now()}
            ]
        }));
    }

    const unreadCount = (userId) => db.notifications.filter((n) => n.userId === userId && !n.read).length;

    function openNotif() {
        setUi((u) => ({...u, notifOpen: true}));
        markAllRead(user?.id);
    }

    function closeNotif() {
        setUi((u) => ({...u, notifOpen: false}));
    }

    function markAllRead(userId) {
        if (!userId) return;
        setDb((d) => ({
            ...d,
            notifications: d.notifications.map((n) => (n.userId === userId ? {...n, read: true} : n))
        }));
    }

    /* -------------------- Selectors (needed by Chat helpers) -------------------- */
    const getUserById = useCallback(
        (id) => (db.users || []).find((u) => u.id === id) || null,
        [db.users]
    );

    const displayName = useCallback(
        (userId, fallback = "ไม่ทราบชื่อ") => {
            if (!userId) return fallback;
            const u = (db.users || []).find((x) => x.id === userId);
            const name = (u?.name && String(u.name).trim()) || "";
            return name || fallback;
        },
        [db.users]
    );

    // ===== Chat helpers/selectors (AppContext) =====

// เก็บ lastSeen ของผู้ใช้ปัจจุบันแบบ in-memory ต่อ session
    const chatSeenRef = useRef(new Map()); // Map<chatId, lastSeenTs>

// ดึงแชตตาม id
    const getChatById = useCallback(
        (chatId) => (db.chats || []).find(c => c.id === chatId) || null,
        [db.chats]
    );

// หา member อีกฝั่งหนึ่งในห้อง
    const getOtherMemberId = useCallback((chat, currentUserId) => {
        if (!chat || !currentUserId) return null;
        return chat.members.find(m => m !== currentUserId) || null;
    }, []);

// ชื่อคู่สนทนา (fallback เป็น "ไม่ทราบชื่อ")
    const chatOtherName = useCallback((chatOrId) => {
        const chat = typeof chatOrId === "string" ? getChatById(chatOrId) : chatOrId;
        const otherId = getOtherMemberId(chat, user?.id);
        return displayName(otherId, "ไม่ทราบชื่อ");
    }, [getChatById, getOtherMemberId, user?.id, displayName]);

// ข้อความล่าสุดของห้อง (object message หรือ null)
    const getChatLastMessage = useCallback((chatOrId) => {
        const c = typeof chatOrId === "string" ? getChatById(chatOrId) : chatOrId;
        const arr = c?.messages || [];
        return arr.length ? arr[arr.length - 1] : null;
    }, [getChatById]);

// ห้องมี unread สำหรับผู้ใช้ปัจจุบันหรือไม่
    const isChatUnread = useCallback((chatOrId) => {
        const c = typeof chatOrId === "string" ? getChatById(chatOrId) : chatOrId;
        const last = getChatLastMessage(c);
        if (!last) return false;
        if (last.from === user?.id) return false;
        const seen = chatSeenRef.current.get(c.id) || 0;
        return (last.ts || 0) > seen;
    }, [getChatById, getChatLastMessage, user?.id]);

// mark seen
    const markChatSeen = useCallback((chatId) => {
        chatSeenRef.current.set(chatId, Date.now());
    }, []);

// ลบข้อความ (อนุญาตให้ลบเฉพาะของตัวเอง)
    const deleteMessage = useCallback(({ chatId, ts, byUserId }) => {
        setDb(prev => {
            const chats = (prev.chats || []).map(c => {
                if (c.id !== chatId) return c;
                const next = (c.messages || []).filter(m => !(m.ts === ts && m.from === byUserId));
                return { ...c, messages: next };
            });
            return { ...prev, chats };
        });
    }, [setDb]);

    /* -------------------- Chat -------------------- */
    function listChats() {
        return db.chats.filter((c) => c.members.includes(user?.id));
    }

    function findOrCreateChat(withUserId) {
        let c = db.chats.find((x) => x.members.length === 2 && x.members.includes(user.id) && x.members.includes(withUserId));
        if (!c) {
            c = {id: "c" + Math.random().toString(36).slice(2, 8), members: [user.id, withUserId], messages: []};
            setDb((d) => ({...d, chats: [...d.chats, c]}));
        }
        return c.id;
    }

    function sendMessage(chatId, text) {
        if (!text.trim()) return;
        setDb((d) => {
            const chats = d.chats.map((c) =>
                c.id === chatId ? {...c, messages: [...c.messages, {from: user.id, text, ts: now()}]} : c
            );
            return {...d, chats};
        });
    }

    const openChat = () => setUi((u) => ({...u, showChat: true}));
    const closeChat = () => setUi((u) => ({...u, showChat: false}));

    const setActiveChat = useCallback((chatId) => {
        setUi(u => ({ ...u, showChat: true, currentChatId: chatId || null }));
    }, []);

    // ✅ เปิดคุยกับ user เป้าหมาย: สร้างห้องถ้าไม่มี แล้วโฟกัสห้องนั้น
    const openChatWith = useCallback((withUserId) => {
        if (!user?.id) throw new Error("ต้องเข้าสู่ระบบก่อน");
        if (!withUserId || withUserId === user.id) return null;
        const id = findOrCreateChat(withUserId); // มีอยู่แล้วใน Context
        setUi(u => ({ ...u, showChat: true, currentChatId: id }));
        return id;
    }, [user?.id, findOrCreateChat]);

    /* -------------------- Profiles -------------------- */
    function editProfile({name, /* phone ignored */ avatarFile, province, district, email}) {
        const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

        setDb((d) => {
            const me = d.users.find((u) => u.id === user.id);
            if (!me) return d;

            const nextPhone = me.phone; // lock phone
            let nextEmail = me.email || "";
            if (typeof email === "string") {
                const e = email.trim();
                if (e && !EMAIL_RE.test(e)) throw new Error("รูปแบบอีเมลไม่ถูกต้อง");
                nextEmail = e;
            }

            const users = d.users.map((u) =>
                u.id !== user.id
                    ? u
                    : {
                        ...u,
                        name: name ?? u.name,
                        phone: nextPhone,
                        email: nextEmail,
                        province: province ?? u.province,
                        district: district ?? u.district
                    }
            );

            if (avatarFile) {
                const fr = new FileReader();
                fr.onload = () => {
                    setDb((dd) => ({
                        ...dd,
                        users: dd.users.map((x) => (x.id === user.id ? {...x, avatar: fr.result} : x))
                    }));
                    setUser((su) => ({...su, avatar: fr.result}));
                };
                fr.readAsDataURL(avatarFile);
            }
            return {...d, users};
        });

        setUser((su) => ({
            ...su,
            name: name ?? su.name,
            phone: su.phone,
            email: typeof email === "string" ? email.trim() : su.email,
            province: province ?? su.province,
            district: district ?? su.district
        }));
    }

    /* -------------------- Verification (KYC) -------------------- */
    const getVerificationStatus = (uid) => {
        const u = db.users.find((x) => x.id === (uid || user?.id));
        return u?.verified || "unverified";
    };

    function submitVerification(payload) {
        if (!user) throw new Error("กรุณาเข้าสู่ระบบ");

        const idNumberRaw = onlyDigits(payload?.idNumber);
        const bankNameRaw = String(payload?.bankName || "").trim();
        const bankNumberRaw = onlyDigits(payload?.bankNumber);
        const addressRaw = (payload?.address || "").replace(/[<>]/g, "");

        if (!isValidThaiCitizenId(idNumberRaw)) throw new Error("เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลักและผ่านการตรวจสอบ");
        if (!isAllowedBank(bankNameRaw)) throw new Error("กรุณาเลือกธนาคารจากรายการที่กำหนด");
        if (!isValidAccountNumber(bankNumberRaw)) throw new Error("เลขที่บัญชีต้องเป็นตัวเลข 10–12 หลัก");

        const imgPolicy = {
            allowedExts: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
            allowedTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
            maxMB: 5
        };
        const landPolicy = {
            allowedExts: ["jpg", "jpeg", "png", "webp", "heic", "heif", "pdf"],
            allowedTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"],
            maxMB: 10
        };
        validateFile(payload?.idCardFile, imgPolicy);
        validateFile(payload?.selfieFile, imgPolicy);
        validateFile(payload?.landDocFile, landPolicy);

        const req = {
            id: "vr" + Math.random().toString(36).slice(2, 8),
            uid: user.id,
            role: user.role,
            status: "pending",
            submittedAt: now(),
            updatedAt: now(),
            fields: {
                idNumber: idNumberRaw,
                bankName: bankNameRaw,
                bankNumber: bankNumberRaw,
                address: addressRaw,
                idCardName: payload?.idCardFile?.name || "",
                selfieName: payload?.selfieFile?.name || "",
                landDocName: payload?.landDocFile?.name || ""
            }
        };
        setDb((prev) => ({
            ...prev,
            verificationRequests: [...(prev.verificationRequests || []), req],
            users: prev.users.map((u) => (u.id === user.id ? {...u, verified: "pending"} : u))
        }));
        setUser((u) => (u && u.id === user.id ? {...u, verified: "pending"} : u));
        pushNotif(user.id, "ส่งคำขอยืนยันตัวตนแล้ว กำลังตรวจสอบ");
        return req.id;
    }

    function updateVerification(payload) {
        if (!user) throw new Error("กรุณาเข้าสู่ระบบ");
        const idNumberRaw = payload?.idNumber != null ? onlyDigits(payload.idNumber) : null;
        const bankNameRaw = payload?.bankName != null ? String(payload.bankName).trim() : null;
        const bankNumberRaw = payload?.bankNumber != null ? onlyDigits(payload.bankNumber) : null;
        const addressRaw = payload?.address != null ? (payload.address + "").replace(/[<>]/g, "") : null;

        if (idNumberRaw != null && !isValidThaiCitizenId(idNumberRaw)) throw new Error("เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลักและผ่านการตรวจสอบ");
        if (bankNameRaw != null && !isAllowedBank(bankNameRaw)) throw new Error("กรุณาเลือกธนาคารจากรายการที่กำหนด");
        if (bankNumberRaw != null && !isValidAccountNumber(bankNumberRaw)) throw new Error("เลขที่บัญชีต้องเป็นตัวเลข 10–12 หลัก");

        const imgPolicy = {
            allowedExts: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
            allowedTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
            maxMB: 5
        };
        const landPolicy = {
            allowedExts: ["jpg", "jpeg", "png", "webp", "heic", "heif", "pdf"],
            allowedTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"],
            maxMB: 10
        };
        validateFile(payload?.idCardFile, imgPolicy);
        validateFile(payload?.selfieFile, imgPolicy);
        validateFile(payload?.landDocFile, landPolicy);

        setDb((prev) => {
            const requests = [...(prev.verificationRequests || [])];
            const idxFromEnd = requests.slice().reverse().findIndex((r) => r.uid === user.id);
            const realIdx = idxFromEnd === -1 ? -1 : requests.length - 1 - idxFromEnd;
            if (realIdx === -1) throw new Error("ไม่พบบันทึกคำขอ");
            const cur = requests[realIdx];
            requests[realIdx] = {
                ...cur,
                updatedAt: now(),
                fields: {
                    ...cur.fields,
                    idNumber: idNumberRaw ?? cur.fields.idNumber,
                    bankName: bankNameRaw ?? cur.fields.bankName,
                    bankNumber: bankNumberRaw ?? cur.fields.bankNumber,
                    address: addressRaw ?? cur.fields.address,
                    idCardName: payload?.idCardFile?.name || cur.fields.idCardName,
                    selfieName: payload?.selfieFile?.name || cur.fields.selfieName,
                    landDocName: payload?.landDocFile?.name || cur.fields.landDocName
                }
            };
            return {...prev, verificationRequests: requests};
        });
        pushNotif(user.id, "อัปเดตเอกสารยืนยันตัวตนแล้ว");
    }

    function setVerificationStatus(uid, status) {
        const nextStatus = status === "approved" ? "verified" : "unverified";
        setDb((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === uid ? {...u, verified: nextStatus} : u)),
            verificationRequests: (prev.verificationRequests || []).map((r) =>
                r.uid === uid ? {...r, status, updatedAt: now()} : r
            )
        }));
        if (user && user.id === uid) setUser({...user, verified: nextStatus});
        if (nextStatus === "verified") pushNotif(uid, "บัญชีของคุณได้รับการยืนยันแล้ว");
    }

    function listUsers(filter = "all") {
        const all = db.users.map((u) => ({
            ...u,
            verificationStatus:
                u.verified === "verified" ? "approved" : u.verified === "pending" ? "pending" : "unsubmitted"
        }));
        if (filter === "all") return all;
        if (filter === "pending") return all.filter((u) => u.verificationStatus === "pending");
        if (filter === "approved") return all.filter((u) => u.verificationStatus === "approved");
        if (filter === "unsubmitted") return all.filter((u) => u.verificationStatus === "unsubmitted");
        return all;
    }

    /* -------------------- Farmer: Fields / Offers / Confirm -------------------- */
    function listFieldsByFarmer(fid) {
        return db.fields.filter((f) => f.farmerId === fid);
    }

    function isNewFieldSchema(input) {
        return (
            typeof input?.materialType === "string" &&
            input.materialType.trim() &&
            typeof input?.materialForm === "string" &&
            input.materialForm.trim() &&
            Number.isFinite(Number(input?.weightKg)) &&
            Number(input.weightKg) > 0
        );
    }

    function isLegacyFieldSchema(input) {
        return (
            typeof input?.name === "string" &&
            input.name.trim().length > 0 &&
            Number.isFinite(Number(input?.area)) &&
            Number(input.area) > 0 &&
            typeof input?.crop !== "undefined" &&
            typeof input?.province === "string" &&
            input.province.trim().length > 0
        );
    }

    function addField(input) {
        const farmerId = input?.farmerId;
        if (!farmerId) throw new Error("ต้องมี farmerId");

        const id = "f" + Math.random().toString(36).slice(2, 8);
        const createdAt = now();

        if (isNewFieldSchema(input)) {
            const name =
                (input.name && String(input.name).trim()) ||
                `แปลง-วัสดุ${input.materialType}-${input.materialForm}-${String(createdAt).slice(-5)}`;

            const f = {
                id,
                farmerId,
                name,
                materialType: String(input.materialType).trim(),
                materialForm: String(input.materialForm).trim(),
                weightKg: Number(input.weightKg),
                area: undefined,
                crop: undefined,
                province: undefined,
                biomass: 0,
                status: "NEW",
                createdAt,
                updatedAt: createdAt
            };
            setDb((d) => ({...d, fields: [...d.fields, f]}));
            pushNotif(farmerId, `สร้างแปลงใหม่: ${f.name}`);
            return f;
        }

        if (isLegacyFieldSchema(input)) {
            const nm = String(input.name || "").trim();
            const cr = String(input.crop || "").trim();
            const pv = String(input.province || "").trim();
            const ar = Number(input.area);
            const f = {
                id,
                farmerId,
                name: nm,
                area: ar,
                crop: cr,
                province: pv,
                materialType: undefined,
                materialForm: undefined,
                weightKg: undefined,
                biomass: 0,
                status: "NEW",
                createdAt,
                updatedAt: createdAt
            };
            setDb((d) => ({...d, fields: [...d.fields, f]}));
            pushNotif(farmerId, `สร้างแปลงใหม่: ${f.name}`);
            return f;
        }

        throw new Error("กรุณากรอกข้อมูลให้ครบ: (แบบใหม่) ประเภท, รูปแบบ, น้ำหนัก(กก.)  หรือ  (แบบเดิม) ชื่อแปลง, พื้นที่, พืช, จังหวัด");
    }

    function removeField(fieldId) {
        setDb((d) => {
            const fields = d.fields.filter((f) => f.id !== fieldId);
            const offers = (d.offers || []).filter((o) => o.fieldId !== fieldId);
            const jobs = (d.jobs || []).filter((j) => j.fieldId !== fieldId);
            return {...d, fields, offers, jobs};
        });
    }

    function updateField(fieldId, patch) {
        setDb((prev) => {
            const next = {...prev, fields: [...prev.fields]};
            const idx = next.fields.findIndex((f) => f.id === fieldId);
            if (idx === -1) throw new Error("ไม่พบแปลงนี้");

            const current = next.fields[idx];
            if (!user || user.role !== "farmer" || current.farmerId !== user.id) {
                throw new Error("คุณไม่มีสิทธิ์แก้ไขแปลงนี้");
            }
            if (current.status === "COMPLETED") {
                throw new Error("ไม่สามารถแก้ไขแปลงที่เสร็จสิ้นแล้วได้");
            }

            const candidate = {...current, ...patch};
            const newOK =
                typeof candidate.materialType === "string" && candidate.materialType.trim() &&
                typeof candidate.materialForm === "string" && candidate.materialForm.trim() &&
                Number.isFinite(Number(candidate.weightKg)) && Number(candidate.weightKg) > 0;

            if (newOK) {
                candidate.area = undefined;
                candidate.crop = undefined;
                candidate.province = undefined;
            } else {
                const legacyOK =
                    typeof candidate.name === "string" && candidate.name.trim() &&
                    Number.isFinite(Number(candidate.area)) && Number(candidate.area) > 0 &&
                    typeof candidate.crop !== "undefined" &&
                    typeof candidate.province === "string" && candidate.province.trim();

                if (!legacyOK) throw new Error("ข้อมูลไม่ครบ: เติม (ประเภท/รูปแบบ/น้ำหนัก) หรือใช้แบบเดิม (ชื่อ/พื้นที่/พืช/จังหวัด)");
            }

            candidate.updatedAt = now();
            next.fields[idx] = candidate;
            try {
                localStorage.setItem(DBKEY, JSON.stringify(next));
            } catch {
            }
            return next;
        });
    }

    function listOffers(fieldId) {
        return db.offers.filter((o) => o.fieldId === fieldId);
    }

    function confirmOffer(fieldId, offerId) {
        const offer = db.offers.find((o) => o.id === offerId);
        if (!offer) return;
        setDb((d) => {
            const fields = d.fields.map((f) => (f.id === fieldId ? {...f, status: "LOCKED"} : f));
            const job = {
                id: "j" + Math.random().toString(36).slice(2, 8),
                fieldId,
                farmerId: user.id,
                buyerId: offer.buyerId,
                status: JOB_STATUS.WAIT_PICKUP_PROPOSAL,
                price: offer.price,
                pickup: {when: null, confirmedByFarmer: false},
                rating: {farmerToBuyer: null, buyerToFarmer: null},
                photos: [],
                checkins: [],
                updatedAt: now()
            };
            const jobs = [...d.jobs, job];
            const offers = d.offers.filter((o) => o.fieldId !== fieldId);
            return {...d, fields, jobs, offers};
        });
        pushNotif(offer.buyerId, "เกษตรกรยืนยันข้อเสนอของคุณแล้ว");
    }

    /* -------------------- Buyer proposes / Farmer confirms pickup -------------------- */
    function buyerProposePickup({jobId, when}) {
        setDb((prev) => {
            const jobs = prev.jobs.map((j) =>
                j.id === jobId
                    ? {
                        ...j,
                        status: JOB_STATUS.WAIT_FARMER_CONFIRM,
                        pickup: {when, confirmedByFarmer: false},
                        updatedAt: now()
                    }
                    : j
            );
            const job = jobs.find((j) => j.id === jobId);
            return {
                ...prev,
                jobs,
                notifications: [
                    ...prev.notifications,
                    {
                        id: "n" + Math.random().toString(36).slice(2, 8),
                        userId: job.farmerId,
                        text: `ผู้รับซื้อเสนอนัดรับชีวมวล: ${new Date(when).toLocaleString("th-TH")}`,
                        read: false,
                        ts: now()
                    }
                ]
            };
        });
    }

    function farmerConfirmPickup({jobId}) {
        setDb((prev) => {
            const jobs = prev.jobs.map((j) =>
                j.id === jobId
                    ? {
                        ...j,
                        status: JOB_STATUS.SCHEDULED,
                        pickup: {...j.pickup, confirmedByFarmer: true},
                        updatedAt: now()
                    }
                    : j
            );
            const job = jobs.find((j) => j.id === jobId);
            const notifications = [
                ...prev.notifications,
                {
                    id: "n" + Math.random().toString(36).slice(2, 8),
                    userId: job?.buyerId,
                    text: "เกษตรกรยืนยันวันนัดแล้ว: งานถูกตั้งเป็น 'นัดรับแล้ว'",
                    read: false,
                    ts: now()
                }
            ];
            return {...prev, jobs, notifications};
        });
    }

    /* -------------------- Buyer completes (payment) + Carbon credit + Ratings -------------------- */
    function buyerCompleteJob({jobId}) {
        let nextBuyerId = null;
        let nextFarmerId = null;

        setDb((prev) => {
            const job = prev.jobs.find((j) => j.id === jobId);
            if (!job) return prev;

            const field = prev.fields.find((f) => f.id === job.fieldId);
            const tons = getFieldWeightTons(field);

            const moisturePercentage = prev?.settings?.carbon?.moisturePercentage ?? CARBON_CONFIG.defaultMoisturePercentage;
            const creditPricePerTon = prev?.settings?.carbon?.creditPricePerTon ?? CARBON_CONFIG.creditPricePerTon;
            const projectCosts = prev?.settings?.carbon?.projectCosts ?? CARBON_CONFIG.projectCosts;
            const farmerSharePercentage = prev?.settings?.carbon?.share?.farmer ?? CARBON_CONFIG.share.farmer;

            const calc = Number.isFinite(tons) && tons > 0
                ? calculateTVERCreditProfit({
                    wetWeightTons: tons,
                    moisturePercentage,
                    creditPricePerTon,
                    projectCosts,
                    farmerSharePercentage
                })
                : null;

            const jobs = prev.jobs.map((j) =>
                j.id === jobId
                    ? {
                        ...j,
                        status: JOB_STATUS.COMPLETED,
                        updatedAt: now(),
                        carbon: calc
                            ? {
                                inputs: calc.inputs,
                                dryWeightTons: calc.results.dryWeightTons,
                                totalCredits: Number(calc.results.totalCreditsGenerated.toFixed(6)),
                                componentsKgCO2e: calc.results.componentsKgCO2e,
                                allocation: {
                                    farmer: Number(calc.results.allocation.farmerCredits.toFixed(6)),
                                    buyer: Number(calc.results.allocation.buyerCredits.toFixed(6))
                                },
                                financials: calc.results.financials
                            }
                            : null
                    }
                    : j
            );

            const fields = prev.fields.map((f) => (f.id === job.fieldId ? {...f, status: "COMPLETED"} : f));

            let carbonWallet = {...prev.carbonWallet};
            let carbonHistory = {...prev.carbonHistory};

            if (calc) {
                const farmerAmount = Number(calc.results.allocation.farmerCredits.toFixed(6));
                const buyerAmount = Number(calc.results.allocation.buyerCredits.toFixed(6));

                carbonWallet[job.farmerId] = (carbonWallet[job.farmerId] || 0) + farmerAmount;
                carbonWallet[job.buyerId] = (carbonWallet[job.buyerId] || 0) + buyerAmount;

                const mkHist = (uid, role, amount) => ({
                    id: "cr" + Math.random().toString(36).slice(2, 8),
                    jobId,
                    role,
                    amount,
                    ts: now(),
                    details: {
                        dryWeightTons: calc.results.dryWeightTons,
                        totalCredits: calc.results.totalCreditsGenerated,
                        componentsKgCO2e: calc.results.componentsKgCO2e,
                        financials: calc.results.financials
                    }
                });

                carbonHistory[job.farmerId] = [...(carbonHistory[job.farmerId] || []), mkHist(job.farmerId, "farmer", farmerAmount)];
                carbonHistory[job.buyerId] = [...(carbonHistory[job.buyerId] || []), mkHist(job.buyerId, "buyer", buyerAmount)];
            }

            nextBuyerId = job.buyerId;
            nextFarmerId = job.farmerId;

            return {...prev, jobs, fields, carbonWallet, carbonHistory};
        });

        if (nextFarmerId) pushNotif(nextFarmerId, "ได้รับคาร์บอนเครดิตใหม่จากงานที่เสร็จสิ้น");
        if (nextBuyerId) pushNotif(nextBuyerId, "ได้รับคาร์บอนเครดิตใหม่จากงานที่เสร็จสิ้น");
    }

    function rateBuyer({jobId, score}) {
        const s = Math.max(1, Math.min(5, Number(score) || 0));
        setDb((prev) => {
            const jobs = prev.jobs.map((j) =>
                j.id === jobId ? {...j, rating: {...j.rating, farmerToBuyer: s}, updatedAt: now()} : j
            );
            const job = jobs.find((j) => j.id === jobId);
            const users = prev.users.map((u) => (u.id === job.buyerId ? {
                ...u,
                ratings: [...(u.ratings || []), s]
            } : u));
            return {...prev, jobs, users};
        });
    }

    function rateFarmer({jobId, score}) {
        const s = Math.max(1, Math.min(5, Number(score) || 0));
        setDb((prev) => {
            const jobs = prev.jobs.map((j) =>
                j.id === jobId ? {...j, rating: {...j.rating, buyerToFarmer: s}, updatedAt: now()} : j
            );
            const job = jobs.find((j) => j.id === jobId);
            const users = prev.users.map((u) => (u.id === job.farmerId ? {
                ...u,
                ratings: [...(u.ratings || []), s]
            } : u));
            return {...prev, jobs, users};
        });
    }

    function rejectOffer(offerId) {
        const off = db.offers.find((o) => o.id === offerId);
        setDb((d) => ({...d, offers: d.offers.filter((o) => o.id !== offerId)}));
        if (off) pushNotif(off.buyerId, "ข้อเสนอของคุณถูกปฏิเสธ");
    }

    /* -------------------- Buyer: Marketplace / Offer -------------------- */
    function listMarketFields() {
        return db.fields.filter((f) => f.status === "NEW" || f.status === "OFFERED");
    }

    function myOfferOn(fieldId, buyerId) {
        return db.offers.find((o) => o.fieldId === fieldId && o.buyerId === buyerId);
    }

    function createOrUpdateOffer({fieldId, buyerId, fixed = true}) {
        const buyer = db.users.find((u) => u.id === buyerId);
        if (!buyer) throw new Error("ไม่พบบัญชีผู้รับซื้อ");
        if (buyer.role !== "buyer") throw new Error("เฉพาะผู้รับซื้อเท่านั้นที่ทำรายการนี้ได้");

        const field = db.fields.find((f) => f.id === fieldId);
        if (!field) throw new Error("ไม่พบแปลงนี้");
        if (!["NEW", "OFFERED"].includes(field.status)) throw new Error("แปลงนี้ไม่พร้อมรับข้อเสนอ");

        const tons = getFieldWeightTons(field);
        if (!Number.isFinite(tons) || tons <= 0) throw new Error("แปลงนี้ยังไม่มีน้ำหนักที่ถูกต้อง กรุณาให้เกษตรกรกรอกข้อมูลน้ำหนัก");
        const schemeKey = schemeKeyForField(field);
        const {totalTHB, unitTHBPerKG} = calculateTieredPrice(tons, schemeKey);
        const p = totalTHB;

        setDb((prev) => {
            const exists = prev.offers.find((o) => o.fieldId === fieldId && o.buyerId === buyerId);
            let offers, fields, notifyText;

            if (exists) {
                offers = prev.offers.map((o) =>
                    o.id === exists.id ? {...o, price: p, fixed: !!fixed, schemeKey, unitTHBPerKG, tons, ts: now()} : o
                );
                fields = prev.fields;
                notifyText = "ผู้รับซื้อยืนยันการซื้อแบบราคา Fix (อัปเดต)";
            } else {
                const o = {
                    id: "o" + Math.random().toString(36).slice(2, 8),
                    fieldId,
                    buyerId,
                    price: p,
                    fixed: !!fixed,
                    schemeKey,
                    unitTHBPerKG,
                    tons,
                    ts: now()
                };
                offers = [...prev.offers, o];
                fields = prev.fields.map((f) => (f.id === fieldId ? {...f, status: "OFFERED"} : f));
                notifyText = "มีการเลือกซื้อแบบราคา Fix สำหรับแปลงของคุณ";
            }

            const f = prev.fields.find((x) => x.id === fieldId);
            const farmerId = f?.farmerId;

            const notifications = farmerId
                ? [
                    ...prev.notifications,
                    {
                        id: "n" + Math.random().toString(36).slice(2, 8),
                        userId: farmerId,
                        text: notifyText,
                        read: false,
                        ts: now()
                    }
                ]
                : prev.notifications;

            return {...prev, offers, fields, notifications};
        });
    }

    // ❗ FIX: มีเพียงตัวเดียวเท่านั้น
    function cancelOffer({fieldId, buyerId}) {
        setDb((prev) => {
            const offers = prev.offers.filter((o) => !(o.fieldId === fieldId && o.buyerId === buyerId));
            const hasOthers = offers.some((o) => o.fieldId === fieldId);
            const fields = hasOthers ? prev.fields : prev.fields.map((f) => (f.id === fieldId ? {
                ...f,
                status: "NEW"
            } : f));
            return {...prev, offers, fields};
        });
    }

    /* -------------------- Provider: Jobs -------------------- */
    function listOpenJobs() {
        return db.jobs.filter((j) => j.status === JOB_STATUS.WAIT_PROVIDER);
    }

    function acceptJob(jobId, providerId) {
        setDb((d) => ({
            ...d,
            jobs: d.jobs.map((j) => (j.id === jobId ? {...j, status: JOB_STATUS.ASSIGNED, providerId} : j))
        }));
        const j = db.jobs.find((x) => x.id === jobId);
        if (j) pushNotif(j.farmerId, "มีผู้ให้บริการรับงานของคุณแล้ว");
    }

    function providerDecline(jobId) {
        setDb((d) => ({
            ...d,
            jobs: d.jobs.map((j) => (j.id === jobId ? {...j, status: JOB_STATUS.WAIT_PROVIDER, providerId: null} : j))
        }));
    }

    function providerCheckin(jobId) {
        setDb((d) => ({
            ...d,
            jobs: d.jobs.map((j) => (j.id === jobId ? {...j, checkins: [...(j.checkins || []), now()]} : j))
        }));
    }

    function providerAddPhoto(jobId, dataUrl) {
        setDb((d) => ({
            ...d,
            jobs: d.jobs.map((j) => (j.id === jobId ? {...j, photos: [...(j.photos || []), dataUrl]} : j))
        }));
    }

    function finishJob(jobId) {
        const job = db.jobs.find((j) => j.id === jobId);
        setDb((d) => ({
            ...d,
            jobs: d.jobs.map((j) => (j.id === jobId ? {...j, status: JOB_STATUS.WAIT_PAYMENT} : j)),
            fields: job ? d.fields.map((f) => (f.id === job.fieldId ? {
                ...f,
                status: JOB_STATUS.WAIT_PAYMENT
            } : f)) : d.fields
        }));
        if (job) pushNotif(job.buyerId, "ผู้ให้บริการแจ้งจบงาน โปรดชำระเงิน");
    }

    const buyerPay = (jobId) => buyerCompleteJob({jobId});

    function rateProvider(providerId, score) {
        const s = Math.max(1, Math.min(5, Number(score) || 0));
        setDb((d) => ({
            ...d,
            users: d.users.map((u) => (u.id === providerId ? {...u, ratings: [...(u.ratings || []), s]} : u))
        }));
    }

    function avgProvider(providerId) {
        const p = db.users.find((u) => u.id === providerId);
        const arr = (p?.ratings || []).map(Number).filter((n) => Number.isFinite(n));
        if (!arr.length) return 0;
        return +((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2));
    }

    /* -------------------- UI helpers -------------------- */
     function setProfileModal(open) {
           setUi((u) => ({ ...u, profileModal: open, profileModalOpen: open }));
         }
     const openProfileModal  = React.useCallback(() => setProfileModal(true), []);
     const closeProfileModal = React.useCallback(() => setProfileModal(false), []);

    const setRatingModal = React.useCallback((v) => setUi((prev) => ({...prev, ratingModal: v ?? null})), []);

    function setCreditPopup(v) {
        setUi((u) => ({...u, creditPopup: v}));
    }

    /* -------------------- Developer Bypass -------------------- */
    function devLoginAs(role, opts = {}) {
        const {reuse = false} = opts || {};
        if (reuse) {
            const existing = db.users.find((u) => u.role === role && (u.isDev || u.name === `Dev ${role}`));
            if (existing) {
                setUser(existing);
                return existing;
            }
        }
        const temp = {
            id: "u" + Math.random().toString(36).slice(2, 8),
            role,
            name: `Dev ${role}`,
            phone: "0" + Math.floor(100000000 + Math.random() * 900000000),
            avatar: DEFAULT_AVATAR,
            verified: "unverified",
            isDev: true
        };
        setDb((d) => ({...d, users: [...d.users, temp]}));
        setUser(temp);
        return temp;
    }

    /* -------------------- Selectors -------------------- */
    const getFieldById = useCallback((id) => (db.fields || []).find((f) => f.id === id) || null, [db.fields]);
    const getJobById = useCallback((id) => (db.jobs || []).find((j) => j.id === id) || null, [db.jobs]);

    const enrichJob = useCallback((j) => {
        if (!j) return null;
        const field = getFieldById(j.fieldId);
        return {
            ...j,
            buyerName: displayName(j.buyerId),
            farmerName: displayName(j.farmerId),
            providerName: displayName(j.providerId),
            fieldName: field?.name || `แปลง ${j.fieldId?.slice(-4) || ""}`
        };
    }, [displayName, getFieldById]);

    const getCarbonHistoryEnriched = useCallback((uid) => {
        const rows = (db.carbonHistory?.[uid] || []);
        return rows.map((rec) => {
            const job = getJobById(rec.jobId);
            const field = job ? getFieldById(job.fieldId) : null;

            const buyerId = rec.buyerId ?? job?.buyerId ?? null;
            const farmerId = rec.farmerId ?? job?.farmerId ?? null;
            const providerId = rec.providerId ?? job?.providerId ?? null;

            const buyerName = rec.buyerName || displayName(buyerId);
            const farmerName = rec.farmerName || displayName(farmerId);
            const providerName = rec.providerName || displayName(providerId);

            const fieldName = field?.name || (job?.fieldId ? `แปลง ${job.fieldId.slice(-4)}` : "");

            const type = rec.type || ((typeof rec.amount === "number" && rec.amount >= 0) ? "earn" : "spend");

            return {...rec, type, buyerId, farmerId, providerId, buyerName, farmerName, providerName, fieldName};
        });
    }, [db.carbonHistory, getJobById, getFieldById, displayName]);

    const listJobsByFarmer = useCallback((farmerId, opt = {}) => {
        const arr = (db.jobs || []).filter(j => j.farmerId === farmerId);
        if (opt.status) return arr.filter(j => j.status === opt.status);
        return arr;
    }, [db.jobs]);

    const getNextPickupForFarmer = useCallback((farmerId) => {
        const waiting = (db.jobs || [])
            .filter(j => j.farmerId === farmerId && j.pickup?.when && [JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED].includes(j.status))
            .slice()
            .sort((a, b) => (a.pickup.when || 0) - (b.pickup.when || 0));
        return waiting[0] || null;
    }, [db.jobs]);

    const listCompletedJobsForFarmer = useCallback((farmerId, {order = "desc"} = {}) => {
        const myFieldIds = (db.fields || []).filter(f => f.farmerId === farmerId).map(f => f.id);
        const done = (db.jobs || []).filter(j => myFieldIds.includes(j.fieldId) && j.status === JOB_STATUS.COMPLETED);
        const sort = done.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
        return order === "asc" ? sort.slice().reverse() : sort;
    }, [db.jobs, db.fields]);

    const getJobByField = useCallback((fieldId) => (db.jobs || []).find(j => j.fieldId === fieldId) || null, [db.jobs]);

    const getBuyerRatingStats = useCallback((buyerId) => {
        const scores = (db.jobs || [])
            .filter(j => j.buyerId === buyerId && j.rating && j.rating.farmerToBuyer != null)
            .map(j => Number(j.rating.farmerToBuyer) || 0);
        const count = scores.length;
        const avg = count ? scores.reduce((a, b) => a + b, 0) / count : 0;
        return {count, avg};
    }, [db.jobs]);

    const getFarmerRatingStats = useCallback((farmerId) => {
        const scores = (db.jobs || [])
            .filter(j => j.farmerId === farmerId && j.rating && j.rating.buyerToFarmer != null)
            .map(j => Number(j.rating.buyerToFarmer) || 0);
        const count = scores.length;
        const avg = count ? scores.reduce((a, b) => a + b, 0) / count : 0;
        return {count, avg};
    }, [db.jobs]);

    const filePolicies = useMemo(() => ({
        idCard: {
            ext: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
            mime: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
            maxMB: 5
        },
        selfie: {
            ext: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
            mime: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
            maxMB: 5
        },
        landDoc: {
            ext: ["jpg", "jpeg", "png", "webp", "heic", "heif", "pdf"],
            mime: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"],
            maxMB: 10
        }
    }), []);
    const validateUpload = useCallback((file, key) => {
        const pol = filePolicies?.[key];
        if (!pol) return {ok: true};
        try {
            validateFile(file, pol);
            return {ok: true};
        } catch (e) {
            return {ok: false, reason: e?.message || "ไฟล์ไม่ผ่านเงื่อนไข"};
        }
    }, [filePolicies]);

    const PAGE_SIZE_DEFAULT = 3;
    const PAGE_WINDOW = 5;

    const fetchCompletedJobsForBuyer = useCallback(async ({buyerId, page = 1, pageSize = PAGE_SIZE_DEFAULT} = {}) => {
        if (!buyerId) return {items: [], page: 1, pageSize, total: 0, totalPages: 1};
        const doneStatus = JOB_STATUS?.COMPLETED || "COMPLETED";
        const list = (db.jobs || [])
            .filter((j) => j.buyerId === buyerId && j.status === doneStatus)
            .slice()
            .sort((a, b) => (b?.updatedAt || b?.createdAt || 0) - (a?.updatedAt || a?.createdAt || 0));
        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const safePage = Math.min(Math.max(1, page), totalPages);
        const start = (safePage - 1) * pageSize;
        const items = list.slice(start, start + pageSize).map(enrichJob);
        return {items, page: safePage, pageSize, total, totalPages};
    }, [db.jobs, enrichJob]);

    const selectUserById = useCallback((id) => (db.users || []).find(u => u.id === id) || null, [db.users]);
    const selectFieldById = useCallback((id) => (db.fields || []).find(f => f.id === id) || null, [db.fields]);
    const selectBuyerJobs = useCallback((buyerId) => (db.jobs || []).filter(j => j.buyerId === buyerId), [db.jobs]);
    const selectBuyerCompletedJobs = useCallback((buyerId) => selectBuyerJobs(buyerId).filter(j => j.status === JOB_STATUS.COMPLETED), [selectBuyerJobs]);
    const selectBuyerActiveJobs = useCallback((buyerId) => {
        const active = new Set([JOB_STATUS.WAIT_PICKUP_PROPOSAL, JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED]);
        return selectBuyerJobs(buyerId).filter(j => active.has(j.status));
    }, [selectBuyerJobs]);
    const selectBuyerNextPickup = useCallback((buyerId) => {
        const list = selectBuyerJobs(buyerId)
            .filter(j => j.pickup?.when && [JOB_STATUS.WAIT_FARMER_CONFIRM, JOB_STATUS.SCHEDULED].includes(j.status))
            .slice()
            .sort((a, b) => (a.pickup.when || 0) - (b.pickup.when || 0));
        return list[0] || null;
    }, [selectBuyerJobs]);
    const selectOpenFieldsForBuyer = useCallback((buyerId) => {
        const listed = typeof listMarketFields === "function" ? listMarketFields() : (db.fields || []);
        const takenFieldIds = new Set((db.jobs || []).map(j => j.fieldId));
        return listed.filter(f => !takenFieldIds.has(f.id)).slice().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    }, [db.fields, db.jobs, listMarketFields]);
    const selectTotalSpentByBuyer = useCallback((buyerId) => {
        return selectBuyerJobs(buyerId)
            .filter(j => [JOB_STATUS.SCHEDULED, JOB_STATUS.COMPLETED].includes(j.status))
            .reduce((sum, j) => sum + (Number(j.price) || 0), 0);
    }, [selectBuyerJobs]);
    const selectDistinctSuppliersByBuyer = useCallback((buyerId) => new Set(selectBuyerJobs(buyerId).map(j => j.farmerId)).size, [selectBuyerJobs]);
    const selectFarmerRatingsMap = useCallback(() => {
        const acc = new Map();
        (db.jobs || []).forEach(j => {
            const s = j?.rating?.buyerToFarmer;
            if (j?.farmerId != null && s != null) {
                const prev = acc.get(j.farmerId) || {sum: 0, count: 0};
                acc.set(j.farmerId, {sum: prev.sum + Number(s || 0), count: prev.count + 1});
            }
        });
        return acc;
    }, [db.jobs]);
    const selectFarmerRating = useCallback((farmerId) => {
        const m = selectFarmerRatingsMap();
        const v = m.get(farmerId);
        return v ? {avg: v.count ? v.sum / v.count : 0, count: v.count} : {avg: 0, count: 0};
    }, [selectFarmerRatingsMap]);
    const selectBuyerRatingStats = useCallback((buyerId) => {
        const scores = (db.jobs || [])
            .filter(j => j.buyerId === buyerId && j.rating && j.rating.farmerToBuyer != null)
            .map(j => Number(j.rating.farmerToBuyer) || 0);
        const count = scores.length;
        const avg = count ? scores.reduce((a, b) => a + b, 0) / count : 0;
        return {avg, count};
    }, [db.jobs]);
    const selectTotalBuyerCredits = useCallback((buyerId) => {
        let total = 0;
        for (const j of selectBuyerCompletedJobs(buyerId)) {
            const buyerCredits = Number(j?.carbon?.allocation?.buyer) || 0;
            const fallbackTotal = Number(j?.carbon?.totalCredits ?? j?.carbon?.results?.totalCreditsGenerated) || 0;
            const fallbackFarmer = Number(j?.carbon?.allocation?.farmer) || 0;
            total += buyerCredits || Math.max(fallbackTotal - fallbackFarmer, 0);
        }
        return total;
    }, [selectBuyerCompletedJobs]);

    /* -------------------- Public value -------------------- */
    const value = {
        // core state
        db,
        setDb,
        user,
        setUser,
        ui,
        // OTP/Auth
        authStatus,
        error,
        cooldown,
        canResendOtp,
        isOtpSent,
        clearError: () => setError(""),
        startCooldown,
        sendOTP,
        register,
        login,
        logout,
        isValidPhone,
        isValidOtp,
        onlyDigits,
        // Lists/helpers
        provinces: () => provincesTH,
        banks: () => BANKS_TH,
        northProvinces: () => NORTHERN_PROVINCES,              // ⬅️ เพิ่มตรงนี้
        amphoeOf: (province) => AMPHE_MAP[province] || [],     // ⬅️ และตรงนี้
        // Verification
        filePolicies,
        validateUpload,
        getVerificationStatus,
        submitVerification,
        updateVerification,
        setVerificationStatus,
        submitBuyerVerification: (args) => {
            const {fullName, citizenId, idFront, idBack, address = "", bankName = "", bankNumber = ""} = args || {};
            const idRaw = onlyDigits(citizenId || "");
            if (!isValidThaiCitizenId(idRaw)) throw new Error("เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลักและผ่านการตรวจสอบ");
            const bankNameRaw = String(bankName || "").trim();
            if (bankNameRaw && !isAllowedBank(bankNameRaw)) throw new Error("กรุณาเลือกธนาคารจากรายการที่กำหนด");
            const bankNumberRaw = onlyDigits(bankNumber || "");
            if (bankNumberRaw && !isValidAccountNumber(bankNumberRaw)) throw new Error("เลขที่บัญชีต้องเป็นตัวเลข 10–12 หลัก");
            const addrRaw = (address || "").replace(/[<>]/g, "");
            const imgPolicy = {
                allowedExts: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
                allowedTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
                maxMB: 5
            };
            validateFile(idFront, imgPolicy);
            validateFile(idBack, imgPolicy);
            const payload = {
                idNumber: idRaw,
                bankName: bankNameRaw,
                bankNumber: bankNumberRaw,
                address: addrRaw,
                idCardFile: idFront || null,
                selfieFile: idBack || null
            };
            if (fullName && user) {
                setDb((prev) => ({
                    ...prev,
                    users: prev.users.map((u) => (u.id === user.id ? {...u, name: fullName} : u))
                }));
                setUser((u) => (u ? {...u, name: fullName} : u));
            }
            return submitVerification(payload);
        },
        listUsers,
        // Farmer
        listFieldsByFarmer,
        addField,
        removeField,
        listOffers,
        confirmOffer,
        rejectOffer,
        updateField,
        // Buyer
        listMarketFields,
        myOfferOn,
        createOrUpdateOffer,
        cancelOffer,
        buyerPay,
        fetchCompletedJobsForBuyer,
        PAGE_SIZE_DEFAULT,
        PAGE_WINDOW,
        // Provider
        listOpenJobs,
        acceptJob,
        finishJob,
        providerDecline,
        providerCheckin,
        providerAddPhoto,
        avgProvider,
        rateProvider,
        // Profile
        editProfile,
        // Flow controls
        farmerConfirmPickup,
        buyerProposePickup,
        buyerCompleteJob,
        rateBuyer,
        rateFarmer,
        // Selectors
        getUserById,
        getFieldById,
        getJobByField,
        displayName,
        enrichJob,
        getCarbonHistoryEnriched,
        listJobsByFarmer,
        listCompletedJobsForFarmer,
        getNextPickupForFarmer,
        getBuyerRatingStats,
        getFarmerRatingStats,
        selectUserById,
        selectFieldById,
        selectBuyerJobs,
        selectBuyerActiveJobs,
        selectBuyerCompletedJobs,
        selectBuyerNextPickup,
        selectOpenFieldsForBuyer,
        selectTotalSpentByBuyer,
        selectDistinctSuppliersByBuyer,
        selectFarmerRatingsMap,
        selectFarmerRating,
        selectBuyerRatingStats,
        selectTotalBuyerCredits,
        // UI
        openChat,
        closeChat,
        openChatWith,
        setActiveChat,
        listChats,
        findOrCreateChat,
        sendMessage,
        // Notifications (ตกหล่น)
        pushNotif,
        unreadCount,
        markAllRead,
        openNotif,
        closeNotif,
        setProfileModal,
        openProfileModal,
        setRatingModal,
        setCreditPopup,
        // Chat API/Selectors ใหม่
        getChatById,
        chatOtherName,
        getChatLastMessage,
        isChatUnread,
        markChatSeen,
        deleteMessage,
        // Dev
        devLoginAs,
        // Status
        JOB_STATUS
    };


    /* ---------- DEBUG BRIDGE ---------- */
    useEffect(() => {
        if (typeof window === "undefined") return;
        const api = {
            get state() {
                return {db, user, ui};
            },
            selectOpenFieldsForBuyer, listMarketFields, JOB_STATUS,
            selectUserById, selectFieldById, getJobById,
            addField, confirmOffer, createOrUpdateOffer, cancelOffer
        };
        window.app = api;
    }, [
        db, user, ui,
        selectOpenFieldsForBuyer, listMarketFields,
        selectUserById, selectFieldById, getJobById,
        addField, confirmOffer, createOrUpdateOffer, cancelOffer
    ]);

    return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}