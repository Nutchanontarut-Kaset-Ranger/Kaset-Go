// src/lib/carbon.js
// Util คำนวณคาร์บอนเครดิต/กำไรสุทธิ ตาม T-VER (ซังข้าวโพดเผากลางแจ้ง)

export const EF = {
    CH4: 2.05,  // kg CH4 / ton dry biomass
    N2O: 0.09   // kg N2O / ton dry biomass
};

export const GWP = {
    CH4: 28,    // 100-year GWP (AR5)
    N2O: 265
};

/**
 * คำนวณคาร์บอนเครดิตจากน้ำหนักสด (kg/tons) + ความชื้น
 * return: dryWeightTons, kgCO2e_CH4, kgCO2e_N2O, totalCredits(tCO2e)
 */
export function calculateTVERCarbonFromWet({ wetWeightKg = 0, wetWeightTons, moisturePercentage = 15 }) {
    const wetTons = Number.isFinite(wetWeightTons) && wetWeightTons > 0
        ? Number(wetWeightTons)
        : (Number(wetWeightKg) || 0) / 1000;

    const dryWeightTons = wetTons * (1 - (Number(moisturePercentage) || 0) / 100);

    const kgCO2e_CH4 = dryWeightTons * EF.CH4 * GWP.CH4;
    const kgCO2e_N2O = dryWeightTons * EF.N2O * GWP.N2O;
    const totalCredits = (kgCO2e_CH4 + kgCO2e_N2O) / 1000; // tCO2e

    return { dryWeightTons, kgCO2e_CH4, kgCO2e_N2O, totalCredits };
}

/**
 * คำนวณผลประโยชน์สุทธิของโครงการ (รวมการแบ่งสัดส่วน)
 * รับทั้ง kg หรือ tons ก็ได้
 */
export function calculateTVERCreditProfit(inputs) {
    const {
        wetWeightTons,
        wetWeightKg,
        moisturePercentage = 15,
        creditPricePerTon = 0,
        projectCosts = { registration: 0, vvb: 0, monitoring: 0 },
        farmerSharePercentage = 50
    } = inputs || {};

    const carbon = calculateTVERCarbonFromWet({ wetWeightTons, wetWeightKg, moisturePercentage });

    const grossRevenue = carbon.totalCredits * Number(creditPricePerTon || 0);
    const totalCosts = Number(projectCosts.registration || 0) +
        Number(projectCosts.vvb || 0) +
        Number(projectCosts.monitoring || 0);
    const netProfit = Math.max(0, grossRevenue - totalCosts);
    const farmerShare = Math.min(100, Math.max(0, Number(farmerSharePercentage || 0)));
    const buyerShare = 100 - farmerShare;

    return {
        inputs: {
            wetWeightTons: Number.isFinite(wetWeightTons) ? wetWeightTons : (Number(wetWeightKg || 0) / 1000),
            moisturePercentage: Number(moisturePercentage),
            creditPricePerTon: Number(creditPricePerTon),
            projectCosts,
            farmerSharePercentage: farmerShare
        },
        results: {
            dryWeightTons: carbon.dryWeightTons,
            totalCreditsGenerated: carbon.totalCredits, // tCO2e
            componentsKgCO2e: { CH4: carbon.kgCO2e_CH4, N2O: carbon.kgCO2e_N2O },
            financials: {
                grossRevenue,
                totalCosts,
                netProfit,
                farmerNetProfit: netProfit * (farmerShare / 100),
                buyerNetProfit: netProfit * (buyerShare / 100)
            },
            allocation: {
                // แบ่ง "เครดิต" ตามสัดส่วนเดียวกับผลประโยชน์ (สามารถปรับตรรกะได้)
                farmerCredits: carbon.totalCredits * (farmerShare / 100),
                buyerCredits: carbon.totalCredits * (buyerShare / 100)
            }
        }
    };
}