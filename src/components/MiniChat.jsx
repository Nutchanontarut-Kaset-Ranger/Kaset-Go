import {useEffect, useState} from "react";
import {getChats, getCurrentUser, sendMessage} from "../services/mockData";

export default function MiniChat({meId}) {
    const [chats, setChats] = useState(getChats());
    const [active, setActive] = useState(chats[0]?.id || null);
    const [text, setText] = useState("");

    // refresh เมื่อ storage เปลี่ยน (อีกแท็บ/อีก action)
    useEffect(() => {
        const onStorage = () => setChats(getChats());
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    const chat = chats.find(c => c.id === active);

    function onSend() {
        if (!text.trim() || !chat) return;
        // สมมติคุย 1-1: หา id อีกฝั่ง
        const otherId = chat.members.find(m => m !== meId) || getCurrentUser()?.id;
        sendMessage(text, meId, otherId);
        setText("");
        setChats(getChats());
    }

    return (
        <div className="grid md:grid-cols-4 gap-3">
            <div className="md:col-span-1 border rounded-xl bg-white/60">
                {chats.map(c => (
                    <button key={c.id} onClick={() => setActive(c.id)}
                            className={`w-full text-left px-3 py-2 border-b last:border-0 ${active === c.id ? "bg-[var(--mint)]/30" : "hover:bg-black/5"}`}>
                        ห้อง {c.id}
                    </button>
                ))}
                {chats.length === 0 && <div className="p-3 text-sm text-gray-600">ยังไม่มีห้องแชท</div>}
            </div>
            <div className="md:col-span-3 border rounded-xl bg-white/60 p-3">
                <div className="h-56 overflow-auto space-y-2">
                    {chat?.messages.map((m, i) => (
                        <div key={i}
                             className={`max-w-[80%] px-3 py-2 rounded-xl ${m.from === meId ? "ml-auto bg-[var(--mint)]/60" : "bg-black/5"}`}>{m.text}</div>
                    ))}
                    {!chat && <div className="text-sm text-gray-600">เลือกห้องทางซ้ายเพื่อเริ่มแชท</div>}
                </div>
                <div className="mt-3 flex gap-2">
                    <input className="flex-1 px-3 py-2 rounded-xl border" value={text}
                           onChange={e => setText(e.target.value)} placeholder="พิมพ์ข้อความ..."/>
                    <button className="px-4 py-2 rounded-xl bg-black text-white" onClick={onSend}>ส่ง</button>
                </div>
            </div>
        </div>
    );
}