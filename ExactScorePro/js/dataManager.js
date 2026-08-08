// ============================================
// GESTION DES DONNÉES - AVEC DRIFT FACTOR
// ============================================

// Stockage global des données
let APP_DATA = {
    matches24h: [],
    matchesYesterday: [],
    matchesBefore: [],
    upcomingMatches: [],
    teamStats: {},
    // NOUVEAU : Dérive du jour
    driftFactor: 1.0,
    historicalAvgGoals: 5.5,
    todayAvgGoals: 5.5
};

// Sauvegarder les données
function saveData(type) {
    const textareaId = {
        '24h': 'data24h',
        'yesterday': 'dataYesterday',
        'before': 'dataBefore',
        'upcoming': 'dataUpcoming'
    };
    
    const storageKey = {
        '24h': CONFIG.STORAGE_KEYS.DATA_24H,
        'yesterday': CONFIG.STORAGE_KEYS.DATA_YESTERDAY,
        'before': CONFIG.STORAGE_KEYS.DATA_BEFORE,
        'upcoming': CONFIG.STORAGE_KEYS.DATA_UPCOMING
    };
    
    const textarea = document.getElementById(textareaId[type]);
    if (!textarea) {
        console.error('Textarea not found:', textareaId[type]);
        return;
    }
    const data = textarea.value;
    
    // Sauvegarder dans localStorage
    localStorage.setItem(storageKey[type], data);
    
    // Parser et stocker dans APP_DATA
    if (type === 'upcoming') {
        APP_DATA.upcomingMatches = parseUpcomingMatches(data);
    } else {
        const matches = parseResults(data);
        if (type === '24h') APP_DATA.matches24h = matches;
        if (type === 'yesterday') APP_DATA.matchesYesterday = matches;
        if (type === 'before') APP_DATA.matchesBefore = matches;
    }
    
    // NOUVEAU : Calculer le Drift Factor après chaque sauvegarde
    calculateDriftFactor();
    
    // Mettre à jour les compteurs
    updateCounters();
    
    // Notification
    if (typeof showNotification === 'function') {
        showNotification(`Données ${type} sauvegardées ✅`);
    } else {
        alert(`Données ${type} sauvegardées avec succès !`);
    }
}

// ============================================
// NOUVEAU : Calcul du Drift Factor
// ============================================
function calculateDriftFactor() {
    // Calculer la moyenne historique (J-2 + J-1)
    const allHistorical = [...APP_DATA.matchesYesterday, ...APP_DATA.matchesBefore];
    
    if (allHistorical.length === 0) {
        APP_DATA.historicalAvgGoals = 5.5;
        APP_DATA.todayAvgGoals = 5.5;
        APP_DATA.driftFactor = 1.0;
        console.log('📊 Drift Factor : PAS ASSEZ DE DONNÉES HISTORIQUES');
        return;
    }
    
    let totalHistoricalGoals = 0;
    for (const match of allHistorical) {
        totalHistoricalGoals += match.score1 + match.score2;
    }
    APP_DATA.historicalAvgGoals = totalHistoricalGoals / allHistorical.length;
    
    // Calculer la moyenne du jour (24h)
    if (APP_DATA.matches24h.length === 0) {
        APP_DATA.todayAvgGoals = APP_DATA.historicalAvgGoals;
        APP_DATA.driftFactor = 1.0;
        console.log('📊 Drift Factor : AUCUN MATCH AUJOURD\'HUI - Base = 1.0');
        return;
    }
    
    let totalTodayGoals = 0;
    for (const match of APP_DATA.matches24h) {
        totalTodayGoals += match.score1 + match.score2;
    }
    APP_DATA.todayAvgGoals = totalTodayGoals / APP_DATA.matches24h.length;
    
    // Calculer le Drift Factor
    APP_DATA.driftFactor = APP_DATA.todayAvgGoals / APP_DATA.historicalAvgGoals;
    
    // Limiter le drift entre 0.5 et 1.5 pour éviter les valeurs extrêmes
    APP_DATA.driftFactor = Math.max(0.5, Math.min(1.5, APP_DATA.driftFactor));
    
    // Log pour déboguer
    const driftStatus = APP_DATA.driftFactor > 1.05 ? '🔥 ÉLEVÉ' : 
                       APP_DATA.driftFactor < 0.95 ? '❄️ BAS' : '✅ NORMAL';
    
    console.log('📊 DRIFT FACTOR :', APP_DATA.driftFactor.toFixed(2), driftStatus);
    console.log('   Aujourd\'hui :', APP_DATA.todayAvgGoals.toFixed(1), 'buts/match');
    console.log('   Historique  :', APP_DATA.historicalAvgGoals.toFixed(1), 'buts/match');
    console.log('   Matchs 24h  :', APP_DATA.matches24h.length);
    console.log('   Matchs Hist :', allHistorical.length);
}

