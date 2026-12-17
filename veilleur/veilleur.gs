// =====================================================================
//  LE VEILLEUR — service Apps Script de « Présages : la dernière offrande »
//  Étape 1 : feuille, connexion, publication de test, lecture du courroux
//  Étape 2 : lecture des sous-forums, tirage et intervention
//  Étape 3 : types, moments selon le courroux, saisons, protecteurs,
//            textes propres à un lieu, lieu « repousse » (à préparer avec preparerEtape3)
// =====================================================================

// ===== Réglages =====
var URL_FORUM = 'https://presages.forumactif.com';  // à ajuster si l'adresse change
var SUJET_TEST = 21;  // numéro d'un sujet de test où le Veilleur a le droit de répondre (ex. 12 pour /t12-...)

// ===== Préparation de la feuille (à exécuter une fois) =====
function preparer() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var lieux = onglet('Lieux', true);
  if (lieux.getLastRow() === 0) {
    lieux.getRange(1, 1, 1, 5).setValues([['ID sous-forum', 'Nom', 'Forum parent', 'Courroux (0 à 5)', 'Actif']]);
    lieux.getRange(2, 1, 1, 5).setValues([[0, 'Lieu de test', 'Test', 1, 'oui']]);
  }

  var cre = onglet('Créatures', true);
  if (cre.getLastRow() === 0) {
    cre.getRange(1, 1, 1, 4).setValues([['ID sous-forum', 'Créature', 'Poids', 'Actif']]);
  }

  var ren = onglet('Rencontres', true);
  if (ren.getLastRow() === 0) {
    ren.getRange(1, 1, 1, 9).setValues([[
      'Date', 'ID sujet', 'ID sous-forum', 'Lieu', 'Créature', 'Type', 'Issue', 'Courroux avant', 'Courroux après'
    ]]);
  }

  var reg = onglet('Réglages', true);
  if (reg.getLastRow() === 0) {
    reg.getRange(1, 1, 1, 3).setValues([['Clé', 'Valeur', 'Explication']]);
    reg.getRange(2, 1, 4, 3).setValues([
      ['CHANCE_BASE', 0.05, 'Chance qu\'un sujet ouvert reçoive une intervention à chaque passage, au courroux 0'],
      ['CHANCE_PAR_NIVEAU', 0.05, 'Chance ajoutée par niveau de courroux'],
      ['DELAI_MIN_HEURES', 48, 'Temps minimum entre deux interventions dans un même sujet'],
      ['NIVEAU_MAX', 5, 'Niveau de courroux le plus haut']
    ]);
  }
}

// ===== Trouver un onglet =====
// Tolère les majuscules, les accents et les espaces en trop (« Creatures », « lieux  »…).
// creer = true : crée l'onglet s'il n'existe pas. Sinon, arrête avec un message clair.
function onglet(nom, creer) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var exact = ss.getSheetByName(nom);
  if (exact) {
    return exact;
  }
  var cle = simplifier(nom).replace(/\s+/g, '');
  var feuilles = ss.getSheets();
  for (var i = 0; i < feuilles.length; i++) {
    if (simplifier(feuilles[i].getName()).replace(/\s+/g, '') === cle) {
      return feuilles[i];
    }
  }
  if (creer) {
    return ss.insertSheet(nom);
  }
  throw new Error('Onglet « ' + nom + ' » introuvable. Onglets présents : ' +
    feuilles.map(function (f) { return '« ' + f.getName() + ' »'; }).join(', '));
}

// ===== Outils de vérification (à lancer depuis l'éditeur) =====
function verifierProprietes() {
  var p = PropertiesService.getScriptProperties();
  Logger.log('VEILLEUR_PSEUDO : ' + (p.getProperty('VEILLEUR_PSEUDO') ? 'présente' : 'ABSENTE'));
  Logger.log('VEILLEUR_MOT_DE_PASSE : ' + (p.getProperty('VEILLEUR_MOT_DE_PASSE') ? 'présente' : 'ABSENTE'));
}

function testerConnexion() {
  var jar = {};
  connecterVeilleur(jar);
}

function testerPublication() {
  if (!SUJET_TEST) {
    throw new Error('Indique le numéro du sujet de test dans SUJET_TEST.');
  }
  var jar = {};
  connecterVeilleur(jar);
  var ref = 'test-' + Date.now();
  var retour = posterReponse(SUJET_TEST,
    '[i]Le vent tourne. Quelque part, une porte bat.[/i]\n\n[size=10]réf. ' + ref.slice(-8) + '[/size]', jar);
  var poste = retour !== null &&
    retour.replace(/<textarea[\s\S]*?<\/textarea>/gi, '').indexOf(ref.slice(-8)) !== -1;
  Logger.log('Publication de test : ' + (poste ? 'OK' : 'à vérifier sur le forum'));
}

// ===== Lecture du courroux (pour l'affichage sur le forum) =====
function reponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function lireLieux() {
  var feuille = onglet('Lieux');
  var lignes = feuille.getDataRange().getValues();
  var lieux = [];
  for (var i = 1; i < lignes.length; i++) {
    var id = parseInt(lignes[i][0], 10);
    var actif = String(lignes[i][4]).trim().toLowerCase() !== 'non';
    if (id > 0 && actif) {
      lieux.push({
        id: id,
        nom: String(lignes[i][1]).trim(),
        parent: String(lignes[i][2]).trim(),
        niveau: Math.max(0, Math.min(5, parseInt(lignes[i][3], 10) || 0)),
        special: String(lignes[i][5] === undefined ? '' : lignes[i][5]).trim().toLowerCase()
      });
    }
  }
  return lieux;
}

// Adresse /exec?action=courroux : renvoie les niveaux de tous les lieux actifs
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'courroux') {
    // La colonne Spécial reste secrète : elle n'est pas envoyée au forum
    var publics = lireLieux().map(function (l) {
      return { id: l.id, nom: l.nom, parent: l.parent, niveau: l.niveau };
    });
    return reponse({ ok: true, lieux: publics });
  }
  if (e && e.parameter && e.parameter.action === 'profil') {
    var membre = parseInt(e.parameter.membre, 10);
    if (!(membre > 0)) {
      return reponse({ ok: false, erreur: 'Membre inconnu.' });
    }
    return reponse(lireProfil(membre));
  }
  if (e && e.parameter && e.parameter.action === 'comptoir') {
    return reponse(infoComptoir(parseInt(e.parameter.membre, 10) || 0));
  }
  if (e && e.parameter && e.parameter.action === 'almanach') {
    return reponse(infoAlmanach());
  }
  if (e && e.parameter && e.parameter.action === 'rumeurs') {
    return reponse(listeRumeurs());
  }
  if (e && e.parameter && e.parameter.action === 'lanternes') {
    return reponse({ ok: true, sujets: lanternes() });
  }
  if (e && e.parameter && e.parameter.action === 'rencontre') {
    var sujet = parseInt(e.parameter.sujet, 10);
    if (!(sujet > 0)) {
      return reponse({ ok: false, erreur: 'Sujet inconnu.' });
    }
    return reponse(infoRencontre(sujet, parseInt(e.parameter.membre, 10) || 0));
  }
  return reponse({ ok: false, erreur: 'Action inconnue.' });
}

// ===== Profil d'un membre : pacte, protections, esprits, inventaire, jetons =====
// Onglets : Personnages, Protections, Foyers, Inventaires, Objets (voir README).
// Pendant la lecture d'un profil, chaque onglet n'est lu qu'une fois (le profil s'ouvre plus vite)
var MEMO_ONGLETS = null;
function valeursDe(nomOnglet) {
  if (MEMO_ONGLETS && MEMO_ONGLETS[nomOnglet]) { return MEMO_ONGLETS[nomOnglet]; }
  var f = null;
  try { f = onglet(nomOnglet); } catch (err) { return [[]]; }   // onglet absent : rien
  var v = f.getDataRange().getValues();
  if (nomOnglet === 'Objets') { v = objetsEnOrdre(v); }
  if (MEMO_ONGLETS) { MEMO_ONGLETS[nomOnglet] = v; }
  return v;
}

// Onglet Objets : les colonnes sont retrouvées par leur titre, dans n'importe quel ordre,
// puis remises dans l'ordre que le reste du script connaît.
var ORDRE_OBJETS = ['ID objet', 'Nom', 'Catégorie', 'Icône', 'Description', 'Accepté par', 'Rare', 'Blesse', 'Nom avec article', 'Prix', 'Rareté'];
var ALIAS_OBJETS = { 'ID objet': ['id', 'identifiant'], 'Nom avec article': ['particule', 'article', 'nom avec particule', 'avec article'], 'Icône': ['icone', 'image'] };
function objetsEnOrdre(v) {
  if (!v.length) { return v; }
  var tete = v[0].map(simplifier);
  var pris = {};
  var ordre = ORDRE_OBJETS.map(function (nom, k) {
    var s = simplifier(nom);
    var i = tete.indexOf(s);
    if (i === -1) {   // « ID » pour « ID objet », « Nom article » pour « Nom avec article »…
      for (var j = 0; j < tete.length; j++) {
        if (!pris[j] && tete[j] && tete[j] !== 'nom' && (s.indexOf(tete[j]) === 0 || tete[j].indexOf(s) === 0)) { i = j; break; }
      }
    }
    if (i === -1 && ALIAS_OBJETS[nom]) {
      ALIAS_OBJETS[nom].forEach(function (a) { if (i === -1 && tete.indexOf(a) !== -1 && !pris[tete.indexOf(a)]) { i = tete.indexOf(a); } });
    }
    if (i !== -1) { pris[i] = true; }
    return i;
  });
  if (ordre[0] === -1) { ordre[0] = 0; pris[0] = true; }
  var autres = [];
  for (var j = 0; j < tete.length; j++) { if (!pris[j]) { autres.push(j); } }
  return v.map(function (l, n) {
    var ligne = ordre.map(function (i, k) { return i === -1 ? (n === 0 ? ORDRE_OBJETS[k] : '') : l[i]; });
    return ligne.concat(autres.map(function (i) { return l[i]; }));
  });
}
function lignesDe(nomOnglet) {
  return valeursDe(nomOnglet).slice(1);
}
function teteDe(nomOnglet) {
  return valeursDe(nomOnglet)[0] || [];
}

function texte(c) {
  return String(c === undefined || c === null ? '' : c).trim();
}

function lireProfil(membre) {
  MEMO_ONGLETS = {};
  try { return lireProfilMemo(membre); } finally { MEMO_ONGLETS = null; }
}

function lireProfilMemo(membre) {
  var de = function (l) { return parseInt(l[0], 10) === membre; };
  var R0 = lireReglages();
  var r = { ok: true, membre: membre, saison: R0.SAISON || '', rappel: nombre(R0.RAPPEL_JOURS, 14) };
  try {
    var alm = lireAlmanach();
    var ka = indexSaison(alm, new Date());
    if (ka !== -1 && alm[ka + 1]) { r.finSaison = jourIso(alm[ka + 1].debut); }
  } catch (err) { /* pas d'almanach */ }

  var catalogueA = {};
  lignesDe('Objets').forEach(function (l) { if (texte(l[0])) { catalogueA[texte(l[0])] = l; } });
  var iArtA = indexTete(teteDe('Objets'), 'Nom avec article');
  function acceptes(cellule) {
    return idsAcceptes(cellule).map(function (id) {
      var l = catalogueA[id];
      return { id: id, nom: l ? texte(l[1]) || id : id, article: l && iArtA !== -1 ? texte(l[iArtA]) : '', icone: l ? texte(l[3]) : '' };
    });
  }
  var teteP = teteDe('Personnages');
  var iAccP = indexTete(teteP, 'Objets acceptés');
  var iCarnet = indexTete(teteP, 'Carnet');
  var teteF = teteDe('Foyers');
  var iAccF = indexTete(teteF, 'Objets acceptés');

  var perso = lignesDe('Personnages').filter(de)[0];
  if (perso) {
    r.carnet = iCarnet === -1 ? 0 : parseInt(perso[iCarnet], 10) || 0;
    r.nom = texte(perso[1]);
    r.personnage = {
      gardien: oui(perso[2]),
      groupe: texte(perso[3]),
      entite: texte(perso[4]),
      faveur: texte(perso[5]),
      objet: texte(perso[6]),
      emprise: Math.max(0, Math.min(10, parseInt(perso[7], 10) || 0)),
      offrande: texte(perso[8]),
      jetons: Math.max(0, parseInt(perso[9], 10) || 0),
      accepte: iAccP === -1 ? [] : acceptes(perso[iAccP])
    };
  }

  r.protections = lignesDe('Protections').filter(de).map(function (l) {
    return { groupe: texte(l[2]), entite: texte(l[3]), faveur: texte(l[4]), objet: texte(l[5]), gardien: texte(l[6]) };
  }).filter(function (x) { return x.groupe || x.objet; });

  r.esprits = lignesDe('Foyers').filter(de).map(function (l) {
    return {
      esprit: texte(l[2]), role: texte(l[3]), offrandeConvenue: texte(l[4]),
      rancune: Math.max(0, Math.min(10, parseInt(l[5], 10) || 0)), offrande: texte(l[6]),
      accepte: acceptes(iAccF !== -1 && texte(l[iAccF]) ? l[iAccF] : l[4])
    };
  }).filter(function (x) { return x.esprit; });

  var catalogue = {};
  lignesDe('Objets').forEach(function (l) {
    var id = texte(l[0]);
    if (id) {
      catalogue[id] = { nom: texte(l[1]) || id, categorie: texte(l[2]), icone: texte(l[3]), description: texte(l[4]), rare: oui(l[6]) };
    }
  });
  var cumul = {};
  var ordre = [];
  lignesDe('Inventaires').filter(de).forEach(function (l) {
    var id = texte(l[2]);
    var q = parseInt(l[3], 10);
    if (!id) { return; }
    if (!(id in cumul)) { cumul[id] = 0; ordre.push(id); }
    cumul[id] += isNaN(q) ? 1 : q;   // une quantité négative retire des objets
  });
  r.inventaire = ordre.filter(function (id) { return cumul[id] > 0; }).map(function (id) {
    var o = catalogue[id] || { nom: id, categorie: '', icone: '', description: '', rare: false };
    return { id: id, nom: o.nom, categorie: o.categorie, icone: o.icone, description: o.description, rare: o.rare, quantite: cumul[id] };
  });
  return r;
}

