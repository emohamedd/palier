"""Demo manuals for a fictional screw compressor and pallet wrapper. Original text."""

CV_FR = {
    "model": "CV-30", "lang": "fr", "revision": "B", "date": "2025-11",
    "title": "Compresseur à vis CV-30", "subtitle": "Notice d'instructions originale",
    "sections": [
        ("1", "Sécurité", [
            ("p", "Cette notice s'adresse au personnel formé aux équipements sous pression. La conserver pendant toute la durée de vie de la machine."),
            ("danger", "Air et huile sous pression. Ne jamais ouvrir un circuit avant d'avoir vérifié que le manomètre indique 0 bar."),
        ]),
        ("1.1", "Consigner et dépressuriser", [
            ("p", "Cette procédure est obligatoire avant toute ouverture de la machine."),
            ("steps", [
                "Arrêter le compresseur avec la touche STOP et attendre la fin de la temporisation.",
                "Ouvrir le sectionneur Q1 et le verrouiller avec un cadenas personnel.",
                "Fermer la vanne de sortie V1 vers le réseau d'air.",
                "Ouvrir lentement la vanne de purge V2 et attendre que le manomètre indique 0 bar.",
                "Vérifier l'absence de tension dans l'armoire avec un vérificateur homologué.",
            ]),
        ]),
        ("2", "Caractéristiques techniques", [
            ("table", ["Caractéristique", "Valeur"], [
                ["Puissance moteur", "30 kW, 400 V triphasé, 50 Hz"],
                ["Pression maximale de service", "10 bar"],
                ["Débit d'air à 7,5 bar", "5,1 m³/min"],
                ["Contenance en huile", "14 litres"],
                ["Type d'huile", "Huile synthétique pour compresseur ISO VG 46"],
                ["Température normale de l'huile", "75 à 90 °C"],
                ["Niveau sonore", "69 dB(A)"],
            ]),
        ]),
        ("3", "Codes de défaut", [
            ("table", ["Code", "Signification", "Cause probable", "Action"], [
                ["A03", "Température d'huile trop élevée", "Radiateur encrassé ou niveau d'huile bas", "Nettoyer le radiateur, voir 4.2, et contrôler le niveau d'huile"],
                ["A07", "Pression différentielle du filtre à huile", "Filtre à huile colmaté", "Remplacer l'huile et le filtre, voir 4.1"],
                ["A11", "Pression différentielle du séparateur", "Cartouche séparatrice saturée", "Remplacer la cartouche séparatrice, voir 4.3"],
                ["A15", "Purge des condensats bloquée", "Purgeur automatique encrassé", "Nettoyer le purgeur, voir 4.4"],
                ["A22", "Mauvais sens de rotation", "Phases inversées après un raccordement", "Faire inverser deux phases par un électricien habilité"],
            ]),
        ]),
        ("4", "Interventions", [("fig", "oil", "Figure 1. Circuit d'huile et de refroidissement")]),
        ("4.1", "Remplacer l'huile et le filtre à huile", [
            ("p", "Durée : environ 60 minutes. Intervalle : toutes les 4 000 heures ou une fois par an. Outillage : clé à filtre, bac de 20 litres."),
            ("danger", "Consigner et dépressuriser la machine avant d'ouvrir le circuit, voir 1.1."),
            ("steps", [
                "Placer le bac sous le bouchon de vidange et dévisser le bouchon lorsque l'huile est tiède.",
                "Laisser couler complètement, puis revisser le bouchon avec un joint neuf au couple de 40 Nm.",
                "Dévisser le filtre à huile avec la clé à filtre.",
                "Huiler légèrement le joint du filtre neuf et le visser à la main, puis serrer de trois quarts de tour.",
                "Remplir avec 14 litres d'huile synthétique ISO VG 46 jusqu'au repère MAX.",
                "Remettre en service, laisser tourner 5 minutes, arrêter et contrôler à nouveau le niveau.",
                "Remettre à zéro le compteur d'entretien H1 dans le menu Service.",
            ]),
            ("notice", "L'huile usagée est un déchet dangereux. La remettre à un collecteur agréé."),
        ]),
        ("4.2", "Nettoyer le radiateur", [
            ("p", "Durée : environ 30 minutes. Outillage : soufflette, aspirateur industriel, lunettes de protection."),
            ("danger", "Consigner et dépressuriser la machine avant d'ouvrir le circuit, voir 1.1."),
            ("steps", [
                "Déposer le panneau latéral gauche en dévissant les six vis quart de tour.",
                "Aspirer la poussière côté entrée d'air.",
                "Souffler le radiateur de l'intérieur vers l'extérieur à 2 bar au maximum.",
                "Contrôler que les ailettes ne sont ni pliées ni grasses.",
                "Remonter le panneau, remettre en service et vérifier que l'huile reste entre 75 et 90 °C.",
            ]),
        ]),
        ("4.3", "Remplacer la cartouche séparatrice", [
            ("p", "Durée : environ 75 minutes. Intervalle : toutes les 8 000 heures."),
            ("danger", "Consigner et dépressuriser la machine avant d'ouvrir le circuit, voir 1.1."),
            ("steps", [
                "Débrancher la conduite de retour d'huile sur le couvercle du séparateur.",
                "Retirer les huit vis M10 du couvercle et le soulever.",
                "Sortir la cartouche usagée et nettoyer les portées de joint.",
                "Placer la cartouche neuve avec ses deux joints. Ne pas retirer les agrafes métalliques, elles assurent la mise à la terre.",
                "Remonter le couvercle et serrer les vis en croix au couple de 50 Nm.",
                "Rebrancher la conduite de retour et contrôler l'absence de fuite après 10 minutes de marche.",
            ]),
        ]),
        ("4.4", "Nettoyer le purgeur de condensats", [
            ("p", "Durée : environ 20 minutes."),
            ("danger", "Consigner et dépressuriser la machine avant d'ouvrir le circuit, voir 1.1."),
            ("steps", [
                "Fermer la vanne d'isolement du purgeur.",
                "Dévisser le bol du purgeur à la main et vider les condensats dans un récipient adapté.",
                "Nettoyer le tamis et le flotteur à l'eau tiède, sans solvant.",
                "Remonter le bol, ouvrir la vanne d'isolement et appuyer sur TEST pour vérifier la purge.",
            ]),
        ]),
        ("5", "Entretien périodique", [
            ("table", ["Fréquence", "Opération", "Critère"], [
                ["Chaque jour", "Contrôle du niveau d'huile", "Entre les repères MIN et MAX"],
                ["Chaque semaine", "Test de la purge des condensats", "Évacuation visible"],
                ["Toutes les 2 000 heures", "Remplacement du filtre à air", "Pièce OS-30210"],
                ["Toutes les 4 000 heures", "Remplacement de l'huile et du filtre à huile", "14 litres, pièce OS-30220"],
                ["Toutes les 8 000 heures", "Remplacement de la cartouche séparatrice", "Pièce OS-30230"],
            ]),
        ]),
    ],
}