// Parser les résultats des matchs
function parseResults(text) {
    const matches = [];
    const lines = text.split('\n').filter(line => line.trim());
    
    for (const line of lines) {
        // Format : "Equipe1 Score1-Score2 Equipe2 (mi-temps)"
        const regex = /(.+?)\s+(\d+)\s*[-:]\s*(\d+)\s+(.+?)(?:\s*\(|$)/;
        const match = line.match(regex);
        
        if (match) {
            matches.push({
                team1: cleanTeamName(match[1]),
                score1: parseInt(match[2]),
                score2: parseInt(match[3]),
                team2: cleanTeamName(match[4]),
                raw: line
            });
        }
    }
    
    return matches;
}

// Parser les matchs à venir avec cotes
function parseUpcomingMatches(text) {
    const matches = [];
    const blocks = text.split('---');
    
    for (const block of blocks) {
        const matchLine = block.match(/MATCH:\s*(.+)/i);
        const oddsLine = block.match(/ODDS:\s*(.+)/i);
        
        if (matchLine && oddsLine) {
            const teams = matchLine[1].split(' vs ');
            const oddsStr = oddsLine[1];
            const odds = {};
            
            // Parser les cotes
            const oddsParts = oddsStr.split(',');
            for (const part of oddsParts) {
                const eqIndex = part.indexOf('=');
                if (eqIndex > 0) {
                    const key = part.substring(0, eqIndex).trim();
                    const value = parseFloat(part.substring(eqIndex + 1).trim());
                    if (key && !isNaN(value)) {
                        odds[key] = value;
                    }
                }
            }
            
            if (teams.length === 2) {
                matches.push({
                    team1: cleanTeamName(teams[0]),
                    team2: cleanTeamName(teams[1]),
                    odds: odds
                });
            }
        }
    }
    
    return matches;
}

// Nettoyer les noms d'équipes
function cleanTeamName(name) {
    return name.trim()
        .replace(/\s+/g, ' ')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

// Mettre à jour les statistiques des équipes
function updateTeamStats() {
    APP_DATA.teamStats = {};
    
    const allMatches = [
        ...APP_DATA.matches24h,
        ...APP_DATA.matchesYesterday,
        ...APP_DATA.matchesBefore
    ];
    
    for (const match of allMatches) {
        // Équipe 1
        if (!APP_DATA.teamStats[match.team1]) {
            APP_DATA.teamStats[match.team1] = {
                goalsScored: [],
                goalsConceded: [],
                matches: []
            };
        }
        APP_DATA.teamStats[match.team1].goalsScored.push(match.score1);
        APP_DATA.teamStats[match.team1].goalsConceded.push(match.score2);
        APP_DATA.teamStats[match.team1].matches.push(match);
        
        // Équipe 2
        if (!APP_DATA.teamStats[match.team2]) {
            APP_DATA.teamStats[match.team2] = {
                goalsScored: [],
                goalsConceded: [],
                matches: []
            };
        }
        APP_DATA.teamStats[match.team2].goalsScored.push(match.score2);
        APP_DATA.teamStats[match.team2].goalsConceded.push(match.score1);
        APP_DATA.teamStats[match.team2].matches.push(match);
    }
    
    // Sauvegarder les stats dans localStorage
    localStorage.setItem(CONFIG.STORAGE_KEYS.TEAM_STATS, JSON.stringify(APP_DATA.teamStats));
}

// Charger les données sauvegardées au démarrage
function loadAllData() {
    const data24h = localStorage.getItem(CONFIG.STORAGE_KEYS.DATA_24H);
    const dataYesterday = localStorage.getItem(CONFIG.STORAGE_KEYS.DATA_YESTERDAY);
    const dataBefore = localStorage.getItem(CONFIG.STORAGE_KEYS.DATA_BEFORE);
    const dataUpcoming = localStorage.getItem(CONFIG.STORAGE_KEYS.DATA_UPCOMING);
    const savedStats = localStorage.getItem(CONFIG.STORAGE_KEYS.TEAM_STATS);
    
    if (data24h) {
        const el = document.getElementById('data24h');
        if (el) el.value = data24h;
        APP_DATA.matches24h = parseResults(data24h);
    }
    if (dataYesterday) {
        const el = document.getElementById('dataYesterday');
        if (el) el.value = dataYesterday;
        APP_DATA.matchesYesterday = parseResults(dataYesterday);
    }
    if (dataBefore) {
        const el = document.getElementById('dataBefore');
        if (el) el.value = dataBefore;
        APP_DATA.matchesBefore = parseResults(dataBefore);
    }
    if (dataUpcoming) {
        const el = document.getElementById('dataUpcoming');
        if (el) el.value = dataUpcoming;
        APP_DATA.upcomingMatches = parseUpcomingMatches(dataUpcoming);
    }
    if (savedStats) {
        APP_DATA.teamStats = JSON.parse(savedStats);
    }
    
    // NOUVEAU : Calculer le Drift Factor au chargement
    calculateDriftFactor();
    
    updateCounters();
}