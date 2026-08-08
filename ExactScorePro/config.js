const CONFIG = {
    ACCESS_CODES: ['993627', '013627', '1706FC'],
    
    MODEL: {
        WINDOW: 3,
        REGULATION_THRESHOLD: 1.3,
        BURST_COEFFICIENT: 2.8,
        BURST_CAP: 4.5,
        DOUBLE_COMPENSATION: 2.0,
        FATIGUE_CRITICAL: 0.18,
        THETA_COPULA: 0.45,
        // NOUVEAUX PARAMÈTRES
        ODDS_SIGNAL_THRESHOLD: 1.5,    // Ratio proba/cote pour signal fort
        LAMBDA_RATIO_THRESHOLD: 1.4,   // Ratio λ1/λ2 pour asymétrie
        VOLATILITY_THRESHOLD: 1.5,     // Écart-type pour volatilité
        QUALITY_THRESHOLD_HIGH: 65,    // Score qualité pour parier score exact
        QUALITY_THRESHOLD_MEDIUM: 40   // Score qualité pour parier Over/BTTS
    },
    
    POISSON: {
        GAMMA_0: -2.0,
        GAMMA_1: 0.04,
        GAMMA_2: -0.03,
        GAMMA_3: 0.8,
        GAMMA_4: -1.5
    },
    
    TEAM_RATINGS: {
        'real madrid': 88, 'barcelone': 89, 'atletico madrid': 86,
        'club atlético de madrid': 86, 'real sociedad': 82, 'athletic bilbao': 83,
        'villarreal': 81, 'real betis': 80, 'osasuna': 77, 'celta': 76,
        'getafe': 75, 'espanyol': 74, 'rayo vallecano': 74, 'majorque': 73,
        'levante ud': 72, 'elche': 70, 'deportivo alaves': 71, 'gérone': 76,
        'real oviedo': 73, 'valence': 80, 'seville': 79, 'séville': 79
    },
    
    SESSION_DURATION: 3600000,
    
    STORAGE_KEYS: {
        AUTH: 'exactscore_auth',
        DATA_24H: 'exactscore_data_24h',
        DATA_YESTERDAY: 'exactscore_data_yesterday',
        DATA_BEFORE: 'exactscore_data_before',
        DATA_UPCOMING: 'exactscore_data_upcoming',
        TEAM_STATS: 'exactscore_team_stats'
    }
};

Object.freeze(CONFIG);
Object.freeze(CONFIG.MODEL);
Object.freeze(CONFIG.POISSON);