// ===== Connexion du compte Veilleur =====
function connecterVeilleur(jar) {
  var props = PropertiesService.getScriptProperties();
  var pseudo = props.getProperty('VEILLEUR_PSEUDO');
  var mdp = props.getProperty('VEILLEUR_MOT_DE_PASSE');
  if (!pseudo || !mdp) {
    throw new Error('Les propriétés VEILLEUR_PSEUDO et VEILLEUR_MOT_DE_PASSE sont manquantes.');
  }

  // 1. Page de connexion
  var page = UrlFetchApp.fetch(URL_FORUM + '/login', { muteHttpExceptions: true });
  gererCookies(page, jar);
  var formulaire = extraireFormulaire(page.getContentText(), 'password');

  var donnees = formulaire ? champsCache(formulaire.html) : {};
  donnees.username = pseudo;
  donnees.password = mdp;
  donnees.login = 'Connexion';

  // 2. Envoi de la connexion
  var rep = UrlFetchApp.fetch(resoudre(formulaire ? formulaire.action : '', '/login'), {
    method: 'post',
    payload: donnees,
    headers: { Cookie: enteteCookie(jar), Referer: URL_FORUM + '/login' },
    followRedirects: false,
    muteHttpExceptions: true
  });
  gererCookies(rep, jar);

  // 3. Vérification
  var accueil = UrlFetchApp.fetch(URL_FORUM + '/', { headers: { Cookie: enteteCookie(jar) }, muteHttpExceptions: true });
  gererCookies(accueil, jar);
  var connecte = /session_logged_in["']?\]?\s*[:=]\s*["']?1/.test(accueil.getContentText());
  Logger.log('Connexion du Veilleur : ' + (connecte ? 'OK' : 'ÉCHEC'));
  if (!connecte) {
    throw new Error('La connexion a échoué.');
  }
}

// ===== Publication et outils de lecture (repris tels quels de la Boutique) =====
// Envoie un formulaire de message (modification ou réponse) en gardant ses autres champs
function envoyerFormulaire(form, texte, referer, jar) {
  var donnees = champsCache(form.html);
  var textes = champsTexte(form.html);
  var coches = champsCoches(form.html);
  Object.keys(textes).forEach(function (k) { donnees[k] = textes[k]; });
  Object.keys(coches).forEach(function (k) { donnees[k] = coches[k]; });
  donnees.message = texte;
  donnees.post = valeurBouton(form.html, 'post') || 'Envoyer';

  var rep = UrlFetchApp.fetch(resoudre(form.action, '/post'), {
    method: 'post',
    payload: donnees,
    headers: { Cookie: enteteCookie(jar), Referer: referer },
    followRedirects: true,
    muteHttpExceptions: true
  });
  gererCookies(rep, jar);
  return rep;
}

// Poste une réponse dans un sujet. Renvoie la page reçue, ou null si le formulaire est introuvable.
function posterReponse(idSujet, texte, jar) {
  var adresse = URL_FORUM + '/post?mode=reply&t=' + idSujet;
  var page = UrlFetchApp.fetch(adresse, { headers: { Cookie: enteteCookie(jar) }, muteHttpExceptions: true });
  gererCookies(page, jar);
  var form = extraireFormulaire(page.getContentText(), 'message');
  if (!form) {
    return null;
  }
  return envoyerFormulaire(form, texte, adresse, jar).getContentText();
}


// ===== Outils de lecture du forum =====
function gererCookies(reponse, jar) {
  var h = reponse.getAllHeaders();
  var sc = h['Set-Cookie'] || h['set-cookie'];
  if (!sc) {
    return;
  }
  if (typeof sc === 'string') {
    sc = [sc];
  }
  sc.forEach(function (c) {
    var paire = c.split(';')[0];
    var i = paire.indexOf('=');
    if (i > 0) {
      var nom = paire.slice(0, i).trim();
      var valeur = paire.slice(i + 1).trim();
      if (valeur === '' || valeur === 'deleted') {
        delete jar[nom];
      } else {
        jar[nom] = valeur;
      }
    }
  });
}

function enteteCookie(jar) {
  return Object.keys(jar).map(function (k) { return k + '=' + jar[k]; }).join('; ');
}

function resoudre(adresse, parDefaut) {
  var a = adresse || parDefaut;
  if (/^https?:\/\//i.test(a)) {
    return a;
  }
  return URL_FORUM + (a.charAt(0) === '/' ? '' : '/') + a;
}

function decoderEntites(s) {
  return String(s).replace(/&middot;/g, '·').replace(/&eacute;/g, 'é')
    .replace(/&#(\d+);/g, function (m, n) { return n === '39' || n === '039' ? m : String.fromCharCode(parseInt(n, 10)); })
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function attribut(balise, nom) {
  var m = new RegExp('\\s' + nom + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(balise);
  if (!m) {
    return '';
  }
  return decoderEntites(m[1] !== undefined ? m[1] : m[2]);
}

function extraireFormulaire(html, nomChamp) {
  var i = html.indexOf('name="' + nomChamp + '"');
  if (i < 0) {
    return null;
  }
  var debut = html.lastIndexOf('<form', i);
  var fin = html.indexOf('</form>', i);
  if (debut < 0 || fin < 0) {
    return null;
  }
  var morceau = html.slice(debut, fin);
  var balise = /<form[^>]*>/i.exec(morceau);
  return { html: morceau, action: balise ? attribut(balise[0], 'action') : '' };
}

function champsCache(formHtml) {
  var champs = {};
  var balises = formHtml.match(/<input[^>]*>/gi) || [];
  balises.forEach(function (b) {
    var nom = attribut(b, 'name');
    if (nom && attribut(b, 'type').toLowerCase() === 'hidden') {
      champs[nom] = attribut(b, 'value');
    }
  });
  return champs;
}

function champsTexte(formHtml) {
  var champs = {};
  var balises = formHtml.match(/<input[^>]*>/gi) || [];
  balises.forEach(function (b) {
    var nom = attribut(b, 'name');
    if (nom && attribut(b, 'type').toLowerCase() === 'text') {
      champs[nom] = attribut(b, 'value');
    }
  });
  return champs;
}

// Cases à cocher et boutons radio déjà cochés
function champsCoches(formHtml) {
  var champs = {};
  var balises = formHtml.match(/<input[^>]*>/gi) || [];
  balises.forEach(function (b) {
    var nom = attribut(b, 'name');
    var type = attribut(b, 'type').toLowerCase();
    if (nom && (type === 'checkbox' || type === 'radio') && /\schecked(\s|=|\/|>)/i.test(b)) {
      champs[nom] = attribut(b, 'value') || 'on';
    }
  });
  return champs;
}

function valeurBouton(formHtml, nom) {
  var balises = formHtml.match(/<input[^>]*>/gi) || [];
  for (var i = 0; i < balises.length; i++) {
    if (attribut(balises[i], 'name') === nom) {
      return attribut(balises[i], 'value');
    }
  }
  return '';
}

function valeurTextarea(formHtml, nom) {
  var m = new RegExp('<textarea[^>]*name=["\']' + nom + '["\'][^>]*>([\\s\\S]*?)</textarea>', 'i').exec(formHtml);
  return m ? decoderEntites(m[1]) : null;
}

function texteBrut(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// ===== Diagnostic : ce que le Veilleur voit d'un sous-forum =====
function examinerSousForum() {
  var jar = {};
  connecterVeilleur(jar);
  var rep = UrlFetchApp.fetch(URL_FORUM + '/f12-sous-forum-test-le-veilleur', {
    headers: { Cookie: enteteCookie(jar) },
    muteHttpExceptions: true
  });
  var html = rep.getContentText();
  Logger.log('Code de réponse : ' + rep.getResponseCode() + ' · taille : ' + html.length);

  // Sujets trouvés (liens /tNN-)
  var re = /href=["'](\/t(\d+)-[^"'#?]*)["']/g;
  var vus = {};
  var m;
  for (m = re.exec(html); m; m = re.exec(html)) {
    if (!vus[m[2]]) {
      vus[m[2]] = m.index;
      Logger.log('Sujet ' + m[2] + ' : ' + m[1]);
    }
  }

  // Le code autour du premier sujet, pour voir où sont la description et la date
  var ids = Object.keys(vus);
  if (ids.length) {
    var i = vus[ids[0]];
    Logger.log(html.slice(Math.max(0, i - 600), i + 1800));
  }
}

// =====================================================================
//  LE VEILLEUR — Étape 2 : lecture des sous-forums, tirage et intervention
//  À coller À LA SUITE du code existant (sans rien retirer).
// =====================================================================

var SIMULATION = false;  // true = le Veilleur décide mais NE POSTE PAS (tout est écrit dans le journal)

// ===== Préparation des nouveaux onglets (à exécuter une fois) =====
function preparerEtape2() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var txt = onglet('Textes', true);
  if (txt.getLastRow() === 0) {
    txt.getRange(1, 1, 1, 4).setValues([['Type', 'Créature', 'Texte', 'Actif']]);
    txt.getRange(2, 1, 3, 4).setValues([
      ['présage', '', 'Le vent tourne. Quelque part, une porte bat.', 'oui'],
      ['présage', '', 'Les oiseaux se taisent tous en même temps.', 'oui'],
      ['rencontre', '', 'Quelque chose bouge à la limite du regard. {creature} est là.', 'oui']
    ]);
  }

  // Nouveaux réglages (ajoutés seulement s'ils n'existent pas encore)
  ajouterReglage('PART_RENCONTRE', 0.5, 'Dans un sujet ouvert : part des interventions qui sont des rencontres (le reste, des présages)');
  ajouterReglage('MAX_PAR_SUJET', 1, 'Nombre maximum d\'interventions spontanées par sujet (0 = sans limite)');
  ajouterReglage('PAUSE_SECONDES', 30, 'Attente entre deux messages du Veilleur (anti-flood de Forumactif)');
  ajouterReglage('JOURS_ACTIVITE', 'Aujourd\'hui,Hier', 'Mots de la date du dernier message qui signifient « sujet actif »');
}

function ajouterReglage(cle, valeur, explication) {
  var f = onglet('Réglages');
  var lignes = f.getDataRange().getValues();
  for (var i = 1; i < lignes.length; i++) {
    if (String(lignes[i][0]).trim() === cle) {
      return;
    }
  }
  f.appendRow([cle, valeur, explication]);
}

// ===== Lecture de la feuille =====
function lireReglages() {
  var lignes = onglet('Réglages').getDataRange().getValues();
  var r = {};
  for (var i = 1; i < lignes.length; i++) {
    var cle = String(lignes[i][0]).trim();
    if (cle) {
      r[cle] = lignes[i][1];
    }
  }
  return r;
}

// Met un mot en minuscules sans accents : « Crépuscule » → « crepuscule », « Höst » → « host »
function simplifier(s) {
  return String(s === undefined || s === null ? '' : s).trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// « Crépuscule, Nuit » → ['crepuscule', 'nuit'] (vide = aucune contrainte)
function listeMots(cellule) {
  return String(cellule === undefined || cellule === null ? '' : cellule).split(',')
    .map(simplifier).filter(function (m) { return m; });
}

function oui(v) {
  return simplifier(v) === 'oui';
}

// Colonnes de l'onglet Créatures :
// A ID sous-forum · B Créature · C Poids · D Actif · E Type · F Moments · G Moment fixe · H Saisons · I Protecteur
function lireCreatures(idLieu) {
  var lignes = onglet('Créatures').getDataRange().getValues();
  var liste = [];
  for (var i = 1; i < lignes.length; i++) {
    var actif = String(lignes[i][3]).trim().toLowerCase() !== 'non';
    if (parseInt(lignes[i][0], 10) === idLieu && String(lignes[i][1]).trim() && actif) {
      liste.push({
        nom: String(lignes[i][1]).trim(),
        poids: Math.max(1, Number(lignes[i][2]) || 1),
        type: simplifier(lignes[i][4]) || 'rencontre',   // rencontre · apparition · presage · quete
        moments: listeMots(lignes[i][5]),
        fixe: oui(lignes[i][6]),
        saisons: listeMots(lignes[i][7]),
        protecteur: String(lignes[i][8] === undefined ? '' : lignes[i][8]).trim()
      });
    }
  }
  return liste;
}

// La cellule Lieu d'un texte accepte le numéro du sous-forum (40) ou son nom (Anse des noyés)
function lieuCorrespond(cellule, lieu) {
  var v = String(cellule === undefined || cellule === null ? '' : cellule).trim();
  if (!v) {
    return true;
  }
  if (/^\d+$/.test(v)) {
    return parseInt(v, 10) === lieu.id;
  }
  return simplifier(v) === simplifier(lieu.nom);
}

// Colonnes de l'onglet Textes : A Type · B Créature · C Texte · D Actif · E Lieu
// Ordre de préférence : créature + lieu › créature seule › lieu seul › texte général
function lireTextes(type, creature, lieu) {
  var lignes = onglet('Textes').getDataRange().getValues();
  var meilleurs = [];
  var meilleurRang = -1;
  for (var i = 1; i < lignes.length; i++) {
    var actif = String(lignes[i][3]).trim().toLowerCase() !== 'non';
    if (!actif || simplifier(lignes[i][0]) !== simplifier(type)) {
      continue;
    }
    var pour = String(lignes[i][1]).trim();
    var texte = String(lignes[i][2]).trim();
    var ou = String(lignes[i][4] === undefined ? '' : lignes[i][4]).trim();
    if (!texte) {
      continue;
    }
    if (pour && pour !== creature) {
      continue;   // texte d'une autre créature
    }
    if (ou && !(lieu && lieuCorrespond(ou, lieu))) {
      continue;   // texte d'un autre lieu
    }
    var rang = (pour ? 2 : 0) + (ou ? 1 : 0);
    if (rang > meilleurRang) {
      meilleurRang = rang;
      meilleurs = [];
    }
    if (rang === meilleurRang) {
      meilleurs.push(texte);
    }
  }
  return meilleurs;
}

// ===== Moment de la journée et saison =====
var MOMENTS = ['aube', 'jour', 'crepuscule', 'nuit'];

// Le moment est écrit au début de la description du sujet : « Nuit · Une lanterne dans la neige »
function momentDepuisDescription(texte) {
  var m = /^(aube|jour|crepuscule|nuit)\s*(?:[·•:|\-–—]|$)/.exec(simplifier(texte));
  return m ? m[1] : '';
}

// Réglage SAISON : Vinter, Vår, Sommar ou Höst (vide = les saisons ne sont pas vérifiées)
function saisonActuelle(reglages) {
  return simplifier(reglages.SAISON);
}

// Garde les créatures possibles à ce moment, dans ce lieu, cette saison, et ajuste leur poids.
//   Sans moment indiqué dans la feuille : possible à toute heure.
//   Moment fixe : seulement à son moment, quel que soit le courroux.
//   Courroux 0–1 : seulement à son moment habituel.
//   Courroux 2–3 : à toute heure, deux fois plus probable à son moment habituel.
//   Courroux 4–5 : à toute heure, le moment ne compte plus.
// Un sujet sans moment indiqué compte comme « hors du moment habituel ».
// Les créatures de type « quête » ne sont jamais tirées : le staff ouvre lui-même ces sujets.
function creaturesPossibles(liste, moment, niveau, saison) {
  var possibles = [];
  liste.forEach(function (c) {
    if (c.type === 'quete') {
      return;   // les quêtes sont ouvertes par le staff, jamais tirées au hasard
    }
    if (saison && c.saisons.length && c.saisons.indexOf(saison) === -1) {
      return;
    }
    var poids = c.poids;
    if (c.moments.length) {
      var bon = !!moment && c.moments.indexOf(moment) !== -1;
      if (c.fixe || niveau <= 1) {
        if (!bon) {
          return;
        }
      } else if (niveau <= 3 && bon) {
        poids = poids * 2;
      }
    }
    possibles.push({ nom: c.nom, poids: poids, type: c.type, protecteur: c.protecteur });
  });
  return possibles;
}

// Historique des interventions publiées, lu une seule fois par passage.
// Clé « numéro|titre » (colonne L) : Forumactif peut redonner le numéro d'un sujet supprimé à un nouveau sujet,
// le titre permet alors de les distinguer. Les anciennes lignes sans titre gardent la clé « numéro ».
function cleSujet(id, titre) {
  var t = simplifier(titre).replace(/\s+/g, ' ');
  return t ? id + '|' + t : String(id);
}

function historiqueDe(historique, sujet) {
  return historique[cleSujet(sujet.id, sujet.titre)] || historique[String(sujet.id)] || { nb: 0, derniere: null };
}

function lireHistorique() {
  var lignes = onglet('Rencontres').getDataRange().getValues();
  var h = {};
  for (var i = 1; i < lignes.length; i++) {
    var id = parseInt(lignes[i][1], 10);
    var issue = String(lignes[i][6]).trim().toLowerCase();
    if (!id || issue === 'refusé' || !(lignes[i][0] instanceof Date)) {
      continue;
    }
    var cle = cleSujet(id, lignes[i][11]);
    if (!h[cle]) {
      h[cle] = { nb: 0, derniere: null };
    }
    h[cle].nb++;
    if (!h[cle].derniere || lignes[i][0] > h[cle].derniere) {
      h[cle].derniere = lignes[i][0];
    }
  }
  return h;
}

// ===== Lecture d'un sous-forum (templates 1740) =====
function lireSousForum(idForum, jar) {
  var rep = UrlFetchApp.fetch(URL_FORUM + '/f' + idForum + '-', {
    headers: { Cookie: enteteCookie(jar) },
    followRedirects: true,
    muteHttpExceptions: true
  });
  gererCookies(rep, jar);
  if (rep.getResponseCode() !== 200) {
    return [];
  }
  var html = rep.getContentText();
  var sujets = [];
  var morceaux = html.split(/<a class="topictitle"/).slice(1);
  morceaux.forEach(function (bloc) {
    var t = /^\s*href="\/t(\d+)-[^"]*">([\s\S]*?)<\/a>/.exec(bloc);
    if (!t) {
      return;
    }
    var desc = /class="topic-description">([\s\S]*?)<\/span>/.exec(bloc);
    var nb = /class="sujet-nb-1740 posts">\s*(\d+)/.exec(bloc);
    var date = /class="dernier-date-1740">([\s\S]*?)<\/span>/.exec(bloc);
    var auteur = /class="dernier-auteur-1740">([\s\S]*?)<span class="dernier-date-1740"/.exec(bloc);
    var description = desc ? decoderEntites(texteBrut(desc[1])) : '';
    sujets.push({
      id: parseInt(t[1], 10),
      titre: decoderEntites(texteBrut(t[2])),
      etat: etatDepuisCouleur(t[2]),
      description: description,
      moment: momentDepuisDescription(description),
      reponses: nb ? parseInt(nb[1], 10) : 0,
      dateDernier: date ? decoderEntites(texteBrut(date[1])) : '',
      auteurDernier: auteur ? decoderEntites(texteBrut(auteur[1])) : ''
    });
  });
  return sujets;
}

// L'état du sujet est porté par la couleur du titre (menu « topic_color » du formulaire) :
//   COULEUR_OUVERT → ouvert · COULEUR_PRESAGES → présages · toute autre couleur, ou aucune → fermé
var COULEUR_OUVERT = '#660000';
var COULEUR_PRESAGES = '#FF9933';

function etatDepuisCouleur(titreHtml) {
  var m = /color:\s*(#[0-9a-f]{6})/i.exec(titreHtml);
  var c = m ? m[1].toUpperCase() : '';
  if (c === COULEUR_OUVERT.toUpperCase()) {
    return 'ouvert';
  }
  if (c === COULEUR_PRESAGES.toUpperCase()) {
    return 'presages';
  }
  return 'ferme';
}

// (ancienne méthode, gardée au cas où) « Ouvert », « Présages » ou « Fermé » dans la description
function etatDepuisDescription(texte) {
  var t = String(texte).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (t.indexOf('ouvert') !== -1) {
    return 'ouvert';
  }
  if (t.indexOf('presage') !== -1) {
    return 'presages';
  }
  return 'ferme';
}

// ===== Tirage =====
function choisirPondere(liste) {
  var total = liste.reduce(function (s, x) { return s + x.poids; }, 0);
  var r = Math.random() * total;
  for (var i = 0; i < liste.length; i++) {
    r -= liste[i].poids;
    if (r < 0) {
      return liste[i];
    }
  }
  return liste[liste.length - 1];
}

function auHasard(liste) {
  return liste[Math.floor(Math.random() * liste.length)];
}

// Lit un nombre de la feuille : accepte 0, la virgule décimale (0,05) et le pourcentage (5 %)
function nombre(v, defaut) {
  if (typeof v === 'number') {
    return v;
  }
  var t = String(v === undefined || v === null ? '' : v).trim().replace(',', '.');
  if (!t) {
    return defaut;
  }
  var pourcent = t.indexOf('%') !== -1;
  var n = parseFloat(t.replace('%', ''));
  if (isNaN(n)) {
    return defaut;
  }
  return pourcent ? n / 100 : n;
}

// Sujet actif seulement (date du dernier message : « Aujourd'hui », « Hier »…)
function estActif(sujet, reglages) {
  var actifs = String(reglages.JOURS_ACTIVITE || 'Aujourd\'hui,Hier').split(',');
  return actifs.some(function (mot) { return mot.trim() && sujet.dateDernier.indexOf(mot.trim()) !== -1; });
}

function dernierEstVeilleur(sujet, pseudoVeilleur) {
  return !!sujet.auteurDernier && sujet.auteurDernier.indexOf(pseudoVeilleur) !== -1;
}

// Décide si le Veilleur intervient dans un sujet, et comment.
// Renvoie toujours un objet : { type, creature, protecteur, texte } s'il intervient, sinon { raison }.
// lieu.creatures doit avoir été lu avant (lireCreatures), une seule fois par lieu.
function deciderIntervention(sujet, lieu, reglages, pseudoVeilleur, historique) {
  if (lieu.special === 'repousse') {
    return deciderRepousse(sujet, lieu, reglages, pseudoVeilleur, historique);
  }
  if (sujet.etat === 'ferme') {
    return { raison: 'sujet fermé' };
  }
  if (sujet.enAttente) {
    return { raison: 'rencontre en attente de réactions' };
  }
  // Nombre maximum d'interventions spontanées par sujet (les suites d'une rencontre ne comptent pas ici)
  var deja = historiqueDe(historique, sujet);
  var max = nombre(reglages.MAX_PAR_SUJET, 1);
  if (max > 0 && deja.nb >= max) {
    return { raison: 'déjà visité (' + deja.nb + ' intervention' + (deja.nb > 1 ? 's' : '') + ')' };
  }
  // Le dernier message est déjà le sien : il attend qu'on lui réponde
  if (dernierEstVeilleur(sujet, pseudoVeilleur)) {
    return { raison: 'dernier message du Veilleur' };
  }
  if (!estActif(sujet, reglages)) {
    return { raison: 'sujet inactif' };
  }
  // Délai minimum depuis la dernière intervention dans ce sujet
  var derniere = deja.derniere;
  var heures = nombre(reglages.DELAI_MIN_HEURES, 48);
  if (derniere && new Date() - derniere < heures * 3600 * 1000) {
    return { raison: 'délai de ' + heures + ' h pas encore écoulé' };
  }
  // Tirage selon le courroux du lieu
  var chance = nombre(reglages.CHANCE_BASE, 0) + lieu.niveau * nombre(reglages.CHANCE_PAR_NIVEAU, 0);
  if (Math.random() >= chance) {
    return { raison: 'tirage raté (chance ' + Math.round(chance * 100) + ' %)' };
  }

  var possibles = creaturesPossibles(lieu.creatures || [], sujet.moment, lieu.niveau, saisonActuelle(reglages));
  var choix = null;

  // Sujet ouvert : une part des interventions sont des rencontres
  if (sujet.etat === 'ouvert' && Math.random() < nombre(reglages.PART_RENCONTRE, 0)) {
    var rencontres = possibles.filter(function (c) { return c.type === 'rencontre'; });
    if (rencontres.length) {
      choix = choisirPondere(rencontres);
    }
  }
  // Sinon, un signe : présage ou apparition d'une créature du lieu, ou un présage général
  if (!choix) {
    var signes = possibles.filter(function (c) { return c.type === 'presage' || c.type === 'apparition'; });
    signes.push({ nom: '', poids: Math.max(0, nombre(reglages.POIDS_PRESAGE_GENERAL, 1)), type: 'presage', protecteur: '' });
    signes = signes.filter(function (c) { return c.poids > 0; });
    if (!signes.length) {
      return { raison: 'aucun signe possible' };
    }
    choix = choisirPondere(signes);
  }

  var noms = { rencontre: 'rencontre', quete: 'quête', presage: 'présage', apparition: 'apparition' };
  var textes = lireTextes(choix.type, choix.nom, lieu);
  if (!textes.length) {
    return { raison: 'aucun texte de type « ' + noms[choix.type] + ' »' + (choix.nom ? ' pour ' + choix.nom : '') };
  }
  return {
    type: noms[choix.type] || choix.type,
    creature: choix.nom,
    protecteur: choix.protecteur,
    texte: auHasard(textes).replace(/\{creature\}/g, choix.nom),
    chance: chance
  };
}

// Lieu « repousse » (l'Île centrale) : chaque nouveau sujet reçoit une intervention qui fait rebrousser chemin.
// Pas de tirage, pas de délai : une seule fois par sujet, dès qu'il est actif.
function deciderRepousse(sujet, lieu, reglages, pseudoVeilleur, historique) {
  if (sujet.etat === 'ferme' && !oui(reglages.REPOUSSE_SUJETS_FERMES)) {
    return { raison: 'sujet fermé' };
  }
  if (historiqueDe(historique, sujet).nb > 0) {
    return { raison: 'déjà repoussé' };
  }
  if (dernierEstVeilleur(sujet, pseudoVeilleur)) {
    return { raison: 'dernier message du Veilleur' };
  }
  if (!estActif(sujet, reglages)) {
    return { raison: 'sujet inactif' };
  }
  var textes = lireTextes('repousse', '', lieu);
  if (!textes.length) {
    return { raison: 'aucun texte de type « repousse »' };
  }
  return { type: 'repousse', creature: '', protecteur: '', texte: auHasard(textes), chance: 1 };
}

// Vérifie sur le forum que le dernier message du sujet est bien celui du Veilleur
function verifierPublication(idForum, idSujet, pseudo, jar) {
  var sujets = lireSousForum(idForum, jar);
  for (var i = 0; i < sujets.length; i++) {
    if (sujets[i].id === idSujet) {
      return sujets[i].auteurDernier.indexOf(pseudo) !== -1;
    }
  }
  return false;
}

// ===== Passage du Veilleur (à lancer à la main, puis par un déclencheur horaire) =====
function passage() {
  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) {
    Logger.log('Un passage est déjà en cours.');
    return;
  }
  try {
    try { verifierAlmanach(); } catch (err) { Logger.log('Almanach : ' + err); }
    try { souffler(); } catch (err) { Logger.log('Rumeurs : ' + err); }
    var reglages = lireReglages();
    var pseudo = PropertiesService.getScriptProperties().getProperty('VEILLEUR_PSEUDO');
    var journal = onglet('Rencontres');
    if (!String(journal.getRange(1, 12).getValue()).trim()) {
      journal.getRange(1, 12).setValue('Titre du sujet');
    }
    Logger.log('Réglages lus : ' + JSON.stringify(reglages));
    Logger.log('Saison : ' + (reglages.SAISON || '(non vérifiée)') + (SIMULATION ? ' · SIMULATION' : ''));
    var jar = {};
    connecterVeilleur(jar);

    var pause = nombre(reglages.PAUSE_SECONDES, 30) * 1000;
    // D'abord les rencontres qui attendent des réactions : mise à jour, et conclusion si tout le monde a agi
    var dejaPoste = traiterRencontres(jar, pseudo, reglages);
    var historique = lireHistorique();
    var enAttente = {};
    rencontresEnAttente().forEach(function (r) { enAttente[r.sujet] = true; });

    lireLieux().forEach(function (lieu) {
      var sujets = lireSousForum(lieu.id, jar);
      lieu.creatures = lireCreatures(lieu.id);
      Logger.log(lieu.nom + ' (courroux ' + lieu.niveau + (lieu.special ? ', ' + lieu.special : '') + ') : ' +
        sujets.length + ' sujet(s)');
      sujets.forEach(function (s) {
        s.enAttente = !!enAttente[s.id];
        var d = deciderIntervention(s, lieu, reglages, pseudo, historique);
        Logger.log('  · ' + s.id + ' « ' + s.titre + ' » [' + s.etat + ', ' + (s.moment || 'moment ?') + ', ' + s.dateDernier + ', ' +
          s.auteurDernier + '] → ' + (d.type ? d.type + (d.creature ? ' : ' + d.creature : '') : 'rien (' + d.raison + ')'));
        if (!d.type) {
          return;
        }
        if (SIMULATION) {
          Logger.log('    (simulation) ' + d.texte);
          return;
        }
        // Forumactif refuse deux messages trop rapprochés du même compte (anti-flood) : on attend entre deux
        if (dejaPoste) {
          Utilities.sleep(pause);
        }
        // Une rencontre porte une marque que le forum reconnaît : il y ajoute le formulaire de réaction
        var estRencontre = d.type === 'rencontre';
        posterReponse(s.id, d.texte + (estRencontre ? '\n\n[url=' + URL_FORUM + '/#rencontre-1740]' + (d.creature || '⁂') + '[/url]' : ''), jar);
        dejaPoste = true;
        var ok = verifierPublication(lieu.id, s.id, pseudo, jar);
        Logger.log('    ' + (ok ? 'publié' : 'REFUSÉ par le forum (rien n\'a été inscrit comme publié)'));
        journal.appendRow([
          new Date(), s.id, lieu.id, lieu.nom, d.creature, d.type,
          ok ? 'posté' : 'refusé', lieu.niveau, lieu.niveau, d.protecteur || '', s.moment || '', s.titre
        ]);
        if (ok && estRencontre) {
          var col = colonnes(journal, COLONNES_REACTION, true);
          var rang = journal.getLastRow();
          var etat = etatRencontre(s.id, jar, pseudo);
          journal.getRange(rang, col['Réaction'] + 1).setValue('en attente');
          if (etat) {
            journal.getRange(rang, col['Participants'] + 1).setValue(etat.participants.map(function (p) { return p + '=' + etat.noms[p]; }).join('; '));
          }
          enAttente[s.id] = true;
        }
      });
    });
  } finally {
    verrou.releaseLock();
  }
}
// =====================================================================
//  LE VEILLEUR — Étape 3 : nouvelles colonnes et réglages
// =====================================================================

// ===== Préparation (à exécuter une fois, ne touche à rien de ce qui existe) =====
function preparerEtape3() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // Lieux : colonne Spécial
  var lieux = onglet('Lieux');
  if (!String(lieux.getRange(1, 6).getValue()).trim()) {
    lieux.getRange(1, 6).setValue('Spécial');
  }

  // Textes : colonne Lieu, et quelques textes d'exemple pour les nouveaux types
  var txt = onglet('Textes');
  if (!String(txt.getRange(1, 5).getValue()).trim()) {
    txt.getRange(1, 5).setValue('Lieu (ID ou nom, vide = partout)');
  }
  var types = txt.getDataRange().getValues().map(function (l) { return simplifier(l[0]); });
  if (types.indexOf('apparition') === -1) {
    txt.appendRow(['apparition', 'Âme en peine',
      'Une silhouette se tient près de la fenêtre, si pâle qu\'on voit la neige à travers. Quand on cligne des yeux, il ne reste qu\'un peu de buée sur la vitre.',
      'oui', '']);
    txt.appendRow(['apparition', 'Âme en peine',
      'Quelqu\'un soupire juste derrière vous. Il n\'y a personne, seulement une odeur de cendre froide.',
      'oui', '']);
  }
  if (types.indexOf('repousse') === -1) {
    txt.appendRow(['repousse', '',
      'La brume se lève d\'un coup au milieu de l\'eau. Quand elle retombe, vous êtes de nouveau sur la rive d\'où vous êtes partis, et personne ne se souvient d\'avoir fait demi-tour.',
      'oui', 39]);
    txt.appendRow(['repousse', '',
      'Plus vous avancez vers l\'île, plus elle s\'éloigne. Au bout d\'une heure, vous reconnaissez la rive derrière vous. Quelqu\'un a laissé des traces de mains mouillées sur votre manche.',
      'oui', 39]);
  }

  // Rencontres : protecteur de la créature et moment du sujet
  var ren = onglet('Rencontres');
  if (!String(ren.getRange(1, 10).getValue()).trim()) {
    ren.getRange(1, 10, 1, 2).setValues([['Protecteur', 'Moment']]);
  }

  // Nouveaux réglages
  ajouterReglage('SAISON', 'Vinter', 'Saison en cours : Vinter, Vår, Sommar ou Höst (vide = les saisons ne sont pas vérifiées)');
  ajouterReglage('POIDS_PRESAGE_GENERAL', 1, 'Poids d\'un présage général face aux présages et apparitions propres au lieu (0 = jamais)');
  ajouterReglage('REPOUSSE_SUJETS_FERMES', 'oui', 'Le lieu « repousse » agit aussi dans les sujets fermés (oui / non)');
}

// ===== Aperçu : qui peut apparaître où, à quel moment (rien n'est posté, aucune connexion) =====
function apercuTirage() {
  var reglages = lireReglages();
  var saison = saisonActuelle(reglages);
  Logger.log('Saison : ' + (reglages.SAISON || '(non vérifiée)'));
  lireLieux().forEach(function (lieu) {
    var liste = lireCreatures(lieu.id);
    if (lieu.special === 'repousse') {
      Logger.log(lieu.nom + ' : repousse chaque nouveau sujet');
      return;
    }
    if (!liste.length) {
      Logger.log(lieu.nom + ' : aucune créature (présages généraux seulement)');
      return;
    }
    Logger.log(lieu.nom + ' (courroux ' + lieu.niveau + ')');
    [''].concat(MOMENTS).forEach(function (moment) {
      var possibles = creaturesPossibles(liste, moment, lieu.niveau, saison);
      var total = possibles.reduce(function (t, c) { return t + c.poids; }, 0);
      var detail = possibles.map(function (c) {
        return c.nom + ' ' + Math.round(c.poids / total * 100) + ' %';
      }).join(', ');
      Logger.log('   ' + (moment || 'sans moment') + ' : ' + (detail || '—'));
    });
  });
}

// =====================================================================
//  LE VEILLEUR — Étape 4 : réactions aux rencontres
//  Une rencontre attend que chaque participant ait choisi (fuir, offrande,
//  attaquer) et écrit sa réponse sur le forum. Quand tout le monde a agi, le
//  Veilleur tire l'issue de chacun, poste sa conclusion et met la feuille
//  à jour : inventaires, courroux du lieu, butin.
//  Participants : les comptes qui ont posté dans le sujet avant la rencontre.
// =====================================================================

// Marques invisibles laissées dans les messages (liens vers « #… ») :
//   rencontre du Veilleur : #rencontre-1740
//   choix d'un joueur     : #choix-1740-fuir, #choix-1740-offrir-ID, #choix-1740-attaquer-ID
//   conclusion            : #bilan-1740 (puis une liste), #butin-1740 (puis une liste)
var COLONNES_REACTION = ['Réaction', 'Participants', 'Ont agi', 'Retirer', 'Conclusion'];
var NIVEAUX_CONSEQUENCE = ['', 'légère', 'modérée', 'sérieuse', 'mortelle'];

// ===== Préparation (à exécuter une fois, ne touche à rien de ce qui existe) =====
function preparerEtape4() {
  [['Rencontres', COLONNES_REACTION], ['Objets', ['Blesse', 'Nom avec article']], ['Créatures', ['Butin', 'Danger']]].forEach(function (x) {
    var f = onglet(x[0]);
    var col = colonnes(f, x[1], true);
    SpreadsheetApp.flush();
    Logger.log('Onglet « ' + f.getName() + ' » : ' + x[1].map(function (n) {
      return n + ' en colonne ' + String.fromCharCode(65 + col[n]);
    }).join(', '));
  });
  ajouterReglage('FUITE_BASE', 0.8, 'Chance de fuir quand le lieu est au courroux 0');
  ajouterReglage('FUITE_PAR_NIVEAU', 0.1, 'Chance de fuite retirée par niveau de courroux');
  ajouterReglage('OFFRANDE_ACCEPTEE', 0.9, 'Chance qu\'une offrande acceptée par la créature l\'apaise');
  ajouterReglage('OFFRANDE_AUTRE', 0.4, 'Chance qu\'une autre offrande l\'apaise');
  ajouterReglage('ATTAQUE_ARME_EFFICACE', 0.65, 'Chance de blesser avec une arme qui blesse cette créature (colonne Blesse des Objets)');
  ajouterReglage('ATTAQUE_ARME', 0.35, 'Chance de blesser avec une arme ordinaire');
  ajouterReglage('ATTAQUE_PROTECTION', 0.25, 'Chance de s\'en sortir en se défendant avec une protection (conséquence adoucie si ça tourne mal)');
  ajouterReglage('ATTAQUE_SANS_RIEN', 0.1, 'Chance de s\'en sortir en attaquant à mains nues');
  ajouterReglage('POIDS_CONSEQUENCES', '60, 28, 11, 1', 'Poids des conséquences légère, modérée, sérieuse, mortelle');
  ajouterReglage('POIDS_CONSEQUENCES_INTENSE', '25, 30, 30, 15', 'Les mêmes poids pour une créature dont la colonne Danger dit « intense »');
  ajouterReglage('CHANCE_BUTIN', 0.05, 'Chance qu\'une créature laisse un objet après une issue réussie');
  Logger.log('Étape 4 prête : colonnes et réglages ajoutés.');
}

// Trouve (ou crée) des colonnes par leur nom d'en-tête. Renvoie { nom: index à partir de 0, ou -1 }
function colonnes(feuille, noms, creer) {
  var largeur = Math.max(1, feuille.getLastColumn());
  var tete = feuille.getRange(1, 1, 1, largeur).getValues()[0].map(simplifier);
  var r = {};
  noms.forEach(function (n) {
    var i = tete.indexOf(simplifier(n));
    if (i === -1 && creer) {
      while (tete.length && !tete[tete.length - 1]) { tete.pop(); }   // onglet neuf : on commence en colonne A
      i = tete.length;
      feuille.getRange(1, i + 1).setValue(n);
      tete.push(simplifier(n));
    }
    r[n] = i;
  });
  return r;
}

function indexTete(ligneTete, nom) {
  return ligneTete.map(simplifier).indexOf(simplifier(nom));
}

// « 12, 15 » ou « 12=Erik; 15=Britta » → [12, 15]
function idsDe(cellule) {
  return (String(cellule === undefined || cellule === null ? '' : cellule).match(/\d+/g) || [])
    .map(function (x) { return parseInt(x, 10); });
}

// ===== Lecture d'un sujet : auteurs, rencontre du Veilleur, choix des joueurs =====
function lirePage(chemin, jar) {
  var rep = UrlFetchApp.fetch(URL_FORUM + chemin, {
    headers: { Cookie: enteteCookie(jar) },
    followRedirects: true,
    muteHttpExceptions: true
  });
  gererCookies(rep, jar);
  return rep.getResponseCode() === 200 ? rep.getContentText() : '';
}

// dernieres : ne lire que les N dernières pages (sujets partagés qui grossissent : comptoir, source)
function pagesSujet(id, jar, dernieres) {
  var html = lirePage('/t' + id + '-', jar) || lirePage('/viewtopic?t=' + id, jar);
  if (!html) { return []; }
  var debuts = {};
  var re = new RegExp('/t' + id + 'p(\\d+)-', 'g');
  var m;
  while ((m = re.exec(html))) { debuts[m[1]] = true; }
  var suite = Object.keys(debuts).map(Number).filter(function (n) { return n > 0; })
    .sort(function (a, b) { return a - b; });
  if (dernieres && suite.length >= dernieres) {
    suite = suite.slice(-dernieres);
    html = '';
  }
  var pages = html ? [html] : [];
  suite.forEach(function (n) {
      var h = lirePage('/t' + id + 'p' + n + '-', jar);
      if (h) { pages.push(h); }
    });
  return pages;
}

// Tous les messages du sujet, dans l'ordre : { id, auteur (n° de membre), nom, rencontre, choix, objet }
function messagesSujet(id, jar, pseudoVeilleur, dernieres) {
  var vus = {};
  var liste = [];
  var veilleur = simplifier(pseudoVeilleur);
  pagesSujet(id, jar, dernieres).forEach(function (html) {
    // Un message commence à son conteneur : id="p123" (n'importe quelle balise),
    // sinon à chaque bloc .post-1740 (le numéro est alors pris dans le lien « #p123 » du message)
    var morceaux = html.split(/<[a-z]+[^>]*\sid="p(\d+)"/i);
    if (morceaux.length < 3) {
      morceaux = [''];
      html.split(/<[a-z]+[^>]*class="[^"]*\bpost-1740\b/i).slice(1).forEach(function (b, k) {
        var n = /#p(\d+)|[?&]p=(\d+)/.exec(b);
        morceaux.push(n ? (n[1] || n[2]) : String(k + 1), b);
      });
    }
    for (var i = 1; i < morceaux.length; i += 2) {
      var idMsg = parseInt(morceaux[i], 10);
      if (vus[idMsg]) { continue; }
      vus[idMsg] = true;
      var bloc = morceaux[i + 1] || '';
      var a = /class="postprofile-name"[\s\S]*?<a[^>]*href="\/u(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(bloc) ||
        /<a[^>]*href="\/u(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(bloc);
      if (!a) { continue; }
      var nom = decoderEntites(texteBrut(a[2]));
      var sansCitations = bloc.replace(/<blockquote[\s\S]*?<\/blockquote>/gi, '');
      var c = /#choix-1740-(fuir|offrir|attaquer)(?:-([^"'&\s<]+))?/.exec(sansCitations);
      var estVeilleur = !!veilleur && simplifier(nom) === veilleur;
      var dm = /#(achat|source|offrande)-1740-([^"'&\s<]+)/.exec(sansCitations);
      liste.push({
        id: idMsg,
        auteur: parseInt(a[1], 10),
        nom: nom,
        veilleur: estVeilleur,
        rencontre: estVeilleur && sansCitations.indexOf('#rencontre-1740') !== -1,
        choix: c && !estVeilleur ? c[1] : '',
        objet: c && c[2] ? decodeURIComponent(c[2]) : '',
        demande: dm && !estVeilleur ? { lieu: dm[1], valeur: decodeURIComponent(dm[2]) } : null
      });
    }
  });
  return liste;
}

// État d'une rencontre dans un sujet : participants, choix de chacun
function etatRencontre(idSujet, jar, pseudo) {
  var msgs = messagesSujet(idSujet, jar, pseudo);
  var iRencontre = -1;
  msgs.forEach(function (m, i) { if (m.rencontre) { iRencontre = i; } });
  if (iRencontre === -1) { return null; }
  var participants = [];
  var noms = {};
  msgs.slice(0, iRencontre).forEach(function (m) {
    if (m.veilleur || participants.indexOf(m.auteur) !== -1) { return; }
    participants.push(m.auteur);
    noms[m.auteur] = m.nom;
  });
  var choix = {};
  msgs.slice(iRencontre + 1).forEach(function (m) {
    if (m.choix && participants.indexOf(m.auteur) !== -1 && !choix[m.auteur]) {
      choix[m.auteur] = { choix: m.choix, objet: m.objet, nom: m.nom, message: m.id };
    }
  });
  return { participants: participants, noms: noms, choix: choix };
}

// Diagnostic : ce que le Veilleur lit dans un sujet (n° à changer au besoin)
function testerLectureSujet() {
  var jar = {};
  connecterVeilleur(jar);
  var pseudo = PropertiesService.getScriptProperties().getProperty('VEILLEUR_PSEUDO');
  var msgs = messagesSujet(SUJET_TEST, jar, pseudo);
  Logger.log(msgs.length + ' message(s) lus dans le sujet ' + SUJET_TEST);
  if (!msgs.length) {
    // Diagnostic : ce que contient la page, pour ajuster la lecture
    var rep = UrlFetchApp.fetch(URL_FORUM + '/t' + SUJET_TEST + '-', { headers: { Cookie: enteteCookie(jar) }, followRedirects: true, muteHttpExceptions: true });
    var html = rep.getContentText();
    Logger.log('Réponse du forum : code ' + rep.getResponseCode());
    Logger.log('Page : ' + html.length + ' caractères · post-1740 : ' + (html.indexOf('post-1740') !== -1) +
      ' · postprofile-name : ' + (html.indexOf('postprofile-name') !== -1) + ' · id="p… : ' + /\sid="p\d+"/.test(html));
    var corps = html.indexOf('<body');
    var i = html.indexOf('href="/u', corps);
    Logger.log('class="post : ' + (html.indexOf('class="post') !== -1) + ' · version mobile : ' + /mobile/i.test(html.slice(0, corps)) +
      ' · id du body : ' + ((/<body[^>]*id="([^"]*)"/.exec(html) || [])[1] || '(aucun)'));
    Logger.log(i === -1 ? html.slice(corps, corps + 1500) : html.slice(Math.max(corps, i - 1200), i + 600));
    // Même page, en se présentant comme un navigateur ordinaire
    var rep2 = UrlFetchApp.fetch(URL_FORUM + '/t' + SUJET_TEST + '-', { headers: { Cookie: enteteCookie(jar), 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' }, followRedirects: true, muteHttpExceptions: true });
    Logger.log('Avec un navigateur ordinaire : post-1740 : ' + (rep2.getContentText().indexOf('post-1740') !== -1));
  }
  msgs.forEach(function (m) {
    Logger.log('  #' + m.id + ' · membre ' + m.auteur + ' · ' + m.nom + (m.veilleur ? ' (Veilleur)' : '') +
      (m.rencontre ? ' · RENCONTRE' : '') + (m.choix ? ' · choix : ' + m.choix + (m.objet ? ' (' + m.objet + ')' : '') : ''));
  });
  Logger.log(JSON.stringify(etatRencontre(SUJET_TEST, jar, pseudo)));
}

// ===== Conséquences acceptées : champ « Conséquences » du profil =====
// Seul le début compte : un champ de type liste peut aussi contenir toutes ses options
function niveauConsequences(t) {
  t = simplifier(decoderEntites(t || ''));
  if (/^jusqu.a la mort/.test(t)) { return 4; }
  if (/^serieu/.test(t)) { return 3; }
  if (/^modere/.test(t)) { return 2; }
  return 1;   // Légères, Aucun ou champ vide : le plus prudent
}

function consequencesDe(membre, jar) {
  var html = lirePage('/u' + membre, jar);
  var re = /<dl[^>]*class="vp-src-champ-1740"[^>]*>\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g;
  var m;
  while ((m = re.exec(html))) {
    if (simplifier(decoderEntites(texteBrut(m[1]))).indexOf('consequence') === 0) {
      return niveauConsequences(texteBrut(m[2].replace(/<select[\s\S]*?<\/select>/gi, '').replace(/<option[\s\S]*?<\/option>/gi, '')));
    }
  }
  return 1;
}

// ===== Objets et créatures =====
function catalogueObjets() {
  var v = valeursDe('Objets');
  if (v.length < 2) { return {}; }
  var iBlesse = indexTete(v[0], 'Blesse');
  var iArticle = indexTete(v[0], 'Nom avec article');
  var cat = {};
  v.slice(1).forEach(function (l) {
    var id = texte(l[0]);
    if (!id) { return; }
    cat[id] = {
      id: id,
      nom: texte(l[1]) || id,
      article: iArticle === -1 ? '' : texte(l[iArticle]),
      categorie: simplifier(l[2]),
      icone: texte(l[3]),
      accepte: listeMots(l[5]),
      blesse: iBlesse === -1 ? [] : listeMots(l[iBlesse])
    };
  });
  return cat;
}

function infoCreature(nom) {
  var v = onglet('Créatures').getDataRange().getValues();
  var iButin = indexTete(v[0], 'Butin');
  var iDanger = indexTete(v[0], 'Danger');
  for (var i = 1; i < v.length; i++) {
    if (texte(v[i][1]) === nom) {
      return {
        butin: iButin === -1 ? [] : String(v[i][iButin] || '').split(',').map(function (x) { return x.trim(); }).filter(String),
        intense: iDanger !== -1 && simplifier(v[i][iDanger]) === 'intense'
      };
    }
  }
  return { butin: [], intense: false };
}

function role(objet) {
  if (!objet) { return ''; }
  if (/^arme/.test(objet.categorie)) { return 'arme'; }
  if (/^protection/.test(objet.categorie)) { return 'protection'; }
  return objet.categorie;
}

// Chance de réussir, selon le choix, l'objet et le courroux
function chanceReussite(choix, objet, creature, niveau, R) {
  var c = simplifier(creature);
  if (choix === 'fuir') {
    return Math.max(0.05, nombre(R.FUITE_BASE, 0.8) - niveau * nombre(R.FUITE_PAR_NIVEAU, 0.1));
  }
  if (choix === 'offrir') {
    if (!objet) { return 0.1; }
    return objet.accepte.indexOf(c) !== -1 ? nombre(R.OFFRANDE_ACCEPTEE, 0.9) : nombre(R.OFFRANDE_AUTRE, 0.4);
  }
  if (!objet) { return nombre(R.ATTAQUE_SANS_RIEN, 0.1); }
  if (role(objet) === 'protection') { return nombre(R.ATTAQUE_PROTECTION, 0.25); }
  return objet.blesse.indexOf(c) !== -1 ? nombre(R.ATTAQUE_ARME_EFFICACE, 0.65) : nombre(R.ATTAQUE_ARME, 0.35);
}

// Gravité d'une conséquence (1 légère … 4 mortelle), jamais au-delà de ce que le profil accepte
function tirerConsequence(choix, objet, niveau, intense, maxProfil, R) {
  var poids = String(intense ? (R.POIDS_CONSEQUENCES_INTENSE || '25, 30, 30, 15') : (R.POIDS_CONSEQUENCES || '60, 28, 11, 1'))
    .split(',').map(function (x) { return Math.max(0, nombre(x, 0)); });
  var liste = [1, 2, 3, 4].map(function (n) { return { n: n, poids: poids[n - 1] || 0 }; }).filter(function (x) { return x.poids > 0; });
  var g = liste.length ? choisirPondere(liste).n : 1;
  if (g < 4) {
    if (niveau >= 4) { g = Math.min(3, g + 1); }                          // lieu très courroucé : plus grave
    if (choix === 'offrir') { g = Math.max(1, g - 1); }                   // une offrande ratée blesse moins
    if (choix === 'attaquer' && role(objet) === 'protection') { g = Math.max(1, g - 1); }
  }
  return Math.min(g, maxProfil);
}

// {objet} dans un texte : « une plume de cygne » (colonne Nom avec article), sinon le nom en minuscule
function nomDansTexte(o) {
  if (!o) { return ''; }
  return o.article || (o.nom.charAt(0).toLowerCase() + o.nom.slice(1));
}

function remplir(t, valeurs) {
  return String(t).replace(/\{(creature|personnage|objet)\}/g, function (x, k) { return valeurs[k] || ''; });
}

// ===== Conclusion d'une rencontre =====
// Renvoie { texte, delta, lignesInventaire, resume } sans rien écrire
function conclureRencontre(ligne, etat, lieu, catalogue, inventaires, R, jar) {
  var creature = ligne.creature;
  var info = infoCreature(creature);
  var niveau = lieu ? lieu.niveau : 0;
  var morceaux = [];
  var bilans = [];
  var delta = 0;
  var inv = [];
  var resume = [];
  var actifs = etat.participants.filter(function (p) { return ligne.retirer.indexOf(p) === -1; });
  // Résolution dans l'ordre des réponses : une offrande qui apaise ou une attaque qui blesse met fin à la rencontre.
  // Les personnes suivantes n'ont pas d'issue à elles : la créature est déjà partie (rien n'est donné ni perdu),
  // mais une attaque tentée compte quand même pour le courroux.
  actifs.sort(function (a, b) { return etat.choix[a].message - etat.choix[b].message; });
  var terminee = false;

  actifs.forEach(function (membre) {
    var ch = etat.choix[membre];
    var perso = ch.nom || etat.noms[membre] || '';
    if (terminee) {
      var tard = lireTextes('Trop tard', creature, lieu);
      morceaux.push(tard.length ? remplir(auHasard(tard), { creature: creature, personnage: perso, objet: '' })
        : 'Quand ' + perso + ' agit, ' + creature + ' n\'est déjà plus là.');
      var lt = ['[*][b]Personnage :[/b] ' + perso, '[*][b]Issue :[/b] La rencontre était déjà terminée'];
      if (ch.choix === 'attaquer') {
        delta += 1;
        lt.push('[*][b]Courroux :[/b] le geste compte quand même');
      }
      bilans.push(lt);
      resume.push(perso + ' : trop tard (' + ch.choix + ')');
      return;
    }
    var objet = ch.objet && catalogue[ch.objet] ? catalogue[ch.objet] : null;
    // L'objet doit être dans l'inventaire du membre ; sinon il agit sans rien
    if (objet && !((inventaires[membre] || {})[objet.id] > 0)) { objet = null; }
    var chance = chanceReussite(ch.choix, objet, creature, niveau, R);
    var reussi = Math.random() < chance;
    var types = {
      fuir: ['Fuite réussie', 'Fuite ratée'],
      offrir: ['Offrande acceptée', 'Offrande refusée'],
      attaquer: ['Attaque réussie', 'Attaque ratée']
    }[ch.choix];
    var type = types[reussi ? 0 : 1];
    var valeurs = { creature: creature, personnage: perso, objet: nomDansTexte(objet) };
    var textesIssue = lireTextes(type, creature, lieu);
    var lignes = [];
    var issue = {
      'Fuite réussie': perso + ' s\'échappe',
      'Fuite ratée': 'La fuite échoue',
      'Offrande acceptée': creature + ' s\'apaise',
      'Offrande refusée': 'L\'offrande ne suffit pas',
      'Attaque réussie': 'Le coup porte, ' + creature + ' s\'enfuit',
      'Attaque ratée': 'L\'attaque échoue'
    }[type];
    if (textesIssue.length) { morceaux.push(remplir(auHasard(textesIssue), valeurs)); }
    lignes.push('[*][b]Personnage :[/b] ' + perso);
    lignes.push('[*][b]Issue :[/b] ' + issue);

    if (!reussi) {
      var max = consequencesDe(membre, jar);
      var g = tirerConsequence(ch.choix, objet, niveau, info.intense, max, R);
      var nomG = NIVEAUX_CONSEQUENCE[g];
      var tc = lireTextes('Conséquence ' + nomG, creature, lieu);
      if (tc.length) { morceaux.push(remplir(auHasard(tc), valeurs)); }
      lignes.push('[*][b]Conséquence :[/b] ' + nomG.charAt(0).toUpperCase() + nomG.slice(1));
      resume.push(perso + ' : ' + type + ', conséquence ' + nomG);
    } else {
      resume.push(perso + ' : ' + type);
    }

    // Inventaire : l'offrande est donnée ; une arme est perdue si l'attaque échoue
    if (objet && (ch.choix === 'offrir' || (ch.choix === 'attaquer' && !reussi && role(objet) === 'arme'))) {
      inv.push([membre, perso, objet.id, -1, ch.choix === 'offrir' ? 'Offrande' : 'Perdu', new Date(), 'Rencontre, sujet ' + ligne.sujet]);
      lignes.push('[*][b]Inventaire :[/b] ' + objet.nom + ' −1' + (ch.choix === 'offrir' ? '' : ' (perdu)'));
    }

    // Courroux : une offrande qui apaise le fait baisser ; une attaque ou une fuite ratée le fait monter
    if (type === 'Offrande acceptée') { delta -= 1; }
    if (ch.choix === 'attaquer' || type === 'Fuite ratée') { delta += 1; }

    bilans.push(lignes);

    var metFin = type === 'Offrande acceptée' || type === 'Attaque réussie';
    if (metFin) { terminee = true; }

    // Butin : rare, un seul par rencontre, pour la personne dont l'action a mis fin à la rencontre
    if (metFin && info.butin.length && Math.random() < nombre(R.CHANCE_BUTIN, 0.05)) {
      var idB = auHasard(info.butin);
      var b = catalogue[idB];
      if (b) {
        var tb = lireTextes('Butin', creature, lieu);
        var vb = { creature: creature, personnage: perso, objet: nomDansTexte(b) };
        inv.push([membre, perso, b.id, 1, 'Butin', new Date(), creature + ', sujet ' + ligne.sujet]);
        bilans.push({ butin: (tb.length ? remplir(auHasard(tb), vb) : creature + ' laisse tomber ' + vb.objet + '.'), ligne: '[*][b]Inventaire :[/b] ' + b.nom + ' +1' });
        resume.push(perso + ' trouve ' + b.nom);
      }
    }
  });

  delta = Math.max(-1, Math.min(1, delta));
  var apres = Math.max(0, Math.min(5, niveau + delta));
  var ligneCourroux = '[*][b]Courroux du lieu :[/b] ' + (lieu ? lieu.nom : '') + ' : ' + niveau + (apres === niveau ? ', inchangé' : ' → ' + apres);

  var url = URL_FORUM + '/#';
  var bbcode = morceaux.join('\n\n') + '\n\n';
  var listes = bilans.filter(function (b) { return !b.butin; });
  bilans.forEach(function (b) {
    if (b.butin) {
      bbcode += '[url=' + url + 'butin-1740]⁂[/url][list][*]' + b.butin + '\n' + b.ligne + '[/list]\n';
      return;
    }
    if (listes.length === 1) { b = b.concat([ligneCourroux]); }
    bbcode += '[url=' + url + 'bilan-1740]⁂[/url][list]' + b.join('\n') + '[/list]\n';
  });
  if (listes.length !== 1) {
    bbcode += '[url=' + url + 'bilan-1740]⁂[/url][list]' + ligneCourroux + '[/list]\n';
  }
  return { texte: bbcode.trim(), apres: apres, inventaire: inv, resume: resume.join(' · ') };
}

function inventairesParMembre() {
  var r = {};
  lignesDe('Inventaires').forEach(function (l) {
    var m = parseInt(l[0], 10);
    var id = texte(l[2]);
    if (!m || !id) { return; }
    var q = parseInt(l[3], 10);
    r[m] = r[m] || {};
    r[m][id] = (r[m][id] || 0) + (isNaN(q) ? 1 : q);
  });
  return r;
}

function changerCourroux(idLieu, niveau) {
  var f = onglet('Lieux');
  var v = f.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (parseInt(v[i][0], 10) === idLieu) {
      f.getRange(i + 1, 4).setValue(niveau);
      return;
    }
  }
}

// Rencontres qui attendent des réactions (lignes de l'onglet Rencontres)
function rencontresEnAttente() {
  var f = onglet('Rencontres');
  var v = f.getDataRange().getValues();
  var col = colonnes(f, COLONNES_REACTION, false);
  if (col['Réaction'] === -1) { return []; }
  var liste = [];
  for (var i = 1; i < v.length; i++) {
    if (simplifier(v[i][col['Réaction']]) !== 'en attente') { continue; }
    liste.push({
      rang: i + 1,
      sujet: parseInt(v[i][1], 10),
      lieuId: parseInt(v[i][2], 10),
      lieu: texte(v[i][3]),
      creature: texte(v[i][4]),
      moment: texte(v[i][10]),
      titre: texte(v[i][11]),
      participants: texte(v[i][col['Participants']]),
      agi: idsDe(v[i][col['Ont agi']]),
      retirer: col['Retirer'] === -1 ? [] : idsDe(v[i][col['Retirer']])
    });
  }
  return liste;
}

// À chaque passage : met à jour les rencontres en attente, et conclut celles où tout le monde a agi.
// Renvoie true si le Veilleur a posté (pour respecter la pause anti-flood ensuite).
function traiterRencontres(jar, pseudo, R) {
  var attente = rencontresEnAttente();
  if (!attente.length) { return false; }
  var f = onglet('Rencontres');
  var col = colonnes(f, COLONNES_REACTION, true);
  var lieux = {};
  lireLieux().forEach(function (l) { l.creatures = []; lieux[l.id] = l; });
  var catalogue = catalogueObjets();
  var inventaires = inventairesParMembre();
  var pause = nombre(R.PAUSE_SECONDES, 30) * 1000;
  var poste = false;

  attente.forEach(function (ligne) {
    var etat = etatRencontre(ligne.sujet, jar, pseudo);
    if (!etat) {
      Logger.log('Rencontre du sujet ' + ligne.sujet + ' : message du Veilleur introuvable, rien à faire.');
      return;
    }
    var actifs = etat.participants.filter(function (p) { return ligne.retirer.indexOf(p) === -1; });
    var ontAgi = actifs.filter(function (p) { return etat.choix[p]; });
    f.getRange(ligne.rang, col['Participants'] + 1).setValue(etat.participants.map(function (p) { return p + '=' + etat.noms[p]; }).join('; '));
    f.getRange(ligne.rang, col['Ont agi'] + 1).setValue(ontAgi.join('; '));
    Logger.log('Rencontre du sujet ' + ligne.sujet + ' : ' + ontAgi.length + ' sur ' + actifs.length + ' ont agi');
    if (!actifs.length) {
      f.getRange(ligne.rang, col['Réaction'] + 1).setValue('annulée');
      return;
    }
    if (ontAgi.length < actifs.length) { return; }

    var lieu = lieux[ligne.lieuId] || null;
    var c = conclureRencontre(ligne, etat, lieu, catalogue, inventaires, R, jar);
    Logger.log('  → conclusion : ' + c.resume);
    if (SIMULATION) {
      Logger.log('    (simulation) ' + c.texte);
      return;
    }
    if (poste) { Utilities.sleep(pause); }
    posterReponse(ligne.sujet, c.texte, jar);
    poste = true;
    // Vérifié dans le sujet lui-même : son dernier message doit être celui du Veilleur
    var apresEnvoi = messagesSujet(ligne.sujet, jar, pseudo);
    var ok = apresEnvoi.length > 0 && apresEnvoi[apresEnvoi.length - 1].veilleur;
    if (!ok) {
      Logger.log('    REFUSÉ par le forum : la rencontre reste en attente.');
      return;
    }
    var inv = onglet('Inventaires');
    c.inventaire.forEach(function (r) { inv.appendRow(r); });
    if (lieu && c.apres !== lieu.niveau) {
      changerCourroux(lieu.id, c.apres);
      lieu.niveau = c.apres;
    }
    f.getRange(ligne.rang, 9).setValue(c.apres);
    f.getRange(ligne.rang, col['Réaction'] + 1).setValue('conclue');
    f.getRange(ligne.rang, col['Conclusion'] + 1).setValue(new Date());
    f.getRange(ligne.rang, 7).setValue('conclue · ' + c.resume);
  });
  return poste;
}

// ===== Pour le forum : lanternes et formulaire =====
function lanternes() {
  return rencontresEnAttente().map(function (l) {
    // Participants : « 12=Erik; 15=Britta » → seulement les numéros de membres
    var ids = l.participants.split(';').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; });
    var actifs = ids.filter(function (p) { return l.retirer.indexOf(p) === -1; });
    return { sujet: l.sujet, agi: l.agi.filter(function (p) { return actifs.indexOf(p) !== -1; }).length, total: actifs.length };
  });
}

function infoRencontre(sujet, membre) {
  var l = rencontresEnAttente().filter(function (x) { return x.sujet === sujet; })[0];
  if (!l) { return { ok: true, enAttente: false }; }
  var niveau = 0;
  lireLieux().forEach(function (x) { if (x.id === l.lieuId) { niveau = x.niveau; } });
  var participants = l.participants.split(';').map(function (x) {
    var m = /^\s*(\d+)\s*=\s*(.*)$/.exec(x);
    return m ? { id: parseInt(m[1], 10), nom: m[2].trim() } : null;
  }).filter(function (x) { return x && l.retirer.indexOf(x.id) === -1; });
  var R = lireReglages();
  var r = {
    ok: true, enAttente: true, sujet: sujet, creature: l.creature, lieu: l.lieu, niveau: niveau, moment: l.moment,
    participants: participants, agi: l.agi,
    chances: {
      FUITE_BASE: nombre(R.FUITE_BASE, 0.8), FUITE_PAR_NIVEAU: nombre(R.FUITE_PAR_NIVEAU, 0.1),
      OFFRANDE_ACCEPTEE: nombre(R.OFFRANDE_ACCEPTEE, 0.9), OFFRANDE_AUTRE: nombre(R.OFFRANDE_AUTRE, 0.4),
      ATTAQUE_ARME_EFFICACE: nombre(R.ATTAQUE_ARME_EFFICACE, 0.65), ATTAQUE_ARME: nombre(R.ATTAQUE_ARME, 0.35),
      ATTAQUE_PROTECTION: nombre(R.ATTAQUE_PROTECTION, 0.25), ATTAQUE_SANS_RIEN: nombre(R.ATTAQUE_SANS_RIEN, 0.1)
    },
    objets: []
  };
  if (membre > 0) {
    var cat = catalogueObjets();
    var c = simplifier(l.creature);
    var inv = inventairesParMembre()[membre] || {};
    Object.keys(inv).forEach(function (id) {
      if (!(inv[id] > 0)) { return; }
      var o = cat[id] || { id: id, nom: id, categorie: '', icone: '', accepte: [], blesse: [] };
      r.objets.push({
        id: id, nom: o.nom, icone: o.icone, quantite: inv[id], role: role(o) || 'autre',
        accepte: o.accepte.indexOf(c) !== -1, blesse: o.blesse.indexOf(c) !== -1
      });
    });
  }
  return r;
}

// Test : poste tout de suite une rencontre dans le sujet de test (SUJET_TEST), sans tirage.
// La créature doit exister dans l'onglet Créatures ; son lieu est celui de sa ligne.
var CREATURE_TEST = 'Ondine';
function testerRencontre() {
  var v = onglet('Créatures').getDataRange().getValues();
  var idLieu = 0;
  for (var i = 1; i < v.length; i++) {
    if (texte(v[i][1]) === CREATURE_TEST) { idLieu = parseInt(v[i][0], 10); break; }
  }
  var lieu = lireLieux().filter(function (l) { return l.id === idLieu; })[0] || { id: idLieu, nom: '', niveau: 0, special: '' };
  var textes = lireTextes('rencontre', CREATURE_TEST, lieu);
  var t = textes.length ? auHasard(textes).replace(/\{creature\}/g, CREATURE_TEST) : 'Quelque chose bouge à la limite du regard. ' + CREATURE_TEST + ' est là.';
  var jar = {};
  connecterVeilleur(jar);
  var pseudo = PropertiesService.getScriptProperties().getProperty('VEILLEUR_PSEUDO');
  var retour = posterReponse(SUJET_TEST, t + '\n\n[url=' + URL_FORUM + '/#rencontre-1740]' + CREATURE_TEST + '[/url]', jar);
  if (retour === null) {
    Logger.log('Le forum n\'a pas montré de formulaire de réponse au Veilleur dans le sujet ' + SUJET_TEST +
      ' : vérifie qu\'il a le droit de répondre dans ce forum et que le sujet n\'est pas verrouillé. Rien n\'est noté dans la feuille.');
    return;
  }
  var brut = texteBrut(retour);
  var m = /(enregistr|flood|attendre|ne pouvez pas|permission|erreur|interdit)/i.exec(brut);
  Logger.log('Réponse du forum après l\'envoi : ' + (m ? brut.slice(Math.max(0, m.index - 150), m.index + 250) : '(aucun message reconnu)'));
  var verif = messagesSujet(SUJET_TEST, jar, pseudo);
  if (!verif.length || !verif[verif.length - 1].veilleur) {
    Logger.log('Le message du Veilleur n\'est pas dans le sujet : rien n\'est noté dans la feuille.');
    return;
  }
  var journal = onglet('Rencontres');
  journal.appendRow([new Date(), SUJET_TEST, lieu.id, lieu.nom, CREATURE_TEST, 'rencontre', 'posté (test)', lieu.niveau, lieu.niveau, '', '', '']);
  var col = colonnes(journal, COLONNES_REACTION, true);
  var rang = journal.getLastRow();
  journal.getRange(rang, col['Réaction'] + 1).setValue('en attente');
  var etat = etatRencontre(SUJET_TEST, jar, pseudo);
  if (etat) {
    journal.getRange(rang, col['Participants'] + 1).setValue(etat.participants.map(function (p) { return p + '=' + etat.noms[p]; }).join('; '));
    Logger.log('Rencontre postée. Participants : ' + JSON.stringify(etat.noms));
  } else {
    Logger.log('Rencontre postée, mais le Veilleur ne retrouve pas son message dans le sujet : lance testerLectureSujet et envoie-moi le journal.');
  }
}

// =====================================================================
//  LE VEILLEUR — Étape 5 : l'Apothicaire et la Source sacrée
//  Deux sujets partagés (un par lieu). Le premier message porte le formulaire.
//  Chaque demande est un message du joueur avec une marque :
//    achat  : #achat-1740-IDOBJET-QUANTITÉ
//    tirage : #source-1740-NOMBRE
//  Toutes les 5 minutes, `comptoir` lit ces deux sujets, traite les demandes
//  nouvelles (notées dans l'onglet Comptoir), retire les jetons, ajoute les
//  objets à l'inventaire et répond. Sur le forum, ses messages dans ces deux
//  sujets s'affichent sous le nom et l'avatar de L'Apothicaire ou de La Source.
// =====================================================================

var RARETES = ['rien', 'commun', 'peu commun', 'rare'];
var MAX_DEMANDES_PAR_PASSAGE = 4;

// ===== Préparation (une fois) =====
function preparerEtape5() {
  colonnes(onglet('Objets'), ['Prix', 'Rareté'], true);
  colonnes(onglet('Personnages'), ['Sensibilité'], true);
  var c = onglet('Comptoir', true);
  if (!String(c.getRange(1, 1).getValue()).trim()) {
    c.getRange(1, 1, 1, 8).setValues([['Date', 'Lieu', 'ID sujet', 'ID message', 'ID membre', 'Personnage', 'Demande', 'Résultat']]);
  }
  var v = onglet('Visions', true);
  if (!String(v.getRange(1, 1).getValue()).trim()) {
    v.getRange(1, 1, 1, 5).setValues([['Date', 'ID membre', 'Personnage', 'Vision', 'Au carnet']]);
  }
  ajouterReglage('SUJET_APOTHICAIRE', '', 'Numéro du sujet partagé de l\'Apothicaire (le comptoir)');
  ajouterReglage('SUJET_SOURCE', '', 'Numéro du sujet partagé de la Source sacrée');
  ajouterReglage('POIDS_SOURCE', '25, 45, 22, 8', 'Poids des tirages : rien, commun, peu commun, rare');
  ajouterReglage('POIDS_SOURCE_CHANCE', '15, 45, 27, 13', 'Les mêmes poids pour un personnage dont la faveur parle de chance');
  ajouterReglage('CHANCE_VISION', 0.35, 'Personnage sensible : chance qu\'un tirage « rien » devienne une vision');
  ajouterReglage('CHANCE_VISION_FORTE', 0.6, 'La même chance quand la Sensibilité dit « forte »');
  ajouterReglage('TIRAGES_MAX', 3, 'Nombre maximum de tirages par demande');
  Logger.log('Étape 5 prête. Inscris les numéros des deux sujets dans Réglages, puis lance installerComptoir.');
}

// Déclencheur toutes les 5 minutes (à lancer une fois)
function installerComptoir() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'comptoir') { ScriptApp.deleteTrigger(t); }
  });
  ScriptApp.newTrigger('comptoir').timeBased().everyMinutes(5).create();
  Logger.log('Déclencheur installé : comptoir, toutes les 5 minutes.');
}

