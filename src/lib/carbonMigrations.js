// src/lib/carbonMigrations.js
// โมดูลกลางสำหรับจัดระเบียบดัชนีและ backfill ประวัติ

export function buildIndexesFromLegacy(db) {
    if (!db) return db;

    // jobsById
    if (!db.jobsById && Array.isArray(db.jobs)) {
        db.jobsById = Object.fromEntries(
            db.jobs.map((j) => [j.id ?? j.jobId ?? j.code, j]).filter(([k]) => !!k)
        );
    }
    // buyersById
    if (!db.buyersById) {
        if (Array.isArray(db.buyers)) {
            db.buyersById = Object.fromEntries(
                db.buyers.map((b) => [b.id ?? b.uid, b]).filter(([k]) => !!k)
            );
        } else if (db.buyers && !Array.isArray(db.buyers)) {
            db.buyersById = db.buyers;
        } else if (db.organizations && !Array.isArray(db.organizations)) {
            db.buyersById = db.organizations;
        }
    }
    return db;
}

export function backfillHistoryBuyerFromJobs(db) {
    if (!db?.carbonHistory || !db.jobsById) return;

    Object.keys(db.carbonHistory).forEach((uid) => {
        db.carbonHistory[uid].forEach((r) => {
            const isEarn =
                (r.type ?? (r.amount >= 0 ? "earn" : "spend"))?.toLowerCase?.() === "earn";
            if (!isEarn) return;

            // ข้ามถ้ามีอยู่แล้ว
            if (r.buyerId && r.buyerName) return;

            const job = r.jobId ? db.jobsById[r.jobId] : null;
            const buyerId =
                r.buyerId ?? job?.buyerId ?? r?.buyer?.id ?? r?.buyer?.uid ?? null;
            const buyerName =
                r.buyerName ??
                job?.buyerName ??
                r?.buyer?.displayName ??
                r?.buyer?.name ??
                r?.buyer?.nameTH ??
                r?.buyer?.companyName ??
                r?.buyer?.orgName ??
                null;

            if (buyerId) r.buyerId = buyerId;
            if (buyerName) r.buyerName = buyerName;
        });
    });
}