CV_EN = {
    "model": "CV-30", "lang": "en", "revision": "B", "date": "2025-11",
    "title": "CV-30 screw compressor", "subtitle": "Translation of the original instructions",
    "sections": [
        ("1", "Safety", [
            ("p", "These instructions are intended for staff trained on pressure equipment. Keep them for the whole life of the machine."),
            ("danger", "Air and oil under pressure. Never open a circuit before checking that the gauge reads 0 bar."),
        ]),
        ("1.1", "Lock out and depressurise", [
            ("p", "This procedure is mandatory before opening the machine."),
            ("steps", [
                "Stop the compressor with the STOP key and wait for the run-on time to end.",
                "Open isolator Q1 and lock it with a personal padlock.",
                "Close outlet valve V1 to the air network.",
                "Slowly open drain valve V2 and wait until the gauge reads 0 bar.",
                "Check that there is no voltage in the cabinet with an approved voltage tester.",
            ]),
        ]),
        ("2", "Technical data", [
            ("table", ["Characteristic", "Value"], [
                ["Motor power", "30 kW, 400 V three-phase, 50 Hz"],
                ["Maximum working pressure", "10 bar"],
                ["Air flow at 7.5 bar", "5.1 m³/min"],
                ["Oil capacity", "14 litres"],
                ["Oil type", "Synthetic compressor oil ISO VG 46"],
                ["Normal oil temperature", "75 to 90 °C"],
                ["Noise level", "69 dB(A)"],
            ]),
        ]),
        ("3", "Fault codes", [
            ("table", ["Code", "Meaning", "Probable cause", "Action"], [
                ["A03", "Oil temperature too high", "Dirty cooler or low oil level", "Clean the cooler, see 4.2, and check the oil level"],
                ["A07", "Oil filter differential pressure", "Oil filter clogged", "Replace the oil and the filter, see 4.1"],
                ["A11", "Separator differential pressure", "Separator cartridge saturated", "Replace the separator cartridge, see 4.3"],
                ["A15", "Condensate drain blocked", "Automatic drain dirty", "Clean the drain, see 4.4"],
                ["A22", "Wrong direction of rotation", "Phases reversed after a connection", "Have a qualified electrician swap two phases"],
            ]),
        ]),
        ("4", "Repairs", [("fig", "oil", "Figure 1. Oil and cooling circuit")]),
        ("4.1", "Replace the oil and the oil filter", [
            ("p", "Time: about 60 minutes. Interval: every 4,000 hours or once a year. Tools: filter wrench, 20 litre tray."),
            ("danger", "Lock out and depressurise the machine before opening the circuit, see 1.1."),
            ("steps", [
                "Place the tray under the drain plug and unscrew the plug while the oil is lukewarm.",
                "Let the oil drain completely, then refit the plug with a new seal and tighten to 40 Nm.",
                "Unscrew the oil filter with the filter wrench.",
                "Lightly oil the seal of the new filter, screw it on by hand, then tighten by three quarters of a turn.",
                "Fill with 14 litres of synthetic ISO VG 46 oil up to the MAX mark.",
                "Put back into service, run for 5 minutes, stop and check the level again.",
                "Reset maintenance counter H1 in the Service menu.",
            ]),
            ("notice", "Used oil is hazardous waste. Hand it over to an approved collector."),
        ]),
        ("4.2", "Clean the cooler", [
            ("p", "Time: about 30 minutes. Tools: air gun, industrial vacuum cleaner, safety goggles."),
            ("danger", "Lock out and depressurise the machine before opening the circuit, see 1.1."),
            ("steps", [
                "Remove the left side panel by undoing the six quarter-turn screws.",
                "Vacuum the dust on the air inlet side.",
                "Blow through the cooler from the inside out at 2 bar maximum.",
                "Check that the fins are neither bent nor greasy.",
                "Refit the panel, put back into service and check that the oil stays between 75 and 90 °C.",
            ]),
        ]),
        ("4.3", "Replace the separator cartridge", [
            ("p", "Time: about 75 minutes. Interval: every 8,000 hours."),
            ("danger", "Lock out and depressurise the machine before opening the circuit, see 1.1."),
            ("steps", [
                "Disconnect the oil return line on the separator cover.",
                "Remove the eight M10 screws from the cover and lift it off.",
                "Take out the used cartridge and clean the seal faces.",
                "Fit the new cartridge with its two seals. Do not remove the metal staples, they provide the earth connection.",
                "Refit the cover and tighten the screws crosswise to 50 Nm.",
                "Reconnect the return line and check for leaks after 10 minutes of running.",
            ]),
        ]),
        ("4.4", "Clean the condensate drain", [
            ("p", "Time: about 20 minutes."),
            ("danger", "Lock out and depressurise the machine before opening the circuit, see 1.1."),
            ("steps", [
                "Close the drain isolation valve.",
                "Unscrew the drain bowl by hand and empty the condensate into a suitable container.",
                "Clean the strainer and the float with lukewarm water, without solvent.",
                "Refit the bowl, open the isolation valve and press TEST to check the drain.",
            ]),
        ]),
        ("5", "Periodic maintenance", [
            ("table", ["Interval", "Operation", "Criterion"], [
                ["Every day", "Check the oil level", "Between the MIN and MAX marks"],
                ["Every week", "Test the condensate drain", "Visible discharge"],
                ["Every 2,000 hours", "Replace the air filter", "Part OS-30210"],
                ["Every 4,000 hours", "Replace the oil and the oil filter", "14 litres, part OS-30220"],
                ["Every 8,000 hours", "Replace the separator cartridge", "Part OS-30230"],
            ]),
        ]),
    ],
}