// ===== Données =====
function personnageDe(membre) {
  var f = onglet('Personnages');
  var v = f.getDataRange().getValues();
  var iSens = indexTete(v[0], 'Sensibilité');
  for (var i = 1; i < v.length; i++) {
    if (parseInt(v[i][0], 10) === membre) {
      var sens = iSens === -1 ? '' : simplifier(v[i][iSens]);
      var iC = indexTete(v[0], 'Carnet');
      return {
        rang: i + 1,
        carnet: iC === -1 ? 0 : parseInt(v[i][iC], 10) || 0,
        nom: texte(v[i][1]),
        faveur: simplifier(v[i][5]),
        jetons: Math.max(0, parseInt(v[i][9], 10) || 0),
        sensibilite: !sens || sens === 'non' ? 0 : (/fort/.test(sens) ? 2 : 1)
      };
    }
  }
  return null;
}

function catalogueComptoir() {
  var v = valeursDe('Objets');
  if (v.length < 2) { return []; }
  var iPrix = indexTete(v[0], 'Prix');
  var iRar = indexTete(v[0], 'Rareté');
  var iArt = indexTete(v[0], 'Nom avec article');
  return v.slice(1).filter(function (l) { return texte(l[0]); }).map(function (l) {
    var r = iRar === -1 ? '' : simplifier(l[iRar]);
    return {
      id: texte(l[0]),
      nom: texte(l[1]) || texte(l[0]),
      article: iArt === -1 ? '' : texte(l[iArt]),
      icone: texte(l[3]),
      prix: iPrix === -1 ? 0 : Math.max(0, parseInt(l[iPrix], 10) || 0),
      rarete: RARETES.indexOf(r) > 0 ? r : ''
    };
  });
}

