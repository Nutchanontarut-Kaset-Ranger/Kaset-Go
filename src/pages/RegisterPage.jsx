import Card from "../components/Card.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { motion } from "framer-motion";

export default function RegisterPage(){
    const { register, sendOTP, login } = useApp();
    const nav = useNavigate();
    const [step, setStep] = useState(1);
    const [form, setForm] = useState({ phone:"", firstName:"", lastName:"", dob:"", email:"", role:"farmer" });
    const [otp, setOtp] = useState("");
    const [serverOtp, setServerOtp] = useState("");
    const [err,setErr] = useState("");
    const [cooldown, setCooldown] = useState(0);

    useEffect(()=>{
        if (cooldown<=0) return;
        const t = setInterval(()=> setCooldown(c=> c>0? c-1:0), 1000);
        return ()=> clearInterval(t);
    },[cooldown]);

    function onSendOtp(e){
        e.preventDefault(); setErr("");
        try{
            const code = sendOTP(form.phone);
            setServerOtp(code);
            setStep(2);
            setCooldown(60);
            alert(`OTP (ทดสอบ): ${code}`);
        }catch(ex){ setErr(ex.message); }
    }
    async function onVerify(e){
        e.preventDefault(); setErr("");
        try{
            const payload = { role: form.role, firstName: form.firstName, lastName: form.lastName, dob: form.dob, phone: form.phone, email: form.email };
            const u = await register(payload);
            // ให้ state ของ DB อัปเดตให้เสร็จก่อน (ป้องกัน login หา user ไม่เจอ)
            await new Promise(r=> setTimeout(r, 50));
            await login({ phone: form.phone, otp });
            nav(`/${u.role}-dashboard`);
        }catch(ex){ setErr(ex.message); }
    }

    return (
        <motion.section
            className="w-full min-h-screen bg-white flex items-center justify-center px-4"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.45, ease: "easeInOut" }}
        >
            <Card className="w-full max-w-md">
                <h1 className="heading text-xl mb-4">สมัครสมาชิก</h1>

                {step===1 && (
                    <form onSubmit={onSendOtp} className="space-y-3">
                      <div>
                        <label className="block text-sm heading mb-1">คุณคือใคร</label>
                        <select
                          className="w-full px-3 py-2 rounded-xl border"
                          value={form.role}
                          onChange={e=>setForm({...form, role:e.target.value})}
                          required
                        >
                          <option value="farmer">เกษตรกร</option>
                          <option value="buyer">ผู้รับซื้อ/โรงงาน</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm heading mb-1">ชื่อ</label>
                          <input className="w-full px-3 py-2 rounded-xl border" value={form.firstName} onChange={e=>setForm({...form, firstName:e.target.value})} required />
                        </div>
                        <div>
                          <label className="block text-sm heading mb-1">นามสกุล</label>
                          <input className="w-full px-3 py-2 rounded-xl border" value={form.lastName} onChange={e=>setForm({...form, lastName:e.target.value})} required />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm heading mb-1">วัน/เดือน/ปี (พ.ศ.)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="w-full px-3 py-2 rounded-xl border"
                          value={form.dob}
                          onChange={e=>setForm({...form, dob:e.target.value})}
                          placeholder="เช่น 12/08/2548 (วัน/เดือน/ปี)"
                          aria-describedby="dobHelp"
                        />
                        <p id="dobHelp" className="text-xs muted mt-1">กรอกเป็นรูปแบบ DD/MM/YYYY (พ.ศ.)</p>
                      </div>

                      <div>
                        <label className="block text-sm heading mb-1">เบอร์โทรศัพท์</label>
                        <input className="w-full px-3 py-2 rounded-xl border" value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})} required />
                      </div>

                      <div>
                        <label className="block text-sm heading mb-1">อีเมล (ไม่บังคับ)</label>
                        <input type="email" className="w-full px-3 py-2 rounded-xl border" value={form.email||""} onChange={e=>setForm({...form, email:e.target.value})} placeholder="example@domain.com" />
                      </div>

                      {err && <p className="text-sm text-tangerine-red">{err}</p>}
                      <button className="w-full btn-primary">รับรหัส OTP</button>
                      <p className="text-xs muted text-center">มีบัญชีแล้ว? <Link to="/login" className="underline text-mint">เข้าสู่ระบบ</Link></p>
                    </form>
                )}

                {step===2 && (
                    <form onSubmit={onVerify} className="space-y-3">
                        <div className="muted text-sm">ส่งรหัส OTP ไปที่ <b className="text-avocado">{form.phone}</b></div>
                        <div>
                            <label className="block text-sm heading mb-1">กรอกรหัส OTP</label>
                            <input className="w-full px-3 py-2 rounded-xl border" value={otp} onChange={e=>setOtp(e.target.value)} required/>
                            <p className="text-xs muted mt-1">(ทดสอบ: {serverOtp})</p>
                        </div>
                        {err && <p className="text-sm text-tangerine-red">{err}</p>}
                        <button className="w-full px-4 py-2 rounded-xl bg-charcoal text-white font-semibold hover:opacity-95">ยืนยัน & เข้าใช้งาน</button>
                        <button
                            type="button"
                            disabled={cooldown>0}
                            onClick={()=>{
                                try{ const code=sendOTP(form.phone); setServerOtp(code); setCooldown(60); alert(`OTP (ทดสอบ): ${code}`);}catch(e){ setErr(e.message);}
                            }}
                            className={`w-full mt-2 px-4 py-2 rounded-xl border ${cooldown>0? "text-black/40 border-black/10 cursor-not-allowed":"text-mint border-mint hover:bg-mint/10"}`}
                        >
                            {cooldown>0 ? `ขอ OTP ใหม่ (${cooldown}s)` : "ขอ OTP ใหม่"}
                        </button>
                    </form>
                )}
            </Card>
        </motion.section>
    );
}