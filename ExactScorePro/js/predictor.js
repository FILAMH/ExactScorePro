class ExactScorePredictor {
    constructor() {
        this.config = CONFIG.MODEL;
    }
    
    calculateTeamMetrics(teamName) {
        const stats = APP_DATA.teamStats[teamName];
        if (!stats || stats.goalsScored.length < 3) {
            return this.defaultMetrics(teamName);
        }
        
        const recent = stats.goalsScored.slice(-this.config.WINDOW);
        const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const expected = this.getExpectedGoals(teamName);
        const variance = recent.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / recent.length;
        const std = Math.sqrt(variance) || 0.5;
        const deviation = (avg - expected) / std;
        
        let phase = 'NEUTRAL';
        if (deviation < -this.config.REGULATION_THRESHOLD) phase = 'OVER_DUE';
        if (deviation > this.config.REGULATION_THRESHOLD) phase = 'UNDER_DUE';
        
        // Volatilité
        const volatility = std;
        
        return { avg, std, expected, deviation, phase, volatility, recentGoals: recent };
    }
    
    defaultMetrics(teamName) {
        const exp = this.getExpectedGoals(teamName);
        return { avg: exp, std: 0.5, expected: exp, deviation: 0, phase: 'INSUFFISANT', volatility: 0.5, recentGoals: [] };
    }
    
    getExpectedGoals(teamName) {
        const rating = CONFIG.TEAM_RATINGS[teamName.toLowerCase()] || 75;
        return 0.5 + (rating - 70) * 0.15;
    }
    
    calculateDynamicLambda(teamName, metrics, opponentMetrics) {
        let lambda = this.getExpectedGoals(teamName);
        
        if (metrics.phase === 'OVER_DUE') lambda *= this.config.BURST_COEFFICIENT;
        else if (metrics.phase === 'UNDER_DUE') lambda *= 0.65;
        
        if (metrics.phase === 'OVER_DUE' && opponentMetrics.phase === 'UNDER_DUE') {
            lambda *= this.config.DOUBLE_COMPENSATION;
        }
        
        if (lambda > this.config.BURST_CAP) lambda = this.config.BURST_CAP;
        
        // ============================================
        // NOUVEAU : Appliquer le Drift Factor du jour
        // ============================================
        // Si les scores du jour sont plus élevés que l'historique, on augmente lambda
        // Si les scores du jour sont plus bas, on réduit lambda
        if (APP_DATA.driftFactor && APP_DATA.driftFactor !== 1.0) {
            lambda *= APP_DATA.driftFactor;
        }
        
        return lambda;
    }
    
    poissonProb(k, lambda) {
        if (lambda <= 0) return k === 0 ? 1 : 0;
        return Math.pow(lambda, k) * Math.exp(-lambda) / this.factorial(k);
    }
    
    factorial(n) {
        if (n <= 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) result *= i;
        return result;
    }
    
    predictMatch(team1, team2, odds) {
        const metrics1 = this.calculateTeamMetrics(team1);
        const metrics2 = this.calculateTeamMetrics(team2);
        
        const lambda1 = this.calculateDynamicLambda(team1, metrics1, metrics2);
        const lambda2 = this.calculateDynamicLambda(team2, metrics2, metrics1);
        
        // Générer les probabilités
        const scores = [];
        for (let i = 0; i <= 7; i++) {
            for (let j = 0; j <= 7; j++) {
                const prob = this.poissonProb(i, lambda1) * this.poissonProb(j, lambda2);
                scores.push({ score: `${i}-${j}`, probability: prob, home: i, away: j });
            }
        }
        
        scores.sort((a, b) => b.probability - a.probability);
        
        const top3 = scores.slice(0, 3);
        const totalProb = top3.reduce((s, x) => s + x.probability, 0);
        top3.forEach(s => s.probabilityPct = totalProb > 0 ? (s.probability / totalProb * 100) : 0);
        
        const top5 = scores.slice(0, 5);
        const totalProb5 = top5.reduce((s, x) => s + x.probability, 0);
        top5.forEach(s => s.probabilityPct5 = totalProb5 > 0 ? (s.probability / totalProb5 * 100) : 0);
        
        const confidence = this.calculateConfidence(metrics1, metrics2, top3);
        const isDouble = metrics1.phase === 'OVER_DUE' && metrics2.phase === 'UNDER_DUE';
        const recommendations = this.generateRecommendations(lambda1, lambda2, odds);
        
        // Ratio lambda et signaux
        const lambdaRatio = lambda2 > 0 ? lambda1 / lambda2 : 999;
        const maxVolatility = Math.max(metrics1.volatility, metrics2.volatility);
        
        // ============================================
        // NOUVEAU : Filtre de confiance Pré-Match (18%)
        // ============================================
        // Si la probabilité du Top 1 est inférieure à 18%, 
        // le système avertit qu'il faut attendre le début du match
        const preGameSafe = top3[0].probabilityPct >= 18;
        const preGameWarning = !preGameSafe ? 
            '⚠️ PRÉDICTION INCERTAINE – ATTENDRE LES 3 PREMIÈRES MINUTES DU MATCH' : 
            '✅ CONFIANCE SUFFISANTE – Pari avant-match possible';
        
        return {
            team1, team2, top3, top5, confidence,
            phase1: metrics1.phase, phase2: metrics2.phase,
            deviation1: metrics1.deviation, deviation2: metrics2.deviation,
            lambda1: lambda1.toFixed(2), lambda2: lambda2.toFixed(2),
            lambdaRatio, maxVolatility,
            isDouble, recommendations, odds,
            // NOUVEAU
            preGameSafe, preGameWarning,
            driftFactor: APP_DATA.driftFactor ? APP_DATA.driftFactor.toFixed(2) : '1.00'
        };
    }
    
    calculateConfidence(metrics1, metrics2, top3) {
        let confidence = 50;
        if (metrics1.deviation < -2.0) confidence += 20;
        else if (metrics1.deviation < -1.3) confidence += 10;
        if (metrics1.phase === 'OVER_DUE' && metrics2.phase === 'UNDER_DUE') confidence += 15;
        if (top3[0].probabilityPct > 15) confidence += 10;
        if (top3[0].probabilityPct > 20) confidence += 5;
        return Math.min(Math.max(confidence, 10), 100);
    }
    
    generateRecommendations(lambda1, lambda2, odds) {
        const recs = [];
        const totalLambda = lambda1 + lambda2;
        
        let pOver25 = 0;
        for (let k = 0; k <= 2; k++) pOver25 += this.poissonProb(k, totalLambda);
        pOver25 = 1 - pOver25;
        
        if (pOver25 > 0.6) recs.push({ type: 'Over 2.5 buts', probability: (pOver25 * 100).toFixed(1) + '%', signal: 'FORT' });
        else if (pOver25 < 0.4) recs.push({ type: 'Under 2.5 buts', probability: ((1 - pOver25) * 100).toFixed(1) + '%', signal: 'FORT' });
        
        const pHome = 1 - this.poissonProb(0, lambda1);
        const pAway = 1 - this.poissonProb(0, lambda2);
        const pBTTS = pHome * pAway;
        
        if (pBTTS > 0.6) recs.push({ type: 'BTTS Oui', probability: (pBTTS * 100).toFixed(1) + '%', signal: 'FORT' });
        else if (pBTTS < 0.4) recs.push({ type: 'BTTS Non', probability: ((1 - pBTTS) * 100).toFixed(1) + '%', signal: 'FORT' });
        
        return recs;
    }
    
    findBestCombination(predictions) {
        const eligible = predictions.filter(p => p.qualityScore >= CONFIG.MODEL.QUALITY_THRESHOLD_MEDIUM);
        if (eligible.length < 2) return null;
        
        let bestCombo = null;
        let bestScore = 0;
        
        for (let i = 0; i < eligible.length; i++) {
            for (let j = i + 1; j < eligible.length; j++) {
                const p1 = eligible[i];
                const p2 = eligible[j];
                let score = p1.qualityScore + p2.qualityScore;
                if (p1.isDouble) score += 20;
                if (p2.isDouble) score += 20;
                
                if (score > bestScore) {
                    bestScore = score;
                    bestCombo = {
                        match1: p1, match2: p2, combinedScore: score,
                        combinedProb: (p1.top3[0].probabilityPct / 100) * (p2.top3[0].probabilityPct / 100),
                        predictedScore1: p1.top3[0].score, predictedScore2: p2.top3[0].score
                    };
                }
            }
        }
        return bestCombo;
    }
}

