import {useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";

export default function DevBypass() {
    const {devLoginAs} = useApp();
    const nav = useNavigate();

    function go(role) {
        // Reuse existing mock account if available to avoid creating duplicates
        const u = devLoginAs(role, {reuse: true});
        nav(`/${u.role}-dashboard`);
    }

    return (
        <section className="w-full min-h-screen flex items-center justify-center px-4 bg-white">
            <div className="card w-full max-w-md text-center">
                <div className="heading text-xl mb-2">Developer Bypass</div>
                <p className="text-charcoal/70 text-sm mb-4">ข้ามขั้นตอนล็อกอินเพื่อทดสอบหน้าจอ</p>
                <div className="grid grid-cols-1 gap-2">
                    <button className="btn-primary" onClick={() => go("farmer")}>ไป Farmer Dashboard</button>
                    <button className="btn-primary" onClick={() => go("buyer")}>ไป Buyer Dashboard</button>
                    <button
                        className="btn-danger w-full mt-2"
                        onClick={() => {
                            if (window.confirm("คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลทั้งหมดใน LocalStorage?")) {
                                localStorage.clear();
                                window.location.reload();
                            }
                        }}
                    >
                        รีเซ็ต LocalStorage
                    </button>
                </div>
                <div className="mt-4 border-t pt-4">
                    <button className="btn-secondary w-full" onClick={() => nav('/user-management')}>
                        ไปหน้า User Management
                    </button>
                </div>
            </div>
        </section>
    );
}