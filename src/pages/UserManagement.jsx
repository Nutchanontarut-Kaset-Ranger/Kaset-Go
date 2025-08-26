import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";

export default function UserManagement() {
    const { listUsers, setVerificationStatus } = useApp();
    // 👆 ต้องมีฟังก์ชัน listUsers() ใน AppContext คืนค่า users ทั้งหมด
    const [users, setUsers] = useState([]);
    const [filter, setFilter] = useState("all"); // all | pending | approved

    useEffect(() => {
        async function fetchUsers() {
            const all = await listUsers();
            setUsers(all);
        }
        fetchUsers();
    }, []);

    const filtered = users.filter(u => {
        if (filter === "all") return true;
        if (filter === "pending") return u.verificationStatus === "pending";
        if (filter === "approved") return u.verificationStatus === "approved";
        return true;
    });

    return (
        <section className="p-6">
            <h1 className="heading text-xl mb-4">จัดการผู้ใช้</h1>

            {/* Filter */}
            <div className="mb-4 flex gap-2">
                <button className={`btn ${filter==="all"?"btn-primary":"btn-secondary"}`} onClick={()=>setFilter("all")}>ทั้งหมด</button>
                <button className={`btn ${filter==="pending"?"btn-primary":"btn-secondary"}`} onClick={()=>setFilter("pending")}>รอยืนยัน</button>
                <button className={`btn ${filter==="approved"?"btn-primary":"btn-secondary"}`} onClick={()=>setFilter("approved")}>ยืนยันแล้ว</button>
            </div>

            {/* Table */}
            <table className="w-full text-sm border">
                <thead className="bg-gray-100">
                <tr>
                    <th className="p-2 border">ชื่อ</th>
                    <th className="p-2 border">เบอร์โทร</th>
                    <th className="p-2 border">บทบาท</th>
                    <th className="p-2 border">สถานะยืนยัน</th>
                    <th className="p-2 border">จัดการ</th>
                </tr>
                </thead>
                <tbody>
                {filtered.map(u => (
                    <tr key={u.id} className="border-t">
                        <td className="p-2">{u.name || "-"}</td>
                        <td className="p-2">{u.phone}</td>
                        <td className="p-2">{u.role}</td>
                        <td className="p-2">
                            {u.verificationStatus === "approved"
                                ? <span className="text-green-600">ยืนยันแล้ว</span>
                                : u.verificationStatus === "pending"
                                    ? <span className="text-yellow-600">รอยืนยัน</span>
                                    : <span className="text-gray-500">ยังไม่ส่ง</span>
                            }
                        </td>
                        <td className="p-2 flex gap-2">
                            {u.verificationStatus !== "approved" && (
                                <button className="btn-primary text-xs"
                                        onClick={()=>setVerificationStatus(u.id, "approved")}>
                                    อนุมัติ
                                </button>
                            )}
                            {u.verificationStatus !== "rejected" && (
                                <button className="btn-secondary text-xs"
                                        onClick={()=>setVerificationStatus(u.id, "rejected")}>
                                    ปฏิเสธ
                                </button>
                            )}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </section>
    );
}