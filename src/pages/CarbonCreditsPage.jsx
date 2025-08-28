import DashboardLayout from "../components/DashboardLayout.jsx";
import {useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import {useMemo} from "react";
import {CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import Card from "../components/Card.jsx";

export default function CarbonCreditsPage() {
    const {db, user} = useApp();
    const navigate = useNavigate();
    const hist = (db.carbonHistory[user.id] || []).sort((a, b) => a.ts - b.ts);
    const series = useMemo(() => {
        let acc = 0;
        return hist.map(h => ({date: new Date(h.ts).toLocaleDateString(), add: h.amount, total: (acc += h.amount)}));
    }, [hist]);

    return (
        <DashboardLayout title="คาร์บอนเครดิตของฉัน">
            <div className="flex items-center justify-end mb-3">
                <button
                    className="btn-primary px-2 py-1 text-xs"
                    onClick={() => navigate('/farmer-dashboard')}
                >
                    กลับหน้าแรก
                </button>
            </div>
            <Card>
                <div className="heading mb-2">กราฟการสะสม</div>
                <div className="h-64">
                    <ResponsiveContainer>
                        <LineChart data={series}>
                            <CartesianGrid strokeDasharray="3 3"/>
                            <XAxis dataKey="date" stroke="#2C444C"/><YAxis stroke="#2C444C"/><Tooltip/>
                            <Line type="monotone" dataKey="total" stroke="#618F00" strokeWidth={2} dot/>
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <Card className="mt-4">
                <div className="heading mb-2">ประวัติการรับเครดิต</div>
                <div className="space-y-2">
                    {hist.slice().reverse().map(h => (
                        <div key={h.id} className="p-2 border rounded-lg flex items-center justify-between">
                            <div className="text-sm">งาน {h.jobId}</div>
                            <div className="text-sm">+{h.amount}</div>
                            <div className="text-xs muted">{new Date(h.ts).toLocaleString()}</div>
                        </div>
                    ))}
                    {!hist.length && <div className="muted">ยังไม่มีประวัติ</div>}
                </div>
            </Card>
        </DashboardLayout>
    );
}