import {useApp} from "../context/AppContext.jsx";

export default function NotificationsPopover() {
    const {db, user, closeNotif} = useApp();
    const list = db.notifications
        .filter(n => n.userId === user?.id)
        .sort((a, b) => b.ts - a.ts);

    return (
        <div className="fixed top-14 right-3 z-[60] w-[min(92vw,380px)] card">
            <div className="flex items-center justify-between mb-2">
                <div className="heading">การแจ้งเตือน</div>
                <button className="text-sm underline text-mint" onClick={closeNotif}>ปิด</button>
            </div>
            <div className="max-h-[60vh] overflow-auto space-y-2">
                {list.map(n => (
                    <div key={n.id} className="p-2 rounded-lg border">
                        <div className="text-sm">{n.text}</div>
                        <div className="text-xs muted mt-0.5">{new Date(n.ts).toLocaleString()}</div>
                    </div>
                ))}
                {!list.length && <div className="muted text-sm">ยังไม่มีการแจ้งเตือน</div>}
            </div>
        </div>
    );
}