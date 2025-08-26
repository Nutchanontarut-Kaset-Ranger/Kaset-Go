import DashboardLayout from "../components/DashboardLayout.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useMemo, useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import Card from "../components/Card.jsx";
import RatingModal from "../components/RatingModal.jsx";

// ---------------- UI helpers ----------------
function Banner({ show, onAction, actionLabel = "เริ่มยืนยัน", children }) {
  if (!show) return null;
  return (
    <div className="mb-4 rounded-xl2 border border-tangerine-red/30 bg-tangerine-red/10 px-4 py-3 flex items-center justify-between">
      <div className="text-sm">
        {children}
      </div>
      <button
        type="button"
        onClick={onAction}
        className="btn-primary px-3 py-1.5 text-sm"
      >
        {actionLabel}
      </button>
    </div>
  );
}

function StatusPill({ label, tone }){
  const cls = tone === "done"
    ? "bg-mint/20 text-mint border-mint/30"
    : tone === "warn"
    ? "bg-yellow-100 text-yellow-800 border-yellow-200"
    : "bg-black/5 text-charcoal/70 border-black/10";
  return <span className={`px-2 py-0.5 rounded-lg border text-[11px] ${cls}`}>{label}</span>;
}

const STATUS_ORDER = ["OFFERED","WAIT_PICKUP_PROPOSAL","WAIT_FARMER_CONFIRM","SCHEDULED","COMPLETED"]; // new flow order

