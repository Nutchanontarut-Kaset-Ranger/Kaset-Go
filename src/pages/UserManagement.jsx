// src/pages/UserManagement.jsx
import {useMemo, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import Card from "../components/Card.jsx";

export default function UserManagement() {
    const {db, setVerificationStatus} = useApp();
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") || "users";

    const [detailOpen, setDetailOpen] = useState(false);
    const [activeReq, setActiveReq] = useState(null); // verification request object

    // สร้าง map: uid -> user
    const userById = useMemo(() => {
        const m = new Map();
        (db.users || []).forEach(u => m.set(u.id, u));
        return m;
    }, [db.users]);

    const kycRows = useMemo(() => {
        return (db.verificationRequests || [])
            .slice()
            .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0))
            .map(r => {
                const u = userById.get(r.uid);
                return {
                    ...r,
                    user: u || {id: r.uid, name: "(ไม่พบผู้ใช้)", role: r.role, verified: "unverified"}
                };
            });
    }, [db.verificationRequests, userById]);

    const switchTab = (t) => setParams(p => {
        p.set("tab", t);
        return p;
    });

    function StatusPill({status}) {
        const map = {
            approved: {text: "อนุมัติแล้ว", cls: "bg-mint/15 text-avocado border-mint/30"},
            rejected: {text: "ถูกปฏิเสธ", cls: "bg-tangerine-red/10 text-tangerine-red border-tangerine-red/20"},
            pending: {text: "กำลังตรวจสอบ", cls: "bg-yellow-100 text-yellow-800 border-yellow-200"},
        };
        const cur = map[status] || map.pending;
        return <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs border ${cur.cls}`}>{cur.text}</span>;
    }

    return (
        <section className="w-full min-h-screen px-4 py-6">
            <div className="mx-auto w-full max-w-6xl">
                <div className="heading mb-3">User Management</div>

                {/* Tabs */}
                <div className="mb-4 inline-flex rounded-xl border border-black/10 bg-white p-0.5">
                    <button
                        onClick={() => switchTab("users")}
                        className={`px-3 py-1.5 text-sm rounded-lg transition ${tab === "users" ? "bg-mint/15 text-avocado font-medium" : "text-charcoal/70 hover:bg-black/5"}`}
                    >
                        Users
                    </button>
                    <button
                        onClick={() => switchTab("kyc")}
                        className={`px-3 py-1.5 text-sm rounded-lg transition ${tab === "kyc" ? "bg-mint/15 text-avocado font-medium" : "text-charcoal/70 hover:bg-black/5"}`}
                    >
                        KYC Requests
                    </button>
                </div>

                {/* USERS TAB */}
                {tab === "users" && (
                    <Card>
                        <div className="heading mb-2">รายชื่อผู้ใช้</div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                <tr className="text-left text-charcoal/70">
                                    <th className="py-2 pr-3">ชื่อ</th>
                                    <th className="py-2 pr-3">บทบาท</th>
                                    <th className="py-2 pr-3">สถานะยืนยัน</th>
                                    <th className="py-2 pr-3">เบอร์โทร</th>
                                    <th className="py-2">อีเมล</th>
                                </tr>
                                </thead>
                                <tbody>
                                {(db.users || []).map(u => (
                                    <tr key={u.id} className="border-t border-black/5">
                                        <td className="py-2 pr-3">{u.name || "-"}</td>
                                        <td className="py-2 pr-3">{u.role || "-"}</td>
                                        <td className="py-2 pr-3">{u.verified || "unverified"}</td>
                                        <td className="py-2 pr-3">{u.phone || "-"}</td>
                                        <td className="py-2">{u.email || "-"}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}

                {/* KYC TAB */}
                {tab === "kyc" && (
                    <Card>
                        <div className="heading mb-2">คำขอยืนยันตัวตน (KYC)</div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                <tr className="text-left text-charcoal/70">
                                    <th className="py-2 pr-3">ผู้ใช้</th>
                                    <th className="py-2 pr-3">บทบาท</th>
                                    <th className="py-2 pr-3">สถานะคำขอ</th>
                                    <th className="py-2 pr-3">ส่งเมื่อ</th>
                                    <th className="py-2 pr-3">อัปเดตล่าสุด</th>
                                    <th className="py-2">การดำเนินการ</th>
                                </tr>
                                </thead>
                                <tbody>
                                {kycRows.length === 0 && (
                                    <tr>
                                        <td className="py-4 text-charcoal/60" colSpan={6}>ยังไม่มีคำขอยืนยันตัวตน</td>
                                    </tr>
                                )}
                                {kycRows.map(r => (
                                    <tr key={r.id} className="border-t border-black/5">
                                        <td className="py-2 pr-3">{r.user?.name || "-"}</td>
                                        <td className="py-2 pr-3">{r.user?.role || r.role || "-"}</td>
                                        <td className="py-2 pr-3"><StatusPill status={r.status}/></td>
                                        <td className="py-2 pr-3">{r.submittedAt ? new Date(r.submittedAt).toLocaleString("th-TH") : "-"}</td>
                                        <td className="py-2 pr-3">{r.updatedAt ? new Date(r.updatedAt).toLocaleString("th-TH") : "-"}</td>
                                        <td className="py-2">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    className="btn-secondary px-2 py-1 text-xs"
                                                    onClick={() => {
                                                        setActiveReq(r);
                                                        setDetailOpen(true);
                                                    }}
                                                >
                                                    ดูข้อมูล
                                                </button>
                                                <button
                                                    className="btn-primary px-2 py-1 text-xs"
                                                    onClick={() => setVerificationStatus(r.uid, "approved")}
                                                >
                                                    อนุมัติ
                                                </button>
                                                <button
                                                    className="px-2 py-1 text-xs rounded-xl border border-tangerine-red text-tangerine-red hover:bg-tangerine-red/10"
                                                    onClick={() => setVerificationStatus(r.uid, "rejected")}
                                                >
                                                    ปฏิเสธ
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}
            </div>

            {/* DETAILS MODAL */}
            {detailOpen && activeReq && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setDetailOpen(false)}/>
                    <div className="relative z-10 w-[90vw] max-w-2xl">
                        <Card>
                            <div className="heading mb-3">รายละเอียดคำขอยืนยันตัวตน</div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                <div>
                                    <div className="muted mb-1">ผู้ใช้</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.user?.name || "-"}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">บทบาท</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.user?.role || activeReq.role || "-"}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">สถานะคำขอ</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.status}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">เลขบัตรประชาชน</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.idNumber || "-"}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">ธนาคาร</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.bankName || "-"}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">เลขที่บัญชี</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.bankNumber || "-"}</div>
                                </div>
                                <div className="md:col-span-2">
                                    <div className="muted mb-1">ที่อยู่</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.address || "-"}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">ไฟล์บัตรประชาชน</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.idCardName || "-"}</div>
                                </div>
                                <div>
                                    <div className="muted mb-1">ไฟล์เซลฟี่คู่บัตร</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.selfieName || "-"}</div>
                                </div>
                                <div className="md:col-span-2">
                                    <div className="muted mb-1">เอกสารสิทธิ์ที่ดิน</div>
                                    <div
                                        className="px-3 py-2 rounded-xl border border-black/10 bg-black/5">{activeReq.fields?.landDocName || "-"}</div>
                                </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-2">
                                <div className="text-xs text-charcoal/60">
                                    ส่งเมื่อ: {activeReq.submittedAt ? new Date(activeReq.submittedAt).toLocaleString("th-TH") : "-"}
                                    {" • "}
                                    อัปเดตล่าสุด: {activeReq.updatedAt ? new Date(activeReq.updatedAt).toLocaleString("th-TH") : "-"}
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="btn-secondary" onClick={() => setDetailOpen(false)}>ปิด</button>
                                    <button className="btn-primary" onClick={() => {
                                        setVerificationStatus(activeReq.uid, "approved");
                                        setDetailOpen(false);
                                    }}>
                                        อนุมัติ
                                    </button>
                                    <button
                                        className="px-3 py-2 rounded-xl border border-tangerine-red text-tangerine-red hover:bg-tangerine-red/10"
                                        onClick={() => {
                                            setVerificationStatus(activeReq.uid, "rejected");
                                            setDetailOpen(false);
                                        }}>
                                        ปฏิเสธ
                                    </button>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            )}
        </section>
    );
}