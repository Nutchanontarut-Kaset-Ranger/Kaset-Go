import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";

export default function UserManagement() {
    const { listUsers, setVerificationStatus } = useApp();
    // 👆 ต้องมีฟังก์ชัน listUsers() ใน AppContext คืนค่า users ทั้งหมด
    const [users, setUsers] = useState([]);
    const [filter, setFilter] = useState("all"); // all | pending | approved | unsubmitted
    const [query, setQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("all"); // all | farmer | buyer | provider
    const [sortBy, setSortBy] = useState("nameAsc"); // nameAsc | nameDesc

    useEffect(() => {
        async function fetchUsers() {
            const all = await listUsers();
            setUsers(all);
        }
        fetchUsers();
    }, []);

    const filtered = users
      // status filter
      .filter(u => {
        if (filter === "all") return true;
        if (filter === "pending") return u.verificationStatus === "pending";
        if (filter === "approved") return u.verificationStatus === "approved";
        if (filter === "unsubmitted") return u.verificationStatus === "unsubmitted";
        return true;
      })
      // role filter
      .filter(u => roleFilter === "all" ? true : (u.role === roleFilter))
      // search by name or phone (case-insensitive for name)
      .filter(u => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        const name = (u.name || "").toLowerCase();
        const phone = (u.phone || "");
        return name.includes(q) || phone.includes(q);
      })
      // sort
      .sort((a,b)=>{
        const an = (a.name || "").toLowerCase();
        const bn = (b.name || "").toLowerCase();
        if (sortBy === 'nameAsc') return an.localeCompare(bn);
        if (sortBy === 'nameDesc') return bn.localeCompare(an);
        return 0;
      });

    return (
        <section className="p-6">
            <h1 className="heading text-xl mb-4">จัดการผู้ใช้</h1>

            {/* Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                className={`px-3 py-1.5 rounded-xl text-sm transition border focus:outline-none focus:ring-2 focus:ring-offset-1 ${filter==='all' ? 'bg-avocado text-white border-avocado' : 'bg-white text-charcoal hover:bg-black/5'}`}
                aria-pressed={filter==='all'}
                onClick={()=>setFilter('all')}
              >ทั้งหมด</button>

              <button
                className={`px-3 py-1.5 rounded-xl text-sm transition border focus:outline-none focus:ring-2 focus:ring-offset-1 ${filter==='approved' ? 'bg-avocado text-white border-avocado' : 'bg-white text-charcoal hover:bg-black/5'}`}
                aria-pressed={filter==='approved'}
                onClick={()=>setFilter('approved')}
              >ยืนยันแล้ว</button>

              <button
                className={`px-3 py-1.5 rounded-xl text-sm transition border focus:outline-none focus:ring-2 focus:ring-offset-1 ${filter==='pending' ? 'bg-avocado text-white border-avocado' : 'bg-white text-charcoal hover:bg-black/5'}`}
                aria-pressed={filter==='pending'}
                onClick={()=>setFilter('pending')}
              >รอยืนยัน</button>

              <button
                className={`px-3 py-1.5 rounded-xl text-sm transition border focus:outline-none focus:ring-2 focus:ring-offset-1 ${filter==='unsubmitted' ? 'bg-avocado text-white border-avocado' : 'bg-white text-charcoal hover:bg-black/5'}`}
                aria-pressed={filter==='unsubmitted'}
                onClick={()=>setFilter('unsubmitted')}
              >ยังไม่ส่ง</button>
            </div>

            {/* Search & role/sort */}
            <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                type="text"
                className="w-full px-3 py-2 rounded-xl border"
                placeholder="ค้นหาชื่อหรือเบอร์โทร..."
                value={query}
                onChange={e=>setQuery(e.target.value)}
              />
              <select
                className="w-full px-3 py-2 rounded-xl border"
                value={roleFilter}
                onChange={e=>setRoleFilter(e.target.value)}
              >
                <option value="all">ทุกบทบาท</option>
                <option value="farmer">Farmer</option>
                <option value="buyer">Buyer</option>
                <option value="provider">Provider</option>
              </select>
              <select
                className="w-full px-3 py-2 rounded-xl border"
                value={sortBy}
                onChange={e=>setSortBy(e.target.value)}
              >
                <option value="nameAsc">เรียงชื่อ ก → ฮ</option>
                <option value="nameDesc">เรียงชื่อ ฮ → ก</option>
              </select>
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