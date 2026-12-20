"""Demo manual for a fictional belt conveyor. Original text, written for this project."""

MODEL = "CB-400"

FR = {
    "model": MODEL, "lang": "fr", "revision": "C", "date": "2026-03",
    "title": "Convoyeur à bande CB-400", "subtitle": "Notice d'instructions originale",
    "sections": [
        ("1", "Sécurité", [
            ("p", "Cette notice s'adresse au personnel de maintenance formé et habilité. Lire ce chapitre avant toute intervention. Conserver la notice pendant toute la durée de vie de la machine."),
            ("danger", "Organes en mouvement. Ne jamais retirer un carter lorsque la bande tourne. Risque d'écrasement et d'arrachement."),
            ("warning", "Le motoréducteur peut dépasser 70 °C après un arrêt. Attendre 30 minutes ou porter des gants de protection thermique."),
        ]),
        ("1.1", "Consignation de la machine", [
            ("p", "La consignation est obligatoire avant toute intervention derrière un carter."),
            ("steps", [
                "Arrêter le convoyeur avec le bouton d'arrêt normal et attendre l'immobilisation de la bande.",
                "Ouvrir le sectionneur général Q1 et le verrouiller avec un cadenas personnel.",
                "Accrocher l'étiquette de consignation avec le nom de l'intervenant et la date.",
                "Vérifier l'absence de tension aux bornes U, V, W du moteur avec un vérificateur homologué.",
                "Appuyer sur le bouton de marche pour confirmer que la machine ne démarre pas.",
            ]),
        ]),
        ("2", "Caractéristiques techniques", [
            ("table", ["Caractéristique", "Valeur"], [
                ["Largeur de bande", "400 mm"],
                ["Longueur entre axes", "6 000 mm"],
                ["Vitesse de bande", "0,2 à 0,8 m/s"],
                ["Charge maximale", "45 kg/m"],
                ["Puissance moteur", "1,5 kW, 400 V triphasé, 50 Hz"],
                ["Courant nominal", "3,4 A"],
                ["Réducteur", "Roue et vis, rapport 1:20"],
                ["Niveau sonore", "68 dB(A)"],
                ["Température ambiante admissible", "0 à 40 °C"],
            ]),
        ]),
        ("3", "Codes de défaut", [
            ("p", "Le pupitre affiche un code lorsque la machine s'arrête sur défaut. Supprimer la cause avant d'acquitter avec la touche RESET."),
            ("table", ["Code", "Signification", "Cause probable", "Action"], [
                ["E12", "Arrêt d'urgence actif", "Coup de poing ou câble d'arrêt d'urgence enclenché", "Identifier l'organe enclenché, lever le danger, le déverrouiller puis appuyer sur RESET"],
                ["E17", "Porte ou carter ouvert", "Carter mal fermé ou interrupteur de sécurité S4 déréglé", "Refermer le carter et contrôler l'interrupteur S4"],
                ["E21", "Surintensité moteur", "Bande surchargée ou rouleau bloqué", "Décharger la bande puis contrôler la rotation des rouleaux"],
                ["E28", "Vitesse de bande trop faible", "La bande patine sur le tambour", "Contrôler la tension de la bande, voir 4.2"],
                ["E31", "Bande déportée", "Bande mal centrée ou produit coincé sous la bande", "Recentrer la bande, voir 4.3"],
                ["E35", "Signal du capteur de vitesse absent", "Capteur B2 encrassé, mal réglé ou défectueux", "Nettoyer ou remplacer le capteur, voir 4.5"],
                ["E42", "Température du palier trop élevée", "Palier côté entraînement usé ou graissage insuffisant", "Remplacer le palier côté entraînement, voir 4.1"],
                ["E47", "Surchauffe du réducteur", "Niveau d'huile bas ou ventilation obstruée", "Contrôler l'huile et réarmer la protection, voir 4.4"],
            ]),
        ]),
        ("4", "Interventions", [
            ("fig", "drive", "Figure 1. Groupe d'entraînement, vue éclatée"),
        ]),
        ("4.1", "Remplacer le palier côté entraînement", [
            ("p", "Durée : environ 90 minutes. Outillage : clé dynamométrique 10 à 60 Nm, extracteur à deux griffes, chauffe-roulement, jeu de clés Allen."),
            ("danger", "Consigner la machine avant de retirer le carter, voir 1.1."),
            ("steps", [
                "Retirer les quatre vis M8 du carter (7) et déposer le carter.",
                "Détendre la bande en dévissant les deux tendeurs de 10 tours complets.",
                "Desserrer l'accouplement (3) et le reculer de 20 mm sur l'arbre moteur.",
                "Soutenir le tambour (6) avec une sangle ou un vérin.",
                "Retirer les deux vis M12 du corps de palier (4) et l'extraire avec l'extracteur à deux griffes.",
                "Nettoyer l'arbre et contrôler l'absence de rayures. Le diamètre doit être compris entre 34,98 et 35,00 mm.",
                "Chauffer le roulement neuf UC 207 à 80 °C et le glisser sur l'arbre jusqu'à l'épaulement.",
                "Remonter le corps de palier et serrer les deux vis M12 au couple de 45 Nm.",
                "Remonter l'accouplement, retendre la bande selon 4.2 et refermer le carter.",
                "Injecter 12 g de graisse lithium NLGI 2, faire tourner à vide 10 minutes et vérifier que le palier reste sous 60 °C.",
            ]),
            ("notice", "Ne jamais frapper directement sur la bague du roulement. Un choc marque les pistes et réduit fortement la durée de vie."),
        ]),
        ("4.2", "Régler la tension de la bande", [
            ("p", "Durée : environ 20 minutes. Outillage : clé plate de 19, réglet, peson."),
            ("danger", "Consigner la machine avant de retirer le carter, voir 1.1."),
            ("steps", [
                "Repérer le milieu du brin supérieur entre deux rouleaux porteurs.",
                "Appliquer une force de 50 N avec le peson et mesurer la flèche de la bande.",
                "Visser les deux tendeurs d'un demi-tour à la fois, en alternant gauche et droite, jusqu'à obtenir une flèche de 12 à 15 mm.",
                "Vérifier que la cote entre l'axe du tambour et le châssis est identique des deux côtés, à 1 mm près.",
                "Serrer les contre-écrous des tendeurs au couple de 35 Nm.",
                "Faire tourner à vide 5 minutes puis contrôler à nouveau la flèche.",
            ]),
        ]),
        ("4.3", "Centrer la bande", [
            ("p", "Durée : environ 25 minutes. Le réglage s'effectue au tambour de renvoi, bande vide."),
            ("warning", "Ce réglage s'effectue machine en marche, carters fermés. Garder les mains et les vêtements à distance de la bande."),
            ("steps", [
                "Faire tourner la bande à vide à 0,2 m/s.",
                "Observer de quel côté la bande se déporte pendant trois tours complets.",
                "Visser d'un quart de tour le tendeur situé du côté où la bande se déporte.",
                "Attendre trois tours complets avant de corriger à nouveau.",
                "Arrêter le réglage lorsque la bande reste à moins de 5 mm du centre, puis contrôler en charge.",
            ]),
        ]),
        ("4.4", "Réarmer la protection thermique du réducteur", [
            ("p", "Durée : environ 45 minutes, refroidissement compris. Huile : ISO VG 220, contenance 0,9 litre."),
            ("warning", "Huile brûlante. Laisser refroidir le réducteur au moins 30 minutes avant d'ouvrir un bouchon."),
            ("steps", [
                "Consigner la machine selon 1.1 et laisser refroidir le réducteur (2).",
                "Dégager les ailettes de ventilation du moteur (1) et du réducteur avec un chiffon sec.",
                "Dévisser le bouchon de niveau. L'huile doit affleurer le bas de l'orifice.",
                "Compléter avec de l'huile ISO VG 220 si nécessaire et revisser le bouchon au couple de 15 Nm.",
                "Réarmer la protection thermique F3 dans l'armoire électrique.",
                "Déconsigner, redémarrer à vide et contrôler que le courant reste sous 3,4 A.",
            ]),
        ]),
        ("4.5", "Remplacer le capteur de vitesse", [
            ("p", "Durée : environ 15 minutes. Outillage : clé plate de 17, cale de 2 mm."),
            ("danger", "Consigner la machine avant de retirer le carter, voir 1.1."),
            ("steps", [
                "Débrancher le connecteur M12 du capteur B2.",
                "Nettoyer la face du capteur et la roue codeuse avec un chiffon sec, puis rebrancher et tester.",
                "Si le voyant du capteur reste éteint, desserrer l'écrou de 17 et retirer le capteur.",
                "Monter le capteur neuf et régler la distance à la roue codeuse à 2 mm avec la cale.",
                "Serrer l'écrou à 10 Nm, rebrancher le connecteur et vérifier que le voyant clignote bande en marche.",
            ]),
        ]),
        ("4.6", "Aligner l'accouplement", [
            ("p", "Durée : environ 40 minutes. Outillage : comparateur à support magnétique, cales pelables."),
            ("danger", "Consigner la machine avant de retirer le carter, voir 1.1."),
            ("steps", [
                "Fixer le comparateur sur le demi-accouplement moteur et placer la touche sur l'autre demi-accouplement.",
                "Tourner l'arbre d'un tour complet et relever l'écart radial.",
                "Caler le moteur jusqu'à obtenir un écart radial inférieur à 0,10 mm.",
                "Serrer les quatre vis de fixation du moteur au couple de 25 Nm et contrôler à nouveau l'écart.",
            ]),
        ]),
        ("5", "Entretien périodique", [
            ("table", ["Fréquence", "Opération", "Critère"], [
                ["Chaque jour", "Contrôle visuel de la bande", "Aucune coupure ni bord effiloché"],
                ["Chaque semaine", "Nettoyage du capteur B2 et des carters", "Absence de poussière"],
                ["Tous les 3 mois", "Graissage des paliers", "12 g de graisse lithium NLGI 2 par palier"],
                ["Tous les 6 mois", "Contrôle de la tension de bande", "Flèche de 12 à 15 mm sous 50 N"],
                ["Tous les ans", "Vidange du réducteur", "0,9 litre d'huile ISO VG 220"],
            ]),
        ]),
        ("6", "Pièces de rechange", [
            ("table", ["Repère", "Désignation", "Référence"], [
                ["1", "Moteur triphasé 1,5 kW", "OS-40115"],
                ["2", "Réducteur 1:20", "OS-40120"],
                ["3", "Accouplement élastique", "OS-40133"],
                ["4", "Corps de palier côté entraînement", "OS-40141"],
                ["5", "Roulement UC 207", "OS-40142"],
                ["6", "Tambour d'entraînement", "OS-40160"],
                ["7", "Carter de protection", "OS-40171"],
            ]),
        ]),
    ],
}

