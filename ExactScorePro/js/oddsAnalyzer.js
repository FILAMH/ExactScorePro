// ============================================
// ANALYSE DES COTES BOOKMAKER - AVEC VALUE FINDER
// ============================================

function analyzeOdds(prediction, odds) {
    const signals = [];
    let score = 0;
    const valueBets = [];
    
    if (!odds) return { signals: ['Aucune cote fournie'], score: 0, valueBets: [] };
    
    // ============================================
    // NOUVEAU : VALUE FINDER - Scores Exact
    // Compare la probabilité calculée par notre système
    // avec la probabilité implicite des cotes bookmaker
    // ============================================
    
    // Parcourir le top 3 des scores prédits
    for (const scoreObj of prediction.top3) {
        const scoreKey = scoreObj.score; // ex: "2-1", "1-1", "3-1"
        const ourProb = scoreObj.probabilityPct / 100; // ex: 0.116 pour 11.6%
        
        // Chercher si le bookmaker a une cote pour ce score exact
        // Format attendu dans les odds : "2-1" = 8.5
        const bookOdd = odds[scoreKey];
        
        if (bookOdd && bookOdd > 0) {
            const bookProb = 1 / bookOdd; // Probabilité implicite du bookmaker
            const valueRatio = ourProb / bookProb; // Ratio de value
            
            // Si notre probabilité est 20% supérieure à celle du bookmaker
            // C'est un VALUE BET (le bookmaker sous-estime ce score)
            if (valueRatio > 1.2) {
                const valuePercent = ((valueRatio - 1) * 100).toFixed(1);
                valueBets.push({
                    score: scoreKey,
                    ourProb: (ourProb * 100).toFixed(1) + '%',
                    bookProb: (bookProb * 100).toFixed(1) + '%',
                    odd: bookOdd,
                    valueRatio: valueRatio.toFixed(2),
                    valuePercent: valuePercent,
                    signal: valueRatio > 1.5 ? 'VALUE BET FORT 🟢' : 'VALUE BET 🟡'
                });
                signals.push(`💰 VALUE BET ${scoreKey} : Notre proba ${(ourProb*100).toFixed(1)}% vs Book ${(bookProb*100).toFixed(1)}% (cote ${bookOdd}, value +${valuePercent}%)`);
                score += 25;
            }
        }
    }
    
    // ============================================
    // 1. Analyser la cote du match nul
    // ============================================
    if (odds['X']) {
        const impliedProb = 1 / odds['X'];
        let drawProb = 0;
        if (prediction.top5) {
            for (const s of prediction.top5) {
                if (s.home === s.away) drawProb += s.probability;
            }
        }
        
        if (drawProb > impliedProb * 1.5) {
            signals.push(`Nul sous-estimé (${(drawProb*100).toFixed(1)}% vs ${(impliedProb*100).toFixed(1)}%)`);
            score += 25;
        }
    }
    
    // ============================================
    // 2. Analyser la cote Over 2.5
    // ============================================
    if (odds['O2.5']) {
        const totalLambda = parseFloat(prediction.lambda1) + parseFloat(prediction.lambda2);
        let pOver25 = 0;
        for (let k = 0; k <= 2; k++) {
            pOver25 += Math.pow(totalLambda, k) * Math.exp(-totalLambda) / factorial(k);
        }
        pOver25 = 1 - pOver25;
        const impliedOver = 1 / odds['O2.5'];
        
        if (pOver25 > impliedOver * 1.3) {
            signals.push(`Over 2.5 sous-estimé (${(pOver25*100).toFixed(1)}% vs ${(impliedOver*100).toFixed(1)}%)`);
            score += 20;
        }
    }
    
    // ============================================
    // 3. Analyser la cote BTTS
    // ============================================
    if (odds['BTTS_O']) {
        const pHome = 1 - Math.exp(-parseFloat(prediction.lambda1));
        const pAway = 1 - Math.exp(-parseFloat(prediction.lambda2));
        const pBTTS = pHome * pAway;
        const impliedBTTS = 1 / odds['BTTS_O'];
        
        if (pBTTS > impliedBTTS * 1.3) {
            signals.push(`BTTS sous-estimé (${(pBTTS*100).toFixed(1)}% vs ${(impliedBTTS*100).toFixed(1)}%)`);
            score += 20;
        }
    }
    
    // ============================================
    // 4. Analyser la cote 1X2
    // ============================================
    if (odds['1'] && odds['2']) {
        const pHomeWin = 1 - Math.exp(-parseFloat(prediction.lambda1));
        const pAwayWin = 1 - Math.exp(-parseFloat(prediction.lambda2));
        const impliedHome = 1 / odds['1'];
        const impliedAway = 1 / odds['2'];
        
        if (pHomeWin > impliedHome * 1.4) {
            signals.push(`Victoire domicile sous-estimée (${(pHomeWin*100).toFixed(1)}% vs ${(impliedHome*100).toFixed(1)}%)`);
            score += 15;
        }
        if (pAwayWin > impliedAway * 1.4) {
            signals.push(`Victoire extérieur sous-estimée (${(pAwayWin*100).toFixed(1)}% vs ${(impliedAway*100).toFixed(1)}%)`);
            score += 15;
        }
    }
    
    // ============================================
    // 5. NOUVEAU : Analyser les cotes Over/Under 3.5
    // ============================================
    if (odds['O3.5']) {
        const totalLambda = parseFloat(prediction.lambda1) + parseFloat(prediction.lambda2);
        let pOver35 = 0;
        for (let k = 0; k <= 3; k++) {
            pOver35 += Math.pow(totalLambda, k) * Math.exp(-totalLambda) / factorial(k);
        }
        pOver35 = 1 - pOver35;
        const impliedOver35 = 1 / odds['O3.5'];
        
        if (pOver35 > impliedOver35 * 1.3) {
            signals.push(`Over 3.5 sous-estimé (${(pOver35*100).toFixed(1)}% vs ${(impliedOver35*100).toFixed(1)}%)`);
            score += 15;
        }
    }
    
    if (signals.length === 0) signals.push('Aucun écart significatif avec les cotes');
    
    return { 
        signals, 
        score: Math.min(score, 80), 
        valueBets 
    };
}

function factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
}