// =====================================================================
//  LE VEILLEUR — service Apps Script de « Présages : la dernière offrande »
//  Étape 1 : feuille, connexion, publication de test, lecture du courroux
// =====================================================================

// ===== Réglages =====
var URL_FORUM = 'https://presages.forumactif.com';  // à ajuster si l'adresse change
var SUJET_TEST = 21;  // numéro d'un sujet de test où le Veilleur a le droit de répondre (ex. 12 pour /t12-...)

// ===== Préparation de la feuille (à exécuter une fois) =====
function preparer() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var lieux = ss.getSheetByName('Lieux') || ss.insertSheet('Lieux');
  if (lieux.getLastRow() === 0) {
    lieux.getRange(1, 1, 1, 5).setValues([['ID sous-forum', 'Nom', 'Forum parent', 'Courroux (0 à 5)', 'Actif']]);
    lieux.getRange(2, 1, 1, 5).setValues([[0, 'Lieu de test', 'Test', 1, 'oui']]);
  }

  var cre = ss.getSheetByName('Créatures') || ss.insertSheet('Créatures');
  if (cre.getLastRow() === 0) {
    cre.getRange(1, 1, 1, 4).setValues([['ID sous-forum', 'Créature', 'Poids', 'Actif']]);
  }

  var ren = ss.getSheetByName('Rencontres') || ss.insertSheet('Rencontres');
  if (ren.getLastRow() === 0) {
    ren.getRange(1, 1, 1, 9).setValues([[
      'Date', 'ID sujet', 'ID sous-forum', 'Lieu', 'Créature', 'Type', 'Issue', 'Courroux avant', 'Courroux après'
    ]]);
  }

  var reg = ss.getSheetByName('Réglages') || ss.insertSheet('Réglages');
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
  var feuille = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Lieux');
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
        niveau: Math.max(0, Math.min(5, parseInt(lignes[i][3], 10) || 0))
      });
    }
  }
  return lieux;
}

// Adresse /exec?action=courroux : renvoie les niveaux de tous les lieux actifs
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'courroux') {
    return reponse({ ok: true, lieux: lireLieux() });
  }
  return reponse({ ok: false, erreur: 'Action inconnue.' });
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
  return String(s).replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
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

var SIMULATION = true;  // true = le Veilleur décide mais NE POSTE PAS (tout est écrit dans le journal)

// ===== Préparation des nouveaux onglets (à exécuter une fois) =====
function preparerEtape2() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var txt = ss.getSheetByName('Textes') || ss.insertSheet('Textes');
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
  var f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Réglages');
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
  var lignes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Réglages').getDataRange().getValues();
  var r = {};
  for (var i = 1; i < lignes.length; i++) {
    var cle = String(lignes[i][0]).trim();
    if (cle) {
      r[cle] = lignes[i][1];
    }
  }
  return r;
}

function lireCreatures(idLieu) {
  var lignes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Créatures').getDataRange().getValues();
  var liste = [];
  for (var i = 1; i < lignes.length; i++) {
    var actif = String(lignes[i][3]).trim().toLowerCase() !== 'non';
    if (parseInt(lignes[i][0], 10) === idLieu && String(lignes[i][1]).trim() && actif) {
      liste.push({ nom: String(lignes[i][1]).trim(), poids: Math.max(1, Number(lignes[i][2]) || 1) });
    }
  }
  return liste;
}

function lireTextes(type, creature) {
  var lignes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Textes').getDataRange().getValues();
  var propres = [];
  var generaux = [];
  for (var i = 1; i < lignes.length; i++) {
    var actif = String(lignes[i][3]).trim().toLowerCase() !== 'non';
    if (!actif || String(lignes[i][0]).trim().toLowerCase() !== type) {
      continue;
    }
    var pour = String(lignes[i][1]).trim();
    var texte = String(lignes[i][2]).trim();
    if (!texte) {
      continue;
    }
    if (pour && creature && pour === creature) {
      propres.push(texte);
    } else if (!pour) {
      generaux.push(texte);
    }
  }
  // Un texte propre à la créature est toujours préféré à un texte général
  return propres.length ? propres : generaux;
}

