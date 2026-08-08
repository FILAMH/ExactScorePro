// ============================================
// GESTION AUTHENTIFICATION
// ============================================

// Vérifier si l'utilisateur est déjà connecté
function checkAuth() {
    const authData = localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH);
    
    if (authData) {
        const data = JSON.parse(authData);
        const now = Date.now();
        
        // Vérifier si la session est encore valide
        if (now - data.timestamp < CONFIG.SESSION_DURATION) {
            // Rediriger vers le dashboard
            if (window.location.pathname.includes('index.html') || 
                window.location.pathname === '/' ||
                window.location.pathname.endsWith('/')) {
                window.location.href = 'dashboard.html';
            }
            return true;
        } else {
            // Session expirée
            localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH);
        }
    }
    
    // Si on est sur le dashboard sans auth, rediriger vers login
    if (window.location.pathname.includes('dashboard.html')) {
        window.location.href = 'index.html';
    }
    
    return false;
}

// Vérifier le code d'accès
function verifyAccess() {
    const codeInput = document.getElementById('accessCode');
    const errorMsg = document.getElementById('errorMsg');
    const loginBtn = document.getElementById('loginBtn');
    
    const code = codeInput.value.trim();
    
    if (!code) {
        errorMsg.textContent = 'Veuillez entrer un code d\'accès';
        return;
    }
    
    if (CONFIG.ACCESS_CODES.includes(code)) {
        // Code valide
        errorMsg.textContent = '';
        errorMsg.style.color = 'var(--success)';
        errorMsg.textContent = '✅ Accès autorisé...';
        loginBtn.disabled = true;
        
        // Sauvegarder la session
        const authData = {
            code: code,
            timestamp: Date.now()
        };
        localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH, JSON.stringify(authData));
        
        // Rediriger après un court délai
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 800);
        
    } else {
        // Code invalide
        errorMsg.textContent = '❌ Code d\'accès invalide';
        codeInput.value = '';
        codeInput.focus();
        
        // Animation de secousse
        codeInput.style.animation = 'shake 0.5s';
        setTimeout(() => {
            codeInput.style.animation = '';
        }, 500);
    }
}

// Déconnexion
function logout() {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH);
    window.location.href = 'index.html';
}

// Ajouter l'écouteur de touche Entrée
document.addEventListener('DOMContentLoaded', function() {
    const codeInput = document.getElementById('accessCode');
    if (codeInput) {
        codeInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                verifyAccess();
            }
        });
    }
    
    // Vérifier l'authentification
    checkAuth();
});

// Animation shake
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-10px); }
        75% { transform: translateX(10px); }
    }
`;
document.head.appendChild(style);