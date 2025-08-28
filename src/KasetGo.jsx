import React, {useEffect, useMemo, useState} from "react";
import {BrowserRouter as Router, Link, Route, Routes, useNavigate} from "react-router-dom";
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";

/*
  Kaset-Go — Minimal UX demo
  - Single-file React app (split into components) using TailwindCSS + Recharts + React Router
  - Mock Auth & Data via localStorage (no real Firebase calls)
  - Thai UI labels per requirements

  How to use:
  1) Ensure you have react, react-dom, react-router-dom, recharts, tailwind set up.
  2) Put this file as src/App.jsx (or KasetGo.jsx) and render <App/> from main.jsx.
  3) This demo uses localStorage keys: kg_users, kg_auth, kg_fields, kg_jobs, kg_chats, kg_notifications
  4) You can later replace the mock layer with Firebase.
*/

// ----------------------------- Theme & Helpers -----------------------------
const THEME = {
    eggshell: "#F7F7F2",
    mint: "#A6E3C5",
    avocado: "#7BB661",
    harvestGold: "#E0A106",
    nonPhotoBlue: "#A9D6E5",
    charcoal: "#2E3A3D",
};

function useSetCSSVars() {
    useEffect(() => {
        const r = document.documentElement;
        r.style.setProperty("--eggshell", THEME.eggshell);
        r.style.setProperty("--mint", THEME.mint);
        r.style.setProperty("--avocado", THEME.avocado);
        r.style.setProperty("--harvest-gold", THEME.harvestGold);
        r.style.setProperty("--non-photo-blue", THEME.nonPhotoBlue);
        r.style.setProperty("--charcoal", THEME.charcoal);
    }, []);
}

function cn(...xs) {
    return xs.filter(Boolean).join(" ");
}

const Card = ({children, className}) => (
    <div className={cn("rounded-2xl bg-white/70 shadow-sm border border-black/5 p-5", className)}>{children}</div>
);

const SectionTitle = ({children}) => (
    <h2 className="text-lg font-semibold text-gray-800 mb-3">{children}</h2>
);

const Pill = ({children, tone = "mint"}) => (
    <span className={cn(
        "px-2.5 py-1 rounded-full text-xs font-medium",
        tone === "gold" && "bg-[var(--harvest-gold)]/15 text-yellow-900",
        tone === "mint" && "bg-[var(--mint)]/20 text-emerald-900",
        tone === "blue" && "bg-[var(--non-photo-blue)]/30 text-slate-800",
        tone === "charcoal" && "bg-[var(--charcoal)]/20 text-slate-100"
    )}>{children}</span>
);

const StarRating = ({value = 4.2, outOf = 5}) => {
    const full = Math.floor(value);
    const half = value - full >= 0.5;
    return (
        <div className="flex items-center gap-1 text-amber-500">
            {[...Array(full)].map((_, i) => (<span key={i}>★</span>))}
            {half && <span>☆</span>}
            {[...Array(Math.max(0, outOf - full - (half ? 1 : 0)))].map((_, i) => (<span key={i}>☆</span>))}
            <span className="ml-1 text-xs text-gray-600">{value.toFixed(1)}</span>
        </div>
    );
};

// ----------------------------- Mock DB Layer -----------------------------
const DB = {
    get(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key)) ?? fallback;
        } catch {
            return fallback;
        }
    },
    set(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
    },
};

