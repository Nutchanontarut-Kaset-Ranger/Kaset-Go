export default function Pill({children, tone = "mint"}) {
    const cls = [
        "px-2.5 py-1 rounded-full text-xs font-medium",
        tone === "gold" && "bg-[var(--harvest-gold)]/15 text-yellow-900",
        tone === "mint" && "bg-[var(--mint)]/20 text-emerald-900",
        tone === "blue" && "bg-[var(--non-photo-blue)]/30 text-slate-800",
        tone === "charcoal" && "bg-[var(--charcoal)]/20 text-slate-100",
    ].filter(Boolean).join(" ");
    return <span className={cls}>{children}</span>;
}