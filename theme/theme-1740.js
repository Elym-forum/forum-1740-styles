/* ==========================================================================
   FORUM 1740 \u2014 SCRIPT DU THÈME (© Elym)
   Thèmes, musique, barre d'outils, accueil et mise en forme de l'index.
   Les réglages modifiables sont dans window.CONFIG_1740 (overall_header).
   ========================================================================== */
(function () {
	'use strict';

	var CONFIG = window.CONFIG_1740 || {};
	var THEMES = ['mousse', 'rouille', 'ocre'];
	var CLE_THEME = 'theme1740';
	var CLE_MODE = 'mode1740';   // « clair » ou « sombre » (défaut)

	function $(sel, ctx) { return (ctx || document).querySelector(sel); }
	function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
	/* ------------------------------------------------------------------
	   0. Réglages lus dans <div id="reglages-1740"> (overall_header).
	      Forumactif abîme les objets JavaScript dans les templates :
	      les réglages sont donc écrits en attributs HTML.
	   ------------------------------------------------------------------ */
	function lireReglages() {
		var el = document.getElementById('reglages-1740');
		if (!el) { return; }
		function attr(nom) { var v = el.getAttribute(nom); return v === null ? undefined : v; }
		if (attr('data-theme-defaut')) { CONFIG.themeParDefaut = attr('data-theme-defaut'); }
		if (attr('data-musique') !== undefined) { CONFIG.musique = attr('data-musique'); }
		if (attr('data-volume')) { CONFIG.volumeMusique = parseFloat(attr('data-volume')); }
		if (attr('data-ambiance')) { CONFIG.ambiance = attr('data-ambiance'); }
		if (attr('data-corbeaux')) { CONFIG.corbeaux = attr('data-corbeaux').split(',').map(function (u) { return u.trim(); }).filter(Boolean); }
		if (attr('data-duree-rumeur')) { CONFIG.dureeRumeur = parseFloat(attr('data-duree-rumeur')); }
		if (attr('data-nb-ecrits')) { CONFIG.nbDerniersEcrits = parseInt(attr('data-nb-ecrits'), 10); }
		if (attr('data-vignette-defaut')) { CONFIG.vignetteParDefaut = attr('data-vignette-defaut'); }
		if (attr('data-veilleur')) { CONFIG.urlVeilleur = attr('data-veilleur'); }

		var chapitres = Array.prototype.slice.call(el.querySelectorAll('[data-chapitre]'));
		if (chapitres.length) {
			chapitres.sort(function (a, b) { return (parseInt(a.getAttribute('data-chapitre'), 10) || 0) - (parseInt(b.getAttribute('data-chapitre'), 10) || 0); });
			CONFIG.chapitres = chapitres.map(function (c) {
				var r = { gabarit: c.getAttribute('data-gabarit') || 'terres', surtitre: c.getAttribute('data-surtitre') || '' };
				if (c.hasAttribute('data-bandeau')) { r.bandeau = c.getAttribute('data-bandeau'); }
				var tuiles = Array.prototype.slice.call(c.querySelectorAll('[data-tuile]'));
				if (tuiles.length) {
					r.tuiles = tuiles.map(function (t) { return { titre: t.textContent.trim(), lien: t.getAttribute('href') || '#' }; });
				}
				if (c.hasAttribute('data-panneau-titre') || c.hasAttribute('data-panneau-sous') || c.hasAttribute('data-panneau-lien')) {
					r.panneau = {
						titre: c.getAttribute('data-panneau-titre') || '',
						sous: c.getAttribute('data-panneau-sous') || '',
						lien: c.getAttribute('data-panneau-lien') || '',
						image: c.getAttribute('data-panneau-image') || ''
					};
				}
				return r;
			});
		}

		CONFIG.vignettes = CONFIG.vignettes || {};
		Array.prototype.forEach.call(el.querySelectorAll('[data-forum][data-image]'), function (v) {
			CONFIG.vignettes[v.getAttribute('data-forum')] = v.getAttribute('data-image');
		});
	}

	function lireStockage(cle) { try { return window.localStorage.getItem(cle); } catch (e) { return null; } }
	function ecrireStockage(cle, val) { try { window.localStorage.setItem(cle, val); } catch (e) { /* stockage indisponible */ } }

	/* ------------------------------------------------------------------
	   1. Thèmes
	   ------------------------------------------------------------------ */
	function appliquerTheme(nom) {
		if (THEMES.indexOf(nom) === -1) { nom = CONFIG.themeParDefaut || 'mousse'; }
		document.documentElement.setAttribute('data-theme', nom);
		$$('[data-choix-theme]').forEach(function (b) {
			b.setAttribute('aria-pressed', b.getAttribute('data-choix-theme') === nom ? 'true' : 'false');
		});
	}

	function initThemes() {
		appliquerTheme(lireStockage(CLE_THEME));
		$$('[data-choix-theme]').forEach(function (b) {
			b.addEventListener('click', function () {
				var nom = b.getAttribute('data-choix-theme');
				ecrireStockage(CLE_THEME, nom);
				appliquerTheme(nom);
			});
		});
	}

	/* ------------------------------------------------------------------
	   1 bis. Mode clair / sombre
	   Posé sur <html data-mode="clair"> ; le choix est gardé dans le navigateur.
	   Boutons : « clair / sombre » de l'en-tête (.mode-1740), et un outil de la barre
	   s'il porte data-outil="mode". Pour éviter un éclair sombre au chargement,
	   la même lecture est faite dans le script d'en-tête (overall_header).
	   ------------------------------------------------------------------ */
	var ICONE_LUNE_1740 = '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path>';
	var ICONE_SOLEIL_1740 = '<circle cx="12" cy="12" r="4"></circle><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"></path>';
	function appliquerMode(mode) {
		var clair = mode === 'clair';
		if (clair) { document.documentElement.setAttribute('data-mode', 'clair'); }
		else { document.documentElement.removeAttribute('data-mode'); }
		// Bouton de l'en-tête (à côté de la pastille du thème) : il dit le mode où l'on passera
		$$('.mode-1740').forEach(function (b) {
			b.textContent = clair ? 'sombre' : 'clair';
			b.setAttribute('aria-pressed', clair ? 'true' : 'false');
			b.setAttribute('aria-label', clair ? 'Passer au mode sombre' : 'Passer au mode clair');
		});
		$$('[data-outil="mode"]').forEach(function (b) {
			var nom = clair ? 'Mode sombre' : 'Mode clair';
			b.setAttribute('aria-pressed', clair ? 'true' : 'false');
			b.setAttribute('aria-label', nom);
			b.title = '';
			var et = $('.etiquette', b);
			if (et) { et.textContent = nom; }
			var svg = $('svg', b);
			// Le bouton montre le mode où l'on passera : la lune en clair, le soleil en sombre
			if (svg) { svg.innerHTML = clair ? ICONE_LUNE_1740 : ICONE_SOLEIL_1740; }
		});
	}
	function initMode() {
		appliquerMode(lireStockage(CLE_MODE));
		$$('.mode-1740, [data-outil="mode"]').forEach(function (b) {
			b.addEventListener('click', function (e) {
				e.preventDefault();
				var mode = document.documentElement.getAttribute('data-mode') === 'clair' ? 'sombre' : 'clair';
				ecrireStockage(CLE_MODE, mode);
				appliquerMode(mode);
			});
		});
	}

	/* ------------------------------------------------------------------
	   2. Membre connecté ou invité
	   ------------------------------------------------------------------ */
	function initMembre() {
		var u = window._userdata || {};
		var connecte = String(u.session_logged_in) === '1';
		var html = document.documentElement;
		html.classList.add(connecte ? 'est-connecte' : 'est-invite');

		if (connecte) {
			$$('.nom-membre-1740').forEach(function (el) { el.textContent = u.username || ''; });
			$$('.lien-profil-membre-1740').forEach(function (el) { if (u.user_id) { el.href = '/u' + u.user_id; } });

			// Avatar dans la barre d'outils
			var zone = $('#barre-1740 .barre-avatar');
			if (zone && u.avatar) {
				var tmp = document.createElement('div');
				tmp.innerHTML = u.avatar;
				var img = tmp.querySelector('img');
				if (img) { zone.innerHTML = ''; img.alt = ''; zone.appendChild(img); }
			}

		}

		// Lien de déconnexion : repris de la navigation native (il contient un jeton de sécurité)
		var deconnexion = $('#modernbb-nav-menu a[href*="logout"]');
		$$('.lien-deconnexion-1740').forEach(function (el) {
			if (deconnexion) { el.href = deconnexion.href; } else { el.style.display = 'none'; }
		});

		if (connecte) { initCompteurs(); initPanneauAvis(); }
		initPanneauComptes();   // aussi pour les visiteurs : les comptes gardés dans ce navigateur
		if (connecte) { initJournal1740(); }
	}

	/* ------------------------------------------------------------------
	   2 bis. Compteurs des sceaux (lettres et avis)
	   Forumactif affiche ces nombres dans son propre code :
	   - messages privés non lus : <span class="toread-message">1 message non lu</span>
	     (ou l'image #i_icon_mini_new_message, dont le texte alternatif est identique)
	   - notifications non lues : <span id="notif_unread">(2)</span> dans sa barre d'outils
	   On les lit, puis on les surveille : la barre se met à jour seule.
	   ------------------------------------------------------------------ */
	function lireNombre(texte) {
		var m = String(texte || '').match(/\d+/);
		return m ? parseInt(m[0], 10) : 0;
	}

	function majSceau(nom, n) {
		var sceau = $('#barre-1740 [data-compteur="' + nom + '"]');
		if (!sceau) { return; }
		var texte = n > 0 ? (n > 99 ? '99+' : String(n)) : '';
		if (sceau.textContent === texte) { return; } // rien à changer : on ne touche pas à la page
		if (n > 0) {
			sceau.textContent = n > 99 ? '99+' : String(n);
			sceau.removeAttribute('data-vide');
		} else {
			sceau.textContent = '';
			sceau.setAttribute('data-vide', '');
		}
	}

	function initCompteurs() {
		var avisAvant = null;
		var lettresDistantes = null; // nombre relu sur le serveur après un nouvel avis
		function compter() {
			var lettres = $('.toread-message');
			var icone = document.getElementById('i_icon_mini_new_message');
			var nbLettres = lireNombre(lettres ? lettres.textContent : (icone ? icone.getAttribute('alt') : ''));
			if (lettresDistantes !== null && lettresDistantes > nbLettres) { nbLettres = lettresDistantes; }
			majSceau('lettres', nbLettres);
			var avis = document.getElementById('notif_unread');
			var nbAvis = lireNombre(avis ? avis.textContent : '');
			majSceau('avis', nbAvis);
			// Un avis vient d'arriver en direct : c'est peut-être une lettre. Forumactif ne met pas
			// à jour le compteur des messages privés sans recharger la page : on va le relire.
			if (avisAvant !== null && nbAvis > avisAvant) { relireLettres(); }
			avisAvant = nbAvis;
		}
		function relireLettres() {
			if (!window.fetch || !window.DOMParser) { return; }
			fetch('/privmsg?folder=inbox', { credentials: 'same-origin' })
				.then(function (r) { return r.text(); })
				.then(function (html) {
					var doc = new DOMParser().parseFromString(html, 'text/html');
					var ic = doc.getElementById('i_icon_mini_new_message');
					var tr = doc.querySelector('.toread-message');
					var n = lireNombre(tr ? tr.textContent : (ic ? ic.getAttribute('alt') : ''));
					// Repli : on compte les lettres non lues de la boîte de réception
					if (!n) {
						n = Array.prototype.filter.call(doc.querySelectorAll('.lettre-1740'), function (li) {
							return /new|unread|non_?lu/i.test(li.getAttribute('data-icone') || '') || li.querySelector('.lettre-infos-1740 strong');
						}).length;
					}
					lettresDistantes = n;
					compter();
				})
				.catch(function () {});
		}
		compter();

		// La barre Forumactif peut arriver après la page, et ses nombres changent en direct
		var prevu = false;
		new MutationObserver(function (changements) {
			if (prevu) { return; }
			// Les changements du thème lui-même (barre, panneau) ne comptent pas
			var utiles = changements.some(function (c) {
				var el = c.target.nodeType === 1 ? c.target : c.target.parentElement;
				return el && !el.closest('#barre-1740, .panneau-1740');
			});
			if (!utiles) { return; }
			prevu = true;
			window.setTimeout(function () { prevu = false; compter(); }, 400);
		}).observe(document.body, { childList: true, subtree: true, characterData: true });
	}

	/* ------------------------------------------------------------------
	   Panneaux de la barre d'outils : outils communs
	   - un seul panneau ouvert à la fois
	   - placés à droite de la barre (ou au-dessus d'elle sur petit écran)
	   ------------------------------------------------------------------ */
	var fermeturesPanneaux = [];

	function fermerAutresPanneaux(sauf) {
		fermeturesPanneaux.forEach(function (f) { if (f !== sauf) { f(); } });
	}

	var ECART_PANNEAU = 20; // distance entre le bord de la barre et la boîte (px)
	function placerPanneau(panneau, bouton) {
		panneau.style.left = '';
		panneau.style.top = '';
		panneau.style.bottom = '';
		if (window.innerWidth <= 1100) { return; } // petits écrans : position gérée par le CSS
		var r = bouton.getBoundingClientRect();
		var barre = document.getElementById('barre-1740');
		var droite = barre ? barre.getBoundingClientRect().right : r.right;
		// + 4 px : le double filet de la boîte (outline) dépasse de 4 px vers l'extérieur
		panneau.style.left = (droite + ECART_PANNEAU + 4) + 'px';
		// La boîte s'aligne sur le haut du bouton. Si elle dépasserait en bas de l'écran,
		// on l'accroche plutôt par le bas du bouton : elle grandit alors vers le haut.
		if (r.top - 10 + panneau.offsetHeight > window.innerHeight - 12) {
			panneau.style.top = 'auto';
			panneau.style.bottom = Math.max(12, window.innerHeight - r.bottom - 10) + 'px';
		} else {
			panneau.style.top = Math.max(12, r.top - 10) + 'px';
		}
	}

	/* ------------------------------------------------------------------
	   2 ter. Panneau des avis
	   La barre Forumactif est masquée par le CSS, mais reste dans la page :
	   c'est elle qui reçoit les notifications (#notif_list) et les marque lues.
	   Le panneau du thème en affiche une copie à côté de la barre d'outils.
	   ------------------------------------------------------------------ */
	function initPanneauAvis() {
		var bouton = $('#barre-1740 [data-outil="avis"]');
		if (!bouton) { return; }

		var panneau = document.createElement('div');
		panneau.id = 'panneau-avis-1740';
		panneau.className = 'panneau-1740';
		panneau.setAttribute('role', 'dialog');
		panneau.setAttribute('aria-label', 'Avis');
		panneau.hidden = true;
		panneau.innerHTML =
			'<div class="pa-tete">' +
				'<span class="pa-titre">Avis</span>' +
				'<a class="pa-tout" href="/profile?mode=editprofile&amp;page_profil=notifications">tout voir</a>' +
				'<button type="button" class="pa-fermer" aria-label="Fermer">\u00D7</button>' +
			'</div>' +
			'<ul class="pa-liste"></ul>' +
			'<div class="pa-pied" hidden>' +
				'<button type="button" class="pa-lien" data-action="lus">Tout marquer comme lu</button>' +
				'<button type="button" class="pa-lien" data-action="vider">Tout supprimer</button>' +
			'</div>';
		document.body.appendChild(panneau);
		var liste = $('.pa-liste', panneau);
		var pied = $('.pa-pied', panneau);
		var nonLus = {};

		// Suppression d'un avis comme le fait Forumactif (requête DELETE sur /notif),
		// à partir de sa fiche dans la mémoire de la barre Forumactif
		function supprimerAvis(liId) {
			var cle = String(liId).replace(/^n/, '');
			var store = (window.FA && FA.Notification && FA.Notification.getStore) ? FA.Notification.getStore() : null;
			var fiche = store ? store[cle] : null;
			if (!fiche || !fiche.text || !window.jQuery) { return Promise.resolve(false); }
			return new Promise(function (ok) {
				jQuery.ajax({
					url: '/notif',
					type: 'DELETE',
					data: { id: fiche.text.id, channel: fiche.channel },
					dataType: 'json',
					success: function () {
						try { delete store[cle]; } catch (e) { /* rien */ }
						var li = document.getElementById(liId);
						if (li && li.parentNode) { li.parentNode.removeChild(li); }
						ok(true);
					},
					error: function () { ok(false); }
				});
			});
		}

		// Tout marquer comme lu : plus aucun avis en surbrillance
		$('[data-action="lus"]', pied).addEventListener('click', function () {
			try { if (window.FA && FA.Notification && FA.Notification.markAsRead) { FA.Notification.markAsRead(); } } catch (e) { /* rien */ }
			nonLus = {};
			rendre();
		});
		// Tout supprimer : un premier clic demande confirmation, le second supprime
		// (chaque avis est retiré par Forumactif, l'un après l'autre)
		var vider = $('[data-action="vider"]', pied);
		var attente = null;
		vider.addEventListener('click', function () {
			if (!vider.classList.contains('a-confirmer')) {
				vider.classList.add('a-confirmer');
				vider.textContent = 'Confirmer la suppression';
				attente = window.setTimeout(function () { vider.classList.remove('a-confirmer'); vider.textContent = 'Tout supprimer'; }, 4000);
				return;
			}
			window.clearTimeout(attente);
			vider.classList.remove('a-confirmer');
			vider.textContent = 'Tout supprimer';
			// Les avis sont supprimés l'un après l'autre, comme le ferait Forumactif
			sources().map(function (li) { return li.id; }).reduce(function (c, id) {
				return c.then(function () { return supprimerAvis(id); });
			}, Promise.resolve()).then(function () {
				nonLus = {};
				rendre();
				placer();
			});
			liste.innerHTML = '';
			var vide = document.createElement('li');
			vide.className = 'pa-vide';
			vide.textContent = 'Suppression des avis\u2026';
			liste.appendChild(vide);
			pied.hidden = true;
		});

		function sources() {
			return $$('#notif_list > li').filter(function (li) { return /^n\d+$/.test(li.id); });
		}

		function rendre() {
			var items = sources().reverse(); // les plus récents d'abord
			liste.innerHTML = '';
			pied.hidden = !items.length;
			$('[data-action="lus"]', pied).hidden = !Object.keys(nonLus).length;
			if (!items.length) {
				var vide = document.createElement('li');
				vide.className = 'pa-vide';
				vide.textContent = 'Aucun avis pour l\u2019instant.';
				liste.appendChild(vide);
				return;
			}
			items.forEach(function (li) {
				var texte = $('.contentText', li);
				var heure = $('.contentTime', li);
				var suppr = $('a.delete', li);
				var el = document.createElement('li');
				el.className = 'pa-avis' + (nonLus[li.id] ? ' est-non-lu' : '');
				var t = document.createElement('div');
				t.className = 'pa-texte';
				if (texte) { Array.prototype.forEach.call(texte.childNodes, function (n) { t.appendChild(n.cloneNode(true)); }); }
				var h = document.createElement('div');
				h.className = 'pa-heure';
				h.textContent = heure ? heure.textContent : '';
				el.appendChild(t);
				el.appendChild(h);
				if (suppr) {
					var b = document.createElement('button');
					b.type = 'button';
					b.className = 'pa-suppr';
					b.setAttribute('aria-label', 'Supprimer cet avis');
					b.textContent = '\u00D7';
					b.addEventListener('click', function (e) {
						e.preventDefault();
						e.stopPropagation();
						var id = li.id;
						if (el.parentNode) { el.parentNode.removeChild(el); }
						supprimerAvis(id).then(function (ok) { if (!ok) { rendre(); } });
					});
					el.appendChild(b);
				}
				liste.appendChild(el);
			});
		}

		function placer() { placerPanneau(panneau, bouton); }

		// Ouvre la liste Forumactif (invisible) : c'est ce qui marque les avis comme lus
		function marquerLus() {
			var natif = document.getElementById('fa_notifications');
			var listeNative = document.getElementById('notif_list');
			if (!natif) { return; }
			if (listeNative && listeNative.style.display === 'block') { natif.click(); }
			natif.click();
		}

		function ouvrir() {
			fermerAutresPanneaux(fermer);
			nonLus = {};
			$$('#notif_list > li.unread').forEach(function (li) { nonLus[li.id] = true; });
			rendre();
			// Avant d'afficher le panneau : le clic envoyé à Forumactif remonte jusqu'à la page
			// et fermerait sinon le panneau aussitôt
			marquerLus();
			panneau.hidden = false;
			bouton.setAttribute('aria-expanded', 'true');
			placer();
		}

		function fermer() {
			panneau.hidden = true;
			bouton.setAttribute('aria-expanded', 'false');
		}

		fermeturesPanneaux.push(fermer);
		bouton.setAttribute('aria-haspopup', 'dialog');
		bouton.setAttribute('aria-expanded', 'false');
		bouton.addEventListener('click', function (e) {
			e.preventDefault();
			e.stopPropagation();
			if (panneau.hidden) { ouvrir(); } else { fermer(); }
		});
		$('.pa-fermer', panneau).addEventListener('click', fermer);
		panneau.addEventListener('click', function (e) { e.stopPropagation(); });
		document.addEventListener('click', function (e) {
			// Les clics envoyés à la liste Forumactif (invisible) ne ferment pas la boîte
			if (e.target && e.target.closest && e.target.closest('#notif_list, #fa_toolbar, #fa_notifications')) { return; }
			if (!panneau.hidden) { fermer(); }
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && !panneau.hidden) { fermer(); bouton.focus(); }
		});
		window.addEventListener('resize', function () { if (!panneau.hidden) { placer(); } });

		// Nouvel avis pendant que le panneau est ouvert : on le met à jour
		var prevu = false;
		new MutationObserver(function (changements) {
			if (panneau.hidden || prevu) { return; }
			// On ignore les changements faits dans le panneau lui-même
			var ailleurs = changements.some(function (c) {
				var el = c.target.nodeType === 1 ? c.target : c.target.parentElement;
				return el && !el.closest('#barre-1740, .panneau-1740');
			});
			if (!ailleurs) { return; }
			prevu = true;
			window.setTimeout(function () { prevu = false; if (!panneau.hidden) { rendre(); placer(); } }, 400);
		}).observe(document.body, { childList: true, subtree: true });
	}

	/* ------------------------------------------------------------------
	   2 quater. Changer de personnage (multicomptes)
	   Forumactif n'a pas de vraie fonction multicomptes : pour changer de
	   compte, on se déconnecte puis on se reconnecte avec le mot de passe du
	   personnage choisi. Les comptes sont gardés dans ce navigateur
	   (localStorage « comptes1740 »), mots de passe en clair, à la demande
	   de l'administration ; une mise en garde l'indique dans le panneau.
	   ------------------------------------------------------------------ */
	var CLE_COMPTES = 'comptes1740';

	function lireComptes() {
		try {
			var liste = JSON.parse(lireStockage(CLE_COMPTES) || '[]');
			return Array.isArray(liste) ? liste.filter(function (c) { return c && c.nom; }) : [];
		} catch (e) { return []; }
	}
	function ecrireComptes(liste) { ecrireStockage(CLE_COMPTES, JSON.stringify(liste)); }
	// Compare deux pseudos sans tenir compte de la casse, des espaces ni du genre d'apostrophe
	function normePseudo(s) {
		var t = document.createElement('textarea');
		t.innerHTML = String(s || '');
		return t.value.replace(/[\u2019\u2018\u02bc`]/g, '\'').replace(/\s+/g, ' ').trim().toLowerCase();
	}
	function memeNom(a, b) { return normePseudo(a) === normePseudo(b); }

	// Lit, dans le code d'une page Forumactif, le pseudo du membre connecté.
	// Le pseudo peut contenir une apostrophe (L'Ancien) : on lit la chaîne entière, échappements compris.
	function pseudoDansPage(html) {
		var connecte = /session_logged_in["'\]]*\s*[:=]\s*["']?1/.test(html);
		if (!connecte) { return ''; }
		var m = html.match(/["']?username["'\]]*\s*[:=]\s*"((?:\\.|[^"\\])*)"/) || html.match(/["']?username["'\]]*\s*[:=]\s*'((?:\\.|[^'\\])*)'/);
		if (!m) { return ''; }
		return m[1].replace(/\\u([0-9a-fA-F]{4})/g, function (x, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\\(.)/g, '$1');
	}

	// Déconnexion, vérifiée : si la session est encore ouverte, on reprend le lien de
	// déconnexion dans une page fraîche (son jeton change d'une session à l'autre) et on réessaie
	function lienDeconnexion(racine) {
		var liens = Array.prototype.slice.call(racine.querySelectorAll('a[href*="logout"]'));
		var lien = liens.filter(function (a) { return /tid=/.test(a.getAttribute('href')); })[0] || liens[0];
		return lien ? lien.getAttribute('href') : '/login?logout=1';
	}
	function deconnecterCompte(essai) {
		essai = essai || 1;
		var url = essai === 1 ? lienDeconnexion(document) : null;
		var etape = url ? Promise.resolve(url) : fetch('/?_=' + Date.now(), { credentials: 'same-origin', cache: 'no-store' })
			.then(function (r) { return r.text(); })
			.then(function (html) { return lienDeconnexion(new DOMParser().parseFromString(html, 'text/html')); });
		return etape.then(function (u) {
			return fetch(u, { credentials: 'same-origin', cache: 'no-store' });
		}).then(function () {
			return fetch('/?_=' + Date.now(), { credentials: 'same-origin', cache: 'no-store' });
		}).then(function (r) { return r.text(); }).then(function (html) {
			if (pseudoDansPage(html) && essai < 3) { return attendre1740(500).then(function () { return deconnecterCompte(essai + 1); }); }
			return null;
		}).catch(function () { /* on continue */ });
	}

	function attendre1740(ms) { return new Promise(function (ok) { window.setTimeout(ok, ms); }); }

	// Connexion comme le formulaire de Forumactif : on lit d'abord la page de connexion
	// pour reprendre ses champs cachés et son adresse d'envoi, puis on vérifie qui est connecté.
	// Un second essai est fait après une courte pause si le premier ne passe pas.
	function connecterCompte(compte, essai) {
		essai = essai || 1;
		return fetch('/login', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (html) {
			var doc = new DOMParser().parseFromString(html, 'text/html');
			var champ = doc.querySelector('form input[name="password"]');
			var form = champ ? champ.form || champ.closest('form') : null;
			var corps = new URLSearchParams();
			if (form) {
				Array.prototype.forEach.call(form.querySelectorAll('input[type="hidden"]'), function (i) { if (i.name) { corps.set(i.name, i.value); } });
			}
			corps.set('username', compte.nom);
			corps.set('password', compte.mdp || '');
			corps.set('autologin', 'on');
			if (!corps.has('redirect')) { corps.set('redirect', ''); }
			corps.set('login', 'Connexion');
			var action = form && form.getAttribute('action') ? form.getAttribute('action') : '/login';
			return fetch(action, {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: corps.toString()
			});
		}).then(function () {
			// Vérification : qui est connecté maintenant ?
			return fetch('/?_=' + Date.now(), { credentials: 'same-origin', cache: 'no-store' });
		}).then(function (r) { return r.text(); }).then(function (html) {
			if (memeNom(pseudoDansPage(html), compte.nom)) { return true; }
			if (essai < 2) { return attendre1740(1500).then(function () { return connecterCompte(compte, essai + 1); }); }
			return false;
		}).catch(function () {
			return essai < 2 ? attendre1740(1500).then(function () { return connecterCompte(compte, essai + 1); }) : false;
		});
	}

	/* ------------------------------------------------------------------
	   2 quinquies. Journal des récits
	   Le signet après le titre d'un sujet le fait suivre par le personnage
	   connecté. Le bouton « Journal » de la barre ouvre un panneau à deux
	   onglets : « À ton tour » (quelqu'un d'autre a posté en dernier) et
	   « Répondu » (le personnage a posté en dernier). Avec le widget
	   multi-comptes, le panneau montre aussi les récits des autres
	   personnages, et un clic sur l'un d'eux change de compte.
	   Les listes sont gardées dans le projet Firebase du Journal
	   (presages/<numéro du membre>/<numéro du sujet>) : elles suivent
	   le membre d'un appareil à l'autre.
	   ------------------------------------------------------------------ */
	var JOURNAL_1740 = {
		cleApi: 'AIzaSyAF4FNjYWEDnmhPyk38ooTz6tm1y5sTpNI',
		base: 'https://journal-de-notifications-default-rtdb.firebaseio.com',
		max: 60,            // récits suivis au maximum par personnage
		intervalle: 5,      // minutes entre deux vérifications d'un même sujet
		parPassage: 4       // sujets vérifiés à chaque passage
	};

	function initJournal1740() {
		var u = window._userdata || {};
		var moi = String(parseInt(u.user_id, 10) || '');
		if (!moi || moi === '-1') { return; }
		var bouton = $('#barre-1740 [data-outil="journal"]');
		var memo = 'journal1740-';
		// Les listes de Présages sont rangées à part de celles du forum test : presages/<numéro du membre>
		var CHEMIN_J = 'presages/';
		var jeton = null;

		// Personnages : celui qui est connecté, puis les comptes du widget qui ont un numéro
		function personnages() {
			var liste = [{ id: moi, nom: u.username || 'Moi', compte: null }];
			lireComptes().forEach(function (c) {
				var id = String(parseInt(c.id, 10) || '');
				if (id && id !== moi && !liste.some(function (p) { return p.id === id; })) {
					liste.push({ id: id, nom: c.nom, compte: c });
				}
			});
			return liste;
		}
		var persos = personnages();
		var donnees = {};          // id du personnage -> { id du sujet -> fiche }
		var filtre = 'tous', onglet = 'ton';

		/* ---------- Firebase (API REST, connexion anonyme) ---------- */
		function lireJ(cle) { try { return JSON.parse(lireStockage(memo + cle)); } catch (e) { return null; } }
		function ecrireJ(cle, v) { ecrireStockage(memo + cle, typeof v === 'string' ? v : JSON.stringify(v)); }
		function obtenirJeton() {
			if (jeton && jeton.expire > Date.now() + 60000) { return Promise.resolve(jeton.id); }
			var garde = lireJ('auth-jeton');
			if (garde && garde.expire > Date.now() + 60000) { jeton = garde; return Promise.resolve(jeton.id); }
			var rafraichir = lireStockage(memo + 'auth-rafraichir');
			var demande = rafraichir ? fetch('https://securetoken.googleapis.com/v1/token?key=' + JOURNAL_1740.cleApi, {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rafraichir)
			}).then(function (r) { return r.json(); }).then(function (d) {
				if (!d.id_token) { throw new Error('session expirée'); }
				return { id: d.id_token, rafraichir: d.refresh_token, duree: d.expires_in };
			}) : Promise.reject(new Error('aucune session'));
			return demande.catch(function () {
				return fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + JOURNAL_1740.cleApi, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ returnSecureToken: true })
				}).then(function (r) { return r.json(); }).then(function (d) {
					if (!d.idToken) { throw new Error('connexion à Firebase impossible'); }
					return { id: d.idToken, rafraichir: d.refreshToken, duree: d.expiresIn };
				});
			}).then(function (r) {
				jeton = { id: r.id, expire: Date.now() + parseInt(r.duree, 10) * 1000 };
				ecrireJ('auth-jeton', jeton);
				ecrireStockage(memo + 'auth-rafraichir', r.rafraichir);
				return jeton.id;
			});
		}
		function requete(methode, chemin, corps, garder) {
			return obtenirJeton().then(function (t) {
				var o = { method: methode, headers: {} };
				if (garder) { o.keepalive = true; }
				if (corps !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(corps); }
				return fetch(JOURNAL_1740.base + '/' + chemin + '.json?auth=' + encodeURIComponent(t), o);
			}).then(function (r) {
				if (r.status === 401) { jeton = null; ecrireStockage(memo + 'auth-jeton', ''); }
				if (!r.ok) { throw new Error('Firebase a refusé la demande (' + r.status + ')'); }
				return r.json();
			});
		}
		function modifier(perso, sid, ch, garder) {
			var f = donnees[perso] && donnees[perso][sid];
			if (!f) { return Promise.resolve(); }
			Object.keys(ch).forEach(function (k) { f[k] = ch[k]; });
			rendre();
			if (!panneau.hidden) { placer(); }
			return requete('PATCH', CHEMIN_J + perso + '/' + sid, ch, garder).catch(signaler);
		}
		function retirer(perso, sid) {
			if (donnees[perso]) { delete donnees[perso][sid]; }
			rendre();
			if (!panneau.hidden) { placer(); }
			return requete('DELETE', CHEMIN_J + perso + '/' + sid).catch(signaler);
		}
		function signaler(e) {
			if (window.console) { console.warn('Journal 1740 :', e); }
			etat('Le journal n\u2019a pas pu se mettre à jour. Réessaie dans un moment.');
		}

		/* ---------- Lecture d'un sujet : son dernier message ---------- */
		function lirePageSujet(chemin) {
			return fetch(chemin, { credentials: 'same-origin' }).then(function (r) {
				if (!r.ok) { throw new Error('page inaccessible (' + r.status + ')'); }
				return r.text();
			}).then(function (html) { return new DOMParser().parseFromString(html, 'text/html'); });
		}
		function analyserSujet(chemin) {
			var sid = (/^\/t(\d+)/.exec(chemin) || [])[1];
			return lirePageSujet(chemin).then(function (doc) {
				var max = 0, motif = new RegExp('/t' + sid + 'p(\\d+)-');
				$$('a[href]', doc).forEach(function (a) {
					var m = motif.exec(a.getAttribute('href'));
					if (m && a.getAttribute('href').indexOf('#') < 0) { max = Math.max(max, parseInt(m[1], 10)); }
				});
				if (!max) { return dernierMessage(doc, chemin); }
				var page = chemin.replace(/^\/t(\d+)(?:p\d+)?-/, '/t$1p' + max + '-');
				return lirePageSujet(page).then(function (doc2) { return dernierMessage(doc2, page); });
			});
		}
		function dernierMessage(doc, page) {
			var posts = $$('.post-1740[id^="p"]', doc).filter(function (p) { return /^p\d+$/.test(p.id); });
			if (!posts.length) { posts = $$('[id^="p"]', doc).filter(function (p) { return /^p\d+$/.test(p.id) && $('.postprofile', p); }); }
			if (!posts.length) { throw new Error('aucun message dans ' + page); }
			var p = posts.reduce(function (a, b) { return parseInt(b.id.slice(1), 10) > parseInt(a.id.slice(1), 10) ? b : a; });
			var num = parseInt(p.id.slice(1), 10);
			var porte = $('.postprofile-avatar[data-id]', p);
			var auteur = porte ? String(parseInt(porte.getAttribute('data-id'), 10) || '') : '';
			if (!auteur) {
				var lien = $$('.postprofile a[href]', p).filter(function (a) { return /\/u\d+/.test(a.getAttribute('href')); })[0];
				auteur = lien ? (/\/u(\d+)/.exec(lien.getAttribute('href')) || [])[1] || '' : '';
			}
			var nom = $('.postprofile-name', p);
			var img = $('.postprofile-avatar img', p);
			var date = $('.topic-date', p);
			var titre = $('.sujet-cadre-1740 h1.page-title a, h1.page-title', doc);
			return {
				dernier: num,
				auteur: auteur,
				pseudo: nom ? nom.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) : '',
				avatar: img ? (img.getAttribute('src') || '').slice(0, 500) : '',
				quand: date ? lireDate(date.textContent.replace(/\s+/g, ' ')) || 0 : 0,
				titre: (titre ? titre.textContent : doc.title).replace(/\s+/g, ' ').trim().slice(0, 150),
				urlDernier: page.replace(/#.*$/, '') + '#' + num
			};
		}

		// Tous les sujets suivis, tous personnages confondus : { id du sujet -> [personnages] }
		function sujetsSuivis() {
			var s = {};
			Object.keys(donnees).forEach(function (p) {
				Object.keys(donnees[p] || {}).forEach(function (sid) { (s[sid] = s[sid] || []).push(p); });
			});
			return s;
		}
		function verifier(sid, vu) {
			var qui = sujetsSuivis()[sid] || [];
			if (!qui.length) { return Promise.resolve(); }
			var f0 = donnees[qui[0]][sid];
			return analyserSujet(f0.url).then(function (info) {
				var v = lireJ('verifs') || {}; v[sid] = Date.now(); ecrireJ('verifs', v);
				return appliquer(sid, info, vu, false);
			}).catch(function (e) {
				var v = lireJ('verifs') || {}; v[sid] = Date.now(); ecrireJ('verifs', v);
				if (window.console) { console.warn('Journal 1740 : sujet ' + sid + ' non vérifié', e); }
			});
		}
		// Reporte le dernier message d'un sujet dans la fiche de chaque personnage qui le suit.
		// Une annonce en direct ne marque jamais le sujet comme lu, même s'il est ouvert :
		// le nouveau message n'est pas encore affiché dans la page.
		// seulementPlusRecent : un message plus ancien que celui déjà connu est ignoré (annonces en direct)
		function appliquer(sid, info, vu, seulementPlusRecent) {
			var qui = sujetsSuivis()[sid] || [];
			return Promise.all(qui.map(function (p) {
				var f = donnees[p][sid], maj = {};
				var auteur = String(parseInt(info.auteur, 10) || '');
				if (info.dernier !== f.dernier && !(seulementPlusRecent && info.dernier < (f.dernier || 0))) {
					maj.dernier = info.dernier; maj.dernierAuteur = parseInt(auteur, 10) || 0;
					if (info.urlDernier) { maj.urlDernier = info.urlDernier; }
					if (info.pseudo) { maj.dernierPseudo = String(info.pseudo).slice(0, 40); }
					if (info.avatar) { maj.dernierAvatar = String(info.avatar).slice(0, 500); }
					if (info.quand) { maj.dernierQuand = info.quand; }
					// Déplacement automatique, seulement quand il y a du nouveau
					if (auteur === p) { maj.onglet = 'rep'; maj.dernierVu = info.dernier; } else { maj.onglet = 'ton'; }
				}
				if (info.titre && info.titre !== f.titre) { maj.titre = String(info.titre).slice(0, 150); }
				if (vu && p === moi && f.dernierVu !== (maj.dernier || f.dernier)) { maj.dernierVu = maj.dernier || f.dernier; }
				return Object.keys(maj).length ? modifier(p, sid, maj) : null;
			})).then(function () { ecrireJ('copie', donnees); });
		}

		/* ---------- En direct ----------
		   Quand un membre arrive sur la dernière page d'un sujet (c'est le cas juste
		   après avoir posté), son navigateur annonce le dernier message dans
		   « activite/<numéro du sujet> ». Les navigateurs ouverts l'écoutent et
		   mettent le journal à jour aussitôt, sans relire le sujet. */
		function annoncerIci() {
			if (!sujetIci) { return; }
			var max = 0, motif = new RegExp('/t' + sujetIci.id + 'p(\\d+)-');
			$$('a[href]').forEach(function (a) {
				var m = motif.exec(a.getAttribute('href'));
				if (m && a.getAttribute('href').indexOf('#') < 0) { max = Math.max(max, parseInt(m[1], 10)); }
			});
			var ici = parseInt((/^\/t\d+p(\d+)-/.exec(location.pathname) || [])[1] || '0', 10);
			if (ici < max) { return; } // pas la dernière page
			var info;
			try { info = dernierMessage(document, location.pathname); } catch (e) { return; }
			var deja = lireJ('annonces') || {};
			if (deja[sujetIci.id] >= info.dernier) { return; }
			requete('PUT', 'activite/' + sujetIci.id, {
				dernier: info.dernier, auteur: parseInt(info.auteur, 10) || 0, pseudo: info.pseudo, avatar: info.avatar,
				url: info.urlDernier, titre: info.titre, quand: { '.sv': 'timestamp' }
			}).then(function () {
				deja[sujetIci.id] = info.dernier;
				var cles = Object.keys(deja);
				if (cles.length > 200) { cles.slice(0, cles.length - 200).forEach(function (k) { delete deja[k]; }); }
				ecrireJ('annonces', deja);
			}).catch(function (e) {
				// Annonce refusée (un message plus récent est déjà connu, par exemple) : sans conséquence
				if (window.console) { console.info('Journal 1740 : annonce non faite', e); }
			});
		}

		var flux = null;
		function ecouter() {
			if (!window.EventSource) { return; }
			obtenirJeton().then(function (t) {
				if (flux) { flux.close(); }
				var depuis = Date.now() - 6 * 3600000;
				flux = new EventSource(JOURNAL_1740.base + '/activite.json?auth=' + encodeURIComponent(t) +
					'&orderBy=' + encodeURIComponent('"quand"') + '&startAt=' + depuis);
				function recevoir(e) {
					var d;
					try { d = JSON.parse(e.data); } catch (err) { return; }
					if (!d || !d.data) { return; }
					var paquets = {};
					if (d.path === '/') { paquets = d.data; }
					else { var sid = d.path.replace(/^\//, '').split('/')[0]; paquets[sid] = d.data; }
					var suivis = sujetsSuivis();
					Object.keys(paquets).forEach(function (sid) {
						var a = paquets[sid];
						if (!suivis[sid] || !a || typeof a.dernier !== 'number') { return; }
						appliquer(sid, { dernier: a.dernier, auteur: a.auteur, pseudo: a.pseudo, avatar: a.avatar, quand: a.quand,
							urlDernier: a.url, titre: a.titre }, false, true);
					});
				}
				flux.addEventListener('put', recevoir);
				flux.addEventListener('patch', recevoir);
				// Jeton expiré (toutes les heures) : on se reconnecte avec un jeton neuf
				flux.addEventListener('auth_revoked', function () { flux.close(); jeton = null; window.setTimeout(ecouter, 1000); });
				flux.addEventListener('cancel', function () { flux.close(); });
			}).catch(function (e) { if (window.console) { console.warn('Journal 1740 : écoute impossible', e); } });
		}

		function verifierTous() {
			var v = lireJ('verifs') || {}, t = Date.now();
			var ids = Object.keys(sujetsSuivis())
				.filter(function (sid) { return t - (v[sid] || 0) > JOURNAL_1740.intervalle * 60000; })
				.sort(function (a, b) { return (v[a] || 0) - (v[b] || 0); })
				.slice(0, JOURNAL_1740.parPassage);
			return ids.reduce(function (c, sid) { return c.then(function () { return verifier(sid, false); }); }, Promise.resolve());
		}

		/* ---------- Signet dans la tête du sujet ---------- */
		var sujetIci = (function () {
			var m = /^\/t(\d+)(?:p\d+)?-/.exec(location.pathname);
			return m ? { id: m[1], chemin: location.pathname.replace(/^\/t(\d+)p\d+-/, '/t$1-') } : null;
		})();
		var signet = null;
		$$('#push-bell').forEach(function (c) { c.remove(); });
		var titreIci = sujetIci ? $('.sujet-cadre-1740 h1.page-title') : null;
		if (titreIci) {
			signet = document.createElement('button');
			signet.type = 'button';
			signet.className = 'suivre-1740';
			signet.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 3.5h10v17l-5-4-5 4z"></path></svg>';
			signet.addEventListener('click', function (e) {
				e.preventDefault();
				var sid = sujetIci.id;
				if (donnees[moi] && donnees[moi][sid]) { retirer(moi, sid); return; }
				if (Object.keys(donnees[moi] || {}).length >= JOURNAL_1740.max) {
					etat('Limite de ' + JOURNAL_1740.max + ' récits suivis atteinte. Retire un récit avant d\u2019en suivre un autre.');
					ouvrir();
					return;
				}
				signet.disabled = true;
				analyserSujet(sujetIci.chemin).then(function (info) {
					var fiche = {
						titre: info.titre, url: sujetIci.chemin, urlDernier: info.urlDernier,
						dernier: info.dernier, dernierVu: info.dernier, dernierAuteur: parseInt(info.auteur, 10) || 0,
						dernierPseudo: info.pseudo, dernierAvatar: info.avatar, dernierQuand: info.quand,
						onglet: info.auteur === moi ? 'rep' : 'ton', ajoute: { '.sv': 'timestamp' }
					};
					return requete('PUT', CHEMIN_J + moi + '/' + sid, fiche).then(function (f) {
						(donnees[moi] = donnees[moi] || {})[sid] = f;
						var v = lireJ('verifs') || {}; v[sid] = Date.now(); ecrireJ('verifs', v);
						rendre();
					});
				}).catch(signaler).then(function () { signet.disabled = false; });
			});
			titreIci.insertBefore(signet, titreIci.firstChild);
		}

		/* ---------- Panneau ---------- */
		var panneau = document.createElement('div');
		panneau.id = 'panneau-journal-1740';
		panneau.className = 'panneau-1740';
		panneau.setAttribute('role', 'dialog');
		panneau.setAttribute('aria-label', 'Journal des récits');
		panneau.hidden = true;
		panneau.innerHTML =
			'<div class="pa-tete"><span class="pa-titre">Journal des récits</span>' +
			'<button type="button" class="pa-fermer" aria-label="Fermer">\u00D7</button></div>' +
			'<div class="pj-persos"></div>' +
			'<div class="pj-onglets" role="tablist">' +
				'<button type="button" role="tab" class="pj-onglet" data-onglet="ton"></button>' +
				'<button type="button" role="tab" class="pj-onglet" data-onglet="rep"></button>' +
			'</div>' +
			'<ul class="pa-liste"></ul>' +
			'<p class="pj-etat" aria-live="polite" hidden></p>';
		document.body.appendChild(panneau);
		var zonePersos = $('.pj-persos', panneau);
		var liste = $('.pa-liste', panneau);
		var zoneEtat = $('.pj-etat', panneau);
		$('.pa-fermer', panneau).style.marginLeft = 'auto';
		$$('.pj-onglet', panneau).forEach(function (b) {
			b.addEventListener('click', function () { onglet = b.getAttribute('data-onglet'); rendre(); placer(); });
		});

		function etat(t) { zoneEtat.textContent = t || ''; zoneEtat.hidden = !t; }
		function estNouveau(p, f) { return !!f.dernier && f.dernier !== f.dernierVu && String(f.dernierAuteur) !== p; }
		function quandCourt(ms) {
			if (!ms) { return ''; }
			var d = new Date(ms), auj = new Date();
			var jour = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
			var ecart = Math.round((jour(auj) - jour(d)) / 86400000);
			if (ecart === 0) { return 'aujourd\u2019hui'; }
			if (ecart === 1) { return 'hier'; }
			var deux = function (n) { return (n < 10 ? '0' : '') + n; };
			return deux(d.getDate()) + '/' + deux(d.getMonth() + 1) + '/' + d.getFullYear();
		}
		function nomDe(p) { var x = persos.filter(function (q) { return q.id === p; })[0]; return x ? x.nom : ''; }

		function rendre() {
			// Sceau de la barre : nouveaux messages de tous les personnages
			var total = 0;
			persos.forEach(function (p) {
				Object.keys(donnees[p.id] || {}).forEach(function (sid) { if (estNouveau(p.id, donnees[p.id][sid])) { total++; } });
			});
			if (bouton) {
				var sceau = $('[data-compteur="journal"]', bouton);
				if (!sceau) { sceau = document.createElement('span'); sceau.className = 'sceau'; sceau.setAttribute('data-compteur', 'journal'); bouton.appendChild(sceau); }
				if (total) { sceau.textContent = total > 99 ? '99+' : String(total); sceau.removeAttribute('data-vide'); }
				else { sceau.textContent = ''; sceau.setAttribute('data-vide', ''); }
			}
			// Signet
			if (signet) {
				var suivi = !!(donnees[moi] && donnees[moi][sujetIci.id]);
				signet.setAttribute('aria-pressed', suivi ? 'true' : 'false');
				signet.title = suivi ? 'Ne plus suivre ce récit' : 'Suivre ce récit dans le journal';
				signet.setAttribute('aria-label', signet.title);
			}
			// Personnages
			zonePersos.innerHTML = '';
			zonePersos.hidden = persos.length < 2;
			if (filtre !== 'tous' && !persos.some(function (p) { return p.id === filtre; })) { filtre = 'tous'; }
			[{ id: 'tous', nom: 'Tous' }].concat(persos).forEach(function (p) {
				var b = document.createElement('button');
				b.type = 'button';
				b.className = 'pj-perso';
				b.textContent = p.nom;
				b.title = p.id === 'tous' ? 'Tous mes personnages' : p.nom;
				b.setAttribute('aria-pressed', filtre === p.id ? 'true' : 'false');
				if (p.id !== 'tous' && Object.keys(donnees[p.id] || {}).some(function (sid) { return estNouveau(p.id, donnees[p.id][sid]); })) {
					var pt = document.createElement('span'); pt.className = 'pj-point'; pt.setAttribute('aria-hidden', 'true'); b.appendChild(pt);
				}
				b.addEventListener('click', function () { filtre = p.id; rendre(); });
				zonePersos.appendChild(b);
			});
			// Fiches visibles
			var toutes = [];
			persos.forEach(function (p) {
				if (filtre !== 'tous' && filtre !== p.id) { return; }
				Object.keys(donnees[p.id] || {}).forEach(function (sid) { toutes.push({ p: p.id, sid: sid, f: donnees[p.id][sid] }); });
			});
			var compte = { ton: 0, rep: 0 };
			toutes.forEach(function (x) { compte[x.f.onglet === 'rep' ? 'rep' : 'ton']++; });
			$$('.pj-onglet', panneau).forEach(function (b) {
				var k = b.getAttribute('data-onglet');
				b.innerHTML = (k === 'ton' ? 'À ton tour' : 'Répondu') + ' <span class="pj-nb">(' + compte[k] + ')</span>';
				b.setAttribute('aria-selected', k === onglet ? 'true' : 'false');
			});
			var visibles = toutes.filter(function (x) { return (x.f.onglet === 'rep' ? 'rep' : 'ton') === onglet; });
			visibles.sort(function (a, b) {
				var na = estNouveau(a.p, a.f), nb = estNouveau(b.p, b.f);
				if (na !== nb) { return na ? -1 : 1; }
				return (b.f.dernier || 0) - (a.f.dernier || 0);
			});
			liste.innerHTML = '';
			if (!visibles.length) {
				var vide = document.createElement('li');
				vide.className = 'pa-vide';
				vide.textContent = onglet === 'ton' ? 'Aucun récit ne t\u2019attend. Ouvre un sujet et clique sur le signet après son titre.' : 'Les récits où tu as répondu apparaîtront ici.';
				liste.appendChild(vide);
				return;
			}
			visibles.forEach(function (x) { liste.appendChild(ligne(x.p, x.sid, x.f)); });
			ajusterListe();
		}

		// La liste s'arrête pile à la fin du 3e récit ; les suivants défilent
		function ajusterListe() {
			if (panneau.hidden) { return; }
			var lis = $$('.pj-sujet', liste);
			if (lis.length <= 3) { liste.style.maxHeight = ''; return; }
			var h = 0;
			lis.slice(0, 3).forEach(function (li) { h += li.getBoundingClientRect().height; });
			// - 1 px : le pointillé sous le 3e récit reste caché sous le bord de la boîte
			liste.style.maxHeight = (Math.round(h) - 1) + 'px';
		}

		function ligne(p, sid, f) {
			var li = document.createElement('li');
			li.className = 'pj-sujet';
			var neuf = estNouveau(p, f);
			li.setAttribute('data-etat', neuf ? 'nouveau' : 'lu');
			var pastille = document.createElement('button');
			pastille.type = 'button';
			pastille.className = 'pj-pastille';
			if (neuf) {
				pastille.title = 'Marquer comme lu';
				pastille.setAttribute('aria-label', 'Marquer « ' + (f.titre || '') + ' » comme lu');
				pastille.addEventListener('click', function () { modifier(p, sid, { dernierVu: f.dernier }); });
			} else { pastille.disabled = true; pastille.tabIndex = -1; pastille.setAttribute('aria-hidden', 'true'); }
			var av = document.createElement('span');
			av.className = 'pj-avatar';
			if (f.dernierAvatar) { var img = document.createElement('img'); img.src = f.dernierAvatar; img.alt = ''; img.loading = 'lazy'; av.appendChild(img); }
			var texte = document.createElement('div');
			texte.className = 'pj-texte';
			var a = document.createElement('a');
			a.className = 'pj-titre';
			a.href = f.urlDernier || f.url;
			a.textContent = f.titre || ('Sujet ' + sid);
			a.title = f.titre || '';
			a.addEventListener('click', function (e) {
				if (p !== moi) {
					var perso = persos.filter(function (q) { return q.id === p; })[0];
					if (perso && perso.compte && perso.compte.mdp) {
						e.preventDefault();
						etat('Passage à ' + perso.nom + '\u2026');
						deconnecterCompte().then(function () { return attendre1740(400); }).then(function () {
							return connecterCompte(perso.compte);
						}).then(function (ok) {
							if (ok) { window.location.href = a.href; } else { etat('Connexion refusée pour ' + perso.nom + ' : vérifie son mot de passe dans le widget des comptes.'); }
						});
						return;
					}
				}
				if (neuf) { modifier(p, sid, { dernierVu: f.dernier }, true); }
			});
			var meta = document.createElement('span');
			meta.className = 'pj-meta';
			meta.textContent = [f.dernierPseudo, quandCourt(f.dernierQuand)].filter(Boolean).join(' · ');
			texte.appendChild(a);
			texte.appendChild(meta);
			if (filtre === 'tous' && p !== moi && persos.length > 1) {
				var pour = document.createElement('span');
				pour.className = 'pj-pour';
				pour.textContent = 'pour ' + nomDe(p);
				texte.appendChild(pour);
			}
			var actions = document.createElement('div');
			actions.className = 'pj-actions';
			var autre = f.onglet === 'rep' ? 'ton' : 'rep';
			var dep = document.createElement('button');
			dep.type = 'button';
			dep.className = 'pj-action';
			dep.textContent = autre === 'rep' ? '\u2713' : '\u21A9';
			dep.title = autre === 'rep' ? 'Marquer comme répondu' : 'Remettre à ton tour';
			dep.setAttribute('aria-label', dep.title);
			dep.addEventListener('click', function () {
				var ch = { onglet: autre };
				if (autre === 'rep') { ch.dernierVu = f.dernier; }
				modifier(p, sid, ch);
			});
			var x = document.createElement('button');
			x.type = 'button';
			x.className = 'pj-action';
			x.textContent = '\u00D7';
			x.title = 'Ne plus suivre';
			x.setAttribute('aria-label', 'Ne plus suivre « ' + (f.titre || '') + ' »');
			x.addEventListener('click', function () { retirer(p, sid); });
			actions.appendChild(dep);
			actions.appendChild(x);
			li.appendChild(pastille);
			li.appendChild(av);
			li.appendChild(texte);
			li.appendChild(actions);
			return li;
		}

		function placer() { if (bouton) { placerPanneau(panneau, bouton); } }
		function ouvrir() {
			fermerAutresPanneaux(fermer);
			rendre();
			panneau.hidden = false;
			if (bouton) { bouton.setAttribute('aria-expanded', 'true'); }
			ajusterListe();
			placer();
			verifierTous().catch(signaler);
		}
		function fermer() {
			panneau.hidden = true;
			if (bouton) { bouton.setAttribute('aria-expanded', 'false'); }
		}
		fermeturesPanneaux.push(fermer);
		if (bouton) {
			bouton.setAttribute('aria-haspopup', 'dialog');
			bouton.setAttribute('aria-expanded', 'false');
			bouton.addEventListener('click', function (e) {
				e.preventDefault();
				e.stopPropagation();
				if (panneau.hidden) { ouvrir(); } else { fermer(); }
			});
		}
		$('.pa-fermer', panneau).addEventListener('click', fermer);
		panneau.addEventListener('click', function (e) { e.stopPropagation(); });
		document.addEventListener('click', function (e) {
			// Les clics envoyés à la liste Forumactif (invisible) ne ferment pas la boîte
			if (e.target && e.target.closest && e.target.closest('#notif_list, #fa_toolbar, #fa_notifications')) { return; }
			if (!panneau.hidden) { fermer(); }
		});
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panneau.hidden) { fermer(); if (bouton) { bouton.focus(); } } });
		window.addEventListener('resize', function () { if (!panneau.hidden) { placer(); } });

		/* ---------- Démarrage ---------- */
		// Affichage immédiat avec la dernière copie gardée, puis lecture de Firebase
		var copie = lireJ('copie');
		if (copie && typeof copie === 'object') { donnees = copie; rendre(); }
		Promise.all(persos.map(function (p) {
			return requete('GET', CHEMIN_J + p.id).then(function (d) {
				donnees[p.id] = {};
				Object.keys(d || {}).forEach(function (sid) { donnees[p.id][sid] = d[sid]; });
			}).catch(function (e) { if (window.console) { console.warn('Journal 1740 : liste de ' + p.nom + ' illisible', e); } });
		})).then(function () {
			Object.keys(donnees).forEach(function (p) { if (!persos.some(function (q) { return q.id === p; })) { delete donnees[p]; } });
			rendre();
			// Sur un sujet suivi : vérification tout de suite, et il est marqué comme lu
			if (sujetIci && sujetsSuivis()[sujetIci.id]) { return verifier(sujetIci.id, true); }
		}).then(function () { return verifierTous(); }).catch(signaler).then(function () {
			ecrireJ('copie', donnees);
			ecouter();
		});
		annoncerIci();
		// Les vérifications régulières restent en secours (sujet posté sans passer par sa dernière page…)
		window.setInterval(function () {
			if (!document.hidden) { verifierTous().then(function () { ecrireJ('copie', donnees); }).catch(signaler); }
		}, JOURNAL_1740.intervalle * 60000);
	}

	function initPanneauComptes() {
		var bouton = $('#barre-1740 [data-outil="personnage"]');
		if (!bouton) { return; }
		var u = window._userdata || {};
		// Les comptes sont gardés dans ce navigateur : déconnecté·e, on peut aussi s'en servir
		// pour se connecter d'un clic. Le bouton remplace alors « Connexion » dans la barre.
		var invite = String(u.session_logged_in) !== '1';
		if (invite && !lireComptes().length) { return; }
		if (invite) {
			bouton.classList.remove('seulement-membre');
			var etiquetteB = $('.etiquette', bouton);
			if (etiquetteB) { etiquetteB.textContent = 'Se connecter'; }
			bouton.setAttribute('aria-label', 'Se connecter avec un personnage enregistré');
			var connexion = $('#barre-1740 a.outil.seulement-invite[href="/login"]');
			if (connexion) { connexion.hidden = true; }
		}

		// Le compte actuel, s'il est enregistré, met à jour son avatar et son numéro
		var comptes = lireComptes();
		comptes.forEach(function (c) {
			if (memeNom(c.nom, u.username)) {
				c.nom = u.username;
				if (u.avatar_link) { c.avatar = u.avatar_link; }
				if (u.user_id) { c.id = u.user_id; }
			}
		});
		ecrireComptes(comptes);

		var panneau = document.createElement('div');
		panneau.id = 'panneau-comptes-1740';
		panneau.className = 'panneau-1740';
		panneau.setAttribute('role', 'dialog');
		panneau.setAttribute('aria-label', 'Changer de personnage');
		panneau.hidden = true;
		panneau.innerHTML =
			'<div class="pa-tete">' +
				'<span class="pa-titre">Personnages</span>' +
				'<button type="button" class="pa-fermer" aria-label="Fermer">\u00D7</button>' +
			'</div>' +
			'<ul class="pa-liste pc-liste"></ul>' +
			'<details class="pc-ajout">' +
				'<summary>Ajouter un personnage</summary>' +
				'<form class="pc-formulaire" autocomplete="off">' +
					'<label>Pseudo<input type="text" name="pseudo" required></label>' +
					'<label>Mot de passe<input type="password" name="mdp" autocomplete="new-password" required></label>' +
					'<button type="submit" class="pc-bouton">Ajouter</button>' +
				'</form>' +
				'<p class="pc-avertissement">Les mots de passe sont gard\u00E9s dans ce navigateur, sans chiffrement. N\u2019utilise pas ce widget sur un ordinateur partag\u00E9.</p>' +
			'</details>' +
			'<p class="pc-etat" aria-live="polite"></p>';
		document.body.appendChild(panneau);

		var liste = $('.pc-liste', panneau);
		var formulaire = $('.pc-formulaire', panneau);
		var zoneEtat = $('.pc-etat', panneau);
		var occupe = false;

		function etat(texte) { zoneEtat.textContent = texte || ''; }

		function avatarDe(c) {
			var span = document.createElement('span');
			span.className = 'pc-avatar';
			if (c.avatar) {
				var img = document.createElement('img');
				img.src = c.avatar; img.alt = ''; img.loading = 'lazy';
				span.appendChild(img);
			} else {
				span.textContent = (c.nom || '?').trim().charAt(0).toUpperCase();
			}
			return span;
		}

		function rendre() {
			comptes = lireComptes();
			liste.innerHTML = '';
			if (!comptes.length) {
				var vide = document.createElement('li');
				vide.className = 'pa-vide';
				vide.textContent = 'Aucun personnage enregistr\u00E9. Ajoute tes comptes ci-dessous.';
				liste.appendChild(vide);
			}
			comptes.forEach(function (c, i) {
				var actuel = memeNom(c.nom, u.username);
				var li = document.createElement('li');
				li.className = 'pa-avis pc-compte' + (actuel ? ' est-actuel' : '');
				var choisir = document.createElement('button');
				choisir.type = 'button';
				choisir.className = 'pc-choisir';
				choisir.disabled = actuel || occupe;
				choisir.setAttribute('aria-label', actuel ? c.nom + ' (personnage actuel)' : 'Passer \u00E0 ' + c.nom);
				choisir.appendChild(avatarDe(c));
				var nom = document.createElement('span');
				nom.className = 'pc-nom';
				nom.textContent = c.nom;
				choisir.appendChild(nom);
				if (actuel) {
					var marque = document.createElement('span');
					marque.className = 'pc-marque';
					marque.textContent = 'actuel';
					choisir.appendChild(marque);
				}
				choisir.addEventListener('click', function () { changerVers(c); });
				li.appendChild(choisir);

				var retirer = document.createElement('button');
				retirer.type = 'button';
				retirer.className = 'pa-suppr';
				retirer.setAttribute('aria-label', 'Retirer ' + c.nom + ' de la liste');
				retirer.textContent = '\u00D7';
				retirer.addEventListener('click', function (e) {
					e.stopPropagation();
					var l = lireComptes();
					l.splice(i, 1);
					ecrireComptes(l);
					etat(c.nom + ' a \u00E9t\u00E9 retir\u00E9 de la liste.');
					rendre();
				});
				li.appendChild(retirer);
				liste.appendChild(li);
			});

			// Suggestion : le compte actuel, s'il n'est pas encore dans la liste
			var champPseudo = formulaire.elements.pseudo;
			if (!invite && !champPseudo.value && !comptes.some(function (c) { return memeNom(c.nom, u.username); })) {
				champPseudo.value = u.username || '';
			}
		}

		function changerVers(compte) {
			if (occupe) { return; }
			occupe = true;
			rendre();
			var precedent = lireComptes().filter(function (c) { return memeNom(c.nom, u.username); })[0];
			etat('Passage \u00E0 ' + compte.nom + '\u2026');
			(invite ? Promise.resolve() : deconnecterCompte().then(function () {
				return attendre1740(400);
			})).then(function () {
				return connecterCompte(compte);
			}).then(function (ok) {
				if (ok) { window.location.reload(); return null; }
				etat('Connexion refus\u00E9e pour ' + compte.nom + ' : v\u00E9rifie son mot de passe.');
				// On tente de revenir au compte de départ
				return precedent ? connecterCompte(precedent).then(function (retour) {
					if (retour) {
						etat('Connexion refus\u00E9e pour ' + compte.nom + ' : v\u00E9rifie son mot de passe. Retour sur le compte ' + precedent.nom + '.');
					} else {
						etat('Connexion refus\u00E9e, et le retour au compte pr\u00E9c\u00E9dent a \u00E9chou\u00E9. La session est ferm\u00E9e : reconnecte-toi.');
					}
					occupe = false;
					rendre();
				}) : (function () {
					etat('Connexion refus\u00E9e pour ' + compte.nom + (invite ? ' : v\u00E9rifie son mot de passe.' : '. La session est ferm\u00E9e : reconnecte-toi.'));
					occupe = false;
					rendre();
				})();
			});
		}

		formulaire.addEventListener('submit', function (e) {
			e.preventDefault();
			var nom = formulaire.elements.pseudo.value.trim();
			var mdp = formulaire.elements.mdp.value;
			if (!nom || !mdp) { return; }
			var l = lireComptes();
			var existant = l.filter(function (c) { return memeNom(c.nom, nom); })[0];
			if (existant) {
				existant.mdp = mdp;
				etat('Mot de passe de ' + existant.nom + ' mis \u00E0 jour.');
			} else {
				var nouveau = { nom: nom, mdp: mdp };
				if (memeNom(nom, u.username)) {
					nouveau.nom = u.username;
					if (u.avatar_link) { nouveau.avatar = u.avatar_link; }
					if (u.user_id) { nouveau.id = u.user_id; }
				}
				l.push(nouveau);
				etat(nouveau.nom + ' a \u00E9t\u00E9 ajout\u00E9.');
			}
			ecrireComptes(l);
			formulaire.reset();
			rendre();
		});

		function ouvrir() {
			fermerAutresPanneaux(fermer);
			etat('');
			rendre();
			panneau.hidden = false;
			bouton.setAttribute('aria-expanded', 'true');
			placerPanneau(panneau, bouton);
		}
		function fermer() {
			panneau.hidden = true;
			bouton.setAttribute('aria-expanded', 'false');
		}

		fermeturesPanneaux.push(fermer);
		bouton.setAttribute('aria-haspopup', 'dialog');
		bouton.setAttribute('aria-expanded', 'false');
		bouton.addEventListener('click', function (e) {
			e.preventDefault();
			e.stopPropagation();
			if (panneau.hidden) { ouvrir(); } else { fermer(); }
		});
		$('.pa-fermer', panneau).addEventListener('click', fermer);
		panneau.addEventListener('click', function (e) { e.stopPropagation(); });
		document.addEventListener('click', function (e) {
			// Les clics envoyés à la liste Forumactif (invisible) ne ferment pas la boîte
			if (e.target && e.target.closest && e.target.closest('#notif_list, #fa_toolbar, #fa_notifications')) { return; }
			if (!panneau.hidden) { fermer(); }
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && !panneau.hidden) { fermer(); bouton.focus(); }
		});
		window.addEventListener('resize', function () { if (!panneau.hidden) { placerPanneau(panneau, bouton); } });
		// Le panneau change de hauteur quand on déplie « Ajouter » : on le replace
		$('.pc-ajout', panneau).addEventListener('toggle', function () { placerPanneau(panneau, bouton); });
	}

	/* ------------------------------------------------------------------
	   3. Musique (un clic pour lancer ou couper)
	   ------------------------------------------------------------------ */
	/* Ambiance sonore en couches : un bourdon (data-musique), une ambiance
	   de fond facultative (data-ambiance, ex. le vent) et des croassements
	   joués au hasard (data-corbeaux, adresses séparées par des virgules). */
	function initMusique() {
		var bouton = $('.musique-1740');
		if (!bouton) { return; }
		if (!CONFIG.musique) { bouton.hidden = true; return; }

		var volume = typeof CONFIG.volumeMusique === 'number' ? CONFIG.volumeMusique : 0.5;
		function piste(url, part) {
			var a = new Audio(url);
			a.loop = true;
			a.preload = 'none';
			a.volume = 0;
			return { audio: a, cible: Math.min(1, volume * part) };
		}
		var couches = [piste(CONFIG.musique, 1)];
		if (CONFIG.ambiance) { couches.push(piste(CONFIG.ambiance, 0.7)); }
		var corbeaux = (CONFIG.corbeaux || []).map(function (url) {
			var a = new Audio(url);
			a.preload = 'none';
			return a;
		});
		var enMarche = false;
		var minuterie = null;
		var prochainCorbeau = null;

		function fondu(monter, fin) {
			clearInterval(minuterie);
			var pas = 0;
			minuterie = setInterval(function () {
				pas++;
				var t = Math.min(1, pas / 40); // environ 2,4 secondes
				couches.forEach(function (c) {
					c.audio.volume = Math.max(0, Math.min(1, monter ? c.cible * t : c.audio.volume * (1 - t)));
				});
				if (t >= 1) { clearInterval(minuterie); if (fin) { fin(); } }
			}, 60);
		}

		function croasser() {
			if (!enMarche || !corbeaux.length) { return; }
			var a = corbeaux[Math.floor(Math.random() * corbeaux.length)];
			a.volume = Math.min(1, volume * (0.35 + Math.random() * 0.3)); // plus ou moins lointain
			a.currentTime = 0;
			var p = a.play();
			if (p && p.catch) { p.catch(function () {}); }
			// Parfois un second cri peu après, comme une réponse
			if (Math.random() < 0.3) {
				setTimeout(function () {
					if (!enMarche) { return; }
					var b = corbeaux[Math.floor(Math.random() * corbeaux.length)];
					if (b === a) { return; }
					b.volume = Math.min(1, volume * 0.3);
					b.currentTime = 0;
					var q = b.play();
					if (q && q.catch) { q.catch(function () {}); }
				}, 1500 + Math.random() * 2500);
			}
			planifierCorbeau();
		}
		function planifierCorbeau() {
			clearTimeout(prochainCorbeau);
			prochainCorbeau = setTimeout(croasser, 40000 + Math.random() * 50000); // 40 à 90 s
		}

		function etiquette(joue) {
			var texte = joue ? 'Couper l\u2019ambiance sonore' : 'Jouer l\u2019ambiance sonore';
			bouton.setAttribute('aria-pressed', joue ? 'true' : 'false');
			bouton.setAttribute('aria-label', texte);
			bouton.title = texte;
		}

		bouton.addEventListener('click', function () {
			if (enMarche) {
				enMarche = false;
				etiquette(false);
				clearTimeout(prochainCorbeau);
				fondu(false, function () { couches.forEach(function (c) { c.audio.pause(); }); });
			} else {
				enMarche = true;
				etiquette(true);
				couches.forEach(function (c) {
					var p = c.audio.play();
					if (p && p.catch) { p.catch(function () { enMarche = false; etiquette(false); }); }
				});
				fondu(true);
				// Premier cri assez tôt pour qu'on l'entende, puis au hasard
				clearTimeout(prochainCorbeau);
				prochainCorbeau = setTimeout(croasser, 12000 + Math.random() * 10000);
			}
		});
		// Pour couper l'ambiance quand une autre musique démarre (playlist d'un profil)
		window.couperAmbiance1740 = function () { if (enMarche) { bouton.click(); } };
	}

	/* ------------------------------------------------------------------
	   4. Accueil : courroux et rumeurs
	   ------------------------------------------------------------------ */
	// Humeur affichée à côté de la jauge de l'accueil, selon la moyenne des lieux (0 à 5)
	var HUMEURS_1740 = ['elles dorment', 'elles veillent', 'elles rôdent', 'elles s\u2019agitent', 'elles grondent', 'elles se déchaînent'];

	function initCourroux() {
		var jauge = $('#accueil-1740 .jauge');
		if (!jauge) { return; }
		function appliquer(niveau) {
			niveau = Math.max(0, Math.min(10, niveau));
			jauge.setAttribute('aria-label', 'Courroux des créatures : ' + niveau + ' sur 10');
			var cases = $$('span', jauge);
			cases.forEach(function (c, i) {
				c.classList.toggle('rempli', i < niveau);
				c.classList.toggle('braise', i === niveau - 1);
			});
			jauge.classList.toggle('fremit', niveau >= 5);
		}
		// En attendant le Veilleur (ou s'il ne répond pas) : le niveau écrit dans le template
		appliquer(parseInt(jauge.getAttribute('data-niveau'), 10) || 0);
		// Puis la moyenne de tous les lieux
		lireCourroux1740(function (niveaux) {
			var ids = Object.keys(niveaux);
			var m = moyenneCourroux1740(ids, niveaux);
			if (m === null) { return; }
			appliquer(Math.round(m * 2));
			jauge.title = 'Courroux : ' + (Math.round(m * 10) / 10).toString().replace('.', ',') + ' sur 5';
			var humeur = $('#accueil-1740 .courroux-humeur');
			if (humeur) { humeur.textContent = HUMEURS_1740[Math.max(0, Math.min(5, Math.round(m)))]; }
		});
	}

	// Rumeurs de l'accueil : celles du Veilleur (/exec?action=rumeurs, gardées 10 minutes),
	// sinon celles écrites dans le template. Une à la fois, en fondu.
	function initRumeurs() {
		var zone = $('#accueil-1740 .rumeurs-liste');
		if (!zone) { return; }
		var minuterie = null;
		function demarrer() {
			if (minuterie) { window.clearInterval(minuterie); minuterie = null; }
			var rumeurs = $$('.rumeur', zone);
			if (!rumeurs.length) { return; }
			if (mouvementReduit() || rumeurs.length === 1) {
				rumeurs.forEach(function (r) { r.classList.add('visible'); });
				return;
			}
			var i = 0;
			var duree = (CONFIG.dureeRumeur || 6) * 1000;
			function suivante() {
				if (mouvementReduit()) { return; } // animations réduites en cours de route : on fige la rumeur
				rumeurs.forEach(function (r, j) { r.classList.toggle('visible', j === i); });
				i = (i + 1) % rumeurs.length;
			}
			// Les rumeurs qui viennent d'être ajoutées à la page doivent d'abord être dessinées
			// invisibles : sans ce temps, la première apparaîtrait d'un coup, sans souffle
			void zone.offsetWidth;
			window.requestAnimationFrame(function () { window.requestAnimationFrame(suivante); });
			minuterie = window.setInterval(suivante, duree);
		}
		function poser(liste) {
			if (!liste || !liste.length) { return false; }
			var cle = liste.join('\n');
			var avant = zone.getAttribute('data-rumeurs');
			if (avant === cle) { return true; }
			zone.setAttribute('data-rumeurs', cle);
			// Rumeurs du template au chargement : remplacées sans attendre
			var visible = avant !== null ? $('.rumeur.visible', zone) : null;
			if (visible && !mouvementReduit()) {
				// Une rumeur est affichée : elle s'efface d'abord, puis la nouvelle liste prend sa place
				if (minuterie) { window.clearInterval(minuterie); minuterie = null; }
				visible.classList.remove('visible');
				window.setTimeout(function () { remplacer(liste); }, 1100);
				return true;
			}
			remplacer(liste);
			return true;
		}
		function remplacer(liste) {
			zone.innerHTML = '';
			liste.forEach(function (t) {
				var p = document.createElement('p');
				p.className = 'rumeur';
				p.textContent = t;
				zone.appendChild(p);
			});
			demarrer();
		}
		var garde = null;
		try { garde = JSON.parse(localStorage.getItem('rumeurs-1740') || 'null'); } catch (e) { /* rien */ }
		if (!(garde && poser(garde.l))) { demarrer(); }
		// Liste gardée 10 minutes ; une réponse vide n'est gardée qu'une minute
		if (garde && Date.now() - garde.t < ((garde.l && garde.l.length) ? 10 : 1) * 60 * 1000) { return; }
		var url = urlVeilleur1740('action=rumeurs');
		if (!url || !window.fetch) { return; }
		fetch(url).then(function (r) { return r.json(); }).then(function (d) {
			var l = d && d.ok && Array.isArray(d.rumeurs) ? d.rumeurs.filter(Boolean) : [];
			try { localStorage.setItem('rumeurs-1740', JSON.stringify({ t: Date.now(), l: l })); } catch (e) { /* rien */ }
			poser(l);
		}).catch(function () { /* le Veilleur ne répond pas : les rumeurs du template restent */ });
	}

	/* ------------------------------------------------------------------
	   5. Dates Forumactif \u2192 horodatage (pour trier les derniers écrits)
	   ------------------------------------------------------------------ */
	var MOIS = { jan: 0, 'fév': 1, fev: 1, mar: 2, avr: 3, mai: 4, juin: 5, juil: 6, 'aoû': 7, aou: 7, sep: 8, oct: 9, nov: 10, 'déc': 11, dec: 11 };

	function lireDate(texte) {
		if (!texte) { return 0; }
		var t = texte.toLowerCase();
		var heure = t.match(/(\d{1,2}):(\d{2})/);
		var h = heure ? parseInt(heure[1], 10) : 0;
		var m = heure ? parseInt(heure[2], 10) : 0;
		var d = new Date();
		if (t.indexOf('aujourd') > -1) { d.setHours(h, m, 0, 0); return d.getTime(); }
		if (t.indexOf('hier') > -1) { d.setDate(d.getDate() - 1); d.setHours(h, m, 0, 0); return d.getTime(); }
		var j = t.match(/(\d{1,2})\s+([a-zéû]+)\.?\s*(\d{4})?/);
		if (j) {
			var cleMois = j[2].slice(0, 4);
			var mois = MOIS[cleMois];
			if (mois === undefined) { mois = MOIS[j[2].slice(0, 3)]; }
			if (mois !== undefined) {
				var an = j[3] ? parseInt(j[3], 10) : d.getFullYear();
				return new Date(an, mois, parseInt(j[1], 10), h, m).getTime();
			}
		}
		return 0;
	}

	/* ------------------------------------------------------------------
	   6. Rangées de forums
	   ------------------------------------------------------------------ */
	var ICONES = window.FA_ICONES_1740 || null;
	try {
		if (ICONES && ICONES.nouveau) { localStorage.setItem('icones1740', JSON.stringify(ICONES)); }
		else { ICONES = JSON.parse(localStorage.getItem('icones1740') || '{}'); }
	} catch (e) { ICONES = ICONES || {}; }
	var ecrits = [];

	function memeImage(a, b) {
		if (!a || !b) { return false; }
		var fa = a.split('/').pop().split('?')[0];
		var fb = b.split('/').pop().split('?')[0];
		return a === b || (fa && fa === fb);
	}

	function preparerForum(li) {
		// État : nouveau, lu ou scellé (comparaison avec les icônes de la légende)
		var icone = li.getAttribute('data-icone') || '';
		var etat = 'lu';
		// 1) icônes de la légende ; 2) à défaut, le nom de l'image de Forumactif (forum_unread\u2026, \u2026_locked\u2026)
		if (memeImage(icone, ICONES.nouveau) || /unread|_new/i.test(icone)) { etat = 'nouveau'; }
		else if (memeImage(icone, ICONES.scelle) || /lock/i.test(icone)) { etat = 'scelle'; }
		li.classList.add('est-' + etat);

		// Identifiant du forum et vignette
		var lien = $('.forum-titre a', li);
		var id = lien ? (lien.getAttribute('href').match(/\/f(\d+)-/) || [])[1] : null;
		if (id) { li.setAttribute('data-forum', id); }
		var vignette = $('.forum-vignette', li);
		var vignettes = CONFIG.vignettes || {};
		if (vignette) {
			var src = (id && vignettes[id]) || CONFIG.vignetteParDefaut;
			if (src) {
				var img = document.createElement('img');
				img.src = src; img.alt = ''; img.loading = 'lazy';
				vignette.appendChild(img);
			}
		}

		// Sous-forums : on garde seulement les liens (Forumactif ajoute des virgules).
		// Selon la version, Forumactif les place dans SUBFORUMS ou dans LINKS : on cherche aux deux endroits.
		var sous = $('.forum-sous', li);
		var moderateurs = $('.forum-moderateurs', li);
		if (sous) {
			var liens = $$('a', sous);
			if (moderateurs) {
				$$('a', moderateurs).forEach(function (a) {
					if (/\/f\d+/.test(a.getAttribute('href') || '')) { liens.push(a); }
				});
				// S'il ne reste que des étiquettes (« Sous-forums : », virgules), on vide la zone
				if (!$$('a', moderateurs).filter(function (a) { return !/\/f\d+/.test(a.getAttribute('href') || ''); }).length) {
					moderateurs.innerHTML = '';
				}
			}
			sous.innerHTML = '';
			var romains = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
			liens.forEach(function (a, i) {
				a.className = '';
				a.setAttribute('data-numero', romains[i] || String(i + 1));
				sous.appendChild(a);
			});
		}

		// Dernier message : avatar, sujet, auteur · date, flèche
		var par = $('.dernier-par', li);
		var fleche = $('.dernier-fleche', li);
		var sujet = $('.dernier-sujet', li);
		var avatarImg = $('.dernier-avatar img', li);
		if (par) {
			var liensPar = $$('a', par);
			var auteur = null, message = null;
			liensPar.forEach(function (a) {
				var href = a.getAttribute('href') || '';
				if (/\/u\d+/.test(href)) { auteur = a; }
				else if (/\/t\d+/.test(href) || href.indexOf('#') > -1 || /\/viewtopic/.test(href)) { message = a; }
			});
			// Date = tout le texte, moins les liens (le pseudo peut être emballé dans un <span> ou <strong>)
			var copie = par.cloneNode(true);
			Array.prototype.forEach.call(copie.querySelectorAll('a, img'), function (n) { n.parentNode.removeChild(n); });
			var dateTexte = copie.textContent.replace(/\s+/g, ' ').replace(/\b(par|by)\s*$/i, '').replace(/^(par|by)\s+/i, '').trim();

			if (!auteur) {
				li.classList.add('sans-message');
				var ligneVide = $('.dernier-ligne', li);
				if (ligneVide) { ligneVide.innerHTML = '<span class="dernier-vide">Aucun écrit pour l\u2019instant</span>'; }
				placerEtat(li);
				return;
			}

			par.innerHTML = '';
			auteur.className = '';
			var zoneAuteur = document.createElement('span');
			zoneAuteur.className = 'dernier-auteur';
			zoneAuteur.appendChild(auteur);
			par.appendChild(zoneAuteur);
			if (dateTexte) {
				var zoneDate = document.createElement('span');
				zoneDate.className = 'dernier-date';
				zoneDate.textContent = dateTexte;
				par.appendChild(zoneDate);
			}
			if (fleche) {
				if (message) { fleche.href = message.href; }
				else if (sujet) { fleche.href = sujet.href; }
			}

			ecrits.push({
				titre: sujet ? sujet.textContent : '',
				titreComplet: sujet ? (sujet.getAttribute('title') || sujet.textContent) : '',
				lien: fleche ? fleche.href : (sujet ? sujet.href : '#'),
				auteur: auteur.textContent,
				lienAuteur: auteur.href,
				date: dateTexte,
				quand: lireDate(dateTexte),
				avatar: avatarImg ? avatarImg.src : ''
			});
		}
		placerEtat(li);
	}

	// Greffe : rosette + infos dans l'en-tête de la fiche ; statistiques sous l'auteur·e ; date courte
	function dateGreffe1740(texte) {
		var t = lireDate(texte);
		if (!t) { return String(texte || '').replace(/\s*(?:à|-|,)?\s*\d{1,2}[:h]\s?\d{2}.*$/i, '').trim(); }
		var d = new Date(t), auj = new Date();
		var jour = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
		var ecart = Math.round((jour(auj) - jour(d)) / 86400000);
		if (ecart === 0) { return 'Aujourd’hui'; }
		if (ecart === 1) { return 'Hier'; }
		var deux = function (n) { return (n < 10 ? '0' : '') + n; };
		return deux(d.getDate()) + '/' + deux(d.getMonth() + 1) + '/' + d.getFullYear();
	}
	function arrangerGreffe(li) {
		if ($('.greffe-tete-1740', li)) { return; }
		var etat = $(':scope > .etat-1740', li);
		var infos = $('.forum-infos', li);
		var tete = document.createElement('div');
		tete.className = 'greffe-tete-1740';
		if (etat) { tete.appendChild(etat); }
		if (infos) { tete.appendChild(infos); }
		li.insertBefore(tete, li.firstChild);
		var dernier = $('.forum-dernier', li);
		if (!dernier) { return; }
		// Une seule ligne de statistiques, dans la bande du bas
		var stats = $$('.forum-stats', li);
		var garde = $('.forum-stats', dernier) || stats[0];
		stats.forEach(function (s) { if (s !== garde) { s.remove(); } });
		var ligne = $('.dernier-ligne', dernier);
		var zone = $('.dernier-infos', dernier);
		if (!zone && ligne) {
			zone = document.createElement('div');
			zone.className = 'dernier-infos';
			while (ligne.firstChild) { zone.appendChild(ligne.firstChild); }
			ligne.appendChild(zone);
		}
		if (garde && zone) { zone.appendChild(garde); }
		var date = $('.dernier-date', dernier);
		if (date) { date.textContent = dateGreffe1740(date.textContent); }
	}

	// Accord des statistiques : « 1 sujet », « 0 sujet », « 2 sujets »
	function accorderStats(li) {
		$$('.forum-stats .nb', li).forEach(function (nb) {
			var mot = nb.nextElementSibling;
			var n = parseInt(nb.textContent.replace(/\D/g, ''), 10) || 0;
			if (mot && mot.classList.contains('mot') && n <= 1) { mot.textContent = mot.getAttribute('data-un'); }
		});
	}

	// Dans le Grimoire et le coin du feu, l'icône d'état va à côté de l'avatar du dernier posteur
	function placerEtat(li) {
		var ch = li.closest('.chapitre-1740');
		var g = ch ? ch.getAttribute('data-gabarit') : '';
		var premier = ch && $('.forum-1740', ch) === li;
		// Greffe : fiche en deux parties (en-tête, puis bande du dernier écrit avec les statistiques)
		if (g === 'greffe') { arrangerGreffe(li); return; }
		if (!((g === 'fondements' && premier) || g === 'feu')) { return; }
		var etat = $(':scope > .etat-1740', li);
		var ligne = $('.dernier-ligne', li);
		if (etat && ligne) { ligne.insertBefore(etat, ligne.firstChild); etat.style.display = 'block'; }
	}

	// Tuiles du Grimoire : liens directs vers des sujets
	function creerTuiles(li, tuiles) {
		var romains = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
		var zone = document.createElement('div');
		zone.className = 'tuiles-1740';
		tuiles.forEach(function (t, i) {
			var a = document.createElement('a');
			a.href = t.lien;
			var num = document.createElement('span');
			num.className = 'numero';
			num.textContent = romains[i] || String(i + 1);
			var nom = document.createElement('span');
			nom.textContent = t.titre;
			a.appendChild(num); a.appendChild(nom);
			zone.appendChild(a);
		});
		var infos = $('.forum-infos', li);
		var sous = $('.forum-sous', li);
		if (sous) { sous.style.display = 'none'; }
		if (infos) { infos.appendChild(zone); }
	}

	/* ------------------------------------------------------------------
	   7. Chapitres : gabarits, panneaux, bandeau
	   ------------------------------------------------------------------ */
	function creerPanneau(reglage, classeImage) {
		var a = document.createElement('a');
		a.className = 'chapitre-panneau';
		a.href = (reglage && reglage.lien) || '#';
		if (classeImage) { a.style.backgroundImage = classeImage; }
		var sous = document.createElement('span');
		sous.className = 'sous';
		sous.textContent = (reglage && reglage.sous) || '';
		a.appendChild(sous);
		if (reglage && reglage.titre) {
			var titre = document.createElement('span');
			titre.className = 'titre';
			titre.textContent = reglage.titre;
			a.appendChild(titre);
		}
		if (!reglage || !reglage.lien) { a.setAttribute('tabindex', '-1'); a.setAttribute('aria-hidden', 'true'); a.removeAttribute('href'); }
		if (reglage && reglage.image) { a.style.backgroundImage = 'url("' + reglage.image + '")'; }
		return a;
	}

	function initChapitres() {
		var chapitres = $$('.chapitre-1740');
		var reglages = CONFIG.chapitres || [];
		var surIndex = !$('.forum-tete-1740');
		chapitres.forEach(function (ch, i) {
			if (!surIndex) {
				// Page d'un forum : forme simple (Les Terres, sans gravure ni vignette)
				ch.setAttribute('data-gabarit', 'terres');
				ch.classList.add('chapitre-simple-1740');
				return;
			}
			var r = reglages[i] || {};
			var gabarit = r.gabarit || 'terres';
			ch.setAttribute('data-gabarit', gabarit);
			var surtitre = $('.chapitre-surtitre', ch);
			if (surtitre && r.surtitre) { surtitre.textContent = r.surtitre; }

			var corps = $('.chapitre-corps', ch);
			var liste = $('.chapitre-forums', ch);
			if (!corps || !liste) { return; }

			if (gabarit === 'fondements') {
				corps.appendChild(creerPanneau(r.panneau));
				var premier = $('.forum-1740', liste);
				if (premier && r.tuiles && r.tuiles.length) { creerTuiles(premier, r.tuiles); }
			} else if (gabarit === 'terres') {
				if (r.bandeau !== false) {
					var bandeau = document.createElement('div');
					bandeau.className = 'chapitre-bandeau';
					var p = document.createElement('p');
					p.textContent = r.bandeau || '';
					bandeau.appendChild(p);
					corps.insertBefore(bandeau, liste);
				}
			} else if (gabarit === 'feu') {
				corps.insertBefore(creerPanneau(r.panneau), liste);
				var droite = document.createElement('div');
				droite.className = 'feu-droite';
				corps.insertBefore(droite, liste);
				droite.appendChild(liste);
				var presences = $('#presences-1740');
				var legende = $('#legende-1740');
				if (presences) { droite.appendChild(presences); }
				if (legende) {
					// On rapatrie les liens « sujets actifs / top des posteurs » de l'index
					var zoneLiens = $('.liens', legende);
					$$('ul.linklist.bottom li:not(.rightside) a').forEach(function (a) {
						if (zoneLiens) { zoneLiens.appendChild(a); }
					});
					droite.appendChild(legende);
					initGroupesFeu(legende);
				}
			}
		});

		// Si aucun chapitre « feu » n'existe, on affiche les présences sous l'index
		var presencesOrphelines = $('#presences-source-1740 #presences-1740');
		var source = $('#presences-source-1740');
		if (presencesOrphelines && source) { source.style.display = 'block'; source.classList.add('boite-1740'); }

		$$('.forum-1740').forEach(function (li) { accorderStats(li); preparerForum(li); });
	}


	/* ------------------------------------------------------------------
	   Jauges de courroux des lieux (lues dans la feuille du Veilleur)
	   - chaque forum : moyenne de ses lieux (lui-même et ses sous-forums)
	   - chaque catégorie : moyenne de tous ses lieux, sous le titre
	   - page d'un forum : sous le titre, avant la description
	   Un niveau de lieu (0 à 5) remplit deux cases sur dix, comme la
	   jauge de l'accueil. Les niveaux sont gardés 10 minutes par onglet.
	   ------------------------------------------------------------------ */
	var URL_VEILLEUR_1740 = 'https://script.google.com/macros/s/AKfycbwuVFxD4laXJYMER58C8VThaA467bh9wqC_HMr8k9_XiHGEljJTVeY-6WomSCNYaYQQ_Q/exec';   // adresse /exec du Veilleur
	var JAUGES_CACHEES_1740 = [];   // numéros de forums dont la jauge n'est jamais affichée

	function lireCourroux1740(rappel) {
		var url = CONFIG.urlVeilleur || URL_VEILLEUR_1740;
		if (!url || !window.fetch) { return; }
		try {
			var garde = JSON.parse(sessionStorage.getItem('courroux-lieux-1740') || 'null');
			if (garde && Date.now() - garde.t < 10 * 60 * 1000) { rappel(garde.niveaux); return; }
		} catch (e) { /* stockage indisponible */ }
		fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=courroux')
			.then(function (r) { return r.json(); })
			.then(function (d) {
				if (!d || !d.ok || !d.lieux) { return; }
				var niveaux = {};
				d.lieux.forEach(function (l) { niveaux[l.id] = Number(l.niveau) || 0; });
				try { sessionStorage.setItem('courroux-lieux-1740', JSON.stringify({ t: Date.now(), niveaux: niveaux })); } catch (e) { /* rien */ }
				rappel(niveaux);
			})
			.catch(function () { /* le Veilleur ne répond pas : pas de jauge */ });
	}

	function moyenneCourroux1740(ids, niveaux) {
		var vus = {};
		var valeurs = [];
		ids.forEach(function (id) {
			id = String(id);
			if (vus[id] || JAUGES_CACHEES_1740.indexOf(parseInt(id, 10)) !== -1) { return; }
			vus[id] = true;
			if (Object.prototype.hasOwnProperty.call(niveaux, id)) { valeurs.push(niveaux[id]); }
		});
		if (!valeurs.length) { return null; }
		return valeurs.reduce(function (a, b) { return a + b; }, 0) / valeurs.length;
	}

	function jaugeCourroux1740(moyenne, grande) {
		var j = document.createElement('div');
		j.className = 'jauge-lieu-1740' + (grande ? ' grande' : '');
		var cases = Math.max(0, Math.min(10, Math.round(moyenne * 2)));
		var texte = 'Courroux : ' + (Math.round(moyenne * 10) / 10).toString().replace('.', ',') + ' sur 5';
		j.setAttribute('role', 'img');
		j.setAttribute('aria-label', texte);
		j.title = texte;
		for (var i = 0; i < 10; i++) {
			var c = document.createElement('span');
			if (i < cases) { c.className = 'rempli'; }
			if (i === cases - 1) { c.className += ' braise'; }
			j.appendChild(c);
		}
		if (cases >= 6) { j.classList.add('fremit'); }
		return j;
	}

	// Numéros d'un forum et de ses sous-forums (liens de la rangée)
	function idsDuForum1740(li) {
		var ids = [];
		if (li.getAttribute('data-forum')) { ids.push(li.getAttribute('data-forum')); }
		$$('.forum-sous a, .forum-moderateurs a', li).forEach(function (a) {
			var m = /\/f(\d+)-/.exec(a.getAttribute('href') || '');
			if (m) { ids.push(m[1]); }
		});
		return ids;
	}

	function initJaugesCourroux() {
		if (!$('.chapitre-1740') && !$('.forum-tete-1740')) { return; }
		lireCourroux1740(function (niveaux) {
			// 1. Chaque forum : jauge alignée avec son titre
			$$('.forum-1740').forEach(function (li) {
				if ($('.jauge-lieu-1740', li)) { return; }
				var titre = $('.forum-titre', li);
				var m = moyenneCourroux1740(idsDuForum1740(li), niveaux);
				if (!titre || m === null) { return; }
				var ligne = document.createElement('div');
				ligne.className = 'forum-ligne-titre-1740';
				titre.parentNode.insertBefore(ligne, titre);
				ligne.appendChild(titre);
				ligne.appendChild(jaugeCourroux1740(m, false));
			});

			// 2. Chaque catégorie de l'index : sous le titre et son ornement
			$$('.chapitre-1740').forEach(function (ch) {
				if (ch.classList.contains('chapitre-simple-1740')) { return; }
				var tete = $('.chapitre-tete', ch);
				if (!tete || $('.jauge-lieu-1740', tete)) { return; }
				var ids = [];
				$$('.forum-1740', ch).forEach(function (li) { ids = ids.concat(idsDuForum1740(li)); });
				var m = moyenneCourroux1740(ids, niveaux);
				if (m === null) { return; }
				tete.appendChild(jaugeCourroux1740(m, true));
			});

			// 3. Page d'un forum : sous le titre et son ornement, avant la description
			var teteForum = $('.forum-tete-1740');
			var idPage = (/\/f(\d+)-/.exec(location.pathname) || [])[1];
			if (teteForum && idPage && !$('.jauge-lieu-1740.grande', teteForum)) {
				var ids = [idPage];
				$$('.sous-forums-1740 .forum-1740', teteForum).forEach(function (li) { ids = ids.concat(idsDuForum1740(li)); });
				var m = moyenneCourroux1740(ids, niveaux);
				if (m === null) { return; }
				var jauge = jaugeCourroux1740(m, true);
				var ornement = $('.ornement-1740', teteForum);
				var desc = $('.forum-desc-1740', teteForum);
				if (ornement) { ornement.parentNode.insertBefore(jauge, ornement.nextSibling); }
				else if (desc) { desc.parentNode.insertBefore(jauge, desc); }
			}
		});
	}

	/* ------------------------------------------------------------------
	   Bande des groupes (coin du feu) : rune, nom, description au survol.
	   Les liens viennent de la légende des groupes de Forumactif ; les
	   données peuvent être remplacées par window.GROUPES_1740.
	   ------------------------------------------------------------------ */
	var GROUPES_1740 = window.GROUPES_1740 || [
		{ nom: 'La Paille', entite: "L'Affamée", couleur: '#C9B27A', rune: 'M6 2 L3 5 L6 8 M8 6 L11 9 L8 12' },
		{ nom: "L'Épine", entite: 'Le Couvert', couleur: '#58836A', rune: 'M5 1.5 V12.5 M5 4.5 L9 7 L5 9.5' },
		{ nom: 'Le Givre', entite: "L'Hivernant", couleur: '#9198A6', rune: 'M7 1.5 V12.5' },
		{ nom: 'La Coupe', entite: 'La Puiseuse', couleur: '#6E95AE', rune: 'M5 1.5 V12.5 M5 1.5 L9.5 5.5' },
		{ nom: 'La Clé', entite: 'Le Seuil', couleur: '#D4845A', rune: 'M2.5 3 V11 L11.5 3 V11 Z' },
		{ nom: 'Mains nues', entite: '', couleur: '#A87A88', rune: 'M3.5 1.5 V12.5 M10.5 1.5 V12.5 M3.5 1.5 L10.5 7 M10.5 1.5 L3.5 7' }
	];
	var GROUPES_DEFAUT_1740 = 'Survolez un groupe pour connaître son pacte.';
	function normaliserNom1740(t) {
		return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, "'").replace(/\s+/g, ' ').trim().toLowerCase().replace(/^(la |le |les |l')/, '');
	}
	function initGroupesFeu(legende) {
		if (!legende || $('.gf-1740', legende)) { return; }
		var liens = {};
		$$('.groupes a', legende).forEach(function (a) { liens[normaliserNom1740(a.textContent)] = a; });
		var bande = document.createElement('div');
		bande.className = 'gf-1740';
		var liste = document.createElement('div');
		liste.className = 'gf-liste-1740';
		var desc = document.createElement('p');
		desc.className = 'gf-desc-1740';
		desc.setAttribute('aria-live', 'polite');
		desc.textContent = GROUPES_DEFAUT_1740;
		GROUPES_1740.forEach(function (g) {
			var a = liens[normaliserNom1740(g.nom)];
			var el = document.createElement(a ? 'a' : 'span');
			if (a) { el.href = a.getAttribute('href'); }
			el.className = 'gf-groupe-1740';
			el.style.setProperty('--gf', g.couleur);
			el.innerHTML = '<span class="gf-losange-1740" aria-hidden="true"><svg viewBox="0 0 14 14"><path d="' + echapper(g.rune) + '"></path></svg></span><span class="gf-nom-1740">' + echapper(g.nom) + '</span>';
			var texte = g.entite
				? 'Regroupe les villageois et villageoises ayant un pacte avec <b style="color:' + echapper(g.couleur) + '">' + echapper(g.entite) + '</b>.'
				: "Regroupe les villageois et villageoises qui n'ont conclu aucun pacte.";
			var montrer = function () { desc.innerHTML = texte; el.classList.add('actif'); };
			var cacher = function () { desc.textContent = GROUPES_DEFAUT_1740; el.classList.remove('actif'); };
			el.addEventListener('mouseenter', montrer);
			el.addEventListener('mouseleave', cacher);
			el.addEventListener('focus', montrer);
			el.addEventListener('blur', cacher);
			liste.appendChild(el);
		});
		bande.appendChild(liste);
		bande.appendChild(desc);
		legende.appendChild(bande);
		legende.classList.add('a-groupes-1740');
	}

	/* ------------------------------------------------------------------
	   8. Derniers écrits (construits à partir des derniers messages de chaque forum)
	   ------------------------------------------------------------------ */
	function echapper(s) {
		return String(s).replace(/[&<>"']/g, function (c) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
		});
	}

	function initDerniersEcrits() {
		var zone = $('#accueil-1740 .derniers');
		if (!zone) { return; }
		ecrits.sort(function (a, b) { return b.quand - a.quand; });
		var liste = ecrits.slice(0, CONFIG.nbDerniersEcrits || 6);
		if (!liste.length) {
			zone.innerHTML = '<p class="derniers-vide">Rien n\u2019a encore été écrit.</p>';
			return;
		}
		zone.innerHTML = liste.map(function (e) {
			var avatar = e.avatar
				? '<span class="avatar-rond-1740"><img src="' + echapper(e.avatar) + '" alt="" loading="lazy"></span>'
				: '<span class="avatar-rond-1740" aria-hidden="true"></span>';
			return '<div class="ecrit">' + avatar +
				'<div class="ecrit-infos"><a class="ecrit-titre" href="' + echapper(e.lien) + '" title="' + echapper(e.titreComplet) + '">' + echapper(e.titre) + '</a>' +
				'<span class="ecrit-meta">' + echapper(e.auteur) + ' · ' + echapper(dateCourte1740(e.date)) + '</span></div>' +
				'<a class="ecrit-fleche" href="' + echapper(e.lien) + '" aria-label="Aller au dernier message">\u2192</a></div>';
		}).join('');
	}

	/* ------------------------------------------------------------------
	   9. Présences : statistiques et dernière venue (lues dans le pied de page)
	   ------------------------------------------------------------------ */
	// Sur une page de profil, trouve l'image qui est vraiment l'avatar :
	// on écarte les icônes (genre, rang, boutons, émoticônes) et on favorise
	// les images marquées « avatar » ou portant le pseudo du membre.
	function choisirAvatar(doc, pseudo) {
		var meilleure = null, meilleurScore = 0;
		var nom = pseudo.toLowerCase();
		Array.prototype.forEach.call(doc.querySelectorAll('img'), function (img) {
			var src = (img.getAttribute('src') || '').toLowerCase();
			var alt = (img.getAttribute('alt') || '').toLowerCase();
			var classes = ((img.className || '') + ' ' + (img.parentElement ? img.parentElement.className : '')).toLowerCase();
			if (!src || /gender|genre|sexe|male|female|rank|rang|icon|ion-|smilies|smiley|emoji|button|bouton|logo|pixel|spacer|blank/.test(src + ' ' + classes)) { return; }
			var w = parseInt(img.getAttribute('width'), 10) || 0;
			var h = parseInt(img.getAttribute('height'), 10) || 0;
			if ((w && w < 40) || (h && h < 40)) { return; }
			var score = 1;
			if (/avatar/.test(src + ' ' + classes + ' ' + alt)) { score += 5; }
			if (nom && alt.indexOf(nom) > -1) { score += 4; }
			if (img.closest('#profile-advanced-right, .profile-avatar, .mod-login-avatar, .module')) { score += 2; }
			if (/\.gif(\?|$)/.test(src)) { score -= 1; }
			if (score > meilleurScore) { meilleurScore = score; meilleure = img; }
		});
		return meilleurScore >= 3 ? meilleure : null;
	}

	function initStatistiques() {
		var bloc = $('#presences-1740');
		if (!bloc) { return; }
		var texte = document.body.textContent || '';
		var messages = texte.match(/total de\s*([\d\s .]+)\s*messages?/i);
		var membres = texte.match(/avons\s*([\d\s .]+)\s*membres?/i);
		if (messages) { $('[data-stat="messages"]', bloc).textContent = messages[1].replace(/\D/g, ''); }
		if (membres) { $('[data-stat="membres"]', bloc).textContent = membres[1].replace(/\D/g, ''); }

		// Dernière inscription : on cherche le lien qui suit « plus récent »
		var cible = null;
		$$('a[href*="/u"]').forEach(function (a) {
			if (cible || a.closest('#presences-1740') || a.closest('.chapitre-1740') || a.closest('#accueil-1740')) { return; }
			var parent = a.parentElement;
			for (var n = 0; n < 3 && parent; n++) {
				if (/plus r[ée]cent/i.test(parent.textContent)) { cible = a; break; }
				parent = parent.parentElement;
			}
		});
		var venue = $('.venue', bloc);
		if (!cible || !venue) { if (venue) { venue.style.display = 'none'; } return; }

		var lienNom = $('.venue-nom a', venue);
		lienNom.textContent = cible.textContent.trim();
		lienNom.href = cible.href;
		$('.venue-bienvenue', venue).href = cible.href;

		// Avatar : lu sur la page de profil (gardé en mémoire pour la session)
		var cle = 'avatar1740b_' + cible.getAttribute('href');
		var enCache = null;
		try { enCache = window.sessionStorage.getItem(cle); } catch (e) { enCache = null; }
		var img = $('.venue-ligne img', venue);
		if (enCache) { img.src = enCache; return; }
		fetch(cible.href, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
			var doc = new DOMParser().parseFromString(html, 'text/html');
			var trouve = choisirAvatar(doc, cible.textContent.trim());
			if (trouve && trouve.getAttribute('src')) {
				img.src = trouve.getAttribute('src');
				try { window.sessionStorage.setItem(cle, img.src); } catch (e) { /* rien */ }
			}
		}).catch(function () { /* l'image de remplacement reste */ });
	}

	/* ------------------------------------------------------------------
	   10. Pied de page : on masque le bandeau de statistiques de Forumactif
	       (déjà affiché dans le coin du feu). Les liens légaux restent visibles.
	   ------------------------------------------------------------------ */
	function nettoyerPresents() {
		var zone = $('#presences-1740 .presents');
		if (!zone) { return; }
		var liens = $$('a', zone);
		zone.innerHTML = '';
		liens.forEach(function (a, i) {
			if (i) { zone.appendChild(document.createTextNode(', ')); }
			zone.appendChild(a);
		});
	}

	// Les liens de recherche (nouveaux messages, sans réponse\u2026) rejoignent le bas de l'accueil
	function deplacerRaccourcis() {
		var liste = $('ul.linklist.top');
		var accueil = $('#accueil-1740');
		if (liste && accueil) { accueil.appendChild(liste); }
	}

	function initPied() {
		// Sur l'index, les statistiques sont déjà dans le coin du feu : on masque le bandeau natif
		if ($('#presences-1740')) { document.documentElement.classList.add('index-1740'); }
	}


	/* ------------------------------------------------------------------
	   Page d'un sujet
	   - surtitre du bloc de titre : nom du forum (dernier lien du fil d'Ariane)
	   - dates des messages : « Mar 20 Oct 2026 - 17:23 » devient
	     « Le 20 octobre 2026, à 17 h 23 »
	   ------------------------------------------------------------------ */
	var MOIS_1740 = { jan: 'janvier', 'fév': 'février', fev: 'février', mar: 'mars', avr: 'avril', mai: 'mai', juin: 'juin', juil: 'juillet', 'aoû': 'août', aou: 'août', sep: 'septembre', sept: 'septembre', oct: 'octobre', nov: 'novembre', 'déc': 'décembre', dec: 'décembre' };

	function heure1740(h, m) { return parseInt(h, 10) + ' h ' + m; }

	function dateLongue1740(texte) {
		var t = texte.replace(/\s+/g, ' ').trim();
		var r = t.match(/^(?:[A-Za-zÀ-ÿ]+\.?\s+)?(\d{1,2})\s+([A-Za-zÀ-ÿ]+)\.?\s+(\d{4})\s*-\s*(\d{1,2}):(\d{2})$/);
		if (r) {
			var mois = MOIS_1740[r[2].toLowerCase()];
			if (mois) { return 'Le ' + parseInt(r[1], 10) + (r[1] === '1' || r[1] === '01' ? 'er' : '') + ' ' + mois + ' ' + r[3] + ', à ' + heure1740(r[4], r[5]); }
		}
		r = t.match(/^(Aujourd'hui|Hier)\s+à\s+(\d{1,2}):(\d{2})$/i);
		if (r) { return r[1].charAt(0).toUpperCase() + r[1].slice(1).toLowerCase() + ', à ' + heure1740(r[2], r[3]); }
		return null;
	}

	function initSujet() {
		var surtitre = $('.sujet-surtitre-1740');
		if (surtitre) {
			var liens = $$('.ariane-1740 a.nav');
			if (liens.length > 1) { surtitre.textContent = liens[liens.length - 1].textContent.trim(); }
		}
		// « Surveiller les réponses de ce sujet » / « Arrêter de surveiller ce sujet » : libellés courts
		$$('.surveiller-1740 a').forEach(function (a) {
			var t = a.textContent.trim().toLowerCase();
			if (!t) { return; }
			a.title = a.textContent.trim();
			a.textContent = /^arr/.test(t) ? 'Ne plus surveiller' : 'Surveiller';
		});
		// Fiche des messages : le champ Visuel devient l'image sous le portrait (200 px de large),
		// et chaque champ garde son nom visible (Forumactif le perd quand le champ est obligatoire)
		$$('.post-1740').forEach(function (post) {
			$$('.champ-1740', post).forEach(function (ch) {
				var nomEl = $('.champ-nom', ch);
				var valEl = $('.champ-valeur', ch) || ch;
				var nom = cleChamp1740(nomEl ? nomEl.textContent : '');
				if (nom === 'visuel') {
					var lien = $('a[href]', valEl);
					var url = adresseSure1740(lien ? lien.getAttribute('href') : (valEl.textContent.match(/https?:\/\/\S+/) || [''])[0]);
					var portrait = $('.fiche-portrait-1740', post);
					if (url && portrait && !$('.visuel-msg-1740', post)) {
						var v = document.createElement('div');
						v.className = 'visuel-msg-1740';
						v.innerHTML = '<img src="' + echapper(url) + '" alt="" loading="lazy">';
						portrait.parentNode.insertBefore(v, portrait.nextSibling);
					}
					ch.remove();
					return;
				}
				if (nomEl && nom && !$('.label > span', nomEl)) {
					var propre = nomEl.textContent.replace(/[*:]/g, '').trim();
					nomEl.innerHTML = '<span class="label"><span>' + echapper(propre) + '</span></span>';
				}
			});
		});
		$$('.post-1740 .topic-date').forEach(function (el) {
			// Seul le premier n\u0153ud texte contient la date (le reste : votes éventuels)
			var n = el.firstChild;
			while (n && !(n.nodeType === 3 && n.nodeValue.trim())) { n = n.nextSibling; }
			if (!n) { return; }
			var longue = dateLongue1740(n.nodeValue);
			if (longue) { n.nodeValue = longue; el.title = n.nodeValue; }
		});
	}


	/* ------------------------------------------------------------------
	   Éditeur (SCEditor) : la zone de texte en mode visuel est une petite
	   page à part (iframe) que le CSS du forum n'atteint pas. On lui donne
	   le fond, la police et les couleurs du thème.
	   ------------------------------------------------------------------ */
	function habillerEditeur(cadre) {
		var doc;
		try { doc = cadre.contentDocument; } catch (e) { return; }
		if (!doc || !doc.head || !doc.body || doc.getElementById('style-1740')) { return; }
		var css = getComputedStyle(document.documentElement);
		function v(nom, defaut) { return (css.getPropertyValue(nom) || '').trim() || defaut; }
		var police = doc.createElement('link');
		police.rel = 'stylesheet';
		police.href = 'https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,400;0,500;1,400&display=swap';
		doc.head.appendChild(police);
		var style = doc.createElement('style');
		style.id = 'style-1740';
		style.textContent =
			'html,body{background:' + v('--fond-nuit', '#0E0D0A') + ' !important;}' +
			'body{margin:0;padding:12px 14px;color:' + v('--texte', '#DDD6C6') + ';font-family:Alegreya,Georgia,serif;font-size:16px;line-height:1.6;}' +
			'a{color:' + v('--accent-lien', '#B3BA98') + ';}' +
			'blockquote,code,pre{background:rgba(255,255,255,0.04);border:1px solid ' + v('--ligne', '#3A352B') + ';}' +
			'::selection{background:rgba(' + v('--accent-rgb', '124,132,102') + ',0.45);}';
		doc.head.appendChild(style);
	}

	function initEditeur() {
		var essais = 0;
		var minuterie = setInterval(function () {
			essais++;
			var cadres = $$('.sceditor-container iframe');
			cadres.forEach(function (cadre) {
				habillerEditeur(cadre);
				if (!cadre.dataset.ecoute1740) {
					cadre.dataset.ecoute1740 = '1';
					// SCEditor recrée parfois le contenu (changement de mode) : on rhabille
					cadre.addEventListener('load', function () { habillerEditeur(cadre); });
				}
			});
			// Liste des smileys de la page « Poster » : elle aussi est une petite page à part
			$$('#smiley-box iframe').forEach(function (cadre) {
				if (!cadre.dataset.ecoute1740) {
					cadre.dataset.ecoute1740 = '1';
					// La liste des smileys se recharge (« Voir plus de smileys ») : on rhabille à chaque fois
					cadre.addEventListener('load', function () { var d = cadre.contentDocument; if (d) { var v = d.getElementById('style-1740'); if (v) { v.remove(); } } essais = 0; });
				}
				var doc;
				try { doc = cadre.contentDocument; } catch (e) { return; }
				if (!doc || !doc.head || doc.getElementById('style-1740')) { return; }
				var st = doc.createElement('style');
				st.id = 'style-1740';
				st.textContent = 'html,body,table,td,div{background:transparent !important;border-color:rgba(255,255,255,0.08) !important;}body{color:#A9A190;scrollbar-width:thin;scrollbar-color:#4A4536 transparent;}';
				doc.head.appendChild(st);
				cadre.style.background = 'transparent';
			});
			if (essais > 20 && !$('#smiley-box iframe')) { clearInterval(minuterie); }
		}, 500);
		// Retour au mode visuel après le mode source
		document.addEventListener('click', function (e) {
			if (e.target.closest && e.target.closest('.sceditor-button-source')) {
				setTimeout(function () { $$('.sceditor-container iframe').forEach(habillerEditeur); }, 100);
			}
		});
	}


	/* ------------------------------------------------------------------
	   Page d'un forum : liste des sujets
	   - surtitre : la catégorie (avant-dernier lien du fil d'Ariane)
	   - état de chaque sujet (nouveau, lu, verrouillé, annonce, note)
	   - les notes sont séparées des annonces dans un groupe « Épinglés »
	   ------------------------------------------------------------------ */
	function initListe() {
		var surtitre = $('.forum-tete-1740 .sujet-surtitre-1740');
		var liens = $$('.forum-page-1740 .ariane-1740 a.nav');
		if (surtitre && liens.length > 1) { surtitre.textContent = liens[liens.length - 2].textContent.trim(); }

		// « Utilisateurs parcourant actuellement ce forum : » \u2192 seulement les noms
		var parcourent = $('.parcourent-texte-1740');
		if (parcourent) {
			var premier = parcourent.firstChild;
			while (premier && !(premier.nodeType === 3 && premier.nodeValue.trim())) { premier = premier.nextSibling; }
			if (premier && /:\s*$/.test(premier.nodeValue)) { premier.nodeValue = ''; }
		}

		var I = window.FA_SUJETS_1740 || {};
		try { if (I.lu) { localStorage.setItem('sujets1740', JSON.stringify(I)); } } catch (e) {}
		function parmi(liste, src) { return (liste || []).some(function (x) { return memeImage(src, x); }); }
		function etatDe(li) {
			var src = li.getAttribute('data-icone') || '';
			var type = ($('.sujet-type-1740', li) || {}).textContent || '';
			if (/annonce/i.test(type) || parmi(I.annonce, src)) { return 'annonce'; }
			if (/note|post-it|épingl/i.test(type) || parmi(I.epingle, src)) { return 'epingle'; }
			if (parmi(I.scelle, src) || /lock/i.test(src)) { return 'scelle'; }
			if (parmi(I.nouveau, src) || /unread|_new/i.test(src)) { return 'nouveau'; }
			return 'lu';
		}
		$$('.sujet-1740').forEach(function (li) { li.classList.add('est-' + etatDe(li)); });

		// Groupes : on reconstruit Annonces, Épinglés et Sujets d'après le type de chaque sujet,
		// quel que soit le regroupement fait par Forumactif
		$$('.groupes-1740').forEach(function (conteneur) {
			var groupes = $$('.groupe-1740', conteneur);
			if (!groupes.length) { return; }
			var rangees = $$('.sujet-1740', conteneur);
			if (!rangees.length) { return; }
			var modele = groupes[0].cloneNode(true);
			$$('.sujet-1740, .sujet-vide-1740', modele).forEach(function (li) { li.remove(); });
			var ordre = [
				{ nom: 'Annonces', classe: 'est-annonce' },
				{ nom: 'Épinglés', classe: 'est-epingle' },
				{ nom: 'Sujets', classe: null }
			];
			var nouveaux = [];
			ordre.forEach(function (o) {
				var lot = rangees.filter(function (li) {
					var special = li.classList.contains('est-annonce') || li.classList.contains('est-epingle');
					return o.classe ? li.classList.contains(o.classe) : !special;
				});
				if (!lot.length) { return; }
				var g = modele.cloneNode(true);
				var nom = $('.groupe-nom-1740', g);
				if (nom) { nom.textContent = o.nom; }
				var liste = $('.groupe-liste-1740', g);
				lot.forEach(function (li) { liste.appendChild(li); });
				nouveaux.push(g);
			});
			groupes.forEach(function (g) { g.remove(); });
			nouveaux.forEach(function (g) { conteneur.appendChild(g); });
		});

		// Numéros de pages d'un sujet : seulement les liens, sans « Aller à la page »
		$$('.mini-pages-1740').forEach(function (z) {
			var liensPages = $$('a', z).filter(function (a) { return /\d/.test(a.textContent); });
			z.innerHTML = '';
			liensPages.forEach(function (a) { z.appendChild(a); });
		});
	}


	/* ------------------------------------------------------------------
	   Barre de progression (messages, pages) : construite à partir de
	   <span data-part="25" data-etat="fait">Nom</span>
	   ------------------------------------------------------------------ */
	function initProgression() {
		$$('.progression-1740').forEach(function (bloc) {
			if (bloc.classList.contains('prete-1740')) { return; }
			var etapes = $$('span[data-part]', bloc).map(function (s) {
				var etat = (s.getAttribute('data-etat') || 'avenir').trim().toLowerCase();
				return { nom: s.textContent.trim(), part: parseFloat(s.getAttribute('data-part')) || 0, etat: etat };
			});
			var total = etapes.reduce(function (t, e) { return t + (e.etat === 'fait' ? e.part : 0); }, 0);
			var titre = bloc.getAttribute('data-titre') || 'Avancement';
			var html = '<div class="p-tete"><span class="p-titre">' + echapper(titre) + '</span><span class="p-total">' + Math.round(total) + ' %</span></div>';
			html += '<div class="p-barre" aria-hidden="true">' + etapes.map(function (e) {
				return '<span class="p-seg ' + e.etat + '" style="--part:' + e.part + '" title="' + echapper(e.nom) + ' · ' + e.part + ' %"></span>';
			}).join('') + '</div>';
			html += '<div class="p-legende">' + etapes.map(function (e) {
				return '<span class="p-item ' + e.etat + '">' + echapper(e.nom) + ' <b>' + e.part + ' %</b></span>';
			}).join('') + '</div>';
			bloc.innerHTML = html; // retire aussi les <br> ajoutés par Forumactif
			bloc.setAttribute('role', 'group');
			bloc.setAttribute('aria-label', titre + ' : ' + Math.round(total) + ' %');
			bloc.classList.add('prete-1740');
		});
	}


	/* ------------------------------------------------------------------
	   Correspondance (messagerie) : dossiers, titres, état des lettres
	   ------------------------------------------------------------------ */
	var DOSSIERS_1740 = {
		inbox: { onglet: 'Reçues', titre: 'Lettres reçues' },
		sentbox: { onglet: 'Envoyées', titre: 'Lettres envoyées' },
		outbox: { onglet: 'En partance', titre: 'Lettres en partance' },
		savebox: { onglet: 'Conservées', titre: 'Lettres conservées' }
	};

	function initLettres() {
		var m = location.search.match(/[?&]folder=(\w+)/);
		var dossier = m && DOSSIERS_1740[m[1]] ? m[1] : 'inbox';

		// Onglets : libellés courts, dossier actif marqué
		$$('.onglet-l-1740').forEach(function (li) {
			var cle = li.getAttribute('data-dossier');
			var d = DOSSIERS_1740[cle];
			var lien = $('a', li);
			if (d) {
				if (lien) {
					Array.prototype.slice.call(lien.childNodes).forEach(function (n) { if (n.nodeType === 3) { n.remove(); } });
					lien.appendChild(document.createTextNode(d.onglet));
				}
				else {
					// Dossier courant affiché sans lien par Forumactif : on garde l'icône, on remplace le texte
					Array.prototype.slice.call(li.childNodes).forEach(function (n) { if (n.nodeType === 3 && n.nodeValue.trim()) { n.nodeValue = d.onglet; } });
				}
			}
			if (cle === dossier) { li.setAttribute('aria-current', 'page'); li.classList.add('actif'); }
			// Les icônes vont dans le lien pour être cliquables
			var ico = $(':scope > svg', li);
			if (ico && lien) { lien.insertBefore(ico, lien.firstChild); }
		});

		// Losange qui glisse sous le dossier actif
		placerMarqueOnglets();

		// Titre de la boîte
		var titre = $('.lettres-titre-1740');
		if (titre && !titre.textContent.trim().replace(/^Lettres$/, '')) { titre.textContent = DOSSIERS_1740[dossier].titre; }

		// « Votre boîte de réception est pleine à 2% » \u2192 « Coffret rempli à 2 % »
		$$('.coffret-1740').forEach(function (c) {
			if (c.classList.contains('dossier-1740')) { c.textContent = DOSSIERS_1740[dossier].titre; return; }
			var pct = c.textContent.match(/(\d+)\s*%/);
			if (pct) { c.textContent = 'Coffret rempli à ' + pct[1] + ' %'; }
		});

		// État de chaque lettre d'après l'icône de Forumactif
		$$('.lettre-1740').forEach(function (li) {
			var src = (li.getAttribute('data-icone') || '').toLowerCase();
			var etat = 'lue';
			if (/new|unread|non_?lu/.test(src) || $('strong', $('.lettre-infos-1740', li) || li)) { etat = 'non-lue'; }
			else if (/repl|answer|repondu|reponse/.test(src)) { etat = 'repondue'; }
			li.classList.add('est-' + etat);
		});

		// Dates en toutes lettres
		$$('.lettre-date-1740').forEach(function (el) {
			var longue = dateLongue1740(el.textContent);
			if (longue) { el.title = el.textContent.trim(); el.textContent = longue; }
		});

		// Lettre ouverte : « Correspondance de [expéditeur] », « A » \u2192 « à »
		var lue = $('.lettre-lue-1740');
		if (lue) {
			var exp = $('.lettre-expediteur-1740', lue);
			var sur = $('.lettres-surtitre-1740');
			if (exp && sur && exp.textContent.trim()) { sur.textContent = 'Correspondance de ' + exp.textContent.trim(); }
			var deA = $('.lettre-de-a-1740', lue);
			if (deA) {
				Array.prototype.slice.call(deA.childNodes).forEach(function (n) {
					if (n.nodeType === 3) { n.nodeValue = n.nodeValue.replace(/(^|\s)A(\s|$)/, '$1à$2'); }
				});
			}
		}
		// Correspondance précédente : on retire le grand titre de Forumactif
		$$('.historique-1740 h1, .historique-1740 h2, .historique-1740 .h3, .historique-1740 .page-title').forEach(function (h) {
			if (/historique/i.test(h.textContent)) { h.remove(); }
		});

		// Citer, Modifier, Profil : du texte à la place des petites images
		[['.lettre-citer-1740', 'Citer'], ['.lettre-modifier-1740', 'Modifier'], ['.lettre-profil-1740', 'Profil']].forEach(function (p) {
			$$(p[0]).forEach(function (zone) {
				var a = $('a', zone);
				if (!a) { zone.remove(); return; }
				a.textContent = p[1];
			});
		});
	}


	function placerMarqueOnglets() {
		var ul = $('.onglets-l-1740');
		var actif = $('.onglet-l-1740.actif');
		if (!ul || !actif) { return; }
		var marque = $('.onglets-marque-1740', ul);
		if (!marque) {
			marque = document.createElement('span');
			marque.className = 'onglets-marque-1740';
			marque.setAttribute('aria-hidden', 'true');
			ul.appendChild(marque);
		}
		marque.style.left = (actif.offsetLeft + actif.offsetWidth / 2) + 'px';
	}

	// Changer de dossier sans recharger la page (seulement depuis la boîte aux lettres)
	function initOngletsLettres() {
		// Le losange se recale une fois les polices chargées, et au redimensionnement
		window.addEventListener('load', placerMarqueOnglets);
		window.addEventListener('resize', placerMarqueOnglets);
		if (document.fonts && document.fonts.ready) { document.fonts.ready.then(placerMarqueOnglets); }
		if (!$('form[name="privmsg_list"]') || !window.fetch || !window.DOMParser) { return; }
		document.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('.onglet-l-1740 a');
			if (!a || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
			e.preventDefault();
			chargerDossier(a.href, true);
		});
		window.addEventListener('popstate', function () { chargerDossier(location.href, false); });
	}

	function chargerDossier(url, memoriser) {
		var liste = $('.lettres-1740');
		if (!liste) { location.href = url; return; }
		// Le losange part tout de suite vers l'onglet cliqué
		var cle = (url.match(/[?&]folder=(\w+)/) || [])[1] || 'inbox';
		$$('.onglet-l-1740').forEach(function (li) {
			var oui = li.getAttribute('data-dossier') === cle;
			li.classList.toggle('actif', oui);
			if (oui) { li.setAttribute('aria-current', 'page'); } else { li.removeAttribute('aria-current'); }
		});
		placerMarqueOnglets();
		liste.classList.add('charge-1740');
		fetch(url, { credentials: 'same-origin' })
			.then(function (r) { return r.text(); })
			.then(function (html) {
				var doc = new DOMParser().parseFromString(html, 'text/html');
				var nouvelle = doc.querySelector('.lettres-1740');
				if (!nouvelle) { location.href = url; return; }
				liste.parentNode.replaceChild(document.importNode(nouvelle, true), liste);
				var coffret = doc.querySelector('.coffret-1740');
				var ici = $('.coffret-1740');
				if (ici) { ici.innerHTML = coffret ? coffret.innerHTML : ''; }
				var titre = $('.lettres-titre-1740');
				if (titre) { titre.textContent = 'Lettres'; }
				// Onglets : Forumactif écrit le dossier courant sans lien ; on reprend leur nouvelle version
				$$('.onglet-l-1740').forEach(function (li) {
					var neuf = doc.querySelector('.onglet-l-1740[data-dossier="' + li.getAttribute('data-dossier') + '"]');
					if (neuf) { li.innerHTML = neuf.innerHTML; }
				});
				if (memoriser) { history.pushState({}, '', url); }
				initLettres();
			})
			.catch(function () { location.href = url; });
	}

	// Page « Poster » utilisée pour une lettre : titres de la correspondance
	function titresEcriture() {
		// Historique d'une correspondance sous le formulaire : titre du thème
		$$('.revue-zone-1740 h1, .revue-zone-1740 h2, .revue-zone-1740 .h3, .revue-zone-1740 .page-title').forEach(function (h) {
			if (/historique/i.test(h.textContent)) { h.textContent = 'Correspondance précédente'; h.className = 'revue-titre-1740'; }
		});
		var h1 = $('.ecriture-tete-1740 h1.page-title');
		if (!h1) { return; }
		var t = h1.textContent.trim();
		if (/message priv/i.test(t)) {
			h1.textContent = /r[ée]pondre/i.test(t) ? 'Répondre à une lettre' : 'Écrire une lettre';
			var sur = $('.ecriture-surtitre-1740');
			if (sur) { sur.textContent = 'Correspondance'; }
		}
	}


	/* ------------------------------------------------------------------
	   Recensement (liste des membres)
	   - dates courtes : 07/11/26
	   - liens « Fiche » (champ site web) et « Lettre »
	   - Faceclaim lu dans le profil au premier survol, puis gardé en mémoire
	   ------------------------------------------------------------------ */
	var MOIS_NUM_1740 = { jan: 1, 'fév': 2, fev: 2, mar: 3, avr: 4, mai: 5, juin: 6, juil: 7, 'aoû': 8, aou: 8, sep: 9, sept: 9, oct: 10, nov: 11, 'déc': 12, dec: 12 };
	function deux(n) { return (n < 10 ? '0' : '') + n; }
	function dateCourte1740(texte) {
		var t = (texte || '').replace(/\s+/g, ' ').trim();
		var d = new Date();
		if (/^aujourd/i.test(t)) { return deux(d.getDate()) + '/' + deux(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2); }
		if (/^hier/i.test(t)) { d.setDate(d.getDate() - 1); return deux(d.getDate()) + '/' + deux(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2); }
		var r = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
		if (r) { return deux(+r[1]) + '/' + deux(+r[2]) + '/' + r[3].slice(-2); }
		r = t.match(/(\d{1,2})\s+([A-Za-zÀ-ÿ]+)\.?\s+(\d{4})/);
		if (r && MOIS_NUM_1740[r[2].toLowerCase()]) { return deux(+r[1]) + '/' + deux(MOIS_NUM_1740[r[2].toLowerCase()]) + '/' + r[3].slice(2); }
		return t;
	}

	function lireFaceclaim(html) {
		var doc = new DOMParser().parseFromString(html, 'text/html');
		var etiquettes = doc.querySelectorAll('dt, label, span, div, th, b, strong');
		for (var i = 0; i < etiquettes.length; i++) {
			var el = etiquettes[i];
			if (el.children.length > 1) { continue; }
			if (!/^\s*faceclaim\s*:?\s*$/i.test(el.textContent)) { continue; }
			var dt = el.closest('dt, th, label') || el;
			var valeur = dt.nextElementSibling;
			if (!valeur && dt.parentElement) { valeur = dt.parentElement.nextElementSibling; }
			var champ = valeur && (valeur.querySelector('.field_uneditable') || valeur);
			var texte = champ ? champ.textContent.replace(/\s+/g, ' ').trim() : '';
			if (texte) { return texte; }
		}
		return '';
	}

	function initRecensement() {
		var memoire = {};
		try { memoire = JSON.parse(localStorage.getItem('faceclaims1740') || '{}'); } catch (e) {}
		var UNE_JOURNEE = 24 * 3600 * 1000;

		$$('.ame-1740').forEach(function (carte) {
			$$('.ame-date-1740', carte).forEach(function (dd) { dd.title = dd.textContent.trim(); dd.textContent = dateCourte1740(dd.textContent); });
			[['.ame-fiche-1740', 'Fiche'], ['.ame-lettre-1740', 'Lettre']].forEach(function (p) {
				var zone = $(p[0], carte);
				if (!zone) { return; }
				var a = $('a', zone);
				if (!a) { zone.innerHTML = ''; return; }
				a.textContent = p[1];
				zone.innerHTML = '';
				zone.appendChild(a);
			});

			var url = carte.getAttribute('data-profil');
			var fc = $('.ame-fc-1740', carte);
			if (!url || !fc) { return; }
			var connu = memoire[url];
			if (connu && Date.now() - connu.t < UNE_JOURNEE) { fc.textContent = connu.v || '\u2014'; return; }
			var charge = false;
			function charger() {
				if (charge || !window.fetch) { return; }
				charge = true;
				fetch(url, { credentials: 'same-origin' })
					.then(function (r) { return r.text(); })
					.then(function (html) {
						var v = lireFaceclaim(html);
						fc.textContent = v || '\u2014';
						memoire[url] = { v: v, t: Date.now() };
						try { localStorage.setItem('faceclaims1740', JSON.stringify(memoire)); } catch (e) {}
					})
					.catch(function () { fc.textContent = '\u2014'; charge = false; });
			}
			carte.addEventListener('mouseenter', charger);
			carte.addEventListener('focusin', charger);
		});
	}

	/* ------------------------------------------------------------------
	   États des sujets : Fermé, Présages, Ouvert
	   Le menu « couleur du titre » de Forumactif sert à choisir l'état du
	   sujet (lu aussi par le Veilleur) : aucune couleur = Fermé,
	   #FF9933 = Présages, #660000 = Ouvert. La couleur n'est jamais
	   affichée : une marque se place à gauche du titre.
	   ------------------------------------------------------------------ */
	var COULEUR_OUVERT_1740 = '#660000';
	var COULEUR_PRESAGES_1740 = '#FF9933';
	var ETATS_SUJET_1740 = {
		ferme: {
			nom: 'Fermé',
			bulle: 'Fermé : le Veilleur ne viendra pas',
			aide: 'Le Veilleur ne viendra pas. Pour les scènes qu\u2019on veut garder à soi.',
			dessin: '<path d="M12 4l7 8-7 8-7-8z"></path>'
		},
		presages: {
			nom: 'Présages',
			bulle: 'Présages : des signes, jamais de créature',
			aide: 'Des signes, une ambiance, un indice. Jamais de créature.',
			dessin: '<path d="M12 4l7 8-7 8-7-8z"></path><path d="M5 12l7 8 7-8z" fill="currentColor" stroke="none"></path>'
		},
		ouvert: {
			nom: 'Ouvert',
			bulle: 'Ouvert : tout peut arriver',
			aide: 'Tout peut arriver, selon le courroux du lieu.',
			dessin: '<path d="M12 4l7 8-7 8-7-8z" fill="currentColor"></path>'
		}
	};

	/* Moments de la journée : écrits au début de la description du sujet
	   (« Nuit · Une lanterne dans la neige »), lus par le Veilleur.
	   Sur le forum, le préfixe est remplacé par une icône. */
	var MOMENTS_1740 = [
		{ cle: 'aube', nom: 'Aube',
			dessin: '<path d="M3 19h18"></path><path d="M7 19a5 5 0 0 1 10 0"></path><path d="M12 10V4.5"></path><path d="M9.5 7L12 4.5 14.5 7"></path><path d="M4.5 14l1.5.8M19.5 14l-1.5.8"></path>' },
		{ cle: 'jour', nom: 'Jour',
			dessin: '<circle cx="12" cy="12" r="4"></circle><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"></path>' },
		{ cle: 'crepuscule', nom: 'Crépuscule',
			dessin: '<path d="M3 19h18"></path><path d="M7 19a5 5 0 0 1 10 0"></path><path d="M12 4.5V10"></path><path d="M9.5 7.5L12 10l2.5-2.5"></path><path d="M4.5 14l1.5.8M19.5 14l-1.5.8"></path>' },
		{ cle: 'nuit', nom: 'Nuit',
			dessin: '<path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1z"></path>' }
	];
	var RE_MOMENT_1740 = /^\s*(aube|jour|cr[ée]puscule|nuit)\s*(?:[·•:|\-–—]\s*|$)/i;
	var PREFIXE_MAX_1740 = 'Crépuscule · '.length;

	function sansAccent1740(t) {
		return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
	}

	// Renvoie { moment, reste } si le texte commence par un moment, sinon null
	function momentDe1740(texte) {
		var m = RE_MOMENT_1740.exec(texte || '');
		if (!m) { return null; }
		var cle = sansAccent1740(m[1]);
		for (var i = 0; i < MOMENTS_1740.length; i++) {
			if (MOMENTS_1740[i].cle === cle) {
				return { moment: MOMENTS_1740[i], reste: texte.slice(m[0].length) };
			}
		}
		return null;
	}

	function svgMoment1740(moment) {
		return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + moment.dessin + '</svg>';
	}

	function iconeMoment1740(moment) {
		var span = document.createElement('span');
		span.className = 'moment-1740 moment-' + moment.cle;
		span.setAttribute('role', 'img');
		span.setAttribute('aria-label', moment.nom);
		span.title = moment.nom;
		span.innerHTML = svgMoment1740(moment);
		return span;
	}

	// Remplace le préfixe « Nuit · » d'une description par son icône. Renvoie le moment trouvé.
	function remplacerMoment1740(el, avecNom) {
		if (!el || el.hasAttribute('data-moment-1740')) { return null; }
		el.setAttribute('data-moment-1740', '');
		var r = momentDe1740(el.textContent);
		if (!r) { return null; }
		el.setAttribute('data-moment-1740', r.moment.cle);
		el.textContent = r.reste;
		var ic = iconeMoment1740(r.moment);
		if (avecNom) {
			ic.removeAttribute('role');
			ic.removeAttribute('aria-label');
			ic.insertAdjacentHTML('beforeend', '<span>' + r.moment.nom + '</span>');
			ic.classList.add('avec-nom-1740');
		}
		el.insertBefore(ic, el.firstChild);
		if (!r.reste.trim()) { el.classList.add('moment-seul-1740'); }
		return r.moment;
	}

	function couleurHex1740(c) {
		c = String(c || '').trim().toLowerCase();
		var rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(c);
		if (rgb) {
			c = '#' + [rgb[1], rgb[2], rgb[3]].map(function (n) {
				var h = parseInt(n, 10).toString(16);
				return h.length === 1 ? '0' + h : h;
			}).join('');
		}
		return c;
	}

	function etatDeCouleur1740(c) {
		c = couleurHex1740(c);
		if (c === COULEUR_OUVERT_1740.toLowerCase()) { return 'ouvert'; }
		if (c === COULEUR_PRESAGES_1740.toLowerCase()) { return 'presages'; }
		return 'ferme';
	}

	function marqueEtat1740(etat) {
		var e = ETATS_SUJET_1740[etat];
		var span = document.createElement('span');
		span.className = 'marque-etat-1740 etat-' + etat;
		span.setAttribute('role', 'img');
		span.setAttribute('aria-label', e.nom);
		span.title = e.bulle;
		span.innerHTML = '<svg viewBox="4 3 16 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter" aria-hidden="true">' + e.dessin + '</svg>';
		return span;
	}

	// Retire la couleur d'un titre et renvoie l'état qu'elle portait
	function retirerCouleurTitre1740(lien) {
		var etat = 'ferme';
		$$('span[style*="color"]', lien).forEach(function (s) {
			if (s.classList.contains('usr_grp_clr')) { return; }
			if (etat === 'ferme') { etat = etatDeCouleur1740(s.style.color); }
			while (s.firstChild) { s.parentNode.insertBefore(s.firstChild, s); }
			s.parentNode.removeChild(s);
		});
		return etat;
	}

	/* Forums où s'appliquent les règles des sujets RP, et forums des fiches */
	var FORUMS_RP_1740 = [3, 9, 10, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
		32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48];
	var FORUMS_FICHES_1740 = [2, 5, 6];
	var REGLES_FICHES_1740 = {
		aide: 'Obligatoire : le nom de ton faceclaim.',
		erreur: 'Indique le nom de ton faceclaim avant de poster.'
	};

	// Renvoie 'rp', 'fiche' ou 'autre'
	function genreFormulaire1740(formulaire, champDesc, menu) {
		var champMode = $('input[name="mode"]', formulaire);
		var mode = champMode ? champMode.value : ((/[?&]mode=([a-z]+)/.exec(location.search) || [])[1] || '');
		var forum = parseInt((/[?&]f=(\d+)/.exec(location.search) || [])[1], 10);
		var champForum = $('input[name="f"]', formulaire);
		if (!forum && champForum) { forum = parseInt(champForum.value, 10); }
		try {
			if (forum) { sessionStorage.setItem('forum-formulaire-1740', String(forum)); }
			else if (mode === 'newtopic') { forum = parseInt(sessionStorage.getItem('forum-formulaire-1740'), 10); }   // aperçu
		} catch (e) { /* stockage indisponible */ }
		if (forum) {
			if (FORUMS_RP_1740.indexOf(forum) !== -1) { return 'rp'; }
			if (FORUMS_FICHES_1740.indexOf(forum) !== -1) { return 'fiche'; }
			return 'autre';
		}
		// Modification : l'adresse ne dit pas le forum. Un sujet RP porte un moment ou un état.
		if (momentDe1740(champDesc.value) || etatDeCouleur1740(menu.value) !== 'ferme') { return 'rp'; }
		return 'autre';
	}

	// Description obligatoire seule (fiches) : une aide sous le champ, l'envoi bloqué s'il est vide
	function descriptionObligatoire1740(formulaire, champDesc, regles) {
		var dd = champDesc.closest('dd') || champDesc.parentNode;
		var aide = document.createElement('span');
		aide.className = 'choix-aide-1740 desc-aide-1740';
		aide.textContent = regles.aide;
		var erreur = document.createElement('span');
		erreur.className = 'choix-erreur-1740';
		erreur.setAttribute('role', 'alert');
		dd.appendChild(aide);
		dd.appendChild(erreur);
		dd.classList.add('desc-dd-1740');
		champDesc.addEventListener('input', function () { erreur.textContent = ''; });
		formulaire.addEventListener('submit', function (e) {
			if (e.defaultPrevented || champDesc.value.trim()) { return; }
			e.preventDefault();
			erreur.textContent = regles.erreur;
			champDesc.scrollIntoView({ behavior: 'smooth', block: 'center' });
			champDesc.focus({ preventScroll: true });
		});
	}

	function initEtatsSujets() {
		// 1. En haut d'un sujet (avant tout le reste : la couleur sert à lire l'état)
		var titreSujet = $('.post-1740') ? $('h1.page-title') : null;
		if (titreSujet && !titreSujet.hasAttribute('data-etat-1740')) {
			var etatSujet = retirerCouleurTitre1740(titreSujet);
			titreSujet.setAttribute('data-etat-1740', etatSujet);
			if (etatSujet !== 'ferme') {
				var m = marqueEtat1740(etatSujet);
				m.classList.add('avec-nom-1740');
				m.removeAttribute('role');
				m.removeAttribute('aria-label');
				m.insertAdjacentHTML('beforeend', '<span>' + (etatSujet === 'ouvert' ? 'Ouvert aux rencontres' : 'Présages seulement') + '</span>');
				titreSujet.parentNode.insertBefore(m, titreSujet.nextSibling);
			}
			// Moment : cherché dans la description affichée sous le titre, s'il y en a une
			var suivant = titreSujet.nextElementSibling;
			for (var n = 0; suivant && n < 4; n++, suivant = suivant.nextElementSibling) {
				if (suivant.children.length || !momentDe1740(suivant.textContent)) { continue; }
				var momentSujet = momentDe1740(suivant.textContent).moment;
				remplacerMoment1740(suivant, false);
				var marqueMoment = iconeMoment1740(momentSujet);
				marqueMoment.classList.add('avec-nom-1740');
				marqueMoment.removeAttribute('role');
				marqueMoment.removeAttribute('aria-label');
				marqueMoment.insertAdjacentHTML('beforeend', '<span>' + momentSujet.nom + '</span>');
				var marqueEtat = titreSujet.parentNode.querySelector('.marque-etat-1740.avec-nom-1740');
				if (marqueEtat) {
					marqueEtat.appendChild(marqueMoment);
					marqueEtat.classList.add('a-moment-1740');
				} else {
					titreSujet.parentNode.insertBefore(marqueMoment, titreSujet.nextSibling);
				}
				break;
			}
		}

		// 2. Listes de sujets : marque à gauche du titre
		$$('a.topictitle').forEach(function (lien) {
			if (lien.hasAttribute('data-etat-1740')) { return; }
			var etat = retirerCouleurTitre1740(lien);
			lien.setAttribute('data-etat-1740', etat);
			lien.parentNode.insertBefore(marqueEtat1740(etat), lien);
			lien.parentNode.classList.add('a-marque-1740');
		});

		// 2 bis. Descriptions : le préfixe « Nuit · » devient une icône seule
		$$('.topic-description').forEach(function (d) { remplacerMoment1740(d, false); });

		// 3. Ailleurs (derniers écrits, widgets) : on retire seulement la couleur des titres de sujets
		$$('a[href*="/t"]').forEach(function (a) {
			if (a.classList.contains('topictitle') || !/\/t\d+-/.test(a.getAttribute('href') || '')) { return; }
			if ($('span[style*="color"]:not(.usr_grp_clr)', a)) { retirerCouleurTitre1740(a); }
		});

		// 4. Formulaire : boutons « Intervention » et « Moment », tous deux obligatoires
		var menu = $('select[name="topic_color"]');
		if (!menu || menu.hasAttribute('data-etat-1740')) { return; }
		menu.setAttribute('data-etat-1740', '1');
		var formulaire = menu.form;

		// Champ de la description : il n'existe que pour le premier message d'un sujet.
		// Sans lui (réponse, citation, modification d'une réponse), pas d'Intervention ni de Moment :
		// le menu de couleur est seulement caché, et Forumactif garde son fonctionnement normal.
		var champDesc = formulaire ? $('input[name="topic_desc"], input[name="description"], input[name*="desc" i]', formulaire) : null;
		if (!champDesc) {
			menu.classList.add('etat-menu-1740', 'cache-1740');
			return;
		}

		// Quel forum ? Les règles RP (Intervention, Moment, description, titre verrouillé) ne valent
		// que dans les catégories RP ; les fiches ont seulement leur description obligatoire.
		var genre = genreFormulaire1740(formulaire, champDesc, menu);
		if (genre !== 'rp') {
			menu.classList.add('etat-menu-1740', 'cache-1740');
			if (genre === 'fiche') { descriptionObligatoire1740(formulaire, champDesc, REGLES_FICHES_1740); }
			return;
		}
		var actuel = etatDeCouleur1740(menu.value);
		var valeurFerme = '';
		for (var i = 0; i < menu.options.length; i++) {
			if (!/^#[0-9a-f]{6}$/i.test(menu.options[i].value)) { valeurFerme = menu.options[i].value; break; }
		}
		menu.innerHTML = '';
		[['ferme', valeurFerme], ['presages', COULEUR_PRESAGES_1740], ['ouvert', COULEUR_OUVERT_1740]].forEach(function (x) {
			var o = document.createElement('option');
			o.value = x[1];
			o.textContent = ETATS_SUJET_1740[x[0]].nom;
			o.setAttribute('data-etat', x[0]);
			if (x[0] === actuel) { o.selected = true; }
			menu.appendChild(o);
		});
		menu.removeAttribute('onchange');   // le menu ne colore plus le champ du titre
		menu.removeAttribute('style');
		menu.classList.add('etat-menu-1740', 'cache-1740');   // caché : les boutons le remplacent
		var champTitre = formulaire ? $('input[name="subject"]', formulaire) : null;
		if (champTitre) { champTitre.style.color = ''; }


		// Mode du formulaire (lu dans le formulaire lui-même, pour que l'aperçu garde le bon mode)
		var champMode = formulaire ? $('input[name="mode"]', formulaire) : null;
		var modeForm = champMode ? champMode.value : ((/[?&]mode=([a-z]+)/.exec(location.search) || [])[1] || '');

		// Modification d'un sujet publié : le titre est verrouillé, sauf pour le staff
		// (le Veilleur reconnaît un sujet à son numéro et à son titre)
		var estStaff = !!(window._userdata && (String(_userdata.user_level) === '1' || String(_userdata.user_level) === '2'));
		var verrouille = modeForm === 'editpost';
		if (champTitre && (verrouille || modeForm === 'newtopic') && !estStaff) {
			if (verrouille) {
				champTitre.readOnly = true;
				champTitre.classList.add('titre-verrou-1740');
			}
			champTitre.setAttribute('aria-describedby', 'titre-verrou-aide-1740');
			var aideTitre = document.createElement('span');
			aideTitre.className = 'choix-aide-1740';
			aideTitre.id = 'titre-verrou-aide-1740';
			aideTitre.textContent = verrouille
				? 'Le titre ne peut plus être modifié après la publication. Écris au staff au besoin.'
				: 'Choisis bien ton titre : il ne pourra plus être modifié après la publication.';
			var ddTitreSujet = champTitre.closest('dd') || champTitre.parentNode;
			ddTitreSujet.classList.add('desc-dd-1740');
			ddTitreSujet.appendChild(aideTitre);
		}

		// Nouveau sujet : rien n'est choisi d'avance. Modification ou aperçu : l'état actuel est gardé.
		var nouveauSujet = modeForm === 'newtopic';
		var etatChoisi = nouveauSujet ? '' : actuel;
		var momentChoisi = null;
		if (champDesc) {
			var lu = momentDe1740(champDesc.value);
			if (lu) {
				momentChoisi = lu.moment;
				champDesc.value = lu.reste;
			}
			if (champDesc.maxLength > PREFIXE_MAX_1740) {
				champDesc.maxLength = champDesc.maxLength - PREFIXE_MAX_1740;   // place gardée pour le moment
			}
		}

		// Fabrique une rangée (même forme que les autres rangées du formulaire), placée après « apres »
		var rangTitre = menu.closest('dl');
		function rangee(nom, apres) {
			var bloc = document.createElement('div');
			bloc.className = 'choix-bloc-1740';
			if (!rangTitre) {
				menu.parentNode.insertBefore(bloc, menu);
				return bloc;
			}
			var rang = document.createElement('dl');
			rang.className = rangTitre.className + ' choix-rang-1740';
			var dtTitre = $('dt', rangTitre);
			var dt = document.createElement('dt');
			if (dtTitre) { dt.className = dtTitre.className; }
			var etiq = document.createElement('label');
			var etiqTitre = dtTitre ? $('label', dtTitre) : null;
			if (etiqTitre) { etiq.className = etiqTitre.className; }
			etiq.textContent = nom;
			dt.appendChild(etiq);
			var dd = document.createElement('dd');
			var ddTitre = $('dd', rangTitre);
			if (ddTitre) { dd.className = ddTitre.className; }
			dd.appendChild(bloc);
			rang.appendChild(dt);
			rang.appendChild(dd);
			apres.parentNode.insertBefore(rang, apres.nextSibling);
			return bloc;
		}

		function groupe(bloc, nom, choix, aideTexte) {
			var boutons = document.createElement('div');
			boutons.className = 'choix-1740';
			boutons.setAttribute('role', 'radiogroup');
			boutons.setAttribute('aria-label', nom);
			var aide = document.createElement('span');
			aide.className = 'choix-aide-1740';
			aide.setAttribute('aria-live', 'polite');
			aide.textContent = aideTexte || '';
			var erreur = document.createElement('span');
			erreur.className = 'choix-erreur-1740';
			erreur.setAttribute('role', 'alert');
			choix.forEach(function (c) {
				var b = document.createElement('button');
				b.type = 'button';
				b.setAttribute('role', 'radio');
				b.setAttribute('aria-checked', 'false');
				b.setAttribute('data-cle', c.cle);
				b.appendChild(c.icone);
				b.insertAdjacentHTML('beforeend', '<span>' + c.nom + '</span>');
				boutons.appendChild(b);
			});
			bloc.appendChild(boutons);
			bloc.appendChild(aide);
			bloc.appendChild(erreur);
			return {
				boutons: boutons, aide: aide, erreur: erreur,
				marquer: function (cle) {
					$$('button', boutons).forEach(function (b) {
						b.setAttribute('aria-checked', b.getAttribute('data-cle') === cle ? 'true' : 'false');
					});
					erreur.textContent = '';
				}
			};
		}

		// Rangée « Intervention »
		var blocEtat = rangee('Intervention', rangTitre);
		blocEtat.appendChild(menu);
		var gEtat = groupe(blocEtat, 'Intervention', ['ferme', 'presages', 'ouvert'].map(function (cle) {
			var mq = marqueEtat1740(cle);
			mq.removeAttribute('role');
			mq.removeAttribute('aria-label');
			mq.removeAttribute('title');
			mq.setAttribute('aria-hidden', 'true');
			return { cle: cle, nom: ETATS_SUJET_1740[cle].nom, icone: mq };
		}), 'Le Veilleur viendra-t-il ? Choisis avant de poster.');
		function choisirEtat(cle) {
			etatChoisi = cle;
			for (var j = 0; j < menu.options.length; j++) {
				if (menu.options[j].getAttribute('data-etat') === cle) { menu.selectedIndex = j; }
			}
			gEtat.marquer(cle);
			gEtat.aide.textContent = ETATS_SUJET_1740[cle].aide;
		}
		gEtat.boutons.addEventListener('click', function (e) {
			var b = e.target.closest('button');
			if (b) { choisirEtat(b.getAttribute('data-cle')); }
		});
		if (etatChoisi) { choisirEtat(etatChoisi); }

		// Rangée « Moment » (seulement si le formulaire a une description où l'écrire)
		var gMoment = null;
		if (champDesc) {
			var blocMoment = rangee('Moment', blocEtat.closest('dl') || rangTitre);
			gMoment = groupe(blocMoment, 'Moment', MOMENTS_1740.map(function (m) {
				var ic = iconeMoment1740(m);
				ic.removeAttribute('role');
				ic.removeAttribute('aria-label');
				ic.removeAttribute('title');
				ic.setAttribute('aria-hidden', 'true');
				return { cle: m.cle, nom: m.nom, icone: ic };
			}), 'Certaines créatures ne sortent qu’à leur heure… tant que le lieu reste calme.');
			gMoment.boutons.addEventListener('click', function (e) {
				var b = e.target.closest('button');
				if (!b) { return; }
				MOMENTS_1740.forEach(function (m) { if (m.cle === b.getAttribute('data-cle')) { momentChoisi = m; } });
				gMoment.marquer(momentChoisi.cle);
			});
			if (momentChoisi) { gMoment.marquer(momentChoisi.cle); }
		}

		// Description obligatoire : participants et avertissements
		var erreurDesc = null;
		if (champDesc) {
			var ddDesc = champDesc.closest('dd') || champDesc.parentNode;
			var aideDesc = document.createElement('span');
			aideDesc.className = 'choix-aide-1740 desc-aide-1740';
			aideDesc.textContent = 'Obligatoire : les participants et les avertissements (TW). Ex. : Anna, Erik · TW noyade';
			erreurDesc = document.createElement('span');
			erreurDesc.className = 'choix-erreur-1740';
			erreurDesc.setAttribute('role', 'alert');
			ddDesc.appendChild(aideDesc);
			ddDesc.appendChild(erreurDesc);
			ddDesc.classList.add('desc-dd-1740');
			champDesc.addEventListener('input', function () { erreurDesc.textContent = ''; });
		}

		// Envoi : bloqué tant qu'il manque un choix ; sinon le moment est écrit devant la description
		if (formulaire) {
			formulaire.addEventListener('submit', function (e) {
				if (e.defaultPrevented) { return; }   // Forumactif a déjà refusé l'envoi (message vide…)
				var premier = null;
				if (!etatChoisi) {
					gEtat.erreur.textContent = 'Choisis une intervention avant de poster.';
					premier = gEtat.boutons;
				}
				if (gMoment && !momentChoisi) {
					gMoment.erreur.textContent = 'Choisis un moment avant de poster.';
					premier = premier || gMoment.boutons;
				}
				if (champDesc && !champDesc.value.replace(RE_MOMENT_1740, '').trim()) {
					erreurDesc.textContent = 'Indique les participants et les avertissements avant de poster.';
					premier = premier || champDesc;
				}
				if (premier) {
					e.preventDefault();
					premier.scrollIntoView({ behavior: 'smooth', block: 'center' });
					var b1 = premier.matches('input') ? premier : $('button', premier);
					if (b1) { b1.focus({ preventScroll: true }); }
					return;
				}
				if (champDesc && momentChoisi) {
					var reste = champDesc.value;
					var deja = momentDe1740(reste);
					if (deja) { reste = deja.reste; }
					champDesc.removeAttribute('maxlength');
					champDesc.value = momentChoisi.nom + ' · ' + reste.trim();
					// Si l'envoi est refusé ensuite, le champ redevient lisible
					setTimeout(function () {
						if (document.body.contains(champDesc)) {
							var r = momentDe1740(champDesc.value);
							if (r) { champDesc.value = r.reste; }
						}
					}, 1500);
				}
			});
		}
	}

	/* ------------------------------------------------------------------
	   Démarrage
	   ------------------------------------------------------------------ */
	/* ---------- Topic'it : retiré des formulaires (connexion, inscription) ---------- */
	function retirerTopicit() {
		var zone = $('#main-content') || document.body;
		var boutons = $$('[class*="topicit" i], [class*="topic-it" i], [id*="topicit" i], [id*="topic-it" i], a[href*="topicit" i], a[href*="topic-it" i], img[src*="topicit" i], iframe[src*="topicit" i]', zone)
			.concat($$('a, button, div, span', zone).filter(function (el) {
				return el.children.length <= 2 && /^\s*topic.?it\s*$/i.test(el.textContent);
			}));
		boutons.forEach(function (el) {
			var dl = el.closest('dl');
			if (dl && !dl.querySelector('input:not([type="hidden"]):not([class*="topicit" i])')) { dl.hidden = true; dl.style.display = 'none'; return; }
			/* Remonte jusqu'à la colonne entière (bouton + « Ou ») : on s'arrête
			   quand le parent contient aussi les champs de connexion */
			var bloc = el;
			while (bloc.parentElement && bloc.parentElement !== zone
				&& !bloc.parentElement.querySelector('input:not([type="hidden"]), textarea, select')) { bloc = bloc.parentElement; }
			bloc.style.display = 'none';
			/* La colonne de gauche reprend toute la largeur */
			var parent = bloc.parentElement;
			if (parent && parent !== zone) {
				var vus = Array.prototype.filter.call(parent.children, function (c) { return c !== bloc && getComputedStyle(c).display !== 'none'; });
				if (vus.length === 1) {
					parent.style.display = 'block';
					vus[0].style.width = 'auto';
					vus[0].style.maxWidth = 'none';
					vus[0].style.flex = '1 1 auto';
				}
			}
			[bloc.previousElementSibling, bloc.nextElementSibling].forEach(function (voisin) {
				if (voisin && /^\s*ou\s*$/i.test(voisin.textContent)) { voisin.style.display = 'none'; }
			});
		});
		$$('span, div, p, b, strong', zone).forEach(function (el) {
			if (!el.children.length && /^\s*ou\s*$/i.test(el.textContent) && el.closest('.panel, form')) { el.style.display = 'none'; }
		});
	}

	/* ---------- Pages du profil sans tête (notifications, sujets surveillés) ---------- */
	function enteteProfil() {
		var onglets = $('#main-content #tabs');
		if (!onglets || !$('a[href*="page_profil"]', onglets) || $('.page-tete-1740')) { return; }
		var tete = document.createElement('section');
		tete.className = 'cadre-orne sujet-cadre-1740 page-tete-1740 profil-tete-1740';
		tete.innerHTML = '<span class="sujet-surtitre-1740">Ton foyer</span>'
			+ '<h1 class="page-title">Mon profil</h1>'
			+ '<svg class="ornement-1740" viewBox="0 0 220 14" width="220" height="14" aria-hidden="true"><path class="filet" d="M0 7 H96 M124 7 H220"></path><path class="losange" d="M110 1 L116 7 L110 13 L104 7 Z"></path><circle class="point" cx="100" cy="7" r="1.4"></circle><circle class="point" cx="120" cy="7" r="1.4"></circle></svg>';
		onglets.parentNode.insertBefore(tete, onglets);
	}

	/* ------------------------------------------------------------------
	   Voir le profil (template profile_view_body)
	   Les champs Forumactif sont lus dans .vp-source-1740 par leur nom,
	   puis rangés : citation, visuel, crédits, onglets Identité et Liens.
	   Un champ vide (ou « - ») n'apparaît pas.
	   ------------------------------------------------------------------ */
	function cleChamp1740(t) {
		return String(t || '').replace(/\*/g, '').replace(/:\s*$/, '').trim().toLowerCase()
			.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();
	}

	// Contenu d'un champ en texte brut, lignes conservées, adresses des liens et images gardées entières
	function texteChamp1740(dd, adresses) {
		var source = $('.field_uneditable', dd) || dd;
		var copie = source.cloneNode(true);
		$$('.field_editable, script', copie).forEach(function (x) { x.remove(); });
		$$('a[href]', copie).forEach(function (a) {
			var href = a.getAttribute('href');
			var txt = a.textContent.trim();
			// Forumactif raccourcit les longues adresses : on reprend l'adresse complète
			a.replaceWith(document.createTextNode(adresses || /^https?:\/\//.test(txt) || /\.\.\.|…/.test(txt) ? href : txt));
		});
		$$('img[src]', copie).forEach(function (im) { im.replaceWith(document.createTextNode(im.getAttribute('src'))); });
		$$('br', copie).forEach(function (br) { br.replaceWith(document.createTextNode('\n')); });
		$$('p, div', copie).forEach(function (b) { b.appendChild(document.createTextNode('\n')); });
		var t = copie.textContent.replace(/ /g, ' ').replace(/\r/g, '');
		t = t.split('\n').map(function (l) { return l.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
		return t === '-' ? '' : t;
	}

	function lignes1740(t) {
		return String(t || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
	}

	function adresseSure1740(u) {
		u = String(u || '').trim();
		return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
	}

	function initVoirProfil() {
		var vp = $('#vp-1740');
		if (!vp || vp.hasAttribute('data-pret')) { return; }
		vp.setAttribute('data-pret', '');
		var source = $('.vp-source-1740', vp);

		// Champs du profil, par nom simplifié (texte, et texte avec les adresses des liens)
		var champs = {};
		var adresses = {};
		$$('.vp-src-champ-1740', source).forEach(function (dl) {
			var dt = $('dt', dl);
			var dd = $('dd', dl);
			if (dt && dd) {
				champs[cleChamp1740(dt.textContent)] = texteChamp1740(dd);
				adresses[cleChamp1740(dt.textContent)] = texteChamp1740(dd, true);
			}
		});
		function champ(nom) { return champs[cleChamp1740(nom)] || ''; }
		function adresse(nom) { return adresses[cleChamp1740(nom)] || ''; }
		function champCommencant(debut) {
			var k = cleChamp1740(debut);
			for (var c in champs) { if (c.indexOf(k) === 0 && champs[c]) { return champs[c]; } }
			return '';
		}

		// 1. En-tête : en ligne, groupes, citation
		var statut = $('.vp-src-statut-1740', source);
		if (statut && /en ligne|online/i.test(statut.textContent)) { $('.vp-pastille-1740', vp).hidden = false; }
		var zoneGroupes = $('.vp-groupes-1740', vp);
		$$('.vp-src-groupes-1740 a', source).forEach(function (a) {
			var nom = a.textContent.trim();
			var g = null;
			GROUPES_1740.forEach(function (x) { if (normaliserNom1740(x.nom) === normaliserNom1740(nom)) { g = x; } });
			var lien = document.createElement('a');
			lien.href = a.getAttribute('href');
			lien.className = 'vp-groupe-1740';
			if (g) {
				lien.style.color = g.couleur;
				lien.title = g.entite ? 'Pacte avec ' + g.entite : 'Sans pacte';
				lien.innerHTML = '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="' + g.rune + '"></path></svg>';
			}
			lien.appendChild(document.createTextNode(g ? g.nom : nom));
			zoneGroupes.appendChild(lien);
		});
		var citation = champ('Citation').replace(/^[«"“\s]+|[»"”\s]+$/g, '');
		if (citation) {
			$('.vp-cit-texte-1740', vp).textContent = citation;
			$('.vp-citation-1740', vp).hidden = false;
		}

		// 2. Fiche de gauche : visuel, crédits, messages, contacts
		var visuel = adresseSure1740((adresse('Visuel').match(/https?:\/\/\S+/) || [''])[0]);
		if (visuel) {
			var bv = $('.vp-visuel-1740', vp);
			bv.innerHTML = '<img src="' + echapper(visuel) + '" alt="" loading="lazy">';
			bv.hidden = false;
		}
		var credits = lignes1740(champ('Crédits'));
		if (credits.length) {
			$('.vp-credits-texte-1740', vp).innerHTML = credits.map(echapper).join('<br>');
			$('.vp-credits-1740', vp).hidden = false;
		}
		var nb = (champ('Messages').match(/\d[\d\s.,]*/) || [''])[0].replace(/[\s.,]/g, '');   // affiché dans « Sur le forum »
		var contacts = $('.vp-contacts-1740', vp);
		var ICONES = {
			lettre: '<rect x="3" y="6" width="18" height="12"></rect><path d="M3 6l9 7 9-7"></path>',
			fiche: '<rect x="5" y="3" width="14" height="18"></rect><path d="M8 3v18M11 8h5M11 11h5M11 14h3"></path>',
			modifier: '<path d="M4 20l1-4L16 5l3 3L8 19z"></path><path d="M14 7l3 3"></path>'
		};
		function contact(nom, href, icone) {
			if (!href) { return; }
			var a = document.createElement('a');
			a.className = 'vp-icone-1740';
			a.href = href;
			a.setAttribute('aria-label', nom);
			a.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">' + ICONES[icone] + '</svg><span class="vp-bulle-1740">' + echapper(nom) + '</span>';
			contacts.appendChild(a);
		}
		$$('.vp-src-contact-1740', source).forEach(function (dl) {
			var nom = cleChamp1740(($('dt', dl) || {}).textContent);
			var a = $('dd a[href]', dl);
			if (!a) { return; }
			if (/message prive|^mp$/.test(nom)) { contact('Écrire une lettre', a.getAttribute('href'), 'lettre'); }
			else if (/fiche/.test(nom)) { contact('Fiche de personnage', a.getAttribute('href'), 'fiche'); }
		});
		var monId = window._userdata && String(_userdata.user_id);
		if (monId && monId === vp.getAttribute('data-membre')) { contact('Modifier mon profil', '/profile?mode=editprofile', 'modifier'); }
		if (!contacts.children.length) { contacts.remove(); }

		// Boîte à double cadre ; vide = rien
		function bloc(titre, corps, plein) {
			if (!corps) { return ''; }
			return '<section class="vp-bloc-1740"><span class="vp-coins-1740" aria-hidden="true"></span>'
				+ '<h2 class="vp-bloc-tete-1740">' + titre + '</h2>'
				+ '<div class="vp-bloc-corps-1740' + (plein ? ' plein' : '') + '">' + corps + '</div></section>';
		}
		function lignesDl(liste) {
			var html = liste.filter(function (x) { return x[1]; }).map(function (x) {
				return '<div class="vp-ligne-1740"><dt>' + x[0] + '</dt><dd>' + echapper(x[1]) + '</dd></div>';
			}).join('');
			return html ? '<dl class="vp-lignes-1740">' + html + '</dl>' : '';
		}

		// 3. Onglet Personnage
		var age = champ('Âge');
		var perso = bloc('Le personnage', lignesDl([
			['Faceclaim', champ('Faceclaim')],
			['Genre', champ('Genre')],
			['Âge', age ? (/^\d+$/.test(age) ? age + ' ans' : age) : ''],
			['Occupation', champ('Occupation')],
			['Demeure', champ('Demeure')],
			['Situation', champ('Situation')],
			['Conjoint·e', champCommencant('Conjoint')],
			['Enfants', champCommencant('Enfant')]
		]));
		var recherches = lignes1740(champCommencant('Recherches'));
		perso += bloc('Recherches de liens et RP', recherches.length ? '<div class="vp-defile-1740 vp-trois-recherches-1740">'
			+ recherches.map(function (r) { return '<div class="vp-recherche-1740">' + echapper(r) + '</div>'; }).join('') + '</div>' : '', true);
		var liens = lignes1740(champ('Liens'));
		perso += bloc('Liens', liens.length ? '<div class="vp-defile-1740 vp-trois-liens-1740">' + liens.map(function (l) {
			var image = '';
			var m = /^(https?:\/\/\S+)\s*(.*)$/i.exec(l);
			if (m) { image = adresseSure1740(m[1]); l = m[2]; }
			var coupe = l.indexOf('/');
			var nom = (coupe === -1 ? l : l.slice(0, coupe)).trim();
			var desc = coupe === -1 ? '' : l.slice(coupe + 1).trim();
			return '<div class="vp-lien-1740"><span class="vp-lien-ico-1740">' + (image ? '<img src="' + echapper(image) + '" alt="" loading="lazy">' : '<i aria-hidden="true"></i>') + '</span>'
				+ '<span><b>' + echapper(nom || '?') + '</b>' + (desc ? ' <em>· ' + echapper(desc) + '</em>' : '') + '</span></div>';
		}).join('') + '</div>' : '', true);
		var playlist = adresseSure1740((adresse('Playlist').match(/https?:\/\/\S+/) || [''])[0]);
		var youtube = playlist && /youtu\.?be/i.test(playlist);
		if (youtube) {
			perso += bloc('Playlist', '<div class="vp-lecteur-1740">'
				+ '<span class="vp-pochette-1740"><img alt="" hidden></span>'
				+ '<span class="vp-lecteur-texte-1740"><span class="vp-piste-1740">Playlist</span><span class="vp-num-1740"></span></span>'
				+ '<span class="vp-commandes-1740">'
				+ '<button type="button" class="vp-icone-1740 vp-prec-1740" aria-label="Piste précédente" hidden><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M15 5l-7 7 7 7M8 5v14"></path></svg></button>'
				+ '<button type="button" class="vp-icone-1740 vp-lire-1740" aria-label="Lecture"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5l11 7-11 7z"></path></svg></button>'
				+ '<button type="button" class="vp-icone-1740 vp-suiv-1740" aria-label="Piste suivante" hidden><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 5l7 7-7 7M16 5v14"></path></svg></button>'
				+ '</span></div>'
				+ '<div class="vp-fenetre-1740" hidden><div class="vp-ecran-1740"><div id="vp-yt-1740"></div></div>'
				+ '<p>La fenêtre YouTube s’ouvre seulement pendant l’écoute, et se replie à la pause.</p></div>');
		} else if (playlist) {
			perso += bloc('Playlist', '<a class="vp-ecouter-1740" href="' + echapper(playlist) + '" target="_blank" rel="noopener">Écouter la playlist</a>', true);
		}
		var pPerso = $('#vp-p-perso-1740', vp);
		pPerso.innerHTML = perso || '<p class="vp-vide-1740">Ce personnage n’a pas encore rempli son profil.</p>';
		if (youtube) { lecteurYoutube1740(pPerso, playlist); }

		// 4. Onglet HRP
		var visite = $('.vp-src-visite-1740', source);
		var hrp = bloc('Sur le forum', lignesDl([
			['Pseudo', champ('Pseudo')],
			['Arrivée', champ('Date d inscription')],
			['Dernière visite', visite ? visite.textContent.trim() : ''],
			['Messages', nb],
			['Conséquences', champ('Conséquences')]
		]));
		var prefs = lignes1740(champ('Préférences RP'));
		hrp += bloc('Préférences RP', prefs.length ? '<div class="vp-prefs-1740">' + prefs.map(function (p) {
			var non = p.charAt(0) === '!';
			return '<span class="vp-pref-1740' + (non ? ' non" title="Ne souhaite pas jouer' : '') + '">' + echapper(non ? p.slice(1).trim() : p) + '</span>';
		}).join('') + '</div>' : '', true);
		var divers = lignes1740(champ('Divers'));
		hrp += bloc('Divers', divers.length ? '<div class="vp-notes-1740">' + divers.map(function (d) { return '<p>' + echapper(d) + '</p>'; }).join('') + '</div>' : '', true);
		$('#vp-p-hrp-1740', vp).innerHTML = hrp;

		// 5. Onglets (un onglet caché reste caché ; flèches du clavier)
		var onglets = $$('.vp-onglet-1740', vp);
		function visibles() { return onglets.filter(function (o) { return !o.hidden; }); }
		function choisir(o) {
			onglets.forEach(function (x) {
				var actif = x === o;
				x.setAttribute('aria-selected', actif ? 'true' : 'false');
				x.tabIndex = actif ? 0 : -1;
				var p = document.getElementById(x.getAttribute('aria-controls'));
				if (p) { p.hidden = !actif; }
			});
		}
		onglets.forEach(function (o) {
			o.addEventListener('click', function () { choisir(o); });
			o.addEventListener('keydown', function (e) {
				if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') { return; }
				var v = visibles();
				var i = v.indexOf(o);
				var n = v[(i + (e.key === 'ArrowRight' ? 1 : v.length - 1)) % v.length];
				n.focus();
				choisir(n);
			});
		});
		choisir(onglets[0]);

		// 6. Pactes et esprits, Inventaire (feuille du Veilleur) ; le genre accorde « Gardien / Gardienne »
		vp.setAttribute('data-genre', champ('Genre'));
		profilFeuille1740(vp, bloc);
	}

	/* Icônes taillées des objets (colonne Icône de l'onglet Objets) */
	var ICONES_OBJETS_1740 = {
		pain: 'M4 16l2-5 4-2h4l4 2 2 5z M9 11l-1 3 M13 10l-1 4 M17 12l-1 2',
		bol: 'M3 11h18l-2 6H5z M8 21h8 M10 17v4 M14 17v4 M9 8l1-2 M13 8l1-3',
		cruche: 'M8 20V9l2-3h4l2 3v11z M16 10l3 1v4l-3 1 M10 6V4h4v2',
		sac: 'M6 20l1-10h10l1 10z M9 10l-1-4h8l-1 4 M9 6l3-2 3 2',
		chope: 'M5 6h10v14H5z M15 9h3v7h-3 M5 9h10 M8 12v5 M12 12v5',
		flasque: 'M9 3h6v3l3 4v10H6V10l3-4z M6 13h12',
		tabac: 'M5 17L17 5l2 2L7 19z M9 13l2 2 M12 10l2 2 M15 7l2 2',
		viande: 'M5 14l4-8 7-1 3 5-3 7-8 1z M16 17l3 3 M18 16l2 2',
		chandelle: 'M9 9h6v11H9z M12 9V6 M12 6l-2-2 2-1 2 1z M7 20h10',
		piece: 'M9 4h6l4 4v6l-4 4H9l-4-4V8z M12 8v6 M9 11h6',
		sel: 'M5 20l7-12 7 12z M9 16h1 M13 17h1 M11 13h1',
		clou: 'M8 4h8 M12 4v14 M10 18l2 3 2-3',
		couteau: 'M4 20l10-10 3-6 3 3-6 3-10 10z M14 10l-3 3',
		sorbier: 'M5 19L17 7 M9 15l-3-1 M12 12l-1-3 M14 10l3 1 M15 6h2v2h-2z M18 9h2v2h-2z M13 4h2v2h-2z',
		ruban: 'M6 4h12v4h-5l3 12-4-3-4 3 3-12H6z',
		lanterne: 'M9 4h6 M12 4v3 M8 7h8v11H8z M7 20h10 M12 10v5',
		corde: 'M6 6h12v12H6z M9 9h6v6H9z M18 18l3 3',
		herbes: 'M12 21V9 M12 13l-4-4 M12 11l4-4 M12 16l-5-3 M12 15l5-3 M9 21h6',
		pierre: 'M6 8l5-4 6 2 3 6-4 7H9l-5-5z M11 10h3l1 3-3 2-2-2z',
		plume: 'M19 4L7 16 M19 4l-2 9-6 3 M19 4l-9 2-3 6 M7 16l-3 4',
		os: 'M8 8l8 8 M5 7l2-2 2 2-2 2z M15 17l2-2 2 2-2 2z',
		defaut: 'M12 4l6 8-6 8-6-8z'
	};
	var ESPRIT_SVG_1740 = 'M12 3l6 7h-3v4H9v-4H6z M8 21v-6h8v6';

	function svgObjet1740(icone, taille) {
		var d = ICONES_OBJETS_1740[icone] || ICONES_OBJETS_1740.defaut;
		return '<svg viewBox="0 0 24 24" width="' + taille + '" height="' + taille + '" aria-hidden="true"><path d="' + d + '"></path></svg>';
	}

	// Jauge personnelle de 0 à 10 (emprise : couleur du groupe ; rancune : couleurs du courroux)
	function jaugePerso1740(n, couleur, nom) {
		var cases = '';
		for (var i = 0; i < 10; i++) {
			var rempli = i < n;
			var style = rempli ? (couleur ? 'background:' + couleur + ';opacity:' + (0.4 + i * 0.07).toFixed(2) : '') : '';
			cases += '<span class="' + (rempli && !couleur ? 'rempli' : '') + '" style="' + style + '"></span>';
		}
		var t = nom + ' : ' + n + ' sur 10';
		return '<span class="vp-jauge-1740' + (n >= 6 ? ' fremit' : '') + '" role="img" aria-label="' + t + '" title="' + t + '">' + cases + '</span>';
	}

	function groupe1740(nom) {
		var g = null;
		GROUPES_1740.forEach(function (x) { if (normaliserNom1740(x.nom) === normaliserNom1740(nom || '')) { g = x; } });
		return g;
	}

	function offrandeEtat1740(saison, etat) {
		var fait = /^fait/i.test(etat || '');
		if (!etat) { return ''; }
		return '<span class="vp-note-1740">offrande' + (saison ? ' de ' + echapper(saison) : '') + ' : <span class="' + (fait ? 'vp-fait-1740' : 'vp-afaire-1740') + '">' + (fait ? 'faite' : 'à faire') + '</span></span>';
	}

	// Onglets Pactes et esprits, Inventaire : lus dans la feuille du Veilleur
	function profilFeuille1740(vp, bloc) {
		var url = CONFIG.urlVeilleur || URL_VEILLEUR_1740;
		var membre = vp.getAttribute('data-membre');
		if (!url || !window.fetch || !/^\d+$/.test(membre || '')) { return; }
		var cle = 'profil-1740-' + membre;
		function afficher(d) {
			if (!d || !d.ok) { return; }
			var p = d.personnage;
			var saison = d.saison || '';
			// En-tête : gardien d'un objet
			if (p && p.gardien && p.objet) {
				var sur = $('.vp-sur-1740', vp);
				var genre = cleChamp1740(vp.getAttribute('data-genre') || '');
				var titre = genre === 'femme' ? 'Gardienne' : genre === 'homme' ? 'Gardien' : 'Gardien\u00b7ne';
				sur.textContent = titre + ' de ' + p.objet.charAt(0).toLowerCase() + p.objet.slice(1);
				sur.hidden = false;
			}
			// Pactes et esprits
			var html = '';
			if (p && p.gardien) {
				var g = groupe1740(p.groupe);
				var c = g ? g.couleur : 'var(--accent-vif)';
				html += bloc('Le pacte', '<div class="vp-carte-1740">'
					+ '<span class="vp-los-1740 double" style="color:' + c + '">' + (g ? '<svg viewBox="0 0 14 14" width="18" height="18" aria-hidden="true"><path d="' + g.rune + '"></path></svg>' : '') + '</span>'
					+ '<div><div><b>' + echapper(p.entite || p.groupe) + '</b>' + (p.faveur ? ' <span class="vp-note-1740">· ' + echapper(p.faveur) + '</span>' : '') + '</div>'
					+ (p.objet ? '<div class="vp-note-1740">' + echapper(p.objet) + '</div>' : '')
					+ '<div class="vp-mesure-1740" data-offrande="pacte"><span class="vp-petit-titre-1740">Emprise</span>' + jaugePerso1740(p.emprise, g ? g.couleur : '', 'Emprise') + offrandeEtat1740(saison, p.offrande) + '</div></div></div>');
			}
			var prot = (d.protections || []).map(function (x) {
				var g = groupe1740(x.groupe);
				var c = g ? g.couleur : 'var(--accent-vif)';
				return '<div class="vp-carte-1740"><span class="vp-los-1740" style="color:' + c + '">' + (g ? '<svg viewBox="0 0 14 14" width="16" height="16" aria-hidden="true"><path d="' + g.rune + '"></path></svg>' : '') + '</span>'
					+ '<div><div><b style="color:' + c + '">' + echapper(g ? g.nom : x.groupe) + '</b>' + (x.entite ? ' <span class="vp-note-1740">· ' + echapper(x.entite) + (x.faveur ? ' · ' + echapper(x.faveur) : '') + '</span>' : '') + '</div>'
					+ '<div class="vp-note-1740">' + echapper(x.objet) + (x.gardien ? ' · garde : ' + echapper(x.gardien) : '') + '</div></div></div>';
			}).join('');
			html += bloc('Sous la protection de', prot);
			var esp = (d.esprits || []).map(function (x) {
				return '<div class="vp-carte-1740"><span class="vp-los-1740" style="color:var(--accent-clair)"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="' + ESPRIT_SVG_1740 + '"></path></svg></span>'
					+ '<div><div><b>' + echapper(x.esprit) + '</b>' + (x.role ? ' <span class="vp-note-1740">· ' + echapper(x.role) + '</span>' : '') + '</div>'
					+ (x.offrandeConvenue ? '<div class="vp-note-1740">Offrande convenue : ' + echapper(x.offrandeConvenue) + '</div>' : '')
					+ '<div class="vp-mesure-1740" data-offrande="' + echapper(x.esprit) + '"><span class="vp-petit-titre-1740">Rancune</span>' + jaugePerso1740(x.rancune, '', 'Rancune') + offrandeEtat1740(saison, x.offrande) + '</div></div></div>';
			}).join('');
			html += bloc('Esprits de la demeure', esp);
			if (html) {
				$('#vp-p-pactes-1740', vp).innerHTML = html;
				$('.vp-onglet-1740[aria-controls="vp-p-pactes-1740"]', vp).hidden = false;
				offrandesProfil1740(vp, d, membre, cle);
			}
			// Inventaire : visible pour tout personnage inscrit dans la feuille, même vide
			var inv = d.inventaire || [];
			if (p || inv.length) {
				var cases = inv.map(function (o) {
					var titre = o.nom + (o.description ? ' : ' + o.description : '') + (o.rare ? ' (objet rare)' : '');
					return '<div class="vp-objet-1740' + (o.rare ? ' rare' : '') + '" title="' + echapper(titre) + '">'
						+ (o.quantite > 1 ? '<b>' + o.quantite + '</b>' : '') + svgObjet1740(o.icone, 32) + '<small>' + echapper(o.nom) + '</small></div>';
				}).join('');
				var h = bloc('Inventaire', cases ? '<div class="vp-inv-1740">' + cases + '</div>' : '<p class="vp-vide-1740">Rien pour l’instant.</p>', true);
				if (p) {
					h += bloc('Jetons de la saison', '<div class="vp-carte-1740"><span class="vp-jeton-1740">' + p.jetons + '</span>'
						+ '<span class="vp-note-1740">' + (saison ? 'Jetons de ' + echapper(saison) + ', à' : 'À') + ' dépenser à la Source sacrée ou chez l’Apothicaire</span></div>');
				}
				$('#vp-p-inventaire-1740', vp).innerHTML = h;
				$('.vp-onglet-1740[aria-controls="vp-p-inventaire-1740"]', vp).hidden = false;
			}
		}
		// La dernière lecture s'affiche tout de suite ; le Veilleur est relu derrière si elle a plus d'une minute
		try {
			var garde = JSON.parse(localStorage.getItem(cle) || 'null');
			if (garde && garde.d) {
				afficher(garde.d);
				if (Date.now() - garde.t < 60 * 1000) { return; }
			}
		} catch (e) { /* rien */ }
		fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=profil&membre=' + membre + '&_=' + Date.now())
			.then(function (r) { return r.json(); })
			.then(function (d) {
				var avant = null;
				try { avant = localStorage.getItem(cle); } catch (e) { /* rien */ }
				try { localStorage.setItem(cle, JSON.stringify({ t: Date.now(), d: d })); } catch (e) { /* rien */ }
				// Rien n'a changé depuis l'affichage : on ne touche à rien (un panneau ouvert reste ouvert)
				try { if (avant && JSON.stringify(JSON.parse(avant).d) === JSON.stringify(d)) { return; } } catch (e) { /* rien */ }
				afficher(d);
			})
			.catch(function () { /* le Veilleur ne répond pas : onglets cachés */ });
	}

	/* Offrandes depuis le profil (le sien seulement) : pour chaque offrande à faire, le bouton
	   « Faire l'offrande » ouvre la liste des objets acceptés que le personnage possède.
	   L'offrande est postée dans son carnet ; le Veilleur la vérifie et y répond. */
	var BOL_1740 = '<path d="M4 12h16l-2 7H6z"></path><path d="M8 12c0-2.5 1.8-4 4-7 2.2 3 4 4.5 4 7"></path>';
	function listeOu1740(noms) {
		return noms.length < 2 ? noms.join('') : noms.slice(0, -1).join(', ') + ' ou ' + noms[noms.length - 1];
	}
	function offrandesProfil1740(vp, d, membre, cle) {
		var uid = window._userdata && _userdata.session_logged_in ? String(_userdata.user_id) : '';
		if (!uid || uid !== String(membre) || !d.personnage) { return; }
		var p = d.personnage;
		var possede = {};
		(d.inventaire || []).forEach(function (o) { possede[o.id] = o; });
		var cibles = [];
		if (p.gardien) { cibles.push({ cle: 'pacte', nom: p.entite || p.groupe, accepte: p.accepte || [], etat: p.offrande }); }
		(d.esprits || []).forEach(function (x) { cibles.push({ cle: x.esprit, nom: x.esprit, accepte: x.accepte || [], etat: x.offrande }); });
		cibles.forEach(function (c) {
			var cleAttente = 'offrande-attente-1740-' + membre + '-' + c.cle;
			if (!c.etat || /^fait/i.test(c.etat)) {
				try { localStorage.removeItem(cleAttente); } catch (e) { /* rien */ }
				return;
			}
			var mesure = $$('.vp-mesure-1740[data-offrande]', vp).filter(function (m) { return m.getAttribute('data-offrande') === c.cle; })[0];
			if (!mesure) { return; }
			var etat = $('.vp-afaire-1740', mesure);
			// Offrande déjà déposée, pas encore traitée : pas de second bouton (30 minutes au plus)
			var attente = null;
			try { attente = JSON.parse(localStorage.getItem(cleAttente) || 'null'); } catch (e) { /* rien */ }
			if (attente && Date.now() - attente.t < 30 * 60 * 1000) {
				if (etat) { etat.textContent = 'en attente du Veilleur'; etat.className = 'vp-attente-1740'; etat.title = 'Offrande déposée : ' + attente.objet.toLowerCase() + '. Le Veilleur passe dans les 5 à 10 minutes.'; }
				return;
			}
			// Rappel de l'almanach : la fin de la saison approche
			var jours = d.finSaison ? joursAvant1740(d.finSaison) : -1;
			if (jours >= 0 && jours <= (d.rappel || 14)) {
				var rappel = document.createElement('p');
				rappel.className = 'vp-rappel-1740';
				rappel.textContent = jours <= 1 ? 'Dernier jour pour l\u2019offrande de ' + d.saison + '.' : 'Il reste ' + jours + ' jours pour l\u2019offrande de ' + d.saison + '.';
				mesure.parentNode.insertBefore(rappel, mesure.nextSibling);
			}
			if (!c.accepte.length) { return; }
			var bouton = document.createElement('button');
			bouton.type = 'button';
			bouton.className = 'vp-offrir-1740';
			bouton.textContent = 'Faire l’offrande';
			mesure.appendChild(bouton);
			var panneau = null;
			bouton.addEventListener('click', function () {
				if (panneau) { panneau.hidden = !panneau.hidden; return; }
				panneau = panneauOffrande1740(c, possede, d, p, function (objet) {
					bouton.remove();
					if (etat) { etat.textContent = 'en attente du Veilleur'; etat.className = 'vp-attente-1740'; }
					try {
						localStorage.setItem(cleAttente, JSON.stringify({ t: Date.now(), objet: objet.nom }));
						localStorage.removeItem(cle);
					} catch (e) { /* rien */ }
					panneau.className = 'vp-off-1740 confirme';
					panneau.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg>'
						+ '<span>Offrande déposée dans votre carnet pour ' + echapper(c.nom) + ' : ' + echapper(objet.nom.toLowerCase()) + '. Le Veilleur passe dans les 5 à 10 minutes. D\u2019ici là, l\u2019objet reste dans l\u2019inventaire. <a href="/t' + d.carnet + '-">Voir le carnet</a></span>';
				});
				// Sous la carte, sur toute sa largeur : l'icône reste à sa place
				(mesure.closest('.vp-carte-1740') || mesure.parentNode).appendChild(panneau);
			});
		});
	}
	function panneauOffrande1740(c, possede, d, p, fini) {
		var b = document.createElement('div');
		b.className = 'vp-off-1740';
		var mes = c.accepte.filter(function (o) { return possede[o.id] && possede[o.id].quantite > 0; });
		var montres = mes.length ? mes : c.accepte;
		var cases = montres.map(function (o, i) {
			var q = possede[o.id] ? possede[o.id].quantite : 0;
			return '<button type="button" class="vp-objet-1740' + (q ? '' : ' manque') + '" data-i="' + i + '" aria-pressed="false" title="' + echapper(o.nom) + '"' + (q ? '' : ' disabled') + '>'
				+ (q > 1 ? '<b>' + q + '</b>' : '') + svgObjet1740(o.icone || (possede[o.id] || {}).icone, 32) + '<small>' + echapper(o.nom) + '</small></button>';
		}).join('');
		var html = '<span class="vp-petit-titre-1740">' + (mes.length ? 'Ce que vous pouvez offrir à ' : 'Ce que ' + echapper(c.nom) + ' accepte').replace(/à $/, 'à ' + echapper(c.nom)) + '</span>'
			+ '<div class="vp-inv-1740">' + cases + '</div>';
		if (!mes.length) {
			html += '<p class="vp-manque-1740">Vous n’avez rien de tout cela. Il vous faut ' + echapper(listeOu1740(c.accepte.map(function (o) { return o.nom.toLowerCase(); })))
				+ '. L’Apothicaire en vend, ou la Source peut en rendre.</p>';
		} else if (!d.carnet) {
			html += '<p class="vp-manque-1740">Votre carnet n’est pas encore ouvert. Le Veilleur l’ouvrira sous peu, revenez dans quelques minutes.</p>';
		} else {
			html += '<p class="rc-erreur-1740" role="alert"></p><div class="vp-pied-off-1740"><span class="vp-note-1740">L’offrande est déposée dans votre carnet. Le Veilleur y répond en 5 à 10 minutes.</span>'
				+ '<button type="button" class="vp-deposer-1740" disabled>Choisir un objet</button></div>';
		}
		b.innerHTML = html;
		if (!mes.length || !d.carnet) { return b; }
		var choisi = null;
		var deposer = $('.vp-deposer-1740', b);
		$$('.vp-inv-1740 button', b).forEach(function (btn) {
			btn.addEventListener('click', function () {
				choisi = montres[Number(btn.getAttribute('data-i'))];
				$$('.vp-inv-1740 button', b).forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
				deposer.disabled = false;
				deposer.textContent = 'Déposer : ' + choisi.nom.toLowerCase();
			});
		});
		deposer.addEventListener('click', function () {
			if (!choisi) { return; }
			deposer.disabled = true;
			var avant = deposer.textContent;
			deposer.textContent = 'Envoi…';
			var qui = d.nom || 'Quelqu’un';
			var message = (choisi.article ? qui + ' dépose ' + choisi.article + ' en offrande pour ' + c.nom + '.'
				: qui + ' dépose son offrande pour ' + c.nom + ' : ' + choisi.nom.charAt(0).toLowerCase() + choisi.nom.slice(1) + '.') + '\n\n'
				+ '[url=' + location.origin + '/#offrande-1740-' + encodeURIComponent(c.cle + '~' + choisi.id).replace(/'/g, '%27') + ']' + choisi.nom + ' pour ' + c.nom + '[/url]';
			posterReponse1740(d.carnet, message).then(function () { carnetMessageEnvoye1740(); fini(choisi); }).catch(function (err) {
				deposer.disabled = false;
				deposer.textContent = avant;
				$('.rc-erreur-1740', b).textContent = 'L’offrande n’a pas pu être déposée' + (err && err.message && !/formulaire|envoi/.test(err.message) ? ' : ' + err.message : '.') + ' Réessayez dans un instant.';
			});
		});
		return b;
	}

	/* ---------- Almanach : boîte « Période de jeu actuelle » de l'accueil et fenêtre ----------
	   Lu dans l'onglet Almanach du Veilleur (/exec?action=almanach), gardé 10 minutes. */
	var SAISONS_SVG_1740 = {
		vinter: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10"></path><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.4 10.4l3.4-.9-.9-3.4M20.6 13.6l-3.4.9.9 3.4M5.9 17.9l.9-3.4-3.4-.9M18.1 6.1l-.9 3.4 3.4.9"></path>',
		var: '<path d="M12 22V11"></path><path d="M12 16c-3 0-5-2-5-5 3 0 5 2 5 5zM12 14c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4z"></path><circle cx="12" cy="6" r="1.4"></circle><path d="M12 4.6c0-1.6 1-2.6 0-2.6s0 1 0 2.6M13.3 5.6c1.4-.6 2.6-.2 2 .7s-1.3 0-2 .4M10.7 5.6c-1.4-.6-2.6-.2-2 .7s1.3 0 2 .4M11 7.2c-.8 1.2-.6 2.4.3 2M13 7.2c.8 1.2.6 2.4-.3 2"></path>',
		sommar: '<circle cx="12" cy="12" r="4.2"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"></path><path d="M10.5 11.2h.01M13.5 11.2h.01M10.6 13.4c.8.6 2 .6 2.8 0"></path>',
		host: '<path d="M5 19C4 11 9 5 19 4c1 9-5 15-14 15z"></path><path d="M5 19l9-10M8.5 15l-.5-3M11 12.2l2.6.3M10 13.4l-1.6-3.6M12.4 10.6l3 .2"></path><path d="M5 19l-2 2"></path>'
	};
	var MOIS_COURTS_1740 = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
	function cleSaison1740(nom) { return String(nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
	function dateIso1740(iso) {
		var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
		return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
	}
	// Jours entiers avant une date (« encore 76 jours ») ; -1 si inconnue ou passée
	function joursAvant1740(iso) {
		var d = dateIso1740(iso);
		if (!d) { return -1; }
		var n = Math.ceil((d.getTime() - Date.now()) / 86400000);
		return n < 0 ? -1 : n;
	}
	function dateCourteJour1740(d) { return (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS_COURTS_1740[d.getMonth()]; }
	// « 1er déc. · 28 févr. » : la fin est la veille du début de la saison suivante
	function datesSaison1740(debut, fin) {
		var a = dateIso1740(debut), b = dateIso1740(fin);
		if (!a) { return ''; }
		if (!b) { return 'dès le ' + dateCourteJour1740(a); }
		b = new Date(b.getFullYear(), b.getMonth(), b.getDate() - 1);
		return dateCourteJour1740(a) + ' · ' + dateCourteJour1740(b);
	}
	function texteJours1740(n) { return n < 0 ? '' : n === 0 ? 'dernier jour' : 'encore ' + n + ' jour' + (n > 1 ? 's' : ''); }

	// Événements de la chronique : formule selon le type et le genre (inclusif si non précisé)
	var EVTS_1740 = {
		deces: { c: '#B8705A', ic: '<path d="M9 11h6v9H9z"></path><path d="M12 11V8"></path><path d="M12 6c-1-1 0-2-1-3M14 5c-.6-.8.2-1.6-.6-2.4"></path>', f: ['s’est éteint', 's’est éteinte', 's’est éteint·e'], p: ['se sont éteints', 'se sont éteintes', 'se sont éteint·es'] },
		naissance: { c: 'var(--accent-clair)', ic: '<path d="M12 21v-9"></path><path d="M12 12c-3 0-5-2-5-5 3 0 5 2 5 5zM12 12c3 0 5-2 5-5-3 0-5 2-5 5z"></path>', f: ['est né', 'est née', 'est né·e'], p: ['sont nés', 'sont nées', 'sont né·es'] },
		mariage: { c: '#C9B27A', ic: '<circle cx="9.5" cy="13" r="4.5"></circle><circle cx="14.5" cy="13" r="4.5"></circle><path d="M11 5l1 2 1-2"></path>', f: ['s’est marié', 's’est mariée', 's’est marié·e'], p: ['se sont unis', 'se sont unies', 'se sont uni·es'] },
		divorce: { c: '#A9846A', ic: '<circle cx="7" cy="13" r="4"></circle><circle cx="17" cy="13" r="4"></circle><path d="M12 6v14" stroke-dasharray="2 2"></path>', f: ['a divorcé', 'a divorcé', 'a divorcé'], p: ['ont divorcé', 'ont divorcé', 'ont divorcé'] },
		separation: { c: '#A9846A', ic: '<circle cx="7" cy="13" r="4"></circle><circle cx="17" cy="13" r="4"></circle><path d="M12 6v14" stroke-dasharray="2 2"></path>', f: ['s\u2019est séparé', 's\u2019est séparée', 's\u2019est séparé\u00b7e'], p: ['se sont séparés', 'se sont séparées', 'se sont séparé\u00b7es'] },
		depart: { c: 'var(--texte-doux)', ic: '<path d="M4 20h7l3-7 6-6"></path><path d="M15 7h5v5"></path>', f: ['a quitté Skuggfors', 'a quitté Skuggfors', 'a quitté Skuggfors'], p: ['ont quitté Skuggfors', 'ont quitté Skuggfors', 'ont quitté Skuggfors'] },
		arrivee: { c: 'var(--accent-clair)', ic: '<path d="M6 20V9l6-4 6 4v11"></path><path d="M10 20v-5h4v5"></path>', f: ['est arrivé à Skuggfors', 'est arrivée à Skuggfors', 'est arrivé·e à Skuggfors'], p: ['sont arrivés à Skuggfors', 'sont arrivées à Skuggfors', 'sont arrivé·es à Skuggfors'] }
	};
	function evenement1740(e) {
		var cle = cleSaison1740(e.type).replace(/[^a-z]/g, '');
		cle = /^dec/.test(cle) ? 'deces' : /^nai/.test(cle) ? 'naissance' : /^mar/.test(cle) ? 'mariage' : /^div/.test(cle) ? 'divorce' : /^sep/.test(cle) ? 'separation' : /^dep/.test(cle) ? 'depart' : /^arr/.test(cle) ? 'arrivee' : '';
		var t = EVTS_1740[cle];
		var noms = e.personnages || '';
		var pluriel = /\s(et|&)\s|,/.test(noms);
		var g = cleSaison1740(e.genre);
		var k = /^(femme|f|elle)/.test(g) ? 1 : /^(homme|h|il|m)/.test(g) ? 0 : 2;
		var quoi = t ? (pluriel ? t.p : t.f)[k] : String(e.type || '').toLowerCase();
		var c = t ? t.c : 'var(--accent-clair)';
		return '<div class="vp-carte-1740"><span class="vp-los-1740" style="color:' + c + '"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(-45deg)">' + (t ? t.ic : '') + '</svg></span>'
			+ '<div><div><b>' + echapper(noms) + '</b></div><div class="vp-note-1740"><span class="alm-evt-quoi-1740" style="color:' + c + '">' + echapper(quoi) + '</span>' + (e.note ? ' · ' + echapper(e.note) : '') + '</div></div></div>';
	}

	function initAlmanach1740() {
		var boite = $('#accueil-1740 .periode');
		var barre = $('#barre-1740');
		if ((!boite && !barre) || !window.fetch) { return; }
		var cle = 'almanach-1740';
		var donnees = null;
		var bouton = null;
		function cleVue(d) { return d.saison + ' ' + (d.annee || ''); }
		function ouvrir(retour) {
			if (!donnees) { return; }
			try { localStorage.setItem('almanach-vu-1740', cleVue(donnees)); } catch (e) { /* rien */ }
			var point = bouton ? $('.point-1740', bouton) : null;
			if (point) { point.remove(); }
			ouvrirAlmanach1740(donnees, retour);
		}
		function afficher(d) {
			if (!d || !d.ok || !d.saison) { return; }
			donnees = d;
			var icone = SAISONS_SVG_1740[cleSaison1740(d.saison)] || '';
			// Bouton de la barre d'outils : icône de la saison en cours, pastille au changement de saison
			if (barre) {
				bouton = $('[data-outil="almanach"]', barre);
				if (!bouton) {
					bouton = document.createElement('a');
					bouton.href = '#';
					bouton.className = 'outil';
					bouton.setAttribute('data-outil', 'almanach');
					bouton.setAttribute('aria-haspopup', 'dialog');
					// Dans le groupe du journal : après la carte (le 2e outil à partir du journal), avant le registre
					var journal = $('[data-outil="journal"]', barre);
					var groupe = journal ? $$('.outil', barre).filter(function (o) { return o === journal || (journal.compareDocumentPosition(o) & 4); }) : [];
					var avant = groupe[2] || null;
					if (!avant) {
						var esps = $$('.barre-esp', barre);
						avant = esps.length ? esps[esps.length - 1] : null;
					}
					barre.insertBefore(bouton, avant && avant.parentNode === barre ? avant : null);
					bouton.addEventListener('click', function (e) { e.preventDefault(); ouvrir(bouton); });
				}
				bouton.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">' + icone + '</svg><span class="etiquette">Almanach</span>';
				bouton.setAttribute('aria-label', 'Almanach : ' + d.saison + (d.annee ? ' ' + d.annee : ''));
				var vu = '';
				try { vu = localStorage.getItem('almanach-vu-1740') || ''; } catch (e) { /* rien */ }
				if (vu !== cleVue(d)) {
					var p = document.createElement('span');
					p.className = 'sceau point-1740';
					p.textContent = '1';
					bouton.appendChild(p);
				}
			}
			if (!boite) { return; }
			boite.setAttribute('data-saison', d.saison);
			var nom = $('.periode-nom', boite), fr = $('.periode-fr', boite);
			if (nom) { nom.textContent = d.saison + (d.annee ? ' ' + d.annee : ''); }
			if (fr) { fr.textContent = d.fr ? '· ' + d.fr : ''; }
			var reste = $('.periode-reste', boite);
			if (!reste) { reste = document.createElement('span'); reste.className = 'periode-reste'; boite.appendChild(reste); }
			var n = joursAvant1740(d.fin);
			reste.textContent = texteJours1740(n);
			reste.hidden = n < 0;
			reste.classList.toggle('proche', n >= 0 && n <= (d.rappel || 14));
			if (!boite.classList.contains('almanach-1740')) {
				boite.classList.add('almanach-1740');
				boite.setAttribute('role', 'button');
				boite.setAttribute('tabindex', '0');
				boite.setAttribute('title', 'Ouvrir l’almanach');
				boite.addEventListener('click', function () { ouvrir(boite); });
				boite.addEventListener('keydown', function (e) {
					if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(boite); }
				});
			}
		}
		var garde = null;
		try { garde = JSON.parse(localStorage.getItem(cle) || 'null'); } catch (e) { /* rien */ }
		if (garde && garde.d) {
			afficher(garde.d);
			if (Date.now() - garde.t < 10 * 60 * 1000) { return; }
		}
		var url = urlVeilleur1740('action=almanach');
		if (!url) { return; }
		fetch(url).then(function (r) { return r.json(); }).then(function (d) {
			try { localStorage.setItem(cle, JSON.stringify({ t: Date.now(), d: d })); } catch (e) { /* rien */ }
			afficher(d);
		}).catch(function () { /* le Veilleur ne répond pas : la boîte garde son texte */ });
	}

	function ouvrirAlmanach1740(d, retour) {
		if ($('.alm-voile-1740')) { return; }
		function bloc(titre, corps, plein, classe) {
			return '<section class="vp-bloc-1740"><span class="vp-coins-1740" aria-hidden="true"></span><h2 class="vp-bloc-tete-1740">' + titre + '</h2>'
				+ '<div class="vp-bloc-corps-1740' + (plein ? ' plein' : '') + (classe ? ' ' + classe : '') + '">' + corps + '</div></section>';
		}
		function ligne(l, v) { return '<div class="vp-ligne-1740"><span class="vp-petit-titre-1740">' + l + '</span><span>' + v + '</span></div>'; }
		var saisons = (d.saisons || []).map(function (x) {
			var n = joursAvant1740(x.fin);
			var etat = x.etat === 'passee' ? 'passée' : x.etat === 'actuelle' ? (texteJours1740(n) || 'en cours') : 'à venir';
			return '<div class="alm-saison-1740 ' + (x.etat === 'passee' ? 'passee' : x.etat === 'actuelle' ? 'actuelle' : '') + '">'
				+ '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SAISONS_SVG_1740[cleSaison1740(x.saison)] || '') + '</svg>'
				+ '<span class="alm-nom-1740">' + echapper(x.saison) + '</span><span class="alm-fr-1740">' + echapper(x.fr || '') + '</span>'
				+ '<span class="alm-dates-1740">' + echapper(datesSaison1740(x.debut, x.fin)) + '</span><span class="alm-etat-1740">' + echapper(etat) + '</span></div>';
		}).join('');
		var los = '<span class="vp-los-1740" style="color:var(--accent-clair)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" style="transform:rotate(-45deg)">'
			+ (SAISONS_SVG_1740[cleSaison1740(d.saison)] || '') + '</svg></span>';
		var rode = (d.rode || []).map(function (c) {
			var note = [c.moments, (c.lieux || []).join(', ')].filter(Boolean).join(' · ');
			return '<div class="vp-carte-1740">' + los + '<div><div><b>' + echapper(c.nom) + '</b></div>' + (note ? '<div class="vp-note-1740">' + echapper(note) + '</div>' : '') + '</div></div>';
		}).join('') || '<p class="vp-vide-1740">Rien de particulier ne rôde cette saison.</p>';
		var ds = d.debutSaison || {};
		var debut = '<div class="vp-lignes-1740">'
			+ ligne('Jetons', echapper(ds.jetons) + ' pour chaque âme, à dépenser à la Source ou chez l’Apothicaire')
			+ ligne('Offrandes', 'toutes à refaire, pour le pacte et chaque esprit de la demeure')
			+ ligne('Oublis', 'l’emprise ou la rancune monte, et le carnet le raconte')
			+ ligne('Courroux', 'ajusté selon ce que la saison a apporté') + '</div>';
		var b = d.bilan;
		var evts = (d.evenements || []).map(evenement1740).join('');
		var passee = '';
		if (b || evts) {
			passee = (b ? bloc('Le bilan du Veilleur', '<div class="vp-lignes-1740">'
				+ (b.rencontres ? ligne('Rencontres', echapper(b.rencontres)) : '')
				+ (b.courroux ? ligne('Courroux', echapper(b.courroux)) : '')
				+ (b.offrandes ? ligne('Offrandes', echapper(b.offrandes)) : '')
				+ ligne('Oubliées', b.oubliees && b.oubliees.length ? b.oubliees.map(function (o) {
					var m = /^(.*?) envers (.*)$/.exec(o);
					return m ? '<span class="alm-noms-1740">' + echapper(m[1]) + '</span> envers ' + echapper(m[2]) : echapper(o);
				}).join(', ') : 'aucune') + '</div>') : '')
				+ (evts ? bloc('Ce qu’on retiendra de ' + echapper(d.precedente || ''), '<div class="alm-evts-1740">' + evts + '</div>') : '');
		}
		var fetes = d.fetes ? '<div class="alm-fetes-1740">' + echapper(d.fetes).replace(/\n/g, '<br>') + '</div>' : '<p class="vp-vide-1740">Rien d’écrit pour cette saison.</p>';
		var onglets = [
			[echapper(d.saison), bloc('Les saisons', '<div class="alm-saisons-1740">' + saisons + '</div>', true)
				+ '<div class="alm-paire-1740">' + bloc('Ce qui rôde en ' + echapper(d.saison), rode, false, 'alm-rodent-1740') + bloc('Au début de la saison', debut) + '</div>'],
			[d.precedente ? echapper(d.precedente) + ', la saison passée' : 'La saison passée', passee || '<p class="vp-vide-1740">Rien à raconter pour l’instant.</p>'],
			['Fêtes et coutumes', bloc('Fêtes et coutumes de ' + echapper(d.saison), fetes, true)]
		];
		var orn = '<svg class="ornement-1740" viewBox="0 0 220 14" width="220" height="14" aria-hidden="true"><path class="filet" d="M0 7 H96 M124 7 H220"></path><path class="losange" d="M110 1 L116 7 L110 13 L104 7 Z"></path><circle class="point" cx="100" cy="7" r="1.4"></circle><circle class="point" cx="120" cy="7" r="1.4"></circle></svg>';
		var voile = document.createElement('div');
		voile.className = 'vpf-voile-1740 alm-voile-1740';
		voile.innerHTML = '<button type="button" class="vpf-fond-1740" aria-label="Fermer l’almanach"></button>'
			+ '<div class="vpf-zone-1740"><div class="vpf-fenetre-1740" role="dialog" aria-modal="true" aria-label="Almanach">'
			+ '<div class="vpf-barre-1740"><button type="button" class="vpf-fermer-1740" aria-label="Fermer"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></div>'
			+ '<div class="vpf-contenu-1740"><div class="vp-1740 alm-1740">'
			+ '<header class="cadre-orne vp-tete-1740"><span class="vp-sur-1740">Skuggfors, an ' + echapper(d.annee || '') + '</span><div class="vp-nom-ligne-1740"><h1 class="vp-nom-1740">L’almanach</h1></div>' + orn + '</header>'
			+ '<article class="cadre-orne vp-cadre-1740"><div class="vp-onglets-1740" role="tablist" aria-label="Almanach">'
			+ onglets.map(function (o, i) { return '<button type="button" role="tab" class="vp-onglet-1740" id="alm-o-' + i + '" aria-controls="alm-p-' + i + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + '>' + o[0] + '</button>'; }).join('')
			+ '</div>'
			+ onglets.map(function (o, i) { return '<div class="vp-panneau-1740" role="tabpanel" id="alm-p-' + i + '" aria-labelledby="alm-o-' + i + '"' + (i ? ' hidden' : '') + '>' + o[1] + '</div>'; }).join('')
			+ '</article></div></div></div></div>';
		document.body.appendChild(voile);
		document.documentElement.classList.add('vpf-ouvert-1740');
		var ref = $('#main-content') || $('#wrap');
		var fen = $('.vpf-fenetre-1740', voile);
		var bord = ref ? ref.getBoundingClientRect() : null;
		if (bord && bord.width > 300 && window.innerWidth > 760) {
			fen.style.width = Math.round(bord.width) + 'px';
			fen.style.marginLeft = Math.round(bord.left) + 'px';
		}
		var tabs = $$('.vp-onglet-1740', voile);
		function choisir(t) {
			tabs.forEach(function (x) {
				var oui = x === t;
				x.setAttribute('aria-selected', String(oui));
				x.tabIndex = oui ? 0 : -1;
				$('#' + x.getAttribute('aria-controls'), voile).hidden = !oui;
			});
		}
		tabs.forEach(function (t, i) {
			t.addEventListener('click', function () { choisir(t); });
			t.addEventListener('keydown', function (e) {
				var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
				if (k) { e.preventDefault(); var n = tabs[(i + k + tabs.length) % tabs.length]; choisir(n); n.focus(); }
			});
		});
		function fermer() {
			voile.remove();
			document.documentElement.classList.remove('vpf-ouvert-1740');
			document.removeEventListener('keydown', clavier, true);
			if (retour && retour.focus) { retour.focus(); }
		}
		function clavier(e) { if (e.key === 'Escape') { e.preventDefault(); fermer(); } }
		$('.vpf-fond-1740', voile).addEventListener('click', fermer);
		$('.vpf-fermer-1740', voile).addEventListener('click', fermer);
		$('.vpf-zone-1740', voile).addEventListener('click', function (e) { if (e.target === this) { fermer(); } });
		document.addEventListener('keydown', clavier, true);
		$('.vpf-fermer-1740', voile).focus();
	}

	/* ---------- Carnet dans la barre d'outils : lien vers son carnet, pastille des nouveaux messages ----------
	   Le numéro du carnet vient du Veilleur (colonne Carnet), gardé dans le navigateur.
	   Le nombre de réponses est lu dans la liste du forum des carnets ; « vu » = nombre au dernier passage. */
	/* ---------- Champ Âge : un nombre en chiffres seulement ----------
	   Sur les formulaires du forum (modifier son profil, inscription), le champ
	   dont l'étiquette commence par « Âge » n'accepte que des chiffres (3 au plus).
	   Une ancienne valeur comme « 32 ans » devient « 32 ». */
	function initChampAge1740() {
		$$('form dl').forEach(function (dl) {
			var dt = $('dt', dl);
			if (!dt) { return; }
			var etiquette = ($('label', dt) || dt).textContent.replace(/[*\s]+/g, ' ').trim();
			if (!/^[âa]ge\b/i.test(etiquette)) { return; }
			$$('dd input[type="text"], dd input:not([type])', dl).forEach(function (inp) {
				if (inp.dataset.age1740) { return; }
				inp.dataset.age1740 = '1';
				var m = /\d+/.exec(inp.value);
				inp.value = m ? m[0].slice(0, 3) : '';
				inp.setAttribute('inputmode', 'numeric');
				inp.setAttribute('pattern', '[0-9]{1,3}');
				inp.setAttribute('maxlength', '3');
				inp.setAttribute('title', 'Un nombre en chiffres, par exemple 32');
				if (!inp.getAttribute('placeholder')) { inp.setAttribute('placeholder', '32'); }
				inp.addEventListener('input', function () {
					var v = inp.value.replace(/\D/g, '').slice(0, 3);
					if (v !== inp.value) { inp.value = v; }
				});
			});
		});
	}

	function initCarnetBarre1740() {
		var u = window._userdata || {};
		var uid = String(u.session_logged_in) === '1' ? String(u.user_id || '') : '';
		var outil = $('#barre-1740 [data-outil="reves"], #barre-1740 [data-outil="carnet"]');
		if (!outil || !uid || !window.fetch) { return; }
		var etiquette = $('.etiquette', outil);
		if (etiquette) { etiquette.textContent = 'Carnet'; }
		outil.setAttribute('aria-label', 'Carnet');
		var forum = CONFIG.forumCarnets || 49;
		var cleNum = 'carnet-num-1740-' + uid, cleVu = 'carnet-vu-1740-' + uid, cleLu = 'carnet-lu-1740-' + uid;
		function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
		function ecrire(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* rien */ } }
		function pastille(n) {
			var sceau = $('[data-compteur="reves"], [data-compteur="carnet"]', outil);
			if (!sceau) { sceau = document.createElement('span'); sceau.className = 'sceau'; sceau.setAttribute('data-compteur', 'carnet'); outil.appendChild(sceau); }
			if (n > 0) { sceau.textContent = n > 99 ? '99+' : String(n); sceau.removeAttribute('data-vide'); }
			else { sceau.textContent = ''; sceau.setAttribute('data-vide', ''); }
		}
		// Nombre de réponses du carnet, lu dans la liste du forum (quelques pages au plus)
		function compter(num, page) {
			page = page || 0;
			return fetch('/f' + forum + (page ? 'p' + page : '') + '-', { credentials: 'same-origin' })
				.then(function (r) { return r.text(); })
				.then(function (html) {
					var doc = new DOMParser().parseFromString(html, 'text/html');
					var a = doc.querySelector('a.topictitle[href^="/t' + num + '-"], a.topictitle[href*="/t' + num + '-"]');
					if (a) {
						var ligne = a.closest('li, tr') || doc;
						var nb = $('.sujet-nb-1740.posts', ligne);
						return nb ? parseInt(nb.textContent.replace(/\D/g, ''), 10) || 0 : null;
					}
					var suite = doc.querySelector('a[href*="/f' + forum + 'p' + (page + 50) + '-"]');
					return suite && page < 200 ? compter(num, page + 50) : null;
				});
		}
		function brancher(num) {
			outil.setAttribute('href', '/t' + num + '-');
			// Dans son propre carnet : tout est vu
			var ici = $('.post-1740') && numeroSujet1740() === num;
			var garde = null;
			try { garde = JSON.parse(sessionStorage.getItem(cleLu) || 'null'); } catch (e) { /* rien */ }
			var frais = garde && Date.now() - garde.t < 2 * 60 * 1000 && !ici;
			var promesse = frais ? Promise.resolve(garde.n) : compter(num).then(function (n) {
				try { sessionStorage.setItem(cleLu, JSON.stringify({ t: Date.now(), n: n })); } catch (e) { /* rien */ }
				return n;
			});
			promesse.then(function (n) {
				if (n === null || n === undefined) { return; }
				var vu = lire(cleVu);
				if (ici || vu === null) { ecrire(cleVu, n); pastille(0); return; }
				pastille(Math.max(0, n - (parseInt(vu, 10) || 0)));
			}).catch(function () { /* la liste ne répond pas : pas de pastille */ });
		}
		var num = parseInt(lire(cleNum), 10) || 0;
		if (num) { brancher(num); return; }
		outil.setAttribute('href', '/f' + forum + '-');
		var url = urlVeilleur1740('action=profil&membre=' + uid);
		if (!url) { return; }
		fetch(url).then(function (r) { return r.json(); }).then(function (d) {
			if (d && d.carnet) { ecrire(cleNum, d.carnet); brancher(d.carnet); }
		}).catch(function () { /* le Veilleur ne répond pas : lien vers le forum des carnets */ });
	}
	// Son propre message (offrande depuis le profil) ne compte pas comme nouveau
	function carnetMessageEnvoye1740() {
		var u = window._userdata || {};
		var cle = 'carnet-vu-1740-' + (u.user_id || '');
		try {
			var vu = localStorage.getItem(cle);
			if (vu !== null) { localStorage.setItem(cle, String((parseInt(vu, 10) || 0) + 1)); }
			sessionStorage.removeItem('carnet-lu-1740-' + (u.user_id || ''));
		} catch (e) { /* rien */ }
	}

	// Lecteur YouTube : rangée compacte avec pochette ternie ; la fenêtre YouTube (200 × 200,
	// minimum exigé par YouTube) se déplie pendant l'écoute et se replie à la pause.
	// Rien ne joue sans clic ; l'ambiance de la bannière se coupe quand la playlist démarre.
	function lecteurYoutube1740(zone, url) {
		var liste = (/[?&]list=([\w-]+)/.exec(url) || [])[1] || '';
		var video = (/[?&]v=([\w-]{6,})/.exec(url) || /youtu\.be\/([\w-]{6,})/.exec(url) || /\/(?:embed|shorts)\/([\w-]{6,})/.exec(url) || [])[1] || '';
		if (!liste && !video) { return; }
		var lire = $('.vp-lire-1740', zone);
		var prec = $('.vp-prec-1740', zone);
		var suiv = $('.vp-suiv-1740', zone);
		var piste = $('.vp-piste-1740', zone);
		var num = $('.vp-num-1740', zone);
		var fenetre = $('.vp-fenetre-1740', zone);
		var pochette = $('.vp-pochette-1740', zone);
		var image = $('img', pochette);
		if (liste) { prec.hidden = false; suiv.hidden = false; }
		function couverture(id) {
			if (!id) { return; }
			image.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
			image.hidden = false;
		}
		couverture(video);
		var lecteur = null;
		function icone(joue) {
			$('path', lire).setAttribute('d', joue ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z');
			lire.setAttribute('aria-label', joue ? 'Pause' : 'Lecture');
			pochette.classList.toggle('joue', joue);
		}
		function infos() {
			if (!lecteur || !lecteur.getVideoData) { return; }
			var d = lecteur.getVideoData();
			if (d && d.title) { piste.textContent = d.title; }
			if (d && d.video_id) { couverture(d.video_id); }
			var tout = lecteur.getPlaylist && lecteur.getPlaylist();
			if (tout && tout.length) { num.textContent = 'Piste ' + (lecteur.getPlaylistIndex() + 1) + ' sur ' + tout.length; }
		}
		function creer() {
			var vars = { controls: 0, rel: 0, playsinline: 1, origin: location.origin };
			if (liste) { vars.listType = 'playlist'; vars.list = liste; }
			lecteur = new YT.Player('vp-yt-1740', {
				width: 200, height: 200, videoId: video || undefined, playerVars: vars,
				events: {
					onReady: infos,
					onStateChange: function (e) {
						var joue = e.data === YT.PlayerState.PLAYING;
						var tampon = e.data === YT.PlayerState.BUFFERING;
						icone(joue);
						infos();
						if (joue || tampon) { fenetre.hidden = false; }
						if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) { fenetre.hidden = true; }
						if (joue && window.couperAmbiance1740) { window.couperAmbiance1740(); }
					}
				}
			});
		}
		if (window.YT && window.YT.Player) { creer(); }
		else {
			var avant = window.onYouTubeIframeAPIReady;
			window.onYouTubeIframeAPIReady = function () { if (avant) { avant(); } creer(); };
			if (!$('script[src*="youtube.com/iframe_api"]')) {
				var sc = document.createElement('script');
				sc.src = 'https://www.youtube.com/iframe_api';
				document.head.appendChild(sc);
			}
		}
		lire.addEventListener('click', function () {
			if (!lecteur || !lecteur.getPlayerState) { return; }
			if (lecteur.getPlayerState() === YT.PlayerState.PLAYING) { lecteur.pauseVideo(); }
			else { fenetre.hidden = false; lecteur.playVideo(); }
		});
		prec.addEventListener('click', function () { if (lecteur && lecteur.previousVideo) { lecteur.previousVideo(); } });
		suiv.addEventListener('click', function () { if (lecteur && lecteur.nextVideo) { lecteur.nextVideo(); } });
	}

	/* ------------------------------------------------------------------
	   Profil en fenêtre : un clic sur un lien de profil (/u12) ouvre le
	   profil par-dessus la page. Ctrl+clic, clic du milieu ou nouvel onglet :
	   la vraie page. Fermeture : clic à l'extérieur, bouton ou Échap.
	   ------------------------------------------------------------------ */
	var RE_PROFIL_1740 = /^\/u(\d+)(-[^\/?#]*)?\/?$/;

	function initProfilFenetre() {
		if ($('#vp-1740') || document.documentElement.hasAttribute('data-profil-fenetre-1740')) { return; }
		document.documentElement.setAttribute('data-profil-fenetre-1740', '');
		var voile = null;
		var retour = null;

		function fermer() {
			if (!voile) { return; }
			voile.remove();
			voile = null;
			document.documentElement.classList.remove('vpf-ouvert-1740');
			document.removeEventListener('keydown', clavier, true);
			if (retour && retour.focus) { retour.focus(); }
		}
		function clavier(e) {
			if (e.key === 'Escape') { e.preventDefault(); fermer(); }
		}
		function ouvrir(href) {
			if (!voile) {
				voile = document.createElement('div');
				voile.className = 'vpf-voile-1740';
				voile.innerHTML = '<button type="button" class="vpf-fond-1740" aria-label="Fermer le profil"></button>'
					+ '<div class="vpf-zone-1740"><div class="vpf-fenetre-1740" role="dialog" aria-modal="true" aria-label="Profil">'
					+ '<div class="vpf-barre-1740"><a class="vpf-page-1740" href="#" target="_blank" rel="noopener">Ouvrir la page du profil</a>'
					+ '<button type="button" class="vpf-fermer-1740" aria-label="Fermer"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></div>'
					+ '<div class="vpf-contenu-1740"></div></div></div>';
				document.body.appendChild(voile);
				$('.vpf-fond-1740', voile).addEventListener('click', fermer);
				$('.vpf-fermer-1740', voile).addEventListener('click', fermer);
				$('.vpf-zone-1740', voile).addEventListener('click', function (e) { if (e.target === this) { fermer(); } });
				document.addEventListener('keydown', clavier, true);
			}
			// Même largeur et même place que la colonne du forum derrière
			var ref = $('#main-content') || $('#wrap');
			var fen = $('.vpf-fenetre-1740', voile);
			if (ref && window.innerWidth > 760) {
				var bord = ref.getBoundingClientRect();
				fen.style.width = Math.round(bord.width) + 'px';
				fen.style.marginLeft = Math.round(bord.left) + 'px';
			}
			$('.vpf-page-1740', voile).href = href;
			document.documentElement.classList.add('vpf-ouvert-1740');
			var contenu = $('.vpf-contenu-1740', voile);
			contenu.innerHTML = '<p class="vpf-attente-1740">Le registre s’ouvre…</p>';
			$('.vpf-zone-1740', voile).scrollTop = 0;
			$('.vpf-fermer-1740', voile).focus();
			fetch(href, { credentials: 'same-origin' })
				.then(function (r) { if (!r.ok) { throw new Error('page'); } return r.text(); })
				.then(function (html) {
					if (!voile) { return; }
					var doc = new DOMParser().parseFromString(html, 'text/html');
					var vp = doc.getElementById('vp-1740');
					if (!vp) { throw new Error('profil'); }
					contenu.innerHTML = '';
					contenu.appendChild(document.importNode(vp, true));
					initVoirProfil();
				})
				.catch(function () { location.href = href; });   // en cas de problème : la vraie page
		}

		document.addEventListener('click', function (e) {
			if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) { return; }
			var a = e.target.closest && e.target.closest('a[href]');
			if (!a || a.target === '_blank' || a.classList.contains('vpf-page-1740') || a.closest('form')) { return; }
			var u;
			try { u = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
			if (u.origin !== location.origin || !RE_PROFIL_1740.test(u.pathname) || u.search) { return; }
			e.preventDefault();
			if (!voile) { retour = a; }
			ouvrir(u.pathname);
		});
	}

	/* ---------- Sujets surveillés : icônes du thème et préfixes ---------- */
	var SVG_ETAT_1740 = '<svg class="etat-sujet-1740" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">'
		+ '<g class="e-nouveau"><circle class="disque" cx="12" cy="12" r="9"></circle><g class="petales"><circle cx="21" cy="12" r="9"></circle><circle cx="3" cy="12" r="9"></circle></g><circle class="coeur" cx="12" cy="12" r="2"></circle></g>'
		+ '<g class="e-lu"><circle cx="12" cy="12" r="9"></circle></g>'
		+ '<g class="e-scelle"><circle class="cire" cx="12" cy="12" r="9"></circle><circle class="empreinte" cx="12" cy="12" r="5"></circle></g>'
		+ '<g class="e-annonce"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z"></path></g>'
		+ '<g class="e-epingle"><circle cx="12" cy="8" r="4"></circle><path d="M12 12v9"></path></g></svg>';
	function initSurveilles() {
		var table = $('#cp-main table.table1');
		if (!table || !/watchsearch|favouritesearch/.test(location.search)) { return; }
		var I = {};
		try { I = JSON.parse(localStorage.getItem('sujets1740') || '{}'); } catch (e) {}
		function parmi(liste, src) { return (liste || []).some(function (x) { return x && memeImage(src, x); }); }
		function imageDe(td) {
			var img = $('img', td);
			if (img) { return img.getAttribute('src') || ''; }
			var el = [td].concat($$('*', td));
			for (var i = 0; i < el.length; i++) {
				var bg = getComputedStyle(el[i]).backgroundImage;
				if (bg && bg !== 'none') { return bg.replace(/^url\(["']?|["']?\)$/g, ''); }
			}
			return '';
		}
		$$('tbody tr', table).forEach(function (tr) {
			var cases = tr.children;
			if (cases.length < 3) { return; }
			var icone = cases[0], titre = cases[1];
			/* « Annonce: » / « Note: » devant le titre */
			var type = '';
			var gras = $('strong, b', titre);
			if (gras && /:\s*$/.test(gras.textContent) && !gras.closest('a')) {
				type = gras.textContent.replace(/:\s*$/, '').trim();
				gras.remove();
			}
			var src = imageDe(icone);
			var etat = 'lu';
			if (/annonce/i.test(type) || parmi(I.annonce, src)) { etat = 'annonce'; }
			else if (/note|post-it|épingl/i.test(type) || parmi(I.epingle, src)) { etat = 'epingle'; }
			else if (parmi(I.scelle, src) || /lock/i.test(src)) { etat = 'scelle'; }
			else if (parmi(I.nouveau, src) || /new|unread/i.test(src)) { etat = 'nouveau'; }
			tr.classList.add('est-' + etat);
			icone.classList.add('icone-surveille-1740');
			icone.innerHTML = SVG_ETAT_1740;
			if (etat === 'annonce' || etat === 'epingle') {
				var marque = document.createElement('span');
				marque.className = 'sujet-prefixe-1740';
				marque.textContent = etat === 'annonce' ? 'Annonce' : 'Épinglé';
				titre.insertBefore(marque, titre.firstChild);
			}
		});
	}

	/* ---------- Résultats de recherche (sujets) : même présentation que la liste des sujets ---------- */
	function initRecherche() {
		var listes = $$('#main-content ul.topiclist.topics.search');
		if (!listes.length) { return; }
		var I = {};
		try { I = JSON.parse(localStorage.getItem('sujets1740') || '{}'); } catch (e) {}
		function parmi(l, src) { return (l || []).some(function (x) { return x && memeImage(src, x); }); }
		listes.forEach(function (ul) {
			var bloc = ul.closest('.forabg') || ul.parentNode;
			var entete = $('ul.topiclist li.header', bloc);
			var col = function (sel, def) { var el = entete && $(sel, entete); return el ? el.textContent.trim() : def; };
			var cadre = document.createElement('div');
			cadre.className = 'liste-1740 recherche-1740';
			cadre.innerHTML = '<div class="groupes-1740"><div class="groupe-1740 boite-1740"><div class="groupe-tete-1740">'
				+ '<span></span><span class="groupe-nom-1740">' + echapper(col('dt', 'Sujets')) + '</span>'
				+ '<span class="groupe-col-1740">' + echapper(col('dd.posts', 'Réponses')) + '</span>'
				+ '<span class="groupe-col-1740">' + echapper(col('dd.views', 'Vues')) + '</span>'
				+ '<span class="groupe-col-1740 groupe-dernier-1740">Dernier écrit</span></div>'
				+ '<ul class="topiclist topics groupe-liste-1740"></ul></div></div>';
			var dest = $('.groupe-liste-1740', cadre);
			$$('li.row', ul).forEach(function (li) {
				var dl = $('dl', li);
				if (!dl) { return; }
				var src = (dl.getAttribute('style') || '').replace(/^.*url\(['"]?|['"]?\).*$/g, '');
				var gras = $('.topic-title-container > strong, .topic-title-container > b', dl);
				var type = gras ? gras.textContent.replace(/:\s*$/, '').trim() : '';
				var etat = 'lu';
				if (/annonce/i.test(type) || parmi(I.annonce, src) || /announce|global/i.test(src)) { etat = 'annonce'; }
				else if (/note|post-it|épingl/i.test(type) || parmi(I.epingle, src) || /sticky/i.test(src)) { etat = 'epingle'; }
				else if (parmi(I.scelle, src) || /lock/i.test(src)) { etat = 'scelle'; }
				else if (parmi(I.nouveau, src) || /unread|_new/i.test(src)) { etat = 'nouveau'; }
				var titre = $('a.topictitle', dl);
				var auteur = $('.topic-author', dl);
				var dernier = $('dd.lastpost', dl);
				var rang = document.createElement('li');
				rang.className = 'row sujet-1740 est-' + etat;
				rang.innerHTML = SVG_ETAT_1740 + '<div class="sujet-infos-1740"><h2 class="topic-title"></h2></div>'
					+ '<span class="sujet-nb-1740 posts"></span><span class="sujet-nb-1740 views"></span>'
					+ '<div class="sujet-dernier-1740 lastpost"><span class="sujet-dernier-infos-1740"><span class="dernier-auteur-1740"></span><span class="dernier-date-1740"></span></span><span class="dernier-lien-1740"></span></div>';
				var infos = $('.sujet-infos-1740', rang);
				if (etat === 'annonce' || etat === 'epingle') {
					var marque = document.createElement('span');
					marque.className = 'sujet-prefixe-1740';
					marque.textContent = etat === 'annonce' ? 'Annonce' : 'Épinglé';
					infos.insertBefore(marque, infos.firstChild);
				}
				if (titre) { titre.textContent = titre.textContent.trim(); $('h2', rang).appendChild(titre); }
				if (auteur) { infos.appendChild(auteur); }
				var p = $('dd.posts', dl), v = $('dd.views', dl);
				$('.posts', rang).textContent = p ? p.textContent.trim() : '';
				$('.views', rang).textContent = v ? v.textContent.trim() : '';
				if (dernier) {
					var nom = $('a[href^="/u"]', dernier);
					var lien = $('a[href*="#"]', dernier);
					var date = dernier.textContent.replace(/Derniers? Messages?/i, '');
					if (nom) { date = date.replace(nom.textContent, ''); $('.dernier-auteur-1740', rang).appendChild(nom); }
					$('.dernier-date-1740', rang).textContent = date.replace(/\s+/g, ' ').trim();
					if (lien) { $('.dernier-lien-1740', rang).appendChild(lien); }
				}
				dest.appendChild(rang);
			});
			bloc.parentNode.insertBefore(cadre, bloc);
			bloc.remove();
		});
	}

	/* ---------- Têtes de page pour les pages sans template (recherche, groupe\u2026) ---------- */
	var ORNEMENT_1740 = '<svg class="ornement-1740" viewBox="0 0 220 14" width="220" height="14" aria-hidden="true"><path class="filet" d="M0 7 H96 M124 7 H220"></path><path class="losange" d="M110 1 L116 7 L110 13 L104 7 Z"></path><circle class="point" cx="100" cy="7" r="1.4"></circle><circle class="point" cx="120" cy="7" r="1.4"></circle></svg>';
	function poserTete(avant, surtitre, titre) {
		var tete = document.createElement('section');
		tete.className = 'cadre-orne sujet-cadre-1740 page-tete-1740';
		tete.innerHTML = '<span class="sujet-surtitre-1740">' + echapper(surtitre) + '</span><h1 class="page-title">' + echapper(titre) + '</h1>' + ORNEMENT_1740;
		avant.parentNode.insertBefore(tete, avant);
		return tete;
	}
	function tetesSecondaires() {
		var zone = $('#main-content');
		if (!zone || $('.page-tete-1740', zone)) { return; }
		// Recherche : « 6 résultats trouvés pour \u2026 »
		var sous = /^\/search/.test(location.pathname) ? $('.sub-header', zone) : null;
		var h1 = sous && $('h1.page-title', sous);
		if (h1) {
			var texte = h1.textContent.trim();
			var nombre = (texte.match(/^(\d+)\s+r[ée]sultats?/i) || [])[1];
			var chemin = $('.sub-header-path', sous);
			var dernier = chemin ? chemin.textContent.split('::').pop().trim() : '';
			var titre = dernier && !/recherche avanc/i.test(dernier) ? dernier
				: (texte.split(/\spour\s*:?\s*/i)[1] || 'Recherche').replace(/^voir les\s+/i, '');
			titre = titre.charAt(0).toUpperCase() + titre.slice(1);
			var sur = nombre ? (nombre === '1' ? '1 résultat' : nombre + ' résultats') : 'Recherche';
			poserTete(sous, sur, titre);
			sous.remove();
			return;
		}
		// Recherche avancée, résultats par messages, modération : titre posé seul
		var seul = $$('h1.page-title', zone).filter(function (h) { return !h.closest('.panel, .page-tete-1740, .sujet-cadre-1740'); })[0];
		if (seul && /^\/(search|modcp|merge)/.test(location.pathname)) {
			var txt = seul.textContent.trim();
			var nb = (txt.match(/^(\d+)\s+r[ée]sultats?/i) || [])[1];
			if (nb) {
				var quoi = (txt.split(/\spour\s*:?\s*/i)[1] || '').trim();
				poserTete(seul, nb === '1' ? '1 résultat' : nb + ' résultats', quoi ? '« ' + quoi + ' »' : 'Recherche');
			} else if (/^\/search/.test(location.pathname)) {
				poserTete(seul, 'Fouiller les archives', 'Recherche');
			} else {
				poserTete(seul, 'Modération', txt);
			}
			seul.remove();
			return;
		}
		// Page d'un groupe
		if (/^\/g\d+/.test(location.pathname)) {
			var t = $(':scope > h1.page-title', zone);
			if (t) { poserTete(t, 'Groupe', t.textContent.trim()); t.remove(); }
		}
	}

	/* ---------- Lignes « La date/heure actuelle\u2026 » et « Dernière visite\u2026 » : retirées ---------- */
	function retirerDates() {
		$$('#main-content > p').forEach(function (p) {
			if (/^\s*(La date\/heure actuelle|Dernière visite)/i.test(p.textContent)) { p.remove(); }
		});
	}

	/* ---------- Sondage : résultats en barres du thème ---------- */
	function initSondage() {
		$$('#main-content fieldset.polls dl').forEach(function (dl) {
			var dd = $('dd', dl);
			if (!dd || $('input', dl)) { return; }
			var m = dd.textContent.match(/(\d+)\s*-\s*(\d+(?:[.,]\d+)?)\s*%/);
			if (!m) { return; }
			var pc = parseFloat(m[2].replace(',', '.'));
			dl.classList.add('sondage-ligne-1740');
			dd.className = 'sondage-res-1740';
			dd.innerHTML = '<span class="sondage-jauge-1740"><span style="width:' + pc + '%"></span></span>'
				+ '<span class="sondage-nb-1740">' + m[2] + ' %<small>' + m[1] + (m[1] === '1' ? ' vote' : ' votes') + '</small></span>';
		});
		// Lien « Clore ce sondage » : un mot plutôt qu'une corbeille
		$$('#main-content .panel:has(fieldset.polls) .right-box a').forEach(function (a) {
			var img = $('img', a);
			if (img && !a.dataset.mot) { a.dataset.mot = '1'; a.title = img.title || img.alt || ''; a.textContent = /clore|close/i.test(a.title + a.href) ? 'Clore' : (img.alt || ''); a.classList.add('sondage-clore-1740'); }
		});
	}

	/* ---------- « Dernière édition\u2026 » : retirée des messages ---------- */
	function nettoyerEditions() {
		$$('.edited-message').forEach(function (el) { el.remove(); });
	}

	/* ---------- Codes de messages : liste, champs, exergue, signature, titres\u2026 ---------- */
	var BLOCS_1740 = ['page', 'bandeau', 'surtitre', 'grand-titre', 'titre', 'texte', 'note', 'liste', 'exergue', 'cadre', 'colonnes', 'champs', 'filet', 'signature', 'centre', 'image', 'medaillons', 'rp-infos', 'registre', 'avis-deces', 'pleine-largeur', 'lettre', 'journal', 'avis', 'livre', 'remede', 'comptine', 'incantation', 't1', 't2', 't3', 'sous-titre', 'intertitre', 'date', 'sign', 'jour', 'entete', 'titre-avis', 'par', 'chap', 'chap-titre', 'folio', 'r-titre', 'r-sous', 'c-titre', 'demande', 'types-demandes', 'carnet', 'carnet-ame', 'songe', 'songe-recu'];
	function estBloc(n) {
		return n && n.nodeType === 1 && BLOCS_1740.some(function (c) { return n.classList.contains(c); });
	}
	function voisin(n, sens) {
		var v = n[sens];
		while (v && v.nodeType === 3 && !v.nodeValue.trim()) { v = v[sens]; }
		return v;
	}
	// Coupe le contenu d'un élément en lignes (séparées par <br>), en gardant le HTML de chaque ligne
	function lignes(el) {
		var res = [], cur = [];
		Array.prototype.slice.call(el.childNodes).forEach(function (n) {
			if (n.nodeName === 'BR') { res.push(cur); cur = []; }
			else if (n.nodeType === 3 && /\n/.test(n.nodeValue)) {
				var morceaux = n.nodeValue.split('\n');
				morceaux.forEach(function (m, i) {
					if (i > 0) { res.push(cur); cur = []; }
					if (m) { cur.push(document.createTextNode(m)); }
				});
			}
			else { cur.push(n); }
		});
		res.push(cur);
		return res.filter(function (l) {
			return l.some(function (n) { return n.nodeType !== 3 || n.nodeValue.trim(); });
		});
	}
	function emballer(nodes, tag, cls) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		nodes.forEach(function (n) { e.appendChild(n); });
		return e;
	}
	function rognerBr(el) {
		var n;
		while ((n = el.firstChild) && (n.nodeName === 'BR' || (n.nodeType === 3 && !n.nodeValue.trim()))) { el.removeChild(n); }
		while ((n = el.lastChild) && (n.nodeName === 'BR' || (n.nodeType === 3 && !n.nodeValue.trim()))) { el.removeChild(n); }
	}
	/* ---------- Registre des âmes ----------
	   Source actuelle : les <div class="ame"> écrits dans le message, une ligne « Champ : valeur » par champ.
	   Plus tard : la même fonction recevra les lignes d'une feuille Google (mêmes noms de champs). */
	var BOUGIE_1740 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21h6"></path><path d="M10 21V11h4v10"></path><path d="M12 11V9"></path><path d="M12 7c-1-1-1-2 0-3s1-2 0-3"></path></svg>';
	// Groupe d'une âme : le champ Groupe posé par le Veilleur, sinon l'entité du pacte, sinon Mains nues
	function groupeAme1740(a) {
		var n = normaliserNom1740(texteDe(a.groupe));
		var p = normaliserNom1740(texteDe(a.pacte));
		var g = null;
		GROUPES_1740.forEach(function (x) {
			if (g) { return; }
			if (n && normaliserNom1740(x.nom) === n) { g = x; }
		});
		if (!g && !n) {
			GROUPES_1740.forEach(function (x) { if (!g && x.entite && normaliserNom1740(x.entite) === p) { g = x; } });
			if (!g && sansPacte(texteDe(a.pacte))) { g = GROUPES_1740.filter(function (x) { return !x.entite; })[0] || null; }
		}
		return g;
	}
	function cleChamp(t) {
		return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
	}
	function lireChamps(el) {
		var res = { _ordre: [] };
		lignes(el).forEach(function (ln) {
			var premier = ln[0];
			var m = premier && premier.nodeType === 3 ? premier.nodeValue.match(/^\s*([^:]+?)\s*:\s*([\s\S]*)$/) : null;
			if (!m) { return; }
			premier.nodeValue = m[2];
			var frag = document.createDocumentFragment();
			ln.forEach(function (n) { frag.appendChild(n); });
			var cle = cleChamp(m[1]);
			res[cle] = frag;
			res._ordre.push([cle, m[1]]);
		});
		return res;
	}
	function lireAmesMessage(reg) {
		return $$(':scope > .ame', reg).map(lireChamps);
	}
	function texteDe(v) { return v ? (typeof v === 'string' ? v : v.textContent).trim() : ''; }
	function valeurNoeud(v) {
		if (!v) { return document.createTextNode(''); }
		return typeof v === 'string' ? document.createTextNode(v) : v.cloneNode(true);
	}
	function bucketUnion(t) {
		if (/veu[fv]/i.test(t)) { return 'Veuf·ve'; }
		if (/mari|[ée]poux|[ée]pouse|fianc/i.test(t)) { return /fianc/i.test(t) ? 'Fiancé·e' : 'Marié·e'; }
		if (/s[ée]par|divor/i.test(t)) { return 'Séparé·e'; }
		if (/couple/i.test(t)) { return 'En couple'; }
		if (/c[ée]libat/i.test(t) || !t) { return 'Célibataire'; }
		return 'Autre';
	}
	function sansPacte(t) { return !t || /^(aucun|aucune|non|-|\u2014|sans)\b/i.test(t); }
	// Tranches d'âge du filtre, dans l'ordre
	var TRANCHES_AGE_1740 = [[0, 'Moins de 18 ans'], [18, '18 à 29 ans'], [30, '30 à 44 ans'], [45, '45 à 59 ans'], [60, '60 ans et plus']];
	function trancheAge1740(t) {
		var m = /\d+/.exec(t || '');
		if (!m) { return ''; }
		var n = parseInt(m[0], 10), r = '';
		TRANCHES_AGE_1740.forEach(function (x) { if (n >= x[0]) { r = x[1]; } });
		return r;
	}
	function construireRegistre(reg, ames) {
		var donnees = ames.map(function (a) {
			var union = texteDe(a.union);
			return {
				a: a,
				genre: texteDe(a.genre) || 'Autre',
				union: bucketUnion(union),
				pacte: sansPacte(texteDe(a.pacte)) ? 'Sans pacte' : 'Avec pacte',
				demeure: texteDe(a.demeure),
				age: trancheAge1740(texteDe(a.age)),
				morte: !!texteDe(a.deces)
			};
		});
		function options(cle, premier) {
			var vus = [];
			donnees.forEach(function (d) { if (d[cle] && vus.indexOf(d[cle]) < 0) { vus.push(d[cle]); } });
			vus.sort(function (x, y) { return x.localeCompare(y, 'fr'); });
			return '<option value="">' + premier + '</option>' + vus.map(function (v) { return '<option>' + echapper(v) + '</option>'; }).join('');
		}
		var id = 'reg' + Math.random().toString(36).slice(2, 7);
		var barre = document.createElement('form');
		barre.className = 'filtres-1740';
		barre.setAttribute('onsubmit', 'return false');
		barre.innerHTML =
			'<div class="filtre-1740"><label for="' + id + 'v">Âmes</label><select id="' + id + 'v" data-cle="vie"><option value="vivantes">Vivantes</option><option value="defuntes">Défuntes</option><option value="">Toutes</option></select></div>' +
			'<div class="filtre-1740"><label for="' + id + 'o">Faceclaim</label><select id="' + id + 'o" data-ordre="1"><option value="az">A à Z</option><option value="za">Z à A</option></select></div>' +
			'<div class="filtre-1740"><label for="' + id + 'a">Âge</label><select id="' + id + 'a" data-cle="age"><option value="">Tous</option>' +
				TRANCHES_AGE_1740.filter(function (x) { return donnees.some(function (d) { return d.age === x[1]; }); }).map(function (x) { return '<option>' + x[1] + '</option>'; }).join('') + '</select></div>' +
			'<div class="filtre-1740"><label for="' + id + 'g">Genre</label><select id="' + id + 'g" data-cle="genre">' + options('genre', 'Tous') + '</select></div>' +
			'<div class="filtre-1740"><label for="' + id + 'd">Demeure</label><select id="' + id + 'd" data-cle="demeure">' + options('demeure', 'Toutes') + '</select></div>' +
			'<div class="filtre-1740"><label for="' + id + 'u">Union</label><select id="' + id + 'u" data-cle="union">' + options('union', 'Toutes') + '</select></div>' +
			'<div class="filtre-1740"><label for="' + id + 'p">Pacte</label><select id="' + id + 'p" data-cle="pacte"><option value="">Tous</option><option>Avec pacte</option><option>Sans pacte</option></select></div>' +
			'<span class="compte-1740" aria-live="polite"></span>';
		var grille = document.createElement('div');
		grille.className = 'ames-1740';
		donnees.forEach(function (d) {
			var a = d.a;
			var f = document.createElement('article');
			f.className = 'fiche-ame-1740' + (d.morte ? ' defunte' : '');
			var gr = groupeAme1740(a);
			if (gr) { f.style.setProperty('--ame', gr.couleur); }
			var portrait = texteDe(a.portrait);
			// Colonne de gauche : portrait, faceclaim, puis la personne qui joue
			f.innerHTML = '<div class="cote-1740"><span class="medaillon-1740"><span>' + (portrait ? '<img src="' + echapper(portrait) + '" alt="" loading="lazy" />' : '') + '</span></span></div><div class="infos-1740"></div>';
			var cote = $('.cote-1740', f);
			if (texteDe(a.faceclaim)) { var fc = document.createElement('div'); fc.className = 'fc-1740'; fc.appendChild(valeurNoeud(a.faceclaim)); cote.appendChild(fc); }
			if (texteDe(a.jouepar)) { var jp = document.createElement('div'); jp.className = 'joueur-1740'; jp.appendChild(valeurNoeud(a.jouepar)); cote.appendChild(jp); }
			var infos = $('.infos-1740', f);
			var nom = document.createElement('div'); nom.className = 'nom-1740'; nom.appendChild(valeurNoeud(a.nom)); infos.appendChild(nom);
			// Le pacte sous le nom
			var p = document.createElement('span');
			if (d.pacte === 'Sans pacte') { p.className = 'pacte-1740 sans'; p.textContent = 'Sans pacte'; }
			else { p.className = 'pacte-1740'; p.appendChild(document.createTextNode('Pacte · ')); p.appendChild(valeurNoeud(a.pacte)); }
			infos.appendChild(p);
			var ch = document.createElement('div'); ch.className = 'ch-1740';
			[['age', 'Âge'], ['naissance', 'Naissance'], ['occupation', 'Occupation'], ['demeure', 'Demeure'], ['union', 'Union'], ['enfants', 'Enfants']].forEach(function (c) {
				if (!texteDe(a[c[0]])) { return; }
				var l = document.createElement('span'); l.className = 'l-1740'; l.textContent = c[1];
				var v = document.createElement('span'); v.appendChild(valeurNoeud(a[c[0]]));
				ch.appendChild(l); ch.appendChild(v);
			});
			infos.appendChild(ch);
			if (d.morte) { var mo = document.createElement('div'); mo.className = 'mort-1740'; mo.appendChild(document.createTextNode('Décès : ')); mo.appendChild(valeurNoeud(a.deces)); infos.appendChild(mo); }
			d.el = f;
			grille.appendChild(f);
		});
		var vide = document.createElement('div'); vide.className = 'vide-1740'; vide.textContent = 'Aucune âme ne répond à ces critères.';
		grille.appendChild(vide);
		donnees.forEach(function (d, i) { d.rang = i; d.nomTri = texteDe(d.a.nom); d.fcTri = texteDe(d.a.faceclaim); });
		function trier() {
			var o = $('select[data-ordre]', barre).value;
			var liste = donnees.slice().sort(function (x, y) {
				// Les âmes sans faceclaim restent à la fin, dans les deux sens
				if (!x.fcTri || !y.fcTri) { return (x.fcTri ? 0 : 1) - (y.fcTri ? 0 : 1) || x.rang - y.rang; }
				var c = x.fcTri.localeCompare(y.fcTri, 'fr', { sensitivity: 'base' });
				return o === 'za' ? -c : c;
			});
			liste.forEach(function (d) { grille.insertBefore(d.el, vide); });
		}
		function filtrer() {
			trier();
			var crit = {};
			$$('select[data-cle]', barre).forEach(function (s) { crit[s.dataset.cle] = s.value; });
			var n = 0;
			donnees.forEach(function (d) {
				var ok = (!crit.genre || d.genre === crit.genre) && (!crit.union || d.union === crit.union) &&
					(!crit.pacte || d.pacte === crit.pacte) && (!crit.demeure || d.demeure === crit.demeure) &&
					(!crit.age || d.age === crit.age) &&
					(!crit.vie || (crit.vie === 'defuntes' ? d.morte : !d.morte));
				d.el.hidden = !ok;
				if (ok) { n++; }
			});
			vide.hidden = n > 0;
			$('.compte-1740', barre).textContent = n + (n > 1 ? ' âmes' : ' âme');
		}
		barre.addEventListener('change', filtrer);
		reg.innerHTML = '';
		reg.appendChild(barre);
		reg.appendChild(grille);
		filtrer();
	}
	function initRegistre(zone) {
		$$('.registre', zone).forEach(function (reg) {
			if (reg.dataset.fait) { return; }
			reg.dataset.fait = '1';
			construireRegistre(reg, lireAmesMessage(reg));
		});
		$$('.avis-deces', zone).forEach(function (av) {
			if (av.dataset.fait) { return; }
			av.dataset.fait = '1';
			var t = av.textContent.split('|');
			var msg = t[0].trim(), quand = (t[1] || '').trim();
			av.innerHTML = '<span class="bougie-1740" role="img" aria-label="Avis de décès">' + BOUGIE_1740 + '</span><div><span class="qui-1740">Le Veilleur</span><p class="msg-1740"></p>' + (quand ? '<span class="quand-1740"></span>' : '') + '</div>';
			$('.msg-1740', av).textContent = msg;
			if (quand) { $('.quand-1740', av).textContent = quand; }
		});
		// Message en pleine largeur : sans la fiche du personnage
		if ($('.registre, .pleine-largeur, .carnet', zone)) {
			var post = zone.closest('.post-1740');
			if (post) { post.classList.add('pleine-1740'); }
		}
	}

	/* ---------- Carnet : carnet d'une âme (1er message) et songes du Veilleur ---------- */
	var ICONES_SONGE_1740 = {
		reve: '<path d="M15 3a8 8 0 1 0 6 11A7 7 0 0 1 15 3z"></path><path d="M7 13c1.5 1.2 3.5 1.2 5 0"></path><path d="M8 14.5l-.5 1.3M10.5 14.5l.5 1.3"></path>',
		presage: '<path d="M3 12c2.6-4 5.6-6 9-6s6.4 2 9 6c-2.6 4-5.6 6-9 6s-6.4-2-9-6z"></path><circle cx="12" cy="12" r="2.6"></circle><path d="M12 3v1.5M5.5 5.5l1 1M18.5 5.5l-1 1"></path>',
		offrande: '<path d="M4 12h16l-2 7H6z"></path><path d="M8 12c0-2.5 1.8-4 4-7 2.2 3 4 4.5 4 7"></path>',
		indice: '<circle cx="8" cy="8" r="4"></circle><circle cx="8" cy="8" r="1.4"></circle><path d="M11 11l8 8M16 16l2-2M18 18l2-2"></path>'
	};
	function iconeSonge(k, taille) {
		return '<svg width="' + taille + '" height="' + taille + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES_SONGE_1740[k] + '</svg>';
	}
	function typeSonge(t) { return /offrande/i.test(t || '') ? 'offrande' : /pr[eé]sage|signe|augure|vision/i.test(t || '') ? 'presage' : 'reve'; }
	var NOMS_SONGE_1740 = { reve: 'Rêve', presage: 'Présage', offrande: 'Offrande' };

	/* Lit « Clé : valeur » ; une ligne sans clé connue continue le champ précédent
	   (pour un récit en plusieurs paragraphes). Les clés répétées (Indice) s'accumulent. */
	var CLES_SONGE_1740 = ['type', 'pour', 'moment', 'quand', 'titre', 'recit', 'resume', 'indice', 'indices', 'lien'];
	function lireSonge(el) {
		var res = { _ordre: [] }, cur = null;
		lignes(el).forEach(function (ln) {
			var premier = ln[0];
			var m = premier && premier.nodeType === 3 ? premier.nodeValue.match(/^\s*([^:]{1,24}?)\s*:\s*([\s\S]*)$/) : null;
			var cle = m ? cleChamp(m[1]) : '';
			if (m && CLES_SONGE_1740.indexOf(cle) !== -1) {
				if (cle === 'quand') { cle = 'moment'; }
				if (cle === 'indices') { cle = 'indice'; }
				premier.nodeValue = m[2];
				cur = { cle: cle, nom: m[1], lignes: [] };
				(res[cle] = res[cle] || []).push(cur);
				res._ordre.push(cur);
			} else if (!cur) {
				return;
			}
			var frag = document.createDocumentFragment();
			ln.forEach(function (n) { frag.appendChild(n); });
			if (frag.textContent.trim() || frag.querySelector && frag.querySelector('img, a')) { cur.lignes.push(frag); }
		});
		return res;
	}
	function texteSonge(s, cle) { return s[cle] ? s[cle][0].lignes.map(function (f) { return f.textContent; }).join(' ').trim() : ''; }
	/* Les lignes d'un champ, en paragraphes */
	function paragraphesSonge(champ, classe) {
		var box = document.createElement('div');
		if (classe) { box.className = classe; }
		champ.lignes.forEach(function (f) {
			var p = document.createElement('p');
			p.appendChild(f.cloneNode(true));
			box.appendChild(p);
		});
		return box;
	}
	function blocIndices(s) {
		var frag = document.createDocumentFragment();
		(s.indice || []).forEach(function (ind) {
			if (!ind.lignes.length) { return; }
			var d = document.createElement('div');
			d.className = 'indice-1740';
			d.innerHTML = '<span class="ind-tete-1740">' + iconeSonge('indice', 15) + '<span>Indice</span></span>';
			ind.lignes.forEach(function (f) { var p = document.createElement('p'); p.appendChild(f.cloneNode(true)); d.appendChild(p); });
			frag.appendChild(d);
		});
		return frag;
	}

	function initCarnet(zone) {
		/* Un songe posté par le Veilleur */
		$$('.songe-recu', zone).forEach(function (el) {
			if (el.dataset.fait) { return; }
			el.dataset.fait = '1';
			var s = lireSonge(el);
			var type = typeSonge(texteSonge(s, 'type'));
			el.innerHTML = '';
			el.classList.add('songe-' + type + '-1740');

			var tete = document.createElement('div');
			tete.className = 'sr-tete-1740';
			tete.innerHTML = '<span class="sceau-songe-1740">' + iconeSonge(type, 24) + '</span>' +
				'<div><span class="qui-1740">Le Veilleur</span><span class="quoi-1740"></span></div><span class="quand-1740"></span>';
			var quoi = $('.quoi-1740', tete);
			quoi.appendChild(document.createTextNode(type === 'presage' ? 'Un présage pour ' : 'Un rêve pour '));
			if (s.pour && s.pour[0].lignes[0]) { quoi.appendChild(s.pour[0].lignes[0].cloneNode(true)); }
			else { quoi.textContent = type === 'presage' ? 'Un présage' : 'Un rêve'; }
			$('.quand-1740', tete).textContent = texteSonge(s, 'moment');
			el.appendChild(tete);

			if (texteSonge(s, 'titre')) {
				var t = document.createElement('div');
				t.className = 'sr-titre-1740';
				t.textContent = texteSonge(s, 'titre');
				el.appendChild(t);
			}
			var recit = (s.recit || s.resume || [])[0];
			if (recit && recit.lignes.length) { el.appendChild(paragraphesSonge(recit, 'sr-recit-1740')); }
			var ind = blocIndices(s);
			if (ind.childNodes.length) {
				var orn = document.createElement('div');
				orn.className = 'sr-orn-1740';
				orn.setAttribute('aria-hidden', 'true');
				el.appendChild(orn);
				el.appendChild(ind);
			}
		});

		/* Le carnet d'une âme : le premier message du sujet */
		$$('.carnet', zone).forEach(function (carnet) {
			if (carnet.dataset.fait) { return; }
			carnet.dataset.fait = '1';
			var ameEl = $(':scope > .carnet-ame', carnet);
			var ame = ameEl ? lireChamps(ameEl) : { _ordre: [] };
			var songes = $$(':scope > .songe', carnet).map(lireSonge);
			carnet.innerHTML = '';

			// Tête : médaillon, nom, autres champs, décompte
			var nom = texteDe(ame.nom);
			var portrait = texteDe(ame.portrait);
			var tete = document.createElement('div');
			tete.className = 'carnet-tete-1740';
			tete.innerHTML = '<span class="medaillon-1740"><span>' + (portrait ? '<img src="' + echapper(portrait) + '" alt="" loading="lazy" />' : '') + '</span></span>' +
				'<div class="ct-infos-1740">' + ($('.bandeau', carnet.parentNode) ? '' : '<span class="ct-sur-1740">Carnet</span>') + '<p class="ct-nom-1740"></p><div class="ch-1740"></div><p class="ct-compte-1740"></p></div>';
			$('.ct-nom-1740', tete).textContent = nom || 'Âme sans nom';
			var ch = $('.ch-1740', tete);
			ame._ordre.forEach(function (o) {
				var cle = o[0];
				if (cle === 'nom' || cle === 'portrait' || !texteDe(ame[cle])) { return; }
				var l = document.createElement('span'); l.className = 'l-1740'; l.textContent = o[1];
				var v = document.createElement('span'); v.appendChild(valeurNoeud(ame[cle]));
				ch.appendChild(l); ch.appendChild(v);
			});
			var nbR = 0, nbP = 0, nbO = 0, nbI = 0;
			songes.forEach(function (s) {
				var ty = typeSonge(texteSonge(s, 'type'));
				if (ty === 'presage') { nbP++; } else if (ty === 'offrande') { nbO++; } else { nbR++; }
				nbI += (s.indice || []).filter(function (i) { return i.lignes.length; }).length;
			});
			function pl(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
			$('.ct-compte-1740', tete).textContent = pl(nbR, 'rêve', 'rêves') + ' · ' + pl(nbP, 'présage', 'présages') + ' · ' + pl(nbO, 'offrande', 'offrandes') + ' · ' + pl(nbI, 'indice', 'indices');
			carnet.appendChild(tete);

			// Filtres
			var filtres = document.createElement('div');
			filtres.className = 'carnet-filtres-1740';
			filtres.setAttribute('role', 'group');
			filtres.setAttribute('aria-label', 'Afficher');
			[['tout', 'Tout'], ['reve', 'Rêves'], ['presage', 'Présages'], ['offrande', 'Offrandes'], ['indice', 'Avec indice']].forEach(function (f, i) {
				var b = document.createElement('button');
				b.type = 'button';
				b.setAttribute('data-filtre', f[0]);
				b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
				b.textContent = f[1];
				filtres.appendChild(b);
			});
			carnet.appendChild(filtres);

			// Chronique : entrées repliées, qui s'ouvrent au clic
			var liste = document.createElement('ol');
			liste.className = 'carnet-liste-1740';
			songes.forEach(function (s, n) {
				var type = typeSonge(texteSonge(s, 'type'));
				var li = document.createElement('li');
				li.className = 'entree-1740 ' + type;
				li.setAttribute('data-type', type);
				li.setAttribute('data-indice', (s.indice || []).some(function (i) { return i.lignes.length; }) ? '1' : '0');
				var idDet = 'e-det-' + n + '-' + Math.random().toString(36).slice(2, 7);
				li.innerHTML = '<span class="pastille-songe-1740">' + iconeSonge(type, 18) + '</span>'
					+ '<div class="e-corps-1740"><button type="button" class="e-ligne-1740" aria-expanded="false" aria-controls="' + idDet + '"><span><span class="e-meta-1740"><span class="e-type-1740"></span><span class="e-quand-1740"></span></span><p class="e-titre-1740"></p></span><span class="e-chevron-1740" aria-hidden="true"></span></button>'
					+ '<div class="e-details-1740" id="' + idDet + '" hidden></div></div>';
				$('.e-type-1740', li).textContent = NOMS_SONGE_1740[type];
				var quand = texteSonge(s, 'moment');
				if (quand) { $('.e-quand-1740', li).textContent = quand; } else { $('.e-quand-1740', li).remove(); }
				$('.e-titre-1740', li).textContent = texteSonge(s, 'titre') || NOMS_SONGE_1740[type] + ' sans titre';
				var det = $('.e-details-1740', li);
				var resume = (s.resume || s.recit || [])[0];
				if (resume && resume.lignes.length) {
					if (type === 'offrande') {
						// « Rancune 7 → 5 · Offrande de Vinter faite. La réaction… » : les effets à part
						var tout = resume.lignes.map(function (f) { return f.textContent; }).join(' ').trim();
						var m = /^(.*?\d+\s*→\s*\d+[^.]*)\.\s*([\s\S]*)$/.exec(tout);
						if (m) {
							var ef = document.createElement('div');
							ef.className = 'e-effets-1740';
							m[1].split(/\s*·\s*/).forEach(function (x) {
								var mm = /^(.*?)\s+(\d+\s*→\s*\d+|faite)$/.exec(x.trim());
								var sp = document.createElement('span');
								if (mm) { sp.appendChild(document.createTextNode(mm[1] + ' ')); var bb = document.createElement('b'); bb.textContent = mm[2]; sp.appendChild(bb); }
								else { sp.textContent = x; }
								ef.appendChild(sp);
							});
							det.appendChild(ef);
							if (m[2]) { var pr = document.createElement('p'); pr.className = 'e-reaction-1740'; pr.textContent = m[2]; det.appendChild(pr); }
						} else { det.appendChild(paragraphesSonge(resume, 'e-resume-1740')); }
					} else { det.appendChild(paragraphesSonge(resume, 'e-resume-1740')); }
				}
				det.appendChild(blocIndices(s));
				var lien = texteSonge(s, 'lien');
				if (/^(https?:\/\/|\/)/.test(lien)) {
					var a = document.createElement('a'); a.className = 'e-lien-1740'; a.href = lien; a.textContent = 'Lire le message'; det.appendChild(a);
				}
				var ligne = $('.e-ligne-1740', li);
				if (!det.childNodes.length) { ligne.disabled = true; $('.e-chevron-1740', li).remove(); }
				ligne.addEventListener('click', function () {
					var ouvert = ligne.getAttribute('aria-expanded') !== 'true';
					ligne.setAttribute('aria-expanded', String(ouvert));
					det.hidden = !ouvert;
					li.classList.toggle('ouvert', ouvert);
				});
				liste.appendChild(li);
			});
			var vide = document.createElement('li');
			vide.className = 'vide-1740';
			vide.textContent = songes.length ? 'Rien à afficher avec ce filtre.' : 'Rien encore dans ce carnet. Le Veilleur écrira ici.';
			vide.hidden = songes.length > 0;
			liste.appendChild(vide);
			carnet.appendChild(liste);

			filtres.addEventListener('click', function (e) {
				var b = e.target.closest('button');
				if (!b) { return; }
				var f = b.getAttribute('data-filtre');
				$$('button', filtres).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				var n = 0;
				$$('.entree-1740', liste).forEach(function (li) {
					var ok = f === 'tout' || (f === 'indice' ? li.getAttribute('data-indice') === '1' : li.getAttribute('data-type') === f);
					li.hidden = !ok;
					if (ok) { n++; }
				});
				vide.hidden = n > 0;
			});
		});
	}

	/* ---------- Demandes : types (message du staff) et fiches de demande ---------- */
	var ICONES_DEMANDE_1740 = {
		deplacer: '<path d="M4 12h14M14 8l4 4-4 4"></path>',
		archiver: '<rect x="4" y="5" width="16" height="4"></rect><path d="M6 9v10h12V9M10 13h4"></path>',
		desarchiver: '<rect x="4" y="5" width="16" height="4"></rect><path d="M6 9v10h12V9M12 17v-5M10 14l2-2 2 2"></path>',
		supprimer: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"></path>',
		changer: '<path d="M4 20l1-4L16 5l3 3L8 19z"></path>',
		autre: '<circle cx="12" cy="12" r="8"></circle><path d="M12 16v.5M12 8a2.5 2.5 0 0 1 1 4.8V14"></path>'
	};
	function iconeDemande(t, taille) {
		var n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
		var k = /desarchiv/.test(n) ? 'desarchiver' : /archiv/.test(n) ? 'archiver' : /deplac/.test(n) ? 'deplacer' :
			/suppr|effac/.test(n) ? 'supprimer' : /chang|modif|nom|avatar|groupe/.test(n) ? 'changer' : 'autre';
		return '<svg width="' + taille + '" height="' + taille + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES_DEMANDE_1740[k] + '</svg>';
	}
	function initDemandes(zone) {
		$$('.types-demandes', zone).forEach(function (bloc) {
			if (bloc.dataset.fait) { return; }
			bloc.dataset.fait = '1';
			var ls = lignes(bloc);
			bloc.innerHTML = '';
			ls.forEach(function (ln) {
				var frag = document.createElement('span');
				ln.forEach(function (n) { frag.appendChild(n); });
				var parts = frag.innerHTML.split('|');
				var titre = parts[0].trim(), detail = (parts[1] || '').trim();
				var tmp = document.createElement('span'); tmp.innerHTML = titre;
				var d = document.createElement('div');
				d.className = 'type-demande-1740';
				d.innerHTML = iconeDemande(tmp.textContent, 18) + '<span><b>' + titre + '</b>' + (detail ? '<br>' + detail : '') + '</span>';
				bloc.appendChild(d);
			});
		});
		$$('.demande', zone).forEach(function (dem) {
			if (dem.dataset.fait) { return; }
			dem.dataset.fait = '1';
			var champs = lireChamps(dem);
			var type = texteDe(champs.demande) || 'Demande';
			var statut = texteDe(champs.statut);
			var tete = '<div class="demande-tete-1740"><span class="ic-1740">' + iconeDemande(type, 16) + '</span><span><span class="q-1740">Demande</span><span class="t-1740"></span></span></div>';
			var tampon = '';
			if (statut) {
				var etat = /trait|fait|accept|valid/i.test(statut) ? 'faite' : /refus/i.test(statut) ? 'refusee' : 'attente';
				var bouts = statut.split('|');
				tampon = '<span class="statut-1740 ' + etat + '"><span class="s-1740"></span>' + (bouts[1] ? '<small></small>' : '') + '</span>';
			} else {
				tampon = '<span class="statut-1740 attente"><span class="s-1740">En attente</span></span>';
			}
			var ch = document.createElement('div');
			ch.className = 'd-ch-1740';
			champs._ordre.forEach(function (o) {
				var cle = o[0], nom = o[1];
				if (cle === 'demande' || cle === 'statut' || !texteDe(champs[cle])) { return; }
				var l = document.createElement('span'); l.className = 'l-1740'; l.textContent = nom;
				var v = document.createElement('span'); v.appendChild(valeurNoeud(champs[cle]));
				ch.appendChild(l); ch.appendChild(v);
			});
			dem.innerHTML = tete + tampon + '<div class="demande-corps-1740"></div>';
			$('.t-1740', dem).textContent = type;
			if (statut) {
				var b = statut.split('|');
				$('.s-1740', dem).textContent = b[0].trim();
				if (b[1]) { $('.statut-1740 small', dem).textContent = b[1].trim(); }
			}
			$('.demande-corps-1740', dem).appendChild(ch);
		});
	}

	function initCodes() {
		$$('.postbody .content, #preview .content').forEach(function (zone) {
			if ($('.lettre .sign', zone)) { policeLettre(); }
			if (zone.dataset.codes1740) { return; }
			zone.dataset.codes1740 = '1';
			var blocs = $$('.' + BLOCS_1740.join(', .'), zone).filter(estBloc);
			if (!blocs.length) { return; }
			// Sauts de ligne collés aux blocs : retirés
			$$('br', zone).forEach(function (br) {
				if (estBloc(voisin(br, 'previousSibling')) || estBloc(voisin(br, 'nextSibling'))) { br.remove(); }
			});
			blocs.forEach(rognerBr);

			$$('.page', zone).forEach(function (p) {
				var c = document.createElement('span');
				c.className = 'coins-1740'; c.setAttribute('aria-hidden', 'true');
				p.insertBefore(c, p.firstChild);
			});
			$$('.titre', zone).forEach(function (t) {
				var m = (t.firstChild && t.firstChild.nodeType === 3) ? t.firstChild.nodeValue.match(/^\s*([IVXLC]+)\.\s+/) : null;
				if (!m) { return; }
				t.firstChild.nodeValue = t.firstChild.nodeValue.slice(m[0].length);
				var n = document.createElement('span');
				n.className = 'n-1740';
				n.innerHTML = '<span>' + m[1] + '</span>';
				t.insertBefore(n, t.firstChild);
			});
			$$('.liste', zone).forEach(function (l) {
				if ($('li', l)) { return; }
				var ls = lignes(l);
				l.innerHTML = '';
				ls.forEach(function (ln) { l.appendChild(emballer(ln, 'div', 'li-1740')); });
			});
			$$('.champs', zone).forEach(function (c) {
				var ls = lignes(c);
				c.innerHTML = '';
				ls.forEach(function (ln) {
					var premier = ln[0];
					var m = premier && premier.nodeType === 3 ? premier.nodeValue.match(/^\s*([^:]+?)\s*:\s+([\s\S]*)$/) : null;
					if (m) {
						premier.nodeValue = m[2];
						var lib = document.createElement('span');
						lib.className = 'l-1740';
						lib.textContent = m[1];
						c.appendChild(lib);
						c.appendChild(emballer(ln, 'span'));
					} else {
						var tout = emballer(ln, 'span');
						tout.style.gridColumn = '1 / -1';
						c.appendChild(tout);
					}
				});
			});
			// « texte | source » : la partie après la dernière barre devient la source ou le sceau
			function couperBarre(el) {
				var t = el.lastChild;
				while (t && t.nodeType !== 3) { t = t.previousSibling; }
				if (!t || t.nodeValue.indexOf('|') < 0) { return null; }
				var i = t.nodeValue.lastIndexOf('|');
				var apres = t.nodeValue.slice(i + 1).trim();
				t.nodeValue = t.nodeValue.slice(0, i).replace(/\s+$/, '');
				var reste = t.nextSibling, extra = [];
				while (reste) { var s2 = reste.nextSibling; extra.push(reste); reste = s2; }
				return { texte: apres, noeuds: extra };
			}
			$$('.exergue', zone).forEach(function (e) {
				var c = couperBarre(e);
				if (!c) { return; }
				var src = document.createElement('span');
				src.className = 'source-1740';
				src.textContent = c.texte;
				c.noeuds.forEach(function (n) { src.appendChild(n); });
				e.appendChild(src);
			});
			$$('.signature', zone).forEach(function (sg) {
				var c = couperBarre(sg);
				if (!c || !c.texte) { return; }
				var s3 = document.createElement('span');
				s3.className = 'sceau-1740'; s3.setAttribute('aria-hidden', 'true');
				s3.textContent = c.texte.charAt(0);
				sg.appendChild(s3);
			});
			// Bouton de musique : une icône seule, ouverte dans un nouvel onglet
			$$('a.musique', zone).forEach(function (a) {
				a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M9 18V5l11-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="17" cy="16" r="3"></circle></svg>';
				a.setAttribute('aria-label', 'Écouter la musique du RP');
				a.title = 'Écouter la musique du RP';
				a.target = '_blank';
				a.rel = 'noopener';
			});
			// Pied du RP : « Lieu | Période | Avec » en trois cases (les tags restent des liens)
			$$('.rp-infos', zone).forEach(function (r) {
				var cases = [[]];
				Array.prototype.slice.call(r.childNodes).forEach(function (n) {
					if (n.nodeName === 'BR') { return; }
					if (n.nodeType === 3 && n.nodeValue.indexOf('|') >= 0) {
						n.nodeValue.split('|').forEach(function (m, i) {
							if (i > 0) { cases.push([]); }
							if (m.trim()) { cases[cases.length - 1].push(document.createTextNode(m.trim())); }
						});
					} else { cases[cases.length - 1].push(n); }
				});
				var noms = ['Lieu', 'Période', 'Avec'];
				r.innerHTML = '';
				cases.forEach(function (c, i) {
					var d = document.createElement('div');
					d.className = 'case-1740';
					d.innerHTML = '<span class="l-1740">' + (noms[i] || '') + '</span>';
					c.forEach(function (n) { d.appendChild(n); });
					r.appendChild(d);
				});
				r.style.setProperty('--cases', cases.length);
			});
			$$('.filet', zone).forEach(function (f) {
				if (!$('.l-1740', f)) { f.innerHTML = '<span class="l-1740"></span>'; f.setAttribute('aria-hidden', 'true'); }
			});
			initRegistre(zone);
			initDemandes(zone);
			initCarnet(zone);
			// Lettre : « Nom|I » donne la signature et la lettre du cachet
			$$('.lettre .sign', zone).forEach(function (sg) {
				var t = sg.textContent.split('|');
				if (t.length < 2) { return; }
				sg.textContent = t[0].trim();
				var l = (t[1] || '').trim().charAt(0);
				var lettre = sg.closest('.lettre');
				if (l && lettre && !$('.cachet-1740', lettre)) {
					var c = document.createElement('span');
					c.className = 'cachet-1740'; c.setAttribute('aria-hidden', 'true'); c.textContent = l;
					lettre.appendChild(c);
				}
			});
			// Flouté : étiquette d'avertissement, révélé au clic
			$$('.flou', zone).forEach(function (f) {
				if (f.dataset.fait) { return; }
				f.dataset.fait = '1';
				f.setAttribute('tabindex', '0');
				f.setAttribute('role', 'button');
				f.setAttribute('aria-label', 'Passage masqué' + (f.title ? ' (' + f.title + ')' : '') + ' : cliquer pour révéler');
				// Le sujet de l'avertissement reste dans l'infobulle, sans étiquette qui coupe la lecture
				if (f.title && !/^avertissement/i.test(f.title)) { f.title = 'Avertissement : ' + f.title; }
				function voir() { f.classList.add('vu-1740'); f.removeAttribute('role'); f.removeAttribute('tabindex'); f.removeAttribute('aria-label'); }
				f.addEventListener('click', voir);
				f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); voir(); } });
			});
		});
	}

	/* Police calligraphiée des signatures de lettre : chargée seulement si besoin */
	function policeLettre() {
		if (document.getElementById('police-lettre-1740')) { return; }
		var l = document.createElement('link');
		l.id = 'police-lettre-1740';
		l.rel = 'stylesheet';
		l.href = 'https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap';
		document.head.appendChild(l);
	}

	/* ---------- Boîte « Balises » au-dessus de l'éditeur ---------- */
	var BALISES_1740 = [
		{ g: 'Titres', l: [
			['<span class="t1">Titre 1</span>', '<div class="t1">', '</div>'],
			['<span class="t2">Titre 2</span>', '<div class="t2">', '</div>'],
			['<span class="t3">Titre 3</span>', '<div class="t3">', '</div>'],
			['<span class="sous-titre">Sous-titre</span>', '<div class="sous-titre">', '</div>'],
			['<span class="intertitre">Intertitre</span>', '<div class="intertitre">', '</div>']
		] },
		{ g: 'Mise en forme', l: [
			['<span class="dialogue">« Paroles »</span>', '<span class="dialogue">', '</span>'],
			['<span class="gras">Gras</span>', '<span class="gras">', '</span>'],
			['<span class="murmure">Murmure</span>', '<span class="murmure">', '</span>'],
			['<span class="cri">Cri</span>', '<span class="cri">', '</span>'],
			['<span class="ancien">Ancien</span>', '<span class="ancien">', '</span>'],
			['<span class="marque">Surligné</span>', '<span class="marque">', '</span>'],
			['<span class="pc">Petites capitales</span>', '<span class="pc">', '</span>'],
			['<span class="espace">Espacé</span>', '<span class="espace">', '</span>'],
			['<span class="barre">Barré</span>', '<span class="barre">', '</span>'],
			['<span class="flou">Flouté</span>', '<span class="flou" title="sujet sensible">', '</span>']
		] },
		{ g: 'Couleurs', l: [
			['<span class="mousse">Mousse</span>', '<span class="mousse">', '</span>'],
			['<span class="ocre">Ocre</span>', '<span class="ocre">', '</span>'],
			['<span class="rouille">Rouille</span>', '<span class="rouille">', '</span>'],
			['<span class="sang">Sang</span>', '<span class="sang">', '</span>'],
			['<span class="cendre">Cendre</span>', '<span class="cendre">', '</span>'],
			['<span class="lune">Lune</span>', '<span class="lune">', '</span>']
		] },
		{ g: 'Gabarits de RP', l: [
			['Bannière gravée', '<div class="page">\n<div class="bandeau">\n<a class="musique" href="LIEN DE LA MUSIQUE"></a>\n<div class="surtitre">Une phrase d\'ambiance</div>\n<div class="grand-titre">Titre du RP</div>\n</div>\n<div class="texte lettrine">', '</div>\n<div class="rp-infos">Lieu|Saison, moment|@"Nom"</div>\n</div>', 'Le texte du RP\u2026'],
			['Bannière avec image', '<div class="page">\n<div class="bandeau">\n<img class="fond" src="ADRESSE DE L\'IMAGE" alt="" />\n<a class="musique" href="LIEN DE LA MUSIQUE"></a>\n<div class="surtitre">Une phrase d\'ambiance</div>\n<div class="grand-titre">Titre du RP</div>\n</div>\n<div class="texte lettrine">', '</div>\n<div class="rp-infos">Lieu|Saison, moment|@"Nom"</div>\n</div>', 'Le texte du RP\u2026'],
			['Avec médaillons', '<div class="page">\n<div class="bandeau">\n<img class="fond" src="ADRESSE DE L\'IMAGE" alt="" />\n<a class="musique" href="LIEN DE LA MUSIQUE"></a>\n<div class="surtitre">Une phrase d\'ambiance</div>\n<div class="grand-titre">Titre du RP</div>\n</div>\n<div class="medaillons"><img src="GIF 1" alt="" /><img src="GIF 2" alt="" /></div>\n<div class="texte lettrine">', '</div>\n<div class="rp-infos">Lieu|Saison, moment|@"Nom"</div>\n</div>', 'Le texte du RP\u2026']
		] }
	];
	function insererBalise(zoneTexte, avant, apres, defaut) {
		var inst = null;
		try { if (window.jQuery && jQuery(zoneTexte).sceditor) { inst = jQuery(zoneTexte).sceditor('instance'); } } catch (e) { inst = null; }
		if (inst && inst.insertText) {
			try { if (!inst.sourceMode()) { inst.sourceMode(true); } } catch (e2) {}
			var sel = '';
			try { var ta = $('.sceditor-container textarea', zoneTexte.parentNode) || zoneTexte; sel = ta.value.substring(ta.selectionStart, ta.selectionEnd); } catch (e3) {}
			if (!sel && defaut) { inst.insertText(avant + defaut + apres); }
			else { inst.insertText(avant, apres); }
			inst.focus();
			return;
		}
		// Zone de texte simple
		var d = zoneTexte.selectionStart, f = zoneTexte.selectionEnd, v = zoneTexte.value;
		var milieu = v.substring(d, f) || defaut || '';
		zoneTexte.value = v.substring(0, d) + avant + milieu + apres + v.substring(f);
		zoneTexte.focus();
		zoneTexte.selectionStart = d + avant.length;
		zoneTexte.selectionEnd = d + avant.length + milieu.length;
	}
	function initBalisesEditeur() {
		$$('textarea#text_editor_textarea, textarea[name="message"]').forEach(function (ta) {
			if (ta.dataset.balises1740) { return; }
			ta.dataset.balises1740 = '1';
			var bouton = document.createElement('button');
			bouton.type = 'button';
			bouton.className = 'balises-bouton-1740';
			bouton.setAttribute('aria-expanded', 'false');
			bouton.innerHTML = 'Balises <span class="fl" aria-hidden="true">\u25be</span>';
			var boite = document.createElement('div');
			boite.className = 'balises-1740';
			boite.setAttribute('aria-hidden', 'true');
			var html = '<div class="content">';
			BALISES_1740.forEach(function (grp, gi) {
				html += '<div class="groupe-b-1740">' + grp.g + '</div><div class="puces-1740">';
				grp.l.forEach(function (b, bi) {
					html += '<button type="button" class="puce-1740" data-g="' + gi + '" data-b="' + bi + '" title="Ajouter">' + (/^</.test(b[0]) ? b[0] : '<span>' + b[0] + '</span>') + '</button>';
				});
				html += '</div>';
			});
			html += '<p class="astuce-1740">Sélectionne du texte avant de cliquer pour l\'envelopper dans la balise. La boîte passe l\'éditeur en mode source, où les balises restent lisibles.</p></div>';
			boite.innerHTML = html;
			bouton.addEventListener('click', function () {
				var ouvert = boite.classList.toggle('ouvert-1740');
				boite.setAttribute('aria-hidden', String(!ouvert));
				bouton.setAttribute('aria-expanded', String(ouvert));
			});
			boite.addEventListener('click', function (e) {
				var p = e.target.closest('.puce-1740');
				if (!p || !p.dataset.g) { return; }
				var b = BALISES_1740[p.dataset.g].l[p.dataset.b];
				insererBalise(ta, b[1], b[2], b[3]);
			});
			// SCEditor place son cadre à côté de la zone de texte, parfois après nous : on se range juste avant lui
			function placer() {
				var cadre = $('.sceditor-container', ta.parentNode) || ta;
				if (boite.nextSibling !== cadre) {
					cadre.parentNode.insertBefore(bouton, cadre);
					cadre.parentNode.insertBefore(boite, cadre);
				}
				return cadre !== ta;
			}
			placer();
			var pop = creerPopCouleurs(ta);
			var popE = creerPopEmojis(ta);
			var essais = 0;
			var veille = setInterval(function () {
				var ok = placer();
				var barreOutils = ok && $('.sceditor-toolbar', ta.parentNode);
				if (barreOutils && !$('.groupe-1740', barreOutils)) { brancherBarre(barreOutils, bouton, boite, pop, popE); }
				if ((barreOutils && $('.groupe-1740', barreOutils)) || ++essais > 30) { clearInterval(veille); }
			}, 300);
			initOutilsEcriture(ta);
		});
	}

	/* ---------- Emojis : une sélection dans l'esprit du forum, et les récents ---------- */
	/* Smileys du forum : [nom, adresse, code] ; on insère le code, Forumactif affiche l'image */
	var SMILEYS_1740 = [
		["eyes", "https://2img.net/u/4411/70/16/94/smiles/3177531898.png", ":eyes:"],
		["blurryeyes", "https://2img.net/u/4411/70/16/94/smiles/1669923774.png", ":blurryeyes:"],
		["What a Face", "https://illipro.net/fa/i/smiles/fresse.png", ":face:"],
		["ui", "https://2img.net/u/4411/70/16/94/smiles/472940891.gif", ":ui:"],
		["Arrow", "https://illipro.net/fa/i/smiles/icon_arrow.gif", ":arrow:"],
		["Wink", "https://illipro.net/fa/i/smiles/icon_wink.gif", ";)"],
		["Razz", "https://illipro.net/fa/i/smiles/icon_razz.gif", ":P"],
		["Evil no", "https://2img.net/u/4411/70/16/94/smiles/101609121.gif", ":evilno:"],
		["Evil yes", "https://2img.net/u/4411/70/16/94/smiles/3541097573.gif", ":evilyes:"],
		["Stache", "https://2img.net/u/4411/70/16/94/smiles/579782056.png", ":stache:"],
		["hihi", "https://2img.net/u/4411/70/16/94/smiles/1606421958.png", ":hihi:"],
		["hmm", "https://2img.net/u/4411/70/16/94/smiles/109027622.gif", ":hmm:"],
		["hey", "https://2img.net/u/4411/70/16/94/smiles/3224543446.png", ":hey:"],
		["h\u00e9h\u00e9", "https://2img.net/u/4411/70/16/94/smiles/1672544379.gif", ":h\u00e9h\u00e9:"],
		["han", "https://2img.net/u/4411/70/16/94/smiles/1773549207.png", ":han:"],
		["fucku", "https://2img.net/u/4411/70/16/94/smiles/1111257090.png", ":fucku:"],
		["facepalm", "https://2img.net/u/4411/70/16/94/smiles/435245650.gif", ":facepalm:"],
		["cute", "https://2img.net/u/4411/70/16/94/smiles/2746488712.png", ":cute:"],
		["creepywink", "https://2img.net/u/4411/70/16/94/smiles/1771040369.gif", ":creepywink:"],
		["creepystab", "https://2img.net/u/4411/70/16/94/smiles/1482810269.gif", ":creepystab:"],
		["creepysmile", "https://2img.net/u/4411/70/16/94/smiles/1213754654.gif", ":creepysmile:"],
		["creepysad", "https://2img.net/u/4411/70/16/94/smiles/835645899.gif", ":creepysad:"],
		["creepydance", "https://2img.net/u/4411/70/16/94/smiles/1187508652.gif", ":creepydance:"],
		["creepylove", "https://2img.net/u/4411/70/16/94/smiles/3701335347.gif", ":creepylove:"],
		["choc", "https://2img.net/u/4411/70/16/94/smiles/3639322292.png", ":choc:"],
		["arg", "https://2img.net/u/4411/70/16/94/smiles/2836171925.png", ":arg:"],
		["afraid", "https://2img.net/u/4411/70/16/94/smiles/1023436970.gif", ":afraid:"],
		["you", "https://2img.net/u/4411/70/16/94/smiles/1594087956.gif", ":you:"],
		["yay", "https://2img.net/u/4411/70/16/94/smiles/113283969.gif", ":yay:"],
		["x333", "https://2img.net/u/4411/70/16/94/smiles/3545334754.gif", ":x333:"],
		["wink", "https://2img.net/u/4411/70/16/94/smiles/3665946034.gif", ":wink:"],
		["tss", "https://2img.net/u/4411/70/16/94/smiles/3337958985.png", ":tss:"],
		["siffle", "https://2img.net/u/4411/70/16/94/smiles/1589440575.gif", ":siffle:"],
		["shame", "https://2img.net/u/4411/70/16/94/smiles/307124865.gif", ":shame:"],
		["puppy", "https://2img.net/u/4411/70/16/94/smiles/2933412864.gif", ":puppy:"],
		["please", "https://2img.net/u/4411/70/16/94/smiles/3096898339.gif", ":please:"],
		["pff", "https://2img.net/u/4411/70/16/94/smiles/4267168643.gif", ":pff:"],
		["pervwink", "https://2img.net/u/4411/70/16/94/smiles/182591853.gif", ":pervwink:"],
		["nyah", "https://2img.net/u/4411/70/16/94/smiles/2373193043.png", ":nyah:"],
		["nice", "https://2img.net/u/4411/70/16/94/smiles/1893595548.gif", ":nice:"],
		["money", "https://2img.net/u/4411/70/16/94/smiles/966275855.gif", ":money:"],
		["lelele", "https://2img.net/u/4411/70/16/94/smiles/3870711600.gif", ":lelele:"],
		["huhu", "https://2img.net/u/4411/70/16/94/smiles/3086923383.gif", ":huhu:"],
		["angel", "https://2img.net/u/4411/70/16/94/smiles/1522770332.gif", ":angel:"],
		["what", "https://2img.net/u/4411/70/16/94/smiles/788399122.gif", ":what:"],
		["verysad", "https://2img.net/u/4411/70/16/94/smiles/3176443628.gif", ":verysad:"],
		["sleepy", "https://2img.net/u/4411/70/16/94/smiles/3288198322.gif", ":sleepy:"],
		["metal", "https://2img.net/u/4411/70/16/94/smiles/77360084.gif", ":metal:"],
		["music", "https://2img.net/u/4411/70/16/94/smiles/3267476803.gif", ":music:"],
		["cool", "https://2img.net/u/4411/70/16/94/smiles/374393840.gif", ":cool:"],
		["loser", "https://2img.net/u/4411/70/16/94/smiles/4024245373.gif", ":loser:"],
		["disco", "https://2img.net/u/4411/70/16/94/smiles/379753510.gif", ":disco:"],
		["worship", "https://2img.net/u/4411/70/16/94/smiles/1717139129.gif", ":worship:"],
		["raspberry", "https://2img.net/u/4411/70/16/94/smiles/3673877944.gif", ":raspberry:"],
		["smirk", "https://2img.net/u/4411/70/16/94/smiles/353984758.gif", ":smirk:"],
		["panic", "https://2img.net/u/4411/70/16/94/smiles/4090842561.gif", ":panic:"],
		["hide", "https://2img.net/u/4411/70/16/94/smiles/471959999.gif", ":hide1:"],
		["excited", "https://2img.net/u/4411/70/16/94/smiles/3731146444.gif", ":excite:"],
		["redheard", "https://2img.net/u/4411/70/16/94/smiles/735891920.gif", ":redheard:"],
		["dragon", "https://2img.net/u/4411/70/16/94/smiles/1229912207.gif", ":dragon:"],
		["satan", "https://2img.net/u/4411/70/16/94/smiles/2467308943.gif", ":satan:"],
		["fire", "https://2img.net/u/4411/70/16/94/smiles/4126048345.gif", ":fire:"],
		["cutie", "https://2img.net/u/4411/70/16/94/smiles/892961070.gif", ":cutie:"],
		["miniheart", "https://2img.net/u/4411/70/16/94/smiles/1670475621.gif", ":miniheart:"],
		["heart", "https://2img.net/u/4411/70/16/94/smiles/2242882698.gif", ":heartbig:"],
		["Insane", "https://2img.net/u/4411/70/16/94/smiles/2847602782.gif", ":insane:"],
		["diable", "https://2img.net/u/4411/70/16/94/smiles/1307187935.gif", ":diable:"],
		["plan", "https://2img.net/u/4411/70/16/94/smiles/237941722.gif", ":plan:"],
		["sus", "https://2img.net/u/4411/70/16/94/smiles/4113063528.gif", ":sus:1:"],
		["slip", "https://2img.net/u/4411/70/16/94/smiles/1594623657.gif", ":slip:"],
		["sex", "https://2img.net/u/4411/70/16/94/smiles/2321631482.gif", ":sex:"],
		["dramaqueen", "https://2img.net/u/4411/70/16/94/smiles/1821216215.gif", ":dramaqueen:"],
		["mdr", "https://2img.net/u/4411/70/16/94/smiles/2564959990.gif", ":mdr:"],
		["love", "https://2img.net/u/4411/70/16/94/smiles/365299704.gif", ":love:"],
		["angel1", "https://2img.net/u/4411/70/16/94/smiles/3934686736.gif", ":angel1:"],
		["unicorn", "https://2img.net/u/4411/70/16/94/smiles/3909132326.gif", ":unicorn:"],
		["youhou", "https://2img.net/u/4411/70/16/94/smiles/2360744695.gif", ":youhou:"],
		["blblbl", "https://2img.net/u/4411/70/16/94/smiles/3380145817.gif", ":blblbl:"],
		["uwu", "https://2img.net/u/4411/70/16/94/smiles/4149460435.gif", ":uwu:"],
		["TT", "https://2img.net/u/4411/70/16/94/smiles/2018561126.gif", ":TT:"],
		["wat", "https://2img.net/u/4411/70/16/94/smiles/604610314.png", ":wat:"],
		["dance", "https://2img.net/u/4411/70/16/94/smiles/1307222032.gif", ":dance:"],
		["yaaah", "https://2img.net/u/4411/70/16/94/smiles/3252099090.gif", ":yaaah:"],
		["sad", "https://2img.net/u/4411/70/16/94/smiles/2575908693.gif", ":sad:"],
		["love2", "https://2img.net/u/4411/70/16/94/smiles/806201620.gif", ":love2:"],
		["socute", "https://2img.net/u/4411/70/16/94/smiles/1779504010.gif", ":socute:"],
		["hello", "https://2img.net/u/4411/70/16/94/smiles/2895841602.gif", ":hello:"],
		["love1", "https://2img.net/u/4411/70/16/94/smiles/3907890591.gif", ":love1:"],
		["pervsus", "https://2img.net/u/4411/70/16/94/smiles/1456035731.gif", ":pervsus:"],
		["by", "https://2img.net/u/4411/70/16/94/smiles/3413948057.gif", ":by:"],
		["flying", "https://2img.net/u/4411/70/16/94/smiles/1387063021.gif", ":flying:"],
		["fear", "https://2img.net/u/4411/70/16/94/smiles/4172073153.gif", ":fear:"],
		["hero", "https://2img.net/u/4411/70/16/94/smiles/4044971028.gif", ":hero:"],
		["violetheart", "https://2img.net/u/4411/70/16/94/smiles/3344370891.gif", ":violetheart:"],
		["tears", "https://2img.net/u/4411/70/16/94/smiles/3965424677.gif", ":tears:"],
		["pc", "https://2img.net/u/4411/70/16/94/smiles/1271636532.gif", ":pc:"],
		["rain", "https://2img.net/u/4411/70/16/94/smiles/1500469732.gif", ":rain:"],
		["sleep", "https://2img.net/u/4411/70/16/94/smiles/16747610.gif", ":sleep:"],
		["tusors", "https://2img.net/u/4411/70/16/94/smiles/705701069.gif", ":tusors:"],
		["demon", "https://2img.net/u/4411/70/16/94/smiles/852620267.gif", ":demon:"],
		["king", "https://2img.net/u/4411/70/16/94/smiles/2983132238.gif", ":king:"],
		["sigh", "https://2img.net/u/4411/70/16/94/smiles/1443127739.gif", ":sigh:"],
		["writing", "https://2img.net/u/4411/70/16/94/smiles/2536381519.gif", ":writing:"],
		["string", "https://2img.net/u/4411/70/16/94/smiles/1580702974.gif", ":string:"],
		["rp", "https://2img.net/u/4411/70/16/94/smiles/3943383477.gif", ":rp:"],
		["dead", "https://2img.net/u/4411/70/16/94/smiles/513723008.gif", ":dead:"],
		["pliz", "https://2img.net/u/4411/70/16/94/smiles/4048962377.gif", ":pliz:"],
		["pickme", "https://2img.net/u/4411/70/16/94/smiles/2563367716.gif", ":pickme:"],
		["licking", "https://2img.net/u/4411/70/16/94/smiles/2963326436.gif", ":licking:"],
		["cloud", "https://2img.net/u/4411/70/16/94/smiles/402372924.gif", ":cloud:"],
		["bave", "https://2img.net/u/4411/70/16/94/smiles/2725436977.gif", ":bave:"],
		["ahah", "https://2img.net/u/4411/70/16/94/smiles/3626271242.gif", ":ahah:"],
		["flag", "https://2img.net/u/4411/70/16/94/smiles/2545399066.gif", ":flag:"],
		["table", "https://2img.net/u/4411/70/16/94/smiles/297912328.gif", ":table:"],
		["sus1", "https://2img.net/u/4411/70/16/94/smiles/696897483.gif", ":sus1:"],
		["dance", "https://2img.net/u/4411/70/16/94/smiles/1152727765.gif", ":dance:1:"],
		["shy", "https://2img.net/u/4411/70/16/94/smiles/2902606048.gif", ":shy:"],
		["tears1", "https://2img.net/u/4411/70/16/94/smiles/2312435022.gif", ":tears1:"],
		["toilette", "https://2img.net/u/4411/70/16/94/smiles/2371455484.gif", ":toilette:"],
		["drama", "https://2img.net/u/4411/70/16/94/smiles/3009465301.png", ":drama:"],
		["smile", "https://2img.net/u/4411/70/16/94/smiles/1556294999.gif", ":smile:"],
		["run", "https://2img.net/u/4411/70/16/94/smiles/2804140581.gif", ":run:"],
		["huhu", "https://2img.net/u/4411/70/16/94/smiles/476450803.gif", ":huhu:1:"],
		["cookie", "https://2img.net/u/4411/70/16/94/smiles/3101514467.gif", ":cookie:"],
		["smile1", "https://2img.net/u/4411/70/16/94/smiles/1234572778.gif", ":smile1:"],
		["yiii", "https://2img.net/u/4411/70/16/94/smiles/3427605693.gif", ":yiii:"],
		["niark", "https://2img.net/u/4411/70/16/94/smiles/946705534.gif", ":niark:"],
		["study", "https://2img.net/u/4411/70/16/94/smiles/791154980.gif", ":study:"],
		["verydead", "https://2img.net/u/4411/70/16/94/smiles/3893200826.gif", ":verydead:"],
		["popcorn", "https://2img.net/u/4411/70/16/94/smiles/3993433016.gif", ":popcorn:"],
		["laugh", "https://2img.net/u/4411/70/16/94/smiles/3324873198.gif", ":laugh:1:"],
		["ass", "https://2img.net/u/4411/70/16/94/smiles/2962307673.gif", ":ass:"],
		["horreur", "https://2img.net/u/4411/70/16/94/smiles/1281249081.gif", ":horreur:"],
		["hello", "https://2img.net/u/4411/70/16/94/smiles/3229670341.gif", ":hello:1:"],
		["yeah", "https://2img.net/u/4411/70/16/94/smiles/1536957899.gif", ":yeah:"],
		["scream", "https://2img.net/u/4411/70/16/94/smiles/2009859456.gif", ":scream:"],
		["poke", "https://2img.net/u/4411/70/16/94/smiles/2489612045.gif", ":poke:"],
		["hugbis", "https://2img.net/u/4411/70/16/94/smiles/2268658667.gif", ":hugbis:"],
		["ghost", "https://2img.net/u/4411/70/16/94/smiles/413549273.gif", ":ghost:"],
		["chasinglove", "https://2img.net/u/4411/70/16/94/smiles/3269343412.gif", ":chasinglove:"],
		["killing", "https://2img.net/u/4411/70/16/94/smiles/3742574854.gif", ":killing:"],
		["kiss", "https://2img.net/u/4411/70/16/94/smiles/2721564914.gif", ":kiss:"],
		["conforthug", "https://2img.net/u/4411/70/16/94/smiles/3146562807.gif", ":conforthug:"],
		["crushinghug", "https://2img.net/u/4411/70/16/94/smiles/1476841936.gif", ":crushinghug:"],
		["hug", "https://2img.net/u/4411/70/16/94/smiles/1211701061.gif", ":hug:1:"],
		["whip", "https://2img.net/u/4411/70/16/94/smiles/1394936947.gif", ":whip:"],
		["bros", "https://2img.net/u/4411/70/16/94/smiles/1210306412.gif", ":bros:"],
		["patpat", "https://2img.net/u/4411/70/16/94/smiles/294372041.gif", ":patpat:"],
		["chew", "https://2img.net/u/4411/70/16/94/smiles/4080590044.gif", ":chew:"],
		["num", "https://2img.net/u/4411/70/16/94/smiles/2686676025.gif", ":num:"],
		["nyan", "https://2img.net/u/4411/70/16/94/smiles/3614000442.gif", ":nyan:"],
		["grouphug", "https://2img.net/u/4411/70/16/94/smiles/587395375.gif", ":grouphug:"],
		["cat", "https://2img.net/u/4411/70/16/94/smiles/1579622392.png", ":cat:"],
		["bitch", "https://2img.net/u/4411/70/16/94/smiles/3442718624.png", ":bitch:"],
		["rip", "https://2img.net/u/4411/70/16/94/smiles/1662637656.gif", ":rip:"]
	];
	/* Smileys dans les messages : le code texte (:sleep:) devient l'image, hors blocs de code */
	function initSmileys() {
		var parCode = {};
		SMILEYS_1740.forEach(function (sm) { parCode[sm[2]] = sm; });
		var codes = Object.keys(parCode).sort(function (a, b) { return b.length - a.length; });
		if (!codes.length) { return; }
		var motif = new RegExp(codes.map(function (c) { return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
		var exclus = /^(CODE|PRE|TEXTAREA|SCRIPT|STYLE|INPUT|BUTTON)$/;
		$$('.postbody .content, #preview .content, .signature_div, .sig-content').forEach(function (zone) {
			if (zone.dataset.smileys1740) { return; }
			zone.dataset.smileys1740 = '1';
			var noeuds = [];
			var tw = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT, {
				acceptNode: function (n) {
					if (n.nodeValue.indexOf(':') < 0) { return NodeFilter.FILTER_REJECT; }
					for (var p = n.parentNode; p && p !== zone; p = p.parentNode) {
						if (exclus.test(p.nodeName) || (p.classList && (p.classList.contains('codebox') || p.classList.contains('cont_code')))) { return NodeFilter.FILTER_REJECT; }
					}
					return NodeFilter.FILTER_ACCEPT;
				}
			});
			while (tw.nextNode()) { noeuds.push(tw.currentNode); }
			noeuds.forEach(function (n) {
				var t = n.nodeValue;
				motif.lastIndex = 0;
				if (!motif.test(t)) { return; }
				motif.lastIndex = 0;
				var frag = document.createDocumentFragment(), dernier = 0, m;
				while ((m = motif.exec(t))) {
					if (m.index > dernier) { frag.appendChild(document.createTextNode(t.slice(dernier, m.index))); }
					var sm = parCode[m[0]];
					var img = document.createElement('img');
					img.src = sm[1]; img.alt = sm[2]; img.title = sm[0];
					img.className = 'smiley-aff-1740';
					img.loading = 'lazy';
					frag.appendChild(img);
					dernier = m.index + m[0].length;
				}
				if (dernier < t.length) { frag.appendChild(document.createTextNode(t.slice(dernier))); }
				n.parentNode.replaceChild(frag, n);
			});
		});
	}
	function lireEmojisRecents() {
		try { return JSON.parse(localStorage.getItem('emojis1740') || '[]'); } catch (e) { return []; }
	}
	function insererEmoji(ta, em) {
		var inst = instanceEditeur(ta);
		var texte = em;
		if (em.indexOf('img:') === 0) {
			var url = em.slice(4);
			var sm = SMILEYS_1740.filter(function (x) { return x[1] === url; })[0];
			texte = sm ? ' ' + sm[2] + ' ' : '[img]' + url + '[/img]';
		}
		try {
			if (inst && inst.insert) { inst.insert(texte); inst.focus(); }
			else {
				var d = ta.selectionStart, f = ta.selectionEnd;
				ta.value = ta.value.substring(0, d) + texte + ta.value.substring(f);
				ta.focus(); ta.selectionStart = ta.selectionEnd = d + texte.length;
			}
		} catch (e) {}
		var l = lireEmojisRecents().filter(function (x) { return x !== em; });
		l.unshift(em);
		try { localStorage.setItem('emojis1740', JSON.stringify(l.slice(0, 24))); } catch (e) {}
	}
	function boutonEmoji(e, nom) {
		if (e.indexOf('img:') === 0) {
			return '<button type="button" class="emoji-1740 smiley-1740" data-e="' + echapper(e) + '" title="' + echapper(nom || '') + '"><img src="' + echapper(e.slice(4)) + '" alt="' + echapper(nom || '') + '" loading="lazy"></button>';
		}
		return '<button type="button" class="emoji-1740" data-e="' + e + '">' + e + '</button>';
	}
	function remplirEmojis(pop) {
		var rec = lireEmojisRecents().filter(function (e) { return e.indexOf('img:') === 0; });
		var html = '';
		if (rec.length) {
			html += '<div class="emojis-titre-1740">Récents</div><div class="emojis-grille-1740">'
				+ rec.map(function (e) { return boutonEmoji(e); }).join('') + '</div>';
		}
		html += '<div class="emojis-titre-1740">Smileys</div><div class="emojis-grille-1740">'
			+ SMILEYS_1740.map(function (sm) { return boutonEmoji('img:' + sm[1], sm[0]); }).join('') + '</div>';
		pop.innerHTML = html;
	}
	/* Les fenêtres de la barre d'outils emportent leur style de base : elles restent en place même si le CSS du thème tarde */
	function styleFenetres1740() {
		if (document.getElementById('fenetres-1740')) { return; }
		var st = document.createElement('style');
		st.id = 'fenetres-1740';
		st.textContent =
			'.emojis-pop-1740,.couleurs-pop-1740{position:fixed;z-index:9999;box-sizing:border-box;padding:10px 12px 12px;border:1px solid #4A4536;background:#1F1C16;box-shadow:0 8px 24px rgba(0,0,0,.55);color:#DDD6C6;font-family:Alegreya,Georgia,serif;text-align:left}' +
			'.emojis-pop-1740[hidden],.couleurs-pop-1740[hidden]{display:none}' +
			'.emojis-pop-1740{width:340px;max-height:340px;overflow-y:auto}' +
			'.emojis-pop-1740 .emojis-grille-1740{display:grid;grid-template-columns:repeat(8,1fr);gap:2px}' +
			'.emojis-pop-1740 .emoji-1740{display:flex;align-items:center;justify-content:center;height:36px;padding:0;border:1px solid transparent;background:none;cursor:pointer}' +
			'.emojis-pop-1740 .emoji-1740 img{display:block;max-width:30px;max-height:30px}' +
			'.emojis-pop-1740 .emojis-titre-1740{margin:8px 0 4px;font-size:13px;letter-spacing:.12em;color:#7C8466;font-variant:small-caps}' +
			'.couleurs-pop-1740{width:270px}';
		document.head.appendChild(st);
	}

	/* Place une fenêtre juste sous son bouton (position fixe, suit le défilement) */
	function placerSous(pop, bouton, largeur) {
		function maj() {
			var r = bouton.getBoundingClientRect();
			pop.style.position = 'fixed';
			pop.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - largeur)) + 'px';
			pop.style.top = (r.bottom + 6) + 'px';
		}
		maj();
		if (!pop.dataset.suit) {
			pop.dataset.suit = '1';
			window.addEventListener('scroll', function () { if (!pop.hidden) { maj(); } }, { passive: true });
			window.addEventListener('resize', function () { if (!pop.hidden) { maj(); } });
		}
	}

	function creerPopEmojis(ta) {
		styleFenetres1740();
		var pop = document.createElement('div');
		pop.className = 'emojis-pop-1740';
		pop.hidden = true;
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', 'Emojis');
		pop.addEventListener('mousedown', function (e) { e.preventDefault(); }); // garde la position du curseur dans l'éditeur
		pop.addEventListener('click', function (e) {
			var b = e.target.closest('.emoji-1740');
			if (!b) { return; }
			insererEmoji(ta, b.dataset.e);
		});
		return pop;
	}

	/* ---------- Barre d'outils de l'éditeur : Balises et Couleur ---------- */
	var ICONE_BALISES_1740 = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7V5h16v2"></path><path d="M12 5v14"></path><path d="M9 19h6"></path></svg>';
	var ICONE_COULEUR_1740 = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.4-1.7-.3-1.2.5-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"></path><circle cx="7.5" cy="11" r="1.2" fill="currentColor"></circle><circle cx="10" cy="7" r="1.2" fill="currentColor"></circle><circle cx="15" cy="7.5" r="1.2" fill="currentColor"></circle></svg>';
	function creerPopCouleurs(ta) {
		var pop = document.createElement('div');
		pop.className = 'couleurs-pop-1740';
		pop.hidden = true;
		var id = 'cl' + (++compteurBalises1740);
		pop.innerHTML = '<div class="couleurs-ligne-1740"><label for="' + id + '">Couleur</label>'
			+ '<input type="color" id="' + id + '" value="#a9b08f" class="nuancier-1740">'
			+ '<button type="button" class="puce-1740 appliquer-1740">Appliquer</button></div>'
			+ '<div class="couleurs-titre-1740">Dernières couleurs</div>'
			+ '<span class="recentes-1740"></span>';
		pop.addEventListener('click', function (e) {
			var rec = e.target.closest('.recente-1740');
			if (rec) { appliquerCouleur(ta, rec.dataset.c); pop.hidden = true; return; }
			if (e.target.closest('.appliquer-1740')) { appliquerCouleur(ta, $('.nuancier-1740', pop).value); pop.hidden = true; }
		});
		afficherRecentes(pop);
		return pop;
	}
	function boutonBarre(cls, titre, icone, texte) {
		var a = document.createElement('a');
		a.className = 'sceditor-button ' + cls;
		a.setAttribute('role', 'button');
		a.setAttribute('tabindex', '0');
		a.setAttribute('aria-label', titre);
		a.title = titre;
		a.innerHTML = '<span class="icone-1740">' + icone + (texte ? '<span>' + texte + '</span>' : '') + '</span>';
		return a;
	}
	function brancherBarre(barreOutils, bouton, boite, pop, popE) {
		var groupe = document.createElement('div');
		groupe.className = 'sceditor-group groupe-1740';
		var bB = boutonBarre('bouton-balises-1740', 'Balises de mise en page', '', 'Balises');
		var bC = boutonBarre('bouton-couleur-1740', 'Couleur du texte', ICONE_COULEUR_1740, 'Couleur');
		var bE = boutonBarre('bouton-emojis-1740', 'Smileys', '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><circle cx="9" cy="10" r="0.9" fill="currentColor"></circle><circle cx="15" cy="10" r="0.9" fill="currentColor"></circle><path d="M8.5 14.5c1.8 2 5.2 2 7 0"></path></svg>', '');
		// Le bouton Twemoji de Forumactif fait double emploi
		$$('.sceditor-button-twemojifa, .sceditor-button-emoticon', barreOutils).forEach(function (x) { x.style.display = 'none'; });
		groupe.appendChild(bB);
		groupe.appendChild(bC);
		groupe.appendChild(bE);
		document.body.appendChild(popE);
		barreOutils.insertBefore(groupe, barreOutils.firstChild);
		// La fenêtre vit hors de la barre (qui coupe ce qui dépasse) et se place sous le bouton
		document.body.appendChild(pop);
		bouton.hidden = true;
		function basculer(el, b) {
			var ouvert;
			if (el === boite) {
				ouvert = boite.classList.toggle('ouvert-1740');
				boite.setAttribute('aria-hidden', String(!ouvert));
			} else {
				el.hidden = !el.hidden;
				ouvert = !el.hidden;
			}
			b.classList.toggle('active', ouvert);
			b.setAttribute('aria-expanded', String(ouvert));
		}
		function activer(e, f) {
			if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') { return; }
			e.preventDefault(); e.stopPropagation(); f();
		}
		['click', 'keydown'].forEach(function (t) {
			bB.addEventListener(t, function (e) { activer(e, function () { basculer(boite, bB); }); });
			bC.addEventListener(t, function (e) {
				activer(e, function () {
					if (!popE.hidden) { popE.hidden = true; bE.classList.remove('active'); }
					placerSous(pop, bC, 280);
					afficherRecentes(pop);
					basculer(pop, bC);
				});
			});
		});
		['click', 'keydown'].forEach(function (t) {
			bE.addEventListener(t, function (e) {
				activer(e, function () {
					placerSous(popE, bE, 350);
					if (popE.hidden) { remplirEmojis(popE); }
					if (!pop.hidden) { pop.hidden = true; bC.classList.remove('active'); }
					basculer(popE, bE);
				});
			});
		});
		document.addEventListener('click', function (e) {
			if (!pop.hidden && !pop.contains(e.target) && !bC.contains(e.target)) { pop.hidden = true; bC.classList.remove('active'); }
			if (!popE.hidden && !popE.contains(e.target) && !bE.contains(e.target)) { popE.hidden = true; bE.classList.remove('active'); }
		});
		document.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape') { return; }
			if (!popE.hidden) { popE.hidden = true; bE.classList.remove('active'); bE.focus(); }
			if (!pop.hidden) { pop.hidden = true; bC.classList.remove('active'); bC.focus(); }
		});
	}

	/* ---------- Couleur libre : nuancier et dernières couleurs ---------- */
	var compteurBalises1740 = 0;
	function lireRecentes() {
		try { return JSON.parse(localStorage.getItem('couleurs1740') || '[]'); } catch (e) { return []; }
	}
	function afficherRecentes(boite) {
		var zone = $('.recentes-1740', boite);
		if (zone && !lireRecentes().length) { zone.innerHTML = '<span class="aucune-1740">Aucune pour l\'instant</span>'; return; }
		if (!zone) { return; }
		zone.innerHTML = lireRecentes().map(function (c) {
			return '<button type="button" class="recente-1740" data-c="' + c + '" style="background:' + c + '" title="' + c + '"><span class="lecteur-1740">' + c + '</span></button>';
		}).join('');
	}
	function appliquerCouleur(ta, c) {
		if (!/^#[0-9a-f]{6}$/i.test(c)) { return; }
		var l = lireRecentes().filter(function (x) { return x.toLowerCase() !== c.toLowerCase(); });
		l.unshift(c);
		try { localStorage.setItem('couleurs1740', JSON.stringify(l.slice(0, 10))); } catch (e) {}
		$$('.couleurs-pop-1740').forEach(afficherRecentes);
		insererBalise(ta, '[color=' + c + ']', '[/color]', 'texte');
	}

	/* ---------- Sous l'éditeur : compteur de mots et brouillon ---------- */
	function instanceEditeur(ta) {
		try { if (window.jQuery && jQuery(ta).sceditor) { return jQuery(ta).sceditor('instance') || null; } } catch (e) {}
		return null;
	}
	function valeurEditeur(ta) {
		var inst = instanceEditeur(ta);
		try { if (inst && inst.val) { return inst.val() || ''; } } catch (e) {}
		return ta.value || '';
	}
	function ecrireEditeur(ta, v) {
		var inst = instanceEditeur(ta);
		try { if (inst && inst.val) { inst.val(v); return; } } catch (e) {}
		ta.value = v;
	}
	function compterMots(v) {
		var t = v.replace(/\[\/?[a-z*][^\]]*\]/gi, '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
		return t.split(/\s+/).filter(function (m) { return /[0-9A-Za-zÀ-ÖØ-öø-ÿ]/.test(m); }).length;
	}
	function cleBrouillon() {
		var u = location.pathname + location.search;
		var m;
		if ((m = u.match(/\/t(\d+)/)) || (m = u.match(/[?&]t=(\d+)/))) { return 'brouillon1740:sujet-' + m[1]; }
		if (/mode=newtopic/.test(u) && (m = u.match(/[?&]f=(\d+)/))) { return 'brouillon1740:nouveau-' + m[1]; }
		if (/mode=editpost/.test(u) && (m = u.match(/[?&]p=(\d+)/))) { return 'brouillon1740:edition-' + m[1]; }
		if (/privmsg/.test(u)) { return 'brouillon1740:lettre-' + ((u.match(/[?&]u=(\d+)/) || u.match(/[?&]p=(\d+)/) || [0, 'nouvelle'])[1]); }
		return 'brouillon1740:' + u;
	}
	function heureCourte(d) {
		var h = d.getHours(), mn = d.getMinutes();
		return h + ' h ' + (mn < 10 ? '0' : '') + mn;
	}
	function initOutilsEcriture(ta) {
		var barre = document.createElement('div');
		barre.className = 'outils-ecriture-1740';
		barre.innerHTML = '<span class="mots-1740" aria-live="polite">0 mot</span><span class="etat-brouillon-1740"></span>';
		var cle = cleBrouillon();
		var dernier = null, aGarde = false;
		function placerBarre() {
			var cadre = $('.sceditor-container', ta.parentNode) || ta;
			if (cadre.nextSibling !== barre) { cadre.parentNode.insertBefore(barre, cadre.nextSibling); }
		}
		placerBarre();
		setTimeout(placerBarre, 1500);

		// Un brouillon attend ?
		var garde = null;
		try { garde = JSON.parse(localStorage.getItem(cle) || 'null'); } catch (e) {}
		if (garde && Date.now() - garde.d > 14 * 864e5) { try { localStorage.removeItem(cle); } catch (e) {} garde = null; }
		if (garde && garde.v) {
			setTimeout(function () {
				if (valeurEditeur(ta).trim() === garde.v.trim()) { return; }
				var avis = document.createElement('div');
				avis.className = 'brouillon-avis-1740';
				var d = new Date(garde.d);
				avis.innerHTML = '<span>Un brouillon de ' + compterMots(garde.v) + ' mots, du ' + deux(d.getDate()) + '/' + deux(d.getMonth() + 1) + ' à ' + heureCourte(d) + ', t\'attend.</span>'
					+ '<button type="button" class="puce-1740 restaurer-1740">Le reprendre</button>'
					+ '<button type="button" class="puce-1740 jeter-1740">L\'effacer</button>';
				barre.parentNode.insertBefore(avis, barre.nextSibling);
				avis.addEventListener('click', function (e) {
					if (e.target.closest('.restaurer-1740')) {
						var actuel = valeurEditeur(ta).trim();
						ecrireEditeur(ta, actuel ? actuel + '\n\n' + garde.v : garde.v);
						avis.remove();
					} else if (e.target.closest('.jeter-1740')) {
						try { localStorage.removeItem(cle); } catch (e2) {}
						avis.remove();
					}
				});
			}, 1200);
		}

		function suivre() {
			var v = valeurEditeur(ta);
			var n = compterMots(v);
			$('.mots-1740', barre).textContent = n + (n > 1 ? ' mots' : ' mot');
			if (dernier === null) { dernier = v; return; }
			if (v === dernier) { return; }
			dernier = v;
			try {
				if (v.trim()) { localStorage.setItem(cle, JSON.stringify({ v: v, d: Date.now() })); aGarde = true; }
				else if (aGarde) { localStorage.removeItem(cle); }
				$('.etat-brouillon-1740', barre).textContent = v.trim() ? 'Brouillon gardé à ' + heureCourte(new Date()) : '';
			} catch (e) {
				$('.etat-brouillon-1740', barre).textContent = 'Brouillon impossible à garder ici';
			}
		}
		setInterval(suivre, 2000);
		ta.addEventListener('input', suivre);
		// Message envoyé : le brouillon n'a plus lieu d'être (la prévisualisation le garde)
		var form = ta.form || ta.closest('form');
		if (form) {
			form.addEventListener('submit', function (e) {
				var b = e.submitter;
				if (b && /preview|prévisualis/i.test((b.name || '') + ' ' + (b.value || ''))) { return; }
				try { localStorage.removeItem(cle); } catch (e2) {}
			});
		}
	}

	/* ---------- Bouton « Copier » sur les blocs de code ---------- */
	function copierTexte(t) {
		if (navigator.clipboard && window.isSecureContext) { return navigator.clipboard.writeText(t); }
		return new Promise(function (ok, non) {
			var z = document.createElement('textarea');
			z.value = t; z.setAttribute('readonly', ''); z.style.position = 'fixed'; z.style.opacity = '0';
			document.body.appendChild(z); z.select();
			try { document.execCommand('copy') ? ok() : non(); } catch (e) { non(e); }
			z.remove();
		});
	}
	function initCopierCodes() {
		$$('dl.codebox:not(.spoiler):not(.hidecode)').forEach(function (dl) {
			var dt = $('dt', dl), code = $('code', dl);
			if (!dt || !code || $('.copier-1740', dt)) { return; }
			var b = document.createElement('button');
			b.type = 'button';
			b.className = 'copier-1740';
			b.textContent = 'Copier';
			b.setAttribute('aria-label', 'Copier le code');
			b.addEventListener('click', function () {
				copierTexte(code.innerText.replace(/ /g, ' ')).then(function () {
					b.textContent = 'Copié \u2713';
					b.classList.add('fait-1740');
				}, function () {
					b.textContent = 'Échec';
				}).then(function () {
					setTimeout(function () { b.textContent = 'Copier'; b.classList.remove('fait-1740'); }, 1800);
				});
			});
			dt.appendChild(b);
		});
	}

	/* ------------------------------------------------------------------
	   Réglages de lecture : bouton « Aa » dans la bannière.
	   Chaque choix est posé sur <html> (data-lecture-*) et gardé dans
	   localStorage (lecture1740). Le CSS est dans lecture.css.
	   ------------------------------------------------------------------ */
	var CLE_LECTURE = 'lecture1740';
	var REGLAGES_LECTURE = [
		{ cle: 'taille', nom: 'Taille du texte', choix: [['', 'Normale'], ['2', 'Grande'], ['3', 'Très grande']] },
		{ cle: 'police', nom: 'Police', choix: [['', 'Du thème'], ['lisible', 'Lisible'], ['dyslexie', 'Dyslexie']] },
		{ cle: 'espace', nom: 'Espacement', choix: [['', 'Normal'], ['aere', 'Aéré']] },
		{ cle: 'contraste', nom: 'Contraste', choix: [['', 'Normal'], ['fort', 'Renforcé']] },
		{ cle: 'mouvement', nom: 'Animations', choix: [['', 'Oui'], ['reduit', 'Réduites']] },
		{ cle: 'liens', nom: 'Liens', choix: [['', 'Normaux'], ['souligne', 'Soulignés']] },
		{ cle: 'couleurs', nom: 'Couleurs (daltonisme)', aide: 'Change les couleurs qui ont un sens : courroux, statuts, couleurs de texte.', choix: [['', 'Normales'], ['rv', 'Rouge-vert'], ['bj', 'Bleu-jaune'], ['gris', 'En gris']] }
	];

	function lireLecture() {
		var v = null;
		try { v = JSON.parse(lireStockage(CLE_LECTURE) || '{}'); } catch (e) { v = {}; }
		return v && typeof v === 'object' ? v : {};
	}

	function appliquerLecture(r) {
		var html = document.documentElement;
		REGLAGES_LECTURE.forEach(function (g) {
			if (r[g.cle]) { html.setAttribute('data-lecture-' + g.cle, r[g.cle]); }
			else { html.removeAttribute('data-lecture-' + g.cle); }
		});
	}

	function mouvementReduit() {
		return document.documentElement.getAttribute('data-lecture-mouvement') === 'reduit' ||
			!!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}

	function initLecture() {
		var r = lireLecture();
		appliquerLecture(r);

		var barre = $('#barre-1740');
		if (!barre) { return; }

		// L'ancien bouton de la bannière, s'il est encore dans le template
		$$('#entete-1740 .lecture-1740').forEach(function (b) { b.parentNode.removeChild(b); });

		// Bouton dans la barre d'outils, juste sous la rosette
		var bouton = $('[data-outil="accessibilite"]', barre);
		if (!bouton) {
			bouton = document.createElement('a');
			bouton.href = '#';
			bouton.className = 'outil outil-acces-1740';
			bouton.setAttribute('data-outil', 'accessibilite');
			bouton.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">' +
				'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="6.6" r="1.5" class="plein"/>' +
				'<path d="M6.4 9.6 12 10.7l5.6-1.1M12 10.7v4M12 14.7l-2.8 4.4M12 14.7l2.8 4.4"/></svg>' +
				'<span class="etiquette">Accessibilité</span>';
			var rosette = $('.barre-rosette', barre);
			if (rosette && rosette.nextSibling) { barre.insertBefore(bouton, rosette.nextSibling); }
			else { barre.insertBefore(bouton, barre.firstChild); }
		}
		bouton.setAttribute('aria-label', 'Accessibilité : réglages de lecture');

		var pop = document.createElement('div');
		pop.className = 'panneau-1740 panneau-acces-1740';
		pop.id = 'panneau-acces-1740';
		pop.hidden = true;
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', 'Accessibilité');
		bouton.setAttribute('aria-controls', pop.id);
		bouton.setAttribute('aria-haspopup', 'dialog');
		bouton.setAttribute('aria-expanded', 'false');

		var html = '<div class="pa-tete"><span class="pa-titre acces-titre-1740">Accessibilité</span>' +
			'<button type="button" class="pa-fermer" aria-label="Fermer">×</button></div>' +
			'<div class="acces-corps-1740">';
		REGLAGES_LECTURE.forEach(function (g) {
			html += '<div class="acces-ligne-1740"><span class="acces-nom-1740" id="acces-nom-' + g.cle + '">' + g.nom + '</span>' +
				'<div class="acces-choix-1740" role="group" aria-labelledby="acces-nom-' + g.cle + '" data-reglage="' + g.cle + '">';
			g.choix.forEach(function (c) {
				html += '<button type="button" data-valeur="' + c[0] + '" aria-pressed="false">' + c[1] + '</button>';
			});
			html += '</div>' + (g.aide ? '<span class="acces-aide-1740">' + g.aide + '</span>' : '') + '</div>';
		});
		html += '</div><div class="acces-pied-1740"><span>Gardé sur cet appareil</span><button type="button" class="acces-retablir-1740">Tout rétablir</button></div>';
		pop.innerHTML = html;
		document.body.appendChild(pop);

		function majBoutons() {
			var actif = false;
			$$('.acces-choix-1740', pop).forEach(function (groupe) {
				var cle = groupe.getAttribute('data-reglage');
				var val = r[cle] || '';
				if (val) { actif = true; }
				$$('button', groupe).forEach(function (b) {
					b.setAttribute('aria-pressed', b.getAttribute('data-valeur') === val ? 'true' : 'false');
				});
			});
			bouton.classList.toggle('actif-1740', actif);
		}

		function placer() {
			placerPanneau(pop, bouton);
			// Panneau haut : s'il dépasse en haut de l'écran, on l'accroche à 12 px du haut
			if (window.innerWidth > 1100 && pop.getBoundingClientRect().top < 12) {
				pop.style.top = '12px';
				pop.style.bottom = 'auto';
			}
		}

		function enregistrer() {
			ecrireStockage(CLE_LECTURE, JSON.stringify(r));
			appliquerLecture(r);
			majBoutons();
			placer();
		}

		function ouvrir() {
			fermerAutresPanneaux(fermer);
			pop.hidden = false;
			bouton.setAttribute('aria-expanded', 'true');
			placer();
			var premier = $('.acces-choix-1740 button[aria-pressed="true"]', pop) || $('button', pop);
			if (premier) { premier.focus(); }
		}

		function fermer(rendreFocus) {
			if (pop.hidden) { return; }
			pop.hidden = true;
			bouton.setAttribute('aria-expanded', 'false');
			if (rendreFocus === true) { bouton.focus(); }
		}
		fermeturesPanneaux.push(fermer);

		bouton.addEventListener('click', function (e) {
			e.preventDefault();
			e.stopPropagation();
			if (pop.hidden) { ouvrir(); } else { fermer(); }
		});

		pop.addEventListener('click', function (e) {
			e.stopPropagation();
			var b = e.target.closest('button');
			if (!b) { return; }
			if (b.classList.contains('pa-fermer')) { fermer(true); return; }
			if (b.classList.contains('acces-retablir-1740')) { r = {}; enregistrer(); return; }
			var groupe = b.closest('.acces-choix-1740');
			if (!groupe) { return; }
			var cle = groupe.getAttribute('data-reglage');
			var val = b.getAttribute('data-valeur');
			if (val) { r[cle] = val; } else { delete r[cle]; }
			enregistrer();
		});

		document.addEventListener('click', function () { if (!pop.hidden) { fermer(); } });
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && !pop.hidden) { fermer(true); }
		});
		window.addEventListener('resize', function () { if (!pop.hidden) { placer(); } });

		majBoutons();
	}

	/* ------------------------------------------------------------------
	   Rencontres du Veilleur (maquettes « Rencontre » et « Lanterne »)
	   - Listes et haut du sujet : pendant qu'une rencontre attend des
	     réactions, une lanterne qui luit prend la place du losange.
	   - Message de rencontre : boîte « Une rencontre », puis « Que
	     faites-vous ? » (fuir, offrande, attaquer, réponse écrite) pour
	     chaque participant qui n'a pas encore agi.
	   - Réponses et conclusion : les marques du Veilleur deviennent des
	     encadrés (choix, « Ce qui change », butin).
	   Données : /exec?action=lanternes et /exec?action=rencontre.
	   ------------------------------------------------------------------ */
	var LANTERNE_SVG_1740 = '<svg viewBox="6.4 0.8 11.2 18.9" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'
		+ '<path d="M9.5 4a2.5 2.5 0 0 1 5 0"></path><path d="M8 6h8l-1 2H9z"></path><path d="M9 8c-1 2-1.5 5-1 9h8c.5-4 0-7-1-9"></path>'
		+ '<path d="M7 17h10v2H7z"></path><path d="M12 8v1.5"></path>'
		+ '<path class="flamme-1740" d="M12 10.5c1.4 1.5 1.8 2.8 1 4a1.3 1.3 0 0 1-2 0c-.8-1.2-.4-2.5 1-4z" stroke="none"></path></svg>';
	var CHOIX_SVG_1740 = {
		fuir: 'M4 12h12M11 6l6 6-6 6M20 4v16',
		offrir: 'M5 13h14l-2 7H7z M8 13c0-3 2-5 4-8 2 3 4 5 4 8',
		attaquer: 'M4 20l9-9 M13 11l5-7 2 2-7 5 M6 14l4 4'
	};
	var CHOIX_1740 = {
		fuir: { nom: 'Fuir', aide: 'Tenter de s’échapper. Plus le lieu est courroucé, plus c’est difficile.', bouton: 'Publier et fuir', verbe: 'tente de fuir' },
		offrir: { nom: 'Offrande', aide: 'Donner un objet. Si la créature l’accepte, elle s’apaise.', bouton: 'Publier et faire l’offrande', verbe: 'fait une offrande' },
		attaquer: { nom: 'Attaquer', aide: 'Se défendre avec une arme ou une protection. Risqué.', bouton: 'Publier et attaquer', verbe: 'attaque' }
	};

	// Le paramètre « _ » change à chaque appel : aucune réponse gardée en cache par le navigateur ou par Google
	var cleRencontre1740 = '';

	function urlVeilleur1740(action) {
		var url = CONFIG.urlVeilleur || URL_VEILLEUR_1740;
		return url ? url + (url.indexOf('?') === -1 ? '?' : '&') + action + '&_=' + Date.now() : '';
	}

	function svgChoix1740(k, t) {
		return '<svg viewBox="0 0 24 24" width="' + t + '" height="' + t + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true"><path d="' + CHOIX_SVG_1740[k] + '"></path></svg>';
	}

	function texteAttente1740(x) {
		var n = x.agi || 0;
		return 'Le Veilleur attend : ' + n + ' participant·e' + (n > 1 ? 's' : '') + ' sur ' + (x.total || 0) + (n > 1 ? ' ont agi' : ' a agi');
	}

	function lanterne1740(x) {
		var s = document.createElement('span');
		s.className = 'lanterne-1740';
		s.setAttribute('role', 'img');
		s.setAttribute('aria-label', texteAttente1740(x));
		s.title = texteAttente1740(x);
		s.innerHTML = LANTERNE_SVG_1740;
		return s;
	}

	// Sujets où une rencontre attend des réactions : { n° du sujet: { agi, total } }, gardés 1 minute
	// forcer : on ne se fie pas à la liste gardée (page d'un sujet où le Veilleur vient de poster une rencontre)
	function lireLanternes1740(rappel, forcer) {
		var url = urlVeilleur1740('action=lanternes');
		if (!url || !window.fetch) { return; }
		try {
			var garde = forcer ? null : JSON.parse(sessionStorage.getItem('lanternes-1740') || 'null');
			if (garde && Date.now() - garde.t < 60 * 1000) { rappel(garde.sujets); return; }
		} catch (e) { /* stockage indisponible */ }
		fetch(url).then(function (r) { return r.json(); }).then(function (d) {
			if (!d || !d.ok) { return; }
			var sujets = {};
			(d.sujets || []).forEach(function (x) { sujets[x.sujet] = { agi: x.agi, total: x.total }; });
			try { sessionStorage.setItem('lanternes-1740', JSON.stringify({ t: Date.now(), sujets: sujets })); } catch (e) { /* rien */ }
			rappel(sujets);
		}).catch(function () { /* le Veilleur ne répond pas : rien ne change */ });
	}

	function numeroSujet1740() {
		var m = /\/t(\d+)(?:p\d+)?-/.exec(location.pathname) || /[?&]t=(\d+)/.exec(location.search);
		if (m) { return parseInt(m[1], 10); }
		var champ = $('input[name="t"]');
		return champ ? parseInt(champ.value, 10) || 0 : 0;
	}

	function auteurMessage1740(post) {
		var a = $('.postprofile-name a[href^="/u"]', post) || $('a[href^="/u"]', post);
		var m = a ? /^\/u(\d+)/.exec(a.getAttribute('href')) : null;
		return { id: m ? parseInt(m[1], 10) : 0, nom: a ? a.textContent.trim() : '' };
	}

	function liensMarque1740(racine, marque) {
		return $$('a[href*="#' + marque + '"]', racine).filter(function (a) { return !a.closest('blockquote'); });
	}

	// Élément suivant (la liste qui suit une marque), en sautant les sauts de ligne
	function listeApres1740(lien) {
		var n = lien.nextSibling;
		while (n && (n.nodeType === 3 && !n.nodeValue.trim() || n.nodeName === 'BR')) { n = n.nextSibling; }
		return n && n.nodeName === 'UL' ? n : null;
	}

	function bloc1740(titre, corps, plein) {
		var s = document.createElement('section');
		s.className = 'vp-bloc-1740 rc-bloc-1740';
		s.innerHTML = '<span class="vp-coins-1740" aria-hidden="true"></span><h2 class="vp-bloc-tete-1740">' + titre + '</h2>'
			+ '<div class="vp-bloc-corps-1740' + (plein ? ' plein' : '') + '"></div>';
		var c = $('.vp-bloc-corps-1740', s);
		if (typeof corps === 'string') { c.innerHTML = corps; } else if (corps) { c.appendChild(corps); }
		return s;
	}

	// « Personnage : Erik » (liste du Veilleur) → [« Personnage », « Erik »]
	function ligneBilan1740(li) {
		var fort = $('strong, b', li);
		var nom = fort ? fort.textContent.replace(/\s*:\s*$/, '').trim() : '';
		var valeur = li.textContent.replace(fort ? fort.textContent : '', '').trim();
		return [nom, valeur];
	}

	function habillerMarques1740() {
		$$('.post-1740').forEach(function (post) {
			var auteur = auteurMessage1740(post);
			// Choix d'un joueur : petit encadré à la fin de sa réponse
			liensMarque1740(post, 'choix-1740-').forEach(function (a) {
				var m = /#choix-1740-(fuir|offrir|attaquer)/.exec(a.getAttribute('href'));
				if (!m) { return; }
				var detail = a.textContent.trim();
				var d = document.createElement('div');
				d.className = 'rc-marque-1740';
				d.innerHTML = svgChoix1740(m[1], 22) + '<div><div class="rc-marque-titre-1740">' + echapper((auteur.nom || '') + ' ' + CHOIX_1740[m[1]].verbe) + '</div>'
					+ '<div class="rc-note-1740">' + (detail && detail !== '⁂' ? echapper(detail) + ' · ' : '') + 'choix transmis au Veilleur</div></div>';
				a.parentNode.replaceChild(d, a);
			});
			// Conclusion : « Ce qui change »
			liensMarque1740(post, 'bilan-1740').forEach(function (a) {
				var ul = listeApres1740(a);
				if (!ul) { a.remove(); return; }
				var lignes = $$('li', ul).map(ligneBilan1740).filter(function (x) { return x[0]; });
				var html = '<dl class="rc-effets-1740">' + lignes.map(function (x) {
					var v = echapper(x[1]).replace(/(−\d+)/g, '<span class="rc-hausse-1740">$1</span>').replace(/(\+\d+)/g, '<span class="rc-baisse-1740">$1</span>');
					return '<div><dt>' + echapper(x[0]) + '</dt><dd>' + v + '</dd></div>';
				}).join('') + '</dl>';
				var b = bloc1740('Ce qui change', html, false);
				ul.parentNode.replaceChild(b, ul);
				a.remove();
			});
			// Butin : encadré doré
			liensMarque1740(post, 'butin-1740').forEach(function (a) {
				var ul = listeApres1740(a);
				if (!ul) { a.remove(); return; }
				var items = $$('li', ul);
				var recit = items[0] ? items[0].textContent.trim() : '';
				var ligne = items[1] ? ligneBilan1740(items[1]) : null;
				var d = document.createElement('div');
				d.className = 'rc-butin-1740';
				d.innerHTML = '<span class="rc-butin-ic-1740" aria-hidden="true">' + svgObjet1740('os', 22) + '</span><div>'
					+ '<div class="rc-butin-titre-1740">Un objet laissé derrière</div><div class="rc-butin-recit-1740">' + echapper(recit) + '</div>'
					+ (ligne ? '<div class="rc-note-1740">' + echapper(ligne[0]) + ' : <span class="rc-baisse-1740">' + echapper(ligne[1]) + '</span></div>' : '') + '</div>';
				ul.parentNode.replaceChild(d, ul);
				a.remove();
			});
		});
	}

	// Message de rencontre du Veilleur : le texte passe dans « Une rencontre »
	function habillerRencontre1740(lien) {
		var corps = lien.parentNode;
		var creature = lien.textContent.trim();
		if (creature === '⁂') { creature = ''; }
		var liensAriane = $$('.ariane-1740 a.nav');
		var lieu = liensAriane.length ? liensAriane[liensAriane.length - 1].textContent.trim() : '';
		var momentEl = $('.marque-etat-1740.avec-nom-1740 .moment-1740 span');
		var note = ['Rencontre', lieu, momentEl ? momentEl.textContent.trim() : ''].filter(String).join(' · ');
		var recit = document.createElement('div');
		recit.className = 'rc-recit-1740';
		lien.remove();
		while (corps.firstChild) { recit.appendChild(corps.firstChild); }
		// Sauts de ligne en trop à la fin du texte
		while (recit.lastChild && (recit.lastChild.nodeName === 'BR' || recit.lastChild.nodeType === 3 && !recit.lastChild.nodeValue.trim())) { recit.removeChild(recit.lastChild); }
		var carte = document.createElement('div');
		carte.className = 'rc-carte-1740';
		carte.innerHTML = '<span class="rc-los-1740" aria-hidden="true"></span><div><div class="rc-creature-1740">' + echapper(creature || 'Une présence') + '</div>'
			+ '<div class="rc-note-1740 rc-lieu-1740">' + echapper(note) + '</div></div>';
		var contenu = document.createElement('div');
		contenu.appendChild(carte);
		contenu.appendChild(recit);
		var b = bloc1740('Une rencontre', contenu, true);
		var zone = document.createElement('div');
		zone.className = 'rc-zone-1740';
		zone.appendChild(b);
		corps.appendChild(zone);
		return zone;
	}

	function libelleChances1740(p) {
		return p >= 0.6 ? 'Bonnes' : p >= 0.45 ? 'Moyennes' : 'Faibles';
	}

	function lireConsequences1740(uid, rappel) {
		fetch('/u' + uid, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
			var doc = new DOMParser().parseFromString(html, 'text/html');
			var val = '';
			$$('dl.vp-src-champ-1740', doc).forEach(function (dl) {
				var dt = $('dt', dl);
				var dd = $('dd', dl);
				if (!dt || !dd || !/^cons/i.test(normaliserNom1740(dt.textContent))) { return; }
				// Champ de type liste : seule la valeur choisie compte, pas la liste des options
				var copie = dd.cloneNode(true);
				$$('select, option, script, datalist', copie).forEach(function (x) { x.remove(); });
				var t = copie.textContent.trim();
				var m = /^(Aucun|Légères|Modérées|Sérieuses|Jusqu.à la mort)/i.exec(t);
				val = m ? m[1] : t;
			});
			rappel(!val || /^aucun/i.test(val) ? 'Légères' : val);
		}).catch(function () { rappel(''); });
	}

	// Poste une réponse dans le sujet, comme le bouton « Envoyer » du formulaire de réponse
	function posterReponse1740(sujet, message) {
		return fetch('/post?mode=reply&t=' + sujet, { credentials: 'same-origin' })
			.then(function (r) { return r.text(); })
			.then(function (html) {
				var doc = new DOMParser().parseFromString(html, 'text/html');
				var zone = doc.querySelector('textarea[name="message"]');
				var form = zone ? zone.form || zone.closest('form') : null;
				if (!form) { throw new Error('formulaire introuvable'); }
				var donnees = new URLSearchParams();
				$$('input, textarea, select', form).forEach(function (ch) {
					var nom = ch.getAttribute('name');
					var type = (ch.getAttribute('type') || '').toLowerCase();
					if (!nom || ch.disabled || type === 'file' || type === 'submit' || type === 'button' || type === 'image') { return; }
					if ((type === 'checkbox' || type === 'radio') && !ch.checked) { return; }
					if (ch.nodeName === 'SELECT') { if (ch.value) { donnees.append(nom, ch.value); } return; }
					donnees.append(nom, ch.value);
				});
				donnees.set('message', message);
				var envoi = form.querySelector('input[name="post"], button[name="post"]');
				donnees.set('post', envoi ? envoi.value || 'Envoyer' : 'Envoyer');
				return fetch(form.getAttribute('action') || '/post', {
					method: 'POST',
					credentials: 'same-origin',
					headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
					body: donnees.toString()
				});
			})
			.then(function (r) {
				if (!r.ok) { throw new Error('envoi refusé'); }
				return r.text();
			})
			.then(function (html) {
				// Forumactif renvoie une page d'erreur (anti-flood, sujet verrouillé…) avec un message
				if (/flood|vous ne pouvez pas|ne pouvez pas|n'avez pas la permission/i.test(html) && !/#choix-1740-/.test(html)) {
					var doc = new DOMParser().parseFromString(html, 'text/html');
					var msg = doc.querySelector('.panel .inner p, .message, .box-content p');
					if (msg && msg.textContent.trim().length < 300) { throw new Error(msg.textContent.trim()); }
				}
				return html;
			});
	}

	// Boîte « Que faites-vous ? »
	function blocReaction1740(info, sujet, uid, peutAgir, dejaAgi) {
		var agis = (info.agi || []).map(Number);
		var participants = info.participants || [];
		var html = '<p class="rc-note-1740 rc-intro-1740">Chaque participant·e choisit une fois et écrit sa réponse. Le Veilleur racontera l’issue à son prochain passage, une fois que tout le monde aura agi.</p>';
		if (participants.length) {
			html += '<div class="rc-participants-1740"><span class="rc-petit-titre-1740">Participant·es</span>' + participants.map(function (p) {
				var etat = (agis.indexOf(p.id) !== -1 || (p.id === uid && dejaAgi)) ? '<span class="rc-fait-1740">· a agi</span>'
					: p.id === uid ? '<span class="rc-note-1740">· à vous d’agir</span>' : '<span class="rc-note-1740">· en attente</span>';
				return '<span class="rc-participant-1740">' + echapper(p.nom) + ' ' + etat + '</span>';
			}).join('') + '</div>';
		}
		if (!peutAgir) {
			html += '<p class="rc-note-1740 rc-statut-1740">' + (dejaAgi ? 'Votre choix est transmis. Le Veilleur racontera l’issue quand tout le monde aura agi.'
				: uid ? 'Seules les personnes qui participent à la scène peuvent agir.' : 'Connectez-vous pour agir.') + '</p>';
			return bloc1740('Que faites-vous ?', html, true);
		}
		html += '<div class="rc-choix-1740" role="group" aria-label="Que faites-vous ?">' + ['fuir', 'offrir', 'attaquer'].map(function (k) {
			return '<button type="button" data-choix="' + k + '" aria-pressed="false">' + svgChoix1740(k, 26) + '<b>' + CHOIX_1740[k].nom + '</b><i>' + CHOIX_1740[k].aide + '</i></button>';
		}).join('') + '</div>'
			+ '<div class="rc-objets-zone-1740" hidden></div>'
			+ '<div class="rc-chances-1740" hidden><b>Vos chances</b><span></span></div>'
			+ '<div class="rc-ecrire-1740"><label class="rc-petit-titre-1740" for="rc-reponse-' + sujet + '">Votre réponse</label>'
			+ '<div class="rc-avert-1740">Écrivez la scène jusqu’au moment où votre personnage agit : sa surprise, ses émotions, ce qui le pousse à faire ce choix. N’écrivez pas l’issue, le Veilleur la racontera.</div>'
			+ '<div><div class="rc-outils-1740"><button type="button" data-bb="b" title="Gras"><b>G</b></button><button type="button" data-bb="i" title="Italique"><i>I</i></button><button type="button" data-bb="u" title="Souligné"><u>S</u></button><button type="button" data-bb="guillemets" title="Guillemets">« »</button></div>'
			+ '<textarea id="rc-reponse-' + sujet + '" class="rc-reponse-1740" placeholder="Choisissez d’abord ce que fait votre personnage."></textarea></div></div>'
			+ '<p class="rc-erreur-1740" role="alert"></p>'
			+ '<div class="rc-pied-1740"><span class="rc-note-1740">Vos conséquences : <span class="rc-conseq-1740">…</span></span><button type="button" class="rc-agir-1740" disabled>Choisir d’abord</button></div>';
		return bloc1740('Que faites-vous ?', html, true);
	}

	function brancherReaction1740(b, info, sujet) {
		var creature = info.creature || 'la créature';
		var C = info.chances || {};
		var choix = '';
		var objet = null;
		var zoneObjets = $('.rc-objets-zone-1740', b);
		var chances = $('.rc-chances-1740', b);
		var zone = $('.rc-reponse-1740', b);
		var bouton = $('.rc-agir-1740', b);
		var erreur = $('.rc-erreur-1740', b);
		var cle = 'brouillon-rencontre-1740-' + cleRencontre1740;
		try { zone.value = localStorage.getItem(cle) || ''; } catch (e) { /* rien */ }
		// La boîte garde sa taille de départ, puis grandit avec le texte (pas de barre de défilement)
		function grandir() {
			zone.style.height = 'auto';
			zone.style.height = Math.max(300, zone.scrollHeight + 2) + 'px';
		}
		grandir();
		zone.addEventListener('input', function () {
			grandir();
			erreur.textContent = '';
			try { localStorage.setItem(cle, zone.value); } catch (e) { /* rien */ }
		});
		var exemples = {
			fuir: 'Écrivez la surprise de votre personnage, ce qui se passe sous ses yeux, ses émotions, ce qui le pousse à vouloir fuir…',
			offrir: 'Écrivez la scène jusqu’au moment où votre personnage tend son offrande…',
			attaquer: 'Écrivez la scène jusqu’au moment où votre personnage frappe ou se défend…'
		};
		function objets(k) {
			var liste = info.objets || [];
			if (k === 'offrir') {
				return liste.slice().sort(function (a, b2) { return (b2.accepte ? 1 : 0) - (a.accepte ? 1 : 0); });
			}
			return liste.filter(function (o) { return o.role === 'arme' || o.role === 'protection'; })
				.sort(function (a, b2) { return (b2.blesse ? 1 : 0) - (a.blesse ? 1 : 0); });
		}
		function calcul() {
			var n = Number(info.niveau) || 0;
			if (choix === 'fuir') {
				var p = Math.max(0.05, (C.FUITE_BASE || 0.8) - n * (C.FUITE_PAR_NIVEAU || 0.1));
				return libelleChances1740(p) + (n >= 2 ? ', le lieu est courroucé (' + n + ' sur 5)' : '');
			}
			if (choix === 'offrir') {
				if (!objet) { return ''; }
				return objet.accepte ? libelleChances1740(C.OFFRANDE_ACCEPTEE || 0.9) + ', ' + creature + ' accepte cet objet'
					: libelleChances1740(C.OFFRANDE_AUTRE || 0.4) + ', ' + creature + ' n’en veut pas';
			}
			if (choix === 'attaquer') {
				if (!objet) { return objets('attaquer').length ? '' : libelleChances1740(C.ATTAQUE_SANS_RIEN || 0.1) + ', à mains nues'; }
				if (objet.role === 'protection') { return libelleChances1740(C.ATTAQUE_PROTECTION || 0.25) + ', mais les conséquences sont adoucies si ça tourne mal'; }
				return objet.blesse ? libelleChances1740(C.ATTAQUE_ARME_EFFICACE || 0.65) + ', cette arme blesse ' + creature
					: libelleChances1740(C.ATTAQUE_ARME || 0.35) + ', arme ordinaire';
			}
			return '';
		}
		function pret() {
			return choix === 'fuir' || (choix === 'offrir' && objet) || (choix === 'attaquer' && (objet || !objets('attaquer').length));
		}
		function maj() {
			var t = calcul();
			chances.hidden = !t;
			$('span', chances).textContent = t;
			bouton.disabled = !pret();
			bouton.textContent = choix ? CHOIX_1740[choix].bouton : 'Choisir d’abord';
			zone.placeholder = exemples[choix] || 'Choisissez d’abord ce que fait votre personnage.';
		}
		function afficherObjets() {
			objet = null;
			if (choix !== 'offrir' && choix !== 'attaquer') { zoneObjets.hidden = true; zoneObjets.innerHTML = ''; return; }
			var liste = objets(choix);
			var titre = choix === 'offrir'
				? 'Votre offrande <span class="rc-note-1740">(le losange doré marque ce que ' + echapper(creature) + ' accepte)</span>'
				: 'Avec quoi <span class="rc-note-1740">(losange doré : blesse ' + echapper(creature) + ' · losange vide : protège)</span>';
			var html = '<span class="rc-petit-titre-1740">' + titre + '</span>';
			if (!liste.length) {
				html += '<p class="rc-note-1740">' + (choix === 'offrir' ? 'Votre inventaire est vide : il n’y a rien à offrir.' : 'Rien pour vous défendre : votre personnage attaquera à mains nues.') + '</p>';
			} else {
				html += '<div class="rc-objets-1740">' + liste.map(function (o, i) {
					var marque = choix === 'offrir' ? (o.accepte ? '<span class="rc-tag-1740 dore" aria-hidden="true"></span>' : '')
						: (o.blesse ? '<span class="rc-tag-1740 dore" aria-hidden="true"></span>' : o.role === 'protection' ? '<span class="rc-tag-1740 vide" aria-hidden="true"></span>' : '');
					var aide = choix === 'offrir' ? (o.accepte ? creature + ' l’accepte' : creature + ' n’en veut pas')
						: (o.blesse ? 'Arme qui blesse ' + creature : o.role === 'protection' ? 'Protection' : 'Arme ordinaire');
					return '<button type="button" class="vp-objet-1740' + (choix === 'offrir' && !o.accepte ? ' non' : '') + '" data-i="' + i + '" aria-pressed="false" title="' + echapper(o.nom + ' : ' + aide) + '">'
						+ marque + (o.quantite > 1 ? '<b>' + o.quantite + '</b>' : '') + svgObjet1740(o.icone, 32) + '<small>' + echapper(o.nom) + '</small></button>';
				}).join('') + '</div>';
			}
			if (choix === 'attaquer') {
				html += '<div class="rc-avert-1740">Blesser ' + echapper(creature) + ' fera monter le courroux du lieu.</div>';
			}
			zoneObjets.innerHTML = html;
			zoneObjets.hidden = false;
			$$('.rc-objets-1740 button', zoneObjets).forEach(function (btn) {
				btn.addEventListener('click', function () {
					objet = liste[Number(btn.getAttribute('data-i'))];
					$$('.rc-objets-1740 button', zoneObjets).forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
					erreur.textContent = '';
					maj();
				});
			});
		}
		$$('.rc-choix-1740 button', b).forEach(function (btn) {
			btn.addEventListener('click', function () {
				choix = btn.getAttribute('data-choix');
				$$('.rc-choix-1740 button', b).forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
				erreur.textContent = '';
				afficherObjets();
				maj();
			});
		});
		$$('.rc-outils-1740 button', b).forEach(function (btn) {
			btn.addEventListener('click', function () {
				var k = btn.getAttribute('data-bb');
				var a = zone.selectionStart, z = zone.selectionEnd, v = zone.value;
				var avant = k === 'guillemets' ? '« ' : '[' + k + ']';
				var apres = k === 'guillemets' ? ' »' : '[/' + k + ']';
				zone.value = v.slice(0, a) + avant + v.slice(a, z) + apres + v.slice(z);
				zone.focus();
				zone.setSelectionRange(a + avant.length, z + avant.length);
				zone.dispatchEvent(new Event('input'));
			});
		});
		bouton.addEventListener('click', function () {
			if (!pret()) { return; }
			var t = zone.value.trim();
			if (!t) {
				erreur.textContent = 'Écrivez d’abord votre réponse : la scène, jusqu’au moment où votre personnage agit.';
				zone.focus();
				return;
			}
			var detail = choix === 'fuir' ? 'Fuite' : choix === 'offrir' ? 'Offrande : ' + objet.nom
				: objet ? 'Avec : ' + objet.nom : 'À mains nues';
			var marque = location.origin + '/#choix-1740-' + choix + (objet ? '-' + encodeURIComponent(objet.id) : '');
			var message = t + '\n\n[url=' + marque + ']' + detail + '[/url]';
			bouton.disabled = true;
			bouton.textContent = 'Envoi…';
			posterReponse1740(sujet, message).then(function () {
				try {
					localStorage.removeItem(cle);
					sessionStorage.setItem('reagi-1740-' + cleRencontre1740, '1');
					sessionStorage.removeItem('lanternes-1740');
				} catch (e) { /* rien */ }
				location.href = '/viewtopic?t=' + sujet + '&view=newest';
			}).catch(function (err) {
				bouton.disabled = false;
				maj();
				erreur.textContent = 'La réponse n’a pas pu être publiée' + (err && err.message && !/formulaire|envoi/.test(err.message) ? ' : ' + err.message : '.') + ' Votre texte est gardé, réessayez dans un instant.';
			});
		});
		lireConsequences1740(window._userdata && _userdata.user_id, function (v) {
			$('.rc-conseq-1740', b).textContent = v || 'non précisées';
		});
		maj();
	}

	function initRencontres1740() {
		habillerMarques1740();
		var sujetPage = $('.post-1740') ? numeroSujet1740() : 0;
		var aLister = $$('a.topictitle');
		if (!sujetPage && !aLister.length) { return; }

		// Sur un sujet qui contient une rencontre, la liste est toujours relue (la lanterne apparaît tout de suite)
		var avecRencontre = !!sujetPage && liensMarque1740(document, 'rencontre-1740').length > 0;
		lireLanternes1740(function (sujets) {
			// Listes : la lanterne remplace le losange
			aLister.forEach(function (lien) {
				var m = /\/t(\d+)/.exec(lien.getAttribute('href') || '');
				var x = m && sujets[m[1]];
				if (!x || lien.previousElementSibling && lien.previousElementSibling.classList.contains('lanterne-1740')) { return; }
				var los = lien.previousElementSibling;
				if (los && los.classList.contains('marque-etat-1740')) { los.hidden = true; }
				lien.parentNode.insertBefore(lanterne1740(x), lien);
			});
			// Haut du sujet : « Le Veilleur attend »
			var x = sujetPage && sujets[sujetPage];
			var marque = x && $('.marque-etat-1740.avec-nom-1740');
			// Pas de marque sous le titre (état non lu dans le titre) : on en crée une
			var titre = x && !marque ? $('h1.page-title') : null;
			if (titre) {
				marque = document.createElement('span');
				marque.className = 'marque-etat-1740 avec-nom-1740';
				marque.innerHTML = '<span>Le Veilleur attend</span>';
				titre.parentNode.insertBefore(marque, titre.nextSibling);
			}
			if (marque && !marque.classList.contains('en-rencontre-1740')) {
				marque.classList.add('en-rencontre-1740');
				var svg = marque.querySelector(':scope > svg');
				var nom = Array.prototype.filter.call(marque.children, function (c) { return c.nodeName === 'SPAN' && !c.classList.contains('moment-1740'); })[0];
				var l = lanterne1740(x);
				if (svg) { marque.replaceChild(l, svg); } else { marque.insertBefore(l, marque.firstChild); }
				if (nom) { nom.textContent = 'Le Veilleur attend'; }
				marque.title = texteAttente1740(x);
			}
		}, avecRencontre);

		// Message de rencontre : le dernier du Veilleur dans la page
		if (!sujetPage) { return; }
		var liens = liensMarque1740(document, 'rencontre-1740').filter(function (a) { return a.closest('.post-1740'); });
		if (!liens.length) { return; }
		var zones = liens.map(habillerRencontre1740);
		var zone = zones[zones.length - 1];
		var postRencontre = liens[liens.length - 1] && zone.closest('.post-1740');
		var uid = window._userdata && _userdata.session_logged_in ? parseInt(_userdata.user_id, 10) : 0;

		// A-t-il déjà agi ? (sa réponse est peut-être déjà dans la page, ou vient d'être envoyée)
		var dejaAgi = false;
		// Mémoire propre à CETTE rencontre (n° du sujet + n° du message du Veilleur) : Forumactif peut redonner
		// le numéro d'un sujet supprimé, et une ancienne réponse ne doit pas compter pour une nouvelle rencontre
		cleRencontre1740 = sujetPage + '-' + (postRencontre && postRencontre.id || '');
		try { dejaAgi = sessionStorage.getItem('reagi-1740-' + cleRencontre1740) === '1'; } catch (e) { /* rien */ }
		var apres = false;
		$$('.post-1740').forEach(function (p) {
			if (p === postRencontre) { apres = true; return; }
			if (apres && uid && auteurMessage1740(p).id === uid && $('.rc-marque-1740', p)) { dejaAgi = true; }
		});

		var url = urlVeilleur1740('action=rencontre&sujet=' + sujetPage + (uid ? '&membre=' + uid : ''));
		if (!url || !window.fetch) { return; }
		fetch(url).then(function (r) { return r.json(); }).then(function (info) {
			if (!info || !info.ok || !info.enAttente) { return; }
			var lieu = $('.rc-lieu-1740', zone);
			if (lieu && info.niveau !== undefined) { lieu.textContent += ' · courroux du lieu ' + info.niveau + ' sur 5'; }
			var estParticipant = (info.participants || []).some(function (p) { return p.id === uid; });
			if ((info.agi || []).map(Number).indexOf(uid) !== -1) { dejaAgi = true; }
			var peutAgir = !!uid && estParticipant && !dejaAgi;
			var b = blocReaction1740(info, sujetPage, uid, peutAgir, dejaAgi && estParticipant);
			zone.appendChild(b);
			if (peutAgir) { brancherReaction1740(b, info, sujetPage); }
		}).catch(function () { /* le Veilleur ne répond pas : le message reste tel quel */ });
	}

	/* ------------------------------------------------------------------
	   L'Apothicaire et la Source sacrée (maquettes « Apothicaire » et « Source »)
	   Deux sujets partagés. Le Veilleur y répond sous un autre visage.
	   Le premier message contient une marque (#apothicaire-1740 ou
	   #source-sacree-1740) que le thème remplace par le formulaire.
	   Données : /exec?action=comptoir&membre=ID
	   ------------------------------------------------------------------ */
	// À remplir : numéro de chaque sujet, et adresses des images (laisser vide pour garder celles du Veilleur)
	var PERSONAS_1740 = {
		apothicaire: { sujet: 22, nom: 'L’Apothicaire', rang: 'Comptoir', avatar: 'https://2img.net/i.imgur.com/QwzDwMY.png', visuel: 'https://2img.net/i.imgur.com/YZyDoL3.png' },
		source: { sujet: 23, nom: 'La Source', rang: 'Source sacrée', avatar: 'https://i.imgur.com/2tGlI4e.png', visuel: 'https://i.imgur.com/yDnXy0D.png' }
	};
	var NOM_VEILLEUR_1740 = 'Le Veilleur';
	var JETON_SVG_1740 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" aria-hidden="true"><path d="M12 3l8 9-8 9-8-9z M12 8l4 4-4 4-4-4z"></path></svg>';
	var RARETES_1740 = [
		{ cle: 'rien', nom: 'Rien' },
		{ cle: 'commun', nom: 'Commun' },
		{ cle: 'peu commun', nom: 'Peu commun' },
		{ cle: 'rare', nom: 'Rare' }
	];

	function jeton1740(n, cls) {
		return '<span class="cp-jeton-1740' + (cls ? ' ' + cls : '') + '">' + JETON_SVG_1740 + '<span>' + n + '</span></span>';
	}

	function pluriel1740(n, mot) {
		return n + ' ' + mot + (n > 1 ? 's' : '');
	}

	// Les messages du Veilleur prennent le visage du lieu
	function appliquerPersona1740(p) {
		$$('.post-1740').forEach(function (post) {
			if (normaliserNom1740(auteurMessage1740(post).nom) !== normaliserNom1740(NOM_VEILLEUR_1740)) { return; }
			var nom = $('.postprofile-name', post);
			if (nom) { nom.textContent = p.nom; }
			var rang = $('.postprofile-rank', post);
			if (rang && p.rang) { rang.textContent = p.rang; }
			var img = $('.postprofile-avatar img', post);
			if (img && p.avatar) { img.src = p.avatar; img.removeAttribute('srcset'); }
			if (p.visuel) {
				var vis = $('.visuel-msg-1740 img', post);
				if (vis) {
					vis.src = p.visuel;
				} else {
					var portrait = $('.fiche-portrait-1740', post);
					if (portrait) {
						var d = document.createElement('div');
						d.className = 'visuel-msg-1740';
						d.innerHTML = '<img src="' + echapper(p.visuel) + '" alt="">';
						portrait.parentNode.insertBefore(d, portrait.nextSibling);
					}
				}
			}
		});
	}

	// Demandes des joueurs et réponses du Veilleur : encadrés
	function habillerComptoir1740() {
		$$('.post-1740').forEach(function (post) {
			var auteur = auteurMessage1740(post);
			[['achat-1740-', 'achète', 'M5 9h14l-1 11H6z M9 9V6a3 3 0 0 1 6 0v3'], ['source-1740-', 'puise à la source', 'M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z'], ['offrande-1740-', 'fait une offrande', 'M4 12h16l-2 7H6z M8 12c0-2.5 1.8-4 4-7 2.2 3 4 4.5 4 7']].forEach(function (t) {
				liensMarque1740(post, t[0]).forEach(function (a) {
					var d = document.createElement('div');
					d.className = 'rc-marque-1740';
					d.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="' + t[2] + '"></path></svg>'
						+ '<div><div class="rc-marque-titre-1740">' + echapper(auteur.nom + ' ' + t[1]) + '</div>'
						+ '<div class="rc-note-1740">' + echapper(a.textContent.trim()) + (t[0] === 'offrande-1740-' ? ' · offrande transmise au Veilleur' : ' · demande transmise') + '</div></div>';
					a.parentNode.replaceChild(d, a);
				});
			});
			liensMarque1740(post, 'tirages-1740').forEach(function (a) {
				var ul = listeApres1740(a);
				if (!ul) { a.remove(); return; }
				var cartes = $$('li', ul).map(function (li, i) {
					var m = /^(rien|commun|peu commun|rare|présage)\s*:\s*(.*?)(?:\s*\(([^)]*)\))?\s*$/i.exec(li.textContent.trim());
					if (!m) { return ''; }
					var r = m[1].toLowerCase();
					var cls = r === 'rien' ? 'vide' : r === 'présage' ? 'vision' : r === 'rare' ? 'rare' : '';
					var ic = r === 'rien' ? '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M5 15c2-2 4-2 7 0s5 2 7 0"></path></svg>'
						: r === 'présage' ? '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 12c3-5 15-5 18 0-3 5-15 5-18 0z M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"></path></svg>'
						: svgObjet1740(m[3] || 'defaut', 30);
					var etiquette = r === 'présage' ? 'Présage' : r.charAt(0).toUpperCase() + r.slice(1);
					return '<div class="cp-tirage-1740 ' + cls + '"><span class="cp-num-1740">' + (i + 1) + '</span>' + ic
						+ '<small>' + echapper(m[2]) + '</small><em class="cp-r-' + r.replace(/\s+/g, '-').replace('é', 'e') + '-1740">' + etiquette + '</em></div>';
				}).join('');
				var d = document.createElement('div');
				d.className = 'cp-tirages-1740';
				d.innerHTML = cartes;
				ul.parentNode.replaceChild(d, ul);
				a.remove();
			});
			liensMarque1740(post, 'vision-1740').forEach(function (a) {
				var ul = listeApres1740(a);
				if (!ul) { a.remove(); return; }
				var items = $$('li', ul);
				var d = document.createElement('div');
				d.className = 'cp-vision-1740';
				d.innerHTML = '<span class="cp-vision-ic-1740" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 12c3-5 15-5 18 0-3 5-15 5-18 0z M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"></path></svg></span>'
					+ '<div><div class="cp-vision-titre-1740">Ce que l’eau a montré</div><div class="cp-vision-texte-1740">' + echapper(items[0] ? items[0].textContent.trim() : '') + '</div>'
					+ (items[1] ? '<div class="rc-note-1740">' + echapper(items[1].textContent.trim()) + '</div>' : '') + '</div>';
				ul.parentNode.replaceChild(d, ul);
				a.remove();
			});
		});
	}

	function brancherEnvoi1740(b, sujet, construire, bouton, erreur, zone) {
		bouton.addEventListener('click', function () {
			var marque = construire();
			if (!marque) { return; }
			var t = zone.value.trim();
			bouton.disabled = true;
			var avant = bouton.textContent;
			bouton.textContent = 'Envoi…';
			posterReponse1740(sujet, (t ? t + '\n\n' : '') + marque).then(function () {
				location.href = '/viewtopic?t=' + sujet + '&view=newest';
			}).catch(function (err) {
				bouton.disabled = false;
				bouton.textContent = avant;
				erreur.textContent = 'La demande n’a pas pu être publiée' + (err && err.message && !/formulaire|envoi/.test(err.message) ? ' : ' + err.message : '.') + ' Réessayez dans un instant.';
			});
		});
	}

	function formApothicaire1740(info, sujet) {
		var perso = info.personnage;
		var jetons = perso ? perso.jetons : 0;
		var html = '<p class="rc-note-1740 rc-intro-1740">Choisissez un objet et la quantité. Vos jetons sont retirés et l’objet ajouté à votre inventaire au prochain passage, en 5 à 10 minutes.</p>'
			+ '<div class="cp-ligne-1740"><b>Vos jetons</b>' + jeton1740(jetons) + '</div>'
			+ '<div class="cp-section-1740"><span class="rc-petit-titre-1740">Sur les étagères</span>'
			+ ((info.etageres || []).length ? '' : '<p class="rc-note-1740">Les étagères sont vides pour l\u2019instant.</p>')
			+ '<div class="rc-objets-1740">'
			+ (info.etageres || []).map(function (o, i) {
				return '<button type="button" class="vp-objet-1740' + (o.prix > jetons ? ' trop' : '') + '" data-i="' + i + '" aria-pressed="false" title="' + echapper(o.nom + ', ' + pluriel1740(o.prix, 'jeton')) + '"' + (o.prix > jetons ? ' disabled' : '') + '>'
					+ '<span class="cp-prix-1740">' + jeton1740(o.prix) + '</span>' + svgObjet1740(o.icone, 32) + '<small>' + echapper(o.nom) + '</small></button>';
			}).join('') + '</div></div>'
			+ '<div class="cp-ligne-1740 cp-total-1740" hidden><b>Quantité</b><span class="cp-pas-1740"><button type="button" data-pas="-1" aria-label="Moins">−</button><span class="cp-qte-1740">1</span><button type="button" data-pas="1" aria-label="Plus">+</button></span>'
			+ '<b>Total</b><span class="cp-somme-1740"></span><span class="rc-note-1740 cp-reste-1740"></span></div>'
			+ '<div class="cp-section-1740"><label class="rc-petit-titre-1740" for="cp-mot-' + sujet + '">Un mot pour l’apothicaire <span class="rc-note-1740">(facultatif)</span></label>'
			+ '<textarea id="cp-mot-' + sujet + '" class="cp-mot-1740" placeholder="Ce que votre personnage dit en passant, s’il dit quelque chose…"></textarea></div>'
			+ '<p class="rc-erreur-1740" role="alert"></p>'
			+ '<div class="rc-pied-1740"><span></span><button type="button" class="rc-agir-1740" disabled>Choisir un objet</button></div>';
		var b = bloc1740('Faire un achat', html, true);
		var o = null;
		var q = 1;
		var bouton = $('.rc-agir-1740', b);
		var zoneTotal = $('.cp-total-1740', b);
		function maj() {
			zoneTotal.hidden = !o;
			if (!o) { return; }
			var total = o.prix * q;
			$('.cp-qte-1740', b).textContent = q;
			$('.cp-somme-1740', b).innerHTML = jeton1740(total);
			$('.cp-reste-1740', b).textContent = 'Il vous restera ' + pluriel1740(jetons - total, 'jeton') + '.';
			bouton.disabled = false;
			bouton.textContent = 'Acheter pour ' + pluriel1740(total, 'jeton');
		}
		$$('.rc-objets-1740 button', b).forEach(function (btn) {
			btn.addEventListener('click', function () {
				o = info.etageres[Number(btn.getAttribute('data-i'))];
				q = 1;
				$$('.rc-objets-1740 button', b).forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
				maj();
			});
		});
		$$('.cp-pas-1740 button', b).forEach(function (btn) {
			btn.addEventListener('click', function () {
				var n = q + Number(btn.getAttribute('data-pas'));
				if (o && n >= 1 && n <= 9 && n * o.prix <= jetons) { q = n; maj(); }
			});
		});
		brancherEnvoi1740(b, sujet, function () {
			if (!o) { return ''; }
			return '[url=' + location.origin + '/#achat-1740-' + encodeURIComponent(o.id) + '-' + q + ']' + o.nom + ' ×' + q + ', ' + pluriel1740(o.prix * q, 'jeton') + '[/url]';
		}, bouton, $('.rc-erreur-1740', b), $('.cp-mot-1740', b));
		return b;
	}

	function formSource1740(info, sujet) {
		var perso = info.personnage;
		var jetons = perso ? perso.jetons : 0;
		var src = info.source || { tiragesMax: 3, chances: [25, 45, 22, 8] };
		var max = Math.min(src.tiragesMax || 3, jetons);
		var html = '<p class="rc-note-1740 rc-intro-1740">Chaque tirage coûte un jeton. La source peut rester muette, ou rendre un objet commun, peu commun ou rare. Les résultats arrivent au prochain passage, en 5 à 10 minutes.</p>'
			+ '<div class="cp-ligne-1740"><b>Vos jetons</b>' + jeton1740(jetons) + '</div>'
			+ '<div class="cp-section-1740"><span class="rc-petit-titre-1740">Ce que rend la source' + (perso && perso.chance ? ' <span class="rc-note-1740">(votre faveur vous sourit)</span>' : '') + '</span>'
			+ '<div class="cp-rarete-1740">' + RARETES_1740.map(function (r, i) {
				return '<div><b class="cp-r-' + r.cle.replace(/\s+/g, '-') + '-1740">' + r.nom + '</b><span>' + (src.chances[i] || 0) + ' %</span></div>';
			}).join('') + '</div></div>'
			+ (perso && perso.sensible ? '<div class="cp-ligne-1740 cp-sensible-1740"><span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 12c3-5 15-5 18 0-3 5-15 5-18 0z M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"></path></svg>Votre personnage est sensible aux présages</span><span class="rc-note-1740">Quand la source reste muette, elle peut lui montrer une vision.</span></div>' : '')
			+ '<div class="cp-ligne-1740"><b>Nombre de tirages</b><span class="cp-nb-1740">'
			+ Array.apply(null, Array(src.tiragesMax || 3)).map(function (x, i) {
				return '<button type="button" data-n="' + (i + 1) + '" aria-pressed="false"' + (i + 1 > max ? ' disabled' : '') + '>' + (i + 1) + '</button>';
			}).join('') + '</span><span class="rc-note-1740 cp-reste-1740"></span></div>'
			+ '<div class="cp-section-1740"><label class="rc-petit-titre-1740" for="cp-mot-' + sujet + '">Ce que votre personnage murmure à l’eau <span class="rc-note-1740">(facultatif)</span></label>'
			+ '<textarea id="cp-mot-' + sujet + '" class="cp-mot-1740" placeholder="Un vœu, une question, rien du tout…"></textarea></div>'
			+ '<p class="rc-erreur-1740" role="alert"></p>'
			+ '<div class="rc-pied-1740"><span></span><button type="button" class="rc-agir-1740" disabled>' + (max ? 'Choisir le nombre de tirages' : 'Pas assez de jetons') + '</button></div>';
		var b = bloc1740('Puiser à la source', html, true);
		var n = 0;
		var bouton = $('.rc-agir-1740', b);
		$$('.cp-nb-1740 button', b).forEach(function (btn) {
			btn.addEventListener('click', function () {
				n = Number(btn.getAttribute('data-n'));
				$$('.cp-nb-1740 button', b).forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
				$('.cp-reste-1740', b).textContent = 'Il vous restera ' + pluriel1740(jetons - n, 'jeton') + '.';
				bouton.disabled = false;
				bouton.textContent = 'Puiser ' + n + ' fois, ' + pluriel1740(n, 'jeton');
			});
		});
		brancherEnvoi1740(b, sujet, function () {
			if (!n) { return ''; }
			return '[url=' + location.origin + '/#source-1740-' + n + ']' + pluriel1740(n, 'tirage') + ', ' + pluriel1740(n, 'jeton') + '[/url]';
		}, bouton, $('.rc-erreur-1740', b), $('.cp-mot-1740', b));
		return b;
	}


	// Listes de sujets, accueil, derniers messages : quand le dernier écrit d'un de ces deux sujets
	// vient du Veilleur, on affiche le nom et l'avatar du lieu
	function personaDansListes1740() {
		['apothicaire', 'source'].forEach(function (cle) {
			var p = PERSONAS_1740[cle];
			if (!p.sujet) { return; }
			var re = new RegExp('/t' + p.sujet + '(p\\d+)?-');
			var vus = [];
			$$('a[href]').forEach(function (a) {
				if (!re.test(a.getAttribute('href')) || a.closest('.post-1740')) { return; }
				var bloc = a.closest('li, tr, .sujet-dernier-1740, .lastpost, .forum-dernier-1740, .dernier-1740') || a.parentNode;
				if (vus.indexOf(bloc) !== -1) { return; }
				vus.push(bloc);
				var auteur = $$('a[href^="/u"]', bloc).filter(function (u) {
					return normaliserNom1740(u.textContent) === normaliserNom1740(NOM_VEILLEUR_1740);
				});
				if (!auteur.length) { return; }
				auteur.forEach(function (u) { u.textContent = p.nom; });
				if (p.avatar) {
					$$('img', bloc).forEach(function (img) {
						var parent = img.closest('[class*="avatar"]');
						if (parent) { img.src = p.avatar; img.removeAttribute('srcset'); }
					});
				}
			});
		});
	}

	function initComptoir1740() {
		habillerComptoir1740();
		personaDansListes1740();
		var sujet = $('.post-1740') ? numeroSujet1740() : 0;
		if (!sujet) { return; }
		var marque = liensMarque1740(document, 'source-sacree-1740')[0] || liensMarque1740(document, 'apothicaire-1740')[0];
		// Le lieu : par le numéro du sujet (toutes les pages), sinon par la marque du premier message
		var lieu = sujet === PERSONAS_1740.apothicaire.sujet ? 'apothicaire' : sujet === PERSONAS_1740.source.sujet ? 'source'
			: marque ? (/#source-sacree-1740/.test(marque.getAttribute('href')) ? 'source' : 'apothicaire') : '';
		if (lieu) { appliquerPersona1740(PERSONAS_1740[lieu]); }
		if (!marque) { return; }
		var estSource = /#source-sacree-1740/.test(marque.getAttribute('href'));
		var zone = document.createElement('div');
		zone.className = 'rc-zone-1740';
		marque.parentNode.replaceChild(zone, marque);
		var uid = window._userdata && _userdata.session_logged_in ? parseInt(_userdata.user_id, 10) : 0;
		if (!uid) {
			zone.appendChild(bloc1740(estSource ? 'Puiser à la source' : 'Faire un achat', '<p class="rc-note-1740 rc-statut-1740">Connectez-vous pour ' + (estSource ? 'puiser à la source.' : 'faire un achat.') + '</p>', true));
			return;
		}
		var url = urlVeilleur1740('action=comptoir&membre=' + uid);
		if (!url || !window.fetch) { return; }
		fetch(url).then(function (r) { return r.json(); }).then(function (info) {
			if (!info || !info.ok) { return; }
			if (!info.personnage) {
				zone.appendChild(bloc1740(estSource ? 'Puiser à la source' : 'Faire un achat', '<p class="rc-note-1740 rc-statut-1740">Votre personnage n’a pas encore de jetons. Ils arrivent une fois la fiche validée.</p>', true));
				return;
			}
			zone.appendChild(estSource ? formSource1740(info, sujet) : formApothicaire1740(info, sujet));
		}).catch(function () { /* le Veilleur ne répond pas : le message reste tel quel */ });
	}

	/* ------------------------------------------------------------------
	   Mentions : en tapant @ puis une lettre dans l'éditeur, une liste de
	   pseudos s'ouvre à droite du texte (ou en dessous s'il manque de place).
	   Flèches pour choisir, Entrée, Tab ou un clic pour insérer @"Pseudo",
	   Échap pour fermer. Marche en mode visuel (cadre de SCEditor), en mode
	   source et dans une zone de texte simple.
	   Les membres viennent du recensement (/memberlist), gardés 6 h.
	   ------------------------------------------------------------------ */
	var CLE_MEMBRES_MENTIONS = 'membres-mentions-1740';
	var membresMentions1740 = null;
	function lireMembresPage1740(html, liste, vus) {
		var doc = new DOMParser().parseFromString(html, 'text/html');
		var ajoutes = 0;
		function ajouter(nom, url, couleur, avatar) {
			nom = (nom || '').replace(/\s+/g, ' ').trim();
			var id = (url || '').match(/\/u(\d+)/);
			if (!nom || !id || vus[id[1]]) { return; }
			vus[id[1]] = 1;
			liste.push({ id: id[1], nom: nom, couleur: couleur || '', avatar: avatar || '' });
			ajoutes++;
		}
		function couleurDe(el) {
			var c = el && $('[style*="color"]', el);
			var m = c && (c.getAttribute('style') || '').match(/color\s*:\s*(#[0-9a-f]{3,6}|rgb[^;)]*\))/i);
			return m ? m[1] : '';
		}
		function imageDe(el) {
			var im = el && $$('img', el).filter(function (i) { return !/\/i\/fa\/|icon_|\.gif$/i.test(i.getAttribute('src') || ''); })[0];
			return im ? im.getAttribute('src') : '';
		}
		var cartes = $$('.ame-1740', doc);
		if (cartes.length) {
			cartes.forEach(function (c) {
				var lien = $('.ame-nom-1740 a', c) || $('a[href*="/u"]', c);
				ajouter($('.ame-nom-1740', c) ? $('.ame-nom-1740', c).textContent : (lien && lien.textContent), c.getAttribute('data-profil') || (lien && lien.getAttribute('href')), couleurDe(c), imageDe($('.ame-medaillon-1740', c) || c));
			});
		} else {
			$$('a[href]', doc).forEach(function (a) {
				if (!/^(https?:\/\/[^\/]+)?\/u\d+$/.test(a.getAttribute('href'))) { return; }
				var bloc = a.closest('tr, li, .member, [class*="member"]') || a.parentNode;
				ajouter(a.textContent, a.getAttribute('href'), couleurDe(a) || couleurDe(bloc), imageDe(bloc));
			});
		}
		var suite = $$('a[href*="/memberlist?"][href*="start="]', doc).map(function (a) { return +((a.getAttribute('href').match(/start=(\d+)/) || [])[1] || 0); });
		return { ajoutes: ajoutes, starts: suite };
	}
	function chargerMembresMentions1740() {
		if (membresMentions1740) { return Promise.resolve(membresMentions1740); }
		try {
			var g = JSON.parse(localStorage.getItem(CLE_MEMBRES_MENTIONS) || 'null');
			if (g && g.t && Date.now() - g.t < 6 * 3600 * 1000 && g.l && g.l.length) { membresMentions1740 = g.l; return Promise.resolve(g.l); }
		} catch (e) { /* pas de copie gardée */ }
		var liste = [], vus = {}, faits = {}, aFaire = [0];
		function suivante() {
			var start = aFaire.shift();
			if (start === undefined || Object.keys(faits).length >= 15) { return Promise.resolve(); }
			if (faits[start]) { return suivante(); }
			faits[start] = 1;
			return fetch('/memberlist?mode=username&order=ASC&start=' + start, { credentials: 'same-origin' })
				.then(function (r) { return r.text(); })
				.then(function (html) {
					var res = lireMembresPage1740(html, liste, vus);
					res.starts.forEach(function (s) { if (!faits[s] && aFaire.indexOf(s) === -1) { aFaire.push(s); } });
					return suivante();
				});
		}
		return suivante().then(function () {
			liste.sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr'); });
			membresMentions1740 = liste;
			try { localStorage.setItem(CLE_MEMBRES_MENTIONS, JSON.stringify({ t: Date.now(), l: liste })); } catch (e) { /* stockage plein */ }
			return liste;
		});
	}
	function filtrerMentions1740(liste, q) {
		var n = function (t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
		var qn = n(q), debut = [], dedans = [];
		liste.forEach(function (m) {
			var i = n(m.nom).indexOf(qn);
			if (i === 0) { debut.push({ m: m, i: 0 }); }
			else if (i > 0) { dedans.push({ m: m, i: i }); }
		});
		return debut.concat(dedans).slice(0, 8);
	}
	/* Position du curseur dans une zone de texte : copie invisible de la zone, mesurée */
	function curseurZone1740(ta) {
		var st = getComputedStyle(ta), copie = document.createElement('div');
		['boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'wordSpacing', 'tabSize'].forEach(function (p) { copie.style[p] = st[p]; });
		copie.style.position = 'absolute';
		copie.style.visibility = 'hidden';
		copie.style.whiteSpace = 'pre-wrap';
		copie.style.wordWrap = 'break-word';
		copie.style.overflow = 'hidden';
		copie.style.top = '0';
		copie.style.left = '-9999px';
		copie.textContent = ta.value.substring(0, ta.selectionStart);
		var marque = document.createElement('span');
		marque.textContent = '\u200b';
		copie.appendChild(marque);
		document.body.appendChild(copie);
		var r = ta.getBoundingClientRect();
		var x = r.left + marque.offsetLeft - ta.scrollLeft, y = r.top + marque.offsetTop - ta.scrollTop;
		var h = marque.offsetHeight || parseFloat(st.lineHeight) || 20;
		copie.remove();
		return { gauche: x, haut: y, bas: y + h };
	}
	var MOTIF_MENTION_1740 = /(?:^|[\s(\[>"\u00a0])@(?:"([^"\n@]{0,30})|([^\s"@]{1,30}))$/;
	function initMentions1740() {
		if (!window.fetch || !window.DOMParser) { return; }
		var boite = null, choix = [], actif = 0, cible = null;
		function fermer() {
			if (boite) { boite.hidden = true; }
			cible = null;
		}
		function creerBoite() {
			boite = document.createElement('div');
			boite.id = 'mentions-1740';
			boite.hidden = true;
			boite.innerHTML = '<div class="mn-tete">Mentionner une âme</div><ul role="listbox" aria-label="Pseudos"></ul><div class="mn-pied">\u2191 \u2193 pour choisir, Entrée pour insérer</div>';
			// mousedown : garder le curseur dans l'éditeur au moment du clic
			boite.addEventListener('mousedown', function (e) {
				e.preventDefault();
				var li = e.target.closest('li[data-i]');
				if (li) { inserer(+li.getAttribute('data-i')); }
			});
			boite.addEventListener('mousemove', function (e) {
				var li = e.target.closest('li[data-i]');
				if (li && +li.getAttribute('data-i') !== actif) { actif = +li.getAttribute('data-i'); marquer(); }
			});
			document.body.appendChild(boite);
		}
		function echapper(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
		function marquer() {
			$$('li[data-i]', boite).forEach(function (li) { li.setAttribute('aria-selected', String(+li.getAttribute('data-i') === actif)); });
			var li = $('li[aria-selected="true"]', boite);
			if (li && li.scrollIntoView) { li.scrollIntoView({ block: 'nearest' }); }
		}
		function afficher(q, pos) {
			if (!boite) { creerBoite(); }
			choix = filtrerMentions1740(membresMentions1740 || [], q);
			actif = 0;
			var ul = $('ul', boite);
			if (!choix.length) {
				ul.innerHTML = '<li class="mn-vide">Aucune âme ne porte ce nom</li>';
			} else {
				ul.innerHTML = choix.map(function (c, i) {
					var nom = c.m.nom, qn = q.length;
					var html = echapper(nom.substring(0, c.i)) + '<mark>' + echapper(nom.substring(c.i, c.i + qn)) + '</mark>' + echapper(nom.substring(c.i + qn));
					var av = c.m.avatar ? '<img class="mn-avatar" src="' + echapper(c.m.avatar) + '" alt="" width="22" height="28" loading="lazy">' : '<span class="mn-avatar" aria-hidden="true"></span>';
					return '<li role="option" data-i="' + i + '"' + (c.m.couleur ? ' style="--ame:' + echapper(c.m.couleur) + '"' : '') + '>' + av + '<span class="mn-nom">' + html + '</span></li>';
				}).join('');
			}
			marquer();
			boite.hidden = false;
			// À droite du texte ; en dessous s'il manque de place
			var l = boite.offsetWidth, vw = document.documentElement.clientWidth, sx = window.pageXOffset, sy = window.pageYOffset;
			var x = pos.gauche + 12, y = pos.haut - 8;
			if (x + l > vw - 12) { x = Math.max(12, Math.min(pos.gauche, vw - l - 12)); y = pos.bas + 8; }
			boite.style.left = (x + sx) + 'px';
			boite.style.top = (y + sy) + 'px';
		}
		/* Lecture du texte juste avant le curseur, selon l'éditeur */
		function etatCadre(cadre) {
			var doc = cadre.contentDocument, sel = doc && doc.getSelection();
			if (!sel || !sel.rangeCount || !sel.isCollapsed) { return null; }
			var noeud = sel.focusNode, off = sel.focusOffset;
			if (!noeud || noeud.nodeType !== 3) { return null; }
			var m = noeud.data.substring(0, off).match(MOTIF_MENTION_1740);
			if (!m) { return null; }
			var r = doc.createRange();
			r.setStart(noeud, off); r.setEnd(noeud, off);
			var rect = r.getClientRects()[0] || r.getBoundingClientRect();
			if (!rect || (!rect.left && !rect.top)) { var tmp = doc.createRange(); tmp.setStart(noeud, Math.max(0, off - 1)); tmp.setEnd(noeud, off); rect = tmp.getBoundingClientRect(); }
			var rc = cadre.getBoundingClientRect();
			var q = m[1] !== undefined ? m[1] : m[2];
			return { q: q, long: m[0].length - m[0].indexOf('@'), noeud: noeud, off: off, pos: { gauche: rc.left + rect.right, haut: rc.top + rect.top, bas: rc.top + rect.bottom } };
		}
		function etatZone(ta) {
			if (ta.selectionStart !== ta.selectionEnd) { return null; }
			var m = ta.value.substring(0, ta.selectionStart).match(MOTIF_MENTION_1740);
			if (!m) { return null; }
			var q = m[1] !== undefined ? m[1] : m[2];
			return { q: q, long: m[0].length - m[0].indexOf('@'), pos: curseurZone1740(ta) };
		}
		function verifier(source) {
			var e = source.cadre ? etatCadre(source.cadre) : etatZone(source.zone);
			if (!e || !e.q.length) { fermer(); return; }
			cible = { source: source, etat: e };
			chargerMembresMentions1740().then(function () {
				if (cible && cible.etat === e) { afficher(e.q, e.pos); }
			}).catch(fermer);
		}
		function inserer(i) {
			var c = choix[i];
			if (!c || !cible) { fermer(); return; }
			var texte = (/\s/.test(c.m.nom) ? '@"' + c.m.nom + '"' : '@' + c.m.nom) + ' ';
			var e = cible.etat, s = cible.source;
			if (s.cadre) {
				var doc = s.cadre.contentDocument, r = doc.createRange();
				r.setStart(e.noeud, e.off - e.long); r.setEnd(e.noeud, e.off);
				r.deleteContents();
				var t = doc.createTextNode(texte.replace(/ $/, '\u00a0'));
				r.insertNode(t);
				var sel = doc.getSelection(), apres = doc.createRange();
				apres.setStartAfter(t); apres.collapse(true);
				sel.removeAllRanges(); sel.addRange(apres);
				var ta = s.textarea, inst = ta ? instanceEditeur(ta) : null;
				try { if (inst && inst.updateOriginal) { inst.updateOriginal(); } } catch (err) { /* SCEditor mettra la zone à jour à l'envoi */ }
				s.cadre.contentWindow.focus();
			} else {
				var z = s.zone, fin = z.selectionStart, debut = fin - e.long;
				z.value = z.value.substring(0, debut) + texte + z.value.substring(fin);
				z.selectionStart = z.selectionEnd = debut + texte.length;
				z.dispatchEvent(new Event('input', { bubbles: true }));
				z.focus();
			}
			fermer();
		}
		function touche(ev) {
			if (!boite || boite.hidden || !cible) { return; }
			var k = ev.key;
			if (k === 'ArrowDown' || k === 'ArrowUp') {
				if (!choix.length) { return; }
				ev.preventDefault(); ev.stopPropagation();
				actif = (actif + (k === 'ArrowDown' ? 1 : choix.length - 1)) % choix.length;
				marquer();
			} else if (k === 'Enter' || k === 'Tab') {
				if (!choix.length) { fermer(); return; }
				ev.preventDefault(); ev.stopPropagation();
				inserer(actif);
			} else if (k === 'Escape') {
				ev.preventDefault(); ev.stopPropagation();
				fermer();
			}
		}
		function relache(source) {
			return function (ev) {
				if (/^(Escape|Shift|Control|Alt|Meta)$/.test(ev.key)) { return; }
				if (/^(ArrowDown|ArrowUp|Enter|Tab)$/.test(ev.key) && boite && !boite.hidden) { return; }
				verifier(source);
			};
		}
		function brancherCadre(cadre) {
			var doc;
			try { doc = cadre.contentDocument; } catch (e) { return; }
			if (!doc || doc.mentions1740) { return; }
			doc.mentions1740 = true;
			var conteneur = cadre.closest('.sceditor-container');
			var ta = conteneur && conteneur.parentNode ? $('textarea#text_editor_textarea, textarea[name="message"]', conteneur.parentNode) : null;
			var source = { cadre: cadre, textarea: ta };
			doc.addEventListener('keydown', touche, true);
			doc.addEventListener('keyup', relache(source));
			doc.addEventListener('mouseup', function () { verifier(source); });
			doc.addEventListener('scroll', fermer);
		}
		function brancherZone(ta) {
			if (ta.dataset.mentions1740) { return; }
			ta.dataset.mentions1740 = '1';
			var source = { zone: ta };
			ta.addEventListener('keydown', touche, true);
			ta.addEventListener('keyup', relache(source));
			ta.addEventListener('click', function () { verifier(source); });
			ta.addEventListener('scroll', fermer);
			ta.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== ta) { fermer(); } }, 150); });
		}
		function chercher() {
			$$('.sceditor-container iframe').forEach(brancherCadre);
			// Mode source de SCEditor, ou zone de texte simple quand l'éditeur est désactivé
			$$('.sceditor-container textarea, textarea#text_editor_textarea, textarea[name="message"]').forEach(function (ta) {
				if (ta.offsetParent !== null) { brancherZone(ta); }
			});
		}
		chercher();
		var n = 0, minuterie = setInterval(function () { chercher(); if (++n > 40) { clearInterval(minuterie); } }, 750);
		// Changement de mode (visuel / source) : SCEditor recrée parfois son cadre
		document.addEventListener('click', function (e) {
			if (e.target.closest && e.target.closest('.sceditor-button-source, .sceditor-button')) { setTimeout(chercher, 150); }
			if (boite && !boite.hidden && !boite.contains(e.target)) { fermer(); }
		});
		window.addEventListener('resize', fermer);
		window.addEventListener('scroll', function () { if (boite && !boite.hidden && cible) { verifier(cible.source); } }, { passive: true });
	}

	function demarrer() {
		document.documentElement.classList.add('theme-1740');
		lireReglages();
		initThemes();
		initMode();
		initLecture();
		initMembre();
		initMusique();
		initCourroux();
		initRumeurs();
		if ($('.chapitre-1740')) {
			initChapitres();
			initDerniersEcrits();
		}
		initStatistiques();
		nettoyerPresents();
		deplacerRaccourcis();
		initPied();
		if ($('.post-1740')) { initSujet(); }
		initEtatsSujets();
		if ($('.forum-tete-1740')) { initListe(); }
		initJaugesCourroux();
		initRencontres1740();
		initComptoir1740();
		initAlmanach1740();
		initCarnetBarre1740();
		initChampAge1740();
		initVoirProfil();
		initProfilFenetre();
		initProgression();
		if ($('.lettres-tete-1740')) { initLettres(); initOngletsLettres(); }
		titresEcriture();
		if ($('.ames-1740')) { initRecensement(); }
		if ($('#text_editor_textarea')) { initEditeur(); }
		retirerTopicit();
		enteteProfil();
		initSurveilles();
		retirerDates();
		tetesSecondaires();
		initRecherche();
		initSondage();
		nettoyerEditions();
		initCodes();
		initSmileys();
		initBalisesEditeur();
		initMentions1740();
		initCopierCodes();
	}

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', demarrer); }
	else { demarrer(); }
})();