// seed once
(function seed() {
    if (!localStorage.getItem("kg_seed_v1")) {
        DB.set("kg_users", [
            {id: "u1", email: "farmer@demo.app", password: "123456", role: "farmer"},
            {id: "u2", email: "provider@demo.app", password: "123456", role: "provider"},
            {id: "u3", email: "buyer@demo.app", password: "123456", role: "buyer"},
        ]);

        DB.set("kg_fields", [
            {
                id: "f1",
                farmerId: "u1",
                name: "แปลงข้าวโพด #1",
                area: 8.5,
                crop: "ข้าวโพด",
                status: "PENDING",
                biomass: 540,
                province: "นครราชสีมา"
            },
            {
                id: "f2",
                farmerId: "u1",
                name: "สวนยูคาลิปตัส #2",
                area: 5.2,
                crop: "ยูคาลิปตัส",
                status: "LISTED",
                biomass: 320,
                province: "ชัยภูมิ"
            },
            {
                id: "f3",
                farmerId: "u1",
                name: "นาข้าว #3",
                area: 12.0,
                crop: "ฟางข้าว",
                status: "LISTED",
                biomass: 700,
                province: "อุดรธานี"
            },
        ]);

        DB.set("kg_jobs", [
            // jobs visible to providers when farmer & buyer have agreed
            {
                id: "j1",
                fieldId: "f2",
                farmerId: "u1",
                buyerId: "u3",
                status: "AGREED",
                title: "ขนย้ายยูคา 320kg",
                location: "ชัยภูมิ",
                reward: 4200,
                updatedAt: Date.now() - 86400000 * 4
            },
            {
                id: "j2",
                fieldId: "f3",
                farmerId: "u1",
                buyerId: "u3",
                status: "AGREED",
                title: "อัดฟาง + ขนส่ง 700kg",
                location: "อุดรธานี",
                reward: 8200,
                updatedAt: Date.now() - 86400000 * 2
            },
        ]);

        DB.set("kg_chats", [
            {
                id: "c1", members: ["u1", "u2"], messages: [
                    {from: "u2", text: "สวัสดีครับ สนใจรับงานที่ชัยภูมิครับ", ts: Date.now() - 3600_000 * 23},
                    {from: "u1", text: "ได้เลยครับ เดี๋ยวผมส่งรายละเอียดให้", ts: Date.now() - 3600_000 * 22},
                ]
            }
        ]);

        DB.set("kg_notifications", [
            {id: "n1", userId: "u1", text: "ผู้รับซื้อเสนอราคาสำหรับแปลง #2", ts: Date.now() - 3600_000 * 12},
            {id: "n2", userId: "u2", text: "มีงานใหม่ในพื้นที่ของคุณ (อุดรธานี)", ts: Date.now() - 3600_000 * 5},
            {id: "n3", userId: "u3", text: "เกษตรกรตอบกลับข้อเสนอของคุณแล้ว", ts: Date.now() - 3600_000 * 2},
        ]);

        localStorage.setItem("kg_seed_v1", "1");
    }
})();

// Auth session
const Auth = {
    me() {
        return DB.get("kg_auth", null);
    },
    login(email, password) {
        const users = DB.get("kg_users", []);
        const found = users.find(u => u.email === email && u.password === password);
        if (!found) throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
        DB.set("kg_auth", {id: found.id, email: found.email, role: found.role});
        return found;
    },
    register({email, password, role}) {
        const users = DB.get("kg_users", []);
        if (users.some(u => u.email === email)) throw new Error("อีเมลนี้ถูกใช้งานแล้ว");
        const uid = "u" + (users.length + 1);
        const user = {id: uid, email, password, role};
        users.push(user);
        DB.set("kg_users", users);
        DB.set("kg_auth", {id: uid, email, role});
        return user;
    },
    logout() {
        localStorage.removeItem("kg_auth");
    },
};

// ----------------------------- App Shell -----------------------------
function Shell({children}) {
    useSetCSSVars();
    const me = Auth.me();
    const nav = useNavigate();
    return (
        <div className="min-h-screen" style={{background: "linear-gradient(180deg, var(--eggshell), #ffffff)"}}>
            <header className="sticky top-0 z-40 backdrop-blur bg-white/60 border-b border-black/5">
                <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl"
                             style={{background: "conic-gradient(from 90deg, var(--mint), var(--avocado))"}}/>
                        <span className="font-semibold tracking-tight">Kaset-Go</span>
                    </Link>
                    <nav className="flex items-center gap-3 text-sm">
                        <Link className="hover:underline" to="/farmer-dashboard">Farmer</Link>
                        <Link className="hover:underline" to="/provider-dashboard">Provider</Link>
                        <Link className="hover:underline" to="/buyer-dashboard">Buyer</Link>
                    </nav>
                    <div className="flex items-center gap-2">
                        {me ? (
                            <>
                                <Pill tone="blue">{me.email}</Pill>
                                <Pill>{me.role}</Pill>
                                <button className="px-3 py-1.5 rounded-xl bg-black text-white text-sm" onClick={() => {
                                    Auth.logout();
                                    nav("/");
                                }}>ออกจากระบบ
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login"
                                      className="px-3 py-1.5 rounded-xl bg-black text-white text-sm">เข้าสู่ระบบ</Link>
                                <Link to="/register"
                                      className="px-3 py-1.5 rounded-xl bg-[var(--avocado)] text-white text-sm">สมัครสมาชิก</Link>
                            </>
                        )}
                    </div>
                </div>
            </header>
            <main className="max-w-6xl mx-auto p-4 md:p-6">{children}</main>
            <footer className="max-w-6xl mx-auto p-6 text-xs text-gray-500">© {new Date().getFullYear()} Kaset-Go
            </footer>
        </div>
    );
}