function poidsSource(perso, R) {
  var chance = perso && /chance/.test(perso.faveur);
  return String(chance ? (R.POIDS_SOURCE_CHANCE || '15, 45, 27, 13') : (R.POIDS_SOURCE || '25, 45, 22, 8'))
    .split(',').map(function (x) { return Math.max(0, nombre(x, 0)); });
}

function dejaTraites() {
  var vus = {};
  lignesDe('Comptoir').forEach(function (l) { vus[String(l[3])] = true; });
  return vus;
}

function ajouterJetons(perso, delta) {
  perso.jetons = Math.max(0, perso.jetons + delta);
  onglet('Personnages').getRange(perso.rang, 10).setValue(perso.jetons);
}

function phrase(type, valeurs, defaut) {
  var t = lireTextes(type, '', null);
  return t.length ? remplir(auHasard(t), valeurs) : defaut;
}

// ===== Traitement d'une demande =====
function traiterAchat(m, perso, cat) {
  var parts = m.demande.valeur.split('-');
  var qte = Math.max(1, Math.min(9, parseInt(parts.pop(), 10) || 1));
  var id = parts.join('-');
  var o = cat.filter(function (x) { return x.id === id && x.prix > 0; })[0];
  var url = URL_FORUM + '/#';
  var v = { personnage: perso.nom, objet: o ? nomDansTexte(o) : '' };
  if (!o) {
    return { texte: phrase('Apothicaire introuvable', v, 'L\'apothicaire secoue la tête : ce n\'est pas quelque chose qu\'on trouve sur ses étagères.'), resultat: 'objet inconnu' };
  }
  var total = o.prix * qte;
  if (perso.jetons < total) {
    return { texte: phrase('Apothicaire refus', v, 'L\'apothicaire compte les jetons deux fois, puis les repousse vers ' + perso.nom + '. Il en manque.'),
      bilan: ['[*][b]Personnage :[/b] ' + perso.nom, '[*][b]Achat :[/b] refusé, il faut ' + total + ' jeton' + (total > 1 ? 's' : ''), '[*][b]Jetons :[/b] ' + perso.jetons + ', inchangé'],
      resultat: 'refusé (' + perso.jetons + ' sur ' + total + ')' };
  }
  var avant = perso.jetons;
  ajouterJetons(perso, -total);
  onglet('Inventaires').appendRow([m.auteur, perso.nom, o.id, qte, 'Apothicaire', new Date(), 'Achat, ' + total + ' jeton' + (total > 1 ? 's' : '')]);
  return {
    texte: phrase('Apothicaire', v, 'Le paquet est prêt, ficelé deux fois. On le pousse vers ' + perso.nom + ' sans un mot de plus.'),
    bilan: ['[*][b]Personnage :[/b] ' + perso.nom, '[*][b]Inventaire :[/b] ' + o.nom + ' +' + qte, '[*][b]Jetons :[/b] ' + avant + ' → ' + perso.jetons],
    resultat: o.nom + ' ×' + qte + ', ' + total + ' jeton' + (total > 1 ? 's' : '')
  };
}

