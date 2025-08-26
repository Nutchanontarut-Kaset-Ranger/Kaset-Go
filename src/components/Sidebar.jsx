import { NavLink } from "react-router-dom";

const items = [
    { to:"/farmer-dashboard",   label:"แดชบอร์ดเกษตรกร" },
    { to:"/provider-dashboard", label:"แดชบอร์ดผู้ให้บริการ" },
    { to:"/buyer-dashboard",    label:"แดชบอร์ดผู้รับซื้อ/โรงงาน" },
];

export default function Sidebar({ onNavigate }){
    return (
        <aside className="w-64 h-full bg-white border-r">
            <div className="p-4 font-semibold">เมนู</div>
            <nav className="px-2 space-y-1">
                {items.map(it=>(
                    <NavLink
                        key={it.to}
                        to={it.to}
                        onClick={onNavigate}
                        className={({isActive}) =>
                            `block px-3 py-2 rounded-lg text-sm ${isActive ? "bg-primary-green text-white" : "hover:bg-black/5"}`
                        }
                    >
                        {it.label}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}