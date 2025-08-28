import Card from "../components/Card.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import {useApp} from "../context/AppContext.jsx";
import {useMemo} from "react";
import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";

export default function ProviderDashboard() {
    const {
        user,
        db,
        setProfileModal,
        listOpenJobs,
        acceptJob,
        finishJob,
        providerDecline,
        providerCheckin,
        providerAddPhoto,
        avgProvider
    } = useApp();
    const openJobs = listOpenJobs();
    const myJobs = db.jobs.filter(j => j.providerId === user?.id);
    const myAvg = avgProvider(user?.id || "");

    const income = useMemo(() => [
        {m: "ม.ค.", v: 12000}, {m: "ก.พ.", v: 9800}, {m: "มี.ค.", v: 15100},
        {m: "เม.ย.", v: 13200}, {m: "พ.ค.", v: 17150}, {m: "มิ.ย.", v: 19600},
    ], []);

    function onPhoto(e, jobId) {
        const f = e.target.files?.[0];
        if (!f) return;
        const fr = new FileReader();
        fr.onload = () => providerAddPhoto(jobId, fr.result);
        fr.readAsDataURL(f);
    }

    return (
        <DashboardLayout title="แดชบอร์ดผู้ให้บริการ">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">

                <Card className="md:col-span-2 flex items-center gap-4">
                    <img src={user.avatar} className="h-14 w-14 rounded-full"/>
                    <div className="flex-1">
                        <div className="text-sm muted">{new Date().toLocaleDateString()}</div>
                        <div className="text-lg heading">{user.name}</div>
                        <div className="text-sm muted">คะแนนเฉลี่ย</div>
                        <div className="text-avocado font-semibold">{myAvg.toFixed ? myAvg.toFixed(2) : myAvg}</div>
                    </div>
                    <button className="btn-secondary" onClick={() => setProfileModal(true)}>แก้ไขโปรไฟล์</button>
                </Card>

                <Card className="md:col-span-3">
                    <div className="heading mb-2">รายได้ต่อเดือน</div>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <AreaChart data={income}>
                                <defs>
                                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#618F00" stopOpacity={0.7}/>
                                        <stop offset="95%" stopColor="#618F00" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3"/>
                                <XAxis dataKey="m" stroke="#2C444C"/><YAxis stroke="#2C444C"/><Tooltip/>
                                <Area type="monotone" dataKey="v" stroke="#618F00" strokeWidth={2} fill="url(#g1)"/>
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="md:col-span-5">
                    <div className="heading mb-2">งานที่รอรับ</div>
                    <div className="grid md:grid-cols-2 gap-3">
                        {openJobs.map(j => {
                            const f = db.fields.find(x => x.id === j.fieldId);
                            const farmer = db.users.find(u => u.id === j.farmerId);
                            return (
                                <div key={j.id} className="p-3 border rounded-xl2">
                                    <div className="font-medium">{f?.name} - {farmer?.name}</div>
                                    <div className="text-sm muted">สถานะ: {j.status}</div>
                                    <div className="mt-2 flex gap-2">
                                        <button className="btn-primary"
                                                onClick={() => acceptJob(j.id, user.id)}>รับงานนี้
                                        </button>
                                        <button className="btn-danger"
                                                onClick={() => providerDecline(j.id)}>ไม่พร้อมรับงาน
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                        {!openJobs.length && <div className="muted">ยังไม่มีงานเปิด</div>}
                    </div>
                </Card>

                <Card className="md:col-span-5">
                    <div className="heading mb-2">งานของฉัน</div>
                    <div className="space-y-3">
                        {myJobs.map(j => {
                            const f = db.fields.find(x => x.id === j.fieldId);
                            const buyer = db.users.find(u => u.id === j.buyerId);
                            return (
                                <div key={j.id} className="p-3 border rounded-xl2">
                                    <div
                                        className="font-medium">{f?.name} - {db.users.find(u => u.id === j.farmerId)?.name}</div>
                                    <div className="text-sm muted">ปลายทาง: {buyer?.name} • สถานะ: {j.status}</div>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        <button className="btn-secondary"
                                                onClick={() => providerCheckin(j.id)}>เช็คอิน
                                        </button>
                                        <label className="btn-secondary cursor-pointer">
                                            เพิ่มรูปถ่าย
                                            <input type="file" accept="image/*" className="hidden"
                                                   onChange={e => onPhoto(e, j.id)}/>
                                        </label>
                                        {j.status === "ASSIGNED" && (
                                            <button className="btn-primary"
                                                    onClick={() => finishJob(j.id)}>จบงาน</button>
                                        )}
                                    </div>
                                    {j.photos?.length > 0 && (
                                        <div className="mt-2 flex gap-2 overflow-auto">
                                            {j.photos.map((p, i) => (
                                                <img key={i} src={p} className="h-20 rounded-lg"/>))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {!myJobs.length && <div className="muted">ยังไม่มีงานของฉัน</div>}
                    </div>
                </Card>
            </div>
        </DashboardLayout>
    );
}