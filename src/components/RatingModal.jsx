import React, {useEffect, useMemo, useState} from "react";
import {useApp} from "../context/AppContext.jsx";
import Card from "../components/Card.jsx";

// Unified Rating Modal (emoji star), works for both Farmer/Buyer flows
// - Single source of truth: ui.ratingModal
// - Supports onSave and (compat) onSubmit callback
// - Legacy fallback: providerId/rateProvider + credit popup
export default function RatingModal() {
    const {ui, setRatingModal, rateProvider, setCreditPopup} = useApp();

    // Snapshot so payload won't flicker on re-render
    const modal = useMemo(() => ui?.ratingModal ?? null, [ui?.ratingModal]);

    const [score, setScore] = useState(5);
    const [saving, setSaving] = useState(false);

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

    if (!modal) return null;
    // Respect modal.open flag if provided
    if (Object.prototype.hasOwnProperty.call(modal, "open") && !modal.open) return null;

    const title = modal.title || "ให้คะแนน";
    const subtitle = modal.subtitle || "คลิกจำนวนดาวเพื่อให้คะแนน";

    // ---- Save handler ----
    async function handleSave() {
        if (saving) return;
        setSaving(true);
        try {
            // Prefer explicit callbacks
            const cb = (typeof modal.onSave === "function" ? modal.onSave
                : typeof modal.onSubmit === "function" ? modal.onSubmit
                    : null);

            if (cb) {
                // Pass score (and note if modal wiring uses it)
                await Promise.resolve(cb(Number(score), modal.note ?? undefined));
            } else {
                // Legacy fallback flows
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
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40" onClick={handleLater} />

            {/* Modal */}
            <div
                className="relative z-[10000] w-[min(92vw,420px)]"
                onClick={(e) => e.stopPropagation()}
                aria-modal="true"
                role="dialog"
            >
                <Card>
                    <div className="heading mb-1">{title}</div>
                    <div className="text-sm text-charcoal/70 mb-3">{subtitle}</div>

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
                                    className={`text-2xl leading-none select-none transition-opacity ${active ? "opacity-100" : "opacity-40"}`}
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