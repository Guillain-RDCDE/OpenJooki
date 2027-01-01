/* OpenJooki web UI — local management page for a Jooki v2.
   Talks to the Jooki only (MQTT over WebSocket on port 8000 + HTTP /upload).
   No tracker, no cloud, no external resource. */
(function () {
  'use strict';

  var CFG = window.OJ_CONFIG || {};
  var VERSION = '2.7.3';

  /* ------------------------------------------------------------------ i18n */
  // One table per language (fr, en, nl, de): the same keys in each, checked by the bench.
  var T = {};
  T.fr = {
    s_lights: 'Lumières', s_lights_set: 'Sapin de Noël et couleurs', s_lights_set_sub: 'Combien de temps, depuis le cœur, les couleurs des lumières',
    party_stop: 'Arrêter le sapin de Noël', party_always: 'Jusqu’à ce qu’on l’arrête', n_sec: function (n) { return n + ' s'; }, n_min: function (n) { return n + ' min'; },
    party_len: 'Durée', party_heart: 'Le cœur le lance et l’arrête', party_foot: 'Les enfants peuvent le lancer et l’arrêter eux-mêmes avec le cœur : dans Boutons du Jooki, active Deux appuis sur le cœur, ou choisis Sapin de Noël pour l’appui court. La nuit, il est atténué.',
    colours: 'Couleurs des lumières', col_ring: 'Anneau, quand rien ne joue', col_dots: 'Points des côtés, Wi-Fi connecté', col_token: 'Un jeton posé', col_start: 'Allumage', col_off: 'Extinction',
    col_usual: 'La couleur du Jooki', col_back: 'Habituelle', colours_foot: 'Les alertes gardent leurs couleurs : orange sans Wi-Fi, clignotements rouges ou jaunes.',
    heart_double: 'Deux appuis sur le cœur : sapin de Noël', heart_double_sub: 'Deux appuis rapides le lancent ou l’arrêtent, quoi que fasse l’appui court. L’appui court attend alors une demi-seconde',
    pl_volume: 'Volume de cette playlist', pl_volume_help: 'Pour une playlist plus forte ou plus faible que les autres.', plv_m20: 'Beaucoup moins fort', plv_m10: 'Moins fort', plv_0: 'Comme d’habitude', plv_p10: 'Plus fort', plv_p20: 'Beaucoup plus fort',
    pl_lights: 'Lumières pendant la lecture', pl_colour: 'Couleur', fx_none: 'Habituelles', fx_colour: 'Une couleur', fx_breathe: 'Respiration', fx_rainbow: 'Arc-en-ciel', fx_tree: 'Sapin de Noël',
    playlists: 'Playlists', tokens: 'Jetons', library: 'Bibliothèque', settings: 'Réglages',
    connecting: 'Connexion au Jooki…', connected: 'Connecté', offline: 'Hors ligne',
    offline_long: 'Le Jooki ne répond pas. Vérifie qu\'il est allumé et sur le même Wi-Fi. Nouvelle tentative automatique…',
    retry: 'Réessayer',
    new_playlist: 'Nouvelle playlist', create: 'Créer', cancel: 'Annuler', save: 'Enregistrer', close: 'Fermer',
    name: 'Nom', playlist_name_ph: 'Ex. : Comptines du soir',
    n_tracks: function (n) { return n + (n > 1 ? ' pistes' : ' piste'); },
    audiobook: 'Livre audio', audiobook_help: 'Reprend toujours là où on s\'était arrêté, sans lecture aléatoire.',
    no_token: 'Aucun jeton', choose_token: 'Choisir le personnage', token_for: 'Personnage qui lance cette playlist',
    token_help: 'Tous les jetons d\'un même personnage lancent cette playlist (par exemple tous les dragons noirs), sauf ceux qui ont la leur.',
    used_by: function (t) { return 'déjà sur « ' + t + ' »'; },
    token_moved: function (t) { return 'Ce personnage lançait « ' + t + ' ». Il lancera désormais cette playlist.'; },
    play: 'Lire', pause: 'Pause', next: 'Suivant', prev: 'Précédent',
    add_files: 'Ajouter des fichiers', from_library: 'Depuis la bibliothèque', web_radio: 'Radio web',
    delete_playlist: 'Supprimer la playlist',
    delete_playlist_q: function (t) { return 'Supprimer « ' + t + ' » ?'; },
    delete_playlist_text: 'La playlist est supprimée. Ses morceaux restent sur le Jooki (dans « Non utilisées »).',
    delete: 'Supprimer', rename: 'Renommer',
    empty_playlist: 'Cette playlist est vide.', empty_playlist_hint: 'Ajoute des fichiers depuis ton téléphone ou ton ordinateur, ou des morceaux déjà présents sur le Jooki.',
    drop_here: 'Glisse des fichiers audio ici', removed_from: 'Retiré de la playlist', undo: 'Annuler',
    playlist_missing: 'Cette playlist n\'existe plus.', back: 'Retour',
    no_playlists: 'Aucune playlist pour l\'instant.',
    unused_banner: function (n) { return n + (n > 1 ? ' morceaux ne sont' : ' morceau n\'est') + ' dans aucune playlist.'; },
    see: 'Voir',
    all: 'Tous', unused: 'Non utilisés', search: 'Rechercher', in_playlists: 'Dans : ', in_none: 'Dans aucune playlist',
    add_to: 'Ajouter à…', selected: function (n) { return n + (n > 1 ? ' sélectionnés' : ' sélectionné'); },
    select_all: 'Tout sélectionner', select_none: 'Tout désélectionner',
    delete_forever: 'Supprimer du Jooki',
    delete_forever_q: function (n) { return 'Supprimer définitivement ' + n + (n > 1 ? ' morceaux' : ' morceau') + ' ?'; },
    delete_forever_text: 'Les fichiers seront effacés du Jooki. Cette action est irréversible.',
    deleted: 'Supprimé', choose_playlist: 'Choisir une playlist', added: function (n) { return n + (n > 1 ? ' morceaux ajoutés' : ' morceau ajouté'); },
    already_in: 'déjà dedans', add: 'Ajouter', add_n: function (n) { return 'Ajouter ' + n; },
    library_empty: 'Aucun morceau sur le Jooki.', unused_empty: 'Tous les morceaux sont dans une playlist.',
    radio: 'Radio', radio_title: 'Ajouter une radio web', radio_name: 'Nom de la radio', radio_url: 'Adresse du flux (http:// ou https://)',
    radio_url_bad: 'L\'adresse doit commencer par http:// ou https://',
    tokens_intro: 'Chaque personnage lance une playlist, la même pour tous ses jetons. Si tu as plusieurs jetons d\'un même personnage, chacun peut aussi avoir la sienne.', tok_as_char: 'La même que son personnage', tok_this: 'Ce jeton lance', tok_mine: function (n) { return 'Lancée par ' + n + '. Tu peux changer cela dans Jetons.'; }, tok_apart: function (n) { return 'Pas pour ' + n + ' : playlist à part (voir Jetons).'; }, tk_figure: 'Personnages', tk_colour: 'Jetons de couleur', tk_own: 'Jetons plats et étiquettes',
    tokens_hint: 'Pose un jeton sur le Jooki pour le faire apparaître ici.',
    nfc_tag: 'Tag NFC', foreign_hint: 'Un autre objet NFC (un amiibo, un autocollant) apparaît aussi ici quand tu le poses : il lance sa playlist, mais le retirer ne met pas en pause, et deux de suite demandent souvent un vrai jeton Jooki entre les deux. Utilise le bouton pour la pause.',
    launches: 'Lance', none_dash: '— Aucune playlist —',
    token_n: function (n) { return 'Jeton ' + n; }, token_name_ph: 'Surnom (facultatif)', tag_name_ph: 'Nom de ce tag (pour t\'y retrouver)',
    tok_search_ph: 'Rechercher un jeton par son nom', tok_no_match: 'Aucun jeton ne porte ce nom.',
    photo_btn: 'Ma photo', photo_remove: 'Retirer l\'image', ed_title: 'La photo du jeton',
    ed_hint: 'Touche une zone pour l\'enlever (baguette magique). Glisse pour déplacer.', ed_bg: 'Enlever le fond',
    ed_tol: 'Tolérance', ed_rot: 'Rotation', ed_zoom: 'Zoom', ed_undo: 'Annuler le dernier', ed_reset: 'Tout remettre', ed_save: 'Enregistrer',
    ed_sending: 'Envoi de la photo…', photo_fail: 'La photo n\'a pas pu être enregistrée.', photo_bad: 'Ce fichier n\'est pas une image lisible.',
    pl_shared: function (pl, n) { return '« ' + pl + ' » est déjà lancée par ' + n + '. La partager, ou la déplacer ici ?'; }, pl_share: 'Partager', pl_move: 'Déplacer ici',
    on_jooki: 'Sur le Jooki',
    forget: 'Oublier', forget_q: 'Oublier ce jeton ?',
    forget_text: 'Il disparaît de la liste et réapparaîtra la prochaine fois qu\'il sera posé. S\'il a sa propre playlist, il la perd ; celle du personnage ne change pas.',
    saved: 'Enregistré', no_tokens: 'Aucun jeton connu pour l\'instant.',
    device_name: 'Nom', battery: 'Batterie', charging: 'en charge', plugged: 'branché',
    name_title: 'Nom du Jooki sur le réseau',
    name_help: function (f) { return 'Lettres minuscules, chiffres et tirets. La page s\'ouvrira à l\'adresse nom.local. Laisse vide pour revenir au nom d\'origine (' + f + ').'; },
    name_invalid: 'Lettres minuscules, chiffres et tirets seulement (32 au plus), sans tiret au début ni à la fin.',
    name_done: function (n) { return 'Le Jooki s\'appelle maintenant ' + n; },
    name_text: function (u) { return 'Sa page est désormais à l\'adresse ' + u + ' — l\'ancienne ne répond plus. Garde ce lien en favori. Spotify affichera le nouveau nom au prochain redémarrage.'; },
    name_open: 'Ouvrir la nouvelle adresse',
    wifi: 'Wi-Fi', ip: 'Adresse IP', storage: 'Stockage', version: 'Version',
    heart_shutdown_help: 'À l’arrêt : trois brefs clignotements rouges, sans son.',
    heart_press: 'Appui court sur le cœur', heart_press_sub: 'Tenu 2 secondes, il éteint toujours le Jooki', heart_press_sub5: 'Tenu 5 secondes, il éteint le Jooki', heart_none: 'Rien', heart_next: 'Morceau suivant', heart_pause: 'Pause / lecture', heart_party: 'Sapin de Noël (encore pour l’arrêter)',
    continue_token: 'Continuer la lecture quand un jeton est retiré', continue_token_sub: 'Pour les figurines et cartes Jooki',
    off_token: 'S’éteindre quand le jeton est retiré', off_token_sub: 'Si rien ne joue et qu’aucun jeton n’est remis à temps', off_token_both: 'Une fois la musique finie, si aucun jeton n’est remis à temps',
    knob_mode: 'La molette des morceaux', knob_mode_sub: 'Tournée jusqu\'au bout, ou tenue à mi-course', knob_song: 'Morceau suivant / précédent', knob_both: 'Morceaux, et mi-course : avancer', knob_restart: 'Tenue à gauche 3 s : retour au début', knob_restart_sub: 'Un petit coup reste le morceau précédent. Un livre audio oublie où il en était.', knob_restart_wind: 'Pas avec « Avancer / reculer » : tenir la molette fait avancer.', knob_wind: 'Avancer / reculer',
    toy_safe: 'Volume limité (mode enfant)', toy_safe_sub: 'Limite fixée en usine. Trop bas ? Coupe-le et choisis ton propre maximum.',shuffle: 'Aléatoire', repeat: 'Répéter', repeat_one: 'Répéter ce morceau', pl_settings: function (v) { return 'Comme dans les Réglages (' + v + ')'; }, rep_all: 'Tous les morceaux', rep_one: 'Ce morceau', modes_sub: 'Pour les playlists sans choix à elles', back15: 'Reculer de 15 secondes', fwd15: 'Avancer de 15 secondes',
    volume_test: 'Tester',
    volume_testing: 'Test en cours…',
    volume_test_help: 'Un son court sur le Jooki. Les autres limites de volume actives restent appliquées.',
    volume_test_kids_off: 'Active le mode enfant pour tester.',
    volume_test_level: function (p) { return 'Test à ' + p + ' %'; },
    volume_test_busy: 'Veuillez attendre que la lecture soit prête.',
    volume_test_muted: 'Réactivez d’abord le son du Jooki.',
    volume_test_failed: 'Le son de test n’a pas pu être joué. Veuillez réessayer.',
    volume_test_unavailable: 'Ce test de volume est indisponible pour le moment.',
    max_volume: 'Volume maximal', max_volume_help: 'Ta limite à toi, haut-parleur et casque : la molette ne dépassera pas ce niveau. 100 % = pas de limite.', toy_safe_maxvol: 'Volume maximal en mode enfant', toy_safe_maxvol_help: 'Remplace la limite d’usine fixe. Même échelle globale que le mode nuit ; la plus petite limite s’applique. Le volume demandé reste mémorisé.',
    random_start: 'Commencer par un morceau au hasard', random_start_help: 'Pour les playlists musicales sur le Jooki, y compris Spotify. Les livres audio gardent leur position.',
    lights_off: 'Éteindre toutes les lumières en permanence',
    night_lights_off: 'Éteindre toutes les lumières la nuit', night_lights_off_help: 'Éteints pendant les heures définies, rallumés ensuite.',
    night_dim_help: 'Le réglage est conservé et reprend quand les lumières s’allument.',
    language: 'Langue', power_off: 'Éteindre le Jooki', power_off_q: 'Éteindre le Jooki ?',
    power_off_text: 'Il faudra appuyer sur son bouton pour le rallumer.', power_off_done: 'Le Jooki s\'éteint…',
    air_title: 'Mode avion',
    air_help: 'Coupe le Wi-Fi et le Bluetooth du Jooki pour un temps donné. Les jetons et la musique marchent comme d\'habitude. Pendant ce temps, cette page ne peut plus le joindre.',
    air_h: function (n) { return n + ' h'; },
    air_morning: function (h) { return 'Jusqu\'au matin (' + h + ')'; }, air_boot: 'Jusqu\'à ce qu\'on l\'éteigne et le rallume',
    air_btn: 'Couper le Wi-Fi et le Bluetooth', air_q: 'Passer le Jooki en mode avion ?',
    air_text: function (w) { return 'Le Wi-Fi et le Bluetooth se rallumeront ' + w + '. Et dans tous les cas, éteindre puis rallumer le Jooki remet le Wi-Fi. En attendant, cette page ne peut plus joindre le Jooki ; les jetons et la musique continuent.'; },
    air_at: function (h) { return 'à ' + h; }, air_next_start: 'au prochain allumage',
    air_sent: 'Le Jooki passe en mode avion…',
    air_offline: function (w) { return 'Le Jooki est en mode avion : le Wi-Fi reviendra ' + w + '. Les jetons et la musique marchent. Pour le retrouver plus tôt, éteins le Jooki puis rallume-le.'; },
    air_back: 'Le Jooki est de retour sur le Wi-Fi.',
    bt_help: 'Allumez l\'enceinte ou le casque et mettez-le en mode appairage (en général : garder le bouton Bluetooth appuyé jusqu\'à ce que le voyant clignote vite). Puis cherchez.',
    bt_search: 'Chercher', bt_searching: 'Recherche… (15 secondes)', bt_connect: 'Connecter', bt_connecting: 'Connexion…',
    bt_none: 'Rien trouvé. Vérifiez que l\'enceinte clignote en mode appairage, puis cherchez encore.',
    bt_failed: 'La connexion n\'a pas marché. Remettez l\'enceinte en mode appairage et réessayez.',
    bt_on: function (n) { return 'Le son sort de : ' + n; },
    bt_on_help: 'Si l\'enceinte s\'éteint, le son revient sur le Jooki. Quand vous la rallumez, le Jooki s\'y reconnecte tout seul.',
    bt_off_btn: 'Ne plus utiliser cette enceinte', bt_off_q: 'Ne plus utiliser cette enceinte ?',
    bt_off_text: 'Le son reviendra sur le Jooki et il ne s\'y reconnectera plus tout seul.',
    bt_air: 'Le Bluetooth est coupé pendant le mode avion.', bt_unnamed: 'Appareil sans nom',
    bt_known: 'Déjà utilisée : allumez-la simplement, pas besoin du mode appairage',
    nothing_playing: 'Rien en lecture', nothing_hint: 'Pose un jeton ou choisis une playlist',
    sp_save: 'Enregistrer cette playlist', sp_save_title: 'Enregistrer cette musique Spotify',
    sp_save_help: 'Le Jooki en fait une playlist. Avec un personnage, il suffit de le poser pour la relancer, même sans le téléphone. Avec « Aucun jeton », tu la lances depuis cette page. Le compte Spotify doit rester connecté au Jooki.',
    sp_pick_char: 'Choisis un personnage, ou « Aucun jeton »', sp_saving: 'Spotify enregistre…',
    sp_saved_none: function (n) { return 'C\'est fait : « ' + n + ' » est dans tes playlists'; },
    sp_saved: function (c, n) { return 'C\'est fait : ' + c + ' lance « ' + n + ' »'; },
    sp_timeout: 'Spotify n\'a pas répondu. Relance la musique dans l\'appli Spotify et réessaie.',
    err_sp_not_playing: 'Lance d\'abord la musique sur le Jooki depuis l\'appli Spotify.',
    sp_resume: 'Reprendre où on s’est arrêté', sp_resume_help: 'Le personnage reposé, la playlist reprend là où elle s’est arrêtée, quelques secondes avant, même après un autre personnage ou un redémarrage. Désactivé : elle repart du début à chaque fois.', sp_playlist: 'Playlist Spotify', sp_playlist_help: 'Cette playlist se joue depuis Spotify : on ne peut pas y ajouter de fichiers. Pour changer la musique, fais-la jouer dans Spotify et remets-la sur le personnage.',
    s_sp: 'Spotify', sp_set: 'Configuré', sp_unset: 'Pas configuré', sp_guest_v: 'Autre compte',
    sp_own_t: 'Spotify est configuré', sp_own: 'Les jetons jouent sur le compte du Jooki, même après un redémarrage.',
    sp_guest_t: 'Un autre compte joue', sp_guest: 'En ce moment, le Jooki joue pour un autre compte Spotify. À son prochain redémarrage, il revient à son propre compte, et les jetons jouent sur celui-là.',
    sp_none_t: 'Pas encore de compte Spotify', sp_none: 'Dans l’appli Spotify, choisis le Jooki dans la liste des appareils : ce compte devient celui du Jooki, même après un redémarrage.',
    sp_acc_own: 'Compte du Jooki', sp_acc_now: 'Joue en ce moment', sp_acc_help: 'C’est le nom d’utilisateur que l’appli Spotify affiche dans Paramètres → Compte.',
    sp_change: 'Changer le compte du Jooki', sp_change_q: 'Changer de compte Spotify ?',
    sp_change_text: 'Le Jooki oublie son compte Spotify. Ensuite, dans l’appli Spotify, choisis le Jooki depuis le compte voulu : il devient celui du Jooki, même après un redémarrage.',
    sp_change_btn: 'Oublier le compte', sp_change_done: 'C’est fait. Choisis maintenant le Jooki dans l’appli Spotify.',
    sp_why: 'Spotify ne retient que le premier compte qui configure le Jooki. Un autre compte peut jouer dessus, mais seulement jusqu’au prochain redémarrage.',
    s_wd: 'Serveur de musique', wd_root: 'Musique',
    wd_intro: 'Connecte un serveur WebDAV (Nextcloud, ownCloud, Synology…) : le Jooki y lit tes morceaux tout seul, sans passer par le téléphone.',
    wd_url: 'Adresse du serveur', wd_user: 'Identifiant', wd_pass: 'Mot de passe',
    wd_pass_help: 'Le mot de passe n’est enregistré que sur le Jooki, dans un fichier que lui seul peut lire. Il ne quitte jamais la maison et n’apparaît nulle part dans l’appli.',
    wd_connect: 'Connecter', wd_connecting: 'Connexion au serveur…',
    wd_bad: 'Remplis l’adresse (https://…), l’identifiant et le mot de passe.',
    wd_connected: 'Serveur connecté', wd_up: 'Dossier parent', wd_loading: 'Lecture du dossier…',
    wd_timeout: 'Le serveur n’a pas répondu. Vérifie l’adresse et le réseau, puis réessaie.',
    wd_unreachable: 'Serveur injoignable ou identifiants refusés. Vérifie l’adresse et le mot de passe.',
    wd_empty: 'Aucun morceau ni dossier ici.',
    wd_add: function (n) { return 'Ajouter ' + n + (n > 1 ? ' morceaux' : ' morceau') + ' à une playlist'; },
    wd_add_lib: function (n) { return 'Ajouter ' + n + (n > 1 ? ' morceaux' : ' morceau') + ' à la bibliothèque'; },
    wd_added_lib: function (n) { return n ? n + (n > 1 ? ' morceaux ajoutés' : ' morceau ajouté') + ' à la bibliothèque.' : 'Déjà dans la bibliothèque.'; },
    wd_adding: 'Ajout en cours…',
    wd_added: function (n) { return n + (n > 1 ? ' morceaux ajoutés' : ' morceau ajouté') + ' à une nouvelle playlist.'; },
    wd_add_err: 'Impossible d’ajouter ce dossier. Réessaie.',
    wd_new: 'Ajouter un autre serveur',
    wd_disc: 'Déconnecter le serveur', wd_disc_q: 'Déconnecter le serveur ?',
    wd_disc_text: 'Le Jooki oublie l’adresse et le mot de passe. Les playlists déjà créées restent, mais leurs morceaux ne pourront plus être lus tant que le serveur n’est pas reconnecté.',
    wd_why: 'Le Jooki garde l’adresse et le mot de passe pour lui, et va chercher chaque morceau directement sur ton serveur quand il le joue.',
    live: 'En direct', volume: 'Volume',
    uploading: 'Envoi', processing: 'Analyse sur le Jooki…', done: 'Ajouté', queued: 'En attente',
    up_too_small: 'Fichier vide ou trop petit', up_no_space: 'Plus assez de place sur le Jooki',
    up_net: 'Échec de l\'envoi (connexion perdue ?)', up_type: 'Ce fichier n\'est pas un format audio reconnu', up_unreadable: 'Fichier illisible. Sur Google Drive ? Téléchargez-le d\'abord sur le téléphone',
    up_fail: 'Le Jooki n\'a pas pu ajouter ce fichier', up_timeout: 'Pas de réponse du Jooki',
    uploads_running: 'Des envois sont en cours. Quitter la page les interrompra.',
    clear_done: 'Masquer les envois terminés',
    up_retrying: function (n, m) { return 'Connexion perdue, nouvel essai (' + n + '/' + m + ')…'; }, up_retry: 'Réessayer',
    wifi_good: 'Signal bon', wifi_fair: 'Signal moyen', wifi_weak: 'Signal faible',
    wifi_advice: 'Rapprochez le Jooki d\'une borne Wi-Fi. La musique marche sans Wi-Fi : seuls cette page et les envois en ont besoin.',
    wifi_bt: 'Déménagement, nouvelle box, nouveau mot de passe ? Reconnectez-le par Bluetooth depuis un téléphone Android ou un ordinateur : ',
    wifi_bt_name: function (n) { return 'Dans la liste, il s\'appelle ' + n + '.'; },
    err_readonly: 'Action impossible sur les morceaux non utilisés.',
    err_internal: 'Le Jooki a rencontré une erreur. Réessaie.',
    err_empty_title: 'Le nom ne peut pas être vide.',
    err_radio: 'Adresse de radio invalide.',
    err_gone: 'Cet élément n\'existe plus.',
    err_generic: 'Le Jooki a refusé l\'action.',
    err_unknown_char: 'Personnage inconnu.',
    files_hint: 'MP3, M4A, OGG, FLAC, WAV…',
    open_player: 'Ouvrir le lecteur',
    web_page: 'page', upd_check: 'Rechercher une mise à jour', upd_checking: 'Recherche…',
    upd_uptodate: 'Ton Jooki est à jour.', upd_offline: 'Impossible de joindre GitHub (le Jooki a-t-il Internet ?).',
    upd_available: function (v) { return 'Nouvelle version ' + v + ' disponible'; }, upd_now: 'Mettre à jour maintenant',
    upd_q: function (v) { return 'Mettre à jour vers OpenJooki ' + v + ' ?'; },
    upd_text: 'Le Jooki télécharge la nouvelle version et redémarre tout seul : compte 10 à 20 minutes. Garde-le branché. Ta musique et tes jetons sont conservés, et il revient tout seul à l\'ancienne version si quelque chose se passe mal.',
    upd_running: 'Mise à jour en cours…', upd_keep: 'Garde le Jooki branché. Cette page se reconnecte toute seule.',
    upd_stuck: 'Rien ne bouge depuis un moment ? Le Jooki se déconnecte puis se reconnecte pendant la mise à jour, et le téléphone peut perdre le fil. Tu peux actualiser la page : ça n\'arrête rien.',
    upd_reload: 'Actualiser la page', upd_wait: 'Le Jooki redémarre encore. Réessaie dans une minute.',
    upd_rebooting: 'Le Jooki redémarre sur la nouvelle version…', upd_done: function (v) { return 'Jooki mis à jour : OpenJooki ' + v; },
    upd_failed: 'La mise à jour n\'a pas pu se faire. Ton Jooki n\'a pas changé.', upd_banner: function (v) { return 'Mise à jour ' + v + ' disponible'; },
    upd_see: 'Voir',
    upd_steps: ['Recherche de la nouvelle version', 'Téléchargement', 'Vérification du téléchargement', 'Installation (ne débranche pas le Jooki)', 'Vérification de l\'installation', 'Redémarrage sur la nouvelle version'],
    sleep_timer: 'Minuterie', sleep_off: 'Arrêt',
    sleep_min: function (n) { return n + ' min'; }, sleep_track: 'Fin du chapitre', sleep_song: 'Fin du morceau',
    sleep_left: function (s) { return 'Arrêt dans ' + s; }, sleep_at_end: 'Arrêt à la fin de ce morceau',
    sleep_auto: 'automatique (mode nuit)', sleep_cancel: 'Annuler la minuterie',
    night_mode: 'Mode nuit', night_help: 'Pendant ces heures, chaque écoute s\'arrête toute seule, le volume est limité et les lumières sont tamisées.',
    night_from: 'De', night_to: 'À', night_timer: 'Minuterie automatique', night_timer_none: 'Aucune',
    night_maxvol: 'Volume maximum', night_nolimit: 'pas de limite', night_dim: 'Lumières tamisées',
    night_now: 'Mode nuit en ce moment', night_next: function (h) { return 'Commence à ' + h; },
    night_clock: 'L\'heure du Jooki vient d\'Internet (heure d\'été comprise).',
    resume_at: function (c, s) { return 'Reprendra au chapitre ' + c + (s ? ' · ' + s : ''); },
    resume_restart: 'Recommencer au début', resume_done: 'Reprendra au chapitre 1',
    order_btn: 'Changer l’ordre', order_help: 'Tenez la poignée et montez ou descendez une playlist.', order_done: 'Terminé', order_az: 'Revenir de A à Z',
    sort: 'Trier', sort_title: 'Ranger la playlist', sorted: 'Pistes remises dans l\'ordre',
    sort_by_name: 'Nom de fichier (1, 2, 3…)', sort_by_title: 'Titre', sort_by_artist: 'Artiste', sort_by_album: 'Album', sort_by_duration: 'Durée',
    sort_again: 'Un second appui sur le même critère inverse l\'ordre.', sort_preview: 'Aperçu du nouvel ordre',
    sort_apply: 'Fixer cet ordre', sort_same: 'La playlist est déjà dans cet ordre',
    my_jooki: 'Mon Jooki', bytes: ['o', 'Ko', 'Mo', 'Go'],
    n_tokens: function (n) { return n + ' jeton' + (n > 1 ? 's' : ''); },
    ssh_label: 'Accès de maintenance (SSH)', ssh_help: 'Pour les bricoleurs. S\'éteint tout seul au bout d\'une heure.',
    ssh_key_l: 'Clé publique SSH', ssh_key_help: 'Colle ta clé publique (une ligne qui commence par ssh-ed25519 ou ssh-rsa). Le Jooki la garde, même après une mise à jour.',
    ssh_key_add: 'Ajouter la clé', ssh_key_clear: 'Oublier les clés', ssh_key_added: 'Clé ajoutée',
    ssh_keys_n: function (n) { return n ? (n + (n > 1 ? ' clés enregistrées' : ' clé enregistrée')) : 'Aucune clé enregistrée'; },
    err_ssh_key: 'Ce n\'est pas une clé publique SSH (une ligne ssh-ed25519… ou ssh-rsa…).', err_ssh_closed: 'Ouvre d\'abord l\'accès de maintenance.',
    mqtt_label: 'Domotique (MQTT sur le réseau)', mqtt_help: 'Pour Home Assistant. Désactivée par défaut.',
    mqtt_host_l: 'Hôte', mqtt_port_l: 'Port', mqtt_user_l: 'Utilisateur', mqtt_pass_l: 'Mot de passe',
    parent_label: 'Code parent', parent_help: 'Un code à 4 chiffres empêche enfants et invités de changer les réglages (supprimer une playlist, le Wi-Fi, lancer une mise à jour).',
    parent_change: 'Changer le code',
    parent_prompt: 'Entre le code parent', parent_new: 'Code à 4 chiffres', parent_cur: 'Code actuel', parent_bad: 'Code incorrect',
    parent_remember: 'Se souvenir du code sur ce téléphone ou cet ordinateur', parent_needed: 'Rien n’a été changé : il faut le code parent',
    parent_remembered: 'Ce téléphone ou cet ordinateur retient le code', parent_forget: 'Ici, le code n’est jamais demandé. Touche pour l’oublier.', parent_forgotten: 'Oublié ici : le code sera demandé à nouveau',
    parent_reset: 'Code oublié ? Sur le Jooki, baisse le volume à fond, puis tiens la molette de piste à gauche (◀) pendant 10 secondes.',
    flat_tok: 'Jeton plat', thanks_tok: 'Jeton Merci',
    own_hint: 'Ce jeton est un personnage à lui tout seul : donne-lui un nom, une image et sa playlist.',
    make_token: 'En faire un vrai jeton Jooki', make_token_tip: 'Le retirer mettra alors en pause, et il marchera deux fois de suite. Depuis un téléphone Android, ou avec une appli NFC.',
    flat_shared_hint: 'Les jetons plats qui n\'ont pas encore leur propre playlist lancent celle-ci.',
    lib_pick: 'Choisir une image', lib_search_ph: 'Chercher : chat, fusée, dodo…', lib_loading: 'Chargement des images…',
    lib_fail: 'Les images n\'ont pas pu être chargées. Réessaie.', lib_none: function (q) { return 'Aucune image pour « ' + q + ' ».'; },
    lib_n: function (n) { return n + (n > 1 ? ' images' : ' image'); }, lib_set: function (n) { return 'Image choisie : ' + n; },
    s_sound: 'Volume et casque', s_play: 'Lecture', s_buttons: 'Boutons du Jooki', s_links: 'Connexions', s_listen: 'Écoute', s_bt: 'Enceinte ou casque', hp_wired: 'Casque détecté', hp_wired_sub: 'Avec un adaptateur USB-C vers jack sans puce', hp_force: 'Son vers le casque', hp_force_sub: 'Le Jooki ne voit pas le casque pendant qu’il charge. Activé, il ne charge plus.', hp_yes: 'Oui', hp_no: 'Non', hp_boost: 'Casque plus fort', hp_boost_sub: 'Baissez le volume avant de mettre le casque', hp_boost_kids: 'Marche seulement sans le volume limité (mode enfant)', s_upnp: 'Jouer depuis d\'autres applis', s_upnp_sub: 'UPnP / DLNA, sur le Wi-Fi de la maison : BubbleUPnP, mconnect, un serveur de musique', s_none: 'Aucun', s_night_trip: 'Coucher et voyage',
    s_general: 'Général', s_advanced: 'Avancé', s_on: 'Activé', s_off: 'Désactivé',
    s_uptodate: 'À jour', s_avail: function (v) { return v + ' dispo'; }, s_storage_free: 'libres', s_open: 'Ouvert', s_closed: 'Fermé',
    s_home: 'Domotique', s_home_sub: 'Home Assistant', s_addr: 'Autres adresses', s_addr_sub: 'Noms de votre propre DNS', addr_help: 'Pour ouvrir cette page avec un nom de votre propre DNS, un par ligne. Les noms en .local, .lan, .home ou .internal marchent toujours.', addr_bad: 'Jusqu\'à 5 noms, comme jooki.example.com', s_maint: 'Accès de maintenance', s_maint_sub: 'SSH, pour les bricoleurs',
    s_chip: 'Wi-Fi à plusieurs bornes', s_chip_sub: 'Une nouvelle version de la puce Wi-Fi, à l’essai',
    chip_intro: 'Plusieurs bornes Wi-Fi du même nom à la maison (un réseau maillé, des répéteurs) ? Le Jooki a tendance à rester sur la plus lointaine. La nouvelle version de sa puce Wi-Fi passe toute seule sur la plus proche.',
    chip_safe: 'C’est un essai, environ 15 minutes. Si la puce ou le Wi-Fi ne va pas, le Jooki remet tout seul la version d’origine. Laisse-le sur son chargeur et sur le Wi-Fi pendant ce temps : il redémarre tout seul, une ou deux fois.',
    chip_orig: 'Version d’origine', chip_trying: 'Essai de la nouvelle version…', chip_new: 'Nouvelle version en service', chip_going_back: 'Retour à la version d’origine…',
    chip_failed: 'La version d’origine n’a pas pu être remise. Écris-nous sur GitHub, on t’aide.', chip_damaged: 'Un fichier était abîmé : rien n’a été changé.',
    chip_dl: 'Téléchargement…', chip_check: 'Vérification que tout est prêt…', chip_restart: 'Le Jooki redémarre. Laisse-le allumé : cette page revient toute seule dans quelques minutes.',
    chip_refused: 'Pas maintenant, rien n’a été changé :', chip_unavailable: 'Ce Jooki ne peut pas le faire.',
    chip_try: 'Essayer la nouvelle version', chip_try_sure: 'Oui, essayer', chip_back: 'Revenir à la version d’origine',
    chip_newer: 'Une version plus récente est prête : tu peux l’essayer de la même façon',
    disc_add: 'Ajouter des disques', disc_drop: 'Glisse ici les dossiers de tes disques : chaque dossier devient une playlist',
    disc_hint: function (k) { return 'Les FLAC, WAV et M4A sont convertis en MP3 ' + k + ' kbps sur ton ordinateur, avant l\'envoi.'; },
    converting: function (k) { return 'Conversion en MP3 ' + k + ' kbps'; }, queued_conv: function (k) { return 'En attente (sera converti en MP3 ' + k + ' kbps)'; },
    up_too_long: 'Trop long à convertir (plus d\'une heure) : coupe-le en chapitres, ou fais-en d\'abord un MP3', up_conv_fail: 'Ce navigateur n\'a pas pu lire ce fichier (essaie Chrome ou Firefox sur un ordinateur)',
    disc_progress: function (d, n) { return d + ' / ' + n + (n > 1 ? ' pistes' : ' piste'); },
    disc_errors: function (n) { return n + (n > 1 ? ' pistes n\'ont pas pu être envoyées' : ' piste n\'a pas pu être envoyée'); },
    disc_created: function (n) { return 'Playlist créée : ' + n; },
    story_rec: 'Enregistrer une histoire', story_default: 'Mon histoire', story_got: function (n) { return 'Histoire reçue : ' + n; },
    story_open: 'Ouvrir une histoire', story_open_sub: 'Une histoire reçue en fichier', story_file_bad: 'Ce fichier n\'est pas une histoire de Jookistory',
    story_token_t: 'Quel jeton lance cette histoire ?', story_token_help: 'Pose-le sur le Jooki maintenant, ou choisis-le ci-dessous.',
    token_live: 'J\'attends un jeton sur le Jooki…', token_seen: function (n) { return 'Jeton vu : ' + n; }, later: 'Plus tard',
    cover_set: function (n) { return 'La couverture est maintenant l\'image de ' + n; },
    labels_btn: 'Imprimer les étiquettes', labels_t: 'Étiquettes pour les livres', labels_size: 'Taille', print: 'Imprimer',
    labels_help: 'Une étiquette par jeton. Imprime, découpe, colle chacune sur son livre, par-dessus l\'autocollant NFC. Puis essaie : pose le livre fermé sur le Jooki.',
    labels_none: 'Pas encore de jeton à toi. Pose d\'abord un jeton plat ou un autocollant NFC sur le Jooki.',
    story_book:'Une histoire : cette playlist passe en livre audio',
    s_mp3: 'Qualité des MP3', s_mp3_sub: 'Pour les FLAC, WAV et M4A envoyés', s_mp3_192: '192 kbps — le plus léger', s_mp3_256: '256 kbps — recommandé', s_mp3_320: '320 kbps — le plus fin',
    s_mp3_foot: 'Les FLAC, WAV et M4A envoyés au Jooki sont convertis en MP3 sur ton ordinateur ou ton téléphone : un disque prend trois fois moins de place. 256 kbps suffit largement pour l\'enceinte du Jooki et un casque Bluetooth. Ce choix ne vaut que pour cet appareil.',
    s_theme: 'Apparence', s_theme_auto: 'Automatique', s_theme_light: 'Clair', s_theme_dark: 'Sombre',
    s_theme_foot: 'Automatique : comme le téléphone. Ce choix ne vaut que pour ce téléphone.',
    s_party: 'Sapin de Noël', s_party_sub: function (l) { return 'Toutes les couleurs des lumières · ' + l; }, s_party_done: 'Regarde ton Jooki !',
    s_wifi_net: 'Réseau', s_wifi_signal: 'Signal', s_wifi_drops: 'Coupures depuis le démarrage', s_wifi_page: 'Adresse de la page',
    s_wifi_change: 'Changer de réseau', s_air_for: 'Pendant combien de temps ?', s_lang_foot: 'La langue de cette page sur ce téléphone.',
    s_connect_info: 'Pour te connecter', s_night_hours: 'Horaires', s_night_during: 'Pendant la nuit', s_update: 'Mise à jour',
    colon: ' : '
  };
  T.en = {
    s_lights: 'Lights', s_lights_set: 'Christmas tree and colours', s_lights_set_sub: 'How long it lasts, from the heart, the colours of the lights',
    party_stop: 'Stop the Christmas tree', party_always: 'Until stopped', n_sec: function (n) { return n + ' s'; }, n_min: function (n) { return n + ' min'; },
    party_len: 'How long', party_heart: 'The heart starts and stops it', party_foot: 'Children can start and stop it themselves with the heart: in Jooki buttons, turn on Two presses on the heart, or choose Christmas tree for the short press. At night it is dimmed.',
    colours: 'Colours of the lights', col_ring: 'Ring, when nothing plays', col_dots: 'Side dots, Wi-Fi connected', col_token: 'A token put on', col_start: 'Switching on', col_off: 'Switching off',
    col_usual: "The Jooki's own colour", col_back: 'Usual', colours_foot: 'Warnings keep their colours: orange without Wi-Fi, red or yellow blinks.',
    heart_double: 'Two presses on the heart: Christmas tree', heart_double_sub: 'Two quick presses start or stop it, whatever the short press does. The short press then waits half a second',
    pl_volume: 'Volume of this playlist', pl_volume_help: 'For a playlist louder or quieter than the others.', plv_m20: 'Much quieter', plv_m10: 'Quieter', plv_0: 'As usual', plv_p10: 'Louder', plv_p20: 'Much louder',
    pl_lights: 'Lights while it plays', pl_colour: 'Colour', fx_none: 'Usual', fx_colour: 'One colour', fx_breathe: 'Breathing', fx_rainbow: 'Rainbow', fx_tree: 'Christmas tree',
    playlists: 'Playlists', tokens: 'Tokens', library: 'Library', settings: 'Settings',
    connecting: 'Connecting to the Jooki…', connected: 'Connected', offline: 'Offline',
    offline_long: 'The Jooki is not answering. Check it is on and on the same Wi-Fi. Retrying automatically…',
    retry: 'Retry',
    new_playlist: 'New playlist', create: 'Create', cancel: 'Cancel', save: 'Save', close: 'Close',
    name: 'Name', playlist_name_ph: 'E.g. Bedtime songs',
    n_tracks: function (n) { return n + (n === 1 ? ' track' : ' tracks'); },
    audiobook: 'Audiobook', audiobook_help: 'Always resumes where it stopped, never shuffled.',
    no_token: 'No token', choose_token: 'Choose the character', token_for: 'Character that starts this playlist',
    token_help: 'Every token of the same character starts this playlist (e.g. all black dragons), except those with a playlist of their own.',
    used_by: function (t) { return 'on “' + t + '”'; },
    token_moved: function (t) { return 'This character used to start “' + t + '”. It will now start this playlist.'; },
    play: 'Play', pause: 'Pause', next: 'Next', prev: 'Previous',
    add_files: 'Add files', from_library: 'From the library', web_radio: 'Web radio',
    delete_playlist: 'Delete playlist',
    delete_playlist_q: function (t) { return 'Delete “' + t + '”?'; },
    delete_playlist_text: 'The playlist is deleted. Its tracks stay on the Jooki (under “Unused”).',
    delete: 'Delete', rename: 'Rename',
    empty_playlist: 'This playlist is empty.', empty_playlist_hint: 'Add files from your phone or computer, or tracks already on the Jooki.',
    drop_here: 'Drop audio files here', removed_from: 'Removed from the playlist', undo: 'Undo',
    playlist_missing: 'This playlist no longer exists.', back: 'Back',
    no_playlists: 'No playlist yet.',
    unused_banner: function (n) { return n + (n === 1 ? ' track is' : ' tracks are') + ' in no playlist.'; },
    see: 'Show',
    all: 'All', unused: 'Unused', search: 'Search', in_playlists: 'In: ', in_none: 'In no playlist',
    add_to: 'Add to…', selected: function (n) { return n + ' selected'; },
    select_all: 'Select all', select_none: 'Deselect all',
    delete_forever: 'Delete from Jooki',
    delete_forever_q: function (n) { return 'Permanently delete ' + n + (n === 1 ? ' track' : ' tracks') + '?'; },
    delete_forever_text: 'The files will be erased from the Jooki. This cannot be undone.',
    deleted: 'Deleted', choose_playlist: 'Choose a playlist', added: function (n) { return n + (n === 1 ? ' track added' : ' tracks added'); },
    already_in: 'already in', add: 'Add', add_n: function (n) { return 'Add ' + n; },
    library_empty: 'No track on the Jooki.', unused_empty: 'Every track is in a playlist.',
    radio: 'Radio', radio_title: 'Add a web radio', radio_name: 'Radio name', radio_url: 'Stream address (http:// or https://)',
    radio_url_bad: 'The address must start with http:// or https://',
    tokens_intro: 'Each character starts one playlist, the same for all its tokens. If you have several tokens of one character, each can also have its own.', tok_as_char: 'The same as its character', tok_this: 'This token starts', tok_mine: function (n) { return 'Started by ' + n + '. You can change that under Tokens.'; }, tok_apart: function (n) { return 'Not for ' + n + ', with a playlist of their own (see Tokens).'; }, tk_figure: 'Characters', tk_colour: 'Coloured tokens', tk_own: 'Flat tokens and tags',
    tokens_hint: 'Put a token on the Jooki to see it here.',
    nfc_tag: 'NFC tag', foreign_hint: 'Another NFC object (an amiibo, a sticker) also shows up here when you put it on: it starts its playlist, but taking it off does not pause, and two of them in a row often need a real Jooki token in between. Use the button to pause.',
    launches: 'Starts', none_dash: '— No playlist —',
    token_n: function (n) { return 'Token ' + n; }, token_name_ph: 'Nickname (optional)', tag_name_ph: 'Name this tag (to tell them apart)',
    tok_search_ph: 'Search a token by name', tok_no_match: 'No token has that name.',
    photo_btn: 'My photo', photo_remove: 'Remove the picture', ed_title: 'The token\'s photo',
    ed_hint: 'Tap a zone to remove it (magic wand). Drag to move.', ed_bg: 'Remove the background',
    ed_tol: 'Tolerance', ed_rot: 'Rotation', ed_zoom: 'Zoom', ed_undo: 'Undo last', ed_reset: 'Start over', ed_save: 'Save',
    ed_sending: 'Sending the photo…', photo_fail: 'The photo could not be saved.', photo_bad: 'This file is not a readable image.',
    pl_shared: function (pl, n) { return '“' + pl + '” is already started by ' + n + '. Share it, or move it here?'; }, pl_share: 'Share', pl_move: 'Move here',
    on_jooki: 'On the Jooki',
    forget: 'Forget', forget_q: 'Forget this token?',
    forget_text: 'It leaves the list and comes back next time it is used. If it has a playlist of its own, it loses it; the character\'s does not change.',
    saved: 'Saved', no_tokens: 'No known token yet.',
    device_name: 'Name', battery: 'Battery', charging: 'charging', plugged: 'plugged in',
    name_title: 'Jooki name on the network',
    name_help: function (f) { return 'Lower-case letters, digits and hyphens. The page will open at name.local. Leave empty to go back to the original name (' + f + ').'; },
    name_invalid: 'Lower-case letters, digits and hyphens only (32 at most), no hyphen at the start or the end.',
    name_done: function (n) { return 'The Jooki is now called ' + n; },
    name_text: function (u) { return 'Its page is now at ' + u + ' — the old address no longer answers. Bookmark this link. Spotify will show the new name after the next restart.'; },
    name_open: 'Open the new address',
    wifi: 'Wi-Fi', ip: 'IP address', storage: 'Storage', version: 'Version',
    heart_shutdown_help: 'Power off: three short red flashes, no sound.',
    heart_press: 'Short press on the heart', heart_press_sub: 'Held 2 seconds, it still switches the Jooki off', heart_press_sub5: 'Held 5 seconds, it switches the Jooki off', heart_none: 'Nothing', heart_next: 'Next song', heart_pause: 'Pause / play', heart_party: 'Christmas tree (press again to stop)',
    continue_token: 'Keep playing when a token is removed', continue_token_sub: 'Applies to Jooki figures and cards',
    off_token: 'Switch off when the token is removed', off_token_sub: 'If nothing plays and no token is put back in time', off_token_both: 'Once the music ends, if no token is put back in time',
    knob_mode: 'The track knob', knob_mode_sub: 'Turned all the way, or held halfway', knob_song: 'Next / previous song', knob_both: 'Songs, and halfway winds', knob_restart: 'Held left 3 s: back to the start', knob_restart_sub: 'Short turns stay next and previous. An audiobook forgets its place.', knob_restart_wind: 'Not with “Wind the song”: holding the knob winds.', knob_wind: 'Wind the song',
    toy_safe: 'Limited volume (kids mode)', toy_safe_sub: 'Fixed by the factory. Too quiet? Turn it off and choose your own maximum.',shuffle: 'Shuffle', repeat: 'Repeat', repeat_one: 'Repeat this one', pl_settings: function (v) { return 'As in Settings (' + v + ')'; }, rep_all: 'All songs', rep_one: 'This song', modes_sub: 'For playlists without a choice of their own', back15: 'Back 15 seconds', fwd15: 'Forward 15 seconds',
    volume_test: 'Test',
    volume_testing: 'Testing…',
    volume_test_help: 'A short tone on the Jooki. Other active volume limits still apply.',
    volume_test_kids_off: 'Turn kids mode on to try it.',
    volume_test_level: function (p) { return 'Testing at ' + p + ' %'; },
    volume_test_busy: 'Please wait until playback is ready.',
    volume_test_muted: 'Unmute the Jooki first.',
    volume_test_failed: 'The test tone could not play. Please try again.',
    volume_test_unavailable: 'This volume test is currently unavailable.',
    max_volume: 'Maximum volume', max_volume_help: 'Your own limit, speaker and headphones: the knob won’t go above it. 100 % = no limit.', toy_safe_maxvol: 'Maximum volume in kids mode', toy_safe_maxvol_help: 'Replaces the fixed factory limit. Uses the same global volume scale as night mode; the lower ceiling wins. The requested volume is kept.',
    random_start: 'Start with a random song', random_start_help: 'For music playlists, including Spotify. Audiobooks keep their place.',
    lights_off: 'Turn off all lights permanently',
    night_lights_off: 'Turn off all lights at night', night_lights_off_help: 'Off during the scheduled hours, back on afterwards.',
    night_dim_help: 'Dimming is saved and resumes when the lights are on.',
    language: 'Language', power_off: 'Turn off the Jooki', power_off_q: 'Turn off the Jooki?',
    power_off_text: 'You will need to press its button to turn it back on.', power_off_done: 'The Jooki is turning off…',
    air_title: 'Airplane mode',
    air_help: 'Switches the Jooki\'s Wi-Fi and Bluetooth off for a while. Tokens and music work as usual. Meanwhile this page cannot reach it.',
    air_h: function (n) { return n + ' h'; },
    air_morning: function (h) { return 'Until the morning (' + h + ')'; }, air_boot: 'Until it is switched off and on again',
    air_btn: 'Switch Wi-Fi and Bluetooth off', air_q: 'Put the Jooki in airplane mode?',
    air_text: function (w) { return 'Wi-Fi and Bluetooth will come back ' + w + '. And in any case, switching the Jooki off and on again brings the Wi-Fi back. Meanwhile this page cannot reach the Jooki; tokens and music carry on.'; },
    air_at: function (h) { return 'at ' + h; }, air_next_start: 'at the next start',
    air_sent: 'The Jooki is going into airplane mode…',
    air_offline: function (w) { return 'The Jooki is in airplane mode: the Wi-Fi will be back ' + w + '. Tokens and music work. To get it back sooner, switch the Jooki off and on again.'; },
    air_back: 'The Jooki is back on the Wi-Fi.',
    bt_help: 'Switch the speaker or headphones on and put them in pairing mode (usually: hold the Bluetooth button until the light blinks fast). Then search.',
    bt_search: 'Search', bt_searching: 'Searching… (15 seconds)', bt_connect: 'Connect', bt_connecting: 'Connecting…',
    bt_none: 'Nothing found. Check that the speaker blinks in pairing mode, then search again.',
    bt_failed: 'The connection did not work. Put the speaker in pairing mode again and retry.',
    bt_on: function (n) { return 'Sound plays on: ' + n; },
    bt_on_help: 'If the speaker switches off, the sound comes back to the Jooki. When you switch it on again, the Jooki reconnects by itself.',
    bt_off_btn: 'Stop using this speaker', bt_off_q: 'Stop using this speaker?',
    bt_off_text: 'The sound will come back to the Jooki and it will no longer reconnect to it by itself.',
    bt_air: 'Bluetooth is off during airplane mode.', bt_unnamed: 'Unnamed device',
    bt_known: 'Used before: just switch it on, no pairing mode needed',
    nothing_playing: 'Nothing playing', nothing_hint: 'Put a token or pick a playlist',
    sp_save: 'Save this playlist', sp_save_title: 'Save this Spotify music',
    sp_save_help: 'The Jooki makes a playlist of it. On a character, just put the character on to play it again, even without the phone. With “No token”, you start it from this page. The Spotify account must stay connected to the Jooki.',
    sp_pick_char: 'Pick a character, or “No token”', sp_saving: 'Spotify is saving…',
    sp_saved_none: function (n) { return 'Done: “' + n + '” is in your playlists'; },
    sp_saved: function (c, n) { return 'Done: ' + c + ' plays “' + n + '”'; },
    sp_timeout: 'Spotify did not answer. Play the music again in the Spotify app and try again.',
    err_sp_not_playing: 'First play the music on the Jooki from the Spotify app.',
    sp_resume: 'Pick up where it stopped', sp_resume_help: 'Put the character back on and the playlist continues where it stopped, a few seconds back, even after another character or a restart. Off: it starts from the beginning every time.', sp_playlist: 'Spotify playlist', sp_playlist_help: 'This playlist plays from Spotify: files cannot be added to it. To change the music, play it in Spotify and put it on the character again.',
    s_sp: 'Spotify', sp_set: 'Set up', sp_unset: 'Not set up', sp_guest_v: 'Another account',
    sp_own_t: 'Spotify is set up', sp_own: 'Tokens play on the Jooki’s own account, even after a restart.',
    sp_guest_t: 'Another account is playing', sp_guest: 'Right now the Jooki plays for another Spotify account. At its next restart it goes back to its own account, and tokens play on that one.',
    sp_none_t: 'No Spotify account yet', sp_none: 'In the Spotify app, pick the Jooki in the list of devices: that account becomes the Jooki’s own, even after a restart.',
    sp_acc_own: 'The Jooki’s account', sp_acc_now: 'Playing now', sp_acc_help: 'This is the username the Spotify app shows under Settings → Account.',
    sp_change: 'Change the Jooki’s account', sp_change_q: 'Change the Spotify account?',
    sp_change_text: 'The Jooki forgets its Spotify account. Then, in the Spotify app, pick the Jooki from the account you want: it becomes the Jooki’s own, even after a restart.',
    sp_change_btn: 'Forget the account', sp_change_done: 'Done. Now pick the Jooki in the Spotify app.',
    sp_why: 'Spotify only remembers the first account that sets up the Jooki. Another account can play on it, but only until the next restart.',
    s_wd: 'Music server', wd_root: 'Music',
    wd_intro: 'Connect a WebDAV server (Nextcloud, ownCloud, Synology…): the Jooki reads your tracks from it on its own, without the phone.',
    wd_url: 'Server address', wd_user: 'Username', wd_pass: 'Password',
    wd_pass_help: 'The password is kept only on the Jooki, in a file only it can read. It never leaves your home and never shows up anywhere in the app.',
    wd_connect: 'Connect', wd_connecting: 'Connecting to the server…',
    wd_bad: 'Fill in the address (https://…), the username and the password.',
    wd_connected: 'Server connected', wd_up: 'Parent folder', wd_loading: 'Reading the folder…',
    wd_timeout: 'The server did not answer. Check the address and the network, then try again.',
    wd_unreachable: 'Server unreachable or login refused. Check the address and the password.',
    wd_empty: 'No tracks or folders here.',
    wd_add: function (n) { return 'Add ' + n + (n > 1 ? ' tracks' : ' track') + ' to a playlist'; },
    wd_add_lib: function (n) { return 'Add ' + n + (n > 1 ? ' tracks' : ' track') + ' to the library'; },
    wd_added_lib: function (n) { return n ? n + (n > 1 ? ' tracks added' : ' track added') + ' to the library.' : 'Already in the library.'; },
    wd_adding: 'Adding…',
    wd_added: function (n) { return n + (n > 1 ? ' tracks added' : ' track added') + ' to a new playlist.'; },
    wd_add_err: 'Could not add this folder. Try again.',
    wd_new: 'Add another server',
    wd_disc: 'Disconnect the server', wd_disc_q: 'Disconnect the server?',
    wd_disc_text: 'The Jooki forgets the address and the password. Playlists you already made stay, but their tracks can no longer play until the server is connected again.',
    wd_why: 'The Jooki keeps the address and password to itself, and fetches each track straight from your server when it plays it.',
    live: 'Live', volume: 'Volume',
    uploading: 'Uploading', processing: 'Processing on the Jooki…', done: 'Added', queued: 'Waiting',
    up_too_small: 'Empty or too small file', up_no_space: 'Not enough space left on the Jooki',
    up_net: 'Upload failed (connection lost?)', up_type: 'This file is not a supported audio format', up_unreadable: 'Could not read this file. On Google Drive? Download it to the phone first',
    up_fail: 'The Jooki could not add this file', up_timeout: 'No answer from the Jooki',
    uploads_running: 'Uploads are in progress. Leaving the page will stop them.',
    clear_done: 'Hide finished uploads',
    up_retrying: function (n, m) { return 'Connection lost, retrying (' + n + '/' + m + ')…'; }, up_retry: 'Retry',
    wifi_good: 'Good signal', wifi_fair: 'Fair signal', wifi_weak: 'Weak signal',
    wifi_advice: 'Move the Jooki closer to a Wi-Fi access point. Music works without Wi-Fi: only this page and uploads need it.',
    wifi_bt: 'Moved house, new box, new password? Reconnect it over Bluetooth from an Android phone or a computer: ',
    wifi_bt_name: function (n) { return 'In the list, it is called ' + n + '.'; },
    err_readonly: 'Not possible on unused tracks.',
    err_internal: 'The Jooki hit an error. Please retry.',
    err_empty_title: 'The name cannot be empty.',
    err_radio: 'Invalid radio address.',
    err_gone: 'This item no longer exists.',
    err_generic: 'The Jooki refused the action.',
    err_unknown_char: 'Unknown character.',
    files_hint: 'MP3, M4A, OGG, FLAC, WAV…',
    open_player: 'Open the player',
    web_page: 'page', upd_check: 'Check for updates', upd_checking: 'Checking…',
    upd_uptodate: 'Your Jooki is up to date.', upd_offline: 'Cannot reach GitHub (is the Jooki online?).',
    upd_available: function (v) { return 'New version ' + v + ' available'; }, upd_now: 'Update now',
    upd_q: function (v) { return 'Update to OpenJooki ' + v + '?'; },
    upd_text: 'The Jooki downloads the new version and restarts on its own: count 10 to 20 minutes. Keep it plugged in. Your music and tokens are kept, and it goes back to the previous version by itself if anything goes wrong.',
    upd_running: 'Updating…', upd_keep: 'Keep the Jooki plugged in. This page reconnects by itself.',
    upd_stuck: 'Nothing moving for a while? The Jooki disconnects and reconnects during the update, and the phone can lose track. You can reload the page: it stops nothing.',
    upd_reload: 'Reload the page', upd_wait: 'The Jooki is still restarting. Try again in a minute.',
    upd_rebooting: 'The Jooki is restarting on the new version…', upd_done: function (v) { return 'Jooki updated: OpenJooki ' + v; },
    upd_failed: 'The update could not be done. Your Jooki has not changed.', upd_banner: function (v) { return 'Update ' + v + ' available'; },
    upd_see: 'Show',
    upd_steps: ['Looking for the new version', 'Downloading', 'Checking the download', 'Installing (keep the Jooki plugged in)', 'Checking the installation', 'Restarting on the new version'],
    sleep_timer: 'Sleep timer', sleep_off: 'Off',
    sleep_min: function (n) { return n + ' min'; }, sleep_track: 'End of chapter', sleep_song: 'End of song',
    sleep_left: function (s) { return 'Stops in ' + s; }, sleep_at_end: 'Stops at the end of this track',
    sleep_auto: 'automatic (night mode)', sleep_cancel: 'Cancel the timer',
    night_mode: 'Night mode', night_help: 'During these hours, every listen stops by itself, the volume is limited and the lights are dimmed.',
    night_from: 'From', night_to: 'To', night_timer: 'Automatic timer', night_timer_none: 'None',
    night_maxvol: 'Maximum volume', night_nolimit: 'no limit', night_dim: 'Dimmed lights',
    night_now: 'Night mode right now', night_next: function (h) { return 'Starts at ' + h; },
    night_clock: 'The Jooki gets its time from the Internet (summer time included).',
    resume_at: function (c, s) { return 'Will resume at chapter ' + c + (s ? ' · ' + s : ''); },
    resume_restart: 'Start again from the beginning', resume_done: 'Will resume at chapter 1',
    order_btn: 'Change the order', order_help: 'Hold the handle and move a playlist up or down.', order_done: 'Done', order_az: 'Back to A to Z',
    sort: 'Sort', sort_title: 'Put the playlist in order', sorted: 'Tracks put back in order',
    sort_by_name: 'File name (1, 2, 3…)', sort_by_title: 'Title', sort_by_artist: 'Artist', sort_by_album: 'Album', sort_by_duration: 'Duration',
    sort_again: 'Tap the same criterion again to reverse the order.', sort_preview: 'Preview of the new order',
    sort_apply: 'Keep this order', sort_same: 'The playlist is already in this order',
    my_jooki: 'My Jooki', bytes: ['B', 'KB', 'MB', 'GB'],
    n_tokens: function (n) { return n + (n === 1 ? ' token' : ' tokens'); },
    ssh_label: 'Maintenance access (SSH)', ssh_help: 'For tinkerers. Turns itself off after an hour.',
    ssh_key_l: 'SSH public key', ssh_key_help: 'Paste your public key (one line starting with ssh-ed25519 or ssh-rsa). The Jooki keeps it, even after an update.',
    ssh_key_add: 'Add the key', ssh_key_clear: 'Forget the keys', ssh_key_added: 'Key added',
    ssh_keys_n: function (n) { return n ? (n + (n > 1 ? ' keys saved' : ' key saved')) : 'No key saved'; },
    err_ssh_key: 'This is not an SSH public key (one line ssh-ed25519… or ssh-rsa…).', err_ssh_closed: 'Open the maintenance access first.',
    mqtt_label: 'Home automation (MQTT on the network)', mqtt_help: 'For Home Assistant. Off by default.',
    mqtt_host_l: 'Host', mqtt_port_l: 'Port', mqtt_user_l: 'User', mqtt_pass_l: 'Password',
    parent_label: 'Parent code', parent_help: 'A 4-digit code stops children and guests from changing settings (deleting a playlist, Wi-Fi, starting an update).',
    parent_change: 'Change the code',
    parent_prompt: 'Enter the parent code', parent_new: '4-digit code', parent_cur: 'Current code', parent_bad: 'Wrong code',
    parent_remember: 'Remember the code on this phone or computer', parent_needed: 'Nothing was changed: this needs the parent code',
    parent_remembered: 'This phone or computer remembers the code', parent_forget: 'The code is never asked here. Tap to forget it.', parent_forgotten: 'Forgotten here: the code will be asked again',
    parent_reset: 'Forgot the code? On the Jooki, turn the volume all the way down, then hold the track knob to the left (◀) for 10 seconds.',
    flat_tok: 'Flat token', thanks_tok: 'Thank-you token',
    own_hint: 'This token is a character of its own: give it a name, a picture and its playlist.',
    make_token: 'Make it a real Jooki token', make_token_tip: 'Then taking it off pauses, and it works twice in a row. From an Android phone, or with an NFC app.',
    flat_shared_hint: 'Flat tokens that have no playlist of their own yet start this one.',
    lib_pick: 'Choose a picture', lib_search_ph: 'Search: cat, rocket, sleep…', lib_loading: 'Loading the pictures…',
    lib_fail: 'The pictures could not be loaded. Try again.', lib_none: function (q) { return 'No picture for “' + q + '”.'; },
    lib_n: function (n) { return n + (n > 1 ? ' pictures' : ' picture'); }, lib_set: function (n) { return 'Picture chosen: ' + n; },
    s_sound: 'Volume and headphones', s_play: 'Playback', s_buttons: 'Jooki buttons', s_links: 'Connections', s_listen: 'Listening', s_bt: 'Speaker or headphones', hp_wired: 'Headphones detected', hp_wired_sub: 'With a USB-C to jack adapter that has no chip inside', hp_force: 'Sound to the headphones', hp_force_sub: 'The Jooki cannot see headphones while it charges. With this on, it does not charge.', hp_yes: 'Yes', hp_no: 'No', hp_boost: 'Louder headphones', hp_boost_sub: 'Turn the volume down before putting them on', hp_boost_kids: 'Only works with Limited volume (kids mode) off', s_upnp: 'Play from other apps', s_upnp_sub: 'UPnP / DLNA, from the home Wi-Fi: BubbleUPnP, mconnect, a music server', s_none: 'None', s_night_trip: 'Bedtime and travel',
    s_general: 'General', s_advanced: 'Advanced', s_on: 'On', s_off: 'Off',
    s_uptodate: 'Up to date', s_avail: function (v) { return v + ' available'; }, s_storage_free: 'free', s_open: 'Open', s_closed: 'Closed',
    s_home: 'Home automation', s_home_sub: 'Home Assistant', s_addr: 'Other addresses', s_addr_sub: 'Names from your own DNS', addr_help: 'To open this page with a name from your own DNS, one per line. Names ending in .local, .lan, .home or .internal always work.', addr_bad: 'Up to 5 names, like jooki.example.com', s_maint: 'Maintenance access', s_maint_sub: 'SSH, for tinkerers',
    s_chip: 'Wi-Fi with several access points', s_chip_sub: 'A new version of the Wi-Fi chip, on trial',
    chip_intro: 'Several Wi-Fi access points with the same name at home (a mesh, repeaters)? The Jooki tends to stay on the far one. The new version of its Wi-Fi chip moves to the nearest one by itself.',
    chip_safe: 'It is a trial, about 15 minutes. If the chip or the Wi-Fi is not right, the Jooki goes back to the original version by itself. Leave it on its charger and on the Wi-Fi meanwhile: it restarts by itself, once or twice.',
    chip_orig: 'Original version', chip_trying: 'Trying the new version…', chip_new: 'New version in use', chip_going_back: 'Going back to the original version…',
    chip_failed: 'The original version could not be put back. Tell us on GitHub, we will help.', chip_damaged: 'A file was damaged: nothing was changed.',
    chip_dl: 'Downloading…', chip_check: 'Checking that everything is ready…', chip_restart: 'The Jooki restarts. Leave it on: this page comes back by itself in a few minutes.',
    chip_refused: 'Not now, nothing was changed:', chip_unavailable: 'This Jooki cannot do it.',
    chip_try: 'Try the new version', chip_try_sure: 'Yes, try it', chip_back: 'Go back to the original version',
    chip_newer: 'A newer version is ready: you can try it the same way',
    disc_add: 'Add albums', disc_drop: 'Drop your album folders here: each folder becomes a playlist',
    disc_hint: function (k) { return 'FLAC, WAV and M4A files are turned into MP3 at ' + k + ' kbps on your computer, before they are sent.'; },
    converting: function (k) { return 'Converting to MP3 ' + k + ' kbps'; }, queued_conv: function (k) { return 'Waiting (will be converted to MP3 ' + k + ' kbps)'; },
    up_too_long: 'Too long to convert (over an hour): cut it into chapters, or make it an MP3 first', up_conv_fail: 'This browser could not read this file (try Chrome or Firefox on a computer)',
    disc_progress: function (d, n) { return d + ' / ' + n + (n > 1 ? ' tracks' : ' track'); },
    disc_errors: function (n) { return n + (n > 1 ? ' tracks could not be sent' : ' track could not be sent'); },
    disc_created: function (n) { return 'Playlist created: ' + n; },
    story_rec: 'Record a story', story_default: 'My story', story_got: function (n) { return 'Story received: ' + n; },
    story_book: 'A story: this playlist is now an audiobook',
    story_open: 'Open a story', story_open_sub: 'A story received as a file', story_file_bad: 'This file is not a story from Jookistory',
    story_token_t: 'Which token starts this story?', story_token_help: 'Put it on the Jooki now, or pick it below.',
    token_live: 'Waiting for a token on the Jooki…', token_seen: function (n) { return 'Token seen: ' + n; }, later: 'Later',
    cover_set: function (n) { return 'The cover is now the picture of ' + n; },
    labels_btn: 'Print the labels', labels_t: 'Labels for the books', labels_size: 'Size', print: 'Print',
    labels_help: 'One label per token. Print, cut out, stick each one on its book, over the NFC sticker. Then try: put the closed book on the Jooki.',
    labels_none: 'No token of your own yet. Put a flat token or an NFC sticker on the Jooki first.',
    s_mp3: 'MP3 quality', s_mp3_sub: 'For the FLAC, WAV and M4A you send', s_mp3_192: '192 kbps — lightest', s_mp3_256: '256 kbps — recommended', s_mp3_320: '320 kbps — finest',
    s_mp3_foot: 'FLAC, WAV and M4A files sent to the Jooki are turned into MP3 on your computer or phone: an album takes three times less space. 256 kbps is plenty for the Jooki\'s speaker and Bluetooth headphones. This choice is for this device only.',
    s_theme: 'Appearance', s_theme_auto: 'Automatic', s_theme_light: 'Light', s_theme_dark: 'Dark',
    s_theme_foot: 'Automatic: like the phone. This choice is for this phone only.',
    s_party: 'Christmas tree', s_party_sub: function (l) { return 'All the colours of the lights · ' + l; }, s_party_done: 'Look at your Jooki!',
    s_wifi_net: 'Network', s_wifi_signal: 'Signal', s_wifi_drops: 'Drops since start', s_wifi_page: 'Page address',
    s_wifi_change: 'Change network', s_air_for: 'For how long?', s_lang_foot: 'The language of this page on this phone.',
    s_connect_info: 'To connect', s_night_hours: 'Hours', s_night_during: 'During the night', s_update: 'Update',
    colon: ': '
  };
  T.de = {
    s_lights: 'Lichter', s_lights_set: 'Weihnachtsbaum und Farben', s_lights_set_sub: 'Wie lange, mit dem Herz, die Farben der Lichter',
    party_stop: 'Weihnachtsbaum stoppen', party_always: 'Bis man ihn stoppt', n_sec: function (n) { return n + ' s'; }, n_min: function (n) { return n + ' min'; },
    party_len: 'Wie lange', party_heart: 'Das Herz startet und stoppt ihn', party_foot: 'Kinder können ihn mit dem Herz selbst starten und stoppen: unter Jooki-Tasten Zweimal auf das Herz einschalten oder Weihnachtsbaum für den kurzen Druck wählen. Nachts ist er gedimmt.',
    colours: 'Farben der Lichter', col_ring: 'Ring, wenn nichts spielt', col_dots: 'Seitenpunkte, WLAN verbunden', col_token: 'Eine Figur aufgesetzt', col_start: 'Einschalten', col_off: 'Ausschalten',
    col_usual: 'Die eigene Farbe des Jooki', col_back: 'Wie immer', colours_foot: 'Warnungen behalten ihre Farben: Orange ohne WLAN, rotes oder gelbes Blinken.',
    heart_double: 'Zweimal auf das Herz: Weihnachtsbaum', heart_double_sub: 'Zwei schnelle Drücke starten oder stoppen ihn, egal was der kurze Druck tut. Der kurze Druck wartet dann eine halbe Sekunde',
    pl_volume: 'Lautstärke dieser Wiedergabeliste', pl_volume_help: 'Für eine Wiedergabeliste, die lauter oder leiser ist als die anderen.', plv_m20: 'Viel leiser', plv_m10: 'Leiser', plv_0: 'Wie immer', plv_p10: 'Lauter', plv_p20: 'Viel lauter',
    pl_lights: 'Lichter beim Abspielen', pl_colour: 'Farbe', fx_none: 'Wie immer', fx_colour: 'Eine Farbe', fx_breathe: 'Atmen', fx_rainbow: 'Regenbogen', fx_tree: 'Weihnachtsbaum',
    playlists: 'Wiedergabelisten', tokens: 'Figuren', library: 'Mediathek', settings: 'Einstellungen',
    connecting: 'Verbindung zum Jooki wird hergestellt…', connected: 'Verbunden', offline: 'Offline',
    offline_long: 'Der Jooki antwortet nicht. Prüfe, ob er eingeschaltet und im selben WLAN ist. Die Verbindung wird automatisch erneut versucht…', retry: 'Erneut versuchen',
    new_playlist: 'Neue Wiedergabeliste', create: 'Erstellen', cancel: 'Abbrechen', save: 'Speichern', close: 'Schließen',
    name: 'Name', playlist_name_ph: 'Zum Beispiel: Lieder zum Einschlafen',
    n_tracks: function (n) { return n + ' Titel'; },
    audiobook: 'Hörbuch', audiobook_help: 'Spielt immer an der letzten Stelle weiter, ohne Zufallswiedergabe.',
    no_token: 'Keine Figur', choose_token: 'Figur auswählen', token_for: 'Figur, die diese Wiedergabeliste startet',
    token_help: 'Alle Figuren derselben Art starten diese Wiedergabeliste (zum Beispiel alle schwarzen Drachen), außer denen mit einer eigenen.',
    used_by: function (t) { return 'bei „' + t + '“'; },
    token_moved: function (t) { return 'Diese Figur hat bisher „' + t + '“ gestartet. Ab jetzt startet sie diese Wiedergabeliste.'; },
    play: 'Abspielen', pause: 'Pause', next: 'Weiter', prev: 'Zurück',
    add_files: 'Dateien hinzufügen', from_library: 'Aus der Mediathek', web_radio: 'Internetradio', delete_playlist: 'Wiedergabeliste löschen',
    delete_playlist_q: function (t) { return '„' + t + '“ löschen?'; },
    delete_playlist_text: 'Die Wiedergabeliste wird gelöscht. Ihre Titel bleiben auf dem Jooki unter „Unbenutzt“.', delete: 'Löschen', rename: 'Umbenennen',
    empty_playlist: 'Diese Wiedergabeliste ist leer.', empty_playlist_hint: 'Füge Dateien vom Handy oder Computer oder Titel aus der Mediathek hinzu.',
    drop_here: 'Audiodateien hier ablegen', removed_from: 'Aus der Wiedergabeliste entfernt', undo: 'Rückgängig',
    playlist_missing: 'Diese Wiedergabeliste gibt es nicht mehr.', back: 'Zurück', no_playlists: 'Noch keine Wiedergabeliste.',
    unused_banner: function (n) { return n + (n === 1 ? ' Titel gehört' : ' Titel gehören') + ' zu keiner Wiedergabeliste.'; }, see: 'Anzeigen',
    all: 'Alle', unused: 'Unbenutzt', search: 'Suchen', in_playlists: 'In: ', in_none: 'In keiner Wiedergabeliste', add_to: 'Hinzufügen zu…',
    selected: function (n) { return n + ' ausgewählt'; }, select_all: 'Alle auswählen', select_none: 'Auswahl aufheben', delete_forever: 'Vom Jooki löschen',
    delete_forever_q: function (n) { return n + ' Titel endgültig löschen?'; }, delete_forever_text: 'Die Dateien werden vom Jooki gelöscht. Das lässt sich nicht rückgängig machen.',
    deleted: 'Gelöscht', choose_playlist: 'Wiedergabeliste auswählen', added: function (n) { return n + ' Titel hinzugefügt'; },
    already_in: 'bereits in', add: 'Hinzufügen', add_n: function (n) { return n + ' hinzufügen'; },
    library_empty: 'Noch keine Titel auf dem Jooki.', unused_empty: 'Alle Titel gehören zu einer Wiedergabeliste.',
    radio: 'Radio', radio_title: 'Internetradio hinzufügen', radio_name: 'Name des Senders', radio_url: 'Streamadresse (http:// oder https://)', radio_url_bad: 'Die Adresse muss mit http:// oder https:// beginnen.',
    tokens_intro: 'Jede Figurenart startet eine Wiedergabeliste, dieselbe für alle Figuren dieser Art. Hast du mehrere Figuren derselben Art, kann jede auch ihre eigene haben.', tok_as_char: 'Dieselbe wie ihre Figurenart', tok_this: 'Diese Figur startet', tok_mine: function (n) { return 'Gestartet von ' + n + '. Das kannst du unter Figuren ändern.'; }, tok_apart: function (n) { return 'Nicht für ' + n + ': mit eigener Wiedergabeliste (siehe Figuren).'; }, tk_figure: 'Figuren', tk_colour: 'Farbige Chips', tk_own: 'Flache Chips und Tags',
    tokens_hint: 'Stelle eine Figur auf den Jooki, damit sie hier erscheint.', nfc_tag: 'NFC-Tag',
    foreign_hint: 'Auch andere NFC-Objekte (Amiibo, Aufkleber) erscheinen hier beim Auflegen. Sie starten ihre Wiedergabeliste. Beim Wegnehmen wird die Wiedergabe jedoch nicht angehalten. Zwischen zwei Verwendungen muss oft eine echte Jooki-Figur aufgelegt werden. Zum Anhalten die Taste drücken.',
    launches: 'Startet', none_dash: '— Keine Wiedergabeliste —', token_n: function (n) { return 'Figur ' + n; }, token_name_ph: 'Spitzname (optional)', tag_name_ph: 'Name für diesen Tag (zum Unterscheiden)',
    tok_search_ph: 'Figur nach Namen suchen', tok_no_match: 'Keine Figur mit diesem Namen.',
    photo_btn: 'Eigenes Foto', photo_remove: 'Bild entfernen', ed_title: 'Foto der Figur', ed_hint: 'Tippe auf einen Bereich, um ihn zu entfernen (Zauberstab). Ziehen zum Verschieben.', ed_bg: 'Hintergrund entfernen',
    ed_tol: 'Toleranz', ed_rot: 'Drehung', ed_zoom: 'Zoom', ed_undo: 'Letzten Schritt rückgängig machen', ed_reset: 'Neu beginnen', ed_save: 'Speichern',
    ed_sending: 'Foto wird übertragen…', photo_fail: 'Das Foto konnte nicht gespeichert werden.', photo_bad: 'Diese Datei ist kein lesbares Bild.',
    pl_shared: function (pl, n) { return '„' + pl + '“ wird schon von ' + n + ' gestartet. Teilen oder hierher verschieben?'; }, pl_share: 'Teilen', pl_move: 'Hierher verschieben',
    on_jooki: 'Auf dem Jooki',
    forget: 'Vergessen', forget_q: 'Diese Figur vergessen?', forget_text: 'Sie verschwindet aus der Liste und erscheint bei der nächsten Verwendung wieder. Eine eigene Wiedergabeliste verliert sie; die ihrer Figurenart bleibt erhalten.', saved: 'Gespeichert', no_tokens: 'Noch keine Figur bekannt.',
    device_name: 'Name', battery: 'Akku', charging: 'wird geladen', plugged: 'angeschlossen', name_title: 'Name des Jooki im Netzwerk',
    name_help: function (f) { return 'Kleinbuchstaben, Ziffern und Bindestriche. Die Seite ist dann unter name.local erreichbar. Leer lassen für den ursprünglichen Namen (' + f + ').'; },
    name_invalid: 'Nur Kleinbuchstaben, Ziffern und Bindestriche (höchstens 32 Zeichen). Kein Bindestrich am Anfang oder Ende.', name_done: function (n) { return 'Der Jooki heißt jetzt ' + n; },
    name_text: function (u) { return 'Seine Seite ist jetzt unter ' + u + ' erreichbar. Die alte Adresse antwortet nicht mehr. Speichere diesen Link als Lesezeichen. Spotify zeigt den neuen Namen nach dem nächsten Neustart.'; }, name_open: 'Neue Adresse öffnen',
    wifi: 'WLAN', ip: 'IP-Adresse', storage: 'Speicher', version: 'Version',
    heart_shutdown_help: 'Beim Ausschalten: dreimal kurz rot blinken, ohne Ton.',
    heart_press: 'Kurzer Druck auf das Herz', heart_press_sub: '2 Sekunden gedrückt halten schaltet den Jooki weiterhin aus', heart_press_sub5: '5 Sekunden gedrückt halten schaltet den Jooki aus', heart_none: 'Keine Aktion', heart_next: 'Nächster Titel', heart_pause: 'Pause / Wiedergabe', heart_party: 'Weihnachtsbaum (nochmal zum Stoppen)',
    continue_token: 'Beim Wegnehmen einer Figur weiterspielen', continue_token_sub: 'Gilt für Jooki-Figuren und Karten',
    off_token: 'Ausschalten, wenn die Figur weggenommen wird', off_token_sub: 'Wenn nichts spielt und keine Figur rechtzeitig zurückgestellt wird', off_token_both: 'Wenn die Musik zu Ende ist und keine Figur rechtzeitig zurückgestellt wird',
    knob_mode: 'Drehrad für die Titel', knob_mode_sub: 'Ganz drehen oder auf halbem Weg halten', knob_song: 'Nächster / vorheriger Titel', knob_both: 'Titel, und halb drehen zum Spulen', knob_restart: 'Links halten 3 s: zurück zum Anfang', knob_restart_sub: 'Kurz drehen bleibt nächster / vorheriger Titel. Ein Hörbuch vergisst seine Stelle.', knob_restart_wind: 'Nicht mit „Im Titel spulen“: Halten spult.', knob_wind: 'Im Titel spulen',
    toy_safe: 'Begrenzte Lautstärke (Kindermodus)', toy_safe_sub: 'Vom Werk fest eingestellt. Zu leise? Ausschalten und eine eigene Grenze wählen.', shuffle: 'Zufallswiedergabe', repeat: 'Wiederholen', repeat_one: 'Diesen Titel wiederholen',
    volume_test: 'Testen',
    volume_testing: 'Test läuft…',
    volume_test_help: 'Kurzer Ton auf dem Jooki. Weitere aktive Lautstärkegrenzen gelten weiter.',
    volume_test_kids_off: 'Zum Testen den Kindermodus einschalten.',
    volume_test_level: function (p) { return 'Test bei ' + p + ' %'; },
    volume_test_busy: 'Bitte warte, bis die Wiedergabe bereit ist.',
    volume_test_muted: 'Hebe zuerst die Stummschaltung auf.',
    volume_test_failed: 'Der Testton konnte nicht abgespielt werden. Versuche es erneut.',
    volume_test_unavailable: 'Dieser Lautstärketest ist gerade nicht verfügbar.',
    max_volume: 'Maximale Lautstärke', max_volume_help: 'Eine eigene Grenze, für Lautsprecher und Kopfhörer: Der Drehknopf geht nicht darüber. 100 % = keine Grenze.', toy_safe_maxvol: 'Maximale Lautstärke im Kindermodus',
    toy_safe_maxvol_help: 'Ersetzt die feste Werksbegrenzung. Wie im Nachtmodus gilt die globale Lautstärkeskala; die kleinere Grenze zählt. Die Wunschlautstärke bleibt gespeichert.',
    random_start: 'Mit einem zufälligen Titel starten',
    random_start_help: 'Für Musiklisten, auch von Spotify. Hörbücher behalten ihre Fortsetzung.',
    pl_settings: function (v) { return 'Wie in den Einstellungen (' + v + ')'; }, rep_all: 'Alle Titel', rep_one: 'Diesen Titel', modes_sub: 'Für Wiedergabelisten ohne eigene Auswahl', back15: '15 Sekunden zurück', fwd15: '15 Sekunden vor',
    lights_off: 'Alle Lichter dauerhaft ausschalten',
    night_lights_off: 'Alle Lichter während der Nacht ausschalten', night_lights_off_help: 'Während der eingestellten Zeiten aus, danach wieder an.',
    night_dim_help: 'Die Dimm-Einstellung bleibt gespeichert und gilt, sobald die Lichter an sind.',
    language: 'Sprache', power_off: 'Jooki ausschalten', power_off_q: 'Jooki ausschalten?', power_off_text: 'Zum Einschalten musst du seine Taste drücken.', power_off_done: 'Der Jooki schaltet sich aus…',
    air_title: 'Flugmodus', air_help: 'Schaltet WLAN und Bluetooth des Jooki vorübergehend aus. Figuren und Musik funktionieren weiter. Diese Seite kann den Jooki währenddessen nicht erreichen.', air_h: function (n) { return n + ' Std.'; },
    air_morning: function (h) { return 'Bis morgen früh (' + h + ')'; }, air_boot: 'Bis zum Aus- und Wiedereinschalten', air_btn: 'WLAN und Bluetooth ausschalten', air_q: 'Flugmodus einschalten?',
    air_text: function (w) { return 'WLAN und Bluetooth werden ' + w + ' wieder eingeschaltet. Aus- und Wiedereinschalten des Jooki bringt das WLAN ebenfalls zurück. Diese Seite kann den Jooki währenddessen nicht erreichen. Figuren und Musik funktionieren weiter.'; },
    air_at: function (h) { return 'um ' + h; }, air_next_start: 'beim nächsten Start', air_sent: 'Der Jooki wechselt in den Flugmodus…',
    air_offline: function (w) { return 'Der Jooki ist im Flugmodus. Das WLAN wird ' + w + ' wieder eingeschaltet. Figuren und Musik funktionieren. Um früher zurückzukehren, schalte den Jooki aus und wieder ein.'; }, air_back: 'Der Jooki ist wieder im WLAN.',
    bt_help: 'Schalte Lautsprecher oder Kopfhörer ein und aktiviere den Kopplungsmodus (meist die Bluetooth-Taste halten, bis die Leuchte schnell blinkt). Starte dann die Suche.', bt_search: 'Suchen', bt_searching: 'Suche läuft… (15 Sekunden)', bt_connect: 'Verbinden', bt_connecting: 'Verbindung wird hergestellt…',
    bt_none: 'Nichts gefunden. Prüfe, ob der Lautsprecher im Kopplungsmodus blinkt, und suche erneut.', bt_failed: 'Die Verbindung ist fehlgeschlagen. Aktiviere den Kopplungsmodus erneut und versuche es noch einmal.',
    bt_on: function (n) { return 'Tonausgabe über: ' + n; }, bt_on_help: 'Wenn der Lautsprecher ausgeht, spielt der Jooki selbst weiter. Beim nächsten Einschalten verbindet sich der Lautsprecher automatisch wieder.',
    bt_off_btn: 'Diesen Lautsprecher trennen', bt_off_q: 'Diesen Lautsprecher trennen?', bt_off_text: 'Der Ton wird wieder auf dem Jooki ausgegeben. Er verbindet sich nicht mehr automatisch mit diesem Lautsprecher.', bt_air: 'Bluetooth ist im Flugmodus ausgeschaltet.', bt_unnamed: 'Gerät ohne Namen', bt_known: 'Schon einmal verwendet: einfach einschalten, kein Kopplungsmodus nötig',
    nothing_playing: 'Keine Wiedergabe', nothing_hint: 'Figur aufstellen oder Wiedergabeliste wählen',
    sp_save: 'Wiedergabeliste speichern', sp_save_title: 'Diese Spotify-Musik speichern', sp_save_help: 'Der Jooki macht daraus eine Wiedergabeliste. Mit einer Figur startet sie, sobald du die Figur aufstellst, auch ohne Handy. Mit „Keine Figur“ startest du sie auf dieser Seite. Das Spotify-Konto muss mit dem Jooki verbunden bleiben.', sp_pick_char: 'Figur auswählen oder „Keine Figur“', sp_saving: 'Spotify speichert…',
    sp_saved_none: function (n) { return 'Fertig: „' + n + '“ ist in deinen Wiedergabelisten'; },
    sp_saved: function (c, n) { return 'Fertig: ' + c + ' spielt „' + n + '“'; }, sp_timeout: 'Spotify hat nicht geantwortet. Starte die Musik erneut in der Spotify-App und versuche es noch einmal.', err_sp_not_playing: 'Spiele die Musik zuerst über die Spotify-App auf dem Jooki ab.',
    sp_resume: 'An der letzten Stelle weiterspielen', sp_resume_help: 'Stelle die Figur wieder auf: Die Wiedergabeliste läuft an der letzten Stelle weiter, einige Sekunden zurückgesetzt. Das gilt auch nach einer anderen Figur oder einem Neustart. Ausgeschaltet beginnt sie immer von vorn.', sp_playlist: 'Spotify-Wiedergabeliste', sp_playlist_help: 'Diese Wiedergabeliste kommt von Spotify. Dateien können nicht hinzugefügt werden. Zum Ändern die Musik in Spotify abspielen und der Figur erneut zuweisen.',
    s_sp: 'Spotify', sp_set: 'Eingerichtet', sp_unset: 'Nicht eingerichtet', sp_guest_v: 'Anderes Konto', sp_own_t: 'Spotify ist eingerichtet', sp_own: 'Figuren spielen über das eigene Konto des Jooki, auch nach einem Neustart.', sp_guest_t: 'Ein anderes Konto spielt gerade', sp_guest: 'Der Jooki spielt gerade für ein anderes Spotify-Konto. Nach dem nächsten Neustart verwendet er wieder sein eigenes Konto, auch für Figuren.',
    sp_none_t: 'Noch kein Spotify-Konto', sp_none: 'Wähle den Jooki in der Geräteliste der Spotify-App aus. Dieses Konto wird sein eigenes, auch nach einem Neustart.', sp_acc_own: 'Konto des Jooki', sp_acc_now: 'Aktuelle Wiedergabe', sp_acc_help: 'Das ist der Benutzername, den die Spotify-App unter Einstellungen → Konto anzeigt.', sp_change: 'Konto des Jooki ändern', sp_change_q: 'Spotify-Konto ändern?', sp_change_text: 'Der Jooki vergisst sein Spotify-Konto. Wähle ihn anschließend in der Spotify-App mit dem gewünschten Konto aus. Dieses wird sein eigenes, auch nach einem Neustart.', sp_change_btn: 'Konto vergessen', sp_change_done: 'Fertig. Wähle den Jooki jetzt in der Spotify-App aus.', sp_why: 'Spotify merkt sich nur das erste Konto, das den Jooki einrichtet. Andere Konten können ihn bis zum nächsten Neustart verwenden.',
    s_wd: 'Musikserver', wd_root: 'Musik',
    wd_intro: 'Verbinde einen WebDAV-Server (Nextcloud, ownCloud, Synology…): Der Jooki liest deine Titel selbst davon, ohne das Telefon.',
    wd_url: 'Serveradresse', wd_user: 'Benutzername', wd_pass: 'Passwort',
    wd_pass_help: 'Das Passwort bleibt nur auf dem Jooki, in einer Datei, die nur er lesen kann. Es verlässt nie dein Zuhause und erscheint nirgends in der App.',
    wd_connect: 'Verbinden', wd_connecting: 'Verbindung zum Server…',
    wd_bad: 'Gib die Adresse (https://…), den Benutzernamen und das Passwort ein.',
    wd_connected: 'Server verbunden', wd_up: 'Übergeordneter Ordner', wd_loading: 'Ordner wird gelesen…',
    wd_timeout: 'Der Server hat nicht geantwortet. Prüfe Adresse und Netzwerk und versuche es erneut.',
    wd_unreachable: 'Server nicht erreichbar oder Anmeldung abgelehnt. Prüfe Adresse und Passwort.',
    wd_empty: 'Hier gibt es keine Titel oder Ordner.',
    wd_add: function (n) { return n + ' Titel zu einer Playlist hinzufügen'; },
    wd_add_lib: function (n) { return n + ' Titel zur Mediathek hinzufügen'; },
    wd_added_lib: function (n) { return n ? n + ' Titel zur Mediathek hinzugefügt.' : 'Schon in der Mediathek.'; },
    wd_adding: 'Wird hinzugefügt…',
    wd_added: function (n) { return n + ' Titel zu einer neuen Playlist hinzugefügt.'; },
    wd_add_err: 'Dieser Ordner konnte nicht hinzugefügt werden. Versuche es erneut.',
    wd_new: 'Weiteren Server hinzufügen',
    wd_disc: 'Server trennen', wd_disc_q: 'Server trennen?',
    wd_disc_text: 'Der Jooki vergisst Adresse und Passwort. Bereits erstellte Playlists bleiben, aber ihre Titel können erst wieder abgespielt werden, wenn der Server erneut verbunden ist.',
    wd_why: 'Der Jooki behält Adresse und Passwort für sich und holt jeden Titel direkt von deinem Server, wenn er ihn abspielt.',
    live: 'Live', volume: 'Lautstärke', uploading: 'Wird übertragen', processing: 'Wird auf dem Jooki verarbeitet…', done: 'Hinzugefügt', queued: 'Wartet',
    up_too_small: 'Datei ist leer oder zu klein', up_no_space: 'Nicht genug Speicherplatz auf dem Jooki', up_net: 'Übertragung fehlgeschlagen (Verbindung unterbrochen?)', up_type: 'Dieses Audioformat wird nicht unterstützt', up_unreadable: 'Datei nicht lesbar. In Google Drive? Lade sie zuerst auf das Telefon herunter', up_fail: 'Der Jooki konnte diese Datei nicht hinzufügen', up_timeout: 'Keine Antwort vom Jooki', uploads_running: 'Übertragungen laufen. Wenn du die Seite verlässt, werden sie abgebrochen.', clear_done: 'Abgeschlossene Übertragungen ausblenden', up_retrying: function (n, m) { return 'Verbindung unterbrochen, neuer Versuch (' + n + '/' + m + ')…'; }, up_retry: 'Erneut versuchen',
    wifi_good: 'Gutes Signal', wifi_fair: 'Mittleres Signal', wifi_weak: 'Schwaches Signal', wifi_advice: 'Stelle den Jooki näher an einen WLAN-Zugangspunkt. Musik funktioniert ohne WLAN. Nur diese Seite und Übertragungen benötigen es.', wifi_bt: 'Umgezogen, neuer Router oder neues Passwort? Verbinde ihn per Bluetooth von einem Android-Handy oder Computer neu: ', wifi_bt_name: function (n) { return 'In der Liste heißt er ' + n + '.'; },
    err_readonly: 'Bei unbenutzten Titeln nicht möglich.', err_internal: 'Beim Jooki ist ein Fehler aufgetreten. Bitte erneut versuchen.', err_empty_title: 'Der Name darf nicht leer sein.', err_radio: 'Ungültige Radioadresse.', err_gone: 'Diesen Eintrag gibt es nicht mehr.', err_generic: 'Der Jooki hat die Aktion abgelehnt.', err_unknown_char: 'Unbekannte Figur.', files_hint: 'MP3, M4A, OGG, FLAC, WAV…', open_player: 'Player öffnen',
    web_page: 'Webseite', upd_check: 'Nach Updates suchen', upd_checking: 'Wird geprüft…', upd_uptodate: 'Dein Jooki ist auf dem neuesten Stand.', upd_offline: 'GitHub ist nicht erreichbar (ist der Jooki online?).', upd_available: function (v) { return 'Neue Version ' + v + ' verfügbar'; }, upd_now: 'Jetzt aktualisieren', upd_q: function (v) { return 'Auf OpenJooki ' + v + ' aktualisieren?'; },
    upd_text: 'Der Jooki lädt die neue Version und startet automatisch neu. Das dauert etwa 10 bis 20 Minuten. Lass ihn am Ladegerät. Musik und Figuren bleiben erhalten. Falls etwas schiefgeht, wechselt er automatisch zur vorherigen Version zurück.', upd_running: 'Update läuft…', upd_keep: 'Lass den Jooki am Ladegerät. Diese Seite verbindet sich automatisch wieder.', upd_stuck: 'Seit einiger Zeit keine Änderung? Während des Updates trennt und verbindet sich der Jooki mehrmals. Das Handy kann dabei den Anschluss verlieren. Du kannst die Seite neu laden. Das unterbricht nichts.', upd_reload: 'Seite neu laden', upd_wait: 'Der Jooki startet noch. Versuche es in einer Minute erneut.', upd_rebooting: 'Der Jooki startet mit der neuen Version…', upd_done: function (v) { return 'Jooki aktualisiert: OpenJooki ' + v; }, upd_failed: 'Das Update ist fehlgeschlagen. Dein Jooki wurde nicht verändert.', upd_banner: function (v) { return 'Update ' + v + ' verfügbar'; }, upd_see: 'Anzeigen',
    upd_steps: ['Neue Version suchen', 'Herunterladen', 'Download prüfen', 'Installieren (am Ladegerät lassen)', 'Installation prüfen', 'Mit der neuen Version neu starten'],
    sleep_timer: 'Einschlaftimer', sleep_off: 'Aus', sleep_min: function (n) { return n + ' Min.'; }, sleep_track: 'Am Kapitelende', sleep_song: 'Am Titelende', sleep_left: function (s) { return 'Stoppt in ' + s; }, sleep_at_end: 'Stoppt am Ende dieses Titels', sleep_auto: 'automatisch (Nachtmodus)', sleep_cancel: 'Timer beenden',
    night_mode: 'Nachtmodus', night_help: 'In diesen Zeiten endet jede Wiedergabe automatisch. Die Lautstärke wird begrenzt und die Lichter werden gedimmt.', night_from: 'Von', night_to: 'Bis', night_timer: 'Automatischer Timer', night_timer_none: 'Keiner', night_maxvol: 'Maximale Lautstärke', night_nolimit: 'unbegrenzt', night_dim: 'Gedimmte Lichter', night_now: 'Nachtmodus ist gerade aktiv', night_next: function (h) { return 'Beginnt um ' + h; }, night_clock: 'Der Jooki erhält die Uhrzeit aus dem Internet (einschließlich Sommerzeit).',
    resume_at: function (c, s) { return 'Weiter ab Kapitel ' + c + (s ? ' · ' + s : ''); }, resume_restart: 'Von vorn beginnen', resume_done: 'Beginnt wieder bei Kapitel 1',
    order_btn: 'Reihenfolge ändern', order_help: 'Halte den Griff fest und schiebe eine Liste nach oben oder unten.', order_done: 'Fertig', order_az: 'Wieder von A bis Z',
    sort: 'Sortieren', sort_title: 'Wiedergabeliste sortieren', sorted: 'Titel wurden neu geordnet', sort_by_name: 'Dateiname (1, 2, 3…)', sort_by_title: 'Titel', sort_by_artist: 'Interpret', sort_by_album: 'Album', sort_by_duration: 'Dauer', sort_again: 'Tippe erneut auf dasselbe Kriterium, um die Reihenfolge umzukehren.', sort_preview: 'Vorschau der neuen Reihenfolge', sort_apply: 'Reihenfolge übernehmen', sort_same: 'Die Wiedergabeliste ist bereits so sortiert',
    my_jooki: 'Mein Jooki', bytes: ['B', 'KB', 'MB', 'GB'], n_tokens: function (n) { return n + (n === 1 ? ' Figur' : ' Figuren'); },
    ssh_label: 'Wartungszugang (SSH)', ssh_help: 'Für Technikinteressierte. Schaltet sich nach einer Stunde aus.', ssh_key_l: 'Öffentlicher SSH-Schlüssel', ssh_key_help: 'Füge deinen öffentlichen Schlüssel ein (eine Zeile, die mit ssh-ed25519 oder ssh-rsa beginnt). Der Jooki behält ihn auch nach Updates.', ssh_key_add: 'Schlüssel hinzufügen', ssh_key_clear: 'Schlüssel vergessen', ssh_key_added: 'Schlüssel hinzugefügt', ssh_keys_n: function (n) { return n ? n + ' Schlüssel gespeichert' : 'Kein Schlüssel gespeichert'; }, err_ssh_key: 'Das ist kein öffentlicher SSH-Schlüssel (eine Zeile mit ssh-ed25519… oder ssh-rsa…).', err_ssh_closed: 'Öffne zuerst den Wartungszugang.',
    mqtt_label: 'Hausautomation (MQTT im Netzwerk)', mqtt_help: 'Für Home Assistant. Standardmäßig ausgeschaltet.', mqtt_host_l: 'Host', mqtt_port_l: 'Port', mqtt_user_l: 'Benutzer', mqtt_pass_l: 'Passwort',
    parent_label: 'Elterncode', parent_help: 'Ein vierstelliger Code schützt die Einstellungen vor Änderungen durch Kinder und Gäste (Wiedergabelisten löschen, WLAN, Updates).', parent_change: 'Code ändern', parent_prompt: 'Elterncode eingeben', parent_new: 'Vierstelliger Code', parent_cur: 'Bisheriger Code', parent_bad: 'Falscher Code', parent_reset: 'Code vergessen? Drehe die Lautstärke am Jooki ganz herunter. Halte dann das Titelrad 10 Sekunden nach links (◀).',
    parent_remember: 'Code auf diesem Telefon oder Computer merken', parent_needed: 'Nichts wurde geändert: Dafür braucht es den Elterncode',
    parent_remembered: 'Dieses Telefon oder dieser Computer kennt den Code', parent_forget: 'Hier wird der Code nie abgefragt. Tippen, um ihn zu vergessen.', parent_forgotten: 'Hier vergessen: Der Code wird wieder abgefragt',
    flat_tok: 'Flacher Chip', thanks_tok: 'Danke-Chip', own_hint: 'Dieser Chip ist eine eigene Figur. Gib ihm einen Namen, ein Bild und eine Wiedergabeliste.', make_token: 'Zu einem echten Jooki-Chip machen', make_token_tip: 'Dann hält das Wegnehmen die Wiedergabe an, und er funktioniert zweimal hintereinander. Mit einem Android-Handy oder einer NFC-App.', flat_shared_hint: 'Flache Chips ohne eigene Wiedergabeliste starten diese hier.',
    lib_pick: 'Bild auswählen', lib_search_ph: 'Suchen: Katze, Rakete, Schlafen…', lib_loading: 'Bilder werden geladen…', lib_fail: 'Die Bilder konnten nicht geladen werden. Versuche es erneut.', lib_none: function (q) { return 'Kein Bild für „' + q + '“.'; }, lib_n: function (n) { return n + (n === 1 ? ' Bild' : ' Bilder'); }, lib_set: function (n) { return 'Bild ausgewählt: ' + n; },
    s_sound: 'Lautstärke und Kopfhörer', s_play: 'Wiedergabe', s_buttons: 'Jooki-Tasten', s_links: 'Verbindungen', s_listen: 'Wiedergabe', s_bt: 'Lautsprecher oder Kopfhörer', hp_wired: 'Kopfhörer erkannt', hp_wired_sub: 'Mit einem USB-C-auf-Klinke-Adapter ohne eingebauten Chip', hp_force: 'Ton auf den Kopfhörer', hp_force_sub: 'Beim Laden erkennt der Jooki keinen Kopfhörer. Eingeschaltet lädt er nicht.', hp_yes: 'Ja', hp_no: 'Nein', hp_boost: 'Lautere Kopfhörer', hp_boost_sub: 'Vor dem Aufsetzen die Lautstärke herunterdrehen', hp_boost_kids: 'Funktioniert nur bei ausgeschaltetem Kindermodus', s_upnp: 'Aus anderen Apps abspielen', s_upnp_sub: 'UPnP / DLNA im heimischen WLAN: BubbleUPnP, mconnect, Musikserver', s_none: 'Keine', s_night_trip: 'Schlafenszeit und Reisen', s_general: 'Allgemein', s_advanced: 'Erweitert', s_on: 'Ein', s_off: 'Aus', s_uptodate: 'Aktuell', s_avail: function (v) { return v + ' verfügbar'; }, s_storage_free: 'frei', s_open: 'Offen', s_closed: 'Geschlossen', s_home: 'Hausautomation', s_home_sub: 'Home Assistant', s_addr: 'Weitere Adressen', s_addr_sub: 'Namen aus deinem eigenen DNS', addr_help: 'Um diese Seite mit einem Namen aus deinem eigenen DNS zu öffnen, einer pro Zeile. Namen auf .local, .lan, .home oder .internal funktionieren immer.', addr_bad: 'Bis zu 5 Namen, z. B. jooki.example.com', s_maint: 'Wartungszugang', s_maint_sub: 'SSH für Technikinteressierte',
    disc_add: 'Alben hinzufügen', disc_drop: 'Albumordner hier ablegen: Jeder Ordner wird eine Wiedergabeliste', disc_hint: function (k) { return 'FLAC-, WAV- und M4A-Dateien werden vor der Übertragung auf deinem Computer in MP3 mit ' + k + ' kbps umgewandelt.'; }, converting: function (k) { return 'Wird in MP3 mit ' + k + ' kbps umgewandelt'; }, queued_conv: function (k) { return 'Wartet (Umwandlung in MP3 mit ' + k + ' kbps)'; }, up_too_long: 'Zu lang zum Umwandeln (über eine Stunde): in Kapitel teilen oder vorher in MP3 umwandeln', up_conv_fail: 'Dieser Browser konnte die Datei nicht lesen (versuche Chrome oder Firefox auf einem Computer)', disc_progress: function (d, n) { return d + ' / ' + n + ' Titel'; }, disc_errors: function (n) { return n + (n === 1 ? ' Titel konnte' : ' Titel konnten') + ' nicht übertragen werden'; }, disc_created: function (n) { return 'Wiedergabeliste erstellt: ' + n; },
    story_rec: 'Geschichte aufnehmen', story_default: 'Meine Geschichte', story_got: function (n) { return 'Geschichte empfangen: ' + n; }, story_book: 'Eine Geschichte: Diese Wiedergabeliste ist jetzt ein Hörbuch', story_open: 'Geschichte öffnen', story_open_sub: 'Eine als Datei empfangene Geschichte', story_file_bad: 'Diese Datei ist keine Geschichte aus Jookistory', story_token_t: 'Welche Figur startet diese Geschichte?', story_token_help: 'Stelle sie jetzt auf den Jooki oder wähle sie unten aus.', token_live: 'Warte auf eine Figur auf dem Jooki…', token_seen: function (n) { return 'Figur erkannt: ' + n; }, later: 'Später', cover_set: function (n) { return 'Das Titelbild ist jetzt das Bild von ' + n; }, labels_btn: 'Etiketten drucken', labels_t: 'Etiketten für die Bücher', labels_size: 'Größe', print: 'Drucken', labels_help: 'Ein Etikett pro Chip. Drucken, ausschneiden und auf das jeweilige Buch über den NFC-Aufkleber kleben. Dann das geschlossene Buch auf den Jooki legen und ausprobieren.', labels_none: 'Noch kein eigener Chip. Lege zuerst einen flachen Chip oder NFC-Aufkleber auf den Jooki.',
    s_mp3: 'MP3-Qualität', s_mp3_sub: 'Für übertragene FLAC-, WAV- und M4A-Dateien', s_mp3_192: '192 kbps — kleinste Dateien', s_mp3_256: '256 kbps — empfohlen', s_mp3_320: '320 kbps — höchste Qualität', s_mp3_foot: 'FLAC-, WAV- und M4A-Dateien werden vor der Übertragung auf deinem Computer oder Handy in MP3 umgewandelt. Ein Album braucht so etwa ein Drittel des Speicherplatzes. 256 kbps reichen für den Jooki und Bluetooth-Kopfhörer gut aus. Diese Auswahl gilt nur auf diesem Gerät.',
    s_chip: 'WLAN mit mehreren Zugangspunkten', s_chip_sub: 'Eine neue Version des WLAN-Chips, zum Ausprobieren',
    chip_intro: 'Mehrere WLAN-Zugangspunkte mit demselben Namen zu Hause (Mesh, Repeater)? Der Jooki bleibt gern beim entfernten. Die neue Version seines WLAN-Chips wechselt von selbst zum nächsten.',
    chip_safe: 'Es ist ein Test, etwa 15 Minuten. Wenn der Chip oder das WLAN nicht stimmt, kehrt der Jooki von selbst zur ursprünglichen Version zurück. Lassen Sie ihn so lange am Ladegerät und im WLAN: Er startet von selbst ein- oder zweimal neu.',
    chip_orig: 'Ursprüngliche Version', chip_trying: 'Neue Version wird getestet…', chip_new: 'Neue Version in Betrieb', chip_going_back: 'Zurück zur ursprünglichen Version…',
    chip_failed: 'Die ursprüngliche Version konnte nicht zurückgespielt werden. Schreiben Sie uns auf GitHub, wir helfen.', chip_damaged: 'Eine Datei war beschädigt: Nichts wurde geändert.',
    chip_dl: 'Wird heruntergeladen…', chip_check: 'Prüfen, ob alles bereit ist…', chip_restart: 'Der Jooki startet neu. Lassen Sie ihn an: Diese Seite kommt in ein paar Minuten von selbst zurück.',
    chip_refused: 'Jetzt nicht, nichts wurde geändert:', chip_unavailable: 'Dieser Jooki kann das nicht.',
    chip_try: 'Neue Version ausprobieren', chip_try_sure: 'Ja, ausprobieren', chip_back: 'Zurück zur ursprünglichen Version',
    chip_newer: 'Eine neuere Version ist bereit: Sie können sie genauso ausprobieren',
    s_theme: 'Darstellung', s_theme_auto: 'Automatisch', s_theme_light: 'Hell', s_theme_dark: 'Dunkel', s_theme_foot: 'Automatisch folgt der Darstellung des Handys. Diese Auswahl gilt nur auf diesem Handy.', s_party: 'Lichterspiel', s_party_sub: function (l) { return 'Alle Farben der Lichter · ' + l; }, s_party_done: 'Schau auf deinen Jooki!', s_wifi_net: 'Netzwerk', s_wifi_signal: 'Signal', s_wifi_drops: 'Unterbrechungen seit dem Start', s_wifi_page: 'Adresse der Seite', s_wifi_change: 'Netzwerk ändern', s_air_for: 'Für wie lange?', s_lang_foot: 'Sprache dieser Seite auf diesem Handy.', s_connect_info: 'Verbindungsdaten', s_night_hours: 'Zeiten', s_night_during: 'Während der Nacht', s_update: 'Update', colon: ': '
  };
  T.nl = {
    s_lights: 'Lampjes', s_lights_set: 'Kerstboom en kleuren', s_lights_set_sub: 'Hoe lang, met het hart, de kleuren van de lampjes',
    party_stop: 'Kerstboom stoppen', party_always: 'Tot je hem stopt', n_sec: function (n) { return n + ' s'; }, n_min: function (n) { return n + ' min'; },
    party_len: 'Hoe lang', party_heart: 'Het hart start en stopt hem', party_foot: 'Kinderen kunnen hem zelf starten en stoppen met het hart: zet bij Knoppen van de Jooki Twee keer op het hart aan, of kies Kerstboom voor de korte druk. ’s Nachts is hij gedimd.',
    colours: 'Kleuren van de lampjes', col_ring: 'Ring, als er niets speelt', col_dots: 'Lampjes opzij, wifi verbonden', col_token: 'Een figuurtje erop', col_start: 'Aanzetten', col_off: 'Uitzetten',
    col_usual: 'De eigen kleur van de Jooki', col_back: 'Gewoon', colours_foot: 'Waarschuwingen houden hun kleur: oranje zonder wifi, rood of geel knipperen.',
    heart_double: 'Twee keer op het hart: kerstboom', heart_double_sub: 'Twee snelle drukken starten of stoppen hem, wat de korte druk ook doet. De korte druk wacht dan een halve seconde',
    pl_volume: 'Volume van deze afspeellijst', pl_volume_help: 'Voor een afspeellijst die harder of zachter is dan de andere.', plv_m20: 'Veel zachter', plv_m10: 'Zachter', plv_0: 'Zoals altijd', plv_p10: 'Harder', plv_p20: 'Veel harder',
    pl_lights: 'Lampjes tijdens het afspelen', pl_colour: 'Kleur', fx_none: 'Gewoon', fx_colour: 'Eén kleur', fx_breathe: 'Ademen', fx_rainbow: 'Regenboog', fx_tree: 'Kerstboom',
    playlists: 'Afspeellijsten', tokens: 'Figuurtjes', library: 'Bibliotheek', settings: 'Instellingen',
    connecting: 'Verbinden met de Jooki…', connected: 'Verbonden', offline: 'Offline',
    offline_long: 'De Jooki antwoordt niet. Controleer of hij aanstaat en op dezelfde wifi zit. Er wordt automatisch opnieuw geprobeerd…',
    retry: 'Opnieuw proberen',
    new_playlist: 'Nieuwe afspeellijst', create: 'Aanmaken', cancel: 'Annuleren', save: 'Opslaan', close: 'Sluiten',
    name: 'Naam', playlist_name_ph: 'Bijv. Slaapliedjes',
    n_tracks: function (n) { return n + (n === 1 ? ' nummer' : ' nummers'); },
    audiobook: 'Luisterboek', audiobook_help: 'Gaat altijd verder waar het gestopt is, nooit in willekeurige volgorde.',
    no_token: 'Geen figuurtje', choose_token: 'Kies het personage', token_for: 'Personage dat deze afspeellijst start',
    token_help: 'Elk figuurtje van hetzelfde personage start deze afspeellijst (bijv. alle zwarte draken), behalve die met een eigen lijst.',
    used_by: function (t) { return 'bij “' + t + '”'; },
    token_moved: function (t) { return 'Dit personage startte “' + t + '”. Voortaan start het deze afspeellijst.'; },
    play: 'Afspelen', pause: 'Pauze', next: 'Volgende', prev: 'Vorige',
    add_files: 'Bestanden toevoegen', from_library: 'Uit de bibliotheek', web_radio: 'Webradio',
    delete_playlist: 'Afspeellijst verwijderen',
    delete_playlist_q: function (t) { return '“' + t + '” verwijderen?'; },
    delete_playlist_text: 'De afspeellijst wordt verwijderd. De nummers blijven op de Jooki (onder “Ongebruikt”).',
    delete: 'Verwijderen', rename: 'Hernoemen',
    empty_playlist: 'Deze afspeellijst is leeg.', empty_playlist_hint: 'Voeg bestanden toe vanaf je telefoon of computer, of nummers die al op de Jooki staan.',
    drop_here: 'Sleep audiobestanden hierheen', removed_from: 'Uit de afspeellijst gehaald', undo: 'Ongedaan maken',
    playlist_missing: 'Deze afspeellijst bestaat niet meer.', back: 'Terug',
    no_playlists: 'Nog geen afspeellijst.',
    unused_banner: function (n) { return n + (n === 1 ? ' nummer staat' : ' nummers staan') + ' in geen enkele afspeellijst.'; },
    see: 'Bekijken',
    all: 'Alles', unused: 'Ongebruikt', search: 'Zoeken', in_playlists: 'In: ', in_none: 'In geen enkele afspeellijst',
    add_to: 'Toevoegen aan…', selected: function (n) { return n + ' geselecteerd'; },
    select_all: 'Alles selecteren', select_none: 'Selectie opheffen',
    delete_forever: 'Van de Jooki verwijderen',
    delete_forever_q: function (n) { return n + (n === 1 ? ' nummer' : ' nummers') + ' definitief verwijderen?'; },
    delete_forever_text: 'De bestanden worden van de Jooki gewist. Dit kan niet ongedaan worden gemaakt.',
    deleted: 'Verwijderd', choose_playlist: 'Kies een afspeellijst', added: function (n) { return n + (n === 1 ? ' nummer toegevoegd' : ' nummers toegevoegd'); },
    already_in: 'zit er al in', add: 'Toevoegen', add_n: function (n) { return n + ' toevoegen'; },
    library_empty: 'Geen nummers op de Jooki.', unused_empty: 'Elk nummer zit in een afspeellijst.',
    radio: 'Radio', radio_title: 'Een webradio toevoegen', radio_name: 'Naam van de radio', radio_url: 'Streamadres (http:// of https://)',
    radio_url_bad: 'Het adres moet beginnen met http:// of https://',
    tokens_intro: 'Elk personage start één afspeellijst, dezelfde voor al zijn figuurtjes. Heb je meerdere figuurtjes van één personage, dan kan elk ook een eigen lijst krijgen.', tok_as_char: 'Dezelfde als zijn personage', tok_this: 'Dit figuurtje start', tok_mine: function (n) { return 'Gestart door ' + n + '. Dat kun je wijzigen bij Figuurtjes.'; }, tok_apart: function (n) { return 'Niet voor ' + n + ': met een eigen afspeellijst (zie Figuurtjes).'; }, tk_figure: 'Personages', tk_colour: 'Gekleurde figuurtjes', tk_own: 'Platte figuurtjes en tags',
    tokens_hint: 'Zet een figuurtje op de Jooki om het hier te zien.',
    nfc_tag: 'NFC-tag', foreign_hint: 'Een ander NFC-voorwerp (een amiibo, een sticker) verschijnt hier ook als je het erop zet: het start zijn afspeellijst, maar eraf halen pauzeert niet, en twee na elkaar hebben vaak een echt Jooki-figuurtje ertussen nodig. Gebruik de knop om te pauzeren.',
    launches: 'Start', none_dash: '— Geen afspeellijst —',
    token_n: function (n) { return 'Figuurtje ' + n; }, token_name_ph: 'Bijnaam (optioneel)', tag_name_ph: 'Naam van deze tag (om ze uit elkaar te houden)',
    tok_search_ph: 'Zoek een figuurtje op naam', tok_no_match: 'Geen figuurtje met die naam.',
    photo_btn: 'Mijn foto', photo_remove: 'Plaatje weghalen', ed_title: 'De foto van het figuurtje',
    ed_hint: 'Tik op een zone om die weg te halen (toverstaf). Sleep om te verplaatsen.', ed_bg: 'Achtergrond weghalen',
    ed_tol: 'Tolerantie', ed_rot: 'Draaien', ed_zoom: 'Zoom', ed_undo: 'Laatste ongedaan maken', ed_reset: 'Opnieuw beginnen', ed_save: 'Opslaan',
    ed_sending: 'Foto wordt verstuurd…', photo_fail: 'De foto kon niet worden opgeslagen.', photo_bad: 'Dit bestand is geen leesbare afbeelding.',
    pl_shared: function (pl, n) { return '“' + pl + '” wordt al gestart door ' + n + '. Delen of hierheen verplaatsen?'; }, pl_share: 'Delen', pl_move: 'Hierheen verplaatsen',
    on_jooki: 'Op de Jooki',
    forget: 'Vergeten', forget_q: 'Dit figuurtje vergeten?',
    forget_text: 'Het verdwijnt uit de lijst en komt terug zodra het weer gebruikt wordt. Een eigen afspeellijst raakt het kwijt; die van het personage verandert niet.',
    saved: 'Opgeslagen', no_tokens: 'Nog geen bekend figuurtje.',
    device_name: 'Naam', battery: 'Batterij', charging: 'aan het opladen', plugged: 'aangesloten',
    name_title: 'Naam van de Jooki op het netwerk',
    name_help: function (f) { return 'Kleine letters, cijfers en koppeltekens. De pagina wordt bereikbaar op naam.local. Laat leeg om terug te gaan naar de oorspronkelijke naam (' + f + ').'; },
    name_invalid: 'Alleen kleine letters, cijfers en koppeltekens (maximaal 32), geen koppelteken aan het begin of einde.',
    name_done: function (n) { return 'De Jooki heet nu ' + n; },
    name_text: function (u) { return 'De pagina staat nu op ' + u + ' — het oude adres antwoordt niet meer. Sla deze link op als bladwijzer. Spotify toont de nieuwe naam na de volgende herstart.'; },
    name_open: 'Het nieuwe adres openen',
    wifi: 'Wifi', ip: 'IP-adres', storage: 'Opslag', version: 'Versie',
    heart_shutdown_help: 'Uitschakelen: driemaal kort rood knipperen, zonder geluid.',
    heart_press: 'Kort op het hart drukken', heart_press_sub: 'Twee seconden ingedrukt zet het de Jooki nog steeds uit', heart_press_sub5: 'Vijf seconden ingedrukt zet het de Jooki uit', heart_none: 'Niets', heart_next: 'Volgend nummer', heart_pause: 'Pauze / afspelen', heart_party: 'Kerstboom (nog eens om te stoppen)',
    continue_token: 'Blijven afspelen als een figuurtje wordt weggehaald', continue_token_sub: 'Voor Jooki-figuurtjes en kaarten',
    off_token: 'Uitschakelen als het figuurtje wordt weggehaald', off_token_sub: 'Als er niets speelt en er niet op tijd een figuurtje wordt teruggezet', off_token_both: 'Als de muziek is afgelopen en er niet op tijd een figuurtje wordt teruggezet',
    knob_mode: 'De knop voor nummers', knob_mode_sub: 'Helemaal gedraaid, of halverwege vastgehouden', knob_song: 'Volgend / vorig nummer', knob_both: 'Nummers, en halverwege: spoelen', knob_restart: 'Links vasthouden 3 s: terug naar het begin', knob_restart_sub: 'Kort draaien blijft volgend / vorig nummer. Een luisterboek vergeet waar het was.', knob_restart_wind: 'Niet met „Spoelen in het nummer”: vasthouden spoelt.', knob_wind: 'Spoelen in het nummer',
    toy_safe: 'Begrensd volume (kindermodus)', toy_safe_sub: 'Vaste fabriekslimiet. Te zacht? Zet hem uit en kies je eigen maximum.',shuffle: 'Willekeurig', repeat: 'Herhalen', repeat_one: 'Dit nummer herhalen', pl_settings: function (v) { return 'Zoals in Instellingen (' + v + ')'; }, rep_all: 'Alle nummers', rep_one: 'Dit nummer', modes_sub: 'Voor afspeellijsten zonder eigen keuze', back15: '15 seconden terug', fwd15: '15 seconden vooruit',
    volume_test: 'Testen',
    volume_testing: 'Bezig met testen…',
    volume_test_help: 'Een korte toon op de Jooki. Andere actieve volumegrenzen blijven gelden.',
    volume_test_kids_off: 'Zet de kindermodus aan om te testen.',
    volume_test_level: function (p) { return 'Test op ' + p + ' %'; },
    volume_test_busy: 'Wacht tot het afspelen klaar is.',
    volume_test_muted: 'Zet eerst het geluid van de Jooki weer aan.',
    volume_test_failed: 'De testtoon kon niet worden afgespeeld. Probeer het opnieuw.',
    volume_test_unavailable: 'Deze volumetest is momenteel niet beschikbaar.',
    max_volume: 'Maximumvolume', max_volume_help: 'Je eigen grens, voor luidspreker en koptelefoon: de knop gaat hier niet boven. 100 % = geen grens.', toy_safe_maxvol: 'Maximumvolume in kindermodus', toy_safe_maxvol_help: 'Vervangt de vaste fabriekslimiet. Dezelfde globale volumeschaal als de nachtmodus; de laagste grens geldt. Het gevraagde volume blijft bewaard.',
    random_start: 'Met een willekeurig nummer beginnen', random_start_help: 'Voor muziekafspeellijsten, ook Spotify. Luisterboeken bewaren hun positie.',
    lights_off: 'Alle lampjes altijd uit',
    night_lights_off: 'Alle lampjes ’s nachts uit', night_lights_off_help: 'Uit tijdens de ingestelde uren, daarna weer aan.',
    night_dim_help: 'De diminstelling blijft bewaard en geldt als de lampjes aan zijn.',
    language: 'Taal', power_off: 'De Jooki uitzetten', power_off_q: 'De Jooki uitzetten?',
    power_off_text: 'Je moet op de knop drukken om hem weer aan te zetten.', power_off_done: 'De Jooki gaat uit…',
    air_title: 'Vliegtuigmodus',
    air_help: 'Zet de wifi en bluetooth van de Jooki een tijdje uit. Figuurtjes en muziek werken gewoon. Ondertussen kan deze pagina hem niet bereiken.',
    air_h: function (n) { return n + ' u'; },
    air_morning: function (h) { return 'Tot de ochtend (' + h + ')'; }, air_boot: 'Tot hij uit- en weer aangezet wordt',
    air_btn: 'Wifi en bluetooth uitzetten', air_q: 'De Jooki in vliegtuigmodus zetten?',
    air_text: function (w) { return 'Wifi en bluetooth komen terug ' + w + '. En hoe dan ook: de Jooki uit- en weer aanzetten brengt de wifi terug. Ondertussen kan deze pagina de Jooki niet bereiken; figuurtjes en muziek gaan gewoon door.'; },
    air_at: function (h) { return 'om ' + h; }, air_next_start: 'bij de volgende start',
    air_sent: 'De Jooki gaat in vliegtuigmodus…',
    air_offline: function (w) { return 'De Jooki staat in vliegtuigmodus: de wifi komt terug ' + w + '. Figuurtjes en muziek werken. Wil je hem eerder terug, zet de Jooki dan uit en weer aan.'; },
    air_back: 'De Jooki is terug op de wifi.',
    bt_help: 'Zet de speaker of koptelefoon aan en in koppelmodus (meestal: de bluetoothknop ingedrukt houden tot het lampje snel knippert). Zoek dan.',
    bt_search: 'Zoeken', bt_searching: 'Zoeken… (15 seconden)', bt_connect: 'Verbinden', bt_connecting: 'Verbinden…',
    bt_none: 'Niets gevonden. Kijk of de speaker knippert in koppelmodus en zoek opnieuw.',
    bt_failed: 'Verbinden is niet gelukt. Zet de speaker opnieuw in koppelmodus en probeer het nog eens.',
    bt_on: function (n) { return 'Het geluid speelt op: ' + n; },
    bt_on_help: 'Gaat de speaker uit, dan komt het geluid terug op de Jooki. Zet je hem weer aan, dan verbindt de Jooki vanzelf opnieuw.',
    bt_off_btn: 'Deze speaker niet meer gebruiken', bt_off_q: 'Deze speaker niet meer gebruiken?',
    bt_off_text: 'Het geluid komt terug op de Jooki en hij verbindt niet meer vanzelf met deze speaker.',
    bt_air: 'Bluetooth staat uit tijdens de vliegtuigmodus.', bt_unnamed: 'Apparaat zonder naam',
    bt_known: 'Eerder gebruikt: gewoon aanzetten, koppelmodus is niet nodig',
    nothing_playing: 'Er speelt niets', nothing_hint: 'Zet een figuurtje neer of kies een afspeellijst',
    sp_save: 'Deze afspeellijst opslaan', sp_save_title: 'Deze Spotify-muziek opslaan',
    sp_save_help: 'De Jooki maakt er een afspeellijst van. Met een figuurtje speel je ze weer af door het erop te zetten, ook zonder telefoon. Met “Geen figuurtje” start je ze vanaf deze pagina. Het Spotify-account moet met de Jooki verbonden blijven.',
    sp_pick_char: 'Kies een figuurtje, of “Geen figuurtje”', sp_saving: 'Spotify slaat op…',
    sp_saved_none: function (n) { return 'Klaar: “' + n + '” staat bij je afspeellijsten'; },
    sp_saved: function (c, n) { return 'Klaar: ' + c + ' speelt „' + n + '”'; },
    sp_timeout: 'Spotify antwoordde niet. Speel de muziek opnieuw af in de Spotify-app en probeer het nog eens.',
    err_sp_not_playing: 'Speel eerst de muziek op de Jooki af vanuit de Spotify-app.',
    sp_resume: 'Verdergaan waar het stopte', sp_resume_help: 'Zet het figuurtje terug en de afspeellijst speelt verder waar ze stopte, een paar seconden eerder, ook na een ander figuurtje of een herstart. Uit: ze begint telkens opnieuw bij het begin.', sp_playlist: 'Spotify-afspeellijst', sp_playlist_help: 'Deze afspeellijst speelt vanuit Spotify: er kunnen geen bestanden aan worden toegevoegd. Om de muziek te veranderen, speel ze af in Spotify en zet ze opnieuw op het figuurtje.',
    s_sp: 'Spotify', sp_set: 'Ingesteld', sp_unset: 'Niet ingesteld', sp_guest_v: 'Ander account',
    sp_own_t: 'Spotify is ingesteld', sp_own: 'Figuurtjes spelen op het eigen account van de Jooki, ook na een herstart.',
    sp_guest_t: 'Er speelt een ander account', sp_guest: 'Op dit moment speelt de Jooki voor een ander Spotify-account. Bij de volgende herstart gaat hij terug naar zijn eigen account, en dan spelen de figuurtjes daarop.',
    sp_none_t: 'Nog geen Spotify-account', sp_none: 'Kies in de Spotify-app de Jooki in de lijst met apparaten: dat account wordt het eigen account van de Jooki, ook na een herstart.',
    sp_acc_own: 'Account van de Jooki', sp_acc_now: 'Speelt nu', sp_acc_help: 'Dit is de gebruikersnaam die de Spotify-app toont onder Instellingen → Account.',
    sp_change: 'Account van de Jooki wijzigen', sp_change_q: 'Spotify-account wijzigen?',
    sp_change_text: 'De Jooki vergeet zijn Spotify-account. Kies daarna in de Spotify-app de Jooki vanaf het account dat je wilt: dat wordt het eigen account van de Jooki, ook na een herstart.',
    sp_change_btn: 'Account vergeten', sp_change_done: 'Klaar. Kies nu de Jooki in de Spotify-app.',
    sp_why: 'Spotify onthoudt alleen het eerste account dat de Jooki instelt. Een ander account kan erop spelen, maar alleen tot de volgende herstart.',
    s_wd: 'Muziekserver', wd_root: 'Muziek',
    wd_intro: 'Verbind een WebDAV-server (Nextcloud, ownCloud, Synology…): de Jooki leest je nummers er zelf van, zonder de telefoon.',
    wd_url: 'Serveradres', wd_user: 'Gebruikersnaam', wd_pass: 'Wachtwoord',
    wd_pass_help: 'Het wachtwoord blijft alleen op de Jooki, in een bestand dat alleen hij kan lezen. Het verlaat nooit je huis en verschijnt nergens in de app.',
    wd_connect: 'Verbinden', wd_connecting: 'Verbinden met de server…',
    wd_bad: 'Vul het adres (https://…), de gebruikersnaam en het wachtwoord in.',
    wd_connected: 'Server verbonden', wd_up: 'Bovenliggende map', wd_loading: 'Map wordt gelezen…',
    wd_timeout: 'De server antwoordde niet. Controleer het adres en het netwerk en probeer opnieuw.',
    wd_unreachable: 'Server onbereikbaar of aanmelding geweigerd. Controleer het adres en het wachtwoord.',
    wd_empty: 'Hier staan geen nummers of mappen.',
    wd_add: function (n) { return n + (n > 1 ? ' nummers' : ' nummer') + ' aan een afspeellijst toevoegen'; },
    wd_add_lib: function (n) { return n + (n > 1 ? ' nummers' : ' nummer') + ' aan de bibliotheek toevoegen'; },
    wd_added_lib: function (n) { return n ? n + (n > 1 ? ' nummers toegevoegd' : ' nummer toegevoegd') + ' aan de bibliotheek.' : 'Staat al in de bibliotheek.'; },
    wd_adding: 'Bezig met toevoegen…',
    wd_added: function (n) { return n + (n > 1 ? ' nummers toegevoegd' : ' nummer toegevoegd') + ' aan een nieuwe afspeellijst.'; },
    wd_add_err: 'Kan deze map niet toevoegen. Probeer opnieuw.',
    wd_new: 'Nog een server toevoegen',
    wd_disc: 'Server loskoppelen', wd_disc_q: 'Server loskoppelen?',
    wd_disc_text: 'De Jooki vergeet het adres en het wachtwoord. Al gemaakte afspeellijsten blijven, maar hun nummers kunnen pas weer afspelen als de server opnieuw is verbonden.',
    wd_why: 'De Jooki houdt het adres en wachtwoord voor zich en haalt elk nummer rechtstreeks van je server wanneer het speelt.',
    live: 'Live', volume: 'Volume',
    uploading: 'Uploaden', processing: 'Verwerken op de Jooki…', done: 'Toegevoegd', queued: 'Wachten',
    up_too_small: 'Leeg of te klein bestand', up_no_space: 'Niet genoeg ruimte over op de Jooki',
    up_net: 'Upload mislukt (verbinding verbroken?)', up_type: 'Dit bestand is geen ondersteund audioformaat', up_unreadable: 'Bestand niet leesbaar. Op Google Drive? Download het eerst naar de telefoon',
    up_fail: 'De Jooki kon dit bestand niet toevoegen', up_timeout: 'Geen antwoord van de Jooki',
    uploads_running: 'Er zijn uploads bezig. Als je de pagina verlaat, stoppen ze.',
    clear_done: 'Voltooide uploads verbergen',
    up_retrying: function (n, m) { return 'Verbinding verbroken, opnieuw proberen (' + n + '/' + m + ')…'; }, up_retry: 'Opnieuw',
    wifi_good: 'Goed signaal', wifi_fair: 'Matig signaal', wifi_weak: 'Zwak signaal',
    wifi_advice: 'Zet de Jooki dichter bij een wifi-toegangspunt. Muziek werkt zonder wifi: alleen deze pagina en uploads hebben het nodig.',
    wifi_bt: 'Verhuisd, nieuwe router, nieuw wachtwoord? Verbind hem opnieuw via bluetooth vanaf een Android-telefoon of een computer: ',
    wifi_bt_name: function (n) { return 'In de lijst heet hij ' + n + '.'; },
    err_readonly: 'Niet mogelijk bij ongebruikte nummers.',
    err_internal: 'De Jooki liep tegen een fout aan. Probeer het opnieuw.',
    err_empty_title: 'De naam mag niet leeg zijn.',
    err_radio: 'Ongeldig radioadres.',
    err_gone: 'Dit item bestaat niet meer.',
    err_generic: 'De Jooki heeft de actie geweigerd.',
    err_unknown_char: 'Onbekend personage.',
    files_hint: 'MP3, M4A, OGG, FLAC, WAV…',
    open_player: 'De speler openen',
    web_page: 'pagina', upd_check: 'Controleren op updates', upd_checking: 'Controleren…',
    upd_uptodate: 'Je Jooki is up-to-date.', upd_offline: 'GitHub is niet bereikbaar (is de Jooki online?).',
    upd_available: function (v) { return 'Nieuwe versie ' + v + ' beschikbaar'; }, upd_now: 'Nu bijwerken',
    upd_q: function (v) { return 'Bijwerken naar OpenJooki ' + v + '?'; },
    upd_text: 'De Jooki downloadt de nieuwe versie en start vanzelf opnieuw: reken op 10 tot 20 minuten. Laat hem aangesloten. Je muziek en figuurtjes blijven bewaard, en hij gaat vanzelf terug naar de vorige versie als er iets misgaat.',
    upd_running: 'Bijwerken…', upd_keep: 'Laat de Jooki aangesloten. Deze pagina maakt vanzelf opnieuw verbinding.',
    upd_stuck: 'Gebeurt er al een tijdje niets? De Jooki verbreekt en herstelt de verbinding tijdens de update, en de telefoon kan de draad kwijtraken. Je kunt de pagina vernieuwen: dat stopt niets.',
    upd_reload: 'Pagina vernieuwen', upd_wait: 'De Jooki start nog opnieuw op. Probeer het over een minuut opnieuw.',
    upd_rebooting: 'De Jooki start opnieuw op met de nieuwe versie…', upd_done: function (v) { return 'Jooki bijgewerkt: OpenJooki ' + v; },
    upd_failed: 'De update is niet gelukt. Je Jooki is niet veranderd.', upd_banner: function (v) { return 'Update ' + v + ' beschikbaar'; },
    upd_see: 'Bekijken',
    upd_steps: ['Nieuwe versie zoeken', 'Downloaden', 'Download controleren', 'Installeren (laat de Jooki aangesloten)', 'Installatie controleren', 'Opnieuw opstarten met de nieuwe versie'],
    sleep_timer: 'Slaaptimer', sleep_off: 'Uit',
    sleep_min: function (n) { return n + ' min'; }, sleep_track: 'Einde van het hoofdstuk', sleep_song: 'Einde van het nummer',
    sleep_left: function (s) { return 'Stopt over ' + s; }, sleep_at_end: 'Stopt aan het einde van dit nummer',
    sleep_auto: 'automatisch (nachtmodus)', sleep_cancel: 'Timer annuleren',
    night_mode: 'Nachtmodus', night_help: 'In deze uren stopt elke luisterbeurt vanzelf, is het volume begrensd en zijn de lampjes gedimd.',
    night_from: 'Van', night_to: 'Tot', night_timer: 'Automatische timer', night_timer_none: 'Geen',
    night_maxvol: 'Maximaal volume', night_nolimit: 'geen limiet', night_dim: 'Gedimde lampjes',
    night_now: 'Nachtmodus is nu actief', night_next: function (h) { return 'Begint om ' + h; },
    night_clock: 'De Jooki haalt de tijd van het internet (inclusief zomertijd).',
    resume_at: function (c, s) { return 'Gaat verder bij hoofdstuk ' + c + (s ? ' · ' + s : ''); },
    resume_restart: 'Opnieuw vanaf het begin', resume_done: 'Gaat verder bij hoofdstuk 1',
    order_btn: 'Volgorde wijzigen', order_help: 'Houd de greep vast en schuif een lijst omhoog of omlaag.', order_done: 'Klaar', order_az: 'Terug naar A tot Z',
    sort: 'Sorteren', sort_title: 'De afspeellijst op volgorde zetten', sorted: 'Nummers terug op volgorde gezet',
    sort_by_name: 'Bestandsnaam (1, 2, 3…)', sort_by_title: 'Titel', sort_by_artist: 'Artiest', sort_by_album: 'Album', sort_by_duration: 'Duur',
    sort_again: 'Tik nog eens op hetzelfde criterium om de volgorde om te keren.', sort_preview: 'Voorbeeld van de nieuwe volgorde',
    sort_apply: 'Deze volgorde vastleggen', sort_same: 'De afspeellijst staat al in deze volgorde',
    my_jooki: 'Mijn Jooki', bytes: ['B', 'kB', 'MB', 'GB'],
    n_tokens: function (n) { return n + (n === 1 ? ' figuurtje' : ' figuurtjes'); },
    ssh_label: 'Onderhoudstoegang (SSH)', ssh_help: 'Voor knutselaars. Gaat na een uur vanzelf uit.',
    ssh_key_l: 'Openbare SSH-sleutel', ssh_key_help: 'Plak je openbare sleutel (één regel die begint met ssh-ed25519 of ssh-rsa). De Jooki bewaart hem, ook na een update.',
    ssh_key_add: 'Sleutel toevoegen', ssh_key_clear: 'Sleutels vergeten', ssh_key_added: 'Sleutel toegevoegd',
    ssh_keys_n: function (n) { return n ? (n + (n > 1 ? ' sleutels bewaard' : ' sleutel bewaard')) : 'Geen sleutel bewaard'; },
    err_ssh_key: 'Dit is geen openbare SSH-sleutel (één regel ssh-ed25519… of ssh-rsa…).', err_ssh_closed: 'Open eerst de onderhoudstoegang.',
    mqtt_label: 'Domotica (MQTT op het netwerk)', mqtt_help: 'Voor Home Assistant. Standaard uit.',
    mqtt_host_l: 'Host', mqtt_port_l: 'Poort', mqtt_user_l: 'Gebruiker', mqtt_pass_l: 'Wachtwoord',
    parent_label: 'Oudercode', parent_help: 'Een 4-cijferige code voorkomt dat kinderen en gasten instellingen wijzigen (afspeellijst verwijderen, wifi, een update starten).',
    parent_change: 'Code wijzigen',
    parent_prompt: 'Voer de oudercode in', parent_new: '4-cijferige code', parent_cur: 'Huidige code', parent_bad: 'Onjuiste code',
    parent_remember: 'De code onthouden op deze telefoon of computer', parent_needed: 'Er is niets veranderd: hiervoor is de oudercode nodig',
    parent_remembered: 'Deze telefoon of computer onthoudt de code', parent_forget: 'Hier wordt de code nooit gevraagd. Tik om hem te vergeten.', parent_forgotten: 'Hier vergeten: de code wordt weer gevraagd',
    parent_reset: 'Code vergeten? Zet op de Jooki het volume helemaal laag en houd dan de nummerknop 10 seconden naar links (◀).',
    flat_tok: 'Plat figuurtje', thanks_tok: 'Bedankt-figuurtje',
    own_hint: 'Dit figuurtje is een personage op zich: geef het een naam, een plaatje en een afspeellijst.',
    make_token: 'Er een echt Jooki-figuurtje van maken', make_token_tip: 'Dan pauzeert eraf halen, en werkt het twee keer na elkaar. Vanaf een Android-telefoon, of met een NFC-app.',
    flat_shared_hint: 'Platte figuurtjes die nog geen eigen afspeellijst hebben, starten deze.',
    lib_pick: 'Kies een plaatje', lib_search_ph: 'Zoek: kat, raket, slapen…', lib_loading: 'Plaatjes laden…',
    lib_fail: 'De plaatjes konden niet geladen worden. Probeer opnieuw.', lib_none: function (q) { return 'Geen plaatje voor “' + q + '”.'; },
    lib_n: function (n) { return n + (n > 1 ? ' plaatjes' : ' plaatje'); }, lib_set: function (n) { return 'Plaatje gekozen: ' + n; },
    s_sound: 'Volume en koptelefoon', s_play: 'Afspelen', s_buttons: 'Knoppen van de Jooki', s_links: 'Verbindingen', s_listen: 'Luisteren', s_bt: 'Speaker of koptelefoon', hp_wired: 'Koptelefoon gevonden', hp_wired_sub: 'Met een USB-C-naar-jack-adapter zonder chip', hp_force: 'Geluid naar de koptelefoon', hp_force_sub: 'Tijdens het laden ziet de Jooki geen koptelefoon. Aan: hij laadt dan niet.', hp_yes: 'Ja', hp_no: 'Nee', hp_boost: 'Luidere koptelefoon', hp_boost_sub: 'Zet het volume eerst lager voor je hem opzet', hp_boost_kids: 'Werkt alleen als Begrensd volume (kindermodus) uit staat', s_upnp: 'Afspelen vanuit andere apps', s_upnp_sub: 'UPnP / DLNA, via de wifi thuis: BubbleUPnP, mconnect, een muziekserver', s_none: 'Geen', s_night_trip: 'Bedtijd en reizen',
    s_general: 'Algemeen', s_advanced: 'Geavanceerd', s_on: 'Aan', s_off: 'Uit',
    s_uptodate: 'Bijgewerkt', s_avail: function (v) { return v + ' beschikbaar'; }, s_storage_free: 'vrij', s_open: 'Open', s_closed: 'Dicht',
    s_home: 'Domotica', s_home_sub: 'Home Assistant', s_addr: 'Andere adressen', s_addr_sub: 'Namen uit je eigen DNS', addr_help: 'Om deze pagina te openen met een naam uit je eigen DNS, één per regel. Namen op .local, .lan, .home of .internal werken altijd.', addr_bad: 'Maximaal 5 namen, zoals jooki.example.com', s_maint: 'Onderhoudstoegang', s_maint_sub: 'SSH, voor knutselaars',
    s_chip: 'Wifi met meerdere toegangspunten', s_chip_sub: 'Een nieuwe versie van de wifichip, om te proberen',
    chip_intro: 'Meerdere wifi-toegangspunten met dezelfde naam thuis (mesh, repeaters)? De Jooki blijft graag bij de verste. De nieuwe versie van zijn wifichip gaat vanzelf naar de dichtstbijzijnde.',
    chip_safe: 'Het is een proef, ongeveer 15 minuten. Als de chip of de wifi niet goed is, zet de Jooki vanzelf de oorspronkelijke versie terug. Laat hem intussen aan de oplader en op de wifi: hij start vanzelf een of twee keer opnieuw.',
    chip_orig: 'Oorspronkelijke versie', chip_trying: 'Nieuwe versie wordt geprobeerd…', chip_new: 'Nieuwe versie in gebruik', chip_going_back: 'Terug naar de oorspronkelijke versie…',
    chip_failed: 'De oorspronkelijke versie kon niet worden teruggezet. Schrijf ons op GitHub, we helpen je.', chip_damaged: 'Een bestand was beschadigd: er is niets veranderd.',
    chip_dl: 'Downloaden…', chip_check: 'Controleren of alles klaar is…', chip_restart: 'De Jooki start opnieuw. Laat hem aan: deze pagina komt over een paar minuten vanzelf terug.',
    chip_refused: 'Nu niet, er is niets veranderd:', chip_unavailable: 'Deze Jooki kan dat niet.',
    chip_try: 'Nieuwe versie proberen', chip_try_sure: 'Ja, proberen', chip_back: 'Terug naar de oorspronkelijke versie',
    chip_newer: 'Er is een nieuwere versie: je kunt die op dezelfde manier proberen',
    disc_add: 'Albums toevoegen', disc_drop: 'Sleep de mappen van je albums hierheen: elke map wordt een afspeellijst',
    disc_hint: function (k) { return 'FLAC-, WAV- en M4A-bestanden worden op je computer omgezet naar MP3 ' + k + ' kbps, voordat ze verstuurd worden.'; },
    converting: function (k) { return 'Omzetten naar MP3 ' + k + ' kbps'; }, queued_conv: function (k) { return 'Wachten (wordt omgezet naar MP3 ' + k + ' kbps)'; },
    up_too_long: 'Te lang om om te zetten (meer dan een uur): knip het in hoofdstukken, of maak er eerst een MP3 van', up_conv_fail: 'Deze browser kon dit bestand niet lezen (probeer Chrome of Firefox op een computer)',
    disc_progress: function (d, n) { return d + ' / ' + n + (n > 1 ? ' nummers' : ' nummer'); },
    disc_errors: function (n) { return n + (n > 1 ? ' nummers konden niet verstuurd worden' : ' nummer kon niet verstuurd worden'); },
    disc_created: function (n) { return 'Afspeellijst gemaakt: ' + n; },
    story_rec: 'Een verhaal opnemen', story_default: 'Mijn verhaal', story_got: function (n) { return 'Verhaal ontvangen: ' + n; },
    story_open: 'Een verhaal openen', story_open_sub: 'Een verhaal dat je als bestand kreeg', story_file_bad: 'Dit bestand is geen verhaal van Jookistory',
    story_token_t: 'Welk figuurtje start dit verhaal?', story_token_help: 'Zet het nu op de Jooki, of kies het hieronder.',
    token_live: 'Ik wacht op een figuurtje op de Jooki…', token_seen: function (n) { return 'Figuurtje gezien: ' + n; }, later: 'Later',
    cover_set: function (n) { return 'De kaft is nu het plaatje van ' + n; },
    labels_btn: 'De etiketten afdrukken', labels_t: 'Etiketten voor de boeken', labels_size: 'Grootte', print: 'Afdrukken',
    labels_help: 'Eén etiket per figuurtje. Druk af, knip uit, plak elk op zijn boek, over de NFC-sticker. Probeer dan: leg het dichte boek op de Jooki.',
    labels_none: 'Nog geen eigen figuurtje. Zet eerst een plat figuurtje of een NFC-sticker op de Jooki.',
    story_book:'Een verhaal: deze afspeellijst wordt een luisterboek',
    s_mp3: 'MP3-kwaliteit', s_mp3_sub: 'Voor de FLAC, WAV en M4A die je verstuurt', s_mp3_192: '192 kbps — het lichtst', s_mp3_256: '256 kbps — aanbevolen', s_mp3_320: '320 kbps — het fijnst',
    s_mp3_foot: 'FLAC-, WAV- en M4A-bestanden die naar de Jooki gaan, worden op je computer of telefoon omgezet naar MP3: een album neemt drie keer minder ruimte in. 256 kbps is ruim genoeg voor de luidspreker van de Jooki en een Bluetooth-koptelefoon. Deze keuze geldt alleen voor dit apparaat.',
    s_theme: 'Weergave', s_theme_auto: 'Automatisch', s_theme_light: 'Licht', s_theme_dark: 'Donker',
    s_theme_foot: 'Automatisch: zoals de telefoon. Deze keuze geldt alleen voor deze telefoon.',
    s_party: 'Kerstboom', s_party_sub: function (l) { return 'Alle kleuren van de lampjes · ' + l; }, s_party_done: 'Kijk naar je Jooki!',
    s_wifi_net: 'Netwerk', s_wifi_signal: 'Signaal', s_wifi_drops: 'Onderbrekingen sinds de start', s_wifi_page: 'Adres van de pagina',
    s_wifi_change: 'Ander netwerk', s_air_for: 'Hoe lang?', s_lang_foot: 'De taal van deze pagina op deze telefoon.',
    s_connect_info: 'Om te verbinden', s_night_hours: 'Uren', s_night_during: 'Tijdens de nacht', s_update: 'Update',
    colon: ': '
  };
  var LANGS = [['en', 'English'], ['fr', 'Français'], ['nl', 'Nederlands'], ['de', 'Deutsch']];
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  // Follow a supported browser language until this phone has saved a choice.
  var lang = lsGet('oj.lang') || (navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!T[lang]) lang = 'en';
  // Appearance, kept on this phone: 'auto' follows the phone, 'light' / 'dark' force it (app.css, html[data-theme])
  var THEMES = ['auto', 'light', 'dark'];
  var theme = lsGet('oj.theme');
  if (THEMES.indexOf(theme) < 0) theme = 'auto';
  function applyTheme() { if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', theme); }
  applyTheme();
  function setTheme(v) { theme = v; lsSet('oj.theme', v); applyTheme(); render(); }
  function t(k) {
    var v = T[lang][k];
    if (v === undefined) v = T.fr[k];   // French is the table kept complete; a hole then shows the key itself, so it is seen
    if (typeof v === 'function') return v.apply(null, Array.prototype.slice.call(arguments, 1));
    return v === undefined ? k : v;
  }

  /* ------------------------------------------------------------------ characters */
  var MEDIA = '/static/media/';
  // id, name in fr / en / nl / de (every page language: a missing column showed French to Dutch families), picture or colour
  var CHARS = [
    ['Jooki.Dragon', 'Dragon', 'Dragon', 'Draak', 'Drache', 'dragon.cffed3d7.png'],
    ['Jooki.Fox', 'Renard', 'Fox', 'Vos', 'Fuchs', 'fox.ac721aec.png'],
    ['Jooki.Ghost', 'Fantôme', 'Ghost', 'Spook', 'Gespenst', 'ghost.c2a43882.png'],
    ['Jooki.Knight', 'Chevalier', 'Knight', 'Ridder', 'Ritter', 'knight.dc50962b.png'],
    ['Jooki.Whale', 'Baleine', 'Whale', 'Walvis', 'Wal', 'whale.da72da11.png'],
    ['Jooki.Black.Dragon', 'Dragon noir', 'Black dragon', 'Zwarte draak', 'Schwarzer Drache', 'dragon-black.27a71b2c.png'],
    ['Jooki.Black.Fox', 'Renard noir', 'Black fox', 'Zwarte vos', 'Schwarzer Fuchs', 'fox-black.7d23b82c.png'],
    ['Jooki.Black.Knight', 'Chevalier noir', 'Black knight', 'Zwarte ridder', 'Schwarzer Ritter', 'knight-black.d995170a.png'],
    ['Jooki.Black.Whale', 'Baleine noire', 'Black whale', 'Zwarte walvis', 'Schwarzer Wal', 'whale-black.74e936a9.png'],
    ['Jooki.White.Dragon', 'Dragon blanc', 'White dragon', 'Witte draak', 'Weißer Drache', 'dragon-white.921a8110.png'],
    ['Jooki.White.Fox', 'Renard blanc', 'White fox', 'Witte vos', 'Weißer Fuchs', 'fox-white.8f5e5c27.png'],
    ['Jooki.White.Knight', 'Chevalier blanc', 'White knight', 'Witte ridder', 'Weißer Ritter', 'knight-white.b0dd9a37.png'],
    ['Jooki.White.Whale', 'Baleine blanche', 'White whale', 'Witte walvis', 'Weißer Wal', 'whale-white.218d88b9.png'],
    ['G2.Orange', 'Jeton orange', 'Orange token', 'Oranje figuurtje', 'Oranger Chip', '#f28b24'],
    ['G2.DarkBlue', 'Jeton bleu foncé', 'Dark blue token', 'Donkerblauw figuurtje', 'Dunkelblauer Chip', '#23408e'],
    ['G2.Turquoise', 'Jeton turquoise', 'Turquoise token', 'Turquoise figuurtje', 'Türkiser Chip', '#22b2ad'],
    ['G2.Yellow', 'Jeton jaune', 'Yellow token', 'Geel figuurtje', 'Gelber Chip', '#f4c21b'],
    ['G2.Red', 'Jeton rouge', 'Red token', 'Rood figuurtje', 'Roter Chip', '#d7362c'],
    ['G2.Purple', 'Jeton violet', 'Purple token', 'Paars figuurtje', 'Lila Chip', '#7c4db4'],
    ['G2.Green', 'Jeton vert', 'Green token', 'Groen figuurtje', 'Grüner Chip', '#3ba555'],
    ['G2.Pink', 'Jeton rose', 'Pink token', 'Roze figuurtje', 'Rosa Chip', '#ec6ea6'],
    ['Jooki.Flat', 'Jeton plat', 'Flat token', 'Plat figuurtje', 'Flacher Chip', 'flat.5534d75d.png'],
    ['Jooki.ThankYou', 'Jeton Merci', 'Thank-you token', 'Bedankt-figuurtje', 'Danke-Chip', 'flat.5534d75d.png']
  ];
  var CHAR = {};
  CHARS.forEach(function (c, i) { CHAR[c[0]] = { id: c[0], fr: c[1], en: c[2], nl: c[3], de: c[4], art: c[5], order: i }; });
  function charInfo(id) {
    if (CHAR[id]) return CHAR[id];
    return { id: id, fr: id || '?', en: id || '?', nl: id || '?', de: id || '?', art: null, order: 999 };
  }
  // A token that is a character of its own (docs/23 §4): a foreign NFC tag "tag.<uid>" (amiibo,
  // sticker), a flat token "flat.<uid>" or a Thank-you token "thanks.<uid>" (one code for all of
  // them). Named by its nickname, else its kind + the end of its id; it can carry a picture.
  var OWN = { tag: 'nfc_tag', flat: 'flat_tok', thanks: 'thanks_tok' };
  function ownParts(id) { var m = /^(tag|flat|thanks)\.([0-9A-Fa-f]{14})$/.exec(id || ''); return m ? { kind: m[1], uid: m[2] } : null; }
  function ownUid(id) { var o = ownParts(id); return o ? o.uid : null; }
  function foreignUid(id) { var o = ownParts(id); return o && o.kind === 'tag' ? o.uid : null; }   // the ESP32 never says it was taken off
  function charName(id) {
    var o = ownParts(id);
    // the flat tokens of one batch differ only by the start of their id (04 03AA 6AE74C81, 04 333F 6AE74C81…)
    if (o) { var tk = S.db.tokens[o.uid]; return (tk && tk.name) || (t(OWN[o.kind]) + ' ' + (o.kind === 'tag' ? o.uid.slice(-4) : o.uid.slice(2, 6))); }
    var c = charInfo(id); return c[lang] || c.fr;
  }
  // a token's picture: "lib:<id>" = the page's library (tokimg/), else the photo's own address
  function tokImgSrc(v) {
    v = String(v || '');
    if (/^lib:[a-z0-9_]+$/.test(v)) return '/tokimg/' + v.slice(4) + '.webp';
    return /^\/artwork\/tok_[0-9A-Fa-f]+\.png\?v=\d+$/.test(v) ? v : null;
  }
  function isUserChar(id) { return !!id && id.indexOf('sys.') !== 0 && id.indexOf('test.') !== 0; }

  /* ------------------------------------------------------------------ helpers */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked') el.checked = !!v;
        else if (k === 'style') el.setAttribute('style', v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  var ICONS = {
    list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    token: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    lib: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor" stroke="none"/>',
    next: '<path d="M5 5l10 7-10 7zM18 5v14" fill="currentColor"/>',
    prev: '<path d="M19 5L9 12l10 7zM6 5v14" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    radio: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    repeat: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    vol: '<path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    power: '<path d="M12 2v10M18.4 6.6a9 9 0 1 1-12.8 0"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    contrast: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
    sort: '<path d="M4 6h9M4 12h7M4 18h5M17 4v16M14 17l3 3 3-3"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    bt: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
    wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.3a9.5 9.5 0 0 1 13 0M8.6 15.5a5 5 0 0 1 6.8 0"/><path d="M12 19h.01" stroke-width="3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.3 3 14.7 0 18M12 3c-3 3.3-3 14.7 0 18"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    home: '<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5"/>',
    wrench: '<path d="M14.5 4a5 5 0 0 0-4.6 6.9L4 16.8V20h3.2l5.9-5.9A5 5 0 0 0 20 9.5l-3 3-3-1-1-3 3-3a5 5 0 0 0-1.5-.5z"/>',
    up: '<path d="M12 19V6M6 11l6-6 6 6"/>',
    bat: '<rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M22 10.5v3"/>',
    disk: '<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M8 17h8"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    knob: '<circle cx="12" cy="12" r="8"/><path d="M12 12V5.5"/>'
  };
  function icon(name) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || '';
    return s;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var hh = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (hh) return hh + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function fmtTotal(sec) {
    sec = Math.round(Number(sec) || 0);
    var hh = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    if (hh) return hh + ' h ' + (m < 10 ? '0' : '') + m;
    return m + ' min';
  }
  function fmtBytes(b) {
    b = Number(b) || 0;
    var u = t('bytes');
    var i = 0;
    while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; }
    return (i ? b.toFixed(b < 10 ? 1 : 0) : b) + ' ' + u[i];
  }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function cleanTitle(s) { return String(s || '').replace(/\.(mp3|m4a|mp4|aac|ogg|oga|flac|wav|wma)$/i, ''); }
  // one collator per language, made the first time that language sorts something (a sort compares thousands of times)
  var COLLATORS = {};
  function collator() {
    if (!COLLATORS[lang]) {
      try { COLLATORS[lang] = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' }); } catch (e) { COLLATORS[lang] = { compare: function (a, b) { return a < b ? -1 : a > b ? 1 : 0; } }; }
    }
    return COLLATORS[lang];
  }

  /* ------------------------------------------------------------------ state */
  var S = { db: { playlists: {}, tracks: {}, tokens: {} }, audio: { config: {}, playback: {}, nowPlaying: {} }, nfc: {}, device: {}, power: {}, wifi: {}, userMessages: [], bedtime: {}, maintenance: {} };
  var gotState = false;
  function normalize() {
    S.db = obj(S.db);
    S.db.playlists = obj(S.db.playlists);
    S.db.tracks = obj(S.db.tracks);
    S.db.tokens = obj(S.db.tokens);
    delete S.db.tokens._;
    S.audio = obj(S.audio);
    S.audio.config = obj(S.audio.config);
    S.audio.playback = obj(S.audio.playback);
    S.audio.nowPlaying = obj(S.audio.nowPlaying);
    S.nfc = obj(S.nfc); S.device = obj(S.device); S.power = obj(S.power); S.wifi = obj(S.wifi);
    S.userMessages = arr(S.userMessages);
    S.net = obj(S.net);
    S.bedtime = obj(S.bedtime);
    S.bedtime.cfg = obj(S.bedtime.cfg);
    S.bedtime.resume = obj(S.bedtime.resume);
  }
  function mergeState(p) {
    if (!p || typeof p !== 'object') return;
    Object.keys(p).forEach(function (k) {
      if (k === 'audio' && p.audio && typeof p.audio === 'object' && !Array.isArray(p.audio)) {
        S.audio = obj(S.audio);
        Object.keys(p.audio).forEach(function (s) { S.audio[s] = p.audio[s]; });
        if (p.audio.playback) posStamp = Date.now();
      } else if (k === 'bedtime') {
        S.bedtime = p.bedtime;
        sleepStamp = Date.now();
      } else {
        S[k] = p[k];
      }
    });
    if (p.db) gotState = true;
    normalize();
    IDX = null;
  }
  var posStamp = Date.now(), sleepStamp = Date.now();
  function pls() { return S.db.playlists; }
  // What a render asks again and again (each character tile, each option of a select…), derived
  // from S.db once: the user's playlists in the parents' order (#64), else by title, and the one each character starts.
  // Dropped (IDX = null) wherever S.db changes: mergeState, optimisticTracks; and by setLang, which changes the sort.
  var IDX = null;
  function index() {
    if (IDX) return IDX;
    var c = collator();
    var list = Object.keys(pls()).filter(function (id) { return id !== 'TRASH' && id !== 'system'; })
      .map(function (id) { return Object.assign({ id: id }, pls()[id]); })
      .sort(function (a, b) { return c.compare(a.title || '', b.title || ''); });
    var byStar = {};
    list.forEach(function (p) { starsOf(p).forEach(function (s) { if (!byStar.hasOwnProperty(s)) byStar[s] = p; }); });   // the first in title order, as before
    // placed ones first, in their places; a new playlist has no place yet and follows, by title (the sort is stable)
    var place = function (p) { return typeof p.pos === 'number' ? p.pos : 1e9; };
    list.sort(function (a, b) { return place(a) - place(b); });
    IDX = { userPlaylists: list, byStar: byStar };
    return IDX;
  }
  // the characters that start a playlist: the first one, then those it is shared with (#65)
  function starsOf(p) { return p && typeof p.star === 'string' && p.star ? [p.star].concat(arr(p.also)) : []; }
  function userPlaylists() { return index().userPlaylists; }
  function trackTitle(id) { var tr = S.db.tracks[id]; if (!tr) return '?'; return cleanTitle(tr.title || tr.userFilename || id); }
  function trackSub(tr) {
    if (!tr) return '';
    if (tr.webdav) return t('s_wd') + (tr.album ? ' · ' + tr.album : '');   // a music server's song: its folder
    if (tr.isUrl) return t('radio') + ' · ' + (tr.filename || '');
    var bits = [];
    if (tr.artist && tr.artist !== 'unknown') bits.push(tr.artist);
    if (tr.album && tr.album !== 'unknown') bits.push(tr.album);
    if (tr.duration) bits.push(fmtTime(tr.duration));
    return bits.join(' · ');
  }
  // the playing time of a playlist, in seconds (radios have none)
  function plDuration(tracks) { return arr(tracks).reduce(function (s, x) { var tr = S.db.tracks[x]; return s + (tr && !tr.isUrl ? Number(tr.duration) || 0 : 0); }, 0); }
  function playlistOfChar(starId) {
    var byStar = index().byStar;
    return typeof starId === 'string' && byStar.hasOwnProperty(starId) ? byStar[starId] : null;
  }
  // the playlist one token starts instead of its character's (#65), or null
  function ownPlaylistOf(uid) {
    var tk = uid && S.db.tokens[uid], id = tk && tk.playlist;
    return id && pls()[id] ? Object.assign({ id: id }, pls()[id]) : null;
  }
  // what a token starts, in the core's order (library.ops.playlist_for): its own playlist, then its
  // character's; the other way round for a token that is its own character (flat token, sticker)
  function playlistOfToken(uid) {
    var sid = (S.db.tokens[uid] || {}).starId, own = ownPlaylistOf(uid), ch = playlistOfChar(sid);
    return ownParts(sid) ? ch || own : own || ch;
  }
  // a token that is its own character is given a playlist: the one it had before being written anew goes
  function dropOwnPlaylist(sid) { var uid = ownUid(sid); if (uid && (S.db.tokens[uid] || {}).playlist) send('TOKEN_EDIT', { tagId: uid, playlist: false }); }
  function tokensOfPlaylist(id) { return Object.keys(S.db.tokens).filter(function (uid) { return S.db.tokens[uid] && S.db.tokens[uid].playlist === id; }).sort(); }
  // the character shown for a playlist: the one on the Jooki if it starts it, else the one that does, else that of a token that does
  function starOfPlaylist(p) { if (S.nfc.starId && isTokenOn(p)) return S.nfc.starId; var uid = p.star ? null : tokensOfPlaylist(p.id)[0]; return p.star || (uid && S.db.tokens[uid].starId) || null; }
  // is the token on the Jooki the one that starts this playlist?
  function isTokenOn(p) { var on = playlistOfToken(S.nfc.tagId) || playlistOfChar(S.nfc.starId); return !!on && on.id === p.id; }
  function unusedIds() { var tr = pls().TRASH; return tr ? arr(tr.tracks).filter(function (x) { return S.db.tracks[x]; }) : []; }

  /* ------------------------------------------------------------------ MQTT connection */
  var client = null, online = false, everOnline = false, retryDelay = 1000, retryTimer = null, lastCmd = 0;
  var wsHost = location.hostname || '127.0.0.1';
  // The broker's WebSocket needs a per-Jooki password (docs/adr/0007). It is served
  // at the page's own origin: readable here, not by a booby-trapped website (no CORS,
  // and JSON is not runnable as a <script>). Fetched once at boot; if it is absent
  // (an older or un-hardened Jooki), we connect anonymously as before. Reconnects
  // reuse CFG, so this runs only at startup.
  function loadAuth(then) {
    if (!window.fetch) { then(); return; }
    var done = false, cont = function () { if (!done) { done = true; then(); } };
    setTimeout(cont, 4000);
    fetch('oj-auth.json', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) {
        if (c && typeof c === 'object') {
          if (c.mqttUser != null) CFG.mqttUser = c.mqttUser;
          if (c.mqttPass != null) CFG.mqttPass = c.mqttPass;
          if (c.wsPort != null) CFG.wsPort = c.wsPort;
        }
        cont();
      })
      .catch(cont);
  }
  function busyInBackground() {
    return upd.state === 'running' || upd.state === 'rebooting'
      || uploads.some(function (u) { return /^(queued|converting|uploading|processing)$/.test(u.status); });
  }
  function connect() {
    clearTimeout(retryTimer);
    if (client) { try { client.onclose = function () {}; client.close(); } catch (e) {} }
    var url = 'ws://' + (wsHost.indexOf(':') >= 0 ? '[' + wsHost + ']' : wsHost) + ':' + (CFG.wsPort || 8000) + '/mqtt';
    client = new window.MiniMqtt(url, { username: CFG.mqttUser, password: CFG.mqttPass, keepalive: 20 });
    client.onconnect = function () {
      online = true; everOnline = true; retryDelay = 1000;
      // back after an airplane mode (not a hiccup right after asking for it)
      if (airplane && Date.now() - airplane.sent > 15000) { setAirplane(null); toast(t('air_back')); }
      client.subscribe('/j/web/output/#');
      send('GET_STATE', {});
      sendTime();
      render();
    };
    client.onmessage = onMessage;
    client.onclose = function () {
      var was = online;
      online = false;
      uploads.forEach(function (u) { if (u.status === 'processing') u.lost = true; });
      if (was || !everOnline) render();
      // A tab in the background: the browser runs its timers once a minute, the pings come too late
      // and the Jooki drops the connection. Connecting again from there every couple of minutes kept
      // the Jooki awake (#47): wait until the tab is in front again (checkAlive), unless an update or
      // an upload needs following.
      if (document.hidden && everOnline && !busyInBackground()) return;
      retryTimer = setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 1.6, 8000);
    };
    client.connect();
  }
  // airplane mode started from the page (docs/24): the Jooki leaves the Wi-Fi on purpose, so this
  // browser remembers until when and says so, instead of "the Jooki is not answering".
  var airplane = null;
  try { airplane = JSON.parse(lsGet('oj.airplane') || 'null'); } catch (e) { airplane = null; }
  function setAirplane(v) { airplane = v; lsSet('oj.airplane', v ? JSON.stringify(v) : ''); }
  function airplaneNow() {
    if (!airplane) return null;
    if (airplane.ends && Date.now() > airplane.ends + 5 * 60000) { setAirplane(null); return null; }   // long over: back to normal
    return airplane;
  }
  function airplaneWhen(a) {
    if (!a.ends) return t('air_next_start');
    var e = new Date(a.ends);
    return t('air_at', hm(e.getHours() * 60 + e.getMinutes()));
  }
  // parent code (docs/adr/0007): remembered once per device, sent with every command;
  // the Jooki only checks it on the actions it protects. Playing music never needs it.
  // the parent code: kept for this visit only, unless the parent chose to have this device remember it (#53)
  var parentCode = lsGet('oj.parent') || '';
  function rememberCode(code, keep) { parentCode = code || ''; lsSet('oj.parent', keep ? parentCode : ''); }
  var pendingCmd = null;
  function send(type, payload) {
    lastCmd = Date.now();
    if (!client || !online) { toast(t('offline'), 'error'); return false; }
    payload = payload || {};
    if (parentCode) payload.code = parentCode;
    pendingCmd = { type: type, payload: payload };
    return client.publish('/j/web/input/' + type, JSON.stringify(payload));
  }
  // The Jooki has no clock of its own: started without Internet it believes it is 1970, and night
  // mode stays off. This phone's time goes with every connection; the Jooki takes it only while its
  // own clock is unset (no code needed, nothing else changes).
  function sendTime() {
    var utc = Math.floor(Date.now() / 1000);
    if (!client || !online || utc < 1704067200) return;
    client.publish('/j/web/input/OJ_TIME', JSON.stringify({ utc: utc }));
  }
  var waiters = [], autoChecked = false, staleReload = false, onCmdError = null;
  // The Jooki serves index.html without cache headers: a phone may keep the old page after an
  // update (system 2.0.5, page 2.0.4). If the Jooki is newer than this page, load it again once,
  // under a new address so the phone cannot reuse its copy (?v= also stops any loop).
  function reloadIfStale() {
    var v = S.device.openjooki;
    if (staleReload || !v || !newer(v, VERSION) || location.search.indexOf('v=' + v) >= 0) return;
    staleReload = true;
    var busy = upd.state === 'running' || upd.state === 'rebooting';   // just updated: let the "done" toast show first
    setTimeout(function () { location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash); }, busy ? 3000 : 0);
  }
  // A connection the browser dropped without telling (a phone that slept, an iPhone tab left behind)
  // still looks open, and nothing ever tries again: the update screen then waits for ever. So when
  // the page comes back in front, and every 10 s during an update, ask for the state; if nothing
  // answers, connect again.
  var lastRx = 0, aliveTimer = null;
  function checkAlive() {
    if (!client || aliveTimer) return;
    if (!online) { retryDelay = 1000; connect(); return; }
    var asked = Date.now();
    client.publish('/j/web/input/GET_STATE', '{}');
    aliveTimer = setTimeout(function () { aliveTimer = null; if (lastRx < asked) connect(); }, 5000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkAlive(); });
  window.addEventListener('pageshow', checkAlive);
  window.addEventListener('online', checkAlive);
  // Before a command that must not be lost (a story handed over by the studio while this tab slept
  // behind it): ask for the state and run fn once the Jooki has answered, on this connection or on a new
  // one. Without an answer in 5 s the connection is made again, up to `tries` times, then ko() runs.
  function whenAnswering(fn, ko, tries, again) {
    if (tries === undefined) tries = 4;
    if (again || !online) { retryDelay = 1000; connect(); }   // connecting asks for the state by itself
    else client.publish('/j/web/input/GET_STATE', '{}');
    var done = false, timer = setTimeout(function () {
      if (done) return;
      done = true;
      if (tries <= 1) ko(); else whenAnswering(fn, ko, tries - 1, true);
    }, 5000);
    waiters.push(function () {
      if (done) return true;
      done = true; clearTimeout(timer);
      setTimeout(fn, 0);   // after the waiters' round: a waiter fn adds (whenNewPlaylist) must not be lost
      return true;
    });
  }
  // Nothing new to draw: only the song's position moved (the player's timer shows it), or a part came
  // again as it was (network every 30 s). Redrawing the page each time made the player flicker (#29).
  // Just after a command from this page it is drawn anyway: a refused change must go back on screen.
  function nothingNew(data) {
    if (!data || Date.now() - lastCmd < 3000) return false;
    // the Jooki's keys come in any order (a Lua table has none): compare them sorted; an empty table
    // comes as [] where the page keeps {} (S.bedtime.resume): the same thing
    var canon = function (v) {
      if (Array.isArray(v)) return v.length ? v.map(canon) : {};
      if (!v || typeof v !== 'object') return v;
      var o = {};
      Object.keys(v).sort().forEach(function (k) { o[k] = canon(v[k]); });
      return o;
    };
    var same = function (a, b) { return JSON.stringify(canon(a)) === JSON.stringify(canon(b)); };
    // the sleep timer's countdown comes every second too (at night the timer starts by itself):
    // the player's timer shows it, from the time it came (sleepStamp)
    var noCountdown = function (k, v) { return k === 'remaining' ? undefined : v; };
    return Object.keys(data).every(function (k) {
      if (k === 'bedtime') return JSON.stringify(canon(data[k]), noCountdown) === JSON.stringify(canon(S[k]), noCountdown);
      if (k !== 'audio') return same(data[k], S[k]);
      return Object.keys(obj(data.audio)).every(function (a) {
        if (a === 'playback') return obj(data.audio.playback).state === S.audio.playback.state;
        return same(data.audio[a], S.audio[a]);
      });
    });
  }
  function onMessage(topic, text) {
    var data;
    lastRx = Date.now();
    try { data = JSON.parse(text); } catch (e) { return; }
    if (topic === '/j/web/output/state') {
      var still = gotState && nothingNew(data);
      var posOnly = still && Object.keys(data).length === 1 && !!data.audio;
      var wasTesting = obj(S.audio.volume_test).active;
      mergeState(data);
      if (wasTesting && !obj(S.audio.volume_test).active && obj(S.audio.volume_test).error) toast(t('volume_test_failed'), 'error');
      if (posOnly) return;
      waiters = waiters.filter(function (w) { return !w(data); });
      if (!autoChecked && S.device.openjooki) { autoChecked = true; resumeUpdate(function (running) { if (!running) setTimeout(checkUpdate, 1500); }); }
      reloadIfStale();
      syncClock();
      handleUserMessages();
      if (!still) scheduleRender();
    } else if (topic === '/j/web/output/error') {
      if (data && data.msg === 'PARENT_CODE_REQUIRED') {
        var bad = !!parentCode;                       // a stored code that no longer matches
        if (bad) { parentCode = ''; lsSet('oj.parent', ''); }
        askParent(bad);
        return;
      }
      if (Date.now() - lastCmd < 4000) toast(errorText(data && data.msg), 'error');
      if (onCmdError) { var f = onCmdError; onCmdError = null; f(data); }
    }
  }
  // the Jooki's error messages (the core's own words) -> what the page says
  var ERR_TEXT = { VOLUME_TEST_BUSY: 'volume_test_busy', VOLUME_TEST_MUTED: 'volume_test_muted', VOLUME_TEST_UNAVAILABLE: 'volume_test_unavailable', TRASH_READONLY: 'err_readonly', ERR_INTERNAL: 'err_internal', 'empty title': 'err_empty_title', 'invalid stream url': 'err_radio',
                   'invalid token type': 'err_unknown_char', 'Not playing spotify right now': 'err_sp_not_playing', SSH_KEY_INVALID: 'err_ssh_key', SSH_CLOSED: 'err_ssh_closed' };
  function errorText(msg) {
    msg = String(msg || '');
    if (ERR_TEXT.hasOwnProperty(msg)) return t(ERR_TEXT[msg]);
    if (/does not exist|invalid:|nil playlistId|unknown token/.test(msg)) return t('err_gone');
    return t('err_generic');
  }
  // an upload the Jooki refused: a file it cannot read, or anything else
  function failText(type) { return t(type === 'UPLOAD_FAIL_TYPE' ? 'up_type' : 'up_fail'); }
  var seenMsg = {};
  function handleUserMessages() {
    S.userMessages.forEach(function (m) {
      if (!m || seenMsg[m.id]) return;
      seenMsg[m.id] = true;
      var type = String(m.messageType || '');
      var ex = obj(m.extra);
      var mine = uploads.some(function (u) { return u.name === ex.filename && (u.status === 'processing' || u.status === 'uploading'); });
      if (type.indexOf('UPLOAD_FAIL') === 0) {
        uploads.forEach(function (u) {
          if (u.name === ex.filename && u.status === 'processing') { u.failType = type; }
        });
        if (!mine && ex.filename) toast(failText(type) + t('colon') + ex.filename, 'error');
      }
      if (client && online) client.publish('/j/web/input/MESSAGE_DISMISS', JSON.stringify({ id: m.id }));
    });
  }

  /* ------------------------------------------------------------------ toasts & modals */
  var toastBox;
  function toast(text, kind, action) {
    if (!toastBox) return;
    var el = h('div', { class: 'toast' + (kind === 'error' ? ' error' : ''), role: 'status' }, h('span', { class: 'grow' }, text));
    if (action) el.appendChild(h('button', { onclick: function () { action.fn(); el.remove(); } }, action.label));
    toastBox.appendChild(el);
    setTimeout(function () { el.remove(); }, action ? 6000 : 3500);
  }
  var modal = null; // {render: fn -> element, onclose}
  // lastSig: as opened, so the next state only redraws a live sheet when something it shows has changed
  function openModal(m) { modal = m; if (m.sig) m.lastSig = m.sig(); renderModal(); }
  function closeModal() { var m = modal; modal = null; renderModal(); if (m && m.onclose) m.onclose(); }
  var modalRoot, modalRendering = false;   // true while a sheet is rebuilt: its inputs blur without meaning it
  function renderModal() {
    if (!modalRoot) return;
    var keep = captureFocus(modalRoot);
    // a sheet drawn again stays where it is: no opening animation, same scroll
    var again = !!modal && modal.shown, was = modalRoot.querySelector('.sheet'), top = again && was ? was.scrollTop : 0;
    modalRendering = true;
    try {
      modalRoot.innerHTML = '';
      if (!modal) { document.body.style.overflow = ''; return; }
      document.body.style.overflow = 'hidden';
      var sheet = h('div', { class: 'sheet' + (modal.cls ? ' ' + modal.cls : ''), role: 'dialog', 'aria-modal': 'true' }, modal.render());
      var ov = h('div', { class: 'overlay' + (again ? ' still' : ''), onclick: function (e) { if (e.target === ov) closeModal(); } }, sheet);
      modalRoot.appendChild(ov);
      modal.shown = true; if (top) sheet.scrollTop = top;
      restoreFocus(modalRoot, keep, modal.autofocus);
    } finally { modalRendering = false; }
  }
  // altLabel: a third answer, between cancel and OK; the promise then gives 'alt'
  function confirmBox(title, text, okLabel, danger, altLabel) {
    return new Promise(function (resolve) {
      var done = false;
      function fin(v) { if (done) return; done = true; modal = null; renderModal(); resolve(v); }
      openModal({
        onclose: function () { fin(false); },
        render: function () {
          return [h('h3', null, title), text ? h('p', { class: 'muted' }, text) : null,
            h('div', { class: 'foot' },
              h('button', { class: 'btn', onclick: function () { fin(false); } }, t('cancel')),
              altLabel ? h('button', { class: 'btn', 'data-k': 'alt', onclick: function () { fin('alt'); } }, altLabel) : null,
              h('button', { class: 'btn ' + (danger ? 'danger solid' : 'primary'), 'data-k': 'ok', onclick: function () { fin(true); } }, okLabel))];
        },
        autofocus: 'ok'
      });
    });
  }
  function captureFocus(root) {
    var a = document.activeElement;
    if (!a || !root.contains(a) || !a.getAttribute('data-k')) return null;
    return { k: a.getAttribute('data-k'), s: a.selectionStart, e: a.selectionEnd };
  }
  function restoreFocus(root, keep, auto) {
    var k = keep ? keep.k : auto;
    if (!k) return;
    var el = root.querySelector('[data-k="' + k + '"]');
    if (!el) return;
    el.focus({ preventScroll: true });
    if (keep && keep.s !== undefined && keep.s !== null && el.setSelectionRange) { try { el.setSelectionRange(keep.s, keep.e); } catch (e) {} }
  }
  // the usual end of a sheet: Cancel (closes it), then the one button that acts (opts: k, disabled)
  function modalFoot(okLabel, onOk, opts) {
    opts = opts || {};
    return h('div', { class: 'foot' }, h('button', { class: 'btn', onclick: closeModal }, t('cancel')),
      h('button', { class: 'btn primary', 'data-k': opts.k, disabled: opts.disabled, onclick: onOk }, okLabel));
  }
  // a labelled field: the label above, the input under it
  function field(label, attrs) { return h('label', { class: 'field' }, h('span', null, label), h('input', Object.assign({ class: 'input' }, attrs))); }
  // a 4-digit code (parent code): digits only, Enter submits
  function codeInput(label, k, value, set, enter) {
    return field(label, { 'data-k': k, inputmode: 'numeric', maxlength: '4', value: value, autocomplete: 'off',
      oninput: function (e) { set(e.target.value.replace(/\D/g, '')); }, onkeydown: function (e) { if (e.key === 'Enter') enter(); } });
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal) closeModal(); });

  /* ------------------------------------------------------------------ discs: FLAC / WAV / AAC -> MP3, in the browser */
  // A disc in FLAC weighs ~300 MB: a twentieth of the Jooki's card. The page turns lossless files into
  // MP3 here, on the phone or computer (the Jooki has neither the power nor the memory, and writing
  // while it plays makes the sound stutter), keeps the tags and a small cover, then sends the MP3 like
  // any other file. Decoding: the browser's own (FLAC since Chrome 56, Firefox 51, Safari 11),
  // resampled to 44.1 kHz; encoding: lamejs (LGPL-3.0, lame.LICENSE.txt) in mp3-worker.js.
  // AAC (.m4a .m4b .mp4 .aac, #67) goes the same way: the Jooki has no decoder for it at all. A decoded
  // hour is ~1.3 GB of memory, more than a phone's tab survives, so a longer file is refused.
  var AAC = /\.(m4a|m4b|mp4|aac)$/i, TO_MP3 = /\.(flac|wav|m4a|m4b|mp4|aac)$/i, AAC_MAX_S = 3600;
  var MP3_RATES = [192, 256, 320];
  function mp3Kbps() { var v = Number(lsGet('oj.mp3')); return MP3_RATES.indexOf(v) >= 0 ? v : 256; }
  function canConvert() { return !!(window.Worker && (window.OfflineAudioContext || window.webkitOfflineAudioContext)); }
  function readBytes(blob, from, len) {
    return new Promise(function (ok, ko) {
      var fr = new FileReader();
      fr.onload = function () { ok(new Uint8Array(fr.result)); };
      fr.onerror = function () { ko(fr.error); };
      fr.readAsArrayBuffer(blob.slice(from, from + len));
    });
  }
  function u32le(b, i) { return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0; }
  function u32be(b, i) { return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0; }
  var utf8 = window.TextDecoder ? new TextDecoder('utf-8') : null;
  function utf8At(b, from, len) { return utf8 ? utf8.decode(b.subarray(from, from + len)) : ''; }
  // A FLAC file's tags (Vorbis comments, upper-case keys) and its first picture (front cover first):
  // only the small metadata blocks at its start are read, never the audio.
  function flacTags(file, withPicture) {
    var tags = {};
    if (!/\.flac$/i.test(file.name)) return Promise.resolve(tags);
    var pos = 4;
    function block() {
      return readBytes(file, pos, 4).then(function (hd) {
        if (hd.length < 4) return tags;
        var last = hd[0] & 128, type = hd[0] & 127, len = (hd[1] << 16) | (hd[2] << 8) | hd[3], start = pos + 4;
        pos = start + len;
        var want = type === 4 || (type === 6 && withPicture && len < 16e6 && !(tags.picture && tags.picture.front));
        return (want ? readBytes(file, start, len).then(function (b) { if (type === 4) vorbisTags(b, tags); else flacPicture(b, tags); }) : Promise.resolve())
          .then(function () { return last || pos >= file.size ? tags : block(); });
      });
    }
    return readBytes(file, 0, 4).then(function (m) { return String.fromCharCode(m[0], m[1], m[2], m[3]) === 'fLaC' ? block() : tags; })
      .catch(function () { return tags; });
  }
  function vorbisTags(b, tags) {
    var i = 4 + u32le(b, 0), n = u32le(b, i);
    i += 4;
    for (var k = 0; k < n && i + 4 <= b.length; k++) {
      var len = u32le(b, i), kv = utf8At(b, i + 4, len), eq = kv.indexOf('=');
      i += 4 + len;
      if (eq > 0 && !tags[kv.slice(0, eq).toUpperCase()]) tags[kv.slice(0, eq).toUpperCase()] = kv.slice(eq + 1);
    }
  }
  function flacPicture(b, tags) {
    var kind = u32be(b, 0), ml = u32be(b, 4), mime = utf8At(b, 8, ml), i = 8 + ml;
    i += 4 + u32be(b, i) + 16;   // description, then width, height, depth, colours
    var len = u32be(b, i);
    tags.picture = { mime: mime || 'image/jpeg', data: b.slice(i + 4, i + 4 + len), front: kind === 3 };
  }
  // The same from an MP4 (.m4a): moov > udta > meta > ilst, and the length from moov > mvhd. Only the
  // box headers are read on the way (moov is often after the audio); names come back as FLAC's.
  var MP4_TEXT = { '©nam': 'TITLE', '©ART': 'ARTIST', '©alb': 'ALBUM', aART: 'ALBUMARTIST', '©gen': 'GENRE', '©day': 'DATE' };
  function mp4Tags(file, withPicture) {
    var tags = {};
    function walk(pos, end) {
      if (pos + 8 > end) return Promise.resolve();
      return readBytes(file, pos, 16).then(function (hd) {
        var size = u32be(hd, 0), head = 8, type = String.fromCharCode(hd[4], hd[5], hd[6], hd[7]);
        if (size === 1) { size = u32be(hd, 8) * 4294967296 + u32be(hd, 12); head = 16; }
        if (size === 0) size = end - pos;
        if (size < head) return;
        var body = pos + head, stop = Math.min(pos + size, end), inside = null;
        if (type === 'moov' || type === 'udta') inside = walk(body, stop);
        else if (type === 'meta') inside = walk(body + 4, stop);
        else if (type === 'mvhd') inside = readBytes(file, body, 32).then(function (b) {
          var v1 = b[0] === 1, scale = u32be(b, v1 ? 20 : 12);
          if (scale) tags.seconds = (v1 ? u32be(b, 24) * 4294967296 + u32be(b, 28) : u32be(b, 16)) / scale;
        });
        else if (type === 'ilst' && size < 16e6) inside = readBytes(file, body, stop - body).then(function (b) { ilst(b, tags, withPicture); });
        return Promise.resolve(inside).then(function () { return walk(pos + size, end); });
      });
    }
    return walk(0, file.size).then(function () { return tags; }).catch(function () { return tags; });
  }
  function ilst(b, tags, withPicture) {
    for (var i = 0, size; i + 24 <= b.length && (size = u32be(b, i)) >= 8; i += size) {
      var name = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
      var kind = u32be(b, i + 16), data = b.subarray(i + 24, i + 8 + u32be(b, i + 8));
      if (MP4_TEXT[name]) tags[MP4_TEXT[name]] = utf8At(data, 0, data.length);
      else if ((name === 'trkn' || name === 'disk') && data.length >= 6) {
        var n = (data[2] << 8) | data[3], of = (data[4] << 8) | data[5];
        if (n) tags[name === 'trkn' ? 'TRACKNUMBER' : 'DISCNUMBER'] = String(n);
        if (of && name === 'trkn') tags.TRACKTOTAL = String(of);
      } else if (name === 'covr' && withPicture) tags.picture = { mime: kind === 14 ? 'image/png' : 'image/jpeg', data: data.slice(0), front: true };
    }
  }
  function audioTags(file, withPicture) { return AAC.test(file.name) ? mp4Tags(file, withPicture) : flacTags(file, withPicture); }
  // the cover, at most 300 px (a big cover inside the file slows the Jooki down), as JPEG bytes
  function smallCover(blob) {
    if (!blob || !window.createImageBitmap) return Promise.resolve(null);
    return createImageBitmap(blob).then(function (img) {
      var s = Math.min(1, 300 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.85); });
    }).then(function (jpg) { return jpg ? readBytes(jpg, 0, jpg.size) : null; }).catch(function () { return null; });
  }
  // An ID3v2.3 tag (UTF-16 text frames, an APIC front cover): what the Jooki reads from an MP3.
  function id3(tags, cover) {
    var frames = [];
    function text(id, v) {
      if (!v) return;
      v = String(v);
      var b = new Uint8Array(5 + v.length * 2);
      b[0] = 1; b[1] = 255; b[2] = 254;
      for (var i = 0; i < v.length; i++) { b[3 + 2 * i] = v.charCodeAt(i) & 255; b[4 + 2 * i] = v.charCodeAt(i) >> 8; }
      frames.push([id, b]);
    }
    var track = tags.TRACKNUMBER, total = tags.TRACKTOTAL || tags.TOTALTRACKS;
    text('TIT2', tags.TITLE); text('TPE1', tags.ARTIST); text('TALB', tags.ALBUM);
    text('TPE2', tags.ALBUMARTIST || tags['ALBUM ARTIST']); text('TCON', tags.GENRE);
    text('TRCK', track && total && String(track).indexOf('/') < 0 ? track + '/' + total : track);
    text('TPOS', tags.DISCNUMBER); text('TYER', (String(tags.DATE || '').match(/\d{4}/) || [])[0]);
    if (cover) {
      var head = [0].concat('image/jpeg'.split('').map(function (c) { return c.charCodeAt(0); }), [0, 3, 0]);
      var pic = new Uint8Array(head.length + cover.length);
      pic.set(head, 0); pic.set(cover, head.length);
      frames.push(['APIC', pic]);
    }
    var size = frames.reduce(function (s, f) { return s + 10 + f[1].length; }, 0), out = new Uint8Array(10 + size), at = 10;
    out.set([73, 68, 51, 3, 0, 0, (size >> 21) & 127, (size >> 14) & 127, (size >> 7) & 127, size & 127], 0);
    frames.forEach(function (f) {
      var n = f[1].length;
      out.set([f[0].charCodeAt(0), f[0].charCodeAt(1), f[0].charCodeAt(2), f[0].charCodeAt(3), (n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255, 0, 0], at);
      out.set(f[1], at + 10); at += 10 + n;
    });
    return out;
  }
  function decodeAudio(file) {
    return readBytes(file, 0, file.size).then(function (bytes) {
      var Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new Ctx(2, 1, 44100);
      return new Promise(function (ok, ko) { var p = ctx.decodeAudioData(bytes.buffer, ok, ko); if (p && p.then) p.then(ok, ko); });
    });
  }
  function encodeMp3(audio, kbps, onProgress) {
    return new Promise(function (ok, ko) {
      var w = new Worker('mp3-worker.js?v=' + VERSION);
      var ch = [audio.getChannelData(0)];
      if (audio.numberOfChannels > 1) ch.push(audio.getChannelData(1));
      ch = ch.map(function (c) { return new Float32Array(c); });   // copies the worker may take
      w.onmessage = function (e) {
        var d = e.data;
        if (d.progress !== undefined) { onProgress(d.progress); return; }
        w.terminate();
        if (d.mp3) ok(d.mp3); else ko(new Error(d.error || 'mp3'));
      };
      w.onerror = function (e) { w.terminate(); ko(new Error(e.message || 'mp3 worker')); };
      w.postMessage({ channels: ch, rate: audio.sampleRate, kbps: kbps }, ch.map(function (c) { return c.buffer; }));
    });
  }
  // file (FLAC / WAV / AAC) -> an MP3 File with its tags and cover; `cover` = the folder's picture, if any
  function toMp3(file, cover, onProgress) {
    var kbps = mp3Kbps();
    return audioTags(file, true).then(function (tags) {
      // a bare .aac says nothing of its length: its size then stands for it (an hour at 128 kbps is ~60 MB)
      if (tags.seconds > AAC_MAX_S || (!tags.seconds && AAC.test(file.name) && file.size > 60e6)) throw new Error('long');
      return decodeAudio(file).then(function (audio) { return [tags, audio]; });
    }).then(function (r) {
      var tags = r[0], pic = tags.picture ? new Blob([tags.picture.data], { type: tags.picture.mime }) : cover;
      return Promise.all([encodeMp3(r[1], kbps, onProgress), smallCover(pic)]).then(function (x) {
        return new File([id3(tags, x[1]), x[0]], file.name.replace(TO_MP3, '') + '.mp3', { type: 'audio/mpeg' });
      });
    });
  }
  // One file at a time, at most two ahead of the upload (each decoded disc track is ~100 MB of memory).
  var convBusy = false;
  function convPump() {
    if (convBusy) return;
    if (uploads.filter(function (x) { return x.conv && x.converted && x.status === 'queued'; }).length >= 2) return;
    var u = uploads.filter(function (x) { return x.conv && !x.converted && x.status === 'queued'; })[0];
    if (!u) return;
    convBusy = true; u.status = 'converting'; u.progress = 0; render();
    toMp3(u.file, u.cover, function (p) { u.progress = p; updateUploadRow(u); }).then(function (mp3) {
      u.file = mp3; u.name = mp3.name; u.size = mp3.size; u.converted = true; u.status = 'queued'; u.progress = 0; u.cover = null;
    }, function (e) {
      u.status = 'error'; u.error = t(e && e.message === 'long' ? 'up_too_long' : 'up_conv_fail'); u.file = null; u.cover = null;
    }).then(function () { convBusy = false; render(); pump(); convPump(); });
  }

  // Folders: a dropped folder (or one chosen with "Add albums") is a disc. Its files come back as
  // groups, one per folder; files dropped loose make one group of their own (dir = null).
  function groupsFromList(files) {
    var groups = {}, order = [];
    Array.prototype.forEach.call(files, function (f) {
      var p = f.webkitRelativePath || '', dir = p.indexOf('/') > 0 ? p.slice(0, p.lastIndexOf('/')) : null;
      if (!groups.hasOwnProperty(dir)) { groups[dir] = []; order.push(dir); }
      groups[dir].push(f);
    });
    return order.map(function (d) { return { dir: d, files: groups[d] }; });
  }
  function groupsFromDrop(dt) {
    var entries = Array.prototype.map.call(dt.items || [], function (it) { return it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; }).filter(Boolean);
    if (!entries.some(function (e) { return e.isDirectory; })) return Promise.resolve(groupsFromList(dt.files));
    var out = [], loose = [];
    function fileOf(e) { return new Promise(function (ok) { e.file(ok, function () { ok(null); }); }); }
    function children(dir) {
      var reader = dir.createReader(), all = [];
      return new Promise(function (ok) {
        (function more() { reader.readEntries(function (b) { if (!b.length) ok(all); else { all = all.concat(b); more(); } }, function () { ok(all); }); })();
      });
    }
    function walk(dir) {   // a folder: its own files are one group, its sub-folders (CD1, CD2…) are walked too
      return children(dir).then(function (list) {
        return Promise.all(list.filter(function (e) { return e.isFile; }).map(fileOf)).then(function (files) {
          files = files.filter(Boolean);
          if (files.length) out.push({ dir: dir.fullPath.replace(/^\//, ''), files: files });
          return list.filter(function (e) { return e.isDirectory; }).reduce(function (c, d) { return c.then(function () { return walk(d); }); }, Promise.resolve());
        });
      });
    }
    return entries.reduce(function (c, e) {
      return c.then(function () { return e.isDirectory ? walk(e) : fileOf(e).then(function (f) { if (f) loose.push(f); }); });
    }, Promise.resolve()).then(function () {
      out.sort(function (a, b) { return natural(a.dir, b.dir); });
      if (loose.length) out.push({ dir: null, files: loose });
      return out;
    });
  }
  var COVER_NAME = /^(cover|folder|front|album|pochette)[^/]*\.(jpe?g|png)$/i;
  function natural(a, b) { return collator().compare(a, b); }
  // one group -> { title, files (disc then track order), cover }; null when it holds no audio
  function discOf(group) {
    var audio = group.files.filter(function (f) { return AUDIO_EXT.test(f.name) && f.size > 5000; });
    if (!audio.length) return Promise.resolve(null);
    var cover = group.files.filter(function (f) { return COVER_NAME.test(f.name); })[0] || null;
    return Promise.all(audio.map(function (f) { return audioTags(f, false); })).then(function (tags) {
      var rows = audio.map(function (f, i) { return { f: f, d: parseInt(tags[i].DISCNUMBER, 10) || 0, n: parseInt(tags[i].TRACKNUMBER, 10) || 0, tags: tags[i] }; });
      rows.sort(function (a, b) { return a.d - b.d || a.n - b.n || natural(a.f.name, b.f.name); });
      var parts = (group.dir || '').split('/'), folder = parts[parts.length - 1] || '';
      var album = (rows.filter(function (r) { return r.tags.ALBUM; })[0] || { tags: {} }).tags.ALBUM;
      if (!album && /^(cd|disc|disk|disque|disco)\s*\d+$/i.test(folder) && parts.length > 1) album = parts[parts.length - 2] + ' – ' + folder;
      return { title: (album || folder || t('new_playlist')).slice(0, 100), files: rows.map(function (r) { return r.f; }), cover: cover };
    });
  }
  // The id of the next playlist the Jooki creates (one that `pred(id)` accepts), as a Promise: it
  // resolves on the state that brings it, or is rejected after `timeoutMs` (none: it waits). To
  // be called before the command is sent. `cancel()` stops the wait without settling it.
  function whenNewPlaylist(pred, timeoutMs) {
    var before = Object.keys(pls()), done = false, timer = null;
    var p = new Promise(function (ok, ko) {
      if (timeoutMs) timer = setTimeout(function () { if (done) return; done = true; ko(new Error('timeout')); }, timeoutMs);
      waiters.push(function (partial) {
        if (done) return true;
        if (!partial.db) return false;
        var fresh = Object.keys(pls()).filter(function (k) { return before.indexOf(k) < 0 && pred(k); })[0];
        if (!fresh) return false;
        done = true; clearTimeout(timer); ok(fresh); return true;
      });
    });
    p.cancel = function () { done = true; clearTimeout(timer); };
    return p;
  }
  function notTrash(k) { return k !== 'TRASH'; }
  // audiobook: true makes it one from birth (a story): no second command, whose answer could
  // be mistaken for the end of the first page's upload
  function createPlaylist(title, audiobook) {
    var p = whenNewPlaylist(notTrash, 20000);
    send('PLAYLIST_NEW', { title: title, audiobook: !!audiobook });
    return p;
  }
  // Discs dropped on the playlists page: each folder becomes a playlist named after its album, its
  // tracks in disc order. Dropped in a playlist: everything goes into that playlist, folder by folder.
  function addDiscs(groups, playlistId) {
    return groups.reduce(function (chain, g) {
      g.files = takeStoryFiles(g.files, playlistId);   // a story's zip dropped among the files opens as a story
      return chain.then(function () { return discOf(g); }).then(function (d) {
        if (!d) return null;
        if (playlistId || !g.dir) { enqueue(d.files, playlistId || null, { cover: d.cover }); return null; }
        return createPlaylist(d.title).then(function (id) {
          enqueue(d.files, id, { cover: d.cover, disc: { id: ++discSeq, title: d.title } });
          toast(t('disc_created', d.title));
        }, function () { toast(t('up_fail') + t('colon') + d.title, 'error'); });
      });
    }, Promise.resolve());
  }

  /* ------------------------------------------------------------------ uploads */
  var uploads = [], upBusy = false, upSeq = 0;
  var AUDIO_EXT = /\.(mp3|m4a|mp4|aac|ogg|oga|flac|wav|wma|m4b)$/i;
  function enqueue(files, playlistId, opts) {
    opts = opts || {};
    var free = S.device.diskUsage && Number(S.device.diskUsage.available) ? Number(S.device.diskUsage.available) * 1024 : null;
    var reserved = 0, conv = canConvert();
    Array.prototype.forEach.call(files, function (f) {
      var u = { key: ++upSeq, file: f, name: f.name, size: f.size, playlistId: playlistId || null, status: 'queued', progress: 0, error: null,
                conv: conv && TO_MP3.test(f.name), cover: opts.cover || null, disc: opts.disc || null };
      // the space an MP3 will take: FLAC is ~700 kbit/s or more, WAV 1411
      var need = u.conv ? f.size * mp3Kbps() / (/\.wav$/i.test(f.name) ? 1411 : AAC.test(f.name) ? 128 : 700) : f.size;
      if (f.size <= 5000) { u.status = 'error'; u.error = t('up_too_small'); }
      else if (!AUDIO_EXT.test(f.name) && !(f.type && f.type.indexOf('audio/') === 0)) { u.status = 'error'; u.error = t('up_type'); }
      else if (!conv && AAC.test(f.name)) { u.status = 'error'; u.error = t('up_conv_fail'); }   // the Jooki could not play it
      else if (free !== null && reserved + need + 10e6 > free) { u.status = 'error'; u.error = t('up_no_space'); }
      else reserved += need;
      uploads.push(u);
    });
    render();
    convPump();
    pump();
  }
  // A weak Wi-Fi drops connections: a failed or stalled transfer is retried on its own
  // (after the Jooki is back), and a lost answer is checked again after reconnecting.
  var UP_TRIES = 4, UP_STALL_MS = 30000, UP_DELAYS = [3000, 8000, 20000];
  function pump() {
    if (upBusy) return;
    var now = Date.now();
    // in order: a file still to be converted holds back the ones after it (they keep the disc's order)
    var u = uploads.filter(function (x) { return x.status === 'queued' || x.status === 'converting'; })[0];
    if (u && (u.status === 'converting' || (u.conv && !u.converted) || u.retryAt > now)) u = null;
    if (!u) {
      var next = uploads.filter(function (x) { return x.status === 'queued' && x.retryAt; }).map(function (x) { return x.retryAt; })[0];
      if (next) setTimeout(pump, Math.max(200, next - now));
      return;
    }
    if (!online) { setTimeout(pump, 1500); return; }
    upBusy = true;
    if (!u.local) { keepLocal(u); return; }
    u.status = 'uploading'; u.progress = 0; u.tries = (u.tries || 0) + 1; u.note = null;
    var uid = String(Math.floor(Math.random() * 9e6) + 1e6);
    var fd = new FormData();
    fd.append(uid, u.file, u.name);
    var xhr = new XMLHttpRequest();
    var lastMove = Date.now(), ended = false;
    var stall = setInterval(function () { if (Date.now() - lastMove > UP_STALL_MS) { xhr.abort(); } }, 2000);
    function netFail(why) {
      if (ended) return; ended = true; clearInterval(stall);
      retryOrFail(u, why);
    }
    xhr.open('POST', '/upload');
    xhr.upload.onprogress = function (e) { lastMove = Date.now(); if (e.lengthComputable) { u.progress = e.loaded / e.total; updateUploadRow(u); } };
    xhr.onerror = xhr.ontimeout = xhr.onabort = function () { netFail(t('up_net')); };
    xhr.onload = function () {
      if (ended) return; ended = true; clearInterval(stall);
      if (xhr.status !== 200) { retryOrFail(u, t('up_net') + ' (' + xhr.status + ')'); return; }
      u.progress = 1;
      u.status = 'processing';
      render();
      var beforePl = u.playlistId && pls()[u.playlistId] ? arr(pls()[u.playlistId].tracks).length : -1;
      var beforeLib = Object.keys(S.db.tracks).length;
      var p = { uploadId: uid, filename: u.name };
      if (u.playlistId) p.playlistId = u.playlistId;
      var resent = false;
      u.lost = false;
      var timer = setTimeout(function () { finishUp(u, 'error', t('up_timeout')); }, 240000);
      function added() {
        if (u.playlistId) return pls()[u.playlistId] && arr(pls()[u.playlistId].tracks).length > beforePl;
        return Object.keys(S.db.tracks).length > beforeLib;
      }
      waiters.push(function (partial) {
        if (u.status !== 'processing') return true;
        if (partial.audio) {                 // full state after a reconnection: did the Jooki get it?
          if (!u.lost) return false;
          u.lost = false;
          if (added()) { clearTimeout(timer); finishUp(u, 'done'); return true; }
          if (!resent) { resent = true; send('PLAYLIST_ADD_UPLOAD', p); }
          return false;
        }
        if (!(partial.db && partial.device)) return false; // end of an upload request
        clearTimeout(timer);
        if (u.failType) { finishUp(u, 'error', failText(u.failType)); return true; }
        if (u.playlistId && pls()[u.playlistId] && arr(pls()[u.playlistId].tracks).length <= beforePl) {
          if (resent && !u.failType) { finishUp(u, 'done'); return true; } // first request had worked
          finishUp(u, 'error', t('up_fail')); return true;
        }
        finishUp(u, 'done');
        return true;
      });
      if (!send('PLAYLIST_ADD_UPLOAD', p)) u.lost = true;
    };
    xhr.send(fd);
    render();
  }
  // Google Drive on Android: Chrome fails to send the picked link (#55), so send a copy read first
  var LOCAL_MAX = 120e6;
  function keepLocal(u) {
    var f = u.file;
    var done = function (b) { u.file = b; u.local = true; upBusy = false; pump(); };
    if (u.converted || f.size > LOCAL_MAX || !f.arrayBuffer) { done(f); return; }
    f.arrayBuffer().then(function (buf) { done(new Blob([buf], { type: f.type || 'application/octet-stream' })); },
      function () { upBusy = false; u.status = 'error'; u.error = t('up_unreadable'); u.file = null; render(); soon(pump); soon(convPump); });
  }
  function retryOrFail(u, why) {
    upBusy = false;
    if (u.tries < UP_TRIES && u.file) {
      u.status = 'queued'; u.progress = 0;
      u.retryAt = Date.now() + UP_DELAYS[Math.min(u.tries - 1, UP_DELAYS.length - 1)];
      u.note = t('up_retrying', u.tries + 1, UP_TRIES);
      render(); soon(pump);
      return;
    }
    u.status = 'error'; u.error = why; u.canRetry = !!u.file;
    render(); soon(pump); soon(convPump);
  }
  function retryUpload(u) { u.status = 'queued'; u.tries = 0; u.retryAt = 0; u.error = null; u.canRetry = false; render(); pump(); }
  function finishUp(u, status, err) {
    if (!isActive(u)) return;
    u.status = status; u.error = err || null; u.file = null; u.note = null;
    upBusy = false;
    render();
    soon(function () { pump(); convPump(); });
  }
  // The next step starts as a microtask, never a timer: Chrome slows a hidden tab's timers to one a
  // second, and after five minutes to ONE A MINUTE, so a disc left to convert behind another tab
  // waited up to a minute between tracks. (A Web Lock would also keep the tab from being frozen, but
  // the page is served over plain http, where browsers do not offer them.)
  function soon(fn) { Promise.resolve().then(fn); }
  // an upload's statuses: queued, converting, uploading, processing (still going), then done or error
  var UP_ACTIVE = ['queued', 'converting', 'uploading', 'processing'];
  function isActive(u) { return UP_ACTIVE.indexOf(u.status) >= 0; }
  function uploadsActive() { return uploads.some(isActive); }
  window.addEventListener('beforeunload', function (e) { if (uploadsActive()) { e.preventDefault(); e.returnValue = t('uploads_running'); return e.returnValue; } });
  function updateUploadRow(u) {
    var el = document.querySelector('[data-up="' + u.key + '"] .bar > i');
    if (el) el.style.width = Math.round(u.progress * 100) + '%';
    var st = document.querySelector('[data-up="' + u.key + '"] .st');
    if (st) st.textContent = upLabel(u) + ' ' + Math.round(u.progress * 100) + ' %';
    if (u.disc) updateDiscRow(u.disc);
  }
  function upLabel(u) { return u.status === 'converting' ? t('converting', mp3Kbps()) : t('uploading'); }
  function uploadsBlock(playlistId) {
    var list = uploads.filter(function (u) { return u.playlistId === (playlistId || null); });
    if (!list.length) return null;
    var anyDone = list.some(function (u) { return !isActive(u); });
    return h('div', { class: 'card uploads' },
      list.map(function (u) {
        var st = u.status === 'queued' ? (u.note || (u.conv && !u.converted ? t('queued_conv', mp3Kbps()) : t('queued')))
          : u.status === 'uploading' || u.status === 'converting' ? upLabel(u) + ' ' + Math.round(u.progress * 100) + ' %'
          : u.status === 'processing' ? t('processing') : u.status === 'done' ? t('done') : u.error;
        return h('div', { class: 'up ' + u.status, 'data-up': u.key },
          h('div', { class: 'row' }, h('div', { class: 'grow ellipsis' }, u.name), h('span', { class: 'small muted' }, fmtBytes(u.size))),
          h('div', { class: 'bar' }, h('i', { style: 'width:' + (u.status === 'done' || u.status === 'processing' ? 100 : Math.round(u.progress * 100)) + '%' })),
          h('div', { class: 'st row' }, h('span', { class: 'grow' }, st),
            u.status === 'error' && u.canRetry ? h('button', { class: 'btn ghost', 'data-k': 'upretry-' + u.key, onclick: function () { retryUpload(u); } }, t('up_retry')) : null));
      }),
      anyDone && !uploadsActive() ? h('div', { class: 'up' }, h('button', { class: 'btn ghost block', onclick: function () {
        uploads = uploads.filter(function (u) { return u.playlistId !== (playlistId || null) || isActive(u); }); render();
      } }, t('clear_done'))) : null);
  }
  // A button that opens the file (or folder) picker: a label around a hidden input, the input last.
  // o: label, primary, k (the label's data-k), input (more attributes of the input), onFiles(files)
  function pickerButton(o) {
    var inp = h('input', Object.assign({ type: 'file', multiple: true, class: 'sr', 'aria-hidden': 'true', tabindex: '-1',
      onchange: function () { if (inp.files && inp.files.length) o.onFiles(inp.files); inp.value = ''; } }, o.input));
    return h('label', { class: 'btn' + (o.primary ? ' primary' : ''), tabindex: '0', role: 'button', 'data-k': o.k,
      onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } } }, icon('upload'), o.label, inp);
  }
  // a drop target: lit while something hovers over it, `onDrop(dataTransfer)` when files are let go
  function dropTarget(z, onDrop) {
    z.addEventListener('dragover', function (e) { e.preventDefault(); z.classList.add('over'); });
    z.addEventListener('dragleave', function () { z.classList.remove('over'); });
    z.addEventListener('drop', function (e) { e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) onDrop(e.dataTransfer); });
    return z;
  }
  // Files chosen together go in name order (a phone hands them over in no order). The pages of a story made
  // in Jookistory ("01 Title.mp3", "02 Title.mp3"…) make their playlist an audiobook: resumed, never shuffled.
  function pickedFiles(files, playlistId) {
    var list = takeStoryFiles(files, playlistId).sort(function (a, b) { return collator().compare(a.name, b.name); });
    if (!list.length) return;
    var m = list.map(function (f) { return /^(\d\d) (.+)\.mp3$/i.exec(f.name); });
    var story = list.length > 1 && m.every(function (x, i) { return x && x[2] === m[0][2] && Number(x[1]) === i + 1; });
    var p = playlistId && pls()[playlistId];
    if (story && p && !p.audiobook) { send('PLAYLIST_UPDATE', { playlist: { id: playlistId, audiobook: true } }); toast(t('story_book')); }
    enqueue(list, playlistId);
  }
  function fileButton(label, playlistId, primary) {
    return pickerButton({ label: label, primary: primary, input: { accept: 'audio/*,.mp3,.m4a,.m4b,.aac,.ogg,.oga,.flac,.wav,.wma,.zip,application/zip' },
      onFiles: function (files) { pickedFiles(files, playlistId); } });
  }
  function dropZone(playlistId) {
    // folders too: their files go into this playlist, folder after folder, in disc order
    return dropTarget(h('div', { class: 'drop' }, t('drop_here'), h('div', { class: 'small' }, t('files_hint'))),
      function (dt) { groupsFromDrop(dt).then(function (g) { addDiscs(g, playlistId); }); });
  }
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // discs on the playlists page: one line per disc (folder) being sent, with its progress
  var discSeq = 0;
  function discInfo(disc) {
    var list = uploads.filter(function (u) { return u.disc === disc; });
    var done = list.filter(function (u) { return u.status === 'done'; }).length, bad = list.filter(function (u) { return u.status === 'error'; });
    var cur = list.filter(function (u) { return u.status === 'uploading' || u.status === 'processing' || u.status === 'converting'; })[0];
    var st = cur ? cur.name + ' · ' + (cur.status === 'processing' ? t('processing') : upLabel(cur) + ' ' + Math.round(cur.progress * 100) + ' %')
      : done + bad.length < list.length ? t('queued') : bad.length ? t('disc_errors', bad.length) : t('done');
    return { n: list.length, done: done, bad: bad, st: st, frac: (done + bad.length + (cur ? cur.progress : 0)) / Math.max(1, list.length),
             over: done + bad.length === list.length };
  }
  function updateDiscRow(disc) {
    var el = document.querySelector('[data-disc="' + disc.id + '"]');
    if (!el) return;
    var i = discInfo(disc);
    el.querySelector('.bar > i').style.width = Math.round(i.frac * 100) + '%';
    el.querySelector('.st').textContent = i.st;
  }
  function discsBlock() {
    var discs = [];
    uploads.forEach(function (u) { if (u.disc && discs.indexOf(u.disc) < 0) discs.push(u.disc); });
    if (!discs.length) return null;
    var running = discs.some(function (d) { return !discInfo(d).over; });
    return h('div', { class: 'card uploads', 'data-k': 'discs' }, discs.map(function (d) {
      var i = discInfo(d);
      return h('div', { class: 'up' + (i.over ? (i.bad.length ? ' error' : ' done') : ''), 'data-disc': d.id },
        h('div', { class: 'row' }, h('div', { class: 'grow ellipsis' }, '💿 ' + d.title), h('span', { class: 'small muted' }, t('disc_progress', i.done, i.n))),
        h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(i.frac * 100) + '%' })),
        h('div', { class: 'st small' }, i.st),
        i.bad.map(function (u) { return h('div', { class: 'small accent-text ellipsis' }, u.name + t('colon') + u.error); }));
    }), running ? null : h('div', { class: 'up' }, h('button', { class: 'btn ghost block', 'data-k': 'discclear', onclick: function () {
      uploads = uploads.filter(function (u) { return !u.disc; }); render();
    } }, t('clear_done'))));
  }
  // "Add albums": a folder picker, on computers (phones cannot pick a folder)
  function discButton() {
    if (!canHover || !('webkitdirectory' in document.createElement('input'))) return null;
    return pickerButton({ label: t('disc_add'), k: 'discadd', input: { webkitdirectory: true, 'data-k': 'discinput' },
      onFiles: function (files) { addDiscs(groupsFromList(files), null); } });
  }
  function discDrop() {
    if (!canHover) return null;
    return dropTarget(h('div', { class: 'drop', 'data-k': 'discdrop' }, t('disc_drop'), h('div', { class: 'small' }, t('disc_hint', mp3Kbps()))),
      function (dt) { groupsFromDrop(dt).then(function (g) { addDiscs(g, null); }); });
  }

  /* ------------------------------------------------------------------ the story studio */
  // A story is read aloud on the project's site, in a tab this page opens: a page served by the Jooki
  // (http) has no right to the microphone, and a page of the site (https) has no right to write to the
  // Jooki. So the studio hands the finished story back from tab to tab (docs/studio.html, "oj-story").
  // A story can also come as one file (the studio's "Send or save the story": a zip with the pages, the
  // cover and story.json), opened here with "Open a story" (08c-story-file.js). Both end in storyArrives.
  var STUDIO = 'https://guillain-rdcde.github.io', storySeen = {};
  function openStudio() { window.open(STUDIO + '/OpenJooki/studio.html#jooki=' + encodeURIComponent(location.origin)); }
  // The story becomes a new playlist, an audiobook, its pages queued in order; then the question of the
  // token. told(ok) hears the outcome (the studio waits for it). This tab may have slept behind the
  // studio's for a whole book: its connection can look open and be dead, so the Jooki is asked to answer
  // first (whenAnswering), and a playlist that never shows up is asked for once more.
  function storyArrives(title, files, cover, told) {
    title = String(title || '').slice(0, 100) || t('story_default');
    // the same story sent twice (a second tap in the studio) is added once, and the studio hears of it each time
    var sig = title + '/' + files.map(function (f) { return f.size; }).join(',');
    var seen = storySeen[sig];
    if (seen && Date.now() - seen.at < 120000) { if (told) { if (seen.done) told(true); else seen.waiting.push(told); } return; }
    seen = storySeen[sig] = { at: Date.now(), done: false, waiting: told ? [told] : [] };
    var before = Object.keys(pls());
    function tell(ok) { var w = seen.waiting; seen.waiting = []; w.forEach(function (f) { f(ok); }); }
    function fail() { delete storySeen[sig]; toast(t('up_fail') + t('colon') + title, 'error'); tell(false); }
    function ask(again) {
      whenAnswering(function () {
        // asked once already: the Jooki may have made it and the answer got lost on the way
        var made = again ? Object.keys(pls()).filter(function (k) { return before.indexOf(k) < 0 && (pls()[k] || {}).title === title; })[0] : null;
        (made ? Promise.resolve(made) : createPlaylist(title, true)).then(function (id) {
          enqueue(files, id);
          seen.done = true; tell(true);
          toast(t('story_got', title));
          go('#/p/' + encodeURIComponent(id));
          charPickerModal(Object.assign({ id: id }, pls()[id]), { story: true, cover: cover || null });
        }, function () { if (again) fail(); else ask(true); });
      }, fail);
    }
    ask(false);
  }
  window.addEventListener('message', function (e) {
    var d = e.data, from = e.source;
    if (e.origin !== STUDIO || !d || d.type !== 'oj-story' || !Array.isArray(d.files)) return;
    var files = d.files.filter(function (f) { return f && f.blob instanceof Blob && f.blob.size; })
      .map(function (f) { return new File([f.blob], String(f.name || 'page.mp3').slice(0, 120), { type: 'audio/mpeg' }); });
    if (!files.length) return;
    var cover = d.cover && d.cover.blob instanceof Blob && d.cover.blob.size ? d.cover.blob : null;
    storyArrives(d.title, files, cover, function (ok) {
      // the studio closes itself on 'got', keeps the story on 'failed'; its tab may be gone: the story is here anyway
      try { from.postMessage({ type: ok ? 'oj-story-got' : 'oj-story-failed' }, STUDIO); } catch (err) {}
    });
  });

  // ---- a token put on the Jooki while a sheet waits for it ----------------
  // What the Jooki tells about its tokens: state.nfc carries the token on it right now (a character, a
  // flat token), and a foreign tag (an NFC sticker) only bumps its `seen` count in db.tokens. A watch
  // remembers both as they were, and calls back with the first character that changes. stop() ends it.
  function watchToken(cb) {
    var seen = {}, nfc = isUserChar(S.nfc.starId) ? S.nfc.starId : null, on = true;
    Object.keys(S.db.tokens).forEach(function (k) { seen[k] = Number((S.db.tokens[k] || {}).seen) || 0; });
    function fresh() {
      var now = S.nfc.starId;
      if (isUserChar(now) && now !== nfc) return now;
      var hit = null;
      Object.keys(S.db.tokens).forEach(function (k) {
        var tk = S.db.tokens[k] || {};
        if (!hit && isUserChar(tk.starId) && (Number(tk.seen) || 0) > (seen.hasOwnProperty(k) ? seen[k] : 0)) hit = tk.starId;
      });
      return hit;
    }
    waiters.push(function () {
      if (!on) return true;
      var s = fresh();
      if (!s) return false;
      on = false; cb(s); return true;
    });
    return { stop: function () { on = false; } };
  }

  // ---- the cover of the book becomes the token's picture ------------------
  // The middle of the cover, in a circle, 128 px, like a photo from the editor (16-token-photo.js);
  // only a token of its own (a flat token, an NFC tag) carries a picture: a character has its figure.
  function coverToToken(starId, blob, done) {
    var own = ownParts(starId);
    if (!own || !blob || !window.createImageBitmap) { done(false); return; }
    var tag = own.uid, OUT = 128;
    createImageBitmap(blob).then(function (img) {
      var s = Math.min(img.width, img.height), o = document.createElement('canvas');
      o.width = OUT; o.height = OUT;
      var c = o.getContext('2d');
      c.beginPath(); c.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2); c.clip();
      c.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, OUT, OUT);
      o.toBlob(function (png) {
        if (!png) { done(false); return; }
        uploadBlob(png, 'tok_' + tag + '.png', function (uploadId) {
          if (!uploadId) { done(false); return; }
          var before = (S.db.tokens[tag] || {}).image || '';
          send('TOKEN_SET_IMAGE', { tagId: tag, uploadId: uploadId });
          var tries = 0, tm = setInterval(function () {
            var now = (S.db.tokens[tag] || {}).image || '';
            if (now && now !== before) { clearInterval(tm); done(true); }
            else if (++tries > 60) { clearInterval(tm); done(false); }
          }, 250);
        });
      }, 'image/png');
    }, function () { done(false); });
  }

  /* ------------------------------------------------------------------ a story as one file */
  // Jookistory's "Send or save the story" gives one zip: "01 Title.mp3", "02 Title.mp3"…, cover.jpg and
  // story.json ({jookistory: 1, title, pages…}). Sent by message from far away, it is opened here:
  // "Open a story" on the playlists page, or picked with "Add files" in a playlist. The zip is read
  // in the browser: its files are stored as they are (any phone opens it), a zip made again on a
  // computer may hold them deflated, which the browser inflates itself.
  var ZIP_NAME = /\.zip$/i;
  function isZip(f) { return ZIP_NAME.test(f.name) || f.type === 'application/zip' || f.type === 'application/x-zip-compressed'; }
  function zipU16(b, i) { return b[i] | (b[i + 1] << 8); }
  // file -> Promise of [{name, blob}] (folders, Mac leftovers and hidden files left out)
  function readZip(file) {
    return readBytes(file, 0, file.size).then(function (b) {
      var n = b.length, eocd = -1;
      for (var i = n - 22; i >= 0 && i >= n - 66000; i--) if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) { eocd = i; break; }
      if (eocd < 0) throw new Error('not a zip');
      var count = zipU16(b, eocd + 10), at = u32le(b, eocd + 16), out = [];
      for (var k = 0; k < count; k++) {
        if (u32le(b, at) !== 0x02014b50) break;
        var method = zipU16(b, at + 10), csize = u32le(b, at + 20), usize = u32le(b, at + 24), nl = zipU16(b, at + 28), el = zipU16(b, at + 30), cl = zipU16(b, at + 32), local = u32le(b, at + 42);
        var name = utf8At(b, at + 46, nl);
        at += 46 + nl + el + cl;
        var base = name.split('/').pop();
        if (!base || name.indexOf('__MACOSX/') === 0 || base.charAt(0) === '.' || name.slice(-1) === '/') continue;
        var start = local + 30 + zipU16(b, local + 26) + zipU16(b, local + 28);
        var data = b.subarray(start, start + csize);
        if (method === 0) out.push({ name: base, blob: new Blob([data]) });
        else if (method === 8 && window.DecompressionStream) out.push({ name: base, blob: new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(), size: usize });
        else throw new Error('unsupported');
      }
      return Promise.all(out.map(function (e) { return Promise.resolve(e.blob).then(function (blob) { return { name: e.name, blob: blob }; }); }));
    });
  }
  // the story in the zip: its title, its pages as Files in order, its cover; null when there is no page
  function storyOfZip(entries) {
    var meta = null, pages = [], cover = null;
    return Promise.all(entries.map(function (e) {
      if (e.name.toLowerCase() === 'story.json') return readBytes(e.blob, 0, Math.min(e.blob.size, 10000)).then(function (b) { try { meta = JSON.parse(utf8At(b, 0, b.length)); } catch (err) { meta = null; } });
      if (/^cover\.(jpe?g|png)$/i.test(e.name)) cover = e.blob;
      else if (AUDIO_EXT.test(e.name) && e.blob.size > 5000) pages.push(new File([e.blob], e.name, { type: 'audio/mpeg' }));
      return null;
    })).then(function () {
      if (!pages.length) return null;
      pages.sort(function (a, b) { return collator().compare(a.name, b.name); });
      var m = /^\d\d (.+)\.\w+$/.exec(pages[0].name);
      var title = meta && typeof meta.title === 'string' && meta.title.trim() ? meta.title.trim() : m ? m[1] : cleanTitle(pages[0].name);
      return { title: title, pages: pages, cover: cover };
    });
  }
  // a zip picked or dropped: into that playlist (an audiobook from then on), or as a new playlist named after the story
  function openStoryFile(file, playlistId) {
    readZip(file).then(storyOfZip).then(function (st) {
      if (!st) { toast(t('story_file_bad') + t('colon') + file.name, 'error'); return; }
      if (playlistId) {
        var p = pls()[playlistId];
        if (p && !p.audiobook) { send('PLAYLIST_UPDATE', { playlist: { id: playlistId, audiobook: true } }); toast(t('story_book')); }
        enqueue(st.pages, playlistId);
      } else storyArrives(st.title, st.pages, st.cover);
    }, function () { toast(t('story_file_bad') + t('colon') + file.name, 'error'); });
  }
  // the files of a pick or a drop, their zips taken out and opened as stories; the rest comes back
  function takeStoryFiles(files, playlistId) {
    var rest = [];
    Array.prototype.forEach.call(files, function (f) { if (isZip(f)) openStoryFile(f, playlistId); else rest.push(f); });
    return rest;
  }
  // the card on the playlists page: a file picker that looks like "New playlist"
  function storyFileCard() {
    var inp = h('input', { type: 'file', accept: '.zip,application/zip', class: 'sr', 'aria-hidden': 'true', tabindex: '-1', 'data-k': 'storyfile',
      onchange: function () { if (inp.files && inp.files.length) takeStoryFiles(inp.files, null); inp.value = ''; } });
    return h('label', { class: 'card pl newpl', role: 'button', tabindex: '0', 'data-k': 'storyopen',
      onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } } },
      icon('upload'), t('story_open'), h('div', { class: 'small', style: 'font-weight:400' }, t('story_open_sub')), inp);
  }

  /* ------------------------------------------------------------------ token visuals */
  function tokVisual(starId, cls, live) {
    var c = charInfo(starId);
    var el = h('div', { class: 'tok ' + (cls || '') + (live ? ' live' : ''), title: charName(starId) });
    if (!starId) { el.className += ' none'; el.appendChild(icon('token')); return el; }
    var own = ownParts(starId), ftk = own && S.db.tokens[own.uid], src = ftk && tokImgSrc(ftk.image);
    if (src) {   // its picture: from the library, or a photo (a 128 px PNG on the Jooki, see tokenImageEditor)
      var pic = h('img', { src: src, alt: '' });
      pic.onerror = function () { pic.replaceWith(h('span', { class: 'letter' }, (charName(starId) || '?').charAt(0))); };
      el.appendChild(pic); return el;
    }
    if (own && own.kind !== 'tag') c = charInfo(own.kind === 'flat' ? 'Jooki.Flat' : 'Jooki.ThankYou');   // no picture yet: the round token
    if (c.art && c.art.charAt(0) === '#') el.appendChild(h('div', { class: 'disc', style: 'background:' + c.art }));
    else if (c.art) {
      var img = h('img', { src: MEDIA + c.art, alt: '' });
      img.onerror = function () { img.replaceWith(h('span', { class: 'letter' }, (charName(starId) || '?').charAt(0))); };
      el.appendChild(img);
    } else el.appendChild(h('span', { class: 'letter' }, (charName(starId) || '?').charAt(0)));
    return el;
  }

  /* ------------------------------------------------------------------ routing */
  function route() {
    var hs = (location.hash || '#/').replace(/^#/, '');
    var parts = hs.split('/').filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    return { name: parts[0] || 'playlists', arg: parts[1] || null };
  }
  function go(hash) { if (location.hash !== hash) location.hash = hash; else render(); }
  // How many pages of this one lie behind us, kept on each history entry: the top bar's arrow goes
  // back one of them (#62). None (the page was opened here, or reloaded): it goes to the parent.
  var depth = (history.state && history.state.oj) || 0;
  window.addEventListener('hashchange', function () {
    if (history.state && typeof history.state.oj === 'number') depth = history.state.oj;
    else history.replaceState({ oj: ++depth }, '');
  });
  function goBack() {
    // the music server's folders are one address: there, one step back is the folder above
    var w = obj(S.webdav), url = obj(w.browse).url;
    if (location.hash === '#/settings/webdav' && ui.wdNew) { ui.wdNew = false; render(); return true; }   // the form for one more server: back closes it
    if (location.hash === '#/settings/webdav' && url && url !== w.url) { send('OJ_WEBDAV_LIST', { url: wdParent(url, w.url) }); return true; }
    if (!depth) return false;
    history.back();
    return true;
  }
  window.addEventListener('hashchange', function () { ui.sel = {}; ui.search = ''; ui.editTitle = null; ui.ordering = false; ui.addr = undefined; ui.addrBad = false; ui.wdNew = false; window.scrollTo(0, 0); render(); });

  /* ------------------------------------------------------------------ UI state */
  var ui = { search: '', sel: {}, editTitle: null, dragging: false, ordering: false };

  /* ------------------------------------------------------------------ views */
  function playPlaylist(p) {
    var random = typeof p.random_start === 'boolean' ? p.random_start : !!S.audio.config.random_start;
    var args = { playlistId: p.id };
    if (p.spotify || (random && !p.audiobook)) args.restart = true;
    send('PLAYLIST_PLAY', args);
  }
  // the home page while its playlists are being put in order (#64): one row each, moved by the handle
  function viewOrder(list) {
    var ids = list.map(function (p) { return p.id; });
    return [h('div', { class: 'row orderbar' }, h('span', { class: 'grow small muted' }, t('order_help')),
        h('button', { class: 'btn primary', 'data-k': 'orderdone', onclick: function () { ui.ordering = false; render(); } }, icon('check'), t('order_done'))),
      h('ul', { class: 'card list', 'data-list': 'playlists' }, list.map(function (p) {
        return h('li', { 'data-order': p.id },
          h('span', { class: 'handle', 'aria-hidden': 'true', onpointerdown: function (e) { startDrag(e, function (from, to) { movePlaylist(ids, from, to); }); } }, icon('grip')),
          tokVisual(starOfPlaylist(p), 'sm'), h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, p.title || '—')));
      })),
      list.some(function (p) { return typeof p.pos === 'number'; }) ? h('div', { class: 'actions' },
        h('button', { class: 'btn', 'data-k': 'orderaz', onclick: function () { sendOrder([]); } }, icon('sort'), t('order_az'))) : null];
  }
  function viewPlaylists() {
    var list = userPlaylists();
    if (ui.ordering && list.length > 1) return viewOrder(list);
    var np = S.audio.nowPlaying;
    var un = unusedIds().length;
    var cards = list.map(function (p) {
      var n = arr(p.tracks).length;
      var total = plDuration(p.tracks);
      var card = h('div', { class: 'card pl' + (np.playlistId === p.id ? ' active' : ''), role: 'link', tabindex: '0', 'data-pl': p.id,
        onclick: function () { go('#/p/' + encodeURIComponent(p.id)); },
        onkeydown: function (e) { if (e.key === 'Enter') go('#/p/' + encodeURIComponent(p.id)); } },
        h('div', { class: 'ph' }, tokVisual(starOfPlaylist(p), 'sm', isTokenOn(p))),
        h('div', { class: 'name' }, p.title || '—'),
        h('div', { class: 'meta' }, p.spotify ? t('sp_playlist') : t('n_tracks', n) + (total ? ' · ' + fmtTotal(total) : '') + (p.audiobook ? ' · ' + t('audiobook') : '')),
        n || p.spotify ? h('button', { class: 'icon-btn accent play', 'aria-label': t('play') + ' ' + (p.title || ''), onclick: function (e) {
          e.stopPropagation(); playPlaylist(p); } }, icon('play')) : null);
      return card;
    });
    cards.push(h('button', { class: 'card pl newpl', onclick: newPlaylistModal, 'data-k': 'newpl' }, icon('plus'), t('new_playlist')));
    cards.push(h('button', { class: 'card pl newpl', onclick: openStudio, 'data-k': 'story' }, icon('mic'), 'Jookistory',
      h('div', { class: 'small', style: 'font-weight:400' }, t('story_rec'))));
    cards.push(storyFileCard());
    var addDisc = discButton();
    return [
      updateAvailable() && upd.state === 'checked' ? h('div', { class: 'banner row', 'data-k': 'updbanner' }, h('span', { class: 'grow' }, t('upd_banner', upd.latest)),
        h('a', { href: '#/settings/update' }, t('upd_see'))) : null,
      un ? h('div', { class: 'banner row' }, h('span', { class: 'grow' }, t('unused_banner', un)),
        h('a', { href: '#/library/unused' }, t('see'))) : null,
      list.length ? null : h('div', { class: 'empty' }, h('div', { class: 'big' }, '🎵'), t('no_playlists')),
      h('div', { class: 'plgrid' }, cards),
      list.length > 1 ? h('div', { class: 'actions' }, h('button', { class: 'btn ghost', 'data-k': 'orderbtn', onclick: function () { ui.ordering = true; render(); window.scrollTo(0, 0); } }, icon('sort'), t('order_btn'))) : null,
      discsBlock(),
      addDisc ? h('div', { class: 'actions', style: 'margin-top:14px' }, addDisc) : null,
      discDrop()
    ];
  }

  // star: the character whose sheet asked for it (Tokens), the new playlist is born on it; uid: the one token it is for (#65)
  function newPlaylistModal(prefillTracks, star, uid) {
    var name = '';
    function create() {
      var v = name.trim();
      if (!v) return;
      closeModal();
      // given up after two minutes (time to type the parent code), and never another one's playlist: a token would start it
      var wait = whenNewPlaylist(function (k) { return notTrash(k) && (!uid || pls()[k].title === v); }, 120000);
      wait.then(function (fresh) {
        if (uid) send('TOKEN_EDIT', { tagId: uid, playlist: fresh }); else dropOwnPlaylist(star);
        if (Array.isArray(prefillTracks) && prefillTracks.length) {
          send('PLAYLIST_UPDATE', { playlist: { id: fresh, tracks: prefillTracks } });
          toast(t('added', prefillTracks.length));
        } else go('#/p/' + encodeURIComponent(fresh));
      }, function () {});
      var msg = { title: v, audiobook: false };
      if (star) msg.star = star;
      if (send('PLAYLIST_NEW', msg) === false) wait.cancel();   // offline
    }
    openModal({
      autofocus: 'plname',
      render: function () {
        return [h('h3', null, t('new_playlist')),
          field(t('name'), { 'data-k': 'plname', maxlength: '100', placeholder: t('playlist_name_ph'), value: name,
              oninput: function (e) { name = e.target.value; var b = document.querySelector('[data-k="plcreate"]'); if (b) b.disabled = !name.trim(); },
              onkeydown: function (e) { if (e.key === 'Enter') create(); } }),
          modalFoot(t('create'), create, { k: 'plcreate', disabled: !name.trim() })];
      }
    });
  }

  // the grid of characters to pick from (the ones seen on this Jooki first); `none` adds "no token"
  function charGrid(chosen, selfId, pick, none) {
    var seen = {};
    Object.keys(S.db.tokens).forEach(function (k) { var s = S.db.tokens[k] && S.db.tokens[k].starId; if (isUserChar(s)) seen[s] = true; });
    function opt(id) {
      var other = id ? playlistOfChar(id) : null;
      if (other && other.id === selfId) other = null;
      return h('button', { class: 'charopt' + (chosen === id ? ' sel' : ''), 'data-char': id || 'none', 'aria-pressed': chosen === id ? 'true' : 'false',
        onclick: function () { pick(id); renderModal(); } },
        tokVisual(id, 'sm'), h('div', null, id ? charName(id) : t('no_token')), other ? h('div', { class: 'taken' }, t('used_by', other.title || '—')) : null);
    }
    var ids = CHARS.map(function (c) { return c[0]; }).filter(function (id) { return id !== 'Jooki.ThankYou'; });
    Object.keys(seen).forEach(function (s) { if (ids.indexOf(s) < 0) ids.push(s); });
    ids.sort(function (a, b) { return (seen[b] ? 1 : 0) - (seen[a] ? 1 : 0) || charInfo(a).order - charInfo(b).order; });
    return h('div', { class: 'chargrid' }, none ? opt(null) : null, ids.map(opt));
  }
  function tokenNames(uids) { return uids.map(function (u) { return tokenTitle(S.db.tokens[u].starId, u); }).join(', '); }
  // the tokens of a character that will not start this playlist, as they have one of their own (#65)
  function apartNote(sid, plId) {
    var n = !sid || ownParts(sid) ? '' : tokenNames(Object.keys(S.db.tokens).filter(function (u) {
      var o = ownPlaylistOf(u); return S.db.tokens[u].starId === sid && o && o.id !== plId; }).sort());
    return n ? h('div', { class: 'banner', style: 'margin-top:12px', 'data-k': 'tokapart' }, t('tok_apart', n)) : null;
  }
  // The character that starts a playlist: picked in the grid, or the token put on the Jooki while the
  // sheet is open (watchToken). opts.story: the sheet opens for a story that just arrived; opts.cover:
  // the book's cover, which becomes the picture of a token of its own (coverToToken).
  function charPickerModal(p, opts) {
    opts = opts || {};
    var chosen = p.star || null, live = null, watch = null;
    function arm() {
      if (watch) watch.stop();
      watch = watchToken(function (sid) { chosen = sid; live = sid; renderModal(); arm(); });
    }
    arm();
    function save() {
      watch.stop();
      // the first character is chosen here; those it is shared with stay, as the sheet says (#65)
      var star = chosen || null, rest = starsOf(pls()[p.id]).slice(1);
      if (star !== (p.star || null) && rest.indexOf(star) < 0) { dropOwnPlaylist(star); setStars(p.id, star ? [star].concat(rest) : rest); }
      closeModal();
      if (star && opts.cover) coverToToken(star, opts.cover, function (ok) { if (ok) toast(t('cover_set', charName(star))); });
    }
    openModal({
      onclose: function () { watch.stop(); },
      render: function () {
        var other = chosen ? playlistOfChar(chosen) : null;
        if (other && other.id === p.id) other = null;
        // characters it is shared with, and tokens with a playlist of their own (#65)
        var mine = starsOf(p).slice(1).map(charName).concat(tokenNames(tokensOfPlaylist(p.id)) || []).join(', ');
        return [h('h3', null, opts.story ? t('story_token_t') : t('token_for')), h('p', { class: 'small muted' }, opts.story ? t('story_token_help') : t('token_help')),
          h('p', { class: 'small tokwait' + (live ? ' accent-text' : ' muted'), 'data-k': 'tokwait' }, live ? t('token_seen', charName(live)) : t('token_live')),
          charGrid(chosen, p.id, function (id) { chosen = id; live = null; }, true),
          other ? h('div', { class: 'banner', style: 'margin-top:12px' }, t('token_moved', other.title || '—')) : null,
          mine ? h('div', { class: 'banner', style: 'margin-top:12px', 'data-k': 'tokmine' }, t('tok_mine', mine)) : null,
          apartNote(chosen, p.id),
          h('div', { class: 'foot' }, h('button', { class: 'btn', onclick: closeModal }, opts.story ? t('later') : t('cancel')),
            h('button', { class: 'btn primary', 'data-k': 'charsave', onclick: save }, t('save')))];
      }
    });
  }

  // What Spotify plays on the Jooki, kept as a playlist, on a character or with no token (#70) (1.x "preset", the Muuselabs app had it):
  // the Jooki asks Spotify for a preset of what plays, the core stores it in a new playlist.
  function spotifySaveModal() {
    var np = S.audio.nowPlaying;
    var name = cleanTitle(np.source || np.track || '') || 'Spotify', chosen, saving = false;   // chosen: undefined = not yet, null = no token
    function save() {
      var v = name.trim();
      if (!v || chosen === undefined || saving) return;
      saving = true; renderModal();
      var star = chosen, over = false;
      var wait = whenNewPlaylist(function (k) { return pls()[k] && pls()[k].spotify; }, 20000);
      wait.then(function (fresh) {
        over = true; closeModal();
        var title = pls()[fresh].title || v;
        if (star) dropOwnPlaylist(star);
        toast(star ? t('sp_saved', charName(star), title) : t('sp_saved_none', title));
        go('#/p/' + encodeURIComponent(fresh));
      }, function () { over = true; saving = false; renderModal(); toast(t('sp_timeout'), 'error'); });
      // an error answer (Spotify paused meanwhile) comes as the usual toast; let the parent try again
      onCmdError = function () { if (over) return; over = true; wait.cancel(); saving = false; renderModal(); };
      send('PLAYLIST_NEW_SPOTIFY', star ? { title: v, star: star } : { title: v });
    }
    openModal({
      autofocus: 'spname',
      render: function () {
        var other = chosen ? playlistOfChar(chosen) : null;
        return [h('h3', null, t('sp_save_title')), h('p', { class: 'small muted' }, t('sp_save_help')),
          field(t('name'), { 'data-k': 'spname', maxlength: '100', value: name,
              oninput: function (e) { name = e.target.value; var b = document.querySelector('[data-k="spsaveok"]'); if (b) b.disabled = !name.trim() || chosen === undefined; } }),
          h('div', { class: 'small muted', style: 'margin:12px 0 6px' }, t('sp_pick_char')),
          charGrid(chosen, null, function (id) { chosen = id; }, true),
          other ? h('div', { class: 'banner', style: 'margin-top:12px' }, t('token_moved', other.title || '—')) : null,
          apartNote(chosen, null),
          modalFoot(saving ? t('sp_saving') : t('save'), save, { k: 'spsaveok', disabled: saving || !name.trim() || chosen === undefined })];
      }
    });
  }

  // "Delete playlist": asks, then the tracks go to Unused and the page goes home
  function deletePlaylistBtn(p, id) {
    return h('div', { class: 'actions' }, h('button', { class: 'btn danger', onclick: function () {
      confirmBox(t('delete_playlist_q', p.title || '—'), t('delete_playlist_text'), t('delete'), true).then(function (ok) {
        if (!ok) return;
        send('PLAYLIST_DELETE', { playlistId: id });
        go('#/');
      });
    } }, icon('trash'), t('delete_playlist')));
  }
  // "Pick up where it stopped" of a Spotify playlist: on its page and on its character's sheet
  function resumeSwitch(p, id, k) {
    return h('div', { class: 'card', style: 'margin-top:16px' },
      h('label', { class: 'switch' }, h('div', null, h('div', null, t('sp_resume')), h('div', { class: 'small muted' }, t('sp_resume_help'))),
        h('input', { type: 'checkbox', role: 'switch', checked: !!p.resume, 'data-k': k || 'spresume', onchange: function (e) { send('PLAYLIST_UPDATE', { playlist: { id: id, resume: e.target.checked } }); } })));
  }
  function viewPlaylist(id) {
    if (id === 'TRASH') { setTimeout(function () { go('#/library/unused'); }, 0); return []; }
    var p = pls()[id];
    if (!p) return h('div', { class: 'empty' }, h('p', null, t('playlist_missing')), h('a', { class: 'btn', href: '#/' }, t('back')));
    p = Object.assign({ id: id }, p);
    var tracks = arr(p.tracks);
    var np = S.audio.nowPlaying;
    var total = plDuration(tracks);
    var editing = ui.editTitle !== null;
    function saveTitle() {
      var v = (ui.editTitle || '').trim();
      if (!v) { toast(t('err_empty_title'), 'error'); return; }
      if (v !== p.title) send('PLAYLIST_UPDATE', { playlist: { id: id, title: v } });
      ui.editTitle = null; render();
    }
    var head = h('div', { class: 'card plhead' },
      h('button', { class: 'tokbtn', 'aria-label': t('choose_token'), onclick: function () { charPickerModal(p); }, 'data-k': 'tokbtn' },
        tokVisual(starOfPlaylist(p), '', isTokenOn(p))),
      h('div', { class: 'grow' },
        editing ? h('div', { class: 'edit-title' },
          h('input', { class: 'input', 'data-k': 'title', maxlength: '100', value: ui.editTitle, 'aria-label': t('name'),
            oninput: function (e) { ui.editTitle = e.target.value; },
            onkeydown: function (e) { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { e.stopPropagation(); ui.editTitle = null; render(); } } }),
          h('button', { class: 'icon-btn', 'aria-label': t('save'), onclick: saveTitle }, icon('check')),
          h('button', { class: 'icon-btn', 'aria-label': t('cancel'), onclick: function () { ui.editTitle = null; render(); } }, icon('x')))
          : h('h2', { class: 'row' }, h('span', { class: 'grow' }, p.title || '—'),
            h('button', { class: 'icon-btn', 'aria-label': t('rename'), 'data-k': 'renamebtn', onclick: function () { ui.editTitle = p.title || ''; render(); setTimeout(function () {
              var el = document.querySelector('[data-k="title"]'); if (el) { el.focus(); el.select(); } }, 0); } }, icon('edit'))),
        h('div', { class: 'small muted' }, (starsOf(p).map(charName).concat(tokensOfPlaylist(id).map(function (uid) { return S.db.tokens[uid].name || charName(S.db.tokens[uid].starId); })).join(', ') || t('no_token')) + ' · ' + (p.spotify ? t('sp_playlist') : t('n_tracks', tracks.length) + (total ? ' · ' + fmtTotal(total) : '')))));
    if (p.spotify) {
      // a Spotify preset: it plays from Spotify, there is nothing of ours to add or sort
      return [head, h('div', { class: 'actions' },
          h('button', { class: 'btn primary', 'data-k': 'spplay', onclick: function () { playPlaylist(p); } }, icon('play'), t('play'))),
        h('div', { class: 'card empty', 'data-k': 'sphelp' }, h('div', { class: 'big' }, '🎧'), h('div', null, t('sp_playlist')), h('div', { class: 'small' }, t('sp_playlist_help'))),
        resumeSwitch(p, id), h('div', { class: 'card', style: 'margin-top:16px' }, p.resume || p.audiobook ? null : modeRows(p, id), plVolume(p, id)),
        deletePlaylistBtn(p, id)];
    }
    var actions = h('div', { class: 'actions' },
      tracks.length ? h('button', { class: 'btn primary', onclick: function () { playPlaylist(p); } }, icon('play'), t('play')) : null,
      fileButton(t('add_files'), id, !tracks.length),
      h('button', { class: 'btn', onclick: function () { libraryPickerModal(p); } }, icon('lib'), t('from_library')),
      h('button', { class: 'btn', onclick: function () { radioModal(p); } }, icon('radio'), t('web_radio')),
      tracks.length > 1 ? h('button', { class: 'btn', 'data-k': 'sortbtn', onclick: function () { sortModal(p); } }, icon('sort'), t('sort')) : null);
    var list;
    if (!tracks.length) {
      list = h('div', { class: 'card empty' }, h('div', { class: 'big' }, '🎶'), h('div', null, t('empty_playlist')), h('div', { class: 'small' }, t('empty_playlist_hint')));
    } else {
      list = h('ul', { class: 'card list', 'data-list': 'tracks' }, tracks.map(function (tid, i) {
        var tr = S.db.tracks[tid];
        var playing = np.playlistId === id && np.trackIndex === i + 1;
        return h('li', { class: 'clickable' + (playing ? ' playing' : ''), 'data-i': i, 'data-track': tid,
          onclick: function (e) { if (e.target.closest('button,.handle')) return; send('PLAYLIST_PLAY', { playlistId: id, trackIndex: i + 1 }); } },
          h('span', { class: 'handle', 'aria-hidden': 'true', onpointerdown: function (e) { startDrag(e, function (from, to) { moveTrack(id, from, to); }); } }, icon('grip')),
          h('span', { class: 'num' }, playing ? '♪' : String(i + 1)),
          h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, trackTitle(tid)), h('div', { class: 'sub ellipsis' }, trackSub(tr))),
          h('button', { class: 'icon-btn', 'aria-label': t('removed_from') + t('colon') + trackTitle(tid), 'data-remove': i, onclick: function () {
            var old = tracks.slice();
            var nt = tracks.slice(); nt.splice(i, 1);
            optimisticTracks(id, nt);
            send('PLAYLIST_UPDATE', { playlist: { id: id, tracks: nt } });
            toast(t('removed_from'), null, { label: t('undo'), fn: function () { optimisticTracks(id, old); send('PLAYLIST_UPDATE', { playlist: { id: id, tracks: old } }); } });
          } }, icon('x')));
      }));
    }
    var rs = p.audiobook ? S.bedtime.resume[id] : null;
    var ri = rs ? tracks.indexOf(rs.id) : -1;
    var more = h('div', { class: 'card', style: 'margin-top:16px' },
      h('label', { class: 'switch' }, h('div', null, h('div', null, t('audiobook')), h('div', { class: 'small muted' }, t('audiobook_help'))),
        h('input', { type: 'checkbox', role: 'switch', checked: !!p.audiobook, 'data-k': 'audiobook', onchange: function (e) { send('PLAYLIST_UPDATE', { playlist: { id: id, audiobook: e.target.checked } }); } })),
      // its own playback modes; nothing for an audiobook or a streaming service, which do not use them
      p.audiobook || p.spotify || p.deezer ? null : modeRows(p, id),
      // its own lights while it plays (#54)
      typeof S.audio.config.party_s === 'number' ? plLights(p, id) : null,
      plVolume(p, id),
      p.audiobook && S.bedtime.cfg.start !== undefined && tracks.length ? h('div', { class: 'kv col', 'data-k': 'resume' },
        h('span', { class: 'muted' }, ri >= 0 ? t('resume_at', ri + 1, Number(rs.pos) > 20000 ? fmtTime((Number(rs.pos) - 15000) / 1000) : '') : t('resume_done')),
        ri >= 0 ? h('button', { class: 'btn ghost', 'data-k': 'resumereset', onclick: function () { send('OJ_RESUME_RESET', { playlistId: id }); } }, t('resume_restart')) : null) : null);
    return [head, actions, uploadsBlock(id), canHover ? dropZone(id) : null, list, more, deletePlaylistBtn(p, id)];
  }
  // shuffle / repeat of a playlist: its own (#22) or, without one, the Settings'
  function plModes(p) {
    var c = S.audio.config || {};
    return { shuffle: p && typeof p.shuffle_mode === 'boolean' ? p.shuffle_mode : !!c.shuffle_mode,
             rep: p && typeof p.repeat_mode === 'number' ? p.repeat_mode : (Number(c.repeat_mode) || 0) };
  }
  function repName(r) { return r === 2 ? t('rep_one') : r === 1 ? t('rep_all') : t('s_off'); }
  function modeRows(p, id) {
    var c = S.audio.config || {};
    function row(label, k, cur, opts, onch) {
      return h('label', { class: 'switch pick' }, h('div', null, label),
        h('select', { class: 'input mini', 'data-k': k, onchange: function (e) { e.target.blur(); onch(e.target.value); } },
          opts.map(function (o) { return h('option', { value: o[0], selected: o[0] === cur ? 'selected' : null }, o[1]); })));
    }
    return [
      row(t('shuffle'), 'plshuffle', typeof p.shuffle_mode === 'boolean' ? (p.shuffle_mode ? 'on' : 'off') : 'settings',
        [['settings', t('pl_settings', c.shuffle_mode ? t('s_on') : t('s_off'))], ['on', t('s_on')], ['off', t('s_off')]],
        function (v) { send('PLAYLIST_UPDATE', { playlist: { id: id, shuffle_mode: v === 'settings' ? 'settings' : v === 'on' } }); }),
      row(t('random_start'), 'plrandomstart', typeof p.random_start === 'boolean' ? (p.random_start ? 'on' : 'off') : 'settings',
        [['settings', t('pl_settings', c.random_start ? t('s_on') : t('s_off'))], ['on', t('s_on')], ['off', t('s_off')]],
        function (v) { send('PLAYLIST_UPDATE', { playlist: { id: id, random_start: v === 'settings' ? 'settings' : v === 'on' } }); }),
      row(t('repeat'), 'plrepeat', typeof p.repeat_mode === 'number' ? String(p.repeat_mode) : 'settings',
        [['settings', t('pl_settings', repName(Number(c.repeat_mode) || 0))], ['0', t('s_off')], ['1', t('rep_all')], ['2', t('rep_one')]],
        function (v) { send('PLAYLIST_UPDATE', { playlist: { id: id, repeat_mode: v === 'settings' ? 'settings' : Number(v) } }); })];
  }
  // a playlist louder or quieter than the others (#59): steps of the volume scale. Louder only where
  // the Jooki can play it: with the chip's volume API 2 (the new Wi-Fi chip), or already chosen.
  function plVolume(p, id) {
    var v = Number(p.volume) || 0, up = S.device.volume_api === 2 || v > 0, L = [-20, -10, 0, 10, 20];
    return h('label', { class: 'switch pick', 'data-k': 'plvolume' }, h('div', null, h('div', null, t('pl_volume')), h('div', { class: 'small muted' }, t('pl_volume_help'))),
      h('select', { class: 'input mini', 'data-k': 'plvol', onchange: function (e) { e.target.blur(); send('PLAYLIST_UPDATE', { playlist: { id: id, volume: Number(e.target.value) } }); } },
        L.filter(function (o) { return o <= 0 || up; }).concat(L.indexOf(v) < 0 || (v > 0 && !up) ? [v] : [])
          .map(function (o) { return h('option', { value: String(o), selected: o === v ? 'selected' : null }, L.indexOf(o) < 0 ? (o > 0 ? '+' : '') + o : t('plv_' + (o < 0 ? 'm' + -o : o > 0 ? 'p' + o : '0'))); })));
  }
  // a playlist's lights while it plays (#54): the usual ones, one colour, breathing, rainbow or the tree
  var FXS = ['none', 'colour', 'breathe', 'rainbow', 'tree'];
  function plLights(p, id) {
    var l = obj(p.lights), fx = FXS.indexOf(l.fx) > 0 ? l.fx : 'none', col = l.colour || '#7c4dff';
    function put(f, c) { send('PLAYLIST_UPDATE', { playlist: { id: id, lights: f === 'none' ? false : f === 'colour' || f === 'breathe' ? { fx: f, colour: c } : { fx: f } } }); }
    return [h('div', { class: 'switch pick', 'data-k': 'pllights' }, h('div', null, t('pl_lights')),
        h('select', { class: 'input mini', 'data-k': 'plfx', onchange: function (e) { e.target.blur(); put(e.target.value, col); } },
          FXS.map(function (f) { return h('option', { value: f, selected: f === fx ? 'selected' : null }, t('fx_' + f)); }))),
      fx === 'colour' || fx === 'breathe' ? h('div', { class: 'switch' }, h('div', null, t('pl_colour')),
        colourPick(col, 'plcolour', t('pl_colour'), function (v) { put(fx, v); })) : null];
  }
  function optimisticTracks(id, tracks) { if (pls()[id]) { pls()[id].tracks = tracks; IDX = null; render(); } }

  /* drag & drop reorder (mouse + touch through pointer events) */
  var drag = null;
  // drop(from, to): called when a row was moved
  function startDrag(e, drop) {
    var li = e.target.closest('li');
    if (!li || !e.isPrimary) return;
    e.preventDefault();
    var ul = li.parentNode;
    var items = Array.prototype.slice.call(ul.children);
    var from = items.indexOf(li);
    var rect = li.getBoundingClientRect();
    // positions are counted in the page, not in the window: the page scrolls under the finger (#60)
    drag = { li: li, from: from, to: from, y: e.clientY, startY: e.clientY + window.scrollY, h: rect.height, drop: drop, items: items, raf: 0, at: 0 };
    ui.dragging = true;
    li.classList.add('dragging');
    try { li.setPointerCapture(e.pointerId); } catch (x) {}
    li.addEventListener('pointermove', onDragMove);
    li.addEventListener('pointerup', onDragEnd);
    li.addEventListener('pointercancel', onDragEnd);
    window.addEventListener('scroll', placeDrag);
  }
  function placeDrag() {
    if (!drag) return;
    var last = drag.items.length - 1;
    // never past the ends of the list: a row pushed lower would make the page longer, without end
    var dy = Math.max(-drag.from * drag.h, Math.min((last - drag.from) * drag.h, drag.y + window.scrollY - drag.startY));
    drag.li.style.transform = 'translateY(' + dy + 'px)';
    var to = Math.max(0, Math.min(last, drag.from + Math.round(dy / drag.h)));
    if (to === drag.to) return;
    drag.to = to;
    drag.items.forEach(function (it, i) {
      if (it === drag.li) return;
      var shift = 0;
      if (drag.from < to && i > drag.from && i <= to) shift = -drag.h;
      if (drag.from > to && i < drag.from && i >= to) shift = drag.h;
      it.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
      it.style.transition = 'transform .12s';
    });
  }
  // near an edge the page scrolls by itself, also while the finger stays still; faster closer to the edge
  function dragScroll(now) {
    if (!drag) return;
    var ms = drag.at ? Math.min(50, now - drag.at) : 16;
    drag.raf = 0; drag.at = 0;
    var top = 80 - drag.y, bottom = drag.y - (window.innerHeight - 150);
    // pixels per second: the same speed on a slow phone and on a fast screen
    var step = top > 0 ? -Math.min(900, 200 + top * 9) : bottom > 0 ? Math.min(900, 200 + bottom * 5) : 0;
    if (step < 0 && drag.to === 0 || step > 0 && drag.to === drag.items.length - 1) step = 0;
    if (!step) return;
    window.scrollBy(0, Math.round(step * ms / 1000) || (step > 0 ? 1 : -1));
    placeDrag();
    drag.at = now;
    drag.raf = requestAnimationFrame(dragScroll);
  }
  function onDragMove(e) {
    if (!drag) return;
    drag.y = e.clientY;
    placeDrag();
    if (!drag.raf) drag.raf = requestAnimationFrame(dragScroll);
  }
  function onDragEnd() {
    if (!drag) return;
    var d = drag; drag = null; ui.dragging = false;
    if (d.raf) cancelAnimationFrame(d.raf);
    window.removeEventListener('scroll', placeDrag);
    d.items.forEach(function (it) { it.style.transform = ''; it.style.transition = ''; });
    d.li.classList.remove('dragging');
    d.li.removeEventListener('pointermove', onDragMove);
    d.li.removeEventListener('pointerup', onDragEnd);
    d.li.removeEventListener('pointercancel', onDragEnd);
    if (d.to !== d.from) d.drop(d.from, d.to);
    else render();
  }
  function moved(list, from, to) { var out = list.slice(); out.splice(to, 0, out.splice(from, 1)[0]); return out; }
  function moveTrack(id, from, to) {
    if (!pls()[id]) return render();
    var nt = moved(arr(pls()[id].tracks), from, to);
    optimisticTracks(id, nt);
    send('PLAYLIST_UPDATE', { playlist: { id: id, tracks: nt } });
  }
  // the playlists' own order on the home page (#64); an empty list: back to A to Z
  function sendOrder(ids) {
    Object.keys(pls()).forEach(function (k) { var i = ids.indexOf(k); if (i < 0) delete pls()[k].pos; else pls()[k].pos = i + 1; });
    IDX = null; render();
    send('OJ_PLAYLIST_ORDER', { ids: ids });
  }
  function movePlaylist(ids, from, to) { sendOrder(moved(ids, from, to)); }
  // the tracks of `ids` whose title, artist or album contains `q`, by album then title
  function filterSortTracks(ids, q) {
    var c = collator(), qq = q.trim().toLowerCase();
    if (qq) ids = ids.filter(function (k) { var tr = S.db.tracks[k]; return [trackTitle(k), tr.artist, tr.album].join(' ').toLowerCase().indexOf(qq) >= 0; });
    return ids.sort(function (a, b) { var ta = S.db.tracks[a], tb = S.db.tracks[b]; return c.compare(ta.album || '', tb.album || '') || c.compare(trackTitle(a), trackTitle(b)); });
  }
  // a track row with its checkbox (the library, "From the library"): tapping the row toggles it too.
  // o: checked, set(v), title, track (data-track), inner (under the title), after (end of the row)
  function trackCheckRow(k, o) {
    var tr = S.db.tracks[k];
    var check;
    function set(v) { o.checked = !!v; check.checked = o.checked; o.set(o.checked); }
    return h('li', { class: 'clickable', 'data-track': o.track, onclick: function (e) { if (e.target.tagName !== 'INPUT') set(!o.checked); } },
      check = h('input', { type: 'checkbox', class: 'check', checked: o.checked, 'aria-label': trackTitle(k), onchange: function (e) { set(e.target.checked); } }),
      h('div', { class: 'grow' }, h('div', { class: 'title ellipsis' }, o.title), h('div', { class: 'sub ellipsis' }, trackSub(tr)), o.inner),
      o.after);
  }
  function libraryPickerModal(p) {
    var q = '', sel = {};
    var inPl = {};
    arr(p.tracks).forEach(function (x) { inPl[x] = true; });
    function ids() { return filterSortTracks(Object.keys(S.db.tracks).filter(function (k) { var tr = S.db.tracks[k]; return !tr.isUrl || tr.webdav; }), q); }   // files, and a music server's songs (#61)
    function count() { return Object.keys(sel).filter(function (k) { return sel[k] && S.db.tracks[k]; }).length; }
    function setSelected(k, v) {
      sel[k] = v;
      var n = count(), add = modalRoot.querySelector('[data-k="libadd"]');
      if (add) { add.disabled = !n; add.textContent = n ? t('add_n', n) : t('add'); }
    }
    openModal({
      autofocus: 'libq',
      render: function () {
        var list = ids();
        return [h('h3', null, t('from_library') + ' → ' + (p.title || '')),
          h('div', { class: 'search' }, icon('search'), h('input', { class: 'input', 'data-k': 'libq', placeholder: t('search'), value: q,
            oninput: function (e) { q = e.target.value; renderModal(); } })),
          list.length ? h('ul', { class: 'list card', style: 'max-height:50vh;overflow:auto;box-shadow:none;border:1px solid var(--line)' }, list.map(function (k) {
            return trackCheckRow(k, { track: k, checked: !!sel[k], set: function (v) { setSelected(k, v); }, title: trackTitle(k),
              after: inPl[k] ? h('span', { class: 'badge' }, t('already_in')) : null });
          })) : h('div', { class: 'empty' }, t('library_empty')),
          modalFoot(count() ? t('add_n', count()) : t('add'), function () {
            var chosen = Object.keys(sel).filter(function (k) { return sel[k] && S.db.tracks[k]; });
            var cur = pls()[p.id] ? arr(pls()[p.id].tracks) : [];
            var nt = cur.concat(chosen);
            send('PLAYLIST_UPDATE', { playlist: { id: p.id, tracks: nt } });
            closeModal(); toast(t('added', chosen.length));
          }, { k: 'libadd', disabled: !count() })];
      }
    });
  }

  function radioModal(p) {
    var name = '', url = '', err = '';
    function ok() {
      var u = url.trim();
      if (!/^https?:\/\/[\w\[]/i.test(u)) { err = t('radio_url_bad'); renderModal(); return; }
      send('PLAYLIST_ADD_STREAM', { playlistId: p.id, title: name.trim() || u, url: u });
      closeModal();
    }
    openModal({
      autofocus: 'rname',
      render: function () {
        return [h('h3', null, t('radio_title')),
          field(t('radio_name'), { 'data-k': 'rname', value: name, maxlength: '100', oninput: function (e) { name = e.target.value; } }),
          field(t('radio_url'), { 'data-k': 'rurl', type: 'url', inputmode: 'url', value: url, placeholder: 'https://',
            oninput: function (e) { url = e.target.value; }, onkeydown: function (e) { if (e.key === 'Enter') ok(); } }),
          err ? h('div', { class: 'banner danger' }, err) : null,
          modalFoot(t('add'), ok)];
      }
    });
  }

  function viewLibrary(tab) {
    tab = tab === 'unused' ? 'unused' : 'all';
    var un = unusedIds();
    var unSet = {}; un.forEach(function (x) { unSet[x] = true; });
    var where = {};
    userPlaylists().forEach(function (p) { arr(p.tracks).forEach(function (x) { (where[x] = where[x] || []).push(p.title || '—'); }); });
    var all = filterSortTracks(Object.keys(S.db.tracks).filter(function (k) { return tab === 'all' || unSet[k]; }), ui.search);
    Object.keys(ui.sel).forEach(function (k) { if (all.indexOf(k) < 0) delete ui.sel[k]; });
    var chosen = all.filter(function (k) { return ui.sel[k]; });
    var nAll = Object.keys(S.db.tracks).length;
    var allChosen = all.length > 0 && chosen.length === all.length;
    return [
      h('div', { class: 'tabs', role: 'tablist' },
        h('button', { class: tab === 'all' ? 'on' : '', role: 'tab', 'aria-selected': String(tab === 'all'), onclick: function () { go('#/library'); } }, t('all') + ' (' + nAll + ')'),
        h('button', { class: tab === 'unused' ? 'on' : '', role: 'tab', 'aria-selected': String(tab === 'unused'), onclick: function () { go('#/library/unused'); } }, t('unused') + ' (' + un.length + ')')),
      h('div', { class: 'actions' }, fileButton(t('add_files'), null, false),
        // select / deselect every track currently listed (this tab, after the search filter)
        all.length ? h('button', { class: 'btn', 'data-k': 'selall', 'aria-pressed': String(allChosen), onclick: function () {
          all.forEach(function (k) { ui.sel[k] = !allChosen; }); render();
        } }, allChosen ? t('select_none') : t('select_all')) : null),
      uploadsBlock(null),
      h('div', { class: 'search' }, icon('search'), h('input', { class: 'input', 'data-k': 'libsearch', placeholder: t('search'), value: ui.search,
        oninput: function (e) { ui.search = e.target.value; render(); } })),
      all.length ? h('ul', { class: 'card list' }, all.map(function (k) {
        var tr = S.db.tracks[k];
        var w = where[k];
        return trackCheckRow(k, { track: k, checked: !!ui.sel[k], set: function (v) { ui.sel[k] = v; render(); }, title: (tr.isUrl && !tr.webdav ? '📻 ' : '') + trackTitle(k),
          inner: h('div', { class: 'sub ellipsis' }, w ? t('in_playlists') + w.join(', ') : t('in_none')) });
      })) : h('div', { class: 'card empty' }, tab === 'unused' ? t('unused_empty') : t('library_empty')),
      chosen.length ? h('div', { class: 'card selbar' },
        h('span', { class: 'grow small' }, t('selected', chosen.length)),
        h('button', { class: 'btn primary', onclick: function () { addToPlaylistModal(chosen); } }, t('add_to')),
        tab === 'unused' ? h('button', { class: 'btn danger', onclick: function () {
          confirmBox(t('delete_forever_q', chosen.length), t('delete_forever_text'), t('delete'), true).then(function (ok) {
            if (!ok) return;
            var keep = unusedIds().filter(function (x) { return chosen.indexOf(x) < 0; });
            send('PLAYLIST_UPDATE', { playlist: { id: 'TRASH', tracks: keep } });
            ui.sel = {}; toast(t('deleted'));
          });
        } }, icon('trash'), t('delete_forever')) : null) : null
    ];
  }

  function addToPlaylistModal(ids) {
    var list = userPlaylists().filter(function (p) { return !p.spotify && !p.deezer; });   // they play from there: our files never would (#66)
    openModal({
      render: function () {
        return [h('h3', null, t('choose_playlist')),
          h('ul', { class: 'list card', style: 'box-shadow:none;border:1px solid var(--line)' },
            list.map(function (p) {
              return h('li', { class: 'clickable', 'data-pl': p.id, onclick: function () {
                var cur = arr(pls()[p.id] && pls()[p.id].tracks);
                send('PLAYLIST_UPDATE', { playlist: { id: p.id, tracks: cur.concat(ids) } });
                ui.sel = {}; closeModal(); toast(t('added', ids.length)); render();
              } }, tokVisual(starOfPlaylist(p), 'xs'), h('div', { class: 'grow' }, h('div', { class: 'title' }, p.title || '—'), h('div', { class: 'sub' }, t('n_tracks', arr(p.tracks).length))));
            }),
            h('li', { class: 'clickable', onclick: function () { closeModal(); newPlaylistModal(ids); ui.sel = {}; } },
              h('div', { class: 'tok xs none' }, icon('plus')), h('div', { class: 'grow title' }, t('new_playlist')))),
          h('div', { class: 'foot' }, h('button', { class: 'btn', onclick: closeModal }, t('cancel')))];
      }
    });
  }

  var nameDraft = {};
  var tokq = '';   // the Tokens screen's search box
  function normTxt(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  // characters with a known token (grouped by character), plus those that only have a playlist
  function tokenGroups() {
    var groups = {};
    Object.keys(S.db.tokens).forEach(function (tag) {
      var tk = S.db.tokens[tag];
      if (!tk || !isUserChar(tk.starId)) return;
      (groups[tk.starId] = groups[tk.starId] || []).push(tag);
    });
    var ids = Object.keys(groups).sort(function (a, b) { return charInfo(a).order - charInfo(b).order; });
    var linkedOnly = [].concat.apply([], userPlaylists().map(starsOf)).filter(function (s) { return !groups[s]; });
    return { groups: groups, ids: ids, linkedOnly: linkedOnly };
  }
  // the details of one character (or foreign tag): its playlist, its physical tokens and their names
  var TOKENS_PAGE = 'https://guillain-rdcde.github.io/OpenJooki/tokens.html';
  var NEW_PL = 'oj:new';   // the "+ New playlist…" choice of a token's list (never a playlist id)
  // several tokens of one character each have their own card and sheet (`tag`), named by their name or number
  function tokenTitle(sid, tag) {
    var tags = (tokenGroups().groups[sid] || []).sort(), name = (S.db.tokens[tag] || {}).name;
    return name || charName(sid) + (tags.length > 1 && tags.indexOf(tag) >= 0 ? ' ' + (tags.indexOf(tag) + 1) : '');
  }
  // A playlist chosen for a character, or for one of its tokens (uid). Already started by others: share it, or
  // take it over? give(move, stars): stars are the other characters that start it
  function chooseFor(v, sid, uid, back, give) {
    var pl = pls()[v] || {}, stars = starsOf(pl), others = stars.filter(function (s) { return s !== sid; });
    // of the character's own tokens, only one that differs from it counts, and only for another token
    var users = tokensOfPlaylist(v).filter(function (u) { return u !== uid && (S.db.tokens[u].starId !== sid || (uid && others.length === stars.length)); });
    if (!others.length && !users.length) { give(true, others); return; }
    confirmBox(t('launches'), t('pl_shared', pl.title || '—', others.map(charName).concat(tokenNames(users) || []).join(', ')), t('pl_share'), false, t('pl_move')).then(function (ok) {
      if (ok === 'alt') users.forEach(function (u) { send('TOKEN_EDIT', { tagId: u, playlist: false }); });   // they follow their character again
      if (ok) give(ok === 'alt', starsOf(pls()[v]).filter(function (s) { return s !== sid; }));   // as it is now
      back();   // the question replaced the sheet: back to it either way
    });
  }
  function setStars(id, stars) { send('PLAYLIST_UPDATE', { playlist: Object.assign({ id: id, star: stars[0] || false }, stars[1] ? { also: stars.slice(1) } : null) }); }
  function charModal(sid, tag1) {
    var foreign = !!foreignUid(sid), own = !!ownUid(sid);
    openModal({
      live: true,
      sig: function () {
        var g = tokenGroups(); var p = playlistOfChar(sid);
        return JSON.stringify([g.groups[sid], p && p.id, p && !!p.resume, S.nfc.tagId, (g.groups[sid] || []).map(function (tag) { var tk = S.db.tokens[tag] || {}; return [tk.image || '', tk.playlist || '', tk.name || '', !!(pls()[tk.playlist] || {}).resume]; })]);
      },
      render: function () {
        var every = (tokenGroups().groups[sid] || []).sort();
        // one token's sheet, the same whether it is its character's only one or not; else the character's:
        // it has several tokens, each managed from its own sheet, or none
        var one = tag1 || (every.length === 1 ? every[0] : null);
        var tags = every.filter(function (x) { return x === one; });
        // a token written anew as one of its own keeps the playlist it had (#65) until it is given another
        var kept = own && !playlistOfChar(sid) ? ownPlaylistOf(tags[0]) : null;
        var p = playlistOfChar(sid) || kept;
        function plOptions(cur) { return userPlaylists().map(function (x) { return h('option', { value: x.id, selected: cur && cur.id === x.id ? 'selected' : null }, x.title || '—'); }); }
        var sel = h('select', { class: 'input', 'aria-label': t('launches') + ' — ' + charName(sid), 'data-char-select': sid, onchange: function (e) {
          var v = e.target.value;
          e.target.blur();
          // a new playlist, born on this token: named in its own sheet, then opened to add music
          if (v === NEW_PL) { e.target.value = p ? p.id : ''; newPlaylistModal(null, sid); return; }
          if (!v) { dropOwnPlaylist(sid); if (p && !kept) setStars(p.id, starsOf(p).filter(function (s) { return s !== sid; })); return; }
          chooseFor(v, sid, null, function () { charModal(sid, tag1); }, function (move, others) {
            dropOwnPlaylist(sid); setStars(v, (move ? [] : others).concat(sid));
          });
        } }, h('option', { value: '' }, t('none_dash')), plOptions(p),
          h('option', { value: NEW_PL }, '+ ' + t('new_playlist') + '…'));
        if (p) sel.value = p.id; else sel.value = '';
        function charField(label) {
          return [h('label', { class: 'field', style: one ? 'margin-top:0' : null }, h('span', null, label), sel), p && p.spotify ? resumeSwitch(p, p.id) : null];
        }
        return [
          h('div', { class: 'row', style: 'margin-bottom:8px' }, tokVisual(sid, '', one ? S.nfc.tagId === one : S.nfc.starId === sid),
            h('div', { class: 'grow' }, h('h3', { style: 'margin:0' }, one ? tokenTitle(sid, one) : charName(sid)),
              h('div', { class: 'small muted' }, one && tags.length ? (tokenTitle(sid, one) !== charName(sid) ? charName(sid) : null) : !one && every.length ? t('n_tokens', every.length) : t('no_token')))),
          h('p', { class: 'small muted' }, foreign ? t('foreign_hint') : own ? t('own_hint')
            : sid === 'Jooki.Flat' || sid === 'Jooki.ThankYou' ? t('flat_shared_hint') : t('tokens_intro')),
          // a sticker can be written as a genuine token (docs/tokens.html, Web NFC): it keeps its playlist (library.ops.retag)
          foreign && tags.length ? [h('a', { class: 'btn', 'data-k': 'maketoken', href: TOKENS_PAGE + '?uid=' + tags[0], target: '_blank', rel: 'noopener' }, icon('tag'), t('make_token')),
            h('p', { class: 'small muted' }, t('make_token_tip'))] : null,
          one ? null : charField(t('launches')),
          tags.map(function (tag) {
            var i = every.indexOf(tag);
            var tk = S.db.tokens[tag] || {};
            var live = S.nfc.tagId === tag;
            var key = 'name-' + tag;
            var val = nameDraft[tag] !== undefined ? nameDraft[tag] : (tk.name || '');
            function commit() {
              if (rendering || modalRendering || nameDraft[tag] === undefined) return;
              var v = nameDraft[tag].trim();
              delete nameDraft[tag];
              if (v !== (tk.name || '')) { send('TOKEN_EDIT', { tagId: tag, name: v }); toast(t('saved')); }
            }
            // several tokens of one character: each can start a playlist of its own (#65)
            var mine = own ? null : ownPlaylistOf(tag), plsel = null;
            if (!own && (mine || every.length > 1)) {
              plsel = h('select', { class: 'input', 'aria-label': t('launches') + ' — ' + (tk.name || t('token_n', i + 1)), 'data-tok-select': tag, onchange: function (e) {
                var v = e.target.value; e.target.blur();
                if (v === NEW_PL) { e.target.value = mine ? mine.id : ''; newPlaylistModal(null, null, tag); return; }
                chooseFor(v, sid, tag, function () { charModal(sid, tag); }, function (move, others) {
                  if (move && others.length) setStars(v, starsOf(pls()[v]).filter(function (s) { return s === sid; }));
                  send('TOKEN_EDIT', { tagId: tag, playlist: v || false });
                });
              } }, h('option', { value: '' }, t('tok_as_char') + (p ? ' (' + (p.title || '—') + ')' : '')), plOptions(mine),
                h('option', { value: NEW_PL }, '+ ' + t('new_playlist') + '…'));
              plsel.value = mine ? mine.id : '';
            }
            // a token of its own (tag, flat token) is its own character: its name IS the card's title, so the field says so
            var row = h('div', { class: 'physical', 'data-tag': tag },
              h('span', { class: 'badge' + (live ? ' accent' : '') }, live ? t('on_jooki') : own ? t(OWN[ownParts(sid).kind]) : t('token_n', i + 1)),
              h('input', { class: 'input grow', 'data-k': key, value: val, maxlength: '60', placeholder: own ? t('tag_name_ph') : t('token_name_ph'), 'aria-label': own ? t('tag_name_ph') : t('token_n', i + 1),
                oninput: function (e) { nameDraft[tag] = e.target.value; },
                onblur: commit, onkeydown: function (e) { if (e.key === 'Enter') { e.target.blur(); } } }),
              h('button', { class: 'icon-btn', 'aria-label': t('forget'), title: t('forget'), onclick: function () {
                confirmBox(t('forget_q'), t('forget_text'), t('forget'), true).then(function (ok) { if (ok) send('TOKEN_DELETE', { tagId: tag }); });
              } }, icon('x')));
            return [row, plsel ? [h('label', { class: 'field', style: 'margin-top:0' }, h('span', null, t('tok_this')), plsel), mine && mine.spotify ? resumeSwitch(mine, mine.id, 'spresume-own') : null]
              : charField(t('tok_this'))];
          }),
          // a token of its own carries a picture: one of the library, or a photo (taken now, from the gallery or a computer)
          own && tags.length ? h('div', { class: 'picrow' },
            h('button', { class: 'btn primary', 'data-k': 'libpick', onclick: function () { libraryPicker(sid, tags[0]); } }, icon('sparkle'), t('lib_pick')),
            h('label', { class: 'btn', style: 'cursor:pointer' }, icon('camera'), t('photo_btn'),
              h('input', { type: 'file', accept: 'image/*', 'data-k': 'photo', style: 'display:none', onchange: function (e) {
                var f = e.target.files && e.target.files[0]; if (!f) return;
                closeModal(); tokenImageEditor(tags[0], f, sid);
              } }))) : null,
          own && tags.length && (S.db.tokens[tags[0]] || {}).image ? h('button', { class: 'btn ghost', 'data-k': 'photo-remove', style: 'color:var(--danger)',
            onclick: function () { send('TOKEN_EDIT', { tagId: tags[0], image: false }); } }, t('photo_remove')) : null,
          h('div', { class: 'foot' }, h('button', { class: 'btn primary', 'data-k': 'charclose', onclick: closeModal }, t('close')))
        ];
      }
    });
  }
  // what kind of token a character is: a figure, a coloured token, or a token of its own (flat, sticker)
  var TOKEN_KINDS = ['figure', 'colour', 'own'];
  function tokenKind(sid) { return ownParts(sid) || sid === 'Jooki.Flat' || sid === 'Jooki.ThankYou' ? 'own' : /^G2\./.test(sid) ? 'colour' : 'figure'; }
  // the Tokens screen: the visuals only, one card per token, searched by name; the details open on a tap
  function viewTokens() {
    var g = tokenGroups();
    var all = [];
    g.ids.forEach(function (sid) { g.groups[sid].sort().forEach(function (tag) { all.push({ sid: sid, tag: tag }); }); });
    g.linkedOnly.forEach(function (sid) { all.push({ sid: sid, tag: null }); });
    var q = normTxt(tokq.trim());
    function matches(x) {
      if (!q) return true;
      var p = x.tag ? playlistOfToken(x.tag) : playlistOfChar(x.sid);
      var c = x.tag && g.groups[x.sid].length > 1 ? playlistOfChar(x.sid) : null;   // shown on its character's card
      var names = [charName(x.sid), p && p.title, c && c.title, x.tag && S.db.tokens[x.tag].name];
      return names.some(function (n) { return n && normTxt(n).indexOf(q) >= 0; });
    }
    var shown = all.filter(matches);
    // under a heading for each kind, unless there is only one
    var kinds = TOKEN_KINDS.filter(function (k) { return shown.some(function (x) { return tokenKind(x.sid) === k; }); });
    // a character with several tokens: one card, two columns wide, with what it starts and its tokens inside;
    // a tap on a token opens the token, anywhere else the character
    function charCard(sid) {
      var p = playlistOfChar(sid), mine = shown.filter(function (x) { return x.sid === sid; }), n = mine.length;
      return h('div', { class: 'charopt wholechar' + (n > 2 ? ' many' : ''), style: '--rows2:' + Math.ceil(n / 2) + ';--rows3:' + Math.ceil(n / 3), 'data-group': sid, onclick: function () { charModal(sid); } },
        h('button', { class: 'charhead', 'data-k': 'char-' + sid }, tokVisual(sid, 'xs'), h('div', { class: 'grow' },
          h('div', { class: 'title' }, charName(sid)), h('div', { class: 'sub' }, p ? p.title || '—' : t('none_dash')))),
        h('div', { class: 'chartokens' }, mine.map(tile)));
    }
    function tile(x) {
      var sid = x.sid, tag = x.tag, p = tag ? playlistOfToken(tag) : playlistOfChar(sid);
      return h('button', { class: 'charopt' + (tag ? '' : ' nojeton'), 'data-char': sid, 'data-uid': tag, onclick: function (e) { e.stopPropagation(); charModal(sid, tag); } },
        tokVisual(sid, tag && g.groups[sid].length > 1 ? 'sm' : '', !!tag && S.nfc.tagId === tag),
        h('div', { class: 'title' }, tag ? tokenTitle(sid, tag) : charName(sid)),
        h('div', { class: 'sub' }, p ? (p.title || '—') : t('none_dash')));
    }
    return [
      all.length ? h('div', { class: 'search' }, icon('search'), h('input', { class: 'input', 'data-k': 'tokq', placeholder: t('tok_search_ph'), value: tokq,
        oninput: function (e) { tokq = e.target.value; render(); } })) : null,
      !all.length ? h('div', { class: 'card empty' }, h('div', { class: 'big' }, '🐉'), t('no_tokens'))
        : !shown.length ? h('div', { class: 'card empty' }, t('tok_no_match'))
        : kinds.map(function (k) {
          var last = null;
          return [all.some(function (x) { return tokenKind(x.sid) !== k; }) ? h('h3', { class: 'kindhead', 'data-kind': k }, t('tk_' + k)) : null,
            h('div', { class: 'chargrid tokgrid' }, shown.filter(function (x) { return tokenKind(x.sid) === k; }).map(function (x) {
              var first = x.sid !== last; last = x.sid;
              return !x.tag || g.groups[x.sid].length < 2 ? tile(x) : first ? charCard(x.sid) : null;
            }))];
        }),
      h('p', { class: 'small muted', style: 'text-align:center' }, t('tokens_hint')),
      g.ids.some(foreignUid) ? h('p', { class: 'small muted', style: 'text-align:center' }, t('foreign_hint')) : null,
      ownTokens().length ? h('div', { class: 'actions', style: 'justify-content:center' }, h('a', { class: 'btn', href: '#/tokens/labels', 'data-k': 'labels' }, icon('tag'), t('labels_btn'))) : null
    ];
  }
  // the tokens of their own (flat tokens, NFC stickers), each with its name, picture and playlist: what a label shows
  function ownTokens() {
    return Object.keys(S.db.tokens).filter(function (uid) { return ownParts((S.db.tokens[uid] || {}).starId); })
      .map(function (uid) { var sid = S.db.tokens[uid].starId; return { uid: uid, sid: sid, name: charName(sid), pl: playlistOfToken(uid) }; })
      .sort(function (a, b) { return collator().compare(a.name, b.name); });
  }
  // Labels for the books: one round label per token of its own, to print, cut out and stick on the
  // book over its NFC sticker. The size is kept on this phone (oj.label); the page prints itself.
  var LABEL_MM = [25, 30, 40];
  function viewLabels() {
    var mm = Number(lsGet('oj.label')); if (LABEL_MM.indexOf(mm) < 0) mm = 30;
    var list = ownTokens();
    return [
      h('div', { class: 'card noprint gpad', style: 'margin-bottom:12px' },
        h('p', { class: 'small muted', style: 'margin:0 0 10px' }, t('labels_help')),
        h('div', { class: 'row', style: 'flex-wrap:wrap' }, h('span', { style: 'flex:1 0 auto' }, t('labels_size')), h('div', { class: 'tabs', style: 'margin:0' }, LABEL_MM.map(function (v) {
          return h('button', { class: v === mm ? 'on' : '', 'data-k': 'label' + v, onclick: function () { lsSet('oj.label', String(v)); render(); } }, v + ' mm'); }))),
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', 'data-k': 'print', onclick: function () { window.print(); } }, t('print')))),
      list.length ? h('div', { class: 'labels', 'data-k': 'labelsheet', style: '--mm:' + mm + 'mm' }, list.map(function (x) {
        return h('div', { class: 'label', 'data-tag': x.uid }, tokVisual(x.sid, ''), h('div', { class: 'ln' }, x.name), x.pl ? h('div', { class: 'lp' }, x.pl.title || '') : null);
      })) : h('div', { class: 'card empty' }, t('labels_none'))
    ];
  }

  /* ------------------------------------------------------------------ the picture library */
  // Ready-made pictures for the tokens of their own (docs/23 §5): Fluent Emoji 3D (Microsoft, MIT,
  // tokimg/LICENSE.txt), 128 px WebP shipped with the page, so it works without Internet.
  // tokimg/index.json = { cats: [[id, {fr, en, nl, de}, iconId]], img: [[id, cat, fr, en, nl, "search words", de]] }.
  // The grid is filled here, not by renderModal: typing in the search keeps the field and the scroll.
  var libIdx = null, libWait = null;
  function loadLibIndex(cb) {
    if (libIdx) return cb(libIdx);
    if (libWait) { libWait.push(cb); return; }
    libWait = [cb];
    getText('/tokimg/index.json', function (txt) {
      var d = null; try { d = JSON.parse(txt); } catch (e) {}
      if (d && Array.isArray(d.img) && Array.isArray(d.cats)) libIdx = d;
      var w = libWait; libWait = null; w.forEach(function (f) { f(libIdx); });
    });
  }
  function libName(r) { return (lang === 'de' ? r[6] : lang === 'en' ? r[3] : lang === 'nl' ? r[4] : r[2]) || r[2]; }
  function libraryPicker(sid, tag) {
    var q = '', failed = false, chips = {}, picked = false;
    var body = h('div', { class: 'libbody', 'data-k': 'libgrid' });
    var cats = h('div', { class: 'libcats', role: 'tablist' });
    var input = h('input', { class: 'input', type: 'search', 'data-k': 'imgq', placeholder: t('lib_search_ph'), autocomplete: 'off', 'aria-label': t('lib_search_ph'),
      oninput: function (e) { q = e.target.value; fill(); body.scrollTop = 0; } });
    function pick(r) {
      var tk = S.db.tokens[tag] || {}, p = { tagId: tag, image: 'lib:' + r[0] };
      if (!tk.name) p.name = libName(r);   // an unnamed token takes the picture's name; it can be changed
      send('TOKEN_EDIT', p);
      picked = true; closeModal(); toast(t('lib_set', libName(r))); charModal(sid);
    }
    function cell(r) {
      return h('button', { class: 'libcell', 'data-img': r[0], title: libName(r), onclick: function () { pick(r); } },
        h('img', { src: '/tokimg/' + r[0] + '.webp', alt: '', loading: 'lazy', decoding: 'async' }), h('span', null, libName(r)));
    }
    function fill() {
      body.innerHTML = '';
      if (!libIdx) { body.appendChild(h('p', { class: 'small muted libempty' }, failed ? t('lib_fail') : t('lib_loading'))); return; }
      var nq = normTxt(q.trim());
      if (nq) {
        var hits = libIdx.img.filter(function (r) { return (' ' + r[5]).indexOf(' ' + nq) >= 0 || normTxt(libName(r)).indexOf(nq) >= 0; });
        hits.sort(function (a, b) { return (normTxt(libName(a)).indexOf(nq) === 0 ? 0 : 1) - (normTxt(libName(b)).indexOf(nq) === 0 ? 0 : 1); });
        if (!hits.length) { body.appendChild(h('p', { class: 'small muted libempty' }, t('lib_none', q.trim()))); return; }
        body.appendChild(h('div', { class: 'libsec' }, t('lib_n', hits.length)));
        body.appendChild(h('div', { class: 'libgrid' }, hits.map(cell)));
        return;
      }
      libIdx.cats.forEach(function (c) {
        body.appendChild(h('div', { class: 'libsec', 'data-cat': c[0] }, c[1][lang] || c[1].fr));
        body.appendChild(h('div', { class: 'libgrid' }, libIdx.img.filter(function (r) { return r[1] === c[0]; }).map(cell)));
      });
    }
    function spy() {
      if (q.trim() || !libIdx) return;
      var cur = libIdx.cats[0][0];
      Array.prototype.forEach.call(body.querySelectorAll('[data-cat]'), function (s) { if (s.offsetTop - 12 <= body.scrollTop) cur = s.getAttribute('data-cat'); });
      Object.keys(chips).forEach(function (k) { chips[k].classList.toggle('on', k === cur); });
    }
    body.addEventListener('scroll', spy, { passive: true });
    function buildCats() {
      cats.innerHTML = '';
      (libIdx ? libIdx.cats : []).forEach(function (c, i) {
        var name = c[1][lang] || c[1].fr;
        chips[c[0]] = h('button', { class: i ? '' : 'on', title: name, 'aria-label': name, 'data-libcat': c[0], onclick: function () {
          q = ''; input.value = ''; fill();
          var s = body.querySelector('[data-cat="' + c[0] + '"]'); if (s) body.scrollTop = s.offsetTop;
          spy();
        } }, h('img', { src: '/tokimg/' + c[2] + '.webp', alt: '' }));
        cats.appendChild(chips[c[0]]);
      });
    }
    var head = h('div', { class: 'libhead' },
      h('div', { class: 'row' }, h('h3', { class: 'grow', style: 'margin:0' }, t('lib_pick')),
        h('button', { class: 'btn ghost', 'data-k': 'libcancel', onclick: function () { closeModal(); } }, t('cancel'))),
      h('div', { class: 'search' }, icon('search'), input), cats);
    openModal({ cls: 'libsheet', autofocus: null, onclose: function () { if (!picked) charModal(sid); },
      render: function () { return [head, body]; } });
    fill();
    loadLibIndex(function (d) { failed = !d; buildCats(); fill(); });
  }

  /* ------------------------------------------------------------------ a picture for a tag */
  // The whole job happens in the browser: the photo (camera, gallery or a file on a computer) is
  // read into a canvas, the background is removed by flood fill (a tap = a magic wand on that
  // zone, "Remove the background" = the same from the edges), then rotation, zoom and drag frame
  // the object in a circle. The Jooki only receives a 128 px PNG (about 10 KB).
  function uploadBlob(blob, name, cb) {
    var uid = String(Math.floor(Math.random() * 9e6) + 1e6);
    var fd = new FormData(); fd.append(uid, blob, name);
    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/upload'); xhr.timeout = 60000;
    xhr.onerror = xhr.ontimeout = xhr.onabort = function () { cb(null); };
    xhr.onload = function () { cb(xhr.status === 200 ? uid : null); };
    xhr.send(fd);
  }
  function tokenImageEditor(tag, file, sid) {
    sid = sid || ('tag.' + tag);   // the sheet to go back to
    var SRC_MAX = 640, VIEW = 320, OUT = 128, R = VIEW / 2 - 6;
    var src = document.createElement('canvas'), cut = document.createElement('canvas'), sw = 0, sh = 0;
    var keep = null, undo = [], rot = 0, zoom = 1, px = 0, py = 0, tol = 25, busy = false;
    // The background is what the flood reaches from the edges without crossing a contour: a
    // pixel is taken when its colour is close to the seed's AND the picture is flat there
    // (luminance Sobel under EDGE). So a silver sword on white keeps its outline even though
    // silver is within the colour tolerance of white. Then the thin anti-aliased rim left
    // along the contour is peeled when it is close to the background colour next to it.
    var EDGE = 28, pix = null, grad = null;
    function buildGrad() {
      pix = src.getContext('2d').getImageData(0, 0, sw, sh).data;
      var L = new Float32Array(sw * sh), n = sw * sh;
      for (var i = 0; i < n; i++) L[i] = 0.299 * pix[i * 4] + 0.587 * pix[i * 4 + 1] + 0.114 * pix[i * 4 + 2];
      grad = new Uint8Array(n);
      for (var y = 1; y < sh - 1; y++) for (var x = 1; x < sw - 1; x++) {
        var j = y * sw + x;
        var gx = (L[j - sw + 1] + 2 * L[j + 1] + L[j + sw + 1]) - (L[j - sw - 1] + 2 * L[j - 1] + L[j + sw - 1]);
        var gy = (L[j + sw - 1] + 2 * L[j + sw] + L[j + sw + 1]) - (L[j - sw - 1] + 2 * L[j - sw] + L[j - sw + 1]);
        grad[j] = Math.min(255, (Math.abs(gx) + Math.abs(gy)) / 4);
      }
    }
    function dist(i, j) { var dr = pix[i * 4] - pix[j * 4], dg = pix[i * 4 + 1] - pix[j * 4 + 1], db = pix[i * 4 + 2] - pix[j * 4 + 2]; return Math.sqrt(dr * dr + dg * dg + db * db); }
    function peel(lim) {
      var n = sw * sh, changed = false;
      for (var pass = 0; pass < 2; pass++) {
        var drop = [];
        for (var i = 0; i < n; i++) {
          if (!keep[i] || grad[i] <= EDGE) continue;
          var x = i % sw, y = (i - x) / sw, nb = [x > 0 ? i - 1 : -1, x < sw - 1 ? i + 1 : -1, y > 0 ? i - sw : -1, y < sh - 1 ? i + sw : -1];
          for (var k = 0; k < 4; k++) { var j = nb[k]; if (j >= 0 && !keep[j] && dist(i, j) <= lim) { drop.push(i); break; } }
        }
        for (var q = 0; q < drop.length; q++) keep[drop[q]] = 0;
        changed = changed || drop.length > 0;
      }
      return changed;
    }
    var view = h('canvas', { class: 'edcanvas', width: VIEW, height: VIEW, 'aria-label': t('ed_title') });
    var vctx = view.getContext('2d');
    var status = h('div', { class: 'small muted', style: 'min-height:18px' }, t('ed_hint'));
    function fitScale() { return (R * 2) / Math.max(sw, sh); }
    function rebuildCut() {
      var c = cut.getContext('2d'); c.clearRect(0, 0, sw, sh); c.drawImage(src, 0, 0);
      var d = c.getImageData(0, 0, sw, sh), a = d.data;
      for (var i = 0, n = sw * sh; i < n; i++) if (!keep[i]) a[i * 4 + 3] = 0;
      c.putImageData(d, 0, 0);
    }
    function place(ctx, cx, cy, k) {
      ctx.translate(cx + px * k, cy + py * k); ctx.rotate(rot * Math.PI / 180); var s = fitScale() * zoom * k; ctx.scale(s, s); ctx.translate(-sw / 2, -sh / 2);
    }
    function draw() {
      vctx.clearRect(0, 0, VIEW, VIEW);
      vctx.save(); vctx.globalAlpha = 0.25; place(vctx, VIEW / 2, VIEW / 2, 1); vctx.drawImage(cut, 0, 0); vctx.restore();
      vctx.save(); vctx.beginPath(); vctx.arc(VIEW / 2, VIEW / 2, R, 0, Math.PI * 2); vctx.clip(); place(vctx, VIEW / 2, VIEW / 2, 1); vctx.drawImage(cut, 0, 0); vctx.restore();
      vctx.save(); vctx.beginPath(); vctx.arc(VIEW / 2, VIEW / 2, R, 0, Math.PI * 2); vctx.strokeStyle = 'rgba(0,0,0,.35)'; vctx.lineWidth = 2; vctx.stroke(); vctx.restore();
    }
    function toSrc(vx, vy) {   // a point of the view -> a pixel of the source
      var x = vx - VIEW / 2 - px, y = vy - VIEW / 2 - py, a = -rot * Math.PI / 180, s = fitScale() * zoom;
      var rx = x * Math.cos(a) - y * Math.sin(a), ry = x * Math.sin(a) + y * Math.cos(a);
      return [Math.floor(rx / s + sw / 2), Math.floor(ry / s + sh / 2)];
    }
    function pushUndo() { undo.push(keep.slice(0)); if (undo.length > 10) undo.shift(); }
    var ready = function () { return !!keep && !busy; };   // nothing works before the picture is loaded
    function flood(seeds) {   // seeds: [[x, y]]; each zone is compared with the colour under its own seed
      var d = pix, lim = tol * 4.4, changed = false;
      seeds.forEach(function (sd) {
        var x0 = sd[0], y0 = sd[1];
        if (x0 < 0 || y0 < 0 || x0 >= sw || y0 >= sh) return;
        var i0 = (y0 * sw + x0), r0 = d[i0 * 4], g0 = d[i0 * 4 + 1], b0 = d[i0 * 4 + 2];
        if (!keep[i0]) return;
        var stack = [i0], seen = new Uint8Array(sw * sh); seen[i0] = 1;
        while (stack.length) {
          var i = stack.pop(), dr = d[i * 4] - r0, dg = d[i * 4 + 1] - g0, db = d[i * 4 + 2] - b0;
          if (grad[i] > EDGE) continue;   // a contour: the zone stops here
          if (Math.sqrt(dr * dr + dg * dg + db * db) > lim) continue;
          keep[i] = 0; changed = true;
          var x = i % sw, y = (i - x) / sw;
          if (x > 0 && !seen[i - 1]) { seen[i - 1] = 1; stack.push(i - 1); }
          if (x < sw - 1 && !seen[i + 1]) { seen[i + 1] = 1; stack.push(i + 1); }
          if (y > 0 && !seen[i - sw]) { seen[i - sw] = 1; stack.push(i - sw); }
          if (y < sh - 1 && !seen[i + sw]) { seen[i + sw] = 1; stack.push(i + sw); }
        }
      });
      return changed;
    }
    function act(seeds) { if (!ready()) return; pushUndo(); var f = flood(seeds); if (peel(tol * 4.4 * 0.4) || f) { rebuildCut(); draw(); } else undo.pop(); }
    function removeBackground() {   // from a clean slate, so the tolerance slider is what you see
      if (!ready()) return;
      pushUndo(); keep.fill(1);
      var e = 2, mx = Math.floor(sw / 2), my = Math.floor(sh / 2);
      flood([[e, e], [sw - 1 - e, e], [e, sh - 1 - e], [sw - 1 - e, sh - 1 - e], [mx, e], [mx, sh - 1 - e], [e, my], [sw - 1 - e, my]]);
      peel(tol * 4.4 * 0.4); rebuildCut(); draw();
    }
    // pointer: a drag moves the picture, a tap is the wand
    var down = null;
    function pt(e) { var b = view.getBoundingClientRect(); return [(e.clientX - b.left) * VIEW / b.width, (e.clientY - b.top) * VIEW / b.height]; }
    view.addEventListener('pointerdown', function (e) { if (busy) return; view.setPointerCapture(e.pointerId); var p = pt(e); down = { x: p[0], y: p[1], px: px, py: py, moved: false }; e.preventDefault(); });
    view.addEventListener('pointermove', function (e) {
      if (!down) return; var p = pt(e), dx = p[0] - down.x, dy = p[1] - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      if (down.moved) { px = down.px + dx; py = down.py + dy; draw(); }
    });
    view.addEventListener('pointerup', function (e) {
      if (!down) return; var d0 = down; down = null;
      if (!d0.moved) { var p = pt(e), s = toSrc(p[0], p[1]); act([s]); }
    });
    view.addEventListener('pointercancel', function () { down = null; });
    function range(key, label, min, max, step, get, set) {
      var out = h('span', { class: 'small muted' });
      var inp = h('input', { type: 'range', class: 'range', 'data-k': key, min: String(min), max: String(max), step: String(step), value: String(get()),
        'aria-label': label, oninput: function (e) { set(parseFloat(e.target.value)); out.textContent = fmt(); draw(); } });
      function fmt() { var v = get(); return key === 'edrot' ? Math.round(v) + '°' : key === 'edzoom' ? '×' + v.toFixed(1) : Math.round(v); }
      out.textContent = fmt();
      return h('label', { class: 'edrow' }, h('span', null, label), inp, out);
    }
    function save() {
      if (!ready()) return; busy = true; status.textContent = t('ed_sending');
      var o = document.createElement('canvas'); o.width = OUT; o.height = OUT; var c = o.getContext('2d');
      c.beginPath(); c.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2); c.clip();
      place(c, OUT / 2, OUT / 2, OUT / (R * 2)); c.drawImage(cut, 0, 0);
      o.toBlob(function (blob) {
        if (!blob) { busy = false; status.textContent = t('photo_fail'); return; }
        uploadBlob(blob, 'tok_' + tag + '.png', function (uploadId) {
          if (!uploadId) { busy = false; status.textContent = t('photo_fail'); return; }
          var before = (S.db.tokens[tag] || {}).image || '';
          send('TOKEN_SET_IMAGE', { tagId: tag, uploadId: uploadId });
          var tries = 0, tm = setInterval(function () {
            var now = (S.db.tokens[tag] || {}).image || '';
            if (now && now !== before) { clearInterval(tm); closeModal(); toast(t('saved')); charModal(sid); }
            else if (++tries > 60) { clearInterval(tm); busy = false; status.textContent = t('photo_fail'); }
          }, 250);
        });
      }, 'image/png');
    }
    var body = h('div', null,
      h('h3', null, t('ed_title')),
      h('div', { class: 'edwrap' }, view),
      status,
      h('div', { class: 'edtools' },
        h('button', { class: 'btn', 'data-k': 'edbg', onclick: removeBackground }, t('ed_bg')),
        h('button', { class: 'btn', 'data-k': 'edundo', onclick: function () { if (ready() && undo.length) { keep = undo.pop(); rebuildCut(); draw(); } } }, t('ed_undo')),
        h('button', { class: 'btn', 'data-k': 'edrot90', onclick: function () { if (!ready()) return; rot = (rot + 90) % 360; rotInp.querySelector('input').value = String(rot > 180 ? rot - 360 : rot); draw(); } }, '↻ 90°')),
      range('edtol', t('ed_tol'), 0, 100, 1, function () { return tol; }, function (v) { tol = v; }),
      (function () { rotInp = range('edrot', t('ed_rot'), -180, 180, 1, function () { return rot; }, function (v) { rot = v; }); return rotInp; })(),
      range('edzoom', t('ed_zoom'), 0.5, 4, 0.1, function () { return zoom; }, function (v) { zoom = v; }),
      h('div', { class: 'foot' },
        h('button', { class: 'btn', onclick: function () { closeModal(); charModal(sid); } }, t('cancel')),
        h('button', { class: 'btn', 'data-k': 'edreset', onclick: function () { if (!ready()) return; pushUndo(); keep.fill(1); rot = 0; zoom = 1; px = py = 0; rebuildCut(); draw(); } }, t('ed_reset')),
        h('button', { class: 'btn primary', 'data-k': 'edsave', onclick: save }, t('ed_save'))));
    var rotInp;
    openModal({ render: function () { return body; } });
    // read as a data: URL, not a blob: URL: the page's content security policy allows img-src 'self' data:
    var img = new Image(), rd = new FileReader();
    rd.onerror = function () { status.textContent = t('photo_bad'); };
    rd.onload = function () { img.src = rd.result; };
    img.onload = function () {
      var k = Math.min(1, SRC_MAX / Math.max(img.naturalWidth, img.naturalHeight));
      sw = Math.max(1, Math.round(img.naturalWidth * k)); sh = Math.max(1, Math.round(img.naturalHeight * k));
      src.width = cut.width = sw; src.height = cut.height = sh;
      src.getContext('2d').drawImage(img, 0, 0, sw, sh);
      keep = new Uint8Array(sw * sh); keep.fill(1);
      buildGrad(); rebuildCut(); draw();
      removeBackground();   // the usual case is done at once; the tools are there to adjust
    };
    img.onerror = function () { status.textContent = t('photo_bad'); };
    rd.readAsDataURL(file);
  }

  /* ---------------- OpenJooki updates (the Jooki itself talks to GitHub) */
  var upd = { state: 'idle', latest: null, startedFrom: null };
  function vparts(v) { return String(v || '0').split(/[.-]/).map(function (x) { return parseInt(x, 10) || 0; }); }
  function newer(a, b) {
    var x = vparts(a), y = vparts(b);
    for (var i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  }
  function installed() { return S.device.openjooki || null; }
  function updateAvailable() { return upd.latest && installed() && newer(upd.latest, installed()); }
  function getText(path, cb) {
    var x = new XMLHttpRequest();
    x.open('GET', path + (path.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now());
    x.timeout = 5000;
    x.onload = function () { cb(x.status === 200 ? x.responseText : null); };
    x.onerror = x.ontimeout = function () { cb(null); };
    x.send();
  }
  function checkUpdate() {
    if (upd.state === 'running' || upd.state === 'rebooting' || !installed()) return;
    upd.state = 'checking'; render();
    var t0 = Date.now();
    // the Jooki writes {"pending":true} right away, then the answer from GitHub
    send('OJ_UPDATE_CHECK', {});
    setTimeout(function poll() {
      getText('/oj-latest.json', function (txt) {
        var d = null;
        try { d = JSON.parse(txt); } catch (e) {}
        if (d && !d.pending) {
          if (d.error || !d.version) { upd.state = 'offline'; }
          else { upd.latest = String(d.version); upd.state = 'checked'; }
          render(); return;
        }
        if (Date.now() - t0 > 40000) { upd.state = 'offline'; render(); return; }
        setTimeout(poll, 1500);
      });
    }, 1500);
  }
  var UPD_BAD = /ERROR|SAFETY|INVALID|not performed|did not complete|download failed|no network|invalid manifest/i;
  // curl's own complaints ("curl: (35) ... error") are cuts, and the installer tries again: only its own words count
  function updBad(txt) { return UPD_BAD.test(txt.split(/[\r\n]+/).filter(function (l) { return !/^\s*curl: /.test(l); }).join('\n')); }
  // this browser remembers that it started an update (oj.upd, a time), to take it up again after a reload
  function updBegin() { upd.state = 'running'; upd.startedFrom = installed(); upd.step = 0; upd.pct = null; upd.reboot = false; upd.movedAt = Date.now(); lsSet('oj.upd', String(Date.now())); }
  function updOver(state) { upd.state = state; lsSet('oj.upd', ''); }
  // read the installer's report every 3 s while it runs
  function pollUpdate() {
    if (upd.state !== 'running') return;
    getText('/oj-status.txt', function (txt) {
      if (txt) {
        var p = updProgress(txt);
        if (p.step !== upd.step || p.pct !== upd.pct) upd.movedAt = Date.now();
        upd.step = p.step; upd.pct = p.pct;
        // what the installer wrote before it asked for the reboot: later lines come from a dying process
        var before = txt.split('REBOOT_NOW')[0];
        if (/already up to date/i.test(txt)) { updOver('checked'); toast(t('upd_uptodate')); render(); return; }
        if (!p.reboot && updBad(before) && !/retry/i.test(before.split('\n').filter(Boolean).pop() || '')) {
          updOver('failed'); render(); return;
        }
        upd.reboot = p.reboot;
      }
      render();
      setTimeout(pollUpdate, 3000);
    });
  }
  function startUpdate() {
    confirmBox(t('upd_q', upd.latest), t('upd_text'), t('upd_now'), false).then(function (ok) {
      if (!ok) return;
      updBegin();
      send('OJ_UPDATE_START', {});
      render();
      setTimeout(pollUpdate, 1500);
    });
  }
  // The page that started an update, reloaded while the Jooki is installing, takes the update where
  // it is: the installer's report is there and says neither "done" nor "failed". Only that browser
  // asks (within the hour): the report does not exist otherwise, and asking for it would be an error
  // in every other page's console. cb(true) when an update is running.
  function resumeUpdate(cb) {
    if (upd.state === 'running' || upd.state === 'rebooting') { cb(true); return; }
    var since = Number(lsGet('oj.upd')) || 0;
    if (!since || Date.now() - since > 3600000) { cb(false); return; }
    getText('/oj-status.txt', function (txt) {
      var live = !!txt && /\S/.test(txt) && !/already up to date/i.test(txt) && !updBad(txt.split('REBOOT_NOW')[0]);
      if (live) { updBegin(); render(); pollUpdate(); } else lsSet('oj.upd', '');
      cb(live);
    });
  }
  // while an update runs: a dead connection is noticed (checkAlive), and the screen is drawn again
  // so that the "nothing moving" help can appear even when no message comes
  setInterval(function () {
    if (upd.state !== 'running' && upd.state !== 'rebooting') return;
    checkAlive();
    if (route().name === 'settings') render();
  }, 10000);
  // "Reload the page", only once the Jooki answers (a reload while it restarts shows the browser's error page)
  function reloadWhenThere() {
    getText('/index.html', function (txt) { if (txt) location.reload(); else toast(t('upd_wait')); });
  }
  // The installer's report (oj-status.txt, its own words and curl's meter) -> which step, how far.
  // Steps: 0 looking, 1 downloading, 2 checking the download, 3 installing, 4 checking the install, 5 restarting.
  // After a cut curl counts only what was left to fetch: "going on from N KB" says what was already there.
  function kib(s) { return parseFloat(s) * ({ k: 1, M: 1024, G: 1048576 }[s.slice(-1)] || 1 / 1024); }
  function updProgress(txt) {
    var step = 0, pct = null, base = 0, lines = txt.split(/[\r\n]+/), dl = false;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (/downloading/i.test(l)) { step = Math.max(step, 1); dl = true; }
      else if (/verifying sha256|image intact/i.test(l)) { step = Math.max(step, 2); dl = false; }
      else if (/A\/B install|writing to spare/i.test(l)) { step = Math.max(step, 3); dl = false; }
      else if (/bit-for-bit|bit-perfect/i.test(l)) step = Math.max(step, 4);
      else if (/arming|commit-on-boot|REBOOT_NOW/i.test(l)) step = Math.max(step, 5);
      var from = dl && /going on from (\d+) KB/.exec(l);
      if (from) base = +from[1];
      var m = dl && /^\s*\d{1,3}\s+(\d+(?:\.\d+)?[kMG]?)\s+\d{1,3}\s+(\d+(?:\.\d+)?[kMG]?)\s/.exec(l);   // curl: "  8 40.0M  8 3293k ..."
      if (m && kib(m[1]) > 0) pct = Math.min(100, Math.floor(100 * (base + kib(m[2])) / (base + kib(m[1]))));
    }
    return { step: step, pct: step === 1 ? pct : null, reboot: /REBOOT_NOW/.test(txt) };
  }
  function updSteps() {
    var names = t('upd_steps'), cur = upd.state === 'rebooting' ? 5 : (upd.step || 0);
    return h('ol', { class: 'updsteps' }, names.map(function (n, i) {
      var done = i < cur, now = i === cur;
      return h('li', { class: done ? 'done' : now ? 'now' : '' }, h('span', { class: 'mark' }, done ? '✓' : now ? '•' : ''),
        h('span', null, n + (now && i === 1 && upd.pct !== null ? ' … ' + upd.pct + ' %' : now ? '…' : '')));
    }));
  }
  var UPD_STUCK_MS = CFG.updStuckMs || 180000;
  // the Update page's body (Settings > Update)
  function updateCard() {
    var cur = installed();
    if (upd.state === 'running' || upd.state === 'rebooting') {
      return h('div', { class: 'card', style: 'padding:16px', 'data-k': 'updcard' },
        h('div', { class: 'row' }, h('div', { class: 'spinner', style: 'width:28px;height:28px;border-width:3px;margin:0' }),
          h('b', { class: 'grow' }, upd.state === 'rebooting' ? t('upd_rebooting') : t('upd_running'))),
        updSteps(),
        h('p', { class: 'small muted' }, t('upd_keep')),
        // three minutes without any progress: say what may be going on, and offer a way out
        Date.now() - (upd.movedAt || 0) > UPD_STUCK_MS ? [h('p', { class: 'small', 'data-k': 'updstuck' }, t('upd_stuck')),
          h('button', { class: 'btn block', 'data-k': 'updreload', onclick: reloadWhenThere }, t('upd_reload'))] : null);
    }
    var avail = upd.state === 'checked' && updateAvailable();
    var bad = upd.state === 'failed' || upd.state === 'offline';
    var look = avail ? ['up', 'accent'] : bad ? ['x', 'danger'] : upd.state === 'checked' ? ['check', 'ok'] : ['up', 'muted'];
    var title = upd.state === 'checking' ? t('upd_checking') : upd.state === 'offline' ? t('upd_offline') : upd.state === 'failed' ? t('upd_failed')
      : avail ? t('upd_available', upd.latest) : upd.state === 'checked' ? t('upd_uptodate') : 'OpenJooki ' + (cur || '—');
    return [
      h('div', { class: 'statuscard', 'data-k': 'updcard' }, h('div', { class: 'bigico ' + look[1] }, icon(look[0])),
        h('b', null, title), h('p', null, avail ? t('upd_text') : 'OpenJooki ' + (cur || '—'))),
      avail ? h('button', { class: 'btn primary block', 'data-k': 'updnow', onclick: startUpdate }, icon('upload'), t('upd_now'))
        : h('button', { class: 'btn block', 'data-k': 'updcheck', disabled: upd.state === 'checking' || !cur, onclick: checkUpdate }, t('upd_check'))
    ];
  }
  var lastOnline = true, backAt = 0;
  function watchUpdateReconnect() {
    // only once the installer has asked for the reboot: before that, a lost connection (a busy Jooki,
    // a hiccup of the Wi-Fi) is not a restart, and the report is simply read again when it comes back
    if (upd.state === 'running' && !online && lastOnline && upd.reboot) { upd.state = 'rebooting'; upd.movedAt = Date.now(); }
    var busy = upd.state === 'running' || upd.state === 'rebooting';
    // back with the new version: done, whether or not we saw the "restarting" line (read every 3 s)
    if (busy && online && gotState && installed() && installed() !== upd.startedFrom) {
      updOver('checked'); toast(t('upd_done', installed())); upd.latest = installed(); backAt = 0;
    }
    // back with the old version after an announced restart: the Jooki went back on its own
    if (upd.state === 'rebooting' && online && gotState && installed()) {
      if (!backAt) {
        backAt = Date.now();
        setTimeout(function () { if (upd.state === 'rebooting' && installed() === upd.startedFrom) { updOver('failed'); render(); } }, 90000);
      }
    }
    lastOnline = online;
  }

  /* ---------------- settings: a short page; each topic opens on a page of its own (#/settings/<topic>) */
  // A row: icon tile, label (+ a small line), then a value and a chevron, or a switch, or `right`
  // (the row's own right-hand node(s)). `tag: 'label'` wraps a control, `col` stacks label and right.
  function sRow(o) {
    var right = [];
    if (o.value !== undefined && o.value !== null && o.value !== '') right.push(h('span', { class: 'val' + (o.vcls ? ' ' + o.vcls : '') }, o.value));
    if (o.sw) right.push(h('input', { type: 'checkbox', role: 'switch', class: 'sw', checked: !!o.on, disabled: o.disabled ? 'disabled' : null, 'data-k': o.k, 'aria-label': o.label, onchange: o.onchange }));
    if (o.check) right.push(h('span', { class: 'tick' }, icon('check')));
    if (o.href || (o.onclick && !o.nochev)) right.push(h('span', { class: 'chev' }, icon('chev')));
    if (o.right) right.push(o.right);
    var inner = [o.icon ? h('span', { class: 'ico' }, icon(o.icon)) : null,
      h('span', { class: 'lbl' }, h('span', { class: 'l1' }, o.label), o.sub ? h('span', { class: 'l2' }, o.sub) : null), right];
    var cls = 'srow' + (o.icon ? '' : ' noico') + (o.danger ? ' danger' : '') + (o.col ? ' col' : '') + (o.right && o.right.tagName === 'SELECT' ? ' control' : '');
    if (o.sw || o.tag === 'label') return h('label', { class: cls }, inner);
    if (o.href) return h('a', { class: cls, href: o.href, 'data-k': o.k }, inner);
    if (o.onclick) return h('button', { class: cls, type: 'button', 'data-k': o.k, lang: o.lang || null, disabled: o.disabled ? 'disabled' : null, onclick: o.onclick }, inner);
    return h('div', { class: cls, 'data-k': o.k }, inner);
  }
  function sGroup(title, rows, foot, k) {
    return [title ? h('div', { class: 'gtitle' }, title) : null, h('div', { class: 'group', 'data-k': k }, rows),
      foot ? h('div', { class: 'gfoot' }, foot) : null];
  }
  function stat(ic, label, value, sub, subCls, meter, meterCls, k) {
    return h('div', { class: 'stat', 'data-k': k },
      h('div', { class: 'k' }, icon(ic), h('span', { class: 'ellipsis' }, label)),
      h('div', { class: 'v ellipsis' }, value),
      sub ? h('div', { class: 's ellipsis' + (subCls ? ' ' + subCls : '') }, sub) : null,
      meter !== null && meter !== undefined ? h('div', { class: 'minibar' }, h('i', { class: meterCls || '', style: 'width:' + Math.max(0, Math.min(100, meter)) + '%' })) : null);
  }
  // the topic pages (#/settings/<topic>): the key of each one's title, and what draws it
  var SUBS = { sound: { title: 's_sound', page: soundPage }, play: { title: 's_play', page: playPage }, buttons: { title: 's_buttons', page: buttonsPage }, advanced: { title: 's_advanced', page: advPage }, bluetooth: { title: 's_bt', page: btPage }, night: { title: 'night_mode', page: nightPage }, airplane: { title: 'air_title', page: airPage },
               wifi: { title: 'wifi', page: wifiPage }, update: { title: 's_update', page: updateCard }, language: { title: 'language', page: langPage },
               parent: { title: 'parent_label', page: parentPage }, home: { title: 's_home', page: homePage, up: 'advanced' }, addr: { title: 's_addr', page: addrPage, up: 'advanced' }, maintenance: { title: 's_maint', page: maintPage, up: 'advanced' }, chip: { title: 's_chip', page: chipPage, up: 'advanced' },
               theme: { title: 's_theme', page: themePage }, lights: { title: 's_lights', page: lightsPage }, mp3: { title: 's_mp3', page: mp3Page, up: 'play' }, spotify: { title: 's_sp', page: spPage }, webdav: { title: 's_wd', page: wdPage } };
  var shownSub = null; // the topic page on screen: it fades in once, not at each rebuild
  function settingsPage(sub) {
    var body = SUBS[sub] ? SUBS[sub].page() : null;
    var enter = sub !== shownSub;
    shownSub = body ? sub : null;
    return body ? h('div', { class: 'settings sub' + (enter ? ' enter' : '') }, body) : viewSettings();
  }
  // Present only when the core advertises the settings-volume audition API.
  function volumeTestControl(target, disabled) {
    var v = S.audio.volume_test;
    if (!v || typeof v !== 'object') return null;
    var here = v.active && v.target === target;
    return h('div', { class: 'row', style: 'width:100%;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'pillbtn', 'data-k': 'testvol-' + target,
        'aria-label': t('volume_test') + ': ' + t(target === 'kids' ? 'toy_safe_maxvol' : 'night_maxvol'),
        disabled: disabled || !online || v.active ? 'disabled' : null,
        onclick: function () { send('OJ_VOLUME_TEST', { target: target }); } }, t(here ? 'volume_testing' : 'volume_test')),
      h('span', { class: 'small muted grow', role: 'status', 'aria-live': 'polite' },
        here && typeof v.percent === 'number' ? t('volume_test_level', v.percent)
          : t(target === 'kids' && disabled ? 'volume_test_kids_off' : 'volume_test_help')));
  }
  // the topics behind the short page
  function soundPage() {
    var d = S.device, cfg = S.audio.config;
    return sGroup(null, [
        // kids mode is the factory's fixed limit on today's firmware: the way to one's own is said here (#10)
        sRow({ icon: 'vol', label: t('toy_safe'), sub: d.volume_api === 2 ? null : t('toy_safe_sub'), sw: true, on: d.toy_safe, k: 'toysafe', onchange: function (e) { send('SET_TOY_SAFE', { enable: e.target.checked }); } }),
        // kids mode off: a ceiling between kids mode and full volume, the knob stops there (#10)
        !d.toy_safe && typeof cfg.max_volume === 'number' ? sRow({ col: true, label: t('max_volume'), sub: t('max_volume_help'),
          right: h('div', { class: 'row', style: 'width:100%' },
            h('input', { class: 'range grow', type: 'range', min: '10', max: '100', step: '5', value: String(cfg.max_volume), 'aria-label': t('max_volume'), 'data-k': 'maxvolume',
              oninput: function (e) { e.target.nextSibling.textContent = e.target.value + ' %'; },
              onchange: function (e) { send('SET_CFG', { max_volume: Number(e.target.value) }); } }), h('output', null, cfg.max_volume + ' %')) }) : null,
        typeof cfg.toy_safe_maxvol === 'number' && d.volume_api === 2 ? sRow({ col: true, label: t('toy_safe_maxvol'), sub: t('toy_safe_maxvol_help'),
          right: h('div', { style: 'width:100%' }, h('div', { class: 'row' },
            h('input', { class: 'range grow', type: 'range', min: '0', max: '100', step: '1', value: String(cfg.toy_safe_maxvol), disabled: !d.toy_safe ? 'disabled' : null, 'aria-label': t('toy_safe_maxvol'), 'data-k': 'toysafemax',
              oninput: function (e) { e.target.nextSibling.textContent = e.target.value + ' %'; },
              onchange: function (e) { send('SET_CFG', { toy_safe_maxvol: Number(e.target.value) }); } }), h('output', null, cfg.toy_safe_maxvol + ' %')), volumeTestControl('kids', !d.toy_safe)) }) : null,
        // wired headphones through the USB-C port: what the Jooki sees, to try an adapter
        // on the charger the detection sees the charger, not headphones added after it: the parent chooses
        d.core && S.power.connected ? sRow({ icon: 'vol', label: t('hp_force'), sub: t('hp_force_sub'), sw: true, on: !!cfg.headphones_en, k: 'hpforce', onchange: function (e) { send('OJ_HEADPHONES', { on: e.target.checked }); } })
          : d.core ? sRow({ icon: 'vol', label: t('hp_wired'), sub: t('hp_wired_sub'), value: t(cfg.headphones_en ? 'hp_yes' : 'hp_no'), vcls: cfg.headphones_en ? 'good' : '', k: 'hprow' }) : null,
        // louder wired headphones (#10): +6 dB on the sound chip, only while kids mode is off
        d.core && typeof cfg.hp_boost === 'boolean' ? sRow({ icon: 'vol', label: t('hp_boost'), sub: t(d.toy_safe ? 'hp_boost_kids' : 'hp_boost_sub'), sw: true, on: cfg.hp_boost, k: 'hpboost', onchange: function (e) { send('SET_CFG', { hp_boost: e.target.checked }); } }) : null
    ]);
  }
  function playPage() {
    var d = S.device, cfg = S.audio.config;
    return sGroup(null, [
        sRow({ icon: 'shuffle', label: t('shuffle'), sub: t('modes_sub'), sw: true, on: cfg.shuffle_mode, k: 'shuffle', onchange: function (e) { send('SET_CFG', { shuffle_mode: e.target.checked }); } }),
        sRow({ icon: 'play', label: t('random_start'), sub: t('random_start_help'), sw: true, on: cfg.random_start, k: 'randomstart', onchange: function (e) { send('SET_CFG', { random_start: e.target.checked }); } }),
        sRow({ icon: 'repeat', label: t('repeat'), sub: t('modes_sub'), sw: true, on: cfg.repeat_mode === 1 || cfg.repeat_mode === true, k: 'repeat', onchange: function (e) { send('SET_CFG', { repeat_mode: e.target.checked ? 1 : 0 }); } }),
        typeof cfg.continue_on_token_removal === 'boolean' ? sRow({ icon: 'tag', label: t('continue_token'), sub: t('continue_token_sub'), sw: true, on: cfg.continue_on_token_removal, k: 'continuetoken', onchange: function (e) { send('SET_CFG', { continue_on_token_removal: e.target.checked }); } }) : null,
        // switch off once the token is taken off and nothing plays (#52)
        typeof cfg.off_on_token_removal === 'boolean' ? sRow({ icon: 'power', label: t('off_token'), sub: t(cfg.continue_on_token_removal === true ? 'off_token_both' : 'off_token_sub'), sw: true, on: cfg.off_on_token_removal, k: 'offtoken', onchange: function (e) { send('SET_CFG', { off_on_token_removal: e.target.checked }); } }) : null,
        // and how long after, once it is on (#52)
        cfg.off_on_token_removal === true ? sRow({ tag: 'label', icon: 'power', label: t('party_len'),
          right: h('select', { class: 'input mini', 'data-k': 'offtokenlen', onchange: function (e) { e.target.blur(); send('SET_CFG', { off_token_s: Number(e.target.value) }); } },
            [15, 60, 300, 900, 1800].map(function (v) { return h('option', { value: v, selected: v === (cfg.off_token_s || 15) ? 'selected' : null }, partyLen(v)); })) }) : null,
        canConvert() ? sRow({ icon: 'note', label: t('s_mp3'), sub: t('s_mp3_sub'), value: mp3Kbps() + ' kbps', href: '#/settings/mp3', k: 'mp3nav' }) : null,
        // the Jooki as a UPnP / DLNA player (#29): apps on the home network can send it music
        d.core && typeof cfg.upnp === 'boolean' ? sRow({ icon: 'note', label: t('s_upnp'), sub: t('s_upnp_sub'), sw: true, on: cfg.upnp, k: 'upnp', onchange: function (e) { send('SET_CFG', { upnp: e.target.checked }); } }) : null
    ]);
  }
  function buttonsPage() {
    var d = S.device, cfg = S.audio.config;
    return sGroup(null, [
        // the heart's short press on the Jooki (held 2 s it still switches off)
        d.core ? sRow({ tag: 'label', icon: 'heart', label: t('heart_press'), sub: t((cfg.heart_press && cfg.heart_press !== 'none') || cfg.heart_double_party ? 'heart_press_sub5' : 'heart_press_sub') + '. ' + t('heart_shutdown_help'),
          right: h('select', { class: 'input mini', 'data-k': 'heartpress', onchange: function (e) { e.target.blur(); send('SET_CFG', { heart_press: e.target.value }); } },
            ['none', 'next', 'pause'].concat(typeof cfg.party_s === 'number' ? ['party'] : []).map(function (v) { return h('option', { value: v, selected: (cfg.heart_press || 'none') === v ? 'selected' : null }, t('heart_' + v)); })) }) : null,
        // two quick presses on the heart: the Christmas tree, whatever the short press does (#54)
        typeof cfg.heart_double_party === 'boolean' ? sRow({ icon: 'sparkle', label: t('heart_double'), sub: t('heart_double_sub'), sw: true, on: cfg.heart_double_party, k: 'heartdouble',
          onchange: function (e) { send('SET_CFG', { heart_double_party: e.target.checked }); } }) : null,
        // the track knob: change the song (as the original Jooki), wind it too when held halfway, or only wind it
        d.core ? sRow({ tag: 'label', icon: 'knob', label: t('knob_mode'), sub: t('knob_mode_sub'),
          right: h('select', { class: 'input mini', 'data-k': 'knobmode', onchange: function (e) { e.target.blur(); send('SET_CFG', { knob_mode: e.target.value }); } },
            ['song', 'both', 'wind'].map(function (v) { return h('option', { value: v, selected: (cfg.knob_mode === 'start' ? 'song' : cfg.knob_mode || 'song') === v ? 'selected' : null }, t('knob_' + v)); })) }) : null,
        // and held left, back to the start (#40): its own switch, off with 'wind' (there the hold winds)
        d.core && typeof cfg.knob_restart === 'boolean' ? sRow({ icon: 'knob', label: t('knob_restart'), sub: t(cfg.knob_mode === 'wind' ? 'knob_restart_wind' : 'knob_restart_sub'), sw: true,
          on: cfg.knob_restart && cfg.knob_mode !== 'wind', disabled: cfg.knob_mode === 'wind', k: 'knobrestart', onchange: function (e) { send('SET_CFG', { knob_restart: e.target.checked }); } }) : null
    ]);
  }
  function advPage() {
    var m = obj(S.maintenance);
    return sGroup(null, [
        sRow({ icon: 'home', label: t('s_home'), sub: t('s_home_sub'), value: m.mqtt_lan ? t('s_on') : t('s_off'), href: '#/settings/home', k: 'homenav' }),
        Array.isArray(m.web_names) ? sRow({ icon: 'globe', label: t('s_addr'), sub: t('s_addr_sub'), value: m.web_names.join(', ') || t('s_none'), href: '#/settings/addr', k: 'addrnav' }) : null,
        sRow({ icon: 'wrench', label: t('s_maint'), sub: t('s_maint_sub'), value: m.ssh ? t('s_open') : t('s_closed'), href: '#/settings/maintenance', k: 'maintnav' }),
        // the Wi-Fi chip firmware on trial, for homes with several access points of one name (docs/32)
        m.chip_trial ? sRow({ icon: 'wifi', label: t('s_chip'), sub: t('s_chip_sub'), href: '#/settings/chip', k: 'chipnav' }) : null
    ]);
  }
  // Other names for this page (#45): the owner's own DNS names, which the Jooki's web server
  // refuses unless they are listed here. One per line; checked here and again on the Jooki.
  function addrPage() {
    var m = obj(S.maintenance);
    if (!Array.isArray(m.web_names)) return null;
    if (ui.addr === undefined) ui.addr = m.web_names.join('\n');
    function save() {
      var names = ui.addr.split(/[\s,]+/).map(function (v) { return v.toLowerCase().replace(/^\w+:\/\//, '').replace(/[\/:].*$/, '').replace(/\.$/, ''); })
        .filter(function (v) { return v; });
      var bad = ui.addrBad = names.length > 5 || names.some(function (v) { return v.length > 253 || /^[\d.]+$/.test(v) || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(v); });
      if (!bad && send('OJ_WEB_NAMES', { names: names })) { ui.addr = names.join('\n'); toast(t('saved')); }
      render();
    }
    return sGroup(null, [h('div', { class: 'gpad' },
      h('textarea', { class: 'input', rows: '3', 'data-k': 'addr', spellcheck: 'false', autocapitalize: 'none', autocomplete: 'off', 'aria-label': t('s_addr'), placeholder: 'jooki.example.com',
        oninput: function (e) { ui.addr = e.target.value; } }, ui.addr),
      ui.addrBad ? h('p', { class: 'small accent-text' }, t('addr_bad')) : null,
      h('button', { class: 'btn primary', 'data-k': 'addrsave', style: 'margin-top:8px', onclick: save }, t('save')))], t('addr_help'));
  }
  function sect(title, rows) { return h('section', null, sGroup(title, rows)); }
  function viewSettings() {
    var d = S.device, pw = S.power, w = S.wifi, cfg = S.audio.config, m = obj(S.maintenance), b = obj(S.bluetooth), c = S.bedtime.cfg;
    var lvl = pw.level && typeof pw.level === 'object' ? Number(pw.level.p) : NaN;
    var known = !(isNaN(lvl) || (lvl === 0 && pw.level && !pw.level.mv)), pct = known ? Math.round(lvl / 10) : null;
    var du = obj(d.diskUsage);
    var total = Number(du.total) * 1024, used = Number(du.used) * 1024, free = Number(du.available) * 1024;
    var avail = upd.state === 'checked' && updateAvailable();
    var name = (d.hostname || '—').replace(/\.local$/, '');
    var con = obj(b.connected);
    var hero = h('div', { class: 'hero' },
      h('div', { class: 'row' }, h('div', { class: 'avatar', 'aria-hidden': 'true' }, 'J'),
        h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'hname ellipsis' }, name),
          h('div', { class: 'hsub ellipsis' }, h('i', { class: 'dot' + (online ? ' on' : '') }), (online ? t('connected') : t('offline')) + (w.ssid ? ' · ' + w.ssid : ''))),
        d.core ? h('button', { class: 'pillbtn', 'data-k': 'rename', onclick: nameModal }, t('rename')) : null),
      h('div', { class: 'stats' },
        stat('bat', t('battery'), known ? pct + ' %' : '—', pw.charging ? t('charging') : pw.connected ? t('plugged') : null, null, known ? pct : null, pct !== null && pct < 20 ? 'low' : 'ok'),
        stat('disk', t('storage'), total ? fmtBytes(free) : '—', total ? t('s_storage_free') : null, null, total ? used / total * 100 : null),
        stat('tag', t('version'), d.openjooki || '—', avail ? t('s_avail', upd.latest) : upd.state === 'checked' ? t('s_uptodate') : null, avail ? 'accent-text' : 'ok-text', null, null, 'version')));
    return h('div', { class: 'settings home' }, hero,
      avail ? sGroup(null, [sRow({ icon: 'up', label: t('upd_banner', upd.latest), value: t('upd_see'), vcls: 'acc', href: '#/settings/update', k: 'updrow' })]) : null,
      sect(t('s_listen'), [
        sRow({ icon: 'vol', label: t('s_sound'), href: '#/settings/sound', k: 'soundnav' }),
        sRow({ icon: 'play', label: t('s_play'), href: '#/settings/play', k: 'playnav' }),
        sRow({ icon: 'heart', label: t('s_buttons'), href: '#/settings/buttons', k: 'buttonsnav' })
      ]),
      c.start !== undefined || d.airplane !== undefined || typeof cfg.lights_off === 'boolean' ? sect(t('s_night_trip'), [
        c.start !== undefined ? sRow({ icon: 'moon', label: t('night_mode'), value: c.enabled ? hm(c.start) + ' – ' + hm(c.stop) : t('s_off'), href: '#/settings/night', k: 'nightrow' }) : null,
        typeof cfg.lights_off === 'boolean' ? sRow({ icon: 'moon', label: t('lights_off'), sw: true, on: cfg.lights_off, k: 'lightsoff',
          onchange: function (e) { send('SET_CFG', { lights_off: e.target.checked }); } }) : null,
        d.airplane !== undefined ? sRow({ icon: 'plane', label: t('air_title'), value: t('s_off'), href: '#/settings/airplane', k: 'airrow' }) : null
      ]) : null,
      // the lights (#54): the Christmas tree at a tap, and the parents' choices behind it
      d.core ? sect(t('s_lights'), [partyRow(),
        typeof cfg.party_s === 'number' ? sRow({ icon: 'sparkle', label: t('s_lights_set'), sub: t('s_lights_set_sub'), href: '#/settings/lights', k: 'lightsnav' }) : null]) : null,
      sect(t('s_links'), [
        sRow({ icon: 'wifi', label: t('wifi'), value: w.ssid || '—', href: '#/settings/wifi', k: 'wifinav' }),
        typeof b.state === 'number' ? sRow({ icon: 'bt', label: t('s_bt'), value: con.mac ? (con.name || t('bt_unnamed')) : t('s_none'), href: '#/settings/bluetooth', k: 'btrow' }) : null,
        spOn() ? sRow({ icon: 'note', label: t('s_sp'), value: t(spGuest() ? 'sp_guest_v' : spSaved() ? 'sp_set' : 'sp_unset'), href: '#/settings/spotify', k: 'sprow' }) : null,
        wdOn() ? sRow({ icon: 'globe', label: t('s_wd'), value: obj(S.webdav).connected ? wdHost(obj(S.webdav).url) + (arr(obj(S.webdav).servers).length > 1 ? ' +' + (arr(obj(S.webdav).servers).length - 1) : '') : t('s_none'), href: '#/settings/webdav', k: 'wdrow' }) : null
      ]),
      sect(t('s_general'), [
        sRow({ icon: 'up', label: t('s_update'), value: avail ? t('s_avail', upd.latest) : upd.state === 'checked' ? t('s_uptodate') : '', vcls: avail ? 'acc' : 'good', href: '#/settings/update', k: 'updnav' }),
        sRow({ icon: 'globe', label: t('language'), value: (LANGS.filter(function (l) { return l[0] === lang; })[0] || ['', ''])[1], href: '#/settings/language', k: 'langnav' }),
        sRow({ icon: 'contrast', label: t('s_theme'), value: t('s_theme_' + theme), href: '#/settings/theme', k: 'themenav' }),
        typeof m.parent === 'boolean' ? sRow({ icon: 'lock', label: t('parent_label'), value: m.parent ? t('s_on') : t('s_off'), href: '#/settings/parent', k: 'parentnav' }) : null,
        typeof m.ssh === 'boolean' ? sRow({ icon: 'wrench', label: t('s_advanced'), href: '#/settings/advanced', k: 'advancednav' }) : null
      ]),
      sect(null, [sRow({ icon: 'power', label: t('power_off'), danger: true, nochev: true, k: 'poweroff', onclick: function () {
        confirmBox(t('power_off_q'), t('power_off_text'), t('power_off'), true).then(function (ok) {
          if (!ok) return;
          send('SHUTDOWN', { src: 'from-web' }); toast(t('power_off_done'));
        });
      } })]),
      h('div', { class: 'verline', 'data-k': 'verline' }, 'OpenJooki ' + (d.openjooki || '—') + ' · ' + t('web_page') + ' ' + VERSION + (d.firmware ? ' · ' + d.firmware : '')));
  }
  // The Christmas tree: a tap starts it, a tap stops it (#54). Open to the children, like the heart.
  function partyRow() {
    var on = !!S.device.party, secs = S.audio.config.party_s;
    return sRow({ icon: 'sparkle', label: t(on ? 'party_stop' : 's_party'), sub: on ? null : t('s_party_sub', partyLen(typeof secs === 'number' ? secs : 5)), nochev: true, k: 'party', onclick: function () {
      if (send('OJ_PARTY', {}) !== false && !on) toast(t('s_party_done'));
    } });
  }
  var PARTY_LENS = [5, 30, 60, 300, 900, 0];
  function partyLen(s) { return !s ? t('party_always') : s < 60 ? t('n_sec', s) : t('n_min', s / 60); }
  // the everyday lights in the parents' colours; the warnings keep theirs (services.device.lights)
  var LIGHT_KEYS = [['ring', '#ffffff'], ['dots', '#ffffff'], ['token', '#0d33ff'], ['start', '#ffffff'], ['off', '#ff0000']];
  function colourPick(cur, k, label, onch) {
    return h('input', { type: 'color', class: 'cpick', value: cur, 'data-k': k, 'aria-label': label, onchange: function (e) { onch(e.target.value); } });
  }
  function lightsPage() {
    var cfg = S.audio.config, cols = obj(cfg.colours), secs = typeof cfg.party_s === 'number' ? cfg.party_s : 5;
    if (PARTY_LENS.indexOf(secs) < 0) PARTY_LENS.splice(PARTY_LENS.length - 1, 0, secs);
    return [sGroup(t('s_party'), [
        partyRow(),
        sRow({ tag: 'label', icon: 'sparkle', label: t('party_len'),
          right: h('select', { class: 'input mini', 'data-k': 'partylen', onchange: function (e) { e.target.blur(); send('SET_CFG', { party_s: Number(e.target.value) }); } },
            PARTY_LENS.map(function (v) { return h('option', { value: v, selected: v === secs ? 'selected' : null }, partyLen(v)); })) }),
        sRow({ icon: 'heart', label: t('party_heart'), value: cfg.heart_press === 'party' || cfg.heart_double_party ? t('s_on') : t('s_off'), href: '#/settings/buttons', k: 'partyheart' })
      ], t('party_foot')),
      sGroup(t('colours'), LIGHT_KEYS.map(function (kd) {
        var k = kd[0], mine = cols[k];
        return sRow({ label: t('col_' + k), sub: mine ? null : t('col_usual'), k: 'colrow-' + k,
          right: [mine ? h('button', { type: 'button', class: 'btn ghost mini', 'data-k': 'colreset-' + k, onclick: function () { var c = {}; c[k] = false; send('SET_CFG', { colours: c }); } }, t('col_back')) : null,
            colourPick(mine || kd[1], 'col-' + k, t('col_' + k), function (v) { var c = {}; c[k] = v; send('SET_CFG', { colours: c }); })] });
      }), t('colours_foot'))];
  }
  function langPage() {
    return sGroup(null, LANGS.map(function (l) {
      return sRow({ label: l[1], lang: l[0], check: lang === l[0], nochev: true, k: 'lang-' + l[0], onclick: function () { setLang(l[0]); } });
    }), t('s_lang_foot'));
  }
  // the MP3 quality for FLAC / WAV sent to the Jooki, kept on this phone or computer
  function mp3Page() {
    return sGroup(null, MP3_RATES.map(function (v) {
      return sRow({ label: t('s_mp3_' + v), check: mp3Kbps() === v, nochev: true, k: 'mp3-' + v, onclick: function () { lsSet('oj.mp3', String(v)); render(); } });
    }), t('s_mp3_foot'));
  }
  function themePage() {
    return sGroup(null, THEMES.map(function (v) {
      return sRow({ label: t('s_theme_' + v), check: theme === v, nochev: true, k: 'theme-' + v, onclick: function () { setTheme(v); } });
    }), t('s_theme_foot'));
  }
  // Spotify (guide/use.md#spotify): the Jooki's own account, the one it logs back into at every start. Spotify only keeps
  // the first account that sets the Jooki up; another one plays until the next restart, then tokens play on
  // the Jooki's own again. Only on a core that reads the account (state.spotify.saved).
  function spOn() { return obj(S.spotify).saved !== undefined; }
  function spSaved() { var s = obj(S.spotify).saved; return typeof s === 'string' && s ? s : null; }
  function spGuest() { var u = obj(S.spotify).username; return !!(spSaved() && typeof u === 'string' && u && u !== spSaved()); }
  function spPage() {
    if (!spOn()) return null;
    var saved = spSaved(), guest = spGuest(), key = guest ? 'sp_guest' : saved ? 'sp_own' : 'sp_none';
    var rows = [];
    if (saved) rows.push(sRow({ label: t('sp_acc_own'), value: saved, vcls: 'mono', k: 'spsaved' }));
    if (guest) rows.push(sRow({ label: t('sp_acc_now'), value: S.spotify.username, vcls: 'mono', k: 'spnow' }));
    return [h('div', { class: 'statuscard', 'data-k': 'spcard' }, h('div', { class: 'bigico' + (guest ? ' orange' : saved ? ' green' : ' muted') }, icon('note')),
        h('b', { 'data-k': 'spstate' }, t(key + '_t')), h('p', null, t(key))),
      rows.length ? sGroup(null, rows, t('sp_acc_help')) : null,
      saved ? h('button', { class: 'btn block' + (guest ? ' primary' : ''), 'data-k': 'spchange', onclick: function () {
        confirmBox(t('sp_change_q'), t('sp_change_text'), t('sp_change_btn'), true).then(function (ok) {
          if (ok && send('OJ_SPOTIFY_FORGET', {}) !== false) toast(t('sp_change_done'));
        });
      } }, t('sp_change')) : null,
      h('p', { class: 'gfoot' }, t('sp_why'))];
  }
  // WebDAV / Nextcloud music servers (#61), only on a core that offers it (state.webdav). Connect one
  // (address + login), browse the folders, add a whole folder to a playlist. The core fetches each song
  // itself WITH the login, through the relay; the page lists and never sees the password again.
  // Several servers: state.webdav.servers, the one being browsed is state.webdav.url; ui.wdNew = the
  // form is open for one more.
  function wdOn() { return S.webdav !== undefined; }
  function wdHost(u) { return String(u || '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''); }
  function wdDec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function wdName(u) { var p = String(u || '').replace(/\/+$/, ''); return wdDec(p.replace(/^.*\//, '')) || t('wd_root'); }
  function wdParent(u, root) {
    var p = String(u || root).replace(/\/+$/, ''), up = p.replace(/\/[^/]*$/, '') + '/';
    return up.length < root.length ? root : up;
  }
  function wdConnectForm(w) {
    if (ui.wdUrl === undefined) { ui.wdUrl = ui.wdUser = ui.wdPass = ''; }
    function field(k, type, ph, extra) {
      return h('label', { class: 'srow col' }, h('span', { class: 'lbl' }, h('span', { class: 'l1' }, t('wd_' + k))),
        h('input', Object.assign({ class: 'input', type: type, 'data-k': 'wd' + k, autocomplete: 'off', value: ui['wd' + k.charAt(0).toUpperCase() + k.slice(1)] || '', placeholder: ph || null,
          oninput: function (e) { ui['wd' + k.charAt(0).toUpperCase() + k.slice(1)] = e.target.value; } }, extra || {})));
    }
    function connect() {
      var url = (ui.wdUrl || '').trim(), user = (ui.wdUser || '').trim();
      if (!/^https?:\/\/\S+$/.test(url) || !user || !ui.wdPass) { toast(t('wd_bad')); return; }
      if (send('OJ_WEBDAV_CONNECT', { url: url, user: user, password: ui.wdPass }) !== false) { ui.wdPass = ''; ui.wdNew = false; toast(t('wd_connecting')); }
    }
    return [h('p', { class: 'gfoot', style: 'margin:0 16px 14px' }, t('wd_intro')),
      sGroup(null, [
        field('url', 'url', 'https://cloud.example.com/remote.php/dav/files/me/Music', { inputmode: 'url', spellcheck: 'false', autocapitalize: 'none' }),
        field('user', 'text', null, { spellcheck: 'false', autocapitalize: 'none' }),
        field('pass', 'password')
      ], t('wd_pass_help')),
      h('button', { class: 'btn block primary', 'data-k': 'wdconnect', onclick: connect }, t('wd_connect')),
      ui.wdNew ? h('button', { class: 'btn block', 'data-k': 'wdcancel', onclick: function () { ui.wdNew = false; render(); } }, t('cancel')) : null,
      h('p', { class: 'gfoot' }, t('wd_why'))];
  }
  function wdPage() {
    if (!wdOn()) return null;
    var w = obj(S.webdav), list = arr(w.servers);
    if ((!w.connected && !w.url) || ui.wdNew) return wdConnectForm(w);
    var b = obj(w.browse), atRoot = !b.url || b.url === w.url, here = wdName(b.url || w.url);
    var folders = arr(b.folders), files = arr(b.files), rows = [];
    if (!atRoot) rows.push(sRow({ icon: 'up', label: t('wd_up'), nochev: true, k: 'wdup', disabled: b.pending ? 'disabled' : null,
      onclick: function () { send('OJ_WEBDAV_LIST', { url: wdParent(b.url, w.url) }); } }));
    folders.forEach(function (f) {
      rows.push(sRow({ icon: 'list', label: f.name, k: 'wdf-' + f.url, disabled: b.pending ? 'disabled' : null,
        onclick: function () { send('OJ_WEBDAV_LIST', { url: f.url }); } }));
    });
    files.forEach(function (f) { rows.push(sRow({ icon: 'note', label: f.name, value: f.size ? fmtBytes(f.size) : null, k: 'wdfile-' + f.url })); });
    return [
      h('div', { class: 'statuscard', 'data-k': 'wdcard' }, h('div', { class: 'bigico green' }, icon('globe')),
        h('b', { 'data-k': 'wdstate' }, t('wd_connected')), h('p', null, wdHost(w.url) + (w.user ? ' · ' + w.user : ''))),
      // several servers: each one a row, the one being browsed ticked; a tap opens another
      list.length > 1 ? sGroup(null, list.map(function (s) {
        return sRow({ icon: 'globe', label: wdHost(s.url), sub: s.user + ' · ' + wdName(s.url), check: s.url === w.url, nochev: true, k: 'wdsrv-' + s.id,
          disabled: b.pending ? 'disabled' : null, onclick: function () { if (s.url !== w.url) send('OJ_WEBDAV_LIST', { url: s.url }); } });
      }), null, 'wdservers') : null,
      h('div', { class: 'gtitle', 'data-k': 'wdhere' }, here),
      b.pending ? h('p', { class: 'gfoot', 'data-k': 'wdload' }, t('wd_loading'))
        : b.error ? h('p', { class: 'gfoot accent-text', 'data-k': 'wderr' }, t(b.error === 'timeout' ? 'wd_timeout' : 'wd_unreachable')) : null,
      rows.length ? sGroup(null, rows) : (!b.pending && !b.error ? h('p', { class: 'gfoot', 'data-k': 'wdempty' }, t('wd_empty')) : null),
      files.length && !b.pending ? h('button', { class: 'btn block primary', 'data-k': 'wdadd', onclick: function () {
        if (send('OJ_WEBDAV_ADD', { url: b.url, title: here }) !== false) toast(t('wd_adding'));
      } }, t('wd_add', files.length)) : null,
      // ... or to the library alone: each song is then offered to every playlist (#61)
      files.length && !b.pending ? h('button', { class: 'btn block', 'data-k': 'wdlib', onclick: function () {
        if (send('OJ_WEBDAV_ADD', { url: b.url, library: true }) !== false) toast(t('wd_adding'));
      } }, t('wd_add_lib', files.length)) : null,
      b.library && b.added != null ? h('p', { class: 'gfoot ok-text', 'data-k': 'wdaddedlib' }, t('wd_added_lib', b.added))
        : b.added ? h('p', { class: 'gfoot ok-text', 'data-k': 'wdadded' }, t('wd_added', b.added)) : null,
      b.add_error ? h('p', { class: 'gfoot accent-text', 'data-k': 'wdadderr' }, t('wd_add_err')) : null,
      list.length < 8 ? h('button', { class: 'btn block', 'data-k': 'wdnew', onclick: function () {
        ui.wdUrl = ui.wdUser = ui.wdPass = ''; ui.wdNew = true; render();
      } }, t('wd_new')) : null,
      h('button', { class: 'btn block danger', 'data-k': 'wddisc', onclick: function () {
        var id = (list.filter(function (s) { return s.url === w.url; })[0] || {}).id;
        confirmBox(t('wd_disc_q'), wdHost(w.url) + (w.user ? ' · ' + w.user : '') + '. ' + t('wd_disc_text'), t('wd_disc'), true)
          .then(function (ok) { if (ok) send('OJ_WEBDAV_DISCONNECT', id ? { id: id } : {}); });
      } }, t('wd_disc')),
      h('p', { class: 'gfoot' }, t('wd_why'))];
  }
  // Bluetooth speaker or headphones (docs/26), only on a core that offers it. The ESP32 plays to the
  // speaker by itself once connected, and reconnects to it when it comes back.
  var btTried = null;   // the device this page asked to connect, to tell a failure from "nothing connected"
  function btPage() {
    var b = obj(S.bluetooth);
    if (typeof b.state !== 'number') return null;
    var st = b.state, devs = arr(b.devices), con = obj(b.connected);
    function name(d) { return d.name || t('bt_unnamed'); }
    if (arr(S.device.flags).indexOf('BT_OFF') >= 0) return h('div', { class: 'gfoot', 'data-k': 'btair' }, t('bt_air'));
    if (con.mac) {
      btTried = null;
      return [h('div', { class: 'statuscard', 'data-k': 'btcard' }, h('div', { class: 'bigico blue' }, icon('bt')),
          h('b', { 'data-k': 'bton' }, t('bt_on', name(con))), h('p', null, t('bt_on_help'))),
        sGroup(null, [sRow({ label: t('bt_off_btn'), danger: true, nochev: true, k: 'btforget', onclick: function () {
          confirmBox(t('bt_off_q'), t('bt_off_text'), t('bt_off_btn'), false).then(function (ok) { if (ok) send('OJ_BT_FORGET', { mac: con.mac }); });
        } })])];
    }
    // the speakers the Jooki already knows: reconnecting needs no pairing mode, and a paired
    // speaker does not show in a search, so they come first, whatever the search finds
    var known = arr(b.known).map(function (k) { return Object.assign({ known: true }, k); });
    devs = known.concat(devs.filter(function (d) { return !known.some(function (k) { return k.mac === d.mac; }); }));
    var rows = devs.map(function (d) {
      var busy = st === 4 && btTried === d.mac;
      return sRow({ label: name(d), sub: d.known ? t('bt_known') : null, value: busy ? t('bt_connecting') : t('bt_connect'), vcls: 'acc', nochev: true,
        k: 'btdev-' + d.mac, disabled: st === 4, onclick: function () { if (send('OJ_BT_CONNECT', { mac: d.mac }) !== false) { btTried = d.mac; } } });
    });
    return h('div', { 'data-k': 'btcard' },
      rows.length ? sGroup(null, rows) : null,
      st === 6 && btTried ? h('p', { class: 'gfoot accent-text', 'data-k': 'btfail' }, t('bt_failed'))
        : st === 2 && !devs.length ? h('p', { class: 'gfoot', 'data-k': 'btnone' }, t('bt_none')) : null,
      h('button', { class: 'btn block', 'data-k': 'btscan', disabled: st === 1 || st === 4 ? 'disabled' : null,
        onclick: function () { btTried = null; send('OJ_BT_SCAN', {}); } }, icon('search'), st === 1 ? t('bt_searching') : t('bt_search')),
      h('p', { class: 'gfoot' }, t('bt_help')));
  }
  // Airplane mode (docs/24), only on a core that offers it. Always bounded: the Jooki switches its
  // radios back on by itself at the chosen time, and in any case at its next start.
  var airChoice = '2';   // hours, or 'morning' (the night mode's end) or 'boot'
  function airPage() {
    if (S.device.airplane === undefined) return null;
    var stop = Number(S.bedtime.cfg.stop); if (isNaN(stop)) stop = 420;
    var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
    var toMorning = (stop - nowMin + 1440) % 1440;
    if (toMorning < 15) toMorning += 1440;
    if (toMorning > 1440) toMorning = 1440;
    var opts = [['1', t('air_h', 1)], ['2', t('air_h', 2)], ['4', t('air_h', 4)], ['8', t('air_h', 8)], ['morning', t('air_morning', hm(stop))], ['boot', t('air_boot')]];
    function askAirplane() {
      var minutes = airChoice === 'boot' ? null : airChoice === 'morning' ? toMorning : Number(airChoice) * 60;
      var a = { sent: Date.now(), ends: minutes ? Date.now() + minutes * 60000 : 0 };
      confirmBox(t('air_q'), t('air_text', airplaneWhen(a)), t('air_btn'), true).then(function (ok) {
        if (!ok) return;
        a.sent = Date.now();
        if (send('OJ_AIRPLANE', minutes ? { minutes: minutes } : {}) !== false) { setAirplane(a); toast(t('air_sent')); }
      });
    }
    return [h('p', { class: 'gfoot', style: 'margin:0 16px 14px' }, t('air_help')),
      sGroup(t('s_air_for'), [h('div', { class: 'choice', role: 'group', 'aria-label': t('s_air_for') }, opts.map(function (o) {
        return h('button', { class: airChoice === o[0] ? 'on' : '', 'data-k': 'air-' + o[0], 'aria-pressed': String(airChoice === o[0]),
          onclick: function () { airChoice = o[0]; render(); } }, o[1]);
      }))]),
      h('button', { class: 'btn primary block', 'data-k': 'airgo', onclick: askAirplane }, icon('plane'), t('air_btn'))];
  }
  // Security switches (docs/adr/0007): only shown on a core that offers them.
  function parentPage() {
    var m = obj(S.maintenance);
    if (typeof m.parent !== 'boolean') return null;
    var rows = [sRow({ icon: 'lock', label: t('parent_label'), sw: true, on: m.parent, k: 'parent',
      onchange: function (e) { e.target.checked = !!m.parent; parentModal(m.parent ? 'off' : 'set'); } })];
    if (m.parent) rows.push(sRow({ label: t('parent_change'), k: 'pchange', onclick: function () { parentModal('change'); } }));
    // this device remembers the code (#53): it never asks here, so say it, and let the parent forget it here
    if (m.parent && lsGet('oj.parent')) rows.push(sRow({ label: t('parent_remembered'), sub: t('parent_forget'), k: 'pforget',
      onclick: function () { rememberCode('', false); toast(t('parent_forgotten')); render(); } }));
    return sGroup(null, rows, [t('parent_help'), m.parent ? ' ' + t('parent_reset') : null]);
  }
  function homePage() {
    var m = obj(S.maintenance);
    if (typeof m.ssh !== 'boolean' && typeof m.parent !== 'boolean') return null;
    var out = [sGroup(null, [sRow({ icon: 'home', label: t('mqtt_label'), sw: true, on: m.mqtt_lan, k: 'mqttlan',
      onchange: function (e) { send('OJ_MQTT_LAN', { on: e.target.checked }); } })], t('mqtt_help'))];
    if (m.mqtt_lan) {
      var host = (S.net && S.net.name ? String(S.net.name) : null) || (S.device && S.device.hostname) || location.hostname;
      out.push(sGroup(t('s_connect_info'), [
        sRow({ label: t('mqtt_host_l'), value: host }), sRow({ label: t('mqtt_port_l'), value: '1883' }), sRow({ label: t('mqtt_user_l'), value: 'jooki' }),
        sRow({ label: t('mqtt_pass_l'), col: true, right: h('span', { class: 'mono' }, CFG.mqttPass || '—') })]));
    }
    return out;
  }
  function maintPage() {
    var m = obj(S.maintenance);
    if (typeof m.ssh !== 'boolean') return null;
    var out = [sGroup(null, [sRow({ icon: 'wrench', label: t('ssh_label'), sw: true, on: m.ssh, k: 'ssh',
      onchange: function (e) { send(e.target.checked ? 'OJ_SSH_ON' : 'OJ_SSH_OFF', {}); } })], t('ssh_help'))];
    // while the access is open: a public key, kept on the Jooki across updates
    if (m.ssh) out.push(sGroup(t('ssh_key_l') + ' · ' + t('ssh_keys_n', Number(m.ssh_keys) || 0), [h('div', { class: 'gpad' },
      h('textarea', { class: 'input', rows: '3', 'data-k': 'sshkey', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('ssh_key_l'), style: 'font-family:monospace;font-size:12px',
        oninput: function (e) { ui.sshKey = e.target.value; } }, ui.sshKey || ''),
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin-top:8px' },
        h('button', { class: 'btn primary', 'data-k': 'sshkeyadd', onclick: function () {
          var k = String(ui.sshKey || '').trim();
          if (!k) return;
          var before = Number(m.ssh_keys) || 0, done = false;
          waiters.push(function (partial) {
            if (done) return true;
            if (!partial.maintenance || !(Number(obj(S.maintenance).ssh_keys) > before || before >= 5)) return false;
            done = true; ui.sshKey = ''; toast(t('ssh_key_added')); render(); return true;
          });
          onCmdError = function () { done = true; };     // refused: the usual error toast says why
          send('OJ_SSH_KEY', { key: k });
        } }, t('ssh_key_add')),
        Number(m.ssh_keys) ? h('button', { class: 'btn ghost', 'data-k': 'sshkeyclear', onclick: function () { send('OJ_SSH_KEY', { clear: true }); } }, t('ssh_key_clear')) : null))],
      t('ssh_key_help')));
    return out;
  }
  // The Wi-Fi chip firmware on trial (docs/32): the Jooki answers in /oj-chip.txt ("state: ...",
  // "step: ...", then what the checks said), read every 3 s while this page is open.
  var chip = { polling: false, state: null, step: null, lines: [], sure: false };
  // coming back to the page: ask again (the answer on file may be from before a restart)
  window.addEventListener('hashchange', function () { if (location.hash === '#/settings/chip') chip.fresh = true; });
  function chipRead(txt) {
    if (!txt) return;
    var m = /^state: *(\S+)/m.exec(txt), s = /^step: *(\S+)/m.exec(txt);
    var v = /^version: *(\S+)/m.exec(txt);
    chip.state = m ? m[1] : chip.state; chip.step = s ? s[1] : chip.step; chip.newer = !!(v && v[1] === 'older');
    chip.lines = txt.split('\n').filter(function (l) { return /^NOT OK/.test(l); }).map(function (l) { return l.replace(/^NOT OK\s+/, ''); });
  }
  // asking where it stands is harmless: quietly, and without taking the place of a command that waits for the parent code
  function chipAsk() { if (client && online) client.publish('/j/web/input/OJ_CHIP_STATUS', '{}'); }
  function chipPoll() {
    if (location.hash !== '#/settings/chip') { chip.polling = false; return; }
    getText('/oj-chip.txt', function (txt) {
      // nothing yet, or the Jooki has restarted (the file was in its memory): ask again, now and then
      if (!txt && Date.now() - (chip.asked || 0) > 15000) { chip.asked = Date.now(); chipAsk(); }
      chipRead(txt); render(); setTimeout(chipPoll, 3000);
    });
  }
  function chipPage() {
    if (!obj(S.maintenance).chip_trial) return null;
    if (!chip.polling || chip.fresh) {
      chip.fresh = false; chip.sure = false; chip.state = chip.step = null; chip.lines = []; chip.asked = Date.now(); chipAsk();
      if (!chip.polling) { chip.polling = true; setTimeout(chipPoll, 1500); }
    }
    var st = chip.state, step = chip.step, busy = step === 'downloading' || step === 'checking' || step === 'restarting';
    var label = { none: 'chip_orig', restored: 'chip_orig', staged: 'chip_trying', flashing: 'chip_trying', trying: 'chip_trying',
                  accepted: 'chip_new', restore: 'chip_going_back', restoring: 'chip_going_back', 'restore-failed': 'chip_failed', 'failed-damaged': 'chip_damaged' }[st];
    // a newer version than the one on trial comes with this OpenJooki: it can be put on trial the same way
    var newer = st === 'accepted' && chip.newer;
    var rows = [sRow({ icon: 'wifi', label: label ? t(label) : '…', sub: newer ? t('chip_newer') : null, k: 'chipstate' })];
    var note = step === 'downloading' ? t('chip_dl') : step === 'checking' ? t('chip_check') : step === 'restarting' ? t('chip_restart')
             : step === 'unavailable' ? t('chip_unavailable') : null;
    var out = [h('p', { class: 'gpad small' }, t('chip_intro')), h('p', { class: 'gpad small muted' }, t('chip_safe')), sGroup(null, rows, note)];
    if (step === 'refused' && chip.lines.length) out.push(h('div', { class: 'gpad', 'data-k': 'chiprefused' }, h('p', { class: 'small accent-text' }, t('chip_refused')),
      h('ul', { class: 'small' }, chip.lines.map(function (l) { return h('li', null, l); }))));
    var canTry = !busy && step !== 'unavailable' && (st === 'none' || st === 'restored' || st === 'failed-damaged' || newer);
    var canBack = !busy && (st === 'accepted' || st === 'restore-failed' || st === 'staged');
    var btns = [];
    if (canTry && !chip.sure) btns.push(h('button', { class: 'btn primary', 'data-k': 'chiptry', onclick: function () { chip.sure = true; render(); } }, t('chip_try')));
    if (canTry && chip.sure) btns.push(h('button', { class: 'btn primary', 'data-k': 'chiptrysure', onclick: function () { chip.sure = false; chip.step = 'downloading'; chip.lines = []; send('OJ_CHIP_TRY', {}); render(); } }, t('chip_try_sure')),
      h('button', { class: 'btn ghost', 'data-k': 'chipcancel', onclick: function () { chip.sure = false; render(); } }, t('cancel')));
    if (canBack) btns.push(h('button', { class: 'btn ghost', 'data-k': 'chipback', onclick: function () { chip.step = 'restarting'; send('OJ_CHIP_BACK', {}); render(); } }, t('chip_back')));
    if (btns.length) out.push(h('div', { class: 'row gpad', style: 'gap:8px;flex-wrap:wrap' }, btns));
    return out;
  }
  // Ask for the parent code when the Jooki refuses a protected action, then retry it.
  // Remembering it on this device is the parent's choice, off unless ticked (#53). Closed without
  // the code: nothing was changed, said so, and the page shows the Jooki's real settings again.
  function askParent(bad) {
    var code = '', keep = false, done = false;
    function submit() { if (!/^\d{4}$/.test(code)) return; done = true; rememberCode(code, keep); closeModal();
      if (pendingCmd) { var pc = pendingCmd; pc.payload.code = code; send(pc.type, pc.payload); } }
    openModal({ autofocus: 'pask', onclose: function () {
      if (done) return;
      pendingCmd = null; toast(t('parent_needed'), 'error'); render();
    }, render: function () {
      return [h('h3', null, t('parent_prompt')),
        codeInput(t('parent_label'), 'pask', code, function (v) { code = v; }, submit),
        bad ? h('p', { class: 'small accent-text' }, t('parent_bad')) : null,
        h('label', { class: 'row small', style: 'gap:8px;margin:8px 0' }, h('input', { type: 'checkbox', 'data-k': 'premember', checked: keep,
          onchange: function (e) { keep = e.target.checked; } }), t('parent_remember')),
        h('p', { class: 'small muted' }, t('parent_reset')),
        modalFoot(t('save'), submit)];
    } });
  }
  // Set, change or turn off the parent code.
  function parentModal(mode) {
    var cur = '', next = '', bad = false;
    function submit() {
      if (mode === 'off') {
        if (!/^\d{4}$/.test(cur)) { bad = true; renderModal(); return; }
        send('OJ_PARENT_CLEAR', { current: cur }); rememberCode('', false); closeModal(); return;
      }
      if (!/^\d{4}$/.test(next) || (mode === 'change' && !/^\d{4}$/.test(cur))) { bad = true; renderModal(); return; }
      send('OJ_PARENT_SET', mode === 'change' ? { code: next, current: cur } : { code: next });
      // for this visit; a device that remembered the old code remembers the new one
      rememberCode(next, !!lsGet('oj.parent')); closeModal();
    }
    openModal({ autofocus: (mode === 'set') ? 'pnew' : 'pcur', render: function () {
      var rows = [h('h3', null, t('parent_label'))];
      if (mode !== 'set') rows.push(codeInput(t('parent_cur'), 'pcur', cur, function (v) { cur = v; }, submit));
      if (mode !== 'off') rows.push(codeInput(t('parent_new'), 'pnew', next, function (v) { next = v; }, submit));
      if (bad) rows.push(h('p', { class: 'small accent-text' }, t('parent_bad')));
      rows.push(modalFoot(t('save'), submit));
      return rows;
    } });
  }
  // The Jooki's network name (2.0 core only). The Jooki's web server answers only to its own name,
  // so after a rename the page lives at the new address and the old one stops answering.
  function nameModal() {
    var d = S.device, factory = String(d.id || '').toLowerCase();
    var cur = String(d.hostname || '').replace(/\.local$/, '').toLowerCase();
    var name = cur === factory ? '' : cur, bad = false;
    function valid(v) { return v === '' || (v.length <= 32 && v !== 'localhost' && /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(v)); }
    function save() {
      var v = name.trim().toLowerCase().replace(/\.local$/, '');
      if (!valid(v)) { bad = true; renderModal(); return; }
      var eff = v || factory, url = 'http://' + eff + '.local/';
      closeModal();
      if (eff === cur) return;
      send('OJ_SET_NAME', { name: v });
      confirmBox(t('name_done', eff), t('name_text', url), t('name_open'), false).then(function (ok) { if (ok) location.href = url; });
    }
    openModal({
      autofocus: 'devname',
      render: function () {
        return [h('h3', null, t('name_title')),
          field(t('device_name'), { 'data-k': 'devname', maxlength: '40', placeholder: factory, value: name, autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false',
              oninput: function (e) { name = e.target.value; if (bad) { bad = false; renderModal(); } },
              onkeydown: function (e) { if (e.key === 'Enter') save(); } }),
          h('p', { class: 'small ' + (bad ? 'accent-text' : 'muted') }, bad ? t('name_invalid') : t('name_help', factory)),
          modalFoot(t('save'), save, { k: 'namesave' })];
      }
    });
  }
  function wifiPage() {
    var w = S.wifi, d = S.device, n = S.net, dbm = Number(w.signal);
    var has = w.signal !== undefined && w.signal !== null && !isNaN(dbm);
    var q = !has ? null : dbm >= -65 ? 'good' : dbm >= -75 ? 'fair' : 'weak';
    var drops = Number(n.drops) || 0, bars = h('span', { class: 'bars' });
    for (var i = 1; i <= 4; i++) bars.appendChild(h('i', { class: has && i <= (dbm >= -60 ? 4 : dbm >= -67 ? 3 : dbm >= -75 ? 2 : 1) ? 'on ' + q : null, style: 'height:' + (3 + i * 2.6) + 'px' }));
    return [h('div', { 'data-k': 'wifirow' }, sGroup(null, [
        sRow({ label: t('s_wifi_net'), value: w.ssid || '—' }),
        has ? sRow({ label: t('s_wifi_signal'), right: h('span', { class: 'val wifi-' + q, 'data-k': 'wifiq' }, bars, t('wifi_' + q) + ' · ' + dbm + ' dBm') }) : null,
        sRow({ label: t('s_wifi_drops'), value: String(drops) }),
        sRow({ label: t('ip'), value: d.ip || location.hostname }),
        n.name ? sRow({ label: t('s_wifi_page'), value: String(n.name) }) : null
      ], q === 'weak' ? t('wifi_advice') : null)),
      sGroup(t('s_wifi_change'), [h('a', { class: 'srow noico', href: WIFI_PAGE, target: '_blank', rel: 'noopener' },
        h('span', { class: 'lbl' }, h('span', { class: 'l1' }, 'Bluetooth')), h('span', { class: 'chev' }, icon('chev')))], wifiBluetoothLine())];
  }
  // The way back when the Jooki loses its network (docs/wifi.html, over Bluetooth): said here, while
  // the page can still be read, with the name the Jooki shows in a Bluetooth list (JOOKI2_ + its id).
  var WIFI_PAGE = 'https://guillain-rdcde.github.io/OpenJooki/wifi.html';
  function wifiBluetoothLine() {
    var id = String((S.device && S.device.id) || '');
    if (!id) return null;
    var bt = 'JOOKI2_' + id.replace(/^jooki2[-_]/i, '').toUpperCase();
    return h('span', { 'data-k': 'wifibt' }, t('wifi_bt'),
      h('a', { href: WIFI_PAGE, target: '_blank', rel: 'noopener' }, 'guillain-rdcde.github.io/OpenJooki/wifi'), ' ', t('wifi_bt_name', bt));
  }
  function setLang(l) { lang = l; lsSet('oj.lang', l); document.documentElement.lang = l; IDX = null; render(); }

  /* ------------------------------------------------------------------ bedtime */
  function sleepInfo() { var s = S.bedtime.sleep; return s && typeof s === 'object' && s.mode ? s : null; }
  function sleepTrackLabel() { return t(S.audio.nowPlaying.audiobook ? 'sleep_track' : 'sleep_song'); }
  function sleepLeft() {
    var s = sleepInfo();
    if (!s || s.remaining === undefined || s.remaining === null) return null;
    return Math.max(0, Number(s.remaining) - (Date.now() - sleepStamp) / 1000);
  }
  function sleepText() {
    var s = sleepInfo();
    if (!s) return t('sleep_timer');
    return (s.mode === 'track' ? t('sleep_at_end') : t('sleep_left', fmtTime(sleepLeft()))) + (s.auto ? ' · ' + t('sleep_auto') : '');
  }
  function sleepShort() { var s = sleepInfo(); return !s ? '' : s.mode === 'track' ? sleepTrackLabel() : fmtTime(sleepLeft()); }
  function hm(m) { m = Number(m) || 0; var hh = Math.floor(m / 60) % 24, mm = m % 60; return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
  // the Jooki keeps UTC: tell it the family's time zone (Europe: summer time rule handled on the Jooki)
  function browserClock() {
    var y = new Date().getFullYear();
    var jan = new Date(y, 0, 1).getTimezoneOffset(), jul = new Date(y, 6, 1).getTimezoneOffset();
    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (jan !== jul && /^Europe\//.test(zone)) return { tzbase: -Math.max(jan, jul), tzdst: 'EU' };
    return { tzbase: -new Date().getTimezoneOffset(), tzdst: 'none' };
  }
  var clockSynced = false;
  function syncClock() {
    var c = S.bedtime.cfg;
    if (clockSynced || c.tzbase === undefined || !online) return;
    clockSynced = true;
    var b = browserClock();
    if (b.tzbase !== c.tzbase || b.tzdst !== c.tzdst) send('OJ_BEDTIME_SET', b);
  }
  function setBedtime(p) { var b = browserClock(); p.tzbase = b.tzbase; p.tzdst = b.tzdst; send('OJ_BEDTIME_SET', p); }
  function sleepPanel() {
    var s = sleepInfo();
    return h('div', { class: 'sleep' },
      h('div', { class: 'row small muted sleephead' }, icon('moon'), h('span', { 'data-sleep': '1' }, sleepText())),
      h('div', { class: 'chips' },
        [10, 20, 30, 45, 60].map(function (m) {
          return h('button', { class: 'toggle', 'data-sleep-min': String(m), onclick: function () { send('OJ_SLEEP', { minutes: m }); } }, t('sleep_min', m));
        }),
        h('button', { class: 'toggle' + (s && s.mode === 'track' ? ' on' : ''), 'data-sleep-min': 'track', onclick: function () { send('OJ_SLEEP', { mode: 'track' }); } }, sleepTrackLabel()),
        s ? h('button', { class: 'toggle', 'data-k': 'sleepoff', 'aria-label': t('sleep_cancel'), onclick: function () { send('OJ_SLEEP', { cancel: true }); } }, icon('x'), t('sleep_off')) : null));
  }
  var nightVolDrag = null;
  function nightPage() {
    var c = S.bedtime.cfg, cfg = S.audio.config;
    if (c.start === undefined) return null; // firmware without bedtime
    var mv = nightVolDrag !== null ? nightVolDrag : Number(c.maxvol) || 100;
    var timers = [0, 10, 15, 20, 30, 45, 60];
    if (timers.indexOf(Number(c.timer)) < 0) { timers.push(Number(c.timer)); timers.sort(function (a, b) { return a - b; }); }
    function volLabel(v) { return v >= 100 ? t('night_nolimit') : v + ' %'; }
    var out = [sGroup(null, [sRow({ icon: 'moon', label: t('night_mode'), sw: true, on: c.enabled, k: 'nighton',
      onchange: function (e) { setBedtime({ enabled: e.target.checked }); } })], t('night_help'), 'bedcard')];
    if (!c.enabled) return out;
    out.push(sGroup(t('s_night_hours'), [
      sRow({ k: 'nightstatus', label: S.bedtime.night ? h('b', { class: 'accent-text' }, t('night_now')) : h('span', { class: 'muted' }, t('night_next', hm(c.start))) }),
      h('div', { class: 'timepair' },
        field(t('night_from'), { type: 'time', value: hm(c.start), 'data-k': 'nightstart',
          onchange: function (e) { if (e.target.value) setBedtime({ start: e.target.value }); } }),
        field(t('night_to'), { type: 'time', value: hm(c.stop), 'data-k': 'nightstop',
          onchange: function (e) { if (e.target.value) setBedtime({ stop: e.target.value }); } }))
    ], t('night_clock')));
    out.push(sGroup(t('s_night_during'), [
      sRow({ tag: 'label', label: t('night_timer'),
        right: h('select', { class: 'input mini', 'data-k': 'nighttimer', onchange: function (e) { e.target.blur(); setBedtime({ timer: Number(e.target.value) }); } },
          timers.map(function (m) { return h('option', { value: String(m), selected: Number(c.timer) === m ? 'selected' : null }, m ? t('sleep_min', m) : t('night_timer_none')); })) }),
      h('div', { class: 'srow noico col' }, h('span', { class: 'row', style: 'width:100%' }, h('span', { class: 'l1 grow' }, t('night_maxvol')),
          h('span', { class: 'val', 'data-nightvol': '1' }, volLabel(mv))),
        h('input', { class: 'range', type: 'range', min: '10', max: '100', step: '5', value: String(mv), 'data-k': 'nightvol', 'aria-label': t('night_maxvol'),
          oninput: function (e) { nightVolDrag = Number(e.target.value); var l = document.querySelector('[data-nightvol]'); if (l) l.textContent = volLabel(nightVolDrag); },
          onchange: function (e) { nightVolDrag = null; setBedtime({ maxvol: Number(e.target.value) }); } }), volumeTestControl('night', false)),
      typeof c.lights_off === 'boolean' ? sRow({ label: t('night_lights_off'), sub: t('night_lights_off_help'), sw: true,
        on: c.lights_off, k: 'nightlightsoff', onchange: function (e) { setBedtime({ lights_off: e.target.checked }); } }) : null,
      sRow({ label: t('night_dim'), sub: t('night_dim_help'), sw: true, on: c.dim, k: 'nightdim',
        disabled: c.lights_off || cfg.lights_off, onchange: function (e) { setBedtime({ dim: e.target.checked }); } })
    ]));
    return out;
  }
  /* sort a playlist by one criterion; web radios keep their relative order at the end */
  var SORT_KEYS = ['name', 'title', 'artist', 'album', 'duration'];
  function fileName(tr) {
    var f = tr.userFilename || String(tr.filename || '').split('/').pop();
    return cleanTitle(f || tr.title || '');
  }
  function sortedTracks(list, by, desc) {
    var c = collator();
    function txt(id, k) {
      var tr = S.db.tracks[id] || {};
      if (k === 'name') return fileName(tr);
      if (k === 'title') return trackTitle(id);
      var v = tr[k]; return v && v !== 'unknown' ? String(v) : '';
    }
    function cmp(a, b) {
      var r;
      if (by === 'duration') r = (Number((S.db.tracks[a] || {}).duration) || 0) - (Number((S.db.tracks[b] || {}).duration) || 0);
      else r = c.compare(txt(a, by), txt(b, by));
      if (r === 0 && by !== 'title') r = c.compare(trackTitle(a), trackTitle(b));
      return r || (a < b ? -1 : a > b ? 1 : 0);
    }
    var files = list.filter(function (x) { return !(S.db.tracks[x] || {}).isUrl; }).sort(cmp);
    if (desc) files.reverse();
    return files.concat(list.filter(function (x) { return (S.db.tracks[x] || {}).isUrl; }));
  }
  function sortModal(p) {
    var by = 'name', desc = false;
    var cur = arr(p.tracks);
    function result() { return sortedTracks(cur, by, desc); }
    function apply() {
      var nt = result();
      closeModal();
      if (nt.join('|') === cur.join('|')) { toast(t('sort_same')); return; }
      optimisticTracks(p.id, nt);
      send('PLAYLIST_UPDATE', { playlist: { id: p.id, tracks: nt } });
      toast(t('sorted'));
    }
    openModal({
      autofocus: 'sortok',
      render: function () {
        var nt = result(), same = nt.join('|') === cur.join('|');
        var shown = nt.slice(0, 8);
        return [h('h3', null, t('sort_title')),
          h('div', { class: 'sortopts', role: 'group', 'aria-label': t('sort_title') }, SORT_KEYS.map(function (k) {
            var on = by === k;
            return h('button', { class: 'btn' + (on ? ' on' : ''), 'data-k': 'sortby-' + k, 'aria-pressed': String(on), onclick: function () {
              if (on) desc = !desc; else { by = k; desc = false; }
              renderModal();
            } }, h('span', { class: 'grow' }, t('sort_by_' + k)), h('span', { 'aria-hidden': 'true' }, on ? (desc ? '↓' : '↑') : ''));
          })),
          h('p', { class: 'small muted' }, t('sort_again')),
          h('div', { class: 'small muted', style: 'margin-top:10px' }, t('sort_preview')),
          h('ol', { class: 'sortpreview' }, shown.map(function (id) { var tr = S.db.tracks[id] || {}; return h('li', { class: 'ellipsis' }, (by === 'name' ? fileName(tr) : trackTitle(id)) + (by === 'duration' && tr.duration ? ' · ' + fmtTime(tr.duration) : '')); }),
            nt.length > shown.length ? h('li', { class: 'muted' }, '… +' + (nt.length - shown.length)) : null),
          modalFoot(same ? t('sort_same') : t('sort_apply'), apply, { k: 'sortok', disabled: same ? 'disabled' : null })];
      }
    });
  }

  /* ------------------------------------------------------------------ player */
  function isPlaying() { return S.audio.playback.state === 'PLAYING' || S.audio.playback.state === 'STARTING'; }
  // Spotify started from the phone has no playlist of ours, and its title may arrive a moment later
  function isSpotify() { var np = S.audio.nowPlaying; return !!(np && (np.service === 'SPOTIFY' || np.service === 'DEEZER')); }
  // a song of ours, Spotify, or a song sent by an app over the network (UPnP, #29)
  function hasNow() { var np = S.audio.nowPlaying; return !!(np && ((np.playlistId && np.uri) || isSpotify() || (np.service === 'UPNP' && np.uri))); }
  function nowTitle() {
    var np = S.audio.nowPlaying;
    if (isSpotify()) return cleanTitle(np.track) || (np.service === 'DEEZER' ? 'Deezer' : 'Spotify');
    return cleanTitle(np.track || trackTitle(np.trackId));
  }
  // under the title: for Spotify "artist / album" (the album, else what it plays from), else our playlist's name
  function nowSource(pl) {
    var np = S.audio.nowPlaying;
    if (isSpotify()) return [np.artist, np.album || np.source].filter(function (x) { return x && x !== 'unknown'; }).join(' / ');
    return np.source || (pl && pl.title) || '';
  }
  function curPos() {
    var pb = S.audio.playback;
    var p = Number(pb.position_ms) || 0;
    if (pb.state === 'PLAYING') p += Date.now() - posStamp;
    var d = Number(S.audio.nowPlaying.duration_ms) || 0;
    return d ? Math.min(p, d) : p;
  }
  // The cover of what plays. Spotify's daemon gives "spotify:image:<id>" or an address on Spotify's
  // image servers: the phone loads it from there (the page's CSP allows *.scdn.co and
  // *.spotifycdn.com), never through the Jooki. Local music keeps its /artwork/ file.
  function coverSrc(u) {
    u = String(u || '');
    var m = /^spotify:image:([0-9a-f]{16,64})$/i.exec(u);
    return m ? 'https://i.scdn.co/image/' + m[1] : u;
  }
  function playerBar() {
    var np = S.audio.nowPlaying;
    var pl = pls()[np.playlistId];
    var now = hasNow(), plStar = pl ? starOfPlaylist(Object.assign({ id: np.playlistId }, pl)) : null;
    var cover = h('div', { class: 'cover' });
    var fallback = function () { return now && plStar ? tokVisual(plStar, 'sm') : icon('note'); };
    if (now && np.image) {
      var ci = h('img', { src: coverSrc(np.image), alt: '' });
      ci.onerror = function () { ci.replaceWith(fallback()); };
      cover.appendChild(ci);
    } else cover.appendChild(fallback());
    var d = Number(np.duration_ms) || 0;
    return h('div', { class: 'player' + (now ? '' : ' idle'), 'data-k': 'player' },
      h('div', { class: 'prog' }, h('i', { 'data-prog': '1', style: 'width:' + (d ? Math.round(curPos() / d * 100) : 0) + '%' })),
      cover,
      h('div', { class: 'info', role: 'button', tabindex: '0', 'aria-label': t('open_player'), onclick: function () { if (now) nowPlayingModal(); },
        onkeydown: function (e) { if (e.key === 'Enter' && now) nowPlayingModal(); } },
        h('div', { class: 't ellipsis' }, now ? nowTitle() : t('nothing_playing')),
        h('div', { class: 's ellipsis' }, sleepInfo() ? h('span', { class: 'sleepmini' }, icon('moon'), h('span', { 'data-sleep-short': '1' }, sleepShort())) : null,
          now ? nowSource(pl) : t('nothing_hint'))),
      now ? h('button', { class: 'icon-btn', 'aria-label': t('prev'), onclick: function () { send('DO_PREV', {}); } }, icon('prev')) : null,
      now ? h('button', { class: 'icon-btn accent', 'aria-label': isPlaying() ? t('pause') : t('play'), 'data-k': 'pp',
        onclick: function () { send(isPlaying() ? 'DO_PAUSE' : 'DO_PLAY', {}); } }, icon(isPlaying() ? 'pause' : 'play')) : null,
      now ? h('button', { class: 'icon-btn', 'aria-label': t('next'), onclick: function () { send('DO_NEXT', {}); } }, icon('next')) : null);
  }
  var seeking = false, volDrag = null;
  function nowPlayingModal() {
    openModal({
      live: true,
      sig: function () {
        var np = S.audio.nowPlaying, c = S.audio.config, pl0 = pls()[np.playlistId];
        var sl = sleepInfo() || {};
        return [np.playlistId, np.trackId, np.trackIndex, np.service, np.track, np.image, np.audiobook, S.audio.playback.state, c.volume, c.shuffle_mode, c.repeat_mode, np.duration_ms, pl0 && pl0.shuffle_mode, pl0 && pl0.repeat_mode, sl.mode, sl.total, sl.auto].join('|');
      },
      render: function () {
        var np = S.audio.nowPlaying, pl = pls()[np.playlistId];
        var cfg = S.audio.config;
        var d = Number(np.duration_ms) || 0;
        var stream = np.service === 'STREAM';
        // an audiobook is never shuffled nor repeated (queue.lua): ±15 s instead of the two toggles, as the original page did
        var book = !!(pl && pl.audiobook) && !stream;
        // a playlist of ours: its own shuffle / repeat (#22), and the toggles change that playlist's;
        // Spotify (from the phone or a playlist) keeps the Jooki-wide ones, which go to the Spotify app
        var own = !!(pl && np.playlistId && !isSpotify());
        var md = own ? plModes(pl) : { shuffle: !!cfg.shuffle_mode, rep: Number(cfg.repeat_mode) || 0 };
        var rep = md.rep;
        function setMode(k, v) { if (own) { var o = { id: np.playlistId }; o[k] = v; send('PLAYLIST_UPDATE', { playlist: o }); } else { var c2 = {}; c2[k] = v; send('SET_CFG', c2); } }
        var art = h('div', { class: 'art' });
        if (np.image) {
          var ai = h('img', { src: coverSrc(np.image), alt: '' });
          ai.onerror = function () { ai.replaceWith(tokVisual(pl ? starOfPlaylist(Object.assign({ id: S.audio.nowPlaying.playlistId }, pl)) : null, '')); };
          art.appendChild(ai);
        } else art.appendChild(tokVisual(pl ? starOfPlaylist(Object.assign({ id: S.audio.nowPlaying.playlistId }, pl)) : null, ''));
        var vol = volDrag !== null ? volDrag : Number(cfg.volume) || 0;
        return h('div', { class: 'np' }, art,
          h('div', { class: 't' }, nowTitle() || '—'),
          h('div', { class: 'muted' }, isSpotify() ? nowSource(pl) : [np.artist && np.artist !== 'unknown' ? np.artist : null, np.source || (pl && pl.title)].filter(Boolean).join(' · ')),
          stream ? h('div', { class: 'badge accent', style: 'margin-top:12px' }, t('live')) : [
            h('input', { class: 'range', type: 'range', min: '0', max: String(d || 1), value: String(Math.round(curPos())), 'aria-label': 'position', 'data-k': 'seek', 'data-seek': '1',
              oninput: function () { seeking = true; }, onchange: function (e) { seeking = false; send('SEEK', { position_ms: Math.max(1, Number(e.target.value)) }); } }),
            h('div', { class: 'times' }, h('span', { 'data-cur': '1' }, fmtTime(curPos() / 1000)), h('span', null, fmtTime(d / 1000)))],
          h('div', { class: 'controls' },
            book ? h('button', { class: 'icon-btn skipsec', 'aria-label': t('back15'), title: t('back15'), 'data-k': 'back15', onclick: function () { send('SKIP_SEC', { delta_s: -15 }); } }, '−15') : null,
            h('button', { class: 'icon-btn', 'aria-label': t('prev'), onclick: function () { send('DO_PREV', {}); } }, icon('prev')),
            h('button', { class: 'icon-btn accent', 'aria-label': isPlaying() ? t('pause') : t('play'), 'data-k': 'nppp', onclick: function () { send(isPlaying() ? 'DO_PAUSE' : 'DO_PLAY', {}); } }, icon(isPlaying() ? 'pause' : 'play')),
            h('button', { class: 'icon-btn', 'aria-label': t('next'), onclick: function () { send('DO_NEXT', {}); } }, icon('next')),
            book ? h('button', { class: 'icon-btn skipsec', 'aria-label': t('fwd15'), title: t('fwd15'), 'data-k': 'fwd15', onclick: function () { send('SKIP_SEC', { delta_s: 15 }); } }, '+15') : null),
          h('div', { class: 'vol' }, icon('vol'), h('input', { class: 'range', type: 'range', min: '0', max: '100', step: '5', value: String(vol), 'aria-label': t('volume'), 'data-k': 'vol',
            oninput: function (e) { volDrag = Number(e.target.value); }, onchange: function (e) { volDrag = null; send('SET_VOL', { vol: Number(e.target.value) }); } })),
          // shuffle and repeat do nothing for an audiobook or a radio: not shown then. Repeat goes off -> all -> this one
          book || stream ? null : h('div', { class: 'toggles' },
            h('button', { class: 'toggle' + (md.shuffle ? ' on' : ''), 'aria-pressed': String(md.shuffle), 'data-k': 'npshuffle', onclick: function () { setMode('shuffle_mode', !md.shuffle); } }, icon('shuffle'), t('shuffle')),
            h('button', { class: 'toggle' + (rep ? ' on' : ''), 'aria-pressed': String(rep > 0), 'data-k': 'nprepeat', 'data-mode': String(rep), onclick: function () { setMode('repeat_mode', (rep + 1) % 3); } }, icon('repeat'), rep === 2 ? t('repeat_one') : t('repeat'))),
          // Spotify started from the phone: offer to keep it as a playlist
          np.service === 'SPOTIFY' && !np.playlistId ? h('div', { class: 'actions', style: 'justify-content:center;margin-top:12px' },
            h('button', { class: 'btn primary', 'data-k': 'spsave', onclick: spotifySaveModal }, icon('plus'), t('sp_save'))) : null,
          S.bedtime.cfg.start !== undefined ? sleepPanel() : null,
          h('div', { class: 'foot' }, h('button', { class: 'btn block', onclick: closeModal }, t('close'))));
      }
    });
  }
  setInterval(function () {
    if (document.hidden) return;   // nobody looks: the next tick catches up (times are computed, not counted)
    if (sleepInfo()) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-sleep]'), function (el) { el.textContent = sleepText(); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-sleep-short]'), function (el) { el.textContent = sleepShort(); });
    }
    if (!hasNow() || S.audio.playback.state !== 'PLAYING') return;
    var d = Number(S.audio.nowPlaying.duration_ms) || 0;
    var p = curPos();
    var bar = document.querySelector('[data-prog]');
    if (bar && d) bar.style.width = Math.round(p / d * 100) + '%';
    if (!seeking) {
      var r = document.querySelector('[data-seek]'); if (r) r.value = String(Math.round(p));
      var c = document.querySelector('[data-cur]'); if (c) c.textContent = fmtTime(p / 1000);
    }
  }, 500);

  /* ------------------------------------------------------------------ render */
  var root, rq = false, rendering = false, pendingRender = false;
  document.addEventListener('focusout', function (e) { if (pendingRender && e.target && e.target.tagName === 'SELECT') setTimeout(render, 0); });
  document.addEventListener('change', function (e) { if (pendingRender && e.target && e.target.tagName === 'SELECT') setTimeout(render, 0); });
  function scheduleRender() { if (rq) return; rq = true; requestAnimationFrame(function () { rq = false; render(); }); }
  function navLink(hash, name, ic, label) {
    var r = route().name;
    var active = r === name || (name === 'playlists' && r === 'p');
    return h('a', { href: hash, class: active ? 'active' : '', 'aria-current': active ? 'page' : null }, icon(ic), h('span', null, label));
  }
  function render() {
    if (!root) return;
    watchUpdateReconnect();
    if (ui.dragging || nightVolDrag !== null) return;
    var ae = document.activeElement;
    if (ae && ae.tagName === 'SELECT' && root.contains(ae)) { pendingRender = true; return; }
    pendingRender = false;
    var keep = captureFocus(root);
    var r = route();
    if (r.name !== 'settings' || !SUBS[r.arg]) shownSub = null;
    var title, body, back = null;
    // an airplane mode asked from this browser: the Jooki is away on purpose (and if it is still
    // here half a minute later, the request did not go through: forget it)
    if (online && gotState && airplane && Date.now() - airplane.sent > 30000) setAirplane(null);
    var air = !online ? airplaneNow() : null;
    if (!gotState) {
      body = h('div', { class: 'connect-screen' }, h('div', { class: 'spinner' }),
        h('div', null, air ? t('air_title') : online || !everOnline ? t('connecting') : t('offline')),
        air ? h('p', { class: 'small muted' }, t('air_offline', airplaneWhen(air))) : !online && retryDelay > 1600 ? h('p', { class: 'small muted' }, t('offline_long')) : null,
        !online && retryDelay > 1600 ? h('button', { class: 'btn', onclick: function () { retryDelay = 1000; connect(); } }, t('retry')) : null);
      title = t('my_jooki');
    } else if (r.name === 'p') {
      var p = pls()[r.arg];
      title = p ? (p.title || '—') : t('playlists');
      back = '#/';
      body = viewPlaylist(r.arg);
    } else if (r.name === 'tokens' && r.arg === 'labels') { title = t('labels_t'); back = '#/tokens'; body = viewLabels(); }
    else if (r.name === 'tokens') { title = t('tokens'); body = viewTokens(); }
    else if (r.name === 'library') { title = t('library'); body = viewLibrary(r.arg); }
    else if (r.name === 'settings') {
      var sub = r.arg && SUBS[r.arg] ? r.arg : null;
      title = sub ? t(SUBS[sub].title) : t('settings');
      if (sub) back = '#/settings' + (SUBS[sub].up ? '/' + SUBS[sub].up : '');
      body = sub ? settingsPage(sub) : viewSettings();
    }
    else { title = t('playlists'); body = viewPlaylists(); }
    document.title = gotState ? title + ' — OpenJooki' : 'OpenJooki';
    var conn = h('div', { class: 'conn ' + (online ? 'on' : 'off'), role: 'status', 'aria-live': 'polite' }, h('i'), online ? t('connected') : t('offline'));
    var shell = h('div', { class: 'shell' },
      h('header', { class: 'topbar' },
        back ? h('a', { class: 'icon-btn', href: back, 'aria-label': t('back'), 'data-k': 'back', onclick: function (e) { if (goBack()) e.preventDefault(); } }, icon('back')) : h('div', { class: 'brand' }, h('div', { class: 'dot' }, 'J')),
        h('div', { class: 'titles' },
          h('a', { class: 'wordmark', href: '#/', 'aria-label': 'OpenJooki' }, 'Open', h('span', null, 'Jooki')),
          h('h1', null, title)), conn),
      !online && gotState ? h('div', { class: 'banner' + (air ? '' : ' danger'), style: 'margin:12px 16px 0' }, air ? t('air_offline', airplaneWhen(air)) : t('offline_long')) : null,
      h('main', { id: 'main' }, body),
      h('nav', { class: 'nav', 'aria-label': 'Navigation' },
        h('a', { class: 'nav-brand', href: '#/', 'aria-hidden': 'true', tabindex: '-1' }, h('span', { class: 'dot' }, 'J'), h('span', null, 'Open', h('b', null, 'Jooki'))),
        navLink('#/', 'playlists', 'list', t('playlists')),
        navLink('#/tokens', 'tokens', 'token', t('tokens')),
        navLink('#/library', 'library', 'lib', t('library')),
        navLink('#/settings', 'settings', 'gear', t('settings'))),
      gotState ? playerBar() : null);
    rendering = true;
    try {
      root.innerHTML = '';
      root.appendChild(shell);
      restoreFocus(root, keep);
    } finally { rendering = false; }
    if (modal && modal.live && volDrag === null && !seeking) {
      var sig = modal.sig ? modal.sig() : '';
      if (sig !== modal.lastSig) { modal.lastSig = sig; renderModal(); }
    }
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    document.documentElement.lang = lang;
    root = document.getElementById('app');
    toastBox = h('div', { class: 'toasts', 'aria-live': 'polite' });
    modalRoot = h('div');
    document.body.appendChild(toastBox);
    document.body.appendChild(modalRoot);
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
    }
    render();
    loadAuth(connect);
  }
  window.OJ = { state: S, send: send, version: VERSION };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