BP_FR = {
    "model": "BP-20", "lang": "fr", "revision": "D", "date": "2026-01",
    "title": "Banderoleuse à plateau BP-20", "subtitle": "Notice d'instructions originale",
    "sections": [
        ("1", "Sécurité", [
            ("p", "Cette notice s'adresse aux opérateurs et au personnel de maintenance formés."),
            ("danger", "Plateau et chariot en mouvement. Ne jamais entrer dans la zone délimitée au sol pendant un cycle."),
        ]),
        ("1.1", "Consigner la banderoleuse", [
            ("steps", [
                "Terminer le cycle en cours et descendre le chariot en position basse.",
                "Couper l'interrupteur général Q1 et le verrouiller avec un cadenas personnel.",
                "Placer la béquille de sécurité sous le chariot porte-bobine.",
                "Vérifier que l'écran est éteint et que le plateau ne démarre pas.",
            ]),
        ]),
        ("2", "Caractéristiques techniques", [
            ("table", ["Caractéristique", "Valeur"], [
                ["Diamètre du plateau", "1 650 mm"],
                ["Charge maximale", "2 000 kg"],
                ["Vitesse de rotation", "4 à 12 tr/min"],
                ["Hauteur maximale de palette", "2 200 mm"],
                ["Largeur du film", "500 mm"],
                ["Alimentation", "230 V monophasé, 50 Hz, 1,1 kW"],
            ]),
        ]),
        ("3", "Codes de défaut", [
            ("table", ["Code", "Signification", "Cause probable", "Action"], [
                ["F02", "Rupture du film", "Tension du film trop forte ou bobine abîmée", "Réenfiler le film et réduire la tension, voir 4.1"],
                ["F05", "Plateau non positionné", "Chaîne du plateau détendue", "Retendre la chaîne, voir 4.2"],
                ["F08", "Hauteur de palette non détectée", "Cellule photoélectrique sale ou déréglée", "Nettoyer et régler la cellule, voir 4.3"],
                ["F13", "Chariot bloqué", "Courroie du chariot usée ou obstacle sur le mât", "Dégager le mât puis contrôler la courroie, voir 4.4"],
            ]),
        ]),
        ("4", "Interventions", []),
        ("4.1", "Enfiler le film et régler sa tension", [
            ("p", "Durée : environ 5 minutes. Le film s'enfile machine arrêtée, chariot en position basse."),
            ("warning", "Rouleaux motorisés. Mettre le sélecteur sur la position 0 avant d'ouvrir la porte du chariot."),
            ("steps", [
                "Ouvrir la porte du chariot et poser la bobine sur l'axe, face collante vers la palette.",
                "Passer le film entre les rouleaux en suivant le trajet en S dessiné sur la porte.",
                "Refermer la porte et nouer le film à un angle de la palette.",
                "Régler la tension sur 4 pour une palette stable et sur 2 pour des produits légers.",
            ]),
        ]),
        ("4.2", "Retendre la chaîne du plateau", [
            ("p", "Durée : environ 35 minutes. Outillage : clé plate de 17, réglet."),
            ("danger", "Consigner la machine avant d'ouvrir la trappe, voir 1.1."),
            ("steps", [
                "Retirer les quatre vis de la trappe de visite et la déposer.",
                "Appuyer au milieu du brin libre et mesurer la flèche de la chaîne.",
                "Desserrer les deux vis du motoréducteur et le reculer jusqu'à obtenir une flèche de 8 à 10 mm.",
                "Resserrer les deux vis au couple de 30 Nm et lubrifier la chaîne avec une huile adhésive.",
                "Refermer la trappe et lancer un cycle à vide.",
            ]),
        ]),
        ("4.3", "Régler la cellule photoélectrique", [
            ("p", "Durée : environ 10 minutes."),
            ("steps", [
                "Nettoyer la lentille de la cellule avec un chiffon doux et sec.",
                "Placer une palette et monter le chariot jusqu'au bord supérieur de la charge.",
                "Tourner la vis de sensibilité jusqu'à ce que le voyant jaune s'allume, puis ajouter un quart de tour.",
                "Lancer un cycle et vérifier que le film dépasse la charge de 50 mm.",
            ]),
        ]),
        ("4.4", "Remplacer la courroie du chariot", [
            ("p", "Durée : environ 50 minutes. Pièce : courroie OS-20440."),
            ("danger", "Consigner la machine et placer la béquille de sécurité, voir 1.1."),
            ("steps", [
                "Déposer le capot arrière du mât.",
                "Desserrer la poulie de renvoi et retirer la courroie usée.",
                "Monter la courroie neuve sur les deux poulies, dents engagées.",
                "Tendre la courroie jusqu'à une flèche de 10 mm sous 20 N et bloquer la poulie à 25 Nm.",
                "Remonter le capot, retirer la béquille et faire monter le chariot à vide sur toute la hauteur.",
            ]),
        ]),
        ("5", "Entretien périodique", [
            ("table", ["Fréquence", "Opération", "Critère"], [
                ["Chaque semaine", "Nettoyage de la cellule photoélectrique", "Lentille propre"],
                ["Tous les 3 mois", "Lubrification de la chaîne du plateau", "Film d'huile continu"],
                ["Tous les 6 mois", "Contrôle de la courroie du chariot", "Aucune dent abîmée"],
            ]),
        ]),
    ],
}

