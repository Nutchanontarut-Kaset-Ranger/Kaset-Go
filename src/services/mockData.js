// LocalStorage mock with OTP + notifications (read), chat, jobs, carbon credit
const KEY = "kg_v2_db";

const seed = {
    users: [
        // role: farmer/provider/buyer
        { id:"u1", phone:"0800000001", username:"farmer1", name:"Somchai", role:"farmer",
            avatar:"https://ui-avatars.com/api/?name=Somchai&background=54BE8C&color=fff" },
        { id:"u2", phone:"0800000002", username:"provider1", name:"Suda", role:"provider",
            avatar:"https://ui-avatars.com/api/?name=Suda&background=000&color=fff" },
        { id:"u3", phone:"0800000003", username:"buyer1", name:"Factory Co.", role:"buyer",
            avatar:"https://ui-avatars.com/api/?name=Factory&background=111&color=fff" },
    ],
    fields: [
        { id:"f1", farmerId:"u1", name:"นาข้าว #1", area:10, crop:"ฟางข้าว", province:"ขอนแก่น",
            biomass:700, status:"NEW", offer:null, providerId:null, carbonCred:0 },
    ],
    jobs: [],
    offers: [], // {id, fieldId, buyerId, price, ts}
    notifications: [
        { id:"n1", userId:"u1", text:"ยินดีต้อนรับสู่ Kaset-Go", ts:Date.now()-3600_000, read:false },
    ],
    chats: [
        { id:"c1", members:["u1","u2"], messages:[
                { from:"u2", text:"ทักทายครับ พร้อมรับงานครับ", ts:Date.now()-7200_000 },
            ] }
    ],
    ratings: { providers:{ "u2":[5,4,5] }, farmers:{} },
    carbonWallet: { "u1": 0 },
    meta: { otp: {} }, // phone -> code
};

function load(){
    try { const raw = localStorage.getItem(KEY); if(!raw) throw 0;
        return JSON.parse(raw);
    } catch { localStorage.setItem(KEY, JSON.stringify(seed)); return JSON.parse(JSON.stringify(seed)); }
}
function save(db){ localStorage.setItem(KEY, JSON.stringify(db)); }
let db = load();

const listeners = new Set();
const emit = () => listeners.forEach(cb=>cb(getSnapshot()));
export const subscribe = (cb)=>{ listeners.add(cb); return ()=>listeners.delete(cb); };
export const getSnapshot = ()=> JSON.parse(JSON.stringify(db));

// ---------- OTP ----------
export function sendOTP(phone){
    const code = (""+Math.floor(100000 + Math.random()*900000)).slice(-6);
    db.meta.otp[phone] = { code, ts: Date.now() };
    save(db); return code; // (แสดงใน console/alert ฝั่ง UI เพื่อทดสอบ)
}
export function verifyOTP(phone, code){
    const item = db.meta.otp[phone];
    return !!item && item.code === code;
}