function traiterSource(m, perso, cat, R) {
  var n = Math.max(1, Math.min(nombre(R.TIRAGES_MAX, 3), parseInt(m.demande.valeur, 10) || 1));
  var v = { personnage: perso.nom };
  if (perso.jetons < n) {
    return { texte: phrase('Source refus', v, 'L\'eau ne bouge pas. ' + perso.nom + ' n\'a pas de quoi la troubler aujourd\'hui.'),
      bilan: ['[*][b]Personnage :[/b] ' + perso.nom, '[*][b]Tirages :[/b] aucun, il faut ' + n + ' jeton' + (n > 1 ? 's' : ''), '[*][b]Jetons :[/b] ' + perso.jetons + ', inchangé'],
      resultat: 'refusé (' + perso.jetons + ' sur ' + n + ')' };
  }
  var avant = perso.jetons;
  ajouterJetons(perso, -n);
  var poids = poidsSource(perso, R);
  var chanceVision = perso.sensibilite === 2 ? nombre(R.CHANCE_VISION_FORTE, 0.6) : perso.sensibilite === 1 ? nombre(R.CHANCE_VISION, 0.35) : 0;
  var cartes = [];
  var gagnes = {};
  var visions = [];
  for (var i = 0; i < n; i++) {
    var niveau = choisirPondere([0, 1, 2, 3].map(function (k) { return { k: k, poids: poids[k] || 0 }; }).filter(function (x) { return x.poids > 0; })).k;
    var possibles = cat.filter(function (o) { return o.rarete === RARETES[niveau]; });
    if (niveau > 0 && possibles.length) {
      var o = auHasard(possibles);
      cartes.push('[*]' + RARETES[niveau] + ' : ' + o.nom + ' (' + o.icone + ')');
      gagnes[o.id] = gagnes[o.id] || { o: o, q: 0 };
      gagnes[o.id].q += 1;
    } else if (chanceVision && Math.random() < chanceVision) {
      var t = phrase('Vision', v, 'Dans le reflet, quelque chose passe que ' + perso.nom + ' ne sait pas nommer.');
      visions.push(t);
      cartes.push('[*]présage : Une vision');
    } else {
      cartes.push('[*]rien : L\'eau reste immobile');
    }
  }
  var bilan = ['[*][b]Personnage :[/b] ' + perso.nom];
  var lignesInv = Object.keys(gagnes).map(function (id) {
    onglet('Inventaires').appendRow([m.auteur, perso.nom, id, gagnes[id].q, 'Source sacrée', new Date(), 'Tirage']);
    return gagnes[id].o.nom + ' +' + gagnes[id].q;
  });
  if (lignesInv.length) { bilan.push('[*][b]Inventaire :[/b] ' + lignesInv.join(' · ')); }
  bilan.push('[*][b]Jetons :[/b] ' + avant + ' → ' + perso.jetons);
  visions.forEach(function (t) {
    onglet('Visions').appendRow([new Date(), m.auteur, perso.nom, t, '']);
  });
  var url = URL_FORUM + '/#';
  var extra = '[url=' + url + 'tirages-1740]⁂[/url][list]' + cartes.join('\n') + '[/list]\n';
  visions.forEach(function (t) {
    extra += '[url=' + url + 'vision-1740]⁂[/url][list][*]' + t + '\n[*]Noté au carnet des rêves de ' + perso.nom + '[/list]\n';
  });
  return {
    texte: phrase('Source', v, 'L\'eau se trouble, puis s\'éclaircit. Ce qu\'elle rend, elle le rend sans hâte.'),
    visionsTextes: visions,
    extra: extra,
    bilan: bilan,
    resultat: cartes.map(function (c) { return c.replace('[*]', ''); }).join(' · ')
  };
}

// ===== Passage du comptoir (déclencheur toutes les 5 minutes) =====
function comptoir() {
  var R = lireReglages();
  var sujets = [['apothicaire', parseInt(R.SUJET_APOTHICAIRE, 10)], ['source', parseInt(R.SUJET_SOURCE, 10)]]
    .filter(function (x) { return x[1] > 0; });
  var forumCarnets = parseInt(R.FORUM_CARNETS, 10) || 0;
  if (!sujets.length && !forumCarnets) { return; }
  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) {
    Logger.log('Le Veilleur est déjà occupé : le comptoir attendra le prochain tour.');
    return;
  }
  try {
    var jar = {};
    var pseudo = PropertiesService.getScriptProperties().getProperty('VEILLEUR_PSEUDO');
    var vus = dejaTraites();
    var cat = catalogueComptoir();
    var pause = nombre(R.PAUSE_SECONDES, 30) * 1000;
    var connecte = false;
    var faits = 0;
    sujets.forEach(function (s) {
      if (faits >= MAX_DEMANDES_PAR_PASSAGE) { return; }
      if (!connecte) { connecterVeilleur(jar); connecte = true; }
      var msgs = messagesSujet(s[1], jar, pseudo, 2);
      msgs.forEach(function (m) {
        if (faits >= MAX_DEMANDES_PAR_PASSAGE || !m.demande || m.demande.lieu !== (s[0] === 'apothicaire' ? 'achat' : 'source') || vus[String(m.id)]) { return; }
        vus[String(m.id)] = true;
        var perso = personnageDe(m.auteur);
        var journal = onglet('Comptoir');
        if (!perso) {
          journal.appendRow([new Date(), s[0], s[1], m.id, m.auteur, m.nom, m.demande.valeur, 'ignoré : pas de ligne dans Personnages']);
          return;
        }
        var r = s[0] === 'apothicaire' ? traiterAchat(m, perso, cat) : traiterSource(m, perso, cat, R);
        var url = URL_FORUM + '/#';
        var bb = r.texte + '\n\n' + (r.extra || '') + (r.bilan ? '[url=' + url + 'bilan-1740]⁂[/url][list]' + r.bilan.join('\n') + '[/list]' : '');
        journal.appendRow([new Date(), s[0], s[1], m.id, m.auteur, perso.nom, m.demande.valeur, r.resultat]);
        if (SIMULATION) {
          Logger.log('(simulation) ' + bb);
          return;
        }
        if (faits > 0) { Utilities.sleep(pause); }
        posterReponse(s[1], bb, jar);
        faits++;
        Logger.log(s[0] + ' · ' + perso.nom + ' · ' + r.resultat);
        // Les visions de la Source vont aussi dans le carnet du personnage
        (r.visionsTextes || []).forEach(function (t) {
          if (perso.carnet) {
            Utilities.sleep(pause);
            ajouterAuCarnet(perso.carnet, { type: 'Présage', moment: (R.SAISON || '') + ', à la source', titre: 'Une vision à la source', resume: t }, jar, pseudo);
          }
        });
      });
    });
    // Carnets : ouverture des nouveaux, puis offrandes
    if (forumCarnets) {
      if (!connecte) { connecterVeilleur(jar); connecte = true; }
      ouvrirCarnets(forumCarnets, jar, pseudo, R);
      faits += traiterCarnets(forumCarnets, jar, pseudo, R, vus, cat, MAX_DEMANDES_PAR_PASSAGE - faits, faits > 0 ? pause : 0);
      ecrireCarnetsEnAttente(jar, pseudo, R);
    }
  } finally {
    verrou.releaseLock();
  }
}

// Pour le formulaire : jetons, sensibilité et catalogue
function infoComptoir(membre) {
  var R = lireReglages();
  var perso = membre > 0 ? personnageDe(membre) : null;
  var cat = catalogueComptoir();
  var poids = poidsSource(perso, R);
  var total = poids.reduce(function (a, b) { return a + b; }, 0) || 1;
  return {
    ok: true,
    sujets: { apothicaire: parseInt(R.SUJET_APOTHICAIRE, 10) || 0, source: parseInt(R.SUJET_SOURCE, 10) || 0 },
    personnage: perso ? { nom: perso.nom, jetons: perso.jetons, sensible: perso.sensibilite > 0, chance: /chance/.test(perso.faveur) } : null,
    etageres: cat.filter(function (o) { return o.prix > 0; }).map(function (o) { return { id: o.id, nom: o.nom, icone: o.icone, prix: o.prix }; }),
    source: { tiragesMax: nombre(R.TIRAGES_MAX, 3), chances: poids.map(function (p) { return Math.round(p * 100 / total); }) }
  };
}

// =====================================================================
//  LE VEILLEUR — Étape 6 : les carnets et les offrandes
//  Chaque personnage a son carnet (un sujet dans le forum FORUM_CARNETS), ouvert
//  par le Veilleur quand la colonne Carnet de l'onglet Personnages est vide.
//  Le premier message tient la chronique : rêves, présages, offrandes (balises
//  .carnet, .carnet-ame, .songe), mise à jour par le Veilleur en le modifiant.
//  Une offrande est un message du joueur dans son carnet, avec la marque
//  #offrande-1740-CIBLE~IDOBJET (CIBLE = « pacte » ou le nom de l'esprit).
// =====================================================================

function preparerEtape6() {
  colonnes(onglet('Personnages'), ['Objets acceptés', 'Carnet'], true);
  colonnes(onglet('Foyers'), ['Objets acceptés'], true);
  ajouterReglage('FORUM_CARNETS', 49, 'Numéro du forum des carnets (le Veilleur y ouvre un sujet par personnage)');
  ajouterReglage('BAISSE_RANCUNE', 2, 'Rancune retirée par une offrande à un esprit de la demeure');
  ajouterReglage('BAISSE_EMPRISE', 1, 'Emprise retirée par une offrande à l\'entité du pacte');
  ajouterReglage('MESSAGES_PAR_PAGE', 25, 'Messages par page dans les sujets (pour les liens du carnet)');
  Logger.log('Étape 6 prête : colonnes Objets acceptés et Carnet, réglages des carnets.');
}

function decoderTextarea(s) {
  return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(parseInt(n, 10)); }).replace(/&amp;/g, '&');
}

// Ouvre un sujet. Renvoie son numéro, ou 0.
function creerSujet(idForum, titre, texte, jar) {
  var adresse = URL_FORUM + '/post?f=' + idForum + '&mode=newtopic';
  var page = UrlFetchApp.fetch(adresse, { headers: { Cookie: enteteCookie(jar) }, muteHttpExceptions: true });
  gererCookies(page, jar);
  var form = extraireFormulaire(page.getContentText(), 'message');
  if (!form) {
    Logger.log('Pas de formulaire de nouveau sujet dans le forum ' + idForum + ' : vérifie que le Veilleur peut y créer des sujets.');
    return 0;
  }
  var donnees = champsCache(form.html);
  var textes = champsTexte(form.html);
  Object.keys(textes).forEach(function (k) { donnees[k] = textes[k]; });
  donnees.subject = titre;
  donnees.message = texte;
  donnees.post = valeurBouton(form.html, 'post') || 'Envoyer';
  var rep = UrlFetchApp.fetch(resoudre(form.action, '/post'), {
    method: 'post', payload: donnees,
    headers: { Cookie: enteteCookie(jar), Referer: adresse },
    followRedirects: true, muteHttpExceptions: true
  });
  gererCookies(rep, jar);
  Utilities.sleep(1500);
  var cible = simplifier(titre);
  var trouve = lireSousForum(idForum, jar).filter(function (s) { return simplifier(s.titre) === cible; });
  return trouve.length ? Math.max.apply(null, trouve.map(function (s) { return s.id; })) : 0;
}