// ----------------------------- Landing -----------------------------
function LandingPage() {
    const nav = useNavigate();
    return (
        <div className="grid md:grid-cols-2 gap-6 items-center">
            <div className="space-y-5">
                <h1 className="text-3xl md:text-4xl font-semibold leading-tight">ร่วมเป็นส่วนหนึ่งของการเปลี่ยนแปลงชีวมวลไทย</h1>
                <p className="text-gray-600">แพลตฟอร์มที่เชื่อมโยง <b>เกษตรกร</b>, <b>ผู้ให้บริการ</b> และ <b>ผู้รับซื้อ/โรงงาน</b> เพื่อซื้อ-ขายและบริหารจัดการชีวมวลอย่างชาญฉลาด
                </p>
                <div className="flex gap-3">
                    <button className="px-5 py-3 rounded-2xl text-sm font-medium text-white"
                            style={{background: "linear-gradient(90deg, var(--mint), var(--avocado))"}}
                            onClick={() => nav("/register")}>เริ่มต้นใช้งาน
                    </button>
                    <Link className="px-5 py-3 rounded-2xl text-sm font-medium bg-white/70 border border-black/5"
                          to="/login">ฉันมีบัญชีแล้ว</Link>
                </div>
                <div className="flex gap-2 items-center text-sm text-gray-600">
                    <Pill tone="gold">มินิมอล</Pill>
                    <Pill>ทันสมัย</Pill>
                    <Pill tone="blue">โปร่งใส</Pill>
                </div>
            </div>
            <Card className="md:ml-auto">
                <SectionTitle>Kaset-Go ในภาพรวม</SectionTitle>
                <ul className="list-disc pl-6 text-sm text-gray-700 space-y-1">
                    <li>ประกาศแปลงและสถานะงานแบบเรียลไทม์</li>
                    <li>กราฟแสดงข้อมูลชีวมวลและรายได้</li>
                    <li>ตลาดกลางชีวมวลพร้อมระบบเสนอราคา</li>
                    <li>แชทและการแจ้งเตือนในระบบ</li>
                </ul>
            </Card>
        </div>
    );
}

// ----------------------------- Auth Pages -----------------------------
function RegisterPage() {
    const nav = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("farmer");
    const [err, setErr] = useState("");

    function submit(e) {
        e.preventDefault();
        setErr("");
        try {
            Auth.register({email, password, role});
            if (role === "farmer") nav("/farmer-dashboard");
            if (role === "provider") nav("/provider-dashboard");
            if (role === "buyer") nav("/buyer-dashboard");
        } catch (ex) {
            setErr(ex.message);
        }
    }

    return (
        <div className="max-w-md mx-auto">
            <Card>
                <SectionTitle>สมัครสมาชิก</SectionTitle>
                <form onSubmit={submit} className="space-y-3">
                    <div className="grid gap-2">
                        <label className="text-sm">อีเมล</label>
                        <input className="px-3 py-2 rounded-xl border border-black/10" type="email" value={email}
                               onChange={e => setEmail(e.target.value)} required/>
                    </div>
                    <div className="grid gap-2">
                        <label className="text-sm">รหัสผ่าน</label>
                        <input className="px-3 py-2 rounded-xl border border-black/10" type="password" value={password}
                               onChange={e => setPassword(e.target.value)} required/>
                    </div>
                    <div className="grid gap-2">
                        <label className="text-sm">เลือกบทบาท</label>
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                {id: "farmer", label: "เกษตรกร"},
                                {id: "provider", label: "ผู้ให้บริการ"},
                                {id: "buyer", label: "ผู้รับซื้อ/โรงงาน"},
                            ].map(o => (
                                <button type="button" key={o.id}
                                        className={cn("px-3 py-2 rounded-xl border text-sm",
                                            role === o.id ? "border-transparent text-white" : "border-black/10 bg-white",
                                            role === o.id ? "bg-[var(--avocado)]" : "")}
                                        onClick={() => setRole(o.id)}>{o.label}</button>
                            ))}
                        </div>
                    </div>
                    {err && <p className="text-sm text-red-600">{err}</p>}
                    <button className="w-full px-4 py-2 rounded-xl text-white"
                            style={{background: "linear-gradient(90deg, var(--mint), var(--avocado))"}}>ลงทะเบียน
                    </button>
                    <p className="text-xs text-gray-600 text-center">มีบัญชีแล้ว? <Link to="/login"
                                                                                        className="underline">เข้าสู่ระบบ</Link>
                    </p>
                </form>
            </Card>
        </div>
    );
}

