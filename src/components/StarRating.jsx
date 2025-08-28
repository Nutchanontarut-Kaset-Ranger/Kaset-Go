import {useState} from "react";

export default function StarRating({value = 0, onChange, size = 22}) {
    const [hover, setHover] = useState(0);
    const cur = hover || value;
    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map(n => (
                <button
                    key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
                    onClick={() => onChange?.(n)} aria-label={`${n} ดาว`}
                >
                    <svg width={size} height={size} viewBox="0 0 24 24"
                         fill={cur >= n ? "#F59E0B" : "none"} stroke="#F59E0B" strokeWidth="2">
                        <path
                            d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                    </svg>
                </button>
            ))}
            <span className="ml-1 text-sm text-black/60">{(value || 0).toFixed ? value.toFixed(1) : value}</span>
        </div>
    );
}