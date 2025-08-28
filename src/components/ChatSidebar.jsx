import {useState} from "react";
import {useApp} from "../context/AppContext.jsx";

export default function ChatSidebar() {
    const {db, user, listChats, sendMessage, closeChat} = useApp();
    const chats = listChats();
    const [active, setActive] = useState(chats[0]?.id || null);
    const [text, setText] = useState("");
    const chat = chats.find(c => c.id === active);

    const membersName = (c) => {
        const otherId = c.members.find(m => m !== user.id);
        return db.users.find(u => u.id === otherId)?.name || "ไม่ทราบชื่อ";
    };

    function onSend() {
        if (!chat || !text.trim()) return;
        sendMessage(chat.id, text.trim());
        setText("");
    }

    return (
        <div className="fixed inset-0 z-[60]">
            <div className="absolute inset-0 bg-black/40" onClick={closeChat}/>
            <div
                className="absolute right-0 top-0 h-full w-[min(92vw,380px)] bg-white border-l shadow-soft flex flex-col">
                <div className="px-3 py-2 border-b flex items-center justify-between">
                    <div className="heading">แชท</div>
                    <button className="text-sm underline text-mint" onClick={closeChat}>ปิด</button>
                </div>
                <div className="flex-1 grid grid-cols-3">
                    <div className="border-r overflow-auto">
                        {chats.map(c => (
                            <button key={c.id} onClick={() => setActive(c.id)}
                                    className={`w-full text-left px-3 py-2 border-b ${active === c.id ? "bg-mint/10" : ""}`}>
                                <div className="text-sm">{membersName(c)}</div>
                            </button>
                        ))}
                        {!chats.length && <div className="p-3 muted text-sm">ยังไม่มีการสนทนา</div>}
                    </div>
                    <div className="col-span-2 flex flex-col">
                        <div className="flex-1 overflow-auto p-2 space-y-2">
                            {chat?.messages.map((m, i) => (
                                <div key={i}
                                     className={`max-w-[80%] px-3 py-2 rounded-xl ${m.from === user.id ? "ml-auto bg-mint/20" : "bg-black/5"}`}>
                                    {m.text}
                                </div>
                            ))}
                            {!chat && <div className="p-3 muted text-sm">เลือกห้องทางซ้าย</div>}
                        </div>
                        <div className="p-2 border-t flex gap-2">
                            <input className="flex-1 px-3 py-2 rounded-xl border" value={text}
                                   onChange={e => setText(e.target.value)} placeholder="พิมพ์ข้อความ..."/>
                            <button className="btn-primary" onClick={onSend}>ส่ง</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}