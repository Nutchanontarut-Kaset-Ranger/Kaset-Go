import {Link} from "react-router-dom";

export default function NotFound() {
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