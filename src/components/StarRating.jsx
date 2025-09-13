import {useId, useState} from "react";

/**
 * Reusable StarRating component
 *
 * Props:
 * - value: number (0..outOf)
 * - outOf: total stars (default 5)
 * - size: "xs" | "sm" | "md" | "lg" (default "sm")
 * - color: filled star color (default #F59E0B)
 * - emptyColor: empty star color (default #E5E7EB)
 * - showValue: show numeric value to one decimal (default true)
 * - count: optional number of reviews to show in parentheses
 * - className: extra classes for wrapper
 * - onChange: if provided, makes stars clickable (sets rating 1..outOf)
 */
export default function StarRating({
                                       value = 0,
                                       outOf = 5,
                                       size = "sm",
                                       color = "#F59E0B",
                                       emptyColor = "#E5E7EB",
                                       showValue = true,
                                       count,
                                       className = "",
                                       onChange
                                   }) {
    const [hoverIdx, setHoverIdx] = useState(null); // preview index (0-based)
    const px = size === "xs" ? 12 : size === "md" ? 20 : size === "lg" ? 24 : 16;
    const safeValue = Math.max(0, Math.min(Number(value) || 0, outOf));
    const displayValue = hoverIdx != null ? hoverIdx + 1 : safeValue;

    return (
        <div className={`inline-flex items-center gap-1 ${className}`} aria-label={`คะแนน ${safeValue.toFixed(1)} จาก ${outOf}`}>
            {Array.from({ length: outOf }).map((_, i) => (
                <Star
                    key={i}
                    size={px}
                    color={color}
                    emptyColor={emptyColor}
                    fill={Math.max(0, Math.min(displayValue - i, 1))} // 0..1
                    interactive={typeof onChange === "function"}
                    onEnter={() => setHoverIdx(i)}
                    onLeave={() => setHoverIdx(null)}
                    onClick={() => onChange && onChange(i + 1)}
                />
            ))}
            {showValue && (
                <span className="ml-1 text-[11px] text-charcoal/70">{safeValue.toFixed(1)}</span>
            )}
            {typeof count === "number" && (
                <span className="text-[11px] text-charcoal/60">({count})</span>
            )}
        </div>
    );
}

function Star({ fill = 0, size = 16, color, emptyColor, interactive, onEnter, onLeave, onClick }) {
    // Unique id so clipPath doesn’t collide across instances
    const id = useId();
    const filledWidth = Math.round(fill * 24); // clip width in viewBox units

    const starPath = "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.62L12 2 9.19 8.62 2 9.24l5.46 4.73L5.82 21z";

    const Wrapper = interactive ? "button" : "span";
    const wrapperProps = interactive
        ? {
            type: "button",
            onMouseEnter: onEnter,
            onMouseLeave: onLeave,
            onFocus: onEnter,
            onBlur: onLeave,
            onClick,
            className: "p-0 m-0 border-0 bg-transparent cursor-pointer"
        }
        : { className: "select-none" };

    return (
        <Wrapper {...wrapperProps} aria-label={interactive ? `${Math.round(fill * 100)}%` : undefined}>
            <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
                <path d={starPath} fill={emptyColor} />
                <defs>
                    <clipPath id={`clip-${id}`}>
                        <rect x="0" y="0" width={filledWidth} height="24" />
                    </clipPath>
                </defs>
                <path d={starPath} fill={color} clipPath={`url(#clip-${id})`} />
            </svg>
        </Wrapper>
    );
}