// ---------- Auth ----------
export function register({ phone, username, name, role, avatar }){
    if (db.users.some(u=>u.phone===phone)) throw new Error("เบอร์โทรนี้ใช้งานแล้ว");
    if (db.users.some(u=>u.username===username)) throw new Error("Username นี้ถูกใช้แล้ว");
    const id = "u"+rand();
    const user = { id, phone, username, name, role, avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name||username)}&background=54BE8C&color=fff` };
    db.users.push(user); save(db); emit();
    return { ...user };
}
export function login({ phone, username, otp }){
    if (!verifyOTP(phone, otp)) throw new Error("OTP ไม่ถูกต้อง");
    const user = db.users.find(u=>u.phone===phone && u.username===username);
    if(!user) throw new Error("ไม่พบบัญชีผู้ใช้");
    return { ...user };
}

// ---------- Notifications ----------
export function addNotification(userId, text){
    db.notifications.push({ id:"n"+rand(), userId, text, ts:Date.now(), read:false });
    save(db); emit();
}
export function listNotifications(userId){
    return db.notifications
        .filter(n=>n.userId===userId)
        .sort((a,b)=>b.ts-a.ts);
}
export function markAllRead(userId){
    db.notifications.forEach(n=>{ if(n.userId===userId) n.read = true; });
    save(db); emit();
}
export function unreadCount(userId){
    return db.notifications.filter(n=>n.userId===userId && !n.read).length;
}

// ---------- Chats ----------
export function myChats(userId){
    return db.chats.filter(c=>c.members.includes(userId));
}
export function sendMessage(chatId, from, text){
    const c = db.chats.find(c=>c.id===chatId); if(!c) return;
    c.messages.push({ from, text, ts: Date.now() });
    save(db); emit();
}
export function ensureChat(a,b){
    let c = db.chats.find(c=>c.members.includes(a)&&c.members.includes(b));
    if(!c){ c = { id:"c"+rand(), members:[a,b], messages:[] }; db.chats.push(c); save(db); emit(); }
    return c;
}

// ---------- Fields / Offers / Jobs / Status ----------
/*
 Status flow (field.status):
  NEW -> OFFERED (มีข้อเสนอจาก buyer) -> WAIT_PROVIDER (farmer ยืนยันข้อเสนอ, สร้าง job เปิดให้ provider รับ)
  -> PAID (provider จบงาน & buyer ชำระเงิน) -> COMPLETED (ปิดงาน + เครดิตคาร์บอน)
*/
export function provincesTH(){
    return ["กรุงเทพมหานคร","กระบี่","กาญจนบุรี","กาฬสินธุ์","กำแพงเพชร","ขอนแก่น","จันทบุรี","ฉะเชิงเทรา","ชลบุรี","ชัยนาท","ชัยภูมิ","ชุมพร","เชียงราย","เชียงใหม่","ตรัง","ตราด","ตาก","นครนายก","นครปฐม","นครพนม","นครราชสีมา","นครศรีธรรมราช","นครสวรรค์","นนทบุรี","นราธิวาส","น่าน","บึงกาฬ","บุรีรัมย์","ปทุมธานี","ประจวบคีรีขันธ์","ปราจีนบุรี","ปัตตานี","พระนครศรีอยุธยา","พะเยา","พังงา","พัทลุง","พิจิตร","พิษณุโลก","เพชรบุรี","เพชรบูรณ์","แพร่","ภูเก็ต","มหาสารคาม","มุกดาหาร","แม่ฮ่องสอน","ยโสธร","ยะลา","ร้อยเอ็ด","ระนอง","ระยอง","ราชบุรี","ลพบุรี","ลำปาง","ลำพูน","เลย","ศรีสะเกษ","สกลนคร","สงขลา","สตูล","สมุทรปราการ","สมุทรสงคราม","สมุทรสาคร","สระแก้ว","สระบุรี","สิงห์บุรี","สุโขทัย","สุพรรณบุรี","สุราษฎร์ธานี","สุรินทร์","หนองคาย","หนองบัวลำภู","อ่างทอง","อุดรธานี","อุตรดิตถ์","อุทัยธานี","อุบลราชธานี","อำนาจเจริญ"];
}

export function addField({ farmerId, name, area, crop, province }){
    const f = { id:"f"+rand(), farmerId, name, area:+area||0, crop, province, biomass:0, status:"NEW", offer:null, providerId:null, carbonCred:0 };
    db.fields.push(f); save(db); emit(); return f;
}
export function listFieldsByFarmer(fid){ return db.fields.filter(f=>f.farmerId===fid); }

export function createOffer({ fieldId, buyerId, price }){
    const o = { id:"o"+rand(), fieldId, buyerId, price:+price||0, ts: Date.now() };
    db.offers.push(o);
    const f = db.fields.find(x=>x.id===fieldId); if (f) { f.status="OFFERED"; f.offer = { buyerId, price:o.price, ts:o.ts }; }
    addNotification(f.farmerId, `มีข้อเสนอใหม่สำหรับ ${f.name}: ${o.price.toLocaleString()} บาท`);
    save(db); emit(); return o;
}
export function cancelOffer({ fieldId, buyerId }){
    db.offers = db.offers.filter(o=>!(o.fieldId===fieldId && o.buyerId===buyerId));
    const f = db.fields.find(x=>x.id===fieldId);
    if (f && f.status==="OFFERED") { f.status="NEW"; f.offer=null; }
    save(db); emit();
}

export function confirmOffer(fieldId){ // farmer confirms -> create job
    const f = db.fields.find(x=>x.id===fieldId); if(!f || !f.offer) return;
    f.status="WAIT_PROVIDER";
    const j = { id:"j"+rand(), fieldId:f.id, farmerId:f.farmerId, buyerId:f.offer.buyerId, providerId:null, status:"OPEN" };
    db.jobs.push(j);
    addNotification(f.offer.buyerId, `เกษตรกรยืนยันข้อเสนอของคุณ (แปลง: ${f.name})`);
    save(db); emit();
}
export function rejectOffer(fieldId){
    const f = db.fields.find(x=>x.id===fieldId); if(!f) return;
    if (f.offer) addNotification(f.offer.buyerId, `ข้อเสนอถูกยกเลิกโดยเกษตรกร (แปลง: ${f.name})`);
    f.status="NEW"; f.offer=null;
    db.offers = db.offers.filter(o=>o.fieldId!==fieldId);
    save(db); emit();
}

export function listOpenJobs(){ return db.jobs.filter(j=>j.status==="OPEN"); }
export function acceptJob(jobId, providerId){
    const j = db.jobs.find(x=>x.id===jobId); if(!j) return;
    j.status="ASSIGNED"; j.providerId=providerId;
    const f = db.fields.find(x=>x.id===j.fieldId); if(f){ f.providerId = providerId; }
    addNotification(j.farmerId, "มีผู้ให้บริการรับงานของคุณแล้ว");
    save(db); emit();
}
export function finishJob(jobId){ // provider clicks "จบงาน" -> waiting for payment
    const j = db.jobs.find(x=>x.id===jobId); if(!j) return;
    j.status="WAIT_PAYMENT";
    const f = db.fields.find(x=>x.id===j.fieldId); if(f){ f.status="WAIT_PAYMENT"; }
    addNotification(j.buyerId, "ผู้ให้บริการจบงานแล้ว รอชำระเงิน");
    save(db); emit();
}
export function providerDecline(jobId){
    const j = db.jobs.find(x=>x.id===jobId); if(!j) return;
    j.status="OPEN"; j.providerId=null;
    const f = db.fields.find(x=>x.id===j.fieldId); if(f){ f.status="WAIT_PROVIDER"; f.providerId=null; }
    addNotification(j.farmerId, "ผู้ให้บริการไม่พร้อมรับงาน");
    save(db); emit();
}
export function buyerPay(jobId){ // buyer pays -> complete
    const j = db.jobs.find(x=>x.id===jobId); if(!j) return;
    j.status="COMPLETED";
    const f = db.fields.find(x=>x.id===j.fieldId); if(f){ f.status="COMPLETED"; f.carbonCred = Math.round((f.biomass||500)/10); } // mock credit
    // add credit
    db.carbonWallet[j.farmerId] = (db.carbonWallet[j.farmerId]||0) + (db.fields.find(x=>x.id===j.fieldId)?.carbonCred||0);
    addNotification(j.farmerId, "คุณได้รับคาร์บอนเครดิตจากงานที่เสร็จสิ้น");
    addNotification(j.providerId, "งานถูกชำระเงินและเสร็จสิ้น");
    save(db); emit();
}

// ---------- Ratings ----------
export function rateProvider(providerId, stars){
    db.ratings.providers[providerId] ??= [];
    db.ratings.providers[providerId].push(Math.max(1, Math.min(5, +stars||0)));
    save(db); emit();
}
export function avgProvider(providerId){
    const arr = db.ratings.providers[providerId] || []; if(!arr.length) return 0;
    return +(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2);
}

function rand(){ return Math.random().toString(36).slice(2,8); }