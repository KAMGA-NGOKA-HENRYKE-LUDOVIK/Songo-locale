let plateau = [5, 5, 5, 5, 5, 5, 5,  5, 5, 5, 5, 5, 5, 5];
let scoreJ1 = 0; // Sud (indices 7 à 13)
let scoreJ2 = 0; // Nord (indices 0 à 6)
let tour = 1;    // 1 = Sud (J1), 2 = Nord (J2)
let numTourGlobal = 1;

const casesDOM = document.querySelectorAll('.case');
const scoreJ1DOM = document.getElementById('graines-j1');
const scoreJ2DOM = document.getElementById('graines-j2');
const statusMsg = document.getElementById('status-message');
const btnReset = document.getElementById('btn-nouvelle-partie');

// --- NOUVEAU : Fonction utilitaire pour créer une pause (en millisecondes) ---
const attendre = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const ENTREE_CAMP_ADVERSE = {
    1: 0,  // Entrée chez Nord = N1 (indice 0)
    2: 13  // Entrée chez Sud = S7 (indice 13)
};

function obtenirIndexSuivant(indexActuel) {
    if (indexActuel >= 0 && indexActuel < 6) return indexActuel + 1;
    if (indexActuel === 6) return 13;
    if (indexActuel > 7 && indexActuel <= 13) return indexActuel - 1;
    if (indexActuel === 7) return 0;
    return 0;
}

function obtenirIndexPrecedent(indexActuel) {
    if (indexActuel > 0 && indexActuel <= 6) return indexActuel - 1;
    if (indexActuel === 0) return 7;
    if (indexActuel > 7 && indexActuel <= 13) return indexActuel + 1;
    if (indexActuel === 7) return 0;
    return 0;
}

function adversaireEstAffameInitialement(plateauVirtuel, tourActuel) {
    let debutAdversaire = (tourActuel === 1) ? 0 : 7;
    let somme = 0;
    for (let i = debutAdversaire; i < debutAdversaire + 7; i++) {
        somme += plateauVirtuel[i];
    }
    return somme === 0;
}

function distribueNourriture(plateauOriginal, indexDepart) {
    let graines = plateauOriginal[indexDepart];
    let copiePlateau = [...plateauOriginal];
    copiePlateau[indexDepart] = 0;
    
    let idx = indexDepart;
    while (graines > 0) {
        idx = obtenirIndexSuivant(idx);
        if (idx !== indexDepart) {
            copiePlateau[idx]++;
            graines--;
        }
    }
    
    let campAdverseDebut = (indexDepart >= 7) ? 0 : 7;
    for (let i = campAdverseDebut; i < campAdverseDebut + 7; i++) {
        if (copiePlateau[i] > 0) return true;
    }
    return false;
}

function calculerCaptures(dernierIndex, depuisGrenier) {
    let campAdverseDebut = (tour === 1) ? 0 : 7;
    let campAdverseFin = (tour === 1) ? 6 : 13;
    let caseEntree = ENTREE_CAMP_ADVERSE[tour];

    if (dernierIndex < campAdverseDebut || dernierIndex > campAdverseFin) return 0;

    // --- RÈGLE 7.3 : EXCEPTION DU GRENIER ---
    if (depuisGrenier && dernierIndex === caseEntree) {
        let totalGrenier = plateau[dernierIndex];
        plateau[dernierIndex] = 0;
        return totalGrenier;
    }

    // --- RÈGLE 4.2 & 5 : PROTECTION DE L'ENTRÉE ---
    if (dernierIndex === caseEntree) return 0; 

    let indexVerif = dernierIndex;
    let totalRecolte = 0;
    let listeCapturesTemporaires = [];
    let chaineBrisee = false;

    while (indexVerif >= campAdverseDebut && indexVerif <= campAdverseFin && !chaineBrisee) {
        let grainesDansCase = plateau[indexVerif];

        if (grainesDansCase >= 2 && grainesDansCase <= 4) {
            if (depuisGrenier && indexVerif === caseEntree) {
                chaineBrisee = true;
                break;
            }
            listeCapturesTemporaires.push({ index: indexVerif, quantite: grainesDansCase });
            indexVerif = obtenirIndexPrecedent(indexVerif);
        } else {
            chaineBrisee = true;
        }
    }

    listeCapturesTemporaires.forEach(capture => {
        totalRecolte += capture.quantite;
        plateau[capture.index] = 0;
    });

    return totalRecolte;
}

