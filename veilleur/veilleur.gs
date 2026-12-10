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
  return reponse({ ok: false, erreur: 'Action inconnue.' });
}

// ===== Profil d'un membre : pacte, protections, esprits, inventaire, jetons =====
// Onglets : Personnages, Protections, Foyers, Inventaires, Objets (voir README).
function lignesDe(nomOnglet) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var f = null;
  try { f = onglet(nomOnglet); } catch (err) { return []; }   // onglet absent : rien
  var v = f.getDataRange().getValues();
  return v.slice(1);
}

function texte(c) {
  return String(c === undefined || c === null ? '' : c).trim();
}

function lireProfil(membre) {
  var de = function (l) { return parseInt(l[0], 10) === membre; };
  var r = { ok: true, membre: membre, saison: lireReglages().SAISON || '' };

  var perso = lignesDe('Personnages').filter(de)[0];
  if (perso) {
    r.personnage = {
      gardien: oui(perso[2]),
      groupe: texte(perso[3]),
      entite: texte(perso[4]),
      faveur: texte(perso[5]),
      objet: texte(perso[6]),
      emprise: Math.max(0, Math.min(10, parseInt(perso[7], 10) || 0)),
      offrande: texte(perso[8]),
      jetons: Math.max(0, parseInt(perso[9], 10) || 0)
    };
  }

  r.protections = lignesDe('Protections').filter(de).map(function (l) {
    return { groupe: texte(l[2]), entite: texte(l[3]), faveur: texte(l[4]), objet: texte(l[5]), gardien: texte(l[6]) };
  }).filter(function (x) { return x.groupe || x.objet; });

  r.esprits = lignesDe('Foyers').filter(de).map(function (l) {
    return {
      esprit: texte(l[2]), role: texte(l[3]), offrandeConvenue: texte(l[4]),
      rancune: Math.max(0, Math.min(10, parseInt(l[5], 10) || 0)), offrande: texte(l[6])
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
    var historique = lireHistorique();
    var dejaPoste = false;

    lireLieux().forEach(function (lieu) {
      var sujets = lireSousForum(lieu.id, jar);
      lieu.creatures = lireCreatures(lieu.id);
      Logger.log(lieu.nom + ' (courroux ' + lieu.niveau + (lieu.special ? ', ' + lieu.special : '') + ') : ' +
        sujets.length + ' sujet(s)');
      sujets.forEach(function (s) {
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
        posterReponse(s.id, d.texte, jar);
        dejaPoste = true;
        var ok = verifierPublication(lieu.id, s.id, pseudo, jar);
        Logger.log('    ' + (ok ? 'publié' : 'REFUSÉ par le forum (rien n\'a été inscrit comme publié)'));
        journal.appendRow([
          new Date(), s.id, lieu.id, lieu.nom, d.creature, d.type,
          ok ? 'posté' : 'refusé', lieu.niveau, lieu.niveau, d.protecteur || '', s.moment || '', s.titre
        ]);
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
