import {useApp} from "../context/AppContext.jsx";
import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";

export default function CarbonCredits() {
    const {db, user} = useApp();
    const list = (db.carbonHistory[user.id] || []).sort((a, b) => a.ts - b.ts);
    const sumSeries = list.map((r, i) => ({
        name: new Date(r.ts).toLocaleDateString(),
        value: list.slice(0, i + 1).reduce((s, x) => s + x.amount, 0)
    }));

    return (
        <section className="min-h-screen w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card">
                    <div className="heading mb-2">คาร์บอนเครดิตสะสม</div>
                    <div className="h-64 md:h-72">
                        <ResponsiveContainer>
                            <AreaChart data={sumSeries}>
                                <defs>
                                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#54BE8C" stopOpacity={0.6}/>
                                        <stop offset="100%" stopColor="#54BE8C" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3"/>
                                <XAxis dataKey="name" stroke="#2C444C"/><YAxis stroke="#2C444C"/><Tooltip/>
                                <Area type="monotone" dataKey="value" stroke="#618F00" fill="url(#g)" strokeWidth={2}/>
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="card">
                    <div className="heading mb-2">ประวัติการรับเครดิต</div>
                    <div className="max-h-72 overflow-y-auto">
                        <table className="w-full text-sm">
                            <thead>
                            <tr className="text-left text-charcoal/70">
                                <th className="py-2">วันที่</th>
                                <th>จำนวน</th>
                            </tr>
                            </thead>
                            <tbody>
                            {list.map(r => (
                                <tr key={r.id} className="border-t">
                                    <td className="py-2">{new Date(r.ts).toLocaleString()}</td>
                                    <td>+{r.amount}</td>
                                </tr>
                            ))}
                            {!list.length && <tr>
                                <td colSpan={2} className="py-3 muted">ยังไม่มีข้อมูล</td>
                            </tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </section>
    );
}