function texteChampProfil(html, nom) {
  var re = /<dl[^>]*class="vp-src-champ-1740"[^>]*>\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g;
  var m;
  while ((m = re.exec(html))) {
    if (simplifier(decoderEntites(texteBrut(m[1]))).indexOf(simplifier(nom)) === 0) {
      return decoderEntites(texteBrut(m[2].replace(/<select[\s\S]*?<\/select>/gi, ''))).trim();
    }
  }
  return '';
}

function premierMessageCarnet(nom, portrait, demeure, pacte, esprits) {
  var ame = ['Nom : ' + nom];
  if (portrait) { ame.push('Portrait : ' + portrait); }
  if (demeure) { ame.push('Demeure : ' + demeure); }
  if (pacte) { ame.push('Pacte : ' + pacte); }
  if (esprits) { ame.push('Esprits : ' + esprits); }
  return '<div class="page"><span class="coins-1740"></span><div class="bandeau"><span class="surtitre">Ce que la nuit a soufflé, et ce qu\'on lui a rendu</span>'
    + '<span class="grand-titre">Le carnet</span></div><div class="carnet"><div class="carnet-ame">' + ame.join('\n') + '</div></div></div>';
}

// Ouvre les carnets manquants (deux au plus par passage)
function ouvrirCarnets(idForum, jar, pseudo, R) {
  var f = onglet('Personnages');
  var v = f.getDataRange().getValues();
  var iC = indexTete(v[0], 'Carnet');
  if (iC === -1) { return; }
  var foyers = lignesDe('Foyers');
  var ouverts = 0;
  for (var i = 1; i < v.length && ouverts < 2; i++) {
    var membre = parseInt(v[i][0], 10);
    var nom = texte(v[i][1]);
    if (!(membre > 0) || !nom || texte(v[i][iC])) { continue; }
    var profil = lirePage('/u' + membre, jar);
    var portrait = (/class="vp-portrait-1740"[^>]*>\s*(?:<a[^>]*>\s*)?<img[^>]*src="([^"]+)"/.exec(profil) || [])[1] || '';
    var esprits = foyers.filter(function (l) { return parseInt(l[0], 10) === membre && texte(l[2]); }).map(function (l) { return texte(l[2]); }).join(', ');
    var texteMsg = premierMessageCarnet(nom, portrait, texteChampProfil(profil, 'Demeure'), oui(v[i][2]) ? texte(v[i][4]) : '', esprits);
    if (SIMULATION) { Logger.log('(simulation) carnet de ' + nom + ' : ' + texteMsg); continue; }
    var id = creerSujet(idForum, 'Carnet de ' + nom, texteMsg, jar);
    if (id) {
      f.getRange(i + 1, iC + 1).setValue(id);
      Logger.log('Carnet ouvert pour ' + nom + ' : sujet ' + id);
    }
    ouverts++;
    Utilities.sleep(nombre(R.PAUSE_SECONDES, 30) * 1000);
  }
}

// Ajoute une entrée en tête de la chronique du premier message. Renvoie true si c'est fait.
function ajouterAuCarnet(sujet, e, jar, pseudo) {
  var premier = messagesSujet(sujet, jar, pseudo).filter(function (m) { return m.veilleur; })[0];
  if (!premier) { Logger.log('Carnet ' + sujet + ' : premier message du Veilleur introuvable.'); return false; }
  var adresse = URL_FORUM + '/post?p=' + premier.id + '&mode=editpost';
  var page = UrlFetchApp.fetch(adresse, { headers: { Cookie: enteteCookie(jar) }, muteHttpExceptions: true });
  gererCookies(page, jar);
  var html = page.getContentText();
  var form = extraireFormulaire(html, 'message');
  var actuel = /<textarea[^>]*\sname="message"[^>]*>([\s\S]*?)<\/textarea>/i.exec(html);
  if (!form || !actuel) {
    var msg = (/<p[^>]*>([^<]{10,300})<\/p>/.exec(html) || [])[1] || '';
    Logger.log('Carnet ' + sujet + ' : modification du message ' + premier.id + ' impossible (code ' + page.getResponseCode()
      + ', formulaire ' + (form ? 'trouvé' : 'absent') + ', texte ' + (actuel ? 'trouvé' : 'absent') + ')' + (msg ? ' · ' + texteBrut(msg).trim() : ''));
    return false;
  }
  var texteActuel = decoderTextarea(actuel[1]);
  var lignes = ['Type : ' + e.type];
  if (e.moment) { lignes.push('Moment : ' + e.moment); }
  lignes.push('Titre : ' + e.titre);
  if (e.resume) { lignes.push('Résumé : ' + e.resume); }
  if (e.indice) { lignes.push('Indice : ' + e.indice); }
  if (e.lien) { lignes.push('Lien : ' + e.lien); }
  var bloc = '\n<div class="songe">' + lignes.join('\n') + '</div>';
  var m = /<div class="carnet-ame">[\s\S]*?<\/div>/i.exec(texteActuel);
  var nouveau = m ? texteActuel.slice(0, m.index + m[0].length) + bloc + texteActuel.slice(m.index + m[0].length) : texteActuel + bloc;
  // Le formulaire de modification renvoie aussi le titre du sujet
  var form2 = { html: form.html, action: form.action };
  var rep = envoyerFormulaire(form2, nouveau, adresse, jar);
  Utilities.sleep(1500);
  var verif = UrlFetchApp.fetch(adresse, { headers: { Cookie: enteteCookie(jar) }, muteHttpExceptions: true });
  gererCookies(verif, jar);
  var ok = decoderTextarea(verif.getContentText()).indexOf('Titre : ' + e.titre) !== -1;
  if (!ok) {
    var r = rep.getContentText();
    var raison = (/<div[^>]*class="[^"]*(?:message|panel)[^"]*"[^>]*>([\s\S]{0,600}?)<\/div>/i.exec(r) || [])[1] || '';
    Logger.log('Carnet ' + sujet + ' : la modification n\'a pas pris (code ' + rep.getResponseCode() + ')' + (raison ? ' · ' + texteBrut(raison).replace(/\s+/g, ' ').trim().slice(0, 300) : ''));
  } else {
    Logger.log('Carnet ' + sujet + ' : entrée ajoutée · ' + e.titre);
  }
  return ok;
}

// Test et rattrapage : remet dans son carnet la dernière offrande acceptée du journal Comptoir
function testerCarnet() {
  var R = lireReglages();
  var jar = {};
  var pseudo = PropertiesService.getScriptProperties().getProperty('VEILLEUR_PSEUDO');
  var lignes = lignesDe('Comptoir').filter(function (l) { return texte(l[1]) === 'offrande' && !/^(refusé|ignoré)/.test(texte(l[7])); });
  if (!lignes.length) { Logger.log('Aucune offrande acceptée dans l\'onglet Comptoir.'); return; }
  var l = lignes[lignes.length - 1];
  var res = texte(l[7]);
  var titre = res.split(', ')[0];
  var effet = res.slice(titre.length + 2);
  var entree = { type: 'Offrande', moment: R.SAISON || '', titre: titre,
    resume: (effet ? effet.charAt(0).toUpperCase() + effet.slice(1) + ' · ' : '') + 'Offrande de ' + (R.SAISON || '') + ' faite.' };
  Logger.log('Carnet ' + l[2] + ' : ajout de « ' + titre + ' »');
  connecterVeilleur(jar);
  ajouterAuCarnet(parseInt(l[2], 10), entree, jar, pseudo);
}

// Lien direct vers un message, sur la bonne page du sujet
function lienMessage(sujet, idMsg, jar, pseudo, R) {
  var msgs = messagesSujet(sujet, jar, pseudo);
  var k = msgs.map(function (m) { return m.id; }).indexOf(idMsg);
  var parPage = nombre(R.MESSAGES_PAR_PAGE, 25);
  var debut = k < 0 ? 0 : Math.floor(k / parPage) * parPage;
  return '/t' + sujet + (debut ? 'p' + debut : '') + '-#' + idMsg;
}

// Lit les carnets dont le dernier message n'est pas du Veilleur, et traite les offrandes
function traiterCarnets(idForum, jar, pseudo, R, vus, cat, place, pause) {
  if (place <= 0) { return 0; }
  var veilleur = simplifier(pseudo);
  var faits = 0;
  lireSousForum(idForum, jar).filter(function (s) { return simplifier(s.auteurDernier) !== veilleur; }).forEach(function (s) {
    if (faits >= place) { return; }
    messagesSujet(s.id, jar, pseudo, 1).forEach(function (m) {
      if (faits >= place || !m.demande || m.demande.lieu !== 'offrande' || vus[String(m.id)]) { return; }
      vus[String(m.id)] = true;
      var perso = personnageDe(m.auteur);
      var journal = onglet('Comptoir');
      if (!perso || perso.carnet !== s.id) {
        journal.appendRow([new Date(), 'offrande', s.id, m.id, m.auteur, m.nom, m.demande.valeur, 'ignoré : ce n\'est pas le carnet de ce personnage']);
        return;
      }
      var r = traiterOffrande(m, perso, cat, R);
      var url = URL_FORUM + '/#';
      var bb = r.texte + '\n\n[url=' + url + 'bilan-1740]⁂[/url][list]' + r.bilan.join('\n') + '[/list]';
      journal.appendRow([new Date(), 'offrande', s.id, m.id, m.auteur, perso.nom, m.demande.valeur, r.resultat]);
      if (SIMULATION) { Logger.log('(simulation) ' + bb); return; }
      if (pause || faits > 0) { Utilities.sleep(pause || nombre(R.PAUSE_SECONDES, 30) * 1000); }
      posterReponse(s.id, bb, jar);
      faits++;
      Logger.log('offrande · ' + perso.nom + ' · ' + r.resultat);
      if (r.entree) {
        var apres = messagesSujet(s.id, jar, pseudo);
        var rep = apres.filter(function (x) { return x.veilleur; }).pop();
        if (rep) { r.entree.lien = lienMessage(s.id, rep.id, jar, pseudo, R); }
        Utilities.sleep(nombre(R.PAUSE_SECONDES, 30) * 1000);   // le forum refuse deux envois trop rapprochés
        ajouterAuCarnet(s.id, r.entree, jar, pseudo);
      }
    });
  });
  return faits;
}

function traiterOffrande(m, perso, cat, R) {
  var brut = m.demande.valeur;
  try { brut = decodeURIComponent(brut); } catch (e) { /* déjà lisible */ }
  var parts = brut.split('~');
  var cible = parts[0] || '';
  var idObjet = parts.slice(1).join('~');
  var saison = R.SAISON || '';
  var o = null;
  cat.forEach(function (x) { if (x.id === idObjet) { o = x; } });
  var nomObjet = o ? o.nom : idObjet;
  var refus = function (raison) {
    return { texte: raison, bilan: ['[*][b]Personnage :[/b] ' + perso.nom, '[*][b]Offrande :[/b] non reçue'], resultat: 'refusé : ' + raison };
  };
  var ligneSheet, feuille, rang, iAcc, iEtat, iJauge, nomCible, jaugeNom, baisse;
  if (cible === 'pacte') {
    feuille = onglet('Personnages');
    var vp = feuille.getDataRange().getValues();
    iAcc = indexTete(vp[0], 'Objets acceptés');
    rang = perso.rang;
    ligneSheet = vp[rang - 1];
    if (!oui(ligneSheet[2])) { return refus('Seul·e le ou la gardien·ne fait l\'offrande du pacte.'); }
    iEtat = 8; iJauge = 7; nomCible = texte(ligneSheet[4]) || 'l\'entité'; jaugeNom = 'Emprise'; baisse = nombre(R.BAISSE_EMPRISE, 1);
  } else {
    feuille = onglet('Foyers');
    var vf = feuille.getDataRange().getValues();
    iAcc = indexTete(vf[0], 'Objets acceptés');
    for (var i = 1; i < vf.length; i++) {
      if (parseInt(vf[i][0], 10) === m.auteur && simplifier(vf[i][2]) === simplifier(cible)) { rang = i + 1; ligneSheet = vf[i]; break; }
    }
    if (!ligneSheet) { return refus('Cet esprit ne veille pas sur la demeure de ' + perso.nom + '.'); }
    iEtat = 6; iJauge = 5; nomCible = texte(ligneSheet[2]); jaugeNom = 'Rancune'; baisse = nombre(R.BAISSE_RANCUNE, 2);
  }
  var acceptes = idsAcceptes(iAcc !== -1 && texte(ligneSheet[iAcc]) ? ligneSheet[iAcc] : (cible === 'pacte' ? '' : ligneSheet[4]));
  if (acceptes.indexOf(idObjet) === -1) { return refus(nomCible + ' n\'accepte pas cet objet.'); }
  if (/^fait/i.test(texte(ligneSheet[iEtat]))) { return refus('L\'offrande de ' + saison + ' a déjà été faite.'); }
  var inv = inventairesParMembre()[m.auteur] || {};
  if (!(inv[idObjet] > 0)) { return refus(perso.nom + ' n\'a plus cet objet.'); }

  var avant = Math.max(0, Math.min(10, parseInt(ligneSheet[iJauge], 10) || 0));
  var apres = Math.max(0, avant - baisse);
  onglet('Inventaires').appendRow([m.auteur, perso.nom, idObjet, -1, 'Offrande', new Date(), 'Pour ' + nomCible]);
  feuille.getRange(rang, iEtat + 1).setValue('faite');
  feuille.getRange(rang, iJauge + 1).setValue(apres);

  var v = { creature: nomCible, personnage: perso.nom, objet: o ? nomDansTexte(o) : nomObjet };
  var t = lireTextes(cible === 'pacte' ? 'Offrande pacte' : 'Offrande esprit', nomCible, null);
  var reaction = t.length ? remplir(auHasard(t), v) : (nomCible + ' a reçu ' + v.objet + '. Quelque chose, dans la maison, se détend.');
  var effets = jaugeNom + ' ' + avant + ' → ' + apres + ' · Offrande de ' + saison + ' faite';
  return {
    texte: reaction,
    bilan: ['[*][b]Pour :[/b] ' + nomCible, '[*][b]Inventaire :[/b] ' + nomObjet + ' −1', '[*][b]Offrande :[/b] ' + (saison ? saison + ' · ' : '') + 'faite', '[*][b]' + jaugeNom + ' :[/b] ' + avant + ' sur 10 → ' + apres],
    resultat: nomObjet + ' pour ' + nomCible + ', ' + jaugeNom.toLowerCase() + ' ' + avant + ' → ' + apres,
    entree: { type: 'Offrande', moment: saison, titre: nomObjet + ' pour ' + nomCible, resume: effets + '. ' + reaction }
  };
}

// « Objets acceptés » : identifiants ou noms d'objets, séparés par des virgules ou « ou ».
// Sans cette colonne, l'Offrande convenue d'un esprit sert de liste.
function idsAcceptes(cellule) {
  var objets = lignesDe('Objets').filter(function (l) { return texte(l[0]); });
  var ids = [];
  String(cellule || '').split(/\s*(?:,|;|\bou\b)\s*/i).map(function (x) { return x.trim(); }).filter(String).forEach(function (mot) {
    var s = simplifier(mot);
    var l = objets.filter(function (o) { return texte(o[0]) === mot || simplifier(o[0]) === s || simplifier(o[1]) === s; })[0];
    // « de la bière versée aux racines » : on cherche le nom d'un objet dans la phrase
    if (!l) {
      l = objets.filter(function (o) {
        var n = simplifier(o[1]);
        return n && new RegExp('(^|[^a-z])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(s);
      }).sort(function (a, b) { return simplifier(b[1]).length - simplifier(a[1]).length; })[0];
    }
    // « pain » : un mot du nom ou de l'identifiant d'un objet (« Pain de seigle », « pain-seigle »)
    if (!l) {
      var mots = new RegExp('(^|[^a-z])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)');
      l = objets.filter(function (o) { return mots.test(simplifier(o[1])) || mots.test(simplifier(o[0])); })
        .sort(function (a, b) { return simplifier(a[1]).length - simplifier(b[1]).length; })[0];
    }
    if (l && ids.indexOf(texte(l[0])) === -1) { ids.push(texte(l[0])); }
  });
  return ids;
}

// =====================================================================
//  LE VEILLEUR — Étape 7 : l'almanach
//  Onglet Almanach : une ligne par saison (Saison, Année, Début = vraie date).
//  La fin d'une saison est le début de la suivante. `planifierAlmanach` programme
//  un seul passage, au début de la prochaine saison ; ce jour-là, `changementDeSaison`
//  punit les oublis, garde le bilan, distribue les jetons, remet les offrandes
//  à faire, ajuste le courroux, puis programme le passage suivant.
//  Filet de sécurité : le passage horaire vérifie la date (`verifierAlmanach`).
// =====================================================================

var COLONNES_ALMANACH = ['Saison', 'Année', 'Début', 'Fêtes et coutumes', 'Commencée', 'Rencontres', 'Courroux', 'Offrandes', 'Oubliées'];
var NOMS_SAISONS = { vinter: 'l\'hiver', var: 'le printemps', sommar: 'l\'été', host: 'l\'automne' };

function preparerAlmanach() {
  var f = onglet('Almanach', true);
  colonnes(f, COLONNES_ALMANACH, true);
  if (f.getLastRow() < 2) {
    f.getRange(2, 1, 4, 3).setValues([
      ['Vinter', 1740, new Date(2027, 0, 1)],
      ['Vår', 1741, new Date(2027, 3, 1)],
      ['Sommar', 1741, new Date(2027, 6, 1)],
      ['Höst', 1741, new Date(2027, 9, 1)]
    ]);
  }
  ajouterReglage('JETONS_SAISON', 3, 'Jetons ajoutés à chaque personnage au début d\'une saison');
  ajouterReglage('HAUSSE_EMPRISE_OUBLI', 2, 'Emprise ajoutée quand l\'offrande du pacte n\'a pas été faite de la saison');
  ajouterReglage('HAUSSE_RANCUNE_OUBLI', 3, 'Rancune ajoutée quand l\'offrande à un esprit n\'a pas été faite de la saison');
  ajouterReglage('RAPPEL_JOURS', 14, 'Jours avant la fin de la saison où le profil rappelle les offrandes à faire');
  onglet('Chronique', true);
  colonnes(onglet('Chronique'), ['Date', 'Type', 'Personnages', 'Note', 'Genre'], true);
  onglet('Carnets à écrire', true);
  colonnes(onglet('Carnets à écrire'), ['Date', 'Carnet', 'Type', 'Moment', 'Titre', 'Résumé', 'Indice', 'Écrit'], true);
  Logger.log('Almanach prêt : remplis les dates de l\'onglet Almanach (exemples à remplacer), puis lance planifierAlmanach.');
}

function dateDe(x) {
  if (!x) { return null; }
  if (Object.prototype.toString.call(x) === '[object Date]') { return isNaN(x.getTime()) ? null : x; }
  var s = String(x).trim();
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) { return new Date(+m[1], +m[2] - 1, +m[3]); }
  m = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/.exec(s);   // jour/mois/année
  if (m) { return new Date(+m[3], +m[2] - 1, +m[1]); }
  return null;
}

function jourIso(d) {
  return d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd') : '';
}

function lireAlmanach() {
  var f;
  try { f = onglet('Almanach'); } catch (e) { return []; }
  var v = f.getDataRange().getValues();
  if (v.length < 2) { return []; }
  var c = {};
  COLONNES_ALMANACH.forEach(function (n) { c[n] = indexTete(v[0], n); });
  var lire = function (l, n) { return c[n] === -1 ? '' : l[c[n]]; };
  return v.slice(1).map(function (l, i) {
    return {
      rang: i + 2,
      saison: texte(lire(l, 'Saison')),
      annee: texte(lire(l, 'Année')),
      debut: dateDe(lire(l, 'Début')),
      fetes: texte(lire(l, 'Fêtes et coutumes')),
      commencee: dateDe(lire(l, 'Commencée')),
      bilan: {
        rencontres: texte(lire(l, 'Rencontres')), courroux: texte(lire(l, 'Courroux')),
        offrandes: texte(lire(l, 'Offrandes')), oubliees: texte(lire(l, 'Oubliées'))
      }
    };
  }).filter(function (s) { return s.saison && s.debut; }).sort(function (a, b) { return a.debut - b.debut; });
}