function verifierFinPartie() {
    let grainesSurTableau = plateau.reduce((a, b) => a + b, 0);

    if (scoreJ1 >= 40) {
        statusMsg.innerText = "🎉 Victoire du Joueur 1 (Sud) avec " + scoreJ1 + " graines !";
        tour = 0;
    } else if (scoreJ2 >= 40) {
        statusMsg.innerText = "🎉 Victoire du Joueur 2 (Nord) avec " + scoreJ2 + " graines !";
        tour = 0;
    } else if (scoreJ1 === 24 && scoreJ2 === 24) {
        statusMsg.innerText = "🏁 Match nul ! Égalité parfaite à 24 - 24 !";
        tour = 0;
    } else if (grainesSurTableau < 10) {
        let restesNord = 0;
        let restesSud = 0;
        for (let i = 0; i < 7; i++) restesNord += plateau[i];
        for (let i = 7; i < 14; i++) restesSud += plateau[i];
        
        scoreJ1 += restesSud;
        scoreJ2 += restesNord;
        plateau = Array(14).fill(0);

        if (scoreJ1 === scoreJ2) {
            statusMsg.innerText = "🏁 Fin (Moins de 10 graines). Égalité : " + scoreJ1 + " partout !";
        } else {
            let gagnant = (scoreJ1 > scoreJ2) ? "Joueur 1 (Sud)" : "Joueur 2 (Nord)";
            statusMsg.innerText = "🏁 Fin. Gagnant : " + gagnant + " (" + Math.max(scoreJ1, scoreJ2) + " pts)";
        }
        tour = 0;
    }
}

function mettreAJourInterface() {
    casesDOM.forEach(uneCase => {
        const index = parseInt(uneCase.getAttribute('data-index'));
        if (!isNaN(index)) {
            const nbGraines = plateau[index];
            uneCase.querySelector('.nb-badge').innerText = nbGraines;
            
            uneCase.style.cursor = "not-allowed";
            if (tour === 1 && index >= 7 && index <= 13 && nbGraines > 0) uneCase.style.cursor = "pointer";
            if (tour === 2 && index >= 0 && index <= 6 && nbGraines > 0) uneCase.style.cursor = "pointer";
        }
    });

    if (scoreJ1DOM) scoreJ1DOM.innerText = scoreJ1;
    if (scoreJ2DOM) scoreJ2DOM.innerText = scoreJ2;

    if (tour !== 0 && statusMsg) {
        statusMsg.innerText = `Tour du Joueur ${tour === 1 ? '1 (Sud)' : '2 (Nord)'}`;
    }
}

casesDOM.forEach(uneCase => {
    // --- NOUVEAU : On ajoute 'async' ici pour permettre l'attente ---
    uneCase.addEventListener('click', async () => {
        if (tour === 0) return;
        
        const index = parseInt(uneCase.getAttribute('data-index'));
        
        if (tour === 1 && (index < 7 || index > 13)) return;
        if (tour === 2 && (index < 0 || index > 6)) return;
        if (plateau[index] === 0) return;

        let adversaireAffame = adversaireEstAffameInitialement(plateau, tour);
        if (adversaireAffame) {
            let peutNourrir = false;
            let debutCamp = (tour === 1) ? 7 : 0;
            let finCamp = (tour === 1) ? 13 : 6;
            
            for (let i = debutCamp; i <= finCamp; i++) {
                if (plateau[i] > 0 && distribueNourriture(plateau, i)) {
                    peutNourrir = true;
                    break;
                }
            }
            if (peutNourrir && !distribueNourriture(plateau, index)) {
                alert("Règle de Songo : Vous devez nourrir votre adversaire affamé !");
                return;
            }
        }

        let grainesASemer = plateau[index];
        let depuisGrenier = (grainesASemer >= 10);
        plateau[index] = 0;
        
        // --- NOUVEAU : Verrouiller le jeu pendant l'animation ---
        let tourSauvegarde = tour; // On mémorise à qui c'était le tour
        tour = 0; // On passe le tour à 0 pour bloquer les clics frénétiques
        casesDOM.forEach(c => c.style.cursor = "not-allowed"); // Change le curseur
        
        mettreAJourInterface(); // On met à jour tout de suite pour voir le trou se vider

        let indexCourant = index;
        
        // --- NOUVEAU : Boucle d'animation avec pause ---
        while (grainesASemer > 0) {
            indexCourant = obtenirIndexSuivant(indexCourant);
            if (indexCourant !== index) {
                plateau[indexCourant]++;
                grainesASemer--;
                
                mettreAJourInterface(); // Met à jour l'écran pour CE trou spécifique
                await attendre(300);    // Fait une pause de 300 millisecondes (modifie ce nombre pour aller plus ou moins vite)
            }
        }

        // --- NOUVEAU : Déverrouiller le jeu ---
        tour = tourSauvegarde;

        let pointsGagnes = calculerCaptures(indexCourant, depuisGrenier);
        if (tour === 1) scoreJ1 += pointsGagnes;
        else scoreJ2 += pointsGagnes;

        tour = (tour === 1) ? 2 : 1;
        numTourGlobal++;

        verifierFinPartie();
        mettreAJourInterface();
    });
});

if (btnReset) {
    btnReset.addEventListener('click', () => {
        plateau = [5, 5, 5, 5, 5, 5, 5,  5, 5, 5, 5, 5, 5, 5];
        scoreJ1 = 0;
        scoreJ2 = 0;
        tour = 1;
        numTourGlobal = 1;
        verifierFinPartie();
        mettreAJourInterface();
    });
}

mettreAJourInterface();