const predictor = new ExactScorePredictor();

function runFullAnalysis() {
    updateTeamStats();
    
    const predictions = [];
    
    for (const match of APP_DATA.upcomingMatches) {
        const prediction = predictor.predictMatch(match.team1, match.team2, match.odds);
        // Analyse des cotes
        if (typeof analyzeOdds === 'function') {
            const oddsAnalysis = analyzeOdds(prediction, match.odds);
            prediction.oddsSignals = oddsAnalysis.signals;
            prediction.oddsScore = oddsAnalysis.score;
            prediction.valueBets = oddsAnalysis.valueBets || [];
        } else {
            prediction.oddsSignals = [];
            prediction.oddsScore = 0;
            prediction.valueBets = [];
        }
        // Score de qualité
        if (typeof calculateQualityScore === 'function') {
            const quality = calculateQualityScore(prediction);
            prediction.qualityScore = quality.score;
            prediction.qualityLevel = quality.level;
            prediction.qualityMessage = quality.message;
            prediction.qualityColor = quality.color;
        } else {
            prediction.qualityScore = 50;
            prediction.qualityLevel = 'MEDIUM';
            prediction.qualityMessage = '';
            prediction.qualityColor = '#ffa502';
        }
        predictions.push(prediction);
    }
    
    const combination = predictor.findBestCombination(predictions);
    
    return {
        predictions,
        combination,
        totalAnalyzed: predictions.length,
        highQuality: predictions.filter(p => p.qualityLevel === 'HIGH').length,
        mediumQuality: predictions.filter(p => p.qualityLevel === 'MEDIUM').length,
        lowQuality: predictions.filter(p => p.qualityLevel === 'LOW').length
    };
}