// Index de la saison en cours (la dernière dont le début est passé), ou -1
function indexSaison(saisons, maintenant) {
  var k = -1;
  saisons.forEach(function (s, i) { if (s.debut.getTime() <= maintenant.getTime()) { k = i; } });
  return k;
}

// À lancer après avoir rempli ou changé les dates : marque la saison en cours comme
// commencée (sans rien punir ni distribuer) et programme le prochain changement.
function planifierAlmanach() {
  var saisons = lireAlmanach();
  if (!saisons.length) { Logger.log('Onglet Almanach vide : lance preparerAlmanach, puis remplis les dates.'); return; }
  var k = indexSaison(saisons, new Date());
  var f = onglet('Almanach');
  var c = colonnes(f, COLONNES_ALMANACH, true);
  if (k !== -1) {
    var s = saisons[k];
    if (!s.commencee) { f.getRange(s.rang, c['Commencée'] + 1).setValue(new Date()); }
    majReglage('SAISON', s.saison);
    majReglage('ANNEE', s.annee);
    Logger.log('Saison en cours : ' + s.saison + ' ' + s.annee + ', depuis le ' + jourIso(s.debut) + '.');
  } else {
    Logger.log('Aucune saison n\'a encore commencé.');
  }
  programmerProchaineSaison(saisons, k);
}

function programmerProchaineSaison(saisons, k) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'changementDeSaison') { ScriptApp.deleteTrigger(t); }
  });
  var suivante = saisons[k + 1];
  if (!suivante) { Logger.log('Pas de saison suivante dans l\'onglet Almanach : aucun passage programmé.'); return; }
  ScriptApp.newTrigger('changementDeSaison').timeBased().at(suivante.debut).create();
  Logger.log('Prochain changement : ' + suivante.saison + ' ' + suivante.annee + ', le ' + jourIso(suivante.debut) + '.');
}

function majReglage(cle, valeur) {
  var f = onglet('Réglages');
  var v = f.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim() === cle) { f.getRange(i + 1, 2).setValue(valeur); return; }
  }
  f.appendRow([cle, valeur, cle === 'ANNEE' ? 'Année de la saison en cours (tenue par l\'almanach)' : '']);
}

// Filet de sécurité, appelé par le passage horaire : une seule lecture de l'onglet
function verifierAlmanach() {
  var saisons = lireAlmanach();
  var k = indexSaison(saisons, new Date());
  if (k > 0 && !saisons[k].commencee && saisons[k - 1].commencee) {
    Logger.log('Almanach : le changement de saison n\'a pas eu lieu, le Veilleur le fait maintenant.');
    changerDeSaison(saisons, k);
  }
}

// Déclencheur programmé
function changementDeSaison() {
  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(60000)) { Logger.log('Le Veilleur est occupé : le passage horaire fera le changement.'); return; }
  try {
    var saisons = lireAlmanach();
    var k = indexSaison(saisons, new Date(Date.now() + 60 * 1000));   // une minute de marge
    if (k === -1 || saisons[k].commencee) { Logger.log('Rien à changer.'); programmerProchaineSaison(saisons, k); return; }
    changerDeSaison(saisons, k);
  } finally {
    verrou.releaseLock();
  }
}

function changerDeSaison(saisons, k) {
  var R = lireReglages();
  var nouvelle = saisons[k];
  var ancienne = k > 0 ? saisons[k - 1] : null;
  var nomAncienne = ancienne ? ancienne.saison : (R.SAISON || '');
  var f = onglet('Almanach');
  var c = colonnes(f, COLONNES_ALMANACH, true);
  // Marqué tout de suite : un second passage ne refera rien
  f.getRange(nouvelle.rang, c['Commencée'] + 1).setValue(new Date());

  var hEmprise = nombre(R.HAUSSE_EMPRISE_OUBLI, 2);
  var hRancune = nombre(R.HAUSSE_RANCUNE_OUBLI, 3);
  var jetons = nombre(R.JETONS_SAISON, 3);
  var oublis = [];
  var dues = 0, faites = 0;

  // Personnages : offrande du pacte, emprise, jetons
  var fp = onglet('Personnages');
  var vp = fp.getDataRange().getValues();
  var iCarnet = indexTete(vp[0], 'Carnet');
  var carnets = {};
  for (var i = 1; i < vp.length; i++) {
    var membre = parseInt(vp[i][0], 10);
    if (!(membre > 0)) { continue; }
    if (iCarnet !== -1) { carnets[membre] = parseInt(vp[i][iCarnet], 10) || 0; }
    var etat = texte(vp[i][8]);
    if (etat && oui(vp[i][2])) {
      dues++;
      if (/^fait/i.test(etat)) { faites++; }
      else {
        var avant = Math.max(0, Math.min(10, parseInt(vp[i][7], 10) || 0));
        vp[i][7] = Math.min(10, avant + hEmprise);
        oublis.push({ membre: membre, nom: texte(vp[i][1]), cible: texte(vp[i][4]) || 'l\'entité du pacte', pacte: true, avant: avant, apres: vp[i][7] });
      }
    }
    if (etat) { vp[i][8] = 'à faire'; }
    vp[i][9] = Math.max(0, parseInt(vp[i][9], 10) || 0) + jetons;
  }
  if (vp.length > 1) { fp.getRange(2, 8, vp.length - 1, 3).setValues(vp.slice(1).map(function (l) { return [l[7], l[8], l[9]]; })); }

  // Foyers : offrandes aux esprits, rancune
  var ff = onglet('Foyers');
  var vf = ff.getDataRange().getValues();
  for (var j = 1; j < vf.length; j++) {
    var etatF = texte(vf[j][6]);
    if (!etatF || !texte(vf[j][2])) { continue; }
    dues++;
    if (/^fait/i.test(etatF)) { faites++; }
    else {
      var av = Math.max(0, Math.min(10, parseInt(vf[j][5], 10) || 0));
      vf[j][5] = Math.min(10, av + hRancune);
      oublis.push({ membre: parseInt(vf[j][0], 10), nom: texte(vf[j][1]), cible: texte(vf[j][2]), pacte: false, avant: av, apres: vf[j][5] });
    }
    vf[j][6] = 'à faire';
  }
  if (vf.length > 1) { ff.getRange(2, 6, vf.length - 1, 2).setValues(vf.slice(1).map(function (l) { return [l[5], l[6]]; })); }

  // Courroux : la moitié des offrandes oubliées ou plus, il monte ; toutes faites, il baisse
  var fl = onglet('Lieux');
  var vl = fl.getDataRange().getValues();
  var niveauGeneral = function () {
    var n = 0, t = 0;
    for (var a = 1; a < vl.length; a++) {
      if (parseInt(vl[a][0], 10) > 0 && simplifier(vl[a][4]) !== 'non') { n++; t += Math.max(0, Math.min(5, parseInt(vl[a][3], 10) || 0)); }
    }
    return n ? Math.round(t / n * 2) : 0;
  };
  var courroxAvant = niveauGeneral();
  var pas = dues ? (oublis.length / dues >= 0.5 ? 1 : oublis.length === 0 ? -1 : 0) : 0;
  if (pas && vl.length > 1) {
    for (var b = 1; b < vl.length; b++) {
      if (parseInt(vl[b][0], 10) > 0) { vl[b][3] = Math.max(0, Math.min(5, (parseInt(vl[b][3], 10) || 0) + pas)); }
    }
    fl.getRange(2, 4, vl.length - 1, 1).setValues(vl.slice(1).map(function (l) { return [l[3]]; }));
  }
  var courrouxApres = niveauGeneral();

  // Bilan de la saison qui se termine
  if (ancienne) {
    var nbR = 0, nbS = 0;
    var debut = ancienne.debut.getTime(), fin = nouvelle.debut.getTime();
    lignesDe('Rencontres').forEach(function (l) {
      var d = dateDe(l[0]);
      if (!d || d.getTime() < debut || d.getTime() >= fin || simplifier(l[6]) === 'refuse') { return; }
      if (simplifier(l[5]) === 'rencontre') { nbR++; } else if (texte(l[5])) { nbS++; }
    });
    var noms = oublis.map(function (o) { return o.nom + ' envers ' + o.cible; });
    var valeurs = {};
    valeurs['Rencontres'] = nbR + (nbS ? ' · ' + nbS + ' signe' + (nbS > 1 ? 's' : '') : '');
    valeurs['Courroux'] = courroxAvant + ' sur 10 → ' + courrouxApres;
    valeurs['Offrandes'] = faites + ' faite' + (faites > 1 ? 's' : '') + ' sur ' + dues;
    valeurs['Oubliées'] = noms.join(' ; ');
    ['Rencontres', 'Courroux', 'Offrandes', 'Oubliées'].forEach(function (n) { f.getRange(ancienne.rang, c[n] + 1).setValue(valeurs[n] || ''); });
  }

  // Les oublis arrivent dans les carnets (écrits peu à peu par le comptoir)
  var file = onglet('Carnets à écrire', true);
  colonnes(file, ['Date', 'Carnet', 'Type', 'Moment', 'Titre', 'Résumé', 'Indice', 'Écrit'], true);
  oublis.forEach(function (o) {
    var carnet = carnets[o.membre];
    if (!carnet) { return; }
    var t = lireTextes(o.pacte ? 'Oubli pacte' : 'Oubli esprit', o.cible, null);
    var v = { creature: o.cible, personnage: o.nom, objet: '' };
    var recit = t.length ? remplir(auHasard(t), v) : (o.cible + ' a attendu toute la saison. Rien n\'est venu. Quelque chose, dans la maison, s\'en souvient.');
    file.appendRow([new Date(), carnet, 'Rêve', nomAncienne, o.cible + ' attendait son offrande',
      (o.pacte ? 'Emprise ' : 'Rancune ') + o.avant + ' → ' + o.apres + '. ' + recit,
      'L\'offrande de ' + nomAncienne + ' n\'a pas été faite.', '']);
  });

  majReglage('SAISON', nouvelle.saison);
  majReglage('ANNEE', nouvelle.annee);
  Logger.log('Nouvelle saison : ' + nouvelle.saison + ' ' + nouvelle.annee + ' · ' + oublis.length + ' oubli(s), ' + faites + ' offrande(s) faite(s) sur ' + dues + ', courroux ' + courroxAvant + ' → ' + courrouxApres + ', ' + jetons + ' jeton(s) chacun.');
  programmerProchaineSaison(saisons, k);
}

// Le comptoir écrit les entrées en attente (deux au plus par passage, à cause de la pause anti-flood)
function ecrireCarnetsEnAttente(jar, pseudo, R) {
  var f;
  try { f = onglet('Carnets à écrire'); } catch (e) { return; }
  var v = f.getDataRange().getValues();
  var c = {};
  ['Carnet', 'Type', 'Moment', 'Titre', 'Résumé', 'Indice', 'Écrit'].forEach(function (n) { c[n] = indexTete(v[0], n); });
  if (c['Écrit'] === -1) { return; }
  var faits = 0;
  for (var i = 1; i < v.length && faits < 2; i++) {
    if (texte(v[i][c['Écrit']]) || !(parseInt(v[i][c['Carnet']], 10) > 0)) { continue; }
    Utilities.sleep(nombre(R.PAUSE_SECONDES, 30) * 1000);
    var ok = ajouterAuCarnet(parseInt(v[i][c['Carnet']], 10), {
      type: texte(v[i][c['Type']]) || 'Rêve', moment: texte(v[i][c['Moment']]), titre: texte(v[i][c['Titre']]),
      resume: texte(v[i][c['Résumé']]), indice: c['Indice'] === -1 ? '' : texte(v[i][c['Indice']])
    }, jar, pseudo);
    f.getRange(i + 1, c['Écrit'] + 1).setValue(ok ? new Date() : 'échec');
    faits++;
  }
}

// /exec?action=almanach : saisons, créatures de la saison, bilan, fêtes
function infoAlmanach() {
  var R = lireReglages();
  var saisons = lireAlmanach();
  var k = indexSaison(saisons, new Date());
  var r = { ok: true, rappel: nombre(R.RAPPEL_JOURS, 14), debutSaison: {
    jetons: nombre(R.JETONS_SAISON, 3), emprise: nombre(R.HAUSSE_EMPRISE_OUBLI, 2), rancune: nombre(R.HAUSSE_RANCUNE_OUBLI, 3) } };
  if (k === -1) {
    r.saison = R.SAISON || ''; r.annee = R.ANNEE || '';
    r.fr = NOMS_SAISONS[simplifier(r.saison)] || '';
    r.saisons = []; r.rode = []; r.bilan = null; r.fetes = '';
    return r;
  }
  var s = saisons[k];
  r.saison = s.saison; r.annee = s.annee; r.fr = NOMS_SAISONS[simplifier(s.saison)] || '';
  r.debut = jourIso(s.debut);
  r.fin = saisons[k + 1] ? jourIso(saisons[k + 1].debut) : '';
  r.fetes = s.fetes;
  var de = Math.max(0, k - 1);
  var liste = saisons.slice(de, de + 4);
  r.saisons = liste.map(function (x) {
    var i = saisons.indexOf(x);
    return { saison: x.saison, annee: x.annee, fr: NOMS_SAISONS[simplifier(x.saison)] || '', debut: jourIso(x.debut),
      fin: saisons[i + 1] ? jourIso(saisons[i + 1].debut) : '', etat: i < k ? 'passee' : i === k ? 'actuelle' : 'avenir' };
  });
  var prec = k > 0 ? saisons[k - 1] : null;
  r.bilan = prec && (prec.bilan.rencontres || prec.bilan.offrandes) ? { saison: prec.saison, annee: prec.annee,
    rencontres: prec.bilan.rencontres, courroux: prec.bilan.courroux, offrandes: prec.bilan.offrandes,
    oubliees: prec.bilan.oubliees ? prec.bilan.oubliees.split(/\s*;\s*/) : [] } : null;
  r.precedente = prec ? prec.saison : '';
  // Chronique : décès, naissances, mariages, divorces, séparations, départs, arrivées de la saison passée
  r.evenements = [];
  if (prec) {
    try {
      var fc = onglet('Chronique');
      var vc = fc.getDataRange().getValues();
      var cc = {};
      ['Date', 'Type', 'Personnages', 'Note', 'Genre'].forEach(function (n) { cc[n] = indexTete(vc[0], n); });
      vc.slice(1).forEach(function (l) {
        var d = dateDe(l[cc['Date']]);
        if (!d || d.getTime() < prec.debut.getTime() || d.getTime() >= s.debut.getTime() || !texte(l[cc['Personnages']])) { return; }
        r.evenements.push({ date: jourIso(d), type: texte(l[cc['Type']]), personnages: texte(l[cc['Personnages']]),
          note: cc['Note'] === -1 ? '' : texte(l[cc['Note']]), genre: cc['Genre'] === -1 ? '' : texte(l[cc['Genre']]) });
      });
      r.evenements.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    } catch (err) { /* pas d'onglet Chronique */ }
  }
  // Créatures qu'on ne croise qu'en certaines saisons, dont celle-ci
  var lieux = {};
  lignesDe('Lieux').forEach(function (l) { lieux[parseInt(l[0], 10)] = texte(l[1]); });
  var parNom = {};
  var cle = simplifier(s.saison);
  lignesDe('Créatures').forEach(function (l) {
    var nom = texte(l[1]);
    var saisonsC = String(l[7] || '').split(/\s*[,;]\s*/).map(simplifier).filter(String);
    if (!nom || simplifier(l[3]) === 'non' || simplifier(l[4]) === 'quete' || saisonsC.indexOf(cle) === -1) { return; }
    var x = parNom[nom] = parNom[nom] || { nom: nom, lieux: [], moments: texte(l[6]) || texte(l[5]) };
    var lieu = lieux[parseInt(l[0], 10)];
    if (lieu && x.lieux.indexOf(lieu) === -1) { x.lieux.push(lieu); }
  });
  r.rode = Object.keys(parNom).map(function (n) { return parNom[n]; });
  return r;
}

// =====================================================================
//  LE VEILLEUR — Étape 8 : le registre des âmes
//  Le premier message du sujet SUJET_REGISTRE est réécrit à partir de l'onglet
//  Personnages (liste, pacte) et des profils (portrait, faceclaim, genre, âge…).
//  Les décès de la Chronique y figurent, et chaque nouveau décès reçoit un avis
//  posté dans le sujet. Une fois par jour (installerRegistre), ou à la main (majRegistre).
//  Le Veilleur doit pouvoir modifier ce premier message : il en est l'auteur,
//  ou il modère le forum du registre.
// =====================================================================

function preparerRegistre() {
  ajouterReglage('SUJET_REGISTRE', 25, 'Numéro du sujet du registre des âmes (premier message tenu par le Veilleur)');
  ajouterReglage('GROUPES_REGISTRE', '', 'Numéros des groupes de personnages validés, séparés par des virgules (vide : tous les groupes du forum)');
  ajouterReglage('HORS_REGISTRE', "L'Ancien, Le Veilleur", 'Comptes qui ne sont pas des personnages, séparés par des virgules : ils restent hors du registre');
  colonnes(onglet('Chronique', true), ['Date', 'Type', 'Personnages', 'Note', 'Genre', 'Annoncé'], true);
  Logger.log('Registre prêt. Lance majRegistre pour un premier essai, puis installerRegistre pour la mise à jour quotidienne.');
}

function installerRegistre() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'majRegistre') { ScriptApp.deleteTrigger(t); }
  });
  ScriptApp.newTrigger('majRegistre').timeBased().everyHours(6).create();
  Logger.log('Registre : mise à jour toutes les 6 heures.');
}

// « Höst 1740 » pour une vraie date, d'après l'onglet Almanach
function saisonDeDate(d) {
  var saisons = lireAlmanach();
  var k = d ? indexSaison(saisons, d) : -1;
  return k === -1 ? '' : saisons[k].saison + (saisons[k].annee ? ' ' + saisons[k].annee : '');
}

// Accorde « Marié·e », « Veuf·ve »… selon le genre du profil
function accorder(t, genre) {
  var g = simplifier(genre);
  var f = /^(femme|f|elle)/.test(g), h = /^(homme|h|il|m)/.test(g);
  if (!f && !h) { return t; }
  return String(t).replace(/Veuf·ve/gi, f ? 'Veuve' : 'Veuf').replace(/([A-Za-zÀ-ÿ])·e(s?)(?![A-Za-zÀ-ÿ])/g, function (m, a, s) { return a + (f ? 'e' : '') + s; });
}

function ameDe(ligne, R, iCarnet, protections, deces, jar) {
  var membre = parseInt(ligne[0], 10);
  var nom = texte(ligne[1]);
  var html = lirePage('/u' + membre, jar);
  var champ = function (n) { return texteChampProfil(html, n); };
  var portrait = (/class="vp-portrait-1740"[^>]*>\s*(?:<a[^>]*>\s*)?<img[^>]*src="([^"]+)"/.exec(html) || [])[1] || '';
  var genre = champ('Genre');
  var situation = accorder(champ('Situation'), genre);
  var conjoint = champ('Conjoint');
  var union = situation;
  if (situation && conjoint && !/c[eé]libat/i.test(situation)) {
    union += ((/veu[fv]|s[eé]par|divor/i.test(situation) ? ' de ' : ' à ') + conjoint)
      .replace(/ à Le /, ' au ').replace(/ à Les /, ' aux ').replace(/ de Le /, ' du ').replace(/ de Les /, ' des ');
  }
  var pacte = oui(ligne[2]) ? texte(ligne[4]) : (protections[membre] || '');
  var age = champ('Âge');
  var l = ['Nom : ' + nom];
  if (GROUPE_DU_MEMBRE[membre]) { l.push('Groupe : ' + GROUPE_DU_MEMBRE[membre]); }
  if (portrait) { l.push('Portrait : ' + portrait); }
  [['Faceclaim', champ('Faceclaim')], ['Genre', genre], ['Âge', age], ['Occupation', champ('Occupation')], ['Demeure', champ('Demeure')],
   ['Union', union], ['Enfants', champ('Enfant')], ['Pacte', pacte || 'Aucun'], ['Joué par', champ('Pseudo')]].forEach(function (c) {
    if (c[1]) { l.push(c[0] + ' : ' + String(c[1]).replace(/\s*\n\s*/g, ' ')); }
  });
  var d = deces[simplifier(nom)];
  if (d) { l.push('Décès : ' + d.saison); }
  return '<div class="ame">\n' + l.join('\n') + '\n</div>';
}

