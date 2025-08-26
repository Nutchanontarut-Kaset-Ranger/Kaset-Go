import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import Card from "./Card.jsx";

export default function ProfileModal(){
    const { user, setProfileModal, editProfile } = useApp();
    const [firstName, setFirstName] = useState(user.firstName || (user.name?.split(' ')[0] || ''));
    const [lastName, setLastName] = useState(user.lastName || (user.name?.split(' ').slice(1).join(' ') || ''));
    const [dob, setDob] = useState(user.dob || ''); // เก็บรูปแบบ "วัน/เดือน/ปี พ.ศ." ตาม UI
    const [phone, setPhone] = useState(user.phone || '');
    const [email, setEmail] = useState(user.email || ''); // optional
    const [file, setFile] = useState(null);

    function save(){
        const name = `${firstName} ${lastName}`.trim();
        editProfile({ name, firstName, lastName, dob, phone, email, avatarFile: file });
        setProfileModal(false);
    }

    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center">
        <div className="absolute inset-0 bg-black/40" onClick={()=>setProfileModal(false)} />
        <div className="relative z-10 w-[90vw] max-w-md">
          <Card>
            <div className="heading mb-2">แก้ไขโปรไฟล์</div>

            <div className="grid gap-3 text-sm">
              <div className="flex items-center gap-3">
                <img src={user.avatar} alt="avatar" className="h-14 w-14 rounded-full object-cover"/>
                <div className="flex-1">
                  <label className="muted">รูปโปรไฟล์ (ถ้ามี)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-1 block w-full text-xs"
                    onChange={e=>setFile(e.target.files?.[0]||null)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="muted">ชื่อ</label>
                  <input
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10"
                    value={firstName}
                    onChange={e=>setFirstName(e.target.value)}
                    placeholder="เช่น สมชาย"
                  />
                </div>
                <div>
                  <label className="muted">นามสกุล</label>
                  <input
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10"
                    value={lastName}
                    onChange={e=>setLastName(e.target.value)}
                    placeholder="เช่น ใจดี"
                  />
                </div>
              </div>

              <div>
                <label className="muted">วัน/เดือน/ปี พ.ศ.</label>
                <input
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10"
                  value={dob}
                  onChange={e=>setDob(e.target.value)}
                  placeholder="เช่น 01/01/2540"
                />
              </div>

              <div>
                <label className="muted">เบอร์โทรศัพท์</label>
                <input
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10"
                  value={phone}
                  onChange={e=>setPhone(e.target.value)}
                  placeholder="เช่น 0800000000"
                />
              </div>

              <div>
                <label className="muted">อีเมล (ไม่บังคับ)</label>
                <input
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10"
                  value={email}
                  onChange={e=>setEmail(e.target.value)}
                  placeholder="name@example.com"
                  type="email"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button className="btn-secondary" onClick={()=>setProfileModal(false)}>ยกเลิก</button>
              <button className="btn-primary" onClick={save}>บันทึก</button>
            </div>
          </Card>
        </div>
      </div>
    );
}