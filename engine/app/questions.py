"""Questions with the answer a technician should get.

TUNE was used while setting the weights and thresholds in search.py. It includes
the first test set, retired once its mistakes had been used to improve the search
(44 of 50 before that change).
TEST was written before the last change to the search and never used to adjust it.
It is the only set whose score is published.
Expected answer: "code:E42", "section:4.1", "text:45 Nm" (the quoted passage or
step must contain it) or "none" (the manual does not cover it).
"""
TUNE = [
    ("CB-400", "fr", "La machine affiche E42, que faire ?", "code:E42"),
    ("CB-400", "fr", "comment changer le roulement côté moteur", "section:4.1"),
    ("CB-400", "fr", "la bande part sur le côté", "section:4.3|code:E31"),
    ("CB-400", "fr", "quelle est la vitesse de la bande", "text:0,2 à 0,8 m/s"),
    ("CB-400", "fr", "comment consigner la machine", "section:1.1"),
    ("CB-400", "fr", "mot de passe du wifi de l'usine", "none"),
    ("CB-400", "fr", "pression des pneus du chariot élévateur", "none"),
    ("CB-400", "fr", "E99", "none"),
    ("CB-400", "en", "E28 on the display", "code:E28"),
    ("CB-400", "en", "how do I tension the belt", "section:4.2"),
    ("CB-400", "en", "what oil goes in the gearbox", "text:ISO VG 220"),
    ("CB-400", "en", "how do I update the PLC firmware", "none"),
    ("CV-30", "fr", "vidange d'huile", "section:4.1"),
    ("CV-30", "fr", "niveau sonore du compresseur", "text:69 dB(A)"),
    ("CV-30", "en", "the cooler is full of dust", "section:4.2"),
    ("CV-30", "en", "how to connect it to my phone", "none"),
    ("BP-20", "fr", "le film casse tout le temps", "code:F02|section:4.1"),
    ("BP-20", "en", "chain of the turntable is loose", "section:4.2|code:F05"),
    ("BP-20", "fr", "quel est le prix d'un contrat de maintenance", "none"),
    ("BP-20", "en", "maximum pallet weight", "text:2,000 kg"),
    # Retired first test set
    # Fault codes, as typed on a phone
    ("CB-400", "fr", "e42", "code:E42"), ("CB-400", "fr", "défaut E 17 sur l'écran", "code:E17"), ("CB-400", "fr", "code E-35 ce matin au démarrage", "code:E35"),
    ("CB-400", "en", "machine stopped with E21", "code:E21"), ("CB-400", "en", "fault e47 again", "code:E47"), ("CB-400", "en", "E12 will not clear", "code:E12"),
    ("CV-30", "fr", "alarme A11", "code:A11"), ("CV-30", "fr", "A22 après le branchement", "code:A22"), ("CV-30", "en", "A07 on screen", "code:A07"),
    ("BP-20", "fr", "F13 chariot ne monte plus", "code:F13"), ("BP-20", "en", "wrapper shows F08", "code:F08"), ("BP-20", "fr", "F05", "code:F05"),
    # Symptoms and repairs in everyday words
    ("CB-400", "fr", "le tapis patine quand il est chargé", "code:E28|section:4.2"), ("CB-400", "fr", "remplacer le palier", "section:4.1"), ("CB-400", "fr", "le réducteur chauffe trop", "code:E47|section:4.4"),
    ("CB-400", "fr", "changer le capteur B2", "section:4.5"), ("CB-400", "fr", "comment vérifier l'alignement de l'accouplement", "section:4.6"), ("CB-400", "en", "belt runs off to one side", "section:4.3|code:E31"),
    ("CB-400", "en", "bearing is very hot", "code:E42|section:4.1"), ("CB-400", "en", "steps to isolate the conveyor safely", "section:1.1"), ("CB-400", "en", "motor and gearbox shafts are misaligned", "section:4.6"),
    ("CV-30", "fr", "le compresseur chauffe, que nettoyer ?", "section:4.2|code:A03"), ("CV-30", "fr", "comment vider la pression avant d'ouvrir", "section:1.1"), ("CV-30", "fr", "changer la cartouche du séparateur d'huile", "section:4.3"),
    ("CV-30", "en", "water is not draining any more", "section:4.4|code:A15"), ("CV-30", "en", "replace oil filter", "section:4.1"), ("BP-20", "fr", "mettre une nouvelle bobine de film", "section:4.1"),
    ("BP-20", "fr", "la cellule ne voit pas la palette", "section:4.3|code:F08"), ("BP-20", "en", "replace the belt that lifts the carriage", "section:4.4"), ("BP-20", "en", "film keeps snapping", "code:F02|section:4.1"),
    # Values
    ("CB-400", "fr", "couple de serrage des vis du palier", "text:45 Nm"), ("CB-400", "fr", "quantité de graisse par palier", "text:12 g"), ("CB-400", "en", "what is the rated current of the motor", "text:3.4 A"),
    ("CB-400", "en", "part number of the UC 207 bearing", "text:OS-40142"), ("CV-30", "fr", "combien de litres d'huile", "text:14 litres"), ("CV-30", "en", "maximum working pressure", "text:10 bar"),
    ("BP-20", "fr", "hauteur maximale de la palette", "text:2 200 mm"), ("BP-20", "en", "how often should the photocell be cleaned", "text:Every week"),
    # Not in the manual: the right answer is to say so
    ("CB-400", "fr", "E66", "none"), ("CB-400", "fr", "qui gagne le match ce soir", "none"), ("CB-400", "fr", "comment régler le robot de soudure", "none"), ("CB-400", "en", "reset the touchscreen password", "none"),
    ("CB-400", "en", "what is the warranty period", "none"), ("CV-30", "fr", "comment installer le logiciel de supervision", "none"), ("CV-30", "en", "A55", "none"), ("CV-30", "fr", "numéro de téléphone du service après-vente", "none"),
    ("BP-20", "fr", "comment changer les roues du transpalette", "none"), ("BP-20", "en", "can I wrap food products", "none"), ("BP-20", "en", "F77", "none"), ("BP-20", "fr", "imprimante d'étiquettes en panne", "none"),
]
TEST = [
    # Fault codes, as typed on a phone
    ("CB-400", "fr", "E28 depuis ce matin", "code:E28"), ("CB-400", "fr", "pupitre affiche e31", "code:E31"), ("CB-400", "fr", "j'ai un E-47", "code:E47"),
    ("CB-400", "en", "E35", "code:E35"), ("CB-400", "en", "got an e 42 on line 3", "code:E42"), ("CB-400", "en", "E17 but the door is shut", "code:E17"),
    ("CV-30", "fr", "A03 en plein été", "code:A03"), ("CV-30", "fr", "a15", "code:A15"), ("CV-30", "en", "alarm A11 after restart", "code:A11"),
    ("BP-20", "fr", "défaut F02", "code:F02"), ("BP-20", "fr", "F08 s'affiche à chaque palette", "code:F08"), ("BP-20", "en", "f13", "code:F13"),
    # Symptoms and repairs in everyday words
    ("CB-400", "fr", "la bande glisse sur le tambour", "code:E28|section:4.2"), ("CB-400", "fr", "le tapis n'est plus centré", "section:4.3|code:E31"), ("CB-400", "fr", "comment sécuriser la machine avant d'intervenir", "section:1.1"),
    ("CB-400", "fr", "le moteur force et se coupe", "code:E21"), ("CB-400", "fr", "le capteur de vitesse ne répond plus", "code:E35|section:4.5"), ("CB-400", "en", "how to change the bearing on the drive side", "section:4.1|code:E42"),
    ("CB-400", "en", "gearbox too hot, how do I reset it", "section:4.4|code:E47"), ("CB-400", "en", "belt is loose", "section:4.2|code:E28"), ("CB-400", "en", "check shaft alignment with a dial gauge", "section:4.6"),
    ("CV-30", "fr", "le radiateur est plein de poussière", "section:4.2|code:A03"), ("CV-30", "fr", "faire la vidange", "section:4.1"), ("CV-30", "en", "how do I release the pressure safely", "section:1.1"),
    ("CV-30", "en", "separator needs changing", "section:4.3|code:A11"), ("BP-20", "fr", "le chariot ne monte plus", "code:F13|section:4.4"), ("BP-20", "fr", "installer un rouleau de film neuf", "section:4.1"),
    ("BP-20", "fr", "la chaîne du plateau fait du jeu", "section:4.2|code:F05"), ("BP-20", "en", "the wrapper does not see how tall the pallet is", "code:F08|section:4.3"), ("BP-20", "en", "change the carriage belt", "section:4.4"),
    # Values
    ("CB-400", "fr", "puissance du moteur", "text:1,5 kW"), ("CB-400", "fr", "à quel couple serrer les contre-écrous des tendeurs", "text:35 Nm"), ("CB-400", "en", "maximum load on the belt", "text:45 kg/m"),
    ("CB-400", "en", "gap between speed sensor and wheel", "text:2 mm"), ("CV-30", "fr", "quel type d'huile utiliser", "text:ISO VG 46"), ("CV-30", "en", "normal oil temperature", "text:75 to 90"),
    ("BP-20", "fr", "vitesse de rotation du plateau", "text:4 à 12 tr/min"), ("BP-20", "en", "what power supply does it need", "text:230 V"),
    # Not in the manual: the right answer is to say so
    ("CB-400", "fr", "E88", "none"), ("CB-400", "fr", "adresse du fournisseur de cartons", "none"), ("CB-400", "fr", "recette de la tarte aux pommes", "none"), ("CB-400", "en", "how to pair the bluetooth headset", "none"),
    ("CB-400", "en", "holiday schedule for the night shift", "none"), ("CV-30", "fr", "changer la batterie du chariot élévateur", "none"), ("CV-30", "fr", "A41", "none"), ("CV-30", "en", "who won the world cup", "none"),
    ("BP-20", "fr", "réserver une salle de réunion", "none"), ("BP-20", "fr", "comment recharger la climatisation", "none"), ("BP-20", "en", "F21", "none"), ("BP-20", "en", "software licence renewal", "none"),
]