// Historique des interventions publiées, lu une seule fois par passage : { idSujet: { nb, derniere } }
function lireHistorique() {
  var lignes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Rencontres').getDataRange().getValues();
  var h = {};
  for (var i = 1; i < lignes.length; i++) {
    var id = parseInt(lignes[i][1], 10);
    var issue = String(lignes[i][6]).trim().toLowerCase();
    if (!id || issue === 'refusé' || !(lignes[i][0] instanceof Date)) {
      continue;
    }
    if (!h[id]) {
      h[id] = { nb: 0, derniere: null };
    }
    h[id].nb++;
    if (!h[id].derniere || lignes[i][0] > h[id].derniere) {
      h[id].derniere = lignes[i][0];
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
    sujets.push({
      id: parseInt(t[1], 10),
      titre: decoderEntites(texteBrut(t[2])),
      etat: etatDepuisCouleur(t[2]),
      description: desc ? decoderEntites(texteBrut(desc[1])) : '',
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

// Décide si le Veilleur intervient dans un sujet, et comment.
// Renvoie toujours un objet : { type, creature, texte } s'il intervient, sinon { raison }.
function deciderIntervention(sujet, lieu, reglages, pseudoVeilleur, historique) {
  if (sujet.etat === 'ferme') {
    return { raison: 'sujet fermé' };
  }
  // Nombre maximum d'interventions spontanées par sujet (les suites d'une rencontre ne comptent pas ici)
  var deja = historique[sujet.id] || { nb: 0, derniere: null };
  var max = nombre(reglages.MAX_PAR_SUJET, 1);
  if (max > 0 && deja.nb >= max) {
    return { raison: 'déjà visité (' + deja.nb + ' intervention' + (deja.nb > 1 ? 's' : '') + ')' };
  }
  // Le dernier message est déjà le sien : il attend qu'on lui réponde
  if (sujet.auteurDernier && sujet.auteurDernier.indexOf(pseudoVeilleur) !== -1) {
    return { raison: 'dernier message du Veilleur' };
  }
  // Sujet actif seulement (date du dernier message : « Aujourd'hui », « Hier »…)
  var actifs = String(reglages.JOURS_ACTIVITE || 'Aujourd\'hui,Hier').split(',');
  var estActif = actifs.some(function (mot) { return mot.trim() && sujet.dateDernier.indexOf(mot.trim()) !== -1; });
  if (!estActif) {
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
  // Rencontre ou présage
  var type = 'présage';
  var creature = '';
  if (sujet.etat === 'ouvert' && Math.random() < nombre(reglages.PART_RENCONTRE, 0)) {
    var creatures = lireCreatures(lieu.id);
    if (creatures.length) {
      type = 'rencontre';
      creature = choisirPondere(creatures).nom;
    }
  }
  var textes = lireTextes(type, creature);
  if (!textes.length) {
    return { raison: 'aucun texte de type « ' + type + ' »' };
  }
  return {
    type: type,
    creature: creature,
    texte: auHasard(textes).replace(/\{creature\}/g, creature),
    chance: chance
  };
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
    var journal = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Rencontres');
    Logger.log('Réglages lus : ' + JSON.stringify(reglages));
    var jar = {};
    connecterVeilleur(jar);

    var pause = nombre(reglages.PAUSE_SECONDES, 30) * 1000;
    var historique = lireHistorique();
    var dejaPoste = false;

    lireLieux().forEach(function (lieu) {
      var sujets = lireSousForum(lieu.id, jar);
      Logger.log(lieu.nom + ' (courroux ' + lieu.niveau + ') : ' + sujets.length + ' sujet(s)');
      sujets.forEach(function (s) {
        var d = deciderIntervention(s, lieu, reglages, pseudo, historique);
        Logger.log('  · ' + s.id + ' « ' + s.titre + ' » [' + s.etat + ', ' + s.dateDernier + ', ' +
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
          ok ? 'posté' : 'refusé', lieu.niveau, lieu.niveau
        ]);
      });
    });
  } finally {
    verrou.releaseLock();
  }
}