BP_EN = {
    "model": "BP-20", "lang": "en", "revision": "D", "date": "2026-01",
    "title": "BP-20 turntable pallet wrapper", "subtitle": "Translation of the original instructions",
    "sections": [
        ("1", "Safety", [
            ("p", "These instructions are intended for trained operators and maintenance staff."),
            ("danger", "Turntable and carriage in motion. Never enter the area marked on the floor during a cycle."),
        ]),
        ("1.1", "Lock out the wrapper", [
            ("steps", [
                "Finish the current cycle and lower the carriage to the bottom position.",
                "Switch off main switch Q1 and lock it with a personal padlock.",
                "Place the safety prop under the reel carriage.",
                "Check that the screen is off and that the turntable does not start.",
            ]),
        ]),
        ("2", "Technical data", [
            ("table", ["Characteristic", "Value"], [
                ["Turntable diameter", "1,650 mm"],
                ["Maximum load", "2,000 kg"],
                ["Rotation speed", "4 to 12 rpm"],
                ["Maximum pallet height", "2,200 mm"],
                ["Film width", "500 mm"],
                ["Power supply", "230 V single-phase, 50 Hz, 1.1 kW"],
            ]),
        ]),
        ("3", "Fault codes", [
            ("table", ["Code", "Meaning", "Probable cause", "Action"], [
                ["F02", "Film broken", "Film tension too high or damaged reel", "Rethread the film and reduce the tension, see 4.1"],
                ["F05", "Turntable not in position", "Turntable chain slack", "Tension the chain, see 4.2"],
                ["F08", "Pallet height not detected", "Photocell dirty or out of adjustment", "Clean and adjust the photocell, see 4.3"],
                ["F13", "Carriage blocked", "Carriage belt worn or obstacle on the mast", "Clear the mast, then check the belt, see 4.4"],
            ]),
        ]),
        ("4", "Repairs", []),
        ("4.1", "Thread the film and set its tension", [
            ("p", "Time: about 5 minutes. Thread the film with the machine stopped and the carriage at the bottom."),
            ("warning", "Motorised rollers. Turn the selector to position 0 before opening the carriage door."),
            ("steps", [
                "Open the carriage door and place the reel on the spindle, sticky side towards the pallet.",
                "Pass the film between the rollers following the S-shaped path drawn on the door.",
                "Close the door and tie the film to a corner of the pallet.",
                "Set the tension to 4 for a stable pallet and to 2 for light products.",
            ]),
        ]),
        ("4.2", "Tension the turntable chain", [
            ("p", "Time: about 35 minutes. Tools: 17 mm spanner, steel rule."),
            ("danger", "Lock out the machine before opening the hatch, see 1.1."),
            ("steps", [
                "Remove the four screws from the inspection hatch and take it off.",
                "Press the middle of the free strand and measure the chain deflection.",
                "Loosen the two geared motor screws and move the motor back until the deflection is 8 to 10 mm.",
                "Tighten the two screws to 30 Nm and lubricate the chain with adhesive oil.",
                "Close the hatch and run an empty cycle.",
            ]),
        ]),
        ("4.3", "Adjust the photocell", [
            ("p", "Time: about 10 minutes."),
            ("steps", [
                "Clean the photocell lens with a soft, dry cloth.",
                "Place a pallet and raise the carriage to the top edge of the load.",
                "Turn the sensitivity screw until the yellow light comes on, then add a quarter turn.",
                "Run a cycle and check that the film extends 50 mm above the load.",
            ]),
        ]),
        ("4.4", "Replace the carriage belt", [
            ("p", "Time: about 50 minutes. Part: belt OS-20440."),
            ("danger", "Lock out the machine and fit the safety prop, see 1.1."),
            ("steps", [
                "Remove the rear cover of the mast.",
                "Loosen the return pulley and remove the worn belt.",
                "Fit the new belt on both pulleys with the teeth engaged.",
                "Tension the belt to a deflection of 10 mm at 20 N and lock the pulley to 25 Nm.",
                "Refit the cover, remove the prop and raise the carriage empty over the full height.",
            ]),
        ]),
        ("5", "Periodic maintenance", [
            ("table", ["Interval", "Operation", "Criterion"], [
                ["Every week", "Clean the photocell", "Clean lens"],
                ["Every 3 months", "Lubricate the turntable chain", "Continuous oil film"],
                ["Every 6 months", "Check the carriage belt", "No damaged teeth"],
            ]),
        ]),
    ],
}
