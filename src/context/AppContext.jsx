import React, {createContext, useContext, useEffect, useState} from "react";

/* -------------------- Mock Seed & Local Storage Helpers -------------------- */
const DBKEY = "kg_v4_db";
const now = () => Date.now();

// รายชื่อจังหวัดไทย (ครบ)
const provincesTH = [
    "กรุงเทพมหานคร", "กระบี่", "กาญจนบุรี", "กาฬสินธุ์", "กำแพงเพชร", "ขอนแก่น", "จันทบุรี", "ฉะเชิงเทรา", "ชลบุรี", "ชัยนาท", "ชัยภูมิ", "ชุมพร", "เชียงราย", "เชียงใหม่", "ตรัง", "ตราด", "ตาก", "นครนายก", "นครปฐม", "นครพนม", "นครราชสีมา", "นครศรีธรรมราช", "นครสวรรค์", "นนทบุรี", "นราธิวาส", "น่าน", "บึงกาฬ", "บุรีรัมย์", "ปทุมธานี", "ประจวบคีรีขันธ์", "ปราจีนบุรี", "ปัตตานี", "พระนครศรีอยุธยา", "พะเยา", "พังงา", "พัทลุง", "พิจิตร", "พิษณุโลก", "เพชรบุรี", "เพชรบูรณ์", "แพร่", "ภูเก็ต", "มหาสารคาม", "มุกดาหาร", "แม่ฮ่องสอน", "ยโสธร", "ยะลา", "ร้อยเอ็ด", "ระนอง", "ระยอง", "ราชบุรี", "ลพบุรี", "ลำปาง", "ลำพูน", "เลย", "ศรีสะเกษ", "สกลนคร", "สงขลา", "สตูล", "สมุทรปราการ", "สมุทรสงคราม", "สมุทรสาคร", "สระแก้ว", "สระบุรี", "สิงห์บุรี", "สุโขทัย", "สุพรรณบุรี", "สุราษฎร์ธานี", "สุรินทร์", "หนองคาย", "หนองบัวลำภู", "อ่างทอง", "อุดรธานี", "อุตรดิตถ์", "อุทัยธานี", "อุบลราชธานี"
];

// รายชื่อธนาคารไทย (ครบ)
const BANKS_TH = [
    "กรุงเทพ", "กสิกรไทย", "ไทยพาณิชย์", "กรุงไทย", "ทหารไทยธนชาต (TTB)", "กรุงศรีอยุธยา",
    "ออมสิน", "ธ.ก.ส.", "ยูโอบี", "ซีไอเอ็มบี ไทย", "ทิสโก้", "เกียรตินาคินภัทร",
    "ไทยเครดิต", "แลนด์แอนด์เฮ้าส์", "ไอซีบีซี (ไทย)", "สแตนดาร์ดชาร์เตอร์ด (ไทย)",
    "เมกะ สากลพาณิชย์", "ซิตี้แบงก์", "ดอยซ์แบงก์"
];

function loadDB() {
    const exists = localStorage.getItem(DBKEY);
    if (exists) return JSON.parse(exists);
    const db = {
        users: [
            {
                id: "u1",
                role: "farmer",
                name: "สมชาย เกษตรดี",
                phone: "0800000001",
                avatar: "https://i.pravatar.cc/100?img=12",
                verified: 'unverified'
            },
            {
                id: "u2",
                role: "provider",
                name: "วิชัย บริการ",
                phone: "0800000002",
                avatar: "https://i.pravatar.cc/100?img=22",
                ratings: [5, 4.5, 4.2],
                verified: 'unverified'
            },
            {
                id: "u3",
                role: "buyer",
                name: "โรงงาน A",
                phone: "0800000003",
                avatar: "https://i.pravatar.cc/100?img=32",
                verified: 'unverified'
            },
        ],
        fields: [],
        offers: [],
        jobs: [],
        notifications: [],
        chats: [],
        carbonWallet: {},
        carbonHistory: {},
        verificationRequests: [], // <-- new for KYC requests
        otp: {}, // phone -> code
    };
    localStorage.setItem(DBKEY, JSON.stringify(db));
    return db;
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
    COMPLETED: "COMPLETED",
};