function LoginPage() {
    const nav = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [err, setErr] = useState("");

    function submit(e) {
        e.preventDefault();
        setErr("");
        try {
            const u = Auth.login(email, password);
            if (u.role === "farmer") nav("/farmer-dashboard");
            if (u.role === "provider") nav("/provider-dashboard");
            if (u.role === "buyer") nav("/buyer-dashboard");
        } catch (ex) {
            setErr(ex.message);
        }
    }

    return (
        <div className="max-w-md mx-auto">
            <Card>
                <SectionTitle>เข้าสู่ระบบ</SectionTitle>
                <form onSubmit={submit} className="space-y-3">
                    <div className="grid gap-2">
                        <label className="text-sm">อีเมล</label>
                        <input className="px-3 py-2 rounded-xl border border-black/10" type="email" value={email}
                               onChange={e => setEmail(e.target.value)} required/>
                    </div>
                    <div className="grid gap-2">
                        <label className="text-sm">รหัสผ่าน</label>
                        <input className="px-3 py-2 rounded-xl border border-black/10" type="password" value={password}
                               onChange={e => setPassword(e.target.value)} required/>
                    </div>
                    {err && <p className="text-sm text-red-600">{err}</p>}
                    <button className="w-full px-4 py-2 rounded-xl bg-black text-white">เข้าสู่ระบบ</button>
                    <p className="text-xs text-gray-600 text-center">ยังไม่มีบัญชี? <Link to="/register"
                                                                                          className="underline">สมัครสมาชิก</Link>
                    </p>
                </form>
            </Card>
        </div>
    );
}