function majRegistre() {
  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(120000)) { Logger.log('Le Veilleur est occupé : le registre attendra.'); return; }
  try {
    var R = lireReglages();
    var sujet = parseInt(R.SUJET_REGISTRE, 10);
    if (!sujet) { Logger.log('Réglage SUJET_REGISTRE manquant : lance preparerRegistre.'); return; }
    var pseudo = PropertiesService.getScriptProperties().getProperty('VEILLEUR_PSEUDO');
    var jar = {};
    connecterVeilleur(jar);

    // Décès de la Chronique, par nom
    var deces = {}, aAnnoncer = [];
    var fc = onglet('Chronique', true);
    var vc = fc.getDataRange().getValues();
    var cc = {};
    ['Date', 'Type', 'Personnages', 'Note', 'Genre', 'Annoncé'].forEach(function (n) { cc[n] = indexTete(vc[0], n); });
    for (var i = 1; i < vc.length; i++) {
      if (!/^d[eé]c[eè]s/i.test(texte(vc[i][cc['Type']]))) { continue; }
      var d = dateDe(vc[i][cc['Date']]);
      var info = { saison: saisonDeDate(d) || (d ? jourIso(d) : ''), note: cc['Note'] === -1 ? '' : texte(vc[i][cc['Note']]), genre: cc['Genre'] === -1 ? '' : texte(vc[i][cc['Genre']]), rang: i + 1 };
      String(vc[i][cc['Personnages']] || '').split(/\s*(?:,|\bet\b)\s*/).filter(String).forEach(function (n) {
        deces[simplifier(n)] = info;
        if (cc['Annoncé'] !== -1 && !texte(vc[i][cc['Annoncé']])) { aAnnoncer.push({ nom: n.trim(), info: info }); }
      });
    }
    // Pacte des personnages protégés sans être gardien·ne
    var protections = {};
    lignesDe('Protections').forEach(function (l) { var m = parseInt(l[0], 10); if (m > 0 && !protections[m] && texte(l[3])) { protections[m] = texte(l[3]); } });

    var ames = [], occupations = {};
    var exclus = String(R.HORS_REGISTRE || "L'Ancien, Le Veilleur").split(',').map(function (n) { return simplifier(n); }).filter(String);
    exclus.push(simplifier(pseudo));
    // Les personnages validés sont les membres des groupes : les nouveaux sont ajoutés à l'onglet Personnages
    var valides = membresDesGroupes(R.GROUPES_REGISTRE, jar);
    var fp = onglet('Personnages');
    var lignes = lignesDe('Personnages');
    var connus = {};
    lignes.forEach(function (l) { var m = parseInt(l[0], 10); if (m > 0) { connus[m] = l; } });
    Object.keys(valides).forEach(function (m) {
      if (connus[m] || exclus.indexOf(simplifier(valides[m])) !== -1) { return; }
      fp.appendRow([parseInt(m, 10), valides[m]]);
      connus[m] = [parseInt(m, 10), valides[m]];
      lignes.push(connus[m]);
      Logger.log('Nouveau personnage ajouté à l\'onglet Personnages : ' + valides[m]);
    });
    var trouves = Object.keys(valides).length;
    lignes.forEach(function (l) {
      if (!(parseInt(l[0], 10) > 0) || !texte(l[1])) { return; }
      if (exclus.indexOf(simplifier(l[1])) !== -1) { return; }
      // Hors des groupes (pas encore validé·e, ou parti·e) : pas dans le registre
      if (trouves && !valides[parseInt(l[0], 10)]) { return; }
      if (valides[parseInt(l[0], 10)]) { l = l.slice(); l[1] = valides[parseInt(l[0], 10)]; }
      var a = ameDe(l, R, 0, protections, deces, jar);
      ames.push(a);
      occupations[simplifier(l[1])] = (/Occupation : ([^\n]*)/.exec(a) || [])[1] || '';
      Utilities.sleep(300);
    });
    var bloc = '<div class="registre">\n\n' + ames.join('\n\n') + '\n\n</div>';

    // Réécriture du premier message, seulement s'il a changé
    var premier = messagesSujet(sujet, jar, pseudo)[0];
    if (!premier) { Logger.log('Registre : sujet ' + sujet + ' introuvable.'); return; }
    var adresse = URL_FORUM + '/post?p=' + premier.id + '&mode=editpost';
    var page = UrlFetchApp.fetch(adresse, { headers: { Cookie: enteteCookie(jar) }, muteHttpExceptions: true });
    gererCookies(page, jar);
    var html = page.getContentText();
    var form = extraireFormulaire(html, 'message');
    var actuel = /<textarea[^>]*\sname="message"[^>]*>([\s\S]*?)<\/textarea>/i.exec(html);
    if (!form || !actuel) {
      Logger.log('Registre : le Veilleur ne peut pas modifier le premier message du sujet ' + sujet + '. Il doit en être l\'auteur ou modérer ce forum.');
      return;
    }
    var texteActuel = decoderTextarea(actuel[1]);
    var debut = texteActuel.indexOf('<div class="registre">');
    var nouveau;
    if (debut === -1) {
      // Premier passage (message temporaire) : le Veilleur pose toute la page.
      // Ensuite, seul le bloc du registre est réécrit : le bandeau et l'introduction peuvent être modifiés à la main.
      nouveau = '<div class="page">\n' +
        '<div class="bandeau">\n<div class="surtitre">Qui vit, qui s\'unit, qui a pactisé</div>\n<div class="grand-titre">Le registre des âmes</div>\n</div>\n\n' +
        '<div class="texte lettrine centre">Ici sont consignées les âmes de Skuggfors : qui y vit, qui s\'y unit, qui a pactisé, et qui s\'en est allé·e. Le Veilleur tient ce registre à jour.</div>\n\n' +
        bloc + '\n</div>';
    } else {
      // Seul le bloc du registre change : ce qui précède (bandeau, introduction) et ce qui suit restent
      var fin = finDeDiv(texteActuel, debut);
      nouveau = texteActuel.slice(0, debut) + bloc + texteActuel.slice(fin);
    }
    if (nouveau.replace(/\s+/g, ' ') !== texteActuel.replace(/\s+/g, ' ')) {
      envoyerFormulaire(form, nouveau, adresse, jar);
      Logger.log('Registre mis à jour : ' + ames.length + ' âme(s).');
    } else {
      Logger.log('Registre : rien de nouveau.');
    }

    // Avis de décès pour les décès pas encore annoncés
    aAnnoncer.forEach(function (x, n) {
      Utilities.sleep(nombre(R.PAUSE_SECONDES, 30) * 1000);
      var occ = occupations[simplifier(x.nom)];
      var verbe = accorder('s\'est éteint·e', x.info.genre);
      var msg = x.nom + (occ ? ', ' + occ.charAt(0).toLowerCase() + occ.slice(1) + ',' : '') + ' ' + verbe + (x.info.note ? ', ' + x.info.note : '') + '.';
      posterReponse(sujet, '<div class="avis-deces">' + msg + '|' + x.info.saison + '</div>', jar);
      fc.getRange(x.info.rang, cc['Annoncé'] + 1).setValue(new Date());
      Logger.log('Avis de décès : ' + x.nom);
    });
  } finally {
    verrou.releaseLock();
  }
}

// Position juste après la balise </div> qui ferme le <div> commençant à « debut »
function finDeDiv(t, debut) {
  var re = /<div\b[^>]*>|<\/div>/gi;
  re.lastIndex = debut;
  var prof = 0, m;
  while ((m = re.exec(t))) {
    prof += m[0].charAt(1) === '/' ? -1 : 1;
    if (prof === 0) { return re.lastIndex; }
  }
  return t.length;
}

// Groupe de chaque membre, rempli par membresDesGroupes : { numéro de membre : nom du groupe }
var GROUPE_DU_MEMBRE = {};

// Membres des groupes du forum : { numéro de membre : pseudo }
// groupes : « 3, 5 » pour ne lire que ces groupes ; vide pour tous ceux de la page /groups
function membresDesGroupes(groupes, jar) {
  // « 8 », « g8 » ou « /g8-mains-nues » : on garde le numéro
  var voulus = (String(groupes || '').match(/\d+/g) || []);
  // Les adresses complètes des groupes (/g8-mains-nues) viennent de la page /groups
  var chemins = {}, noms = {}, ids = [];
  var liste = lirePage('/groups', jar);
  var re = /<a[^>]*href=["'](?:https?:\/\/[^"'\/]+)?(\/g(\d+)-[^"'?#]*)["'][^>]*>([\s\S]*?)<\/a>/g, m;
  while ((m = re.exec(liste))) {
    if (!chemins[m[2]]) { chemins[m[2]] = m[1]; ids.push(m[2]); }
    var n = decoderEntites(texteBrut(m[3])).trim();
    if (n && !noms[m[2]]) { noms[m[2]] = n; }
  }
  // Nom d'un groupe : le texte de son lien, sinon son adresse (/g8-mains-nues → mains nues)
  var nomGroupe = function (id) { return noms[id] || String(chemins[id] || '').replace(/^\/g\d+-/, '').replace(/-/g, ' '); };
  if (voulus.length) { ids = voulus; }
  var membres = {};
  ids.forEach(function (id) {
    var aLire = [chemins[id] || ('/g' + id + '-')], lues = {};
    while (aLire.length && Object.keys(lues).length < 30) {
      var chemin = aLire.shift();
      if (lues[chemin]) { continue; }
      lues[chemin] = true;
      var html = lirePage(chemin, jar);
      var re = /<a[^>]*href=["'](?:https?:\/\/[^"'\/]+)?\/u(\d+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/g, m;
      while ((m = re.exec(html))) {
        var nom = decoderEntites(texteBrut(m[2])).trim();
        if (nom && !membres[m[1]]) { membres[m[1]] = nom; GROUPE_DU_MEMBRE[m[1]] = nomGroupe(id); }
      }
      // Pages suivantes de la liste du groupe
      var rp = new RegExp('href="(?:https?:\\/\\/[^"\\/]+)?(\\/g' + id + '(?:p\\d+)?-[^"]*?(?:start=\\d+)?)"', 'g');
      while ((m = rp.exec(html))) { var c = m[1].replace(/&amp;/g, '&'); if (!lues[c]) { aLire.push(c); } }
    }
  });
  return membres;
}

// Diagnostic : ce que le Veilleur voit des groupes (Exécuter, puis lire le journal)
function testerGroupes() {
  var R = lireReglages();
  var jar = {};
  connecterVeilleur(jar);
  var liste = lirePage('/groups', jar);
  Logger.log('/groups : ' + liste.length + ' caractères');
  var liens = liste.match(/href=["'][^"']*\/g\d+[^"']*["']/g) || [];
  Logger.log('Liens de groupes : ' + liens.join(' | '));
  var ids = String(R.GROUPES_REGISTRE || '').split(/[,\s]+/).filter(String);
  if (ids.length) {
    var chemin = (new RegExp('href=["\'](\\/g' + ids[0].replace(/\D/g, '') + '-[^"\'?#]*)').exec(liste) || [])[1] || '';
    var html = chemin ? lirePage(chemin, jar) : '';
    Logger.log(chemin + ' : ' + html.length + ' caractères');
    Logger.log('Liens de membres : ' + ((html.match(/href=["'][^"']*\/u\d+[^"']*["']/g) || []).join(' | ')));
  } else if (!liens.length) {
    var i = liste.search(/groupe|group/i);
    Logger.log('Extrait : ' + liste.slice(Math.max(0, i - 200), i + 800));
  }
  Logger.log('Résultat : ' + JSON.stringify(membresDesGroupes(R.GROUPES_REGISTRE, jar)));
}

// =====================================================================
//  LE VEILLEUR — Étape 9 : les rumeurs
//  Onglet Rumeurs : Date · Texte · Source · Visible dès · Jusqu'au · Active · Clé
//  - Rumeurs écrites à la main : Texte (et Active vide ou « oui ») suffit ; Visible dès et
//    Jusqu'au sont facultatifs (vides : tout de suite, et sans fin).
//  - Rumeurs soufflées par le Veilleur à chaque passage, à partir des rencontres conclues,
//    des signes postés et de la Chronique. Le texte vient de l'onglet Textes (types
//    « Rumeur rencontre », « Rumeur signe », « Rumeur décès », « Rumeur naissance »,
//    « Rumeur mariage », « Rumeur divorce », « Rumeur séparation », « Rumeur départ »,
//    « Rumeur arrivée ») avec {creature} et {lieu}. Jamais de nom de personnage.
//    Sans texte pour un événement, pas de rumeur.
//  Elles circulent RUMEUR_DELAI_HEURES après l'événement, pendant RUMEUR_JOURS jours.
// =====================================================================
var COLONNES_RUMEURS = ['Date', 'Texte', 'Source', 'Visible dès', 'Jusqu\'au', 'Active', 'Clé'];

function preparerRumeurs() {
  colonnes(onglet('Rumeurs', true), COLONNES_RUMEURS, true);
  ajouterReglage('RUMEUR_DELAI_HEURES', 6, 'Heures entre un événement et la rumeur qu\'il fait naître');
  ajouterReglage('RUMEUR_JOURS', 14, 'Jours pendant lesquels une rumeur soufflée par le Veilleur circule');
  ajouterReglage('RUMEURS_MAX', 8, 'Rumeurs montrées à l\'accueil au plus (les plus récentes)');
  ajouterReglage('RUMEURS_DEPUIS', jourIso(new Date()), 'Le Veilleur ne fait pas de rumeurs des événements plus anciens que cette date');
  Logger.log('Rumeurs prêtes. Écris les modèles dans l\'onglet Textes (types « Rumeur … »), puis lance souffler pour un essai.');
}

// {creature} et {lieu} dans une phrase : « Le lac » devient « le lac », et « de le lac » devient « du lac »
function remplirRumeur(t, v) {
  var enPhrase = function (n) { return String(n || '').replace(/^(?:(?:Le|La|Les)(?=\s)|L['’])/, function (a) { return a.toLowerCase(); }); };
  return String(t).replace(/\{(creature|lieu)\}/g, function (x, k) { return enPhrase(v[k]); })
    .replace(/(^|[\s(«])([Dd])e le /g, '$1$2u ').replace(/(^|[\s(«])([Dd])e les /g, '$1$2es ')
    .replace(/(^|[\s(«])à le /g, '$1au ').replace(/(^|[\s(«])à les /g, '$1aux ')
    .replace(/(^|[\s(«])À le /g, '$1Au ').replace(/(^|[\s(«])À les /g, '$1Aux ');
}

// Cherche les événements récents sans rumeur et en ajoute une pour chacun
function souffler() {
  var R = lireReglages();
  var feuille = onglet('Rumeurs', true);
  var col = colonnes(feuille, COLONNES_RUMEURS, true);
  var valeurs = feuille.getDataRange().getValues();
  var connues = {};
  for (var i = 1; i < valeurs.length; i++) { var k = texte(valeurs[i][col['Clé']]); if (k) { connues[k] = true; } }
  var depuis = dateDe(R.RUMEURS_DEPUIS) || new Date();
  var jours = nombre(R.RUMEUR_JOURS, 14);
  var limite = new Date(Date.now() - jours * 86400000);
  if (limite > depuis) { depuis = limite; }
  var evenements = [];

  // Rencontres conclues et signes postés
  try {
    var vr = onglet('Rencontres').getDataRange().getValues();
    var c = {};
    ['Date', 'ID sujet', 'ID sous-forum', 'Lieu', 'Créature', 'Type', 'Issue', 'Réaction'].forEach(function (n) { c[n] = indexTete(vr[0], n); });
    vr.slice(1).forEach(function (l) {
      var d = dateDe(l[c['Date']]);
      if (!d || d < depuis) { return; }
      var type = simplifier(l[c['Type']]);
      var issue = simplifier(l[c['Issue']]);
      if (/test|simulation/.test(issue)) { return; }
      var base = { creature: texte(l[c['Créature']]), lieu: { id: parseInt(l[c['ID sous-forum']], 10) || 0, nom: texte(l[c['Lieu']]) } };
      var cle = parseInt(l[c['ID sujet']], 10) + '-' + d.getTime();
      if (type === 'rencontre' && c['Réaction'] !== -1 && simplifier(l[c['Réaction']]) === 'conclue') {
        evenements.push({ cle: 'rencontre-' + cle, type: 'Rumeur rencontre', source: 'Rencontre', creature: base.creature, lieu: base.lieu });
      } else if (/^(apparition|presage)/.test(type) && /^poste/.test(issue)) {
        evenements.push({ cle: 'signe-' + cle, type: 'Rumeur signe', source: 'Signe', creature: base.creature, lieu: base.lieu });
      }
    });
  } catch (err) { Logger.log('Rumeurs, rencontres : ' + err); }

  // Chronique
  try {
    var vc = onglet('Chronique').getDataRange().getValues();
    var cc = {};
    ['Date', 'Type', 'Personnages'].forEach(function (n) { cc[n] = indexTete(vc[0], n); });
    vc.slice(1).forEach(function (l) {
      var d = dateDe(l[cc['Date']]);
      var t = texte(l[cc['Type']]);
      if (!d || d < depuis || !t || !texte(l[cc['Personnages']])) { return; }
      evenements.push({ cle: 'chronique-' + jourIso(d) + '-' + simplifier(t) + '-' + simplifier(l[cc['Personnages']]).replace(/\s+/g, ''),
        type: 'Rumeur ' + t.toLowerCase(), source: 'Chronique', creature: '', lieu: null });
    });
  } catch (err) { Logger.log('Rumeurs, chronique : ' + err); }

  var delai = nombre(R.RUMEUR_DELAI_HEURES, 6) * 3600000;
  var ajout = 0;
  evenements.forEach(function (ev) {
    if (connues[ev.cle]) { return; }
    var textes = lireTextes(ev.type, ev.creature, ev.lieu);
    if (!textes.length) { return; }   // pas de modèle : pas de rumeur (elle pourra naître si un modèle est ajouté)
    var des = new Date(Date.now() + delai);
    var fin = new Date(des.getTime() + jours * 86400000);
    var ligne = [];
    ligne[col['Date']] = new Date();
    ligne[col['Texte']] = remplirRumeur(auHasard(textes), { creature: ev.creature, lieu: ev.lieu ? ev.lieu.nom : '' });
    ligne[col['Source']] = ev.source;
    ligne[col['Visible dès']] = des;
    ligne[col['Jusqu\'au']] = fin;
    ligne[col['Active']] = 'oui';
    ligne[col['Clé']] = ev.cle;
    for (var j = 0; j < ligne.length; j++) { if (ligne[j] === undefined) { ligne[j] = ''; } }
    feuille.appendRow(ligne);
    connues[ev.cle] = true;
    ajout++;
  });
  if (ajout) { Logger.log('Rumeurs : ' + ajout + ' nouvelle(s), visibles dans ' + nombre(R.RUMEUR_DELAI_HEURES, 6) + ' h.'); }
}

// Rumeurs qui circulent maintenant (pour /exec?action=rumeurs)
function listeRumeurs() {
  var R = lireReglages();
  var f;
  try { f = onglet('Rumeurs'); } catch (e) { return { ok: true, rumeurs: [] }; }
  var v = f.getDataRange().getValues();
  if (v.length < 2) { return { ok: true, rumeurs: [] }; }
  var c = {};
  COLONNES_RUMEURS.forEach(function (n) { c[n] = indexTete(v[0], n); });
  var maintenant = new Date();
  var liste = [];
  v.slice(1).forEach(function (l, i) {
    var t = c['Texte'] === -1 ? '' : texte(l[c['Texte']]);
    if (!t) { return; }
    if (c['Active'] !== -1 && simplifier(l[c['Active']]) === 'non') { return; }
    var des = c['Visible dès'] === -1 ? null : dateDe(l[c['Visible dès']]);
    var fin = c['Jusqu\'au'] === -1 ? null : dateDe(l[c['Jusqu\'au']]);
    if (des && des > maintenant) { return; }
    if (fin && fin <= maintenant) { return; }
    var quand = des || (c['Date'] === -1 ? null : dateDe(l[c['Date']]));
    liste.push({ texte: t, quand: quand ? quand.getTime() : 0, rang: i });
  });
  liste.sort(function (a, b) { return (b.quand - a.quand) || (b.rang - a.rang); });
  return { ok: true, rumeurs: liste.slice(0, nombre(R.RUMEURS_MAX, 8)).map(function (x) { return x.texte; }) };
}
