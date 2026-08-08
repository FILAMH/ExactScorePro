// ============================================
// INTERFACE UTILISATEUR - VERSION STABLE
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ UI.js chargé');
    if (typeof checkAuth === 'function') {
        if (!checkAuth()) return;
    }
    if (typeof loadAllData === 'function') {
        loadAllData();
    }
    if (typeof updateCounters === 'function') {
        updateCounters();
    }
    console.log('✅ Initialisation terminée');
});

function switchTab(tabName) {
    console.log('switchTab:', tabName);
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    const tabMap = { 'last24h': 0, 'yesterday': 1, 'before': 2, 'upcoming': 3 };
    const tabs = document.querySelectorAll('.tab');
    if (tabs[tabMap[tabName]]) tabs[tabMap[tabName]].classList.add('active');
    const content = document.getElementById('tab-' + tabName);
    if (content) content.classList.add('active');
}

function updateCounters() {
    try {
        const el24h = document.getElementById('count24h');
        const elYesterday = document.getElementById('countYesterday');
        const elBefore = document.getElementById('countBefore');
        const elUpcoming = document.getElementById('countUpcoming');
        
        if (el24h) el24h.textContent = APP_DATA.matches24h.length;
        if (elYesterday) elYesterday.textContent = APP_DATA.matchesYesterday.length;
        if (elBefore) elBefore.textContent = APP_DATA.matchesBefore.length;
        if (elUpcoming) elUpcoming.textContent = APP_DATA.upcomingMatches.length;
    } catch(e) {
        console.error('updateCounters error:', e);
    }
}

function runAnalysis() {
    console.log('runAnalysis démarré');
    const btn = document.querySelector('.btn-analyze');
    if (!btn) return;
    btn.textContent = '⏳ Analyse en cours...';
    btn.disabled = true;
    
    try {
        const ta24h = document.getElementById('data24h');
        const taYesterday = document.getElementById('dataYesterday');
        const taBefore = document.getElementById('dataBefore');
        const taUpcoming = document.getElementById('dataUpcoming');
        
        if (ta24h) APP_DATA.matches24h = parseResults(ta24h.value);
        if (taYesterday) APP_DATA.matchesYesterday = parseResults(taYesterday.value);
        if (taBefore) APP_DATA.matchesBefore = parseResults(taBefore.value);
        if (taUpcoming) APP_DATA.upcomingMatches = parseUpcomingMatches(taUpcoming.value);
        
        if (typeof calculateDriftFactor === 'function') calculateDriftFactor();
        if (typeof updateCounters === 'function') updateCounters();
    } catch(e) {
        console.error('Erreur parsing données:', e);
    }
    
    setTimeout(() => {
        try {
            if (typeof runFullAnalysis === 'function') {
                const results = runFullAnalysis();
                displayResults(results);
            }
        } catch(e) {
            console.error('Erreur analyse:', e);
        }
        btn.textContent = '🔍 Lancer l\'analyse';
        btn.disabled = false;
    }, 500);
}

function displayResults(results) {
    console.log('displayResults appelé');
    if (!results) return;
    
    try {
        const elOverdue = document.getElementById('overdueCount');
        const elDouble = document.getElementById('doubleCount');
        const elAvgConf = document.getElementById('avgConf');
        
        if (elOverdue) elOverdue.textContent = results.highQuality || 0;
        if (elDouble) elDouble.textContent = results.mediumQuality || 0;
        if (elAvgConf) elAvgConf.textContent = results.lowQuality || 0;
    } catch(e) {
        console.error('Erreur résumé:', e);
    }
    
    const container = document.getElementById('predictionsContainer');
    if (!container) return;
    
    if (!results.predictions || results.predictions.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>Aucun match à analyser</p></div>';
        return;
    }
    
    let html = '';
    
    for (const pred of results.predictions) {
        const qColor = pred.qualityColor || '#8899aa';
        
        html += `
            <div class="match-card" style="border-left: 4px solid ${qColor};">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <div class="match-teams" style="margin-bottom:0;">
                        ${pred.team1} <span class="vs">VS</span> ${pred.team2}
                    </div>
                    <div style="background:${qColor}20;color:${qColor};padding:6px 14px;border-radius:20px;font-weight:bold;font-size:0.85em;border:1px solid ${qColor};">
                        ${pred.qualityScore || 0}/100
                    </div>
                </div>
                
                <div class="badges">
                    <span class="badge ${(pred.phase1 || '').toLowerCase()}">${pred.phase1 || 'N/A'}</span>
                    <span class="badge ${(pred.phase2 || '').toLowerCase()}">${pred.phase2 || 'N/A'}</span>
                    ${pred.isDouble ? '<span class="badge double">⚡ DOUBLE</span>' : ''}
                </div>
                
                ${pred.top3 ? `
                <div class="top3-grid">
                    ${pred.top3.map((s, i) => `
                        <div class="score-card ${i === 0 ? 'top1' : ''}">
                            <div class="score-value">${s.score}</div>
                            <div class="prob-value">${(s.probabilityPct || 0).toFixed(1)}%</div>
                            ${i === 0 ? '<div style="color:var(--success);font-size:0.7em;">⭐ Meilleur</div>' : ''}
                        </div>
                    `).join('')}
                </div>
                ` : ''}
                
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width:${pred.qualityScore || 0}%;background:${qColor};"></div>
                </div>
                <div class="confidence-text">
                    Qualité : <strong style="color:${qColor}">${pred.qualityScore || 0}/100</strong> | 
                    λ1: ${pred.lambda1 || 'N/A'} | λ2: ${pred.lambda2 || 'N/A'}
                </div>
            </div>`;
    }
    
    container.innerHTML = html;
    
    const comboPanel = document.getElementById('combinationPanel');
    if (comboPanel) comboPanel.style.display = 'none';
}

function showNotification(message) {
    try {
        const notif = document.createElement('div');
        notif.style.cssText = `
            position: fixed; top: 20px; right: 20px; background: var(--accent); color: #000;
            padding: 15px 25px; border-radius: 8px; font-weight: bold; z-index: 9999;
            box-shadow: 0 5px 20px rgba(0,0,0,0.3);
        `;
        notif.textContent = message;
        document.body.appendChild(notif);
        setTimeout(() => notif.remove(), 2000);
    } catch(e) {
        console.error('Notification error:', e);
    }
}