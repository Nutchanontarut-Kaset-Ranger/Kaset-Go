import React, { useEffect, useMemo, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import Card from "../components/Card.jsx";

/**
 * Unified Rating Modal (emoji star) for Farmer/Buyer
 * - Source of truth: ui.ratingModal
 * - Opens only when explicitly open OR has actionable config
 * - When closed: unmount (return null) so it won't block clicks underneath
 */
export default function RatingModal() {
    const { ui, setRatingModal, rateProvider, setCreditPopup } = useApp();

    // Snapshot so payload won't flicker on re-render
    const modal = useMemo(() => ui?.ratingModal ?? null, [ui?.ratingModal]);

    const [score, setScore] = useState(5);
    const [saving, setSaving] = useState(false);

    // Reset local states on modal change
    useEffect(() => {
        if (modal) {
            setScore(typeof modal.initialScore === "number" ? modal.initialScore : 5);
            setSaving(false);
        }
    }, [modal]);

    // Close on ESC
    useEffect(() => {
        if (!modal) return;
        const onKey = (e) => {
            if (e.key === "Escape") handleLater();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [modal, saving]);

    // ---- Visibility gate (CRITICAL) ----
    // Render only when:
    // - modal.open === true, OR
    // - an actionable handler exists (onSave/onSubmit), OR
    // - legacy props present (providerId / credit)
    const visible =
        !!modal &&
        (
            modal.open === true ||
            typeof modal.onSave === "function" ||
            typeof modal.onSubmit === "function" ||
            !!modal.providerId ||
            typeof modal.credit === "number"
        );

    if (!visible) return null;

    const title = modal.title || "ให้คะแนน";
    const subtitle = modal.subtitle || "คลิกจำนวนดาวเพื่อให้คะแนน";

    // ---- Save handler ----
    async function handleSave() {
        if (saving) return;
        setSaving(true);
        try {
            // Prefer explicit callbacks
            const cb =
                typeof modal.onSave === "function"
                    ? modal.onSave
                    : typeof modal.onSubmit === "function"
                        ? modal.onSubmit
                        : null;

            if (cb) {
                // Pass score (and note if wiring uses it)
                await Promise.resolve(cb(Number(score), modal.note ?? undefined));
            } else {
                // Legacy fallbacks
                if (modal.providerId) {
                    await Promise.resolve(rateProvider(modal.providerId, Number(score)));
                }
                if (typeof modal.credit === "number") {
                    setCreditPopup({ amount: modal.credit, total: null });
                }
            }
        } finally {
            setSaving(false);
            // Always close by nulling the modal (do not set {open:false})
            setRatingModal(null);
        }
    }

    function handleLater() {
        if (saving) return; // don't allow close while saving
        setRatingModal(null);
    }

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center" aria-modal="true" role="dialog">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40" onClick={handleLater} />

            {/* Modal */}
            <div
                className="relative z-[10000] w-[min(92vw,420px)]"
                onClick={(e) => e.stopPropagation()}
                aria-labelledby="rating-modal-title"
                aria-describedby="rating-modal-subtitle"
            >
                <Card>
                    <div id="rating-modal-title" className="heading mb-1">
                        {title}
                    </div>
                    <div id="rating-modal-subtitle" className="text-sm text-charcoal/70 mb-3">
                        {subtitle}
                    </div>

                    {/* Emoji Stars */}
                    <div className="flex justify-center gap-1 mb-4">
                        {[1, 2, 3, 4, 5].map((n) => {
                            const active = n <= score;
                            return (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => setScore(n)}
                                    aria-label={`${n} ดาว`}
                                    className={`text-2xl leading-none select-none transition-opacity ${
                                        active ? "opacity-100" : "opacity-40"
                                    }`}
                                >
                                    ⭐️
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-2 flex items-center justify-end gap-2">
                        <button type="button" className="btn-secondary" onClick={handleLater} disabled={saving}>
                            ภายหลัง
                        </button>
                        <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
                            {saving ? "กำลังบันทึก..." : "บันทึก"}
                        </button>
                    </div>
                </Card>
            </div>
        </div>
    );
}