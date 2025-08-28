import {useApp} from "../context/AppContext.jsx";

export default function CreditPopup() {
    const {ui, setCreditPopup, db, user} = useApp();
    const total = (db.carbonWallet[user.id] || 0);

    return (
        <div className="fixed inset-0 z-[55]">
            <div className="absolute inset-0 bg-black/40" onClick={() => setCreditPopup(null)}/>
            <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 card w-[min(92vw,420px)] text-center">
                <div className="text-6xl mb-2">🎉</div>
                <div className="heading text-xl">คาร์บอนเครดิตที่ได้รับ +{ui.creditPopup.amount}</div>
                <div className="muted mt-1">สะสมทั้งหมด: <b className="text-avocado">{total}</b></div>
                <button className="btn-primary mt-4" onClick={() => setCreditPopup(null)}>ปิด</button>
            </div>
        </div>
    );
}