import {useEffect, useState} from "react";

/**
 * Modern Card
 * - Soft glassy background with subtle ring & shadow
 * - Hover lift (optional via `interactive`)
 * - Mount fade + slide-in animation
 * - Optional header area: title / subtitle / actions
 *
 * Props:
 *  - className: string (extra classes)
 *  - interactive: boolean (enables hover lift & shadow)
 *  - title?: string | ReactNode
 *  - subtitle?: string | ReactNode
 *  - actions?: ReactNode (right-side actions in header)
 */
export default function Card({
                                 children,
                                 className = "",
                                 interactive = false,
                                 title,
                                 subtitle,
                                 actions,
                             }) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        // trigger mount animation on next frame
        const id = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(id);
    }, []);

    const base = [
        "relative rounded-2xl bg-white/80 backdrop-blur-sm",
        "ring-1 ring-black/5 shadow-sm",
        "transition-all duration-500",
        mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1",
        interactive ? "hover:-translate-y-0.5 hover:shadow-xl hover:ring-black/10" : "",
        "p-5",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={base}>
            {/* decorative glow */}
            <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-mint/20 blur-2xl"/>

            {(title || actions || subtitle) && (
                <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        {title && <div className="text-base font-semibold text-charcoal truncate">{title}</div>}
                        {subtitle && <div className="mt-0.5 text-xs text-charcoal/70 truncate">{subtitle}</div>}
                    </div>
                    {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
                </div>
            )}

            {/* subtle top shimmer line */}
            <div
                className="absolute inset-x-3 top-2 h-px bg-gradient-to-r from-transparent via-mint/50 to-transparent opacity-60"/>

            <div className="relative z-10">{children}</div>
        </div>
    );
}