// ============================================
// MOTEUR DE QUALITÉ - SCORE DE FIABILITÉ
// ============================================

function calculateQualityScore(prediction) {
    let score = 0;
    
    // P1 - Régulation (max 35 points)
    if (prediction.phase1 === 'OVER_DUE' && prediction.deviation1 < -2.0) score += 35;
    else if (prediction.phase1 === 'OVER_DUE') score += 25;
    else if (prediction.phase1 === 'UNDER_DUE') score += 15;
    
    if (prediction.phase2 === 'OVER_DUE' && prediction.deviation2 < -2.0) score += 35;
    else if (prediction.phase2 === 'OVER_DUE') score += 25;
    else if (prediction.phase2 === 'UNDER_DUE') score += 15;
    
    // Cap régulation à 35
    score = Math.min(score, 35);
    
    // P2 - Cotes bookmaker (max 30 points)
    if (prediction.oddsScore) {
        score += Math.min(prediction.oddsScore, 30);
    }
    
    // P3 - Rapport λ (max 20 points)
    if (prediction.lambdaRatio > 2.0 || prediction.lambdaRatio < 0.5) score += 20;
    else if (prediction.lambdaRatio > 1.5 || prediction.lambdaRatio < 0.67) score += 10;
    
    // P4 - Volatilité (max 15 points)
    if (prediction.maxVolatility > 2.0) score += 15;
    else if (prediction.maxVolatility > 1.5) score += 10;
    else if (prediction.maxVolatility > 1.0) score += 5;
    
    // Bonus double compensation
    if (prediction.isDouble) score += 20;
    
    // Déterminer le niveau
    let level, message, color;
    if (score >= CONFIG.MODEL.QUALITY_THRESHOLD_HIGH) {
        level = 'HIGH';
        message = '✅ FORT - Parier sur le Top 3 scores exacts';
        color = '#2ed573';
    } else if (score >= CONFIG.MODEL.QUALITY_THRESHOLD_MEDIUM) {
        level = 'MEDIUM';
        message = '⚠️ MOYEN - Parier sur Over/BTTS uniquement';
        color = '#ffa502';
    } else {
        level = 'LOW';
        message = '❌ FAIBLE - ÉVITER ce match';
        color = '#ff4757';
    }
    
    return { score: Math.min(score, 100), level, message, color };
}