// ----------------------------- Farmer Dashboard -----------------------------
function FarmerDashboard() {
    const me = Auth.me();
    const nav = useNavigate();
    useEffect(() => {
        if (!me) nav("/login");
    }, [me]);
    const [fields, setFields] = useState(DB.get("kg_fields", []).filter(f => !me || f.farmerId === me.id));
    const [notis] = useState(DB.get("kg_notifications", []).filter(n => me && n.userId === me.id));

    const biomassSeries = useMemo(() => (
        [
            {name: "สัปดาห์ 1", biomass: 420},
            {name: "สัปดาห์ 2", biomass: 520},
            {name: "สัปดาห์ 3", biomass: 610},
            {name: "สัปดาห์ 4", biomass: 700},
        ]
    ), []);

    const totalBiomass = fields.reduce((a, b) => a + (b.biomass || 0), 0);

    const [newField, setNewField] = useState({name: "", area: "", crop: "", province: ""});

    function addField(e) {
        e.preventDefault();
        const id = "f" + Math.floor(Math.random() * 1e6);
        const f = {
            id,
            farmerId: me?.id,
            name: newField.name || `แปลงใหม่ ${id}`,
            area: parseFloat(newField.area || 0),
            crop: newField.crop || "ไม่ระบุ",
            status: "LISTED",
            biomass: 0,
            province: newField.province || "-"
        };
        const all = DB.get("kg_fields", []);
        all.push(f);
        DB.set("kg_fields", all);
        setFields(prev => [...prev, f]);
        setNewField({name: "", area: "", crop: "", province: ""});
    }

    return (
        <div className="grid gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">แดชบอร์ดเกษตรกร</h1>
                <Pill tone="gold">สรุปแปลง: {fields.length} | ชีวมวลรวม: {totalBiomass} kg</Pill>
            </div>

            <div className="grid md:grid-cols-5 gap-6">
                <Card className="md:col-span-3">
                    <SectionTitle>การเติบโตของชีวมวล</SectionTitle>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <LineChart data={biomassSeries} margin={{left: 8, right: 8, top: 10, bottom: 0}}>
                                <CartesianGrid strokeDasharray="3 3"/>
                                <XAxis dataKey="name"/>
                                <YAxis/>
                                <Tooltip/>
                                <Legend/>
                                <Line type="monotone" dataKey="biomass" stroke="#22c55e" strokeWidth={2} dot={false}/>
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
                <Card className="md:col-span-2">
                    <SectionTitle>การแจ้งเตือน</SectionTitle>
                    <ul className="space-y-2 text-sm">
                        {notis.slice().reverse().map(n => (
                            <li key={n.id} className="flex items-center gap-2"><Pill
                                tone="blue">ใหม่</Pill><span>{n.text}</span></li>
                        ))}
                        {notis.length === 0 && <li className="text-gray-500">ยังไม่มีการแจ้งเตือน</li>}
                    </ul>
                </Card>
            </div>

            <Card>
                <SectionTitle>แปลงของฉัน</SectionTitle>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                        <tr className="text-left text-gray-600 border-b">
                            <th className="py-2">ชื่อแปลง</th>
                            <th>จังหวัด</th>
                            <th>พื้นที่ (ไร่)</th>
                            <th>พืช/ชีวมวล</th>
                            <th>สถานะ</th>
                            <th>ชีวมวล (kg)</th>
                        </tr>
                        </thead>
                        <tbody>
                        {fields.map(f => (
                            <tr key={f.id} className="border-b last:border-0">
                                <td className="py-2">{f.name}</td>
                                <td>{f.province}</td>
                                <td>{f.area}</td>
                                <td>{f.crop}</td>
                                <td><Pill tone={f.status === "LISTED" ? "mint" : "gold"}>{f.status}</Pill></td>
                                <td>{f.biomass}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
                <form onSubmit={addField} className="mt-4 grid md:grid-cols-5 gap-2">
                    <input placeholder="ชื่อแปลง" className="px-3 py-2 rounded-xl border" value={newField.name}
                           onChange={e => setNewField({...newField, name: e.target.value})}/>
                    <input placeholder="จังหวัด" className="px-3 py-2 rounded-xl border" value={newField.province}
                           onChange={e => setNewField({...newField, province: e.target.value})}/>
                    <input placeholder="พื้นที่ (ไร่)" type="number" step="0.1" className="px-3 py-2 rounded-xl border"
                           value={newField.area} onChange={e => setNewField({...newField, area: e.target.value})}/>
                    <input placeholder="พืช/ชีวมวล" className="px-3 py-2 rounded-xl border" value={newField.crop}
                           onChange={e => setNewField({...newField, crop: e.target.value})}/>
                    <button className="px-4 py-2 rounded-xl text-white"
                            style={{background: "linear-gradient(90deg, var(--harvest-gold), var(--avocado))"}}>+
                        เพิ่มแปลงใหม่
                    </button>
                </form>
            </Card>

            <Card>
                <SectionTitle>แชทกับผู้ซื้อ / ผู้ให้บริการ</SectionTitle>
                <MiniChat meId={me?.id}/>
            </Card>
        </div>
    );
}

function MiniChat({meId}) {
    const [chats, setChats] = useState(DB.get("kg_chats", []));
    const [active, setActive] = useState(chats[0]?.id || null);
    const [text, setText] = useState("");
    const chat = chats.find(c => c.id === active);

    function send() {
        if (!text.trim() || !chat) return;
        chat.messages.push({from: meId, text, ts: Date.now()});
        const all = chats.map(c => c.id === chat.id ? chat : c);
        setChats(all);
        DB.set("kg_chats", all);
        setText("");
    }

    return (
        <div className="grid md:grid-cols-4 gap-3">
            <div className="md:col-span-1 border rounded-xl bg-white/60">
                {chats.map(c => (
                    <button key={c.id} onClick={() => setActive(c.id)}
                            className={cn("w-full text-left px-3 py-2 border-b last:border-0", active === c.id ? "bg-[var(--mint)]/30" : "hover:bg-black/5")}>ห้อง {c.id}</button>
                ))}
                {chats.length === 0 && <div className="p-3 text-sm text-gray-600">ยังไม่มีห้องแชท</div>}
            </div>
            <div className="md:col-span-3 border rounded-xl bg-white/60 p-3">
                <div className="h-56 overflow-auto space-y-2">
                    {chat?.messages.map((m, i) => (
                        <div key={i}
                             className={cn("max-w-[80%] px-3 py-2 rounded-xl", m.from === meId ? "ml-auto bg-[var(--mint)]/60" : "bg-black/5")}>{m.text}</div>
                    ))}
                    {!chat && <div className="text-sm text-gray-600">เลือกห้องทางซ้ายเพื่อเริ่มแชท</div>}
                </div>
                <div className="mt-3 flex gap-2">
                    <input className="flex-1 px-3 py-2 rounded-xl border" value={text}
                           onChange={e => setText(e.target.value)} placeholder="พิมพ์ข้อความ..."/>
                    <button className="px-4 py-2 rounded-xl bg-black text-white" onClick={send}>ส่ง</button>
                </div>
            </div>
        </div>
    );
}

// ----------------------------- Provider Dashboard -----------------------------
function ProviderDashboard() {
    const me = Auth.me();
    const nav = useNavigate();
    useEffect(() => {
        if (!me) nav("/login");
    }, [me]);
    const [jobs, setJobs] = useState(DB.get("kg_jobs", []).filter(j => j.status === "AGREED" || j.status === "ASSIGNED" && j.providerId === me?.id));

    const income = [
        {month: "ม.ค.", value: 12000},
        {month: "ก.พ.", value: 9800},
        {month: "มี.ค.", value: 15100},
        {month: "เม.ย.", value: 13200},
        {month: "พ.ค.", value: 17150},
        {month: "มิ.ย.", value: 19600},
    ];

    function accept(job) {
        const all = DB.get("kg_jobs", []);
        const idx = all.findIndex(j => j.id === job.id);
        if (idx >= 0) {
            all[idx] = {...all[idx], status: "ASSIGNED", providerId: me?.id, updatedAt: Date.now()};
            DB.set("kg_jobs", all);
        }
        setJobs(all.filter(j => j.status === "AGREED" || (j.status === "ASSIGNED" && j.providerId === me?.id)));
    }

    return (
        <div className="grid gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">แดชบอร์ดผู้ให้บริการ</h1>
                <StarRating value={4.3}/>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-[var(--non-photo-blue)]/25">
                    <SectionTitle>รายได้ต่อเดือน</SectionTitle>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <AreaChart data={income} margin={{left: 8, right: 8, top: 10, bottom: 0}}>
                                <defs>
                                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.6}/>
                                        <stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3"/>
                                <XAxis dataKey="month"/>
                                <YAxis/>
                                <Tooltip/>
                                <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} fillOpacity={1}
                                      fill="url(#g1)"/>
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card>
                    <SectionTitle>งานในพื้นที่ (เกษตรกรและผู้รับซื้อ ตกลงแล้ว)</SectionTitle>
                    <div className="space-y-3">
                        {jobs.map(j => (
                            <div key={j.id}
                                 className="p-3 border rounded-xl bg-white/70 flex items-center justify-between">
                                <div>
                                    <div className="font-medium">{j.title}</div>
                                    <div className="text-sm text-gray-600">{j.location} • ค่าตอบแทน
                                        ≈ {j.reward.toLocaleString()} บาท
                                    </div>
                                </div>
                                {j.status === "AGREED" ? (
                                    <button className="px-3 py-1.5 rounded-xl bg-black text-white text-sm"
                                            onClick={() => accept(j)}>รับงานนี้</button>
                                ) : (
                                    <Pill tone="mint">กำลังดำเนินการ</Pill>
                                )}
                            </div>
                        ))}
                        {jobs.length === 0 && <div className="text-sm text-gray-600">ยังไม่มีงานในพื้นที่ของคุณ</div>}
                    </div>
                </Card>
            </div>
        </div>
    );
}

// ----------------------------- Buyer Dashboard -----------------------------
function BuyerDashboard() {
    const me = Auth.me();
    const nav = useNavigate();
    useEffect(() => {
        if (!me) nav("/login");
    }, [me]);
    const [fields] = useState(DB.get("kg_fields", []).filter(f => f.status !== "PENDING"));
    const [offers, setOffers] = useState({}); // fieldId -> price

    const typeAgg = useMemo(() => {
        const mp = new Map();
        for (const f of fields) {
            mp.set(f.crop, (mp.get(f.crop) || 0) + (f.biomass || 0));
        }
        return [...mp.entries()].map(([type, value]) => ({type, value}));
    }, [fields]);

    const COLORS = ["#16a34a", "#065f46", "#84cc16", "#22c55e", "#65a30d", "#166534"]; // green palette

    function submitOffer(field) {
        const price = parseFloat(offers[field.id] || 0);
        if (!price) return;
        // notify farmer
        const notis = DB.get("kg_notifications", []);
        notis.push({
            id: "n" + Math.random().toString(36).slice(2, 8),
            userId: field.farmerId,
            text: `มีข้อเสนอใหม่สำหรับ ${field.name}: ${price.toLocaleString()} บาท`,
            ts: Date.now()
        });
        DB.set("kg_notifications", notis);
        alert("ส่งข้อเสนอแล้ว");
    }

    return (
        <div className="grid gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">แดชบอร์ดผู้รับซื้อ/โรงงาน</h1>
                <StarRating value={4.6}/>
            </div>

            <div className="grid md:grid-cols-5 gap-6">
                <Card className="md:col-span-2 bg-[var(--charcoal)] text-white">
                    <SectionTitle>สัดส่วนประเภทชีวมวล</SectionTitle>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie dataKey="value" data={typeAgg} nameKey="type" outerRadius={90} label>
                                    {typeAgg.map((_, idx) => (<Cell key={idx} fill={COLORS[idx % COLORS.length]}/>))}
                                </Pie>
                                <Tooltip/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="md:col-span-3">
                    <SectionTitle>ตลาดกลางชีวมวล</SectionTitle>
                    <div className="space-y-3">
                        {fields.map(f => (
                            <div key={f.id} className="p-3 border rounded-xl bg-white/70">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="font-medium">{f.name} • {f.crop}</div>
                                        <div className="text-sm text-gray-600">{f.province} • ชีวมวล {f.biomass} kg •
                                            พื้นที่ {f.area} ไร่
                                        </div>
                                    </div>
                                    <StarRating value={4 + (f.id.charCodeAt(1) % 10) / 10}/>
                                </div>
                                <div className="mt-3 flex gap-2">
                                    <input type="number" placeholder="เสนอราคา (บาท)"
                                           className="px-3 py-2 rounded-xl border flex-1"
                                           value={offers[f.id] || ""}
                                           onChange={e => setOffers({...offers, [f.id]: e.target.value})}/>
                                    <button className="px-4 py-2 rounded-xl bg-black text-white"
                                            onClick={() => submitOffer(f)}>เสนอราคา
                                    </button>
                                    <button className="px-4 py-2 rounded-xl bg-white border"
                                            onClick={() => alert("เปิดแชทกับผู้ขายแล้ว (ตัวอย่าง)")}>ติดต่อผู้ขาย
                                    </button>
                                </div>
                            </div>
                        ))}
                        {fields.length === 0 && <div className="text-sm text-gray-600">ยังไม่มีแปลงพร้อมขาย</div>}
                    </div>
                </Card>
            </div>
        </div>
    );
}

// ----------------------------- Router App -----------------------------
export default function App() {
    return (
        <Router>
            <Shell>
                <Routes>
                    <Route path="/" element={<LandingPage/>}/>
                    <Route path="/register" element={<RegisterPage/>}/>
                    <Route path="/login" element={<LoginPage/>}/>
                    <Route path="/farmer-dashboard" element={<FarmerDashboard/>}/>
                    <Route path="/provider-dashboard" element={<ProviderDashboard/>}/>
                    <Route path="/buyer-dashboard" element={<BuyerDashboard/>}/>
                    <Route path="*" element={<NotFound/>}/>
                </Routes>
            </Shell>
        </Router>
    );
}

function NotFound() {
    return (
        <div className="grid place-items-center h-[60vh] text-center">
            <div>
                <div className="text-7xl">🧭</div>
                <h2 className="text-2xl font-semibold mt-2">ไม่พบหน้านี้</h2>
                <p className="text-gray-600">ตรวจสอบเส้นทางอีกครั้ง หรือกลับไปหน้าแรก</p>
                <Link to="/"
                      className="inline-block mt-3 px-4 py-2 rounded-xl bg-[var(--avocado)] text-white">กลับหน้าแรก</Link>
            </div>
        </div>
    );
}

/*
// ----------------------------- firebaseConfig.js (ตัวอย่าง) -----------------------------
// สร้างไฟล์นี้แยกต่างหากเมื่อจะเชื่อม Firebase จริง (ในเดโมนี้ยังไม่เรียกใช้จริง)
// export const firebaseConfig = {
//   apiKey: "...",
//   authDomain: "...",
//   projectId: "...",
//   storageBucket: "...",
//   messagingSenderId: "...",
//   appId: "...",
// };
// จากนั้นในโค้ดจริง คุณสามารถ init firebase และแทนที่ Mock Auth/DB ด้านบน
*/