function Stepper({ status }) {
  const steps = ["OFFERED","WAIT_PICKUP_PROPOSAL","WAIT_FARMER_CONFIRM","SCHEDULED","COMPLETED"];
  const labels = {
    OFFERED: "เสนอราคา",
    WAIT_PICKUP_PROPOSAL: "รอนัดวัน",
    WAIT_FARMER_CONFIRM: "รอยืนยัน",
    SCHEDULED: "นัดรับแล้ว",
    COMPLETED: "เสร็จสิ้น",
  };
  const idx = steps.indexOf(status);
  return (
    <div className="flex items-center gap-1 text-[11px] md:text-xs">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center">
          <span className={i <= idx ? "text-mint font-medium" : "text-charcoal/60"}>
            {labels[s]}
          </span>
          {i < steps.length - 1 && (
            <div className={`ml-1 w-8 md:w-10 border-t ${i < idx ? "border-mint/60" : "border-black/20"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function StarRating({ value = 0 }){
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <div className="flex items-center gap-0.5 text-amber-500">
      {Array.from({length: full}).map((_,i)=>(<span key={"f"+i}>★</span>))}
      {half && <span>☆</span>}
      {Array.from({length: Math.max(0, empty)}).map((_,i)=>(<span key={"e"+i}>☆</span>))}
      <span className="ml-1 text-[11px] text-charcoal/70">{value.toFixed(1)}</span>
    </div>
  );
}

function PickupPropose({ onPropose }){
  const [when, setWhen] = useState("");
  return (
    <div className="flex items-center gap-2">
      <input
        type="datetime-local"
        className="px-2 py-1 rounded-lg border text-xs"
        value={when}
        onChange={e=>setWhen(e.target.value)}
      />
      <button
        className="btn-secondary px-2 py-1 text-xs"
        onClick={()=> when && onPropose?.(new Date(when).toISOString())}
      >
        เสนอนัดวัน
      </button>
    </div>
  );
}

function StatusBadge({ status }) {
  const statusMap = {
    unverified: { text: "ยังไม่ยืนยัน", color: "bg-gray-300 text-gray-700" },
    pending: { text: "กำลังตรวจสอบ", color: "bg-yellow-300 text-yellow-800" },
    verified: { text: "ยืนยันแล้ว", color: "bg-mint text-white" },
  };
  const { text, color } = statusMap[status] || statusMap.unverified;
  return (
    <span className={`px-3 py-1 rounded-xl2 text-xs font-medium select-none ${color}`}>
      {text}
    </span>
  );
}

function BuyerVerifyModal({ open, onClose, form, setForm, onSubmit }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-[90vw] max-w-xl">
        <Card>
          <div className="heading mb-2">ยืนยันตัวตน</div>
          <div className="grid md:grid-cols-2 gap-3 text-sm">
            <div className="col-span-2">
              <label className="muted">เลขบัตรประชาชน</label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-xl border"
                placeholder="xxxxxxxxxxxxx"
                value={form.idNumber || ''}
                onChange={(e)=>setForm(f=>({ ...f, idNumber: e.target.value }))}
              />
            </div>
            <div>
              <label className="muted">ธนาคาร</label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-xl border"
                placeholder="เช่น กรุงไทย"
                value={form.bankName || ''}
                onChange={(e)=>setForm(f=>({ ...f, bankName: e.target.value }))}
              />
            </div>
            <div>
              <label className="muted">เลขที่บัญชี</label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-xl border"
                placeholder="xxxxxxxxxx"
                value={form.bankNumber || ''}
                onChange={(e)=>setForm(f=>({ ...f, bankNumber: e.target.value }))}
              />
            </div>
            <div className="col-span-2">
              <label className="muted">ที่อยู่ (ตำบล/อำเภอ/จังหวัด)</label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-xl border"
                placeholder="กรอกที่อยู่ของคุณ"
                value={form.address || ''}
                onChange={(e)=>setForm(f=>({ ...f, address: e.target.value }))}
              />
            </div>
            <div>
              <label className="muted">อัปโหลดรูปบัตรประชาชน</label>
              <input
                type="file"
                className="mt-1 block w-full text-xs"
                onChange={(e)=>setForm(f=>({ ...f, idCardFile: e.target.files?.[0] || null }))}
              />
            </div>
            <div>
              <label className="muted">อัปโหลดรูปเซลฟี่คู่บัตร</label>
              <input
                type="file"
                className="mt-1 block w-full text-xs"
                onChange={(e)=>setForm(f=>({ ...f, selfieFile: e.target.files?.[0] || null }))}
              />
            </div>
            <div className="col-span-2">
              <label className="muted">เอกสารสิทธิ์ที่ดิน (ถ้ามี)</label>
              <input
                type="file"
                className="mt-1 block w-full text-xs"
                onChange={(e)=>setForm(f=>({ ...f, landDocFile: e.target.files?.[0] || null }))}
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-end gap-2">
            <button className="btn-secondary" onClick={onClose}>ยกเลิก</button>
            <button
              className="btn-primary"
              onClick={()=>{
                // Minimal validation like farmer
                if (!form.idNumber || !form.bankName || !form.bankNumber || !form.address || !form.idCardFile || !form.selfieFile) {
                  alert('กรุณากรอกและอัปโหลดเอกสารให้ครบ');
                  return;
                }
                onSubmit(form);
              }}
            >ส่งตรวจสอบ</button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function BuyerDashboard(){
    const { user, db, listMarketFields, myOfferOn, createOrUpdateOffer, cancelOffer, setProfileModal, buyerProposePickup, buyerCompleteJob, rateFarmer, JOB_STATUS, findOrCreateChat, openChat, setRatingModal,
      submitBuyerVerification, setToast,
      submitVerification,
    } = useApp();

    // ---------- FILTER BAR STATE ----------
    const [filter, setFilter] = useState({ q:"", province:"all", crop:"all", sort:"latest" });

    // marketplace fields + filtering
    const rawFields = listMarketFields();
    const fields = useMemo(()=>{
      let arr = [...rawFields];
      if (filter.q) arr = arr.filter(f=> (f.name||"").toLowerCase().includes(filter.q.toLowerCase()));
      if (filter.province !== "all") arr = arr.filter(f=> f.province === filter.province);
      if (filter.crop !== "all") arr = arr.filter(f=> (f.crop||"") === filter.crop);
      if (filter.sort === "latest") arr = arr.sort((a,b)=> (b.updatedAt||0) - (a.updatedAt||0));
      return arr;
    }, [rawFields, filter]);

    const myJobs = db.jobs.filter(j=>j.buyerId===user.id);
    const [offers, setOffers] = useState({});

    const [showVerifyModal, setShowVerifyModal] = useState(false);
    const [kycForm, setKycForm] = useState({
      idNumber: "",
      bankName: "",
      bankNumber: "",
      address: "",
      idCardFile: null,
      selfieFile: null,
      landDocFile: null,
    });

    const ratingStats = useMemo(()=>{
        const arr = (db.jobs||[])
          .filter(j => j.buyerId === user.id && j.rating && j.rating.farmerToBuyer != null)
          .map(j => Number(j.rating.farmerToBuyer) || 0);
        const count = arr.length;
        const avg = count ? arr.reduce((a,b)=>a+b,0) / count : 0;
        return { avg, count };
    }, [db.jobs, user.id]);

    const farmerRatings = useMemo(() => {
      const acc = new Map(); // farmerId -> {sum, count}
      (db.jobs||[]).forEach(j => {
        const s = j?.rating?.buyerToFarmer;
        if (j?.farmerId && s != null) {
          const key = j.farmerId;
          const prev = acc.get(key) || { sum:0, count:0 };
          acc.set(key, { sum: prev.sum + Number(s||0), count: prev.count + 1 });
        }
      });
      const out = {};
      acc.forEach((v, k) => { out[k] = { avg: v.count ? v.sum / v.count : 0, count: v.count }; });
      return out; // e.g. farmerRatings[farmerId] -> {avg, count}
    }, [db.jobs]);

    const agg = useMemo(()=>{
        const m = new Map();
        db.fields.forEach(f=> m.set(f.crop, (m.get(f.crop)||0)+(f.biomass||0)) );
        return [...m.entries()].map(([type,value])=>({type,value}));
    },[db.fields]);
    const COLORS = ["#54BE8C","#3EA676","#2F8F64","#7AD4B0","#97E0C3","#1F6F4D"];
    // Revenue aggregation for pie chart
    const revenueAgg = useMemo(() => {
      // Aggregate revenue by crop type from completed jobs
      const m = new Map();
      db.jobs.filter(j=>j.buyerId===user.id && j.status==="COMPLETED").forEach(j=>{
        const f = db.fields.find(ff=>ff.id===j.fieldId);
        if (!f) return;
        m.set(f.crop, (m.get(f.crop)||0)+(j.price||0));
      });
      return [...m.entries()].map(([type,value])=>({type,value}));
    }, [db.jobs, db.fields, user.id]);

    const fieldStatusTh = (s) => {
      const map = {
        NEW: "ใหม่",
        LISTED: "พร้อมขาย",
        PENDING: "กำลังดำเนินการ",
        LOCKED: "รอการนัดรับ",
        COMPLETED: "เสร็จสิ้น",
        OFFERED: "เสนอราคาแล้ว",
      };
      return map[s] || s || "-";
    };

    function submitOffer(f){
        const price = parseFloat(offers[f.id]||0); if(!price) return;
        createOrUpdateOffer({ fieldId:f.id, buyerId:user.id, price });
        setOffers({ ...offers, [f.id]:"" });
    }

    // unique options for filters
    const provinceOpts = useMemo(()=>{
      return ["all", ...Array.from(new Set(db.fields.map(f=>f.province).filter(Boolean)))];
    }, [db.fields]);
    const cropOpts = useMemo(()=>{
      return ["all", ...Array.from(new Set(db.fields.map(f=>f.crop).filter(Boolean)))];
    }, [db.fields]);

    return (
        <DashboardLayout title="หน้าแรก">
            <div className="space-y-4">
                {/* KYC banner */}
                <Banner
                  show={user?.verified !== 'verified'}
                  onAction={() => setShowVerifyModal(true)}
                  actionLabel={user?.verified === 'pending' ? 'ดู/อัปเดตเอกสาร' : 'เริ่มยืนยัน'}
                >
                  <span className="font-medium text-tangerine-red">ยืนยันตัวตน</span>
                  <span className="ml-2 text-charcoal/70">เพื่อเพิ่มความน่าเชื่อถือและปลดล็อกสิทธิ์เต็มรูปแบบ</span>
                </Banner>

                <div className="grid grid-cols-1 md:grid-cols-5 md:auto-rows-fr gap-4">
                    {/* Buyer profile card */}
                    <Card className="md:col-span-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <img src={user?.avatar || "https://i.pravatar.cc/80?u=buyer"} alt="avatar" className="w-12 h-12 rounded-full object-cover"/>
                          <div>
                            <div className="text-xs muted">{new Date().toLocaleDateString("th-TH", { year:"numeric", month:"short", day:"2-digit" })}</div>
                            <div className="font-semibold flex items-center gap-2">
                              {user?.name || "ผู้รับซื้อ/โรงงาน"}
                              {user?.verified === 'verified' ? (
                                <StatusPill label="ยืนยันแล้ว" tone="done" />
                              ) : (
                                <StatusPill label={user?.verified === 'pending' ? 'กำลังตรวจสอบ' : 'ยังไม่ยืนยัน'} tone={user?.verified === 'pending' ? 'warn' : 'idle'} />
                              )}
                            </div>
                            <div className="mt-1">
                              {ratingStats.count > 0 ? (
                                <div className="flex items-center gap-2 text-xs">
                                  <StarRating value={ratingStats.avg} />
                                  <span className="text-charcoal/60">({ratingStats.count} รีวิว)</span>
                                </div>
                              ) : (
                                <div className="text-xs text-charcoal/60">ยังไม่มีคะแนน</div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 self-start">
                          <button
                            type="button"
                            className="btn-secondary px-3 py-1 text-xs"
                            onClick={() => setProfileModal(true)}
                            aria-label="แก้ไขโปรไฟล์"
                          >
                            แก้ไขโปรไฟล์
                          </button>
                        </div>
                      </div>
                    </Card>

                    {/* Pie chart */}
                    <Card className="md:col-span-2 md:row-span-3 bg-charcoal text-white">
                        <div className="font-semibold mb-2">สัดส่วนประเภทชีวมวล</div>
                        <div className="space-y-6">
                          <div className="h-64">
                            <ResponsiveContainer>
                              <PieChart>
                                <Pie dataKey="value" data={agg} nameKey="type" outerRadius={90} label>
                                  {agg.map((_,i)=>(<Cell key={i} fill={COLORS[i%COLORS.length]} />))}
                                </Pie>
                                <Tooltip />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div>
                            <div className="font-semibold mb-2">สัดส่วนรายได้ที่ได้</div>
                            {revenueAgg.length > 0 ? (
                              <div className="h-64">
                                <ResponsiveContainer>
                                  <PieChart>
                                    <Pie dataKey="value" data={revenueAgg} nameKey="type" outerRadius={90} label>
                                      {revenueAgg.map((_,i)=>(<Cell key={i} fill={COLORS[i%COLORS.length]} />))}
                                    </Pie>
                                    <Tooltip />
                                  </PieChart>
                                </ResponsiveContainer>
                              </div>
                            ) : (
                              <div className="p-4 rounded-xl border border-dashed text-sm text-charcoal/70 bg-white/10">
                                ยังไม่มีรายได้จากงานที่เสร็จสิ้น
                                <div className="mt-2">
                                  <button
                                    type="button"
                                    className="btn-primary px-3 py-1.5 text-sm"
                                    onClick={()=> document.getElementById('marketplace')?.scrollIntoView({behavior:'smooth'})}
                                  >
                                    เสนอราคาให้เกษตรกร
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                    </Card>

                    {/* Marketplace */}
                    <Card className="md:col-span-3 md:row-span-2">
                        <div className="heading mb-3 flex items-center justify-between gap-3 flex-wrap">
                          <span>ตลาดกลางชีวมวล</span>
                          <div className="flex items-center gap-2 text-xs">
                            <input
                              className="px-2 py-1 border rounded-lg min-w-[180px]"
                              placeholder="ค้นหาแปลง"
                              value={filter.q}
                              onChange={e=>setFilter({...filter, q:e.target.value})}
                            />
                            <select className="px-2 py-1 border rounded-lg" value={filter.province} onChange={e=>setFilter({...filter, province:e.target.value})}>
                              {provinceOpts.map(p=> <option key={p} value={p}>{p === 'all' ? 'ทุกจังหวัด' : p}</option>)}
                            </select>
                            <select className="px-2 py-1 border rounded-lg" value={filter.crop} onChange={e=>setFilter({...filter, crop:e.target.value})}>
                              {cropOpts.map(c=> <option key={c} value={c}>{c === 'all' ? 'ทุกประเภท' : c}</option>)}
                            </select>
                            <select className="px-2 py-1 border rounded-lg" value={filter.sort} onChange={e=>setFilter({...filter, sort:e.target.value})}>
                              <option value="latest">ล่าสุด</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                          {fields.map(f=>{
                            const mine = myOfferOn(f.id, user.id);
                            const fr = farmerRatings[f.farmerId];
                            const posted = f.updatedAt || f.createdAt || null;
                            return (
                              <div key={f.id} className="p-3 border rounded-xl2 bg-white">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="font-medium flex items-center gap-2 flex-wrap">
                                      <span className="flex items-center gap-2">
                                        {f.name} • {(db.users.find(u=>u.id===f.farmerId)?.name || "เกษตรกร")} • {f.province}
                                        {(() => {
                                          const fv = (db.users.find(u=>u.id===f.farmerId)?.verified) || 'unverified';
                                          if (fv === 'verified') return <StatusPill label="ยืนยันแล้ว" tone="done" />;
                                          if (fv === 'pending') return <StatusPill label="กำลังตรวจสอบ" tone="warn" />;
                                          return <StatusPill label="ยังไม่ยืนยัน" tone="idle" />;
                                        })()}
                                      </span>
                                      {fr && fr.count > 0
                                        ? (<span className="inline-flex items-center gap-1 text-xs"><StarRating value={fr.avg} /><span className="text-charcoal/60">({fr.count})</span></span>)
                                        : (<span className="text-xs text-charcoal/60">ยังไม่มีคะแนน</span>)
                                      }
                                    </div>
                                    <div className="text-[12px] muted mt-1 flex items-center gap-2">
                                      <StatusPill label={`สถานะ: ${fieldStatusTh(f.status)}`} tone={f.status==='OFFERED' ? 'warn' : 'idle'} />
                                      <span>พื้นที่ {f.area ?? '-'} ไร่</span>
                                      {/* Carbon credits on the field (if present) */}
                                      {(() => { const cc = f.carbonCredits ?? f.credits ?? f.carbon ?? null; return cc != null ? (<span>คาร์บอนเครดิต {cc?.toLocaleString?.() ?? cc} C</span>) : null; })()}
                                      {posted && <span>อัปเดต {new Date(posted).toLocaleDateString('th-TH')}</span>}
                                    </div>
                                  </div>
                                  <button className="btn-secondary px-2 py-1 text-xs" onClick={()=>{ findOrCreateChat(f.farmerId); openChat(); }}>คุยกับเกษตรกร</button>
                                </div>
                                <div className="mt-3 flex gap-2">
                                  <input className="flex-1 px-3 py-2 rounded-xl border" type="number" placeholder={mine? "เสนอราคาใหม่ (บาท)":"เสนอราคา (บาท)"}
                                         value={offers[f.id]||""} onChange={e=>setOffers({...offers,[f.id]:e.target.value})}/>
                                  <button className="btn-primary px-2.5 py-1.5 text-sm" onClick={()=>submitOffer(f)}>{mine? "เสนอราคาใหม่":"เสนอราคา"}</button>
                                  {mine && (
                                    <button className="px-2.5 py-1.5 text-sm rounded-xl border border-tangerine-red text-tangerine-red hover:bg-tangerine-red/10"
                                            onClick={()=>cancelOffer({ fieldId:f.id, buyerId:user.id })}>
                                      ยกเลิกข้อเสนอ
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          {!fields.length && <div className="muted">ยังไม่มีแปลงพร้อมเสนอราคา</div>}
                        </div>
                    </Card>

                    {/* Jobs */}
                    <Card className="md:col-span-5">
                      <div className="heading mb-2">งานที่ตกลงกันแล้ว</div>
                      <div className="space-y-3">
                        {myJobs.map(j=>{
                          const f = db.fields.find(x=>x.id===j.fieldId);
                          const farmer = db.users.find(u=>u.id===j.farmerId);
                          return (
                            <div key={j.id} className="p-3 border rounded-xl2">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="font-medium">
                                    แปลง: {f?.name} • ราคา {j.price?.toLocaleString?.() || "-"} บาท
                                    {(() => { const cc = j.carbonCredits ?? j.credits ?? j.carbon ?? null; return cc != null ? (<span> • คาร์บอนเครดิต {cc?.toLocaleString?.() ?? cc} C</span>) : null; })()}
                                  </div>
                                  <div className="mt-1"><Stepper status={j.status} /></div>
                                  <div className="text-[12px] muted mt-1 flex items-center gap-2 flex-wrap">
                                    {j.pickup?.when && <StatusPill label={`นัดรับ: ${new Date(j.pickup.when).toLocaleString('th-TH')}`} tone="warn" />}
                                    {farmer && <span>เกษตรกร: {farmer.name}</span>}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {j.status === STATUS_ORDER[1] && (
                                    <PickupPropose onPropose={(when)=> buyerProposePickup({ jobId: j.id, when })} />
                                  )}
                                  {j.status === STATUS_ORDER[2] && (
                                    <span className="text-xs muted">รอเกษตรกรยืนยันนัดวัน…</span>
                                  )}
                                  {j.status === STATUS_ORDER[3] && (
                                    <button className="btn-primary px-2.5 py-1.5 text-sm" onClick={()=> buyerCompleteJob({ jobId: j.id })}>สำเร็จงาน</button>
                                  )}
                                  {j.status === STATUS_ORDER[4] && (
                                    j.rating && j.rating.buyerToFarmer != null ? (
                                      <div className="flex items-center gap-2 text-xs">
                                        <span className="muted">ให้คะแนนแล้ว:</span>
                                        <StarRating value={Number(j.rating.buyerToFarmer)||0} />
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2 text-xs">
                                        <span className="muted">ให้คะแนน:</span>
                                        <div className="flex items-center gap-1">
                                          {[1,2,3,4,5].map(s => (
                                            <button
                                              key={s}
                                              type="button"
                                              className="px-2 py-1 rounded-lg border hover:bg-black/5"
                                              onClick={() => rateFarmer({ jobId: j.id, score: s })}
                                              aria-label={`ให้ ${s} ดาว`}
                                            >
                                              {s}★
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    )
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {!myJobs.length && <div className="muted">ยังไม่มีงานที่ตกลงกัน</div>}
                      </div>
                    </Card>
                </div>

                <RatingModal />
                <BuyerVerifyModal
                  open={showVerifyModal}
                  onClose={() => setShowVerifyModal(false)}
                  form={kycForm}
                  setForm={setKycForm}
                  onSubmit={(payload) => {
                    submitVerification(payload);
                    setShowVerifyModal(false);
                    setToast && setToast('ส่งคำขอยืนยันตัวตนแล้ว');
                  }}
                />
            </div>
        </DashboardLayout>
    );
}