/* -------------------- Context -------------------- */
const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export function AppProvider({children}) {
    const [db, setDb] = useState(loadDB());
    const [user, setUser] = useState(JSON.parse(localStorage.getItem("kg_v4_auth") || "null"));
    const [ui, setUi] = useState({
        notifOpen: false,
        showChat: false,
        profileModal: false,
        ratingModal: null,
        creditPopup: null
    });

    useEffect(() => {
        saveDB(db);
    }, [db]);
    useEffect(() => {
        user ? localStorage.setItem("kg_v4_auth", JSON.stringify(user)) : localStorage.removeItem("kg_v4_auth");
    }, [user]);

    /* --------- OTP / Auth (แก้บั๊ก Register + Login ให้แน่นขึ้น) --------- */
    function sendOTP(phone) {
        const ph = onlyDigits(phone);
        if (!/^\d{10}$/.test(ph)) throw new Error("เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก");
        const code = (Math.floor(100000 + Math.random() * 900000)).toString();
        setDb(d => ({...d, otp: {...d.otp, [ph]: code}}));
        return code;
    }

    async function register({role = "farmer", firstName = "", lastName = "", dob = "", phone = "", email = ""}) {
        const ph = String(phone).trim();
        if (!ph) throw new Error("กรุณากรอกเบอร์โทรศัพท์");
        if (db.users.some(u => u.phone === ph)) {
            throw new Error("หมายเลขนี้ถูกใช้งานแล้ว");
        }
        const fn = String(firstName || "").trim();
        const ln = String(lastName || "").trim();
        const nm = `${fn} ${ln}`.trim() || "ผู้ใช้ใหม่";
        const id = "u" + Math.random().toString(36).slice(2, 8);
        const avatar = `https://i.pravatar.cc/100?u=${ph}`;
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
            verified: 'unverified',
            ...(role === "provider" ? {ratings: []} : {})
        };
        setDb(d => {
            const next = {...d, users: [...d.users, u]};
            try {
                localStorage.setItem(DBKEY, JSON.stringify(next));
            } catch {
            }
            return next;
        });
        return u;
    }

    async function login({phone, otp}) {
        const ph = onlyDigits(phone);
        // OTP ต้องอ่านจาก state ปัจจุบันเท่านั้น (ล่าสุดเสมอ)
        const code = db.otp[ph];
        if (!code || code !== otp) throw new Error("OTP ไม่ถูกต้อง");
        // รายชื่อผู้ใช้อ่านจาก localStorage สุดสด หากไม่มีให้ fallback เป็น state
        let snapshot = null;
        try {
            snapshot = JSON.parse(localStorage.getItem(DBKEY) || 'null');
        } catch {
        }
        const users = (snapshot && Array.isArray(snapshot.users)) ? snapshot.users : db.users;
        const u = users.find(u => u.phone === ph);
        if (!u) throw new Error("ไม่พบบัญชีผู้ใช้");
        setUser(u);
        // เคลียร์ OTP หลังใช้
        setDb(d => {
            const o = {...d.otp};
            delete o[ph];
            return {...d, otp: o};
        });
        return u;
    }

    function logout() {
        setUser(null);
        setUi({notifOpen: false, showChat: false, profileModal: false, ratingModal: null, creditPopup: null});
    }

    /* --------- Notifications --------- */
    function pushNotif(userId, text) {
        setDb(d => ({
            ...d,
            notifications: [...d.notifications, {
                id: "n" + Math.random().toString(36).slice(2, 8),
                userId,
                text,
                read: false,
                ts: now()
            }]
        }));
    }

    function unreadCount(userId) {
        return db.notifications.filter(n => n.userId === userId && !n.read).length;
    }

    function openNotif() {
        setUi(u => ({...u, notifOpen: true}));
        markAllRead(user?.id);
    }

    function closeNotif() {
        setUi(u => ({...u, notifOpen: false}));
    }

    function markAllRead(userId) {
        if (!userId) return;
        setDb(d => ({...d, notifications: d.notifications.map(n => n.userId === userId ? {...n, read: true} : n)}));
    }

    /* --------- Chat --------- */
    function listChats() {
        return db.chats.filter(c => c.members.includes(user?.id));
    }

    function findOrCreateChat(withUserId) {
        let c = db.chats.find(x => x.members.length === 2 && x.members.includes(user.id) && x.members.includes(withUserId));
        if (!c) {
            c = {id: "c" + Math.random().toString(36).slice(2, 8), members: [user.id, withUserId], messages: []};
            setDb(d => ({...d, chats: [...d.chats, c]}));
        }
        return c.id;
    }

    function sendMessage(chatId, text) {
        if (!text.trim()) return;
        setDb(d => {
            const chats = d.chats.map(c => c.id === chatId ? {
                ...c,
                messages: [...c.messages, {from: user.id, text, ts: now()}]
            } : c);
            return {...d, chats};
        });
    }

    function openChat() {
        setUi(u => ({...u, showChat: true}));
    }

    function closeChat() {
        setUi(u => ({...u, showChat: false}));
    }

    /* --------- Profiles --------- */
    function editProfile({name, phone, avatarFile}) {
        setDb(d => {
            const users = d.users.map(u => {
                if (u.id !== user.id) return u;
                const next = {...u, name, phone};
                if (avatarFile) {
                    const fr = new FileReader();
                    fr.onload = () => {
                        setDb(dd => ({...dd, users: dd.users.map(x => x.id === u.id ? {...x, avatar: fr.result} : x)}));
                        setUser(su => ({...su, avatar: fr.result}));
                    };
                    fr.readAsDataURL(avatarFile);
                }
                return next;
            });
            return {...d, users};
        });
        setUser(su => ({...su, name, phone}));
    }

    /* --------- Verification (KYC) --------- */
    function getVerificationStatus(uid) {
        const u = db.users.find(x => x.id === (uid || user?.id));
        return u?.verified || 'unverified';
    }

    function submitVerification(payload) {
        if (!user) throw new Error('กรุณาเข้าสู่ระบบ');
        // ---------- Normalize fields ----------
        const idNumberRaw = onlyDigits(payload?.idNumber);
        const bankNameRaw = String(payload?.bankName || "").trim();
        const bankNumberRaw = onlyDigits(payload?.bankNumber);
        const addressRaw = sanitizeText(payload?.address);

        // ---------- Validate ----------
        if (!isValidThaiCitizenId(idNumberRaw)) throw new Error("เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลักและผ่านการตรวจสอบ");
        if (!isAllowedBank(bankNameRaw)) throw new Error("กรุณาเลือกธนาคารจากรายการที่กำหนด");
        if (!isValidAccountNumber(bankNumberRaw)) throw new Error("เลขที่บัญชีต้องเป็นตัวเลข 10–12 หลัก");

        // ---------- Validate files ----------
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
            id: 'vr' + Math.random().toString(36).slice(2, 8),
            uid: user.id,
            role: user.role,
            status: 'pending', // pending | approved | rejected
            submittedAt: now(),
            updatedAt: now(),
            fields: {
                idNumber: idNumberRaw,
                bankName: bankNameRaw,
                bankNumber: bankNumberRaw,
                address: addressRaw,
                idCardName: payload?.idCardFile?.name || "",
                selfieName: payload?.selfieFile?.name || "",
                landDocName: payload?.landDocFile?.name || "",
            }
        };
        setDb(prev => ({
            ...prev,
            verificationRequests: [...(prev.verificationRequests || []), req],
            users: prev.users.map(u => u.id === user.id ? {...u, verified: 'pending'} : u)
        }));
        setUser(u => u && u.id === user.id ? {...u, verified: 'pending'} : u);
        pushNotif(user.id, 'ส่งคำขอยืนยันตัวตนแล้ว กำลังตรวจสอบ');
        return req.id;
    }

    function updateVerification(payload) {
        if (!user) throw new Error('กรุณาเข้าสู่ระบบ');
        // ---------- Normalize and validate only when field is provided ----------
        const idNumberRaw = payload?.idNumber != null ? onlyDigits(payload.idNumber) : null;
        const bankNameRaw = payload?.bankName != null ? String(payload.bankName).trim() : null;
        const bankNumberRaw = payload?.bankNumber != null ? onlyDigits(payload.bankNumber) : null;
        const addressRaw = payload?.address != null ? sanitizeText(payload.address) : null;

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

        setDb(prev => {
            const requests = [...(prev.verificationRequests || [])];
            const idxFromEnd = requests.slice().reverse().findIndex(r => r.uid === user.id);
            const realIdx = idxFromEnd === -1 ? -1 : (requests.length - 1 - idxFromEnd);
            if (realIdx === -1) throw new Error('ไม่พบบันทึกคำขอ');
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
                    landDocName: payload?.landDocFile?.name || cur.fields.landDocName,
                }
            };
            return {...prev, verificationRequests: requests};
        });
        pushNotif(user.id, 'อัปเดตเอกสารยืนยันตัวตนแล้ว');
    }

    // Admin/Dev helper: approve/reject verification
    function setVerificationStatus(uid, status) { // 'approved' | 'rejected'
        const nextStatus = status === 'approved' ? 'verified' : 'unverified';
        setDb(prev => ({
            ...prev,
            users: prev.users.map(u => u.id === uid ? {...u, verified: nextStatus} : u),
            verificationRequests: (prev.verificationRequests || []).map(r => r.uid === uid ? {
                ...r,
                status,
                updatedAt: now()
            } : r)
        }));
        if (user && user.id === uid) setUser({...user, verified: nextStatus});
        if (nextStatus === 'verified') pushNotif(uid, 'บัญชีของคุณได้รับการยืนยันแล้ว');
    }

    /* --------- Admin: List all users with verification status --------- */
    function listUsers(filter = "all") {
        // Normalize status to: pending | approved | unsubmitted
        const all = db.users.map(u => ({
            ...u,
            verificationStatus: u.verified === 'verified' ? 'approved' : (u.verified === 'pending' ? 'pending' : 'unsubmitted')
        }));
        if (filter === 'all') return all;
        if (filter === 'pending') return all.filter(u => u.verificationStatus === 'pending');
        if (filter === 'approved') return all.filter(u => u.verificationStatus === 'approved');
        if (filter === 'unsubmitted') return all.filter(u => u.verificationStatus === 'unsubmitted');
        return all;
    }

    /* --------- Buyer-specific Verification helper --------- */
    function submitBuyerVerification({
                                         fullName,
                                         citizenId,
                                         idFront,
                                         idBack,
                                         address = '',
                                         bankName = '',
                                         bankNumber = ''
                                     } = {}) {
        // ปรับข้อมูลจากฟอร์มของ Buyer ให้เข้ากับสัญญาเดิมของ submitVerification
        // Normalization and validation
        const idRaw = onlyDigits(citizenId || "");
        if (!isValidThaiCitizenId(idRaw)) throw new Error("เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลักและผ่านการตรวจสอบ");

        const bankNameRaw = String(bankName || "").trim();
        if (bankNameRaw && !isAllowedBank(bankNameRaw)) throw new Error("กรุณาเลือกธนาคารจากรายการที่กำหนด");

        const bankNumberRaw = onlyDigits(bankNumber || "");
        if (bankNumberRaw && !isValidAccountNumber(bankNumberRaw)) throw new Error("เลขที่บัญชีต้องเป็นตัวเลข 10–12 หลัก");

        const addrRaw = sanitizeText(address || "");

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
            selfieFile: idBack || null,
        };
        // อัปเดตชื่อในโปรไฟล์ตามที่ผู้ใช้กรอก (ถ้ามี)
        if (fullName && user) {
            setDb(prev => ({
                ...prev,
                users: prev.users.map(u => u.id === user.id ? {...u, name: fullName} : u)
            }));
            setUser(u => u ? {...u, name: fullName} : u);
        }
        return submitVerification(payload);
    }

    // ---------- Validation Helpers (KYC) ----------
    const onlyDigits = (v) => String(v || "").replace(/\D/g, "");

    // 13-digit Thai Citizen ID checksum validation
    function isValidThaiCitizenId(id) {
        const s = onlyDigits(id);
        if (s.length !== 13) return false;
        let sum = 0;
        for (let i = 0; i < 12; i++) sum += Number(s[i]) * (13 - i);
        const check = (11 - (sum % 11)) % 10;
        return check === Number(s[12]);
    }

    function isAllowedBank(name) {
        const n = String(name || "").trim();
        return !n || BANKS_TH.includes(n);
    }

    function isValidAccountNumber(n) {
        const s = onlyDigits(n);
        // ธนาคารไทยส่วนใหญ่ 10-12 หลัก (อนุโลม 10-12)
        return s.length === 0 || (s.length >= 10 && s.length <= 12);
    }

    function sanitizeText(s) {
        return String(s || "").replace(/[<>]/g, ""); // กัน markup ง่ายๆ
    }

    function validateFile(file, {allowedExts = [], allowedTypes = [], maxMB = 5} = {}) {
        if (!file) return {ok: true, safeName: ""};
        const name = String(file.name || "");
        const size = Number(file.size || 0);
        const type = String(file.type || "");

        const ext = name.toLowerCase().split(".").pop() || "";
        const okExt = allowedExts.length ? allowedExts.includes(ext) : true;
        const okType = allowedTypes.length ? allowedTypes.includes(type) : true;

        if (!okExt || !okType) {
            throw new Error("ชนิดไฟล์ไม่ถูกต้อง");
        }
        if (size > maxMB * 1024 * 1024) {
            throw new Error(`ไฟล์มีขนาดเกิน ${maxMB}MB`);
        }
        return {ok: true, safeName: name};
    }

    /* --------- Farmer: Fields / Offers / Confirm --------- */
    function listFieldsByFarmer(fid) {
        return db.fields.filter(f => f.farmerId === fid);
    }

    function addField({farmerId, name, area, crop, province}) {
        const nm = String(name || "").trim();
        const cr = String(crop || "").trim();
        const pv = String(province || "").trim();
        const ar = Number(area);
        if (!nm || !cr || !pv || !Number.isFinite(ar) || ar <= 0) {
            throw new Error("กรุณากรอกข้อมูลให้ครบ: ชื่อแปลง, พื้นที่ (มากกว่า 0), พืช/ชีวมวล และ จังหวัด");
        }
        const f = {
            id: "f" + Math.random().toString(36).slice(2, 8),
            farmerId,
            name: nm,
            area: ar,
            crop: cr,
            province: pv,
            biomass: 0,
            status: "NEW"
        };
        setDb(d => ({...d, fields: [...d.fields, f]}));
        pushNotif(farmerId, `สร้างแปลงใหม่: ${f.name}`);
    }

    function removeField(fieldId) {
        setDb(d => {
            const fields = d.fields.filter(f => f.id !== fieldId);
            const offers = (d.offers || []).filter(o => o.fieldId !== fieldId);
            const jobs = (d.jobs || []).filter(j => j.fieldId !== fieldId);
            return {...d, fields, offers, jobs};
        });
    }

    // อัปเดตข้อมูลแปลง (เฉพาะเจ้าของแปลง และต้องไม่เป็นสถานะ COMPLETED)
    function updateField(fieldId, patch) {
        setDb(prev => {
            const next = {...prev, fields: [...prev.fields]};
            const idx = next.fields.findIndex(f => f.id === fieldId);
            if (idx === -1) throw new Error("ไม่พบแปลงนี้");

            const current = next.fields[idx];
            // ต้องเป็นเกษตรกรเจ้าของแปลง
            if (!user || user.role !== "farmer" || current.farmerId !== user.id) {
                throw new Error("คุณไม่มีสิทธิ์แก้ไขแปลงนี้");
            }
            // ห้ามแก้เมื่อเสร็จสิ้น
            if (current.status === "COMPLETED") {
                throw new Error("ไม่สามารถแก้ไขแปลงที่เสร็จสิ้นแล้วได้");
            }

            const name = (patch?.name ?? current.name)?.trim();
            const crop = (patch?.crop ?? current.crop)?.trim();
            const province = (patch?.province ?? current.province)?.trim();
            const area = Number(patch?.area ?? current.area);

            if (!name || !crop || !province || !Number.isFinite(area) || area <= 0) {
                throw new Error("กรุณากรอกข้อมูลให้ครบ และพื้นที่ต้องมากกว่า 0");
            }

            next.fields[idx] = {
                ...current,
                name,
                crop,
                province,
                area,
                // คงค่า biomass เดิม (ไม่มีการคำนวณคาดการณ์อีกต่อไป)
                biomass: current.biomass,
                updatedAt: now(),
            };

            try {
                localStorage.setItem(DBKEY, JSON.stringify(next));
            } catch {
            }
            return next;
        });
    }

    function listOffers(fieldId) {
        return db.offers.filter(o => o.fieldId === fieldId);
    }

    function confirmOffer(fieldId, offerId) {
        // เกษตรกรยืนยันข้อเสนอ → ล็อคแปลงและรอผู้รับซื้อเสนอนัดวัน
        const offer = db.offers.find(o => o.id === offerId);
        if (!offer) return;
        setDb(d => {
            const fields = d.fields.map(f => f.id === fieldId ? {...f, status: "LOCKED"} : f);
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
                updatedAt: now(),
            };
            const jobs = [...d.jobs, job];
            const offers = d.offers.filter(o => o.fieldId !== fieldId); // เคลียร์ข้อเสนออื่น
            return {...d, fields, jobs, offers};
        });
        pushNotif(offer.buyerId, "เกษตรกรยืนยันข้อเสนอของคุณแล้ว");
    }

    // --------- New flow controls ---------
    function buyerProposePickup({jobId, when}) {
        setDb(prev => {
            const jobs = prev.jobs.map(j => j.id === jobId
                ? {
                    ...j,
                    status: JOB_STATUS.WAIT_FARMER_CONFIRM,
                    pickup: {when, confirmedByFarmer: false},
                    updatedAt: now()
                }
                : j
            );
            const job = jobs.find(j => j.id === jobId);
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
        setDb(prev => {
            const jobs = prev.jobs.map(j => j.id === jobId
                ? {...j, status: JOB_STATUS.SCHEDULED, pickup: {...j.pickup, confirmedByFarmer: true}, updatedAt: now()}
                : j
            );
            const job = jobs.find(j => j.id === jobId);
            return {
                ...prev,
                jobs,
                notifications: [
                    ...prev.notifications,
                    {
                        id: "n" + Math.random().toString(36).slice(2, 8),
                        userId: job.buyerId,
                        text: `เกษตรกรยืนยันนัดรับชีวมวลแล้ว`,
                        read: false,
                        ts: now()
                    }
                ]
            };
        });
    }

    function buyerCompleteJob({jobId}) {
        setDb(prev => {
            const jobs = prev.jobs.map(j => j.id === jobId ? {
                ...j,
                status: JOB_STATUS.COMPLETED,
                updatedAt: now()
            } : j);
            const job = jobs.find(j => j.id === jobId);
            const fields = prev.fields.map(f => f.id === job.fieldId ? {...f, status: "COMPLETED"} : f);
            // คำนวณคาร์บอนเครดิตแบบง่าย (คงแนวทางเดิม)
            const field = prev.fields.find(f => f.id === job.fieldId);
            const credit = Math.max(1, Math.round((field?.biomass || 500) / 50));
            const carbonWallet = {
                ...prev.carbonWallet,
                [job.farmerId]: (prev.carbonWallet[job.farmerId] || 0) + credit
            };
            const carbonHistory = {
                ...prev.carbonHistory,
                [job.farmerId]: [...(prev.carbonHistory[job.farmerId] || []), {
                    id: "cr" + Math.random().toString(36).slice(2, 8),
                    jobId,
                    amount: credit,
                    ts: now()
                }]
            };
            return {...prev, jobs, fields, carbonWallet, carbonHistory};
        });
        pushNotif(db.users.find(u => u.id === db.jobs.find(j => j.id === jobId)?.farmerId)?.id, `ได้รับคาร์บอนเครดิตใหม่`);
        // เปิด modal ให้คะแนนกันและกัน
        setUi(u => ({
            ...u,
            ratingModal: {
                jobId,
                buyerId: db.jobs.find(j => j.id === jobId)?.buyerId,
                farmerId: db.jobs.find(j => j.id === jobId)?.farmerId
            }
        }));
    }

    function rateBuyer({jobId, score}) {
        const s = Math.max(1, Math.min(5, Number(score) || 0));
        setDb(prev => {
            const jobs = prev.jobs.map(j => j.id === jobId ? {
                ...j,
                rating: {...j.rating, farmerToBuyer: s},
                updatedAt: now()
            } : j);
            const job = jobs.find(j => j.id === jobId);
            const users = prev.users.map(u => u.id === job.buyerId ? {...u, ratings: [...(u.ratings || []), s]} : u);
            return {...prev, jobs, users};
        });
    }

    function rateFarmer({jobId, score}) {
        const s = Math.max(1, Math.min(5, Number(score) || 0));
        setDb(prev => {
            const jobs = prev.jobs.map(j => j.id === jobId ? {
                ...j,
                rating: {...j.rating, buyerToFarmer: s},
                updatedAt: now()
            } : j);
            const job = jobs.find(j => j.id === jobId);
            const users = prev.users.map(u => u.id === job.farmerId ? {...u, ratings: [...(u.ratings || []), s]} : u);
            return {...prev, jobs, users};
        });
    }

    function rejectOffer(offerId) {
        const off = db.offers.find(o => o.id === offerId);
        setDb(d => ({...d, offers: d.offers.filter(o => o.id !== offerId)}));
        if (off) pushNotif(off.buyerId, "ข้อเสนอของคุณถูกปฏิเสธ");
    }

    /* --------- Buyer: Marketplace / Offer --------- */
    function listMarketFields() {
        return db.fields.filter(f => f.status === "NEW" || f.status === "OFFERED");
    }

    function myOfferOn(fieldId, buyerId) {
        return db.offers.find(o => o.fieldId === fieldId && o.buyerId === buyerId);
    }

    function createOrUpdateOffer({fieldId, buyerId, price}) {
        const exists = myOfferOn(fieldId, buyerId);
        if (exists) {
            setDb(d => ({
                ...d,
                offers: d.offers.map(o => o.id === exists.id ? {...o, price: parseFloat(price), ts: now()} : o)
            }));
            pushNotif(db.fields.find(f => f.id === fieldId)?.farmerId, "ผู้รับซื้อปรับปรุงข้อเสนอราคา");
        } else {
            const o = {
                id: "o" + Math.random().toString(36).slice(2, 8),
                fieldId,
                buyerId,
                price: parseFloat(price),
                ts: now()
            };
            setDb(d => ({...d, offers: [...d.offers, o]}));
            setDb(d => ({...d, fields: d.fields.map(f => f.id === fieldId ? {...f, status: "OFFERED"} : f)}));
            pushNotif(db.fields.find(f => f.id === fieldId)?.farmerId, "มีข้อเสนอใหม่สำหรับแปลงของคุณ");
        }
    }

    function cancelOffer({fieldId, buyerId}) {
        setDb(d => ({...d, offers: d.offers.filter(o => !(o.fieldId === fieldId && o.buyerId === buyerId))}));
        const rest = db.offers.filter(o => o.fieldId === fieldId && !(o.buyerId === buyerId));
        if (rest.length === 0) {
            setDb(d => ({...d, fields: d.fields.map(f => f.id === fieldId ? {...f, status: "NEW"} : f)}));
        }
    }

    /* --------- Provider: Jobs --------- */
    function listOpenJobs() {
        return db.jobs.filter(j => j.status === "WAIT_PROVIDER");
    }

    function acceptJob(jobId, providerId) {
        setDb(d => ({...d, jobs: d.jobs.map(j => j.id === jobId ? {...j, status: "ASSIGNED", providerId} : j)}));
        const j = db.jobs.find(x => x.id === jobId);
        pushNotif(j.farmerId, "มีผู้ให้บริการรับงานของคุณแล้ว");
    }

    function providerDecline(jobId) {
        setDb(d => ({
            ...d,
            jobs: d.jobs.map(j => j.id === jobId ? {...j, status: "WAIT_PROVIDER", providerId: null} : j)
        }));
    }

    function providerCheckin(jobId) {
        setDb(d => ({
            ...d,
            jobs: d.jobs.map(j => j.id === jobId ? {...j, checkins: [...(j.checkins || []), now()]} : j)
        }));
    }

    function providerAddPhoto(jobId, dataUrl) {
        setDb(d => ({
            ...d,
            jobs: d.jobs.map(j => j.id === jobId ? {...j, photos: [...(j.photos || []), dataUrl]} : j)
        }));
    }

    function finishJob(jobId) {
        const job = db.jobs.find(j => j.id === jobId);
        setDb(d => ({
            ...d,
            jobs: d.jobs.map(j => j.id === jobId ? {...j, status: "WAIT_PAYMENT"} : j),
            fields: d.fields.map(f => f.id === job.fieldId ? {...f, status: "WAIT_PAYMENT"} : f)
        }));
        pushNotif(job.buyerId, "ผู้ให้บริการแจ้งจบงาน โปรดชำระเงิน");
    }

    /* --------- Buyer Payment -> Completed + Carbon Credit + Rating --------- */
    function buyerPay(jobId) {
        // เพื่อความเข้ากันได้ย้อนหลัง ใช้ buyerCompleteJob แทน
        buyerCompleteJob({jobId});
    }

    function rateProvider(providerId, score) {
        const s = Math.max(1, Math.min(5, Number(score) || 0));
        setDb(d => {
            const users = d.users.map(u => u.id === providerId ? {...u, ratings: [...(u.ratings || []), s]} : u);
            return {...d, users};
        });
    }

    function avgProvider(providerId) {
        const p = db.users.find(u => u.id === providerId);
        const arr = (p?.ratings || []).map(Number);
        if (!arr.length) return 0;
        return +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2);
    }

    /* --------- UI helpers --------- */
    function setProfileModal(open) {
        setUi(u => ({...u, profileModal: open}));
    }

    function setRatingModal(v) {
        setUi(u => ({...u, ratingModal: v}));
    }

    function setCreditPopup(v) {
        setUi(u => ({...u, creditPopup: v}));
    }

    /* --------- Developer Bypass --------- */
    function devLoginAs(role, opts = {}) {
        const {reuse = false} = opts || {};

        // Try to reuse an existing dev mock user for this role if requested
        if (reuse) {
            const existing = db.users.find(u => u.role === role && (u.isDev || u.name === `Dev ${role}`));
            if (existing) {
                setUser(existing);
                return existing;
            }
        }

        // Otherwise create a new temporary dev user and tag it for future reuse
        const temp = {
            id: "u" + Math.random().toString(36).slice(2, 8),
            role,
            name: `Dev ${role}`,
            phone: "09" + Math.floor(100000000 + Math.random() * 900000000),
            avatar: `https://i.pravatar.cc/100?u=dev_${role}_${Date.now()}`,
            verified: 'unverified',
            isDev: true,
        };
        setDb(d => ({...d, users: [...d.users, temp]}));
        setUser(temp);
        return temp;
    }

    const value = {
        db,
        setDb,
        user,
        setUser,
        ui,
        openChat,
        closeChat,
        openNotif,
        closeNotif,
        setProfileModal,
        setRatingModal,
        setCreditPopup,
        sendOTP,
        register,
        login,
        logout,
        pushNotif,
        unreadCount,
        markAllRead,
        listChats,
        findOrCreateChat,
        sendMessage,
        provinces: () => provincesTH,
        banks: () => BANKS_TH,

        // Verification
        getVerificationStatus,
        submitVerification,
        updateVerification,
        setVerificationStatus,
        submitBuyerVerification,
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

        // New flow controls
        farmerConfirmPickup,
        buyerProposePickup,
        buyerCompleteJob,
        rateBuyer,
        rateFarmer,
        JOB_STATUS,

        // Dev
        devLoginAs,
    };

    return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}