EN = {
    "model": MODEL, "lang": "en", "revision": "C", "date": "2026-03",
    "title": "CB-400 belt conveyor", "subtitle": "Translation of the original instructions",
    "sections": [
        ("1", "Safety", [
            ("p", "These instructions are intended for trained and authorised maintenance staff. Read this chapter before any work. Keep the instructions for the whole life of the machine."),
            ("danger", "Moving parts. Never remove a guard while the belt is running. Risk of crushing and entanglement."),
            ("warning", "The geared motor can stay above 70 °C after a stop. Wait 30 minutes or wear heat-resistant gloves."),
        ]),
        ("1.1", "Lock out the machine", [
            ("p", "Lockout is mandatory before any work behind a guard."),
            ("steps", [
                "Stop the conveyor with the normal stop button and wait until the belt is still.",
                "Open the main isolator Q1 and lock it with a personal padlock.",
                "Attach the lockout tag with the name of the technician and the date.",
                "Check that there is no voltage at motor terminals U, V, W with an approved voltage tester.",
                "Press the start button to confirm that the machine does not start.",
            ]),
        ]),
        ("2", "Technical data", [
            ("table", ["Characteristic", "Value"], [
                ["Belt width", "400 mm"],
                ["Centre distance", "6,000 mm"],
                ["Belt speed", "0.2 to 0.8 m/s"],
                ["Maximum load", "45 kg/m"],
                ["Motor power", "1.5 kW, 400 V three-phase, 50 Hz"],
                ["Rated current", "3.4 A"],
                ["Gearbox", "Worm gear, ratio 1:20"],
                ["Noise level", "68 dB(A)"],
                ["Permitted ambient temperature", "0 to 40 °C"],
            ]),
        ]),
        ("3", "Fault codes", [
            ("p", "The panel shows a code when the machine stops on a fault. Remove the cause before clearing the fault with the RESET key."),
            ("table", ["Code", "Meaning", "Probable cause", "Action"], [
                ["E12", "Emergency stop active", "Emergency stop button or pull cord engaged", "Find the engaged device, remove the hazard, release it, then press RESET"],
                ["E17", "Door or guard open", "Guard not closed or safety switch S4 out of adjustment", "Close the guard and check switch S4"],
                ["E21", "Motor overcurrent", "Belt overloaded or roller jammed", "Unload the belt, then check that the rollers turn freely"],
                ["E28", "Belt speed too low", "The belt slips on the drum", "Check the belt tension, see 4.2"],
                ["E31", "Belt off centre", "Belt misaligned or product stuck under the belt", "Centre the belt, see 4.3"],
                ["E35", "No signal from the speed sensor", "Sensor B2 dirty, badly set or faulty", "Clean or replace the sensor, see 4.5"],
                ["E42", "Bearing temperature too high", "Drive-end bearing worn or not enough grease", "Replace the drive-end bearing, see 4.1"],
                ["E47", "Gearbox overheating", "Low oil level or blocked ventilation", "Check the oil and reset the protection, see 4.4"],
            ]),
        ]),
        ("4", "Repairs", [
            ("fig", "drive", "Figure 1. Drive unit, exploded view"),
        ]),
        ("4.1", "Replace the drive-end bearing", [
            ("p", "Time: about 90 minutes. Tools: torque wrench 10 to 60 Nm, two-jaw puller, bearing heater, hex key set."),
            ("danger", "Lock out the machine before removing the guard, see 1.1."),
            ("steps", [
                "Remove the four M8 screws from the guard (7) and take the guard off.",
                "Slacken the belt by unscrewing both tensioners by 10 full turns.",
                "Loosen the coupling (3) and slide it back 20 mm on the motor shaft.",
                "Support the drum (6) with a sling or a jack.",
                "Remove the two M12 screws from the bearing housing (4) and pull it off with the two-jaw puller.",
                "Clean the shaft and check that it is free of scratches. The diameter must be between 34.98 and 35.00 mm.",
                "Heat the new UC 207 bearing to 80 °C and slide it onto the shaft up to the shoulder.",
                "Refit the bearing housing and tighten the two M12 screws to 45 Nm.",
                "Refit the coupling, tension the belt as described in 4.2 and close the guard.",
                "Inject 12 g of lithium grease NLGI 2, run empty for 10 minutes and check that the bearing stays below 60 °C.",
            ]),
            ("notice", "Never strike the bearing ring directly. An impact marks the raceways and greatly shortens the service life."),
        ]),
        ("4.2", "Adjust the belt tension", [
            ("p", "Time: about 20 minutes. Tools: 19 mm spanner, steel rule, spring balance."),
            ("danger", "Lock out the machine before removing the guard, see 1.1."),
            ("steps", [
                "Find the middle of the upper strand between two carrying rollers.",
                "Apply a force of 50 N with the spring balance and measure the belt deflection.",
                "Tighten both tensioners half a turn at a time, alternating left and right, until the deflection is 12 to 15 mm.",
                "Check that the distance between the drum axis and the frame is the same on both sides, within 1 mm.",
                "Tighten the tensioner lock nuts to 35 Nm.",
                "Run empty for 5 minutes, then check the deflection again.",
            ]),
        ]),
        ("4.3", "Centre the belt", [
            ("p", "Time: about 25 minutes. The adjustment is made at the return drum with the belt empty."),
            ("warning", "This adjustment is made with the machine running and the guards closed. Keep hands and clothing away from the belt."),
            ("steps", [
                "Run the empty belt at 0.2 m/s.",
                "Watch which side the belt drifts towards for three full turns.",
                "Tighten by a quarter turn the tensioner on the side the belt drifts towards.",
                "Wait three full turns before correcting again.",
                "Stop adjusting when the belt stays within 5 mm of the centre, then check under load.",
            ]),
        ]),
        ("4.4", "Reset the gearbox thermal protection", [
            ("p", "Time: about 45 minutes including cooling. Oil: ISO VG 220, capacity 0.9 litre."),
            ("warning", "Hot oil. Let the gearbox cool for at least 30 minutes before opening a plug."),
            ("steps", [
                "Lock out the machine as described in 1.1 and let the gearbox (2) cool.",
                "Clear the cooling fins of the motor (1) and the gearbox with a dry cloth.",
                "Unscrew the level plug. The oil must reach the bottom edge of the hole.",
                "Top up with ISO VG 220 oil if needed and tighten the plug to 15 Nm.",
                "Reset thermal protection F3 in the electrical cabinet.",
                "Remove the lockout, restart empty and check that the current stays below 3.4 A.",
            ]),
        ]),
        ("4.5", "Replace the speed sensor", [
            ("p", "Time: about 15 minutes. Tools: 17 mm spanner, 2 mm feeler gauge."),
            ("danger", "Lock out the machine before removing the guard, see 1.1."),
            ("steps", [
                "Unplug the M12 connector of sensor B2.",
                "Clean the face of the sensor and the encoder wheel with a dry cloth, then reconnect and test.",
                "If the sensor light stays off, loosen the 17 mm nut and remove the sensor.",
                "Fit the new sensor and set the gap to the encoder wheel to 2 mm with the feeler gauge.",
                "Tighten the nut to 10 Nm, reconnect the plug and check that the light flashes while the belt runs.",
            ]),
        ]),
        ("4.6", "Align the coupling", [
            ("p", "Time: about 40 minutes. Tools: dial gauge with magnetic base, peelable shims."),
            ("danger", "Lock out the machine before removing the guard, see 1.1."),
            ("steps", [
                "Attach the dial gauge to the motor half-coupling and place the probe on the other half-coupling.",
                "Turn the shaft one full turn and note the radial offset.",
                "Shim the motor until the radial offset is below 0.10 mm.",
                "Tighten the four motor mounting screws to 25 Nm and check the offset again.",
            ]),
        ]),
        ("5", "Periodic maintenance", [
            ("table", ["Interval", "Operation", "Criterion"], [
                ["Every day", "Visual check of the belt", "No cuts or frayed edges"],
                ["Every week", "Clean sensor B2 and the guards", "Free of dust"],
                ["Every 3 months", "Grease the bearings", "12 g of lithium grease NLGI 2 per bearing"],
                ["Every 6 months", "Check the belt tension", "Deflection of 12 to 15 mm at 50 N"],
                ["Every year", "Change the gearbox oil", "0.9 litre of ISO VG 220 oil"],
            ]),
        ]),
        ("6", "Spare parts", [
            ("table", ["Item", "Description", "Part number"], [
                ["1", "Three-phase motor 1.5 kW", "OS-40115"],
                ["2", "Gearbox 1:20", "OS-40120"],
                ["3", "Flexible coupling", "OS-40133"],
                ["4", "Drive-end bearing housing", "OS-40141"],
                ["5", "UC 207 bearing", "OS-40142"],
                ["6", "Drive drum", "OS-40160"],
                ["7", "Guard", "OS-40171"],
            ]),
        ]),
    ],
}
