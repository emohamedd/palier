"""Fills an empty installation with three fictional machines and their history."""
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

from . import config, db
from .embed import embed
from .ingest import ingest, store
from .security import hash_password

PEOPLE = [("technicien@demo.palier", "Camille Ferrand", "technician"), ("responsable@demo.palier", "Noa Delmas", "manager"), ("atelier@demo.palier", "Sacha Benali", "technician")]
MACHINES = [
    ("Convoyeur ligne 3", "CB-400", "OS-24-0317", "Hall B, ligne 3", "stopped", 1, "/img/conveyor.webp", "demo-cb400"),
    ("Convoyeur expédition", "CB-400", "OS-24-0318", "Hall C, quai 2", "running", 2, "/img/conveyor.webp", "demo-cb401"),
    ("Compresseur principal", "CV-30", "OS-23-0102", "Local air comprimé", "watch", 1, "/img/compressor.webp", "demo-cv30"),
    ("Banderoleuse quai 1", "BP-20", "OS-25-0044", "Hall C, quai 1", "running", 3, "/img/wrapper.webp", "demo-bp20"),
]
HISTORY = {
    "CB-400": [("E42", "Remplacer le palier côté entraînement", "Palier sec, graisse durcie.", "Palier remplacé, 12 g de graisse injectés.", "OS-40142", 96),
               ("E31", "Centrer la bande", "Carton coincé sous la bande.", "Carton retiré et bande recentrée.", "", 28),
               ("E28", "Régler la tension de la bande", "Bande détendue.", "Flèche ramenée à 13 mm.", "", 24),
               ("E35", "Nettoyer le capteur de vitesse", "Poussière sur le capteur B2.", "Capteur nettoyé, voyant de nouveau clignotant.", "", 14)],
    "CV-30": [("A03", "Nettoyer le radiateur", "Ailettes pleines de poussière.", "Radiateur soufflé de l'intérieur vers l'extérieur.", "", 34),
              ("A15", "Nettoyer le purgeur de condensats", "Tamis bouché.", "Tamis nettoyé et purge testée.", "", 22)],
    "BP-20": [("F08", "Régler la cellule photoélectrique", "Lentille sale.", "Lentille nettoyée et sensibilité réglée.", "", 11),
              ("F02", "Réenfiler le film", "Tension du film trop forte.", "Tension ramenée de 4 à 2.", "", 6)],
}
NOTES = [
    ("CB-400", "E42 revient après un changement de palier", "E42 revient quelques jours après le remplacement du palier côté entraînement",
     "Contrôler l'alignement de l'accouplement avant de rouvrir le palier. Sur la ligne 3, un écart radial de 0,3 mm faisait chauffer le palier neuf. Voir le chapitre 4.6 de la notice.", "approved"),
    ("CV-30", "A03 par forte chaleur", "Température d'huile trop élevée A03 en été dans le local air comprimé",
     "Ouvrir la grille haute du local avant de démonter quoi que ce soit. Si la température redescend sous 90 °C en dix minutes, le radiateur n'est pas en cause.", "approved"),
    ("BP-20", "F08 avec des palettes noires", "F08 hauteur de palette non détectée avec un film ou des cartons noirs",
     "Coller une bande réfléchissante claire sur le dernier carton. La cellule voit mal les surfaces noires mates.", "pending"),
]


def seed():
    if db.one("select 1 x from users limit 1"):
        return
    pw = hash_password(config.DEMO_PASSWORD)
    ids = [db.one("insert into users(email,name,role,password,lang) values (%s,%s,%s,%s,'fr') returning id", e, n, r, pw)["id"] for e, n, r in PEOPLE]
    with TemporaryDirectory() as tmp:
        from manuals.build import build_all
        for m, p in build_all(Path(tmp)):
            sha = store(p.read_bytes())
            d = db.one("insert into documents(model,title,lang,revision,filename,sha256,uploaded_by) values (%s,%s,%s,%s,%s,%s,%s) returning id",
                       m["model"], m["title"], m["lang"], m["revision"], "demo_" + p.name, sha, ids[1])
            ingest(d["id"])
    mids = [db.one("insert into machines(name,model,serial,location,status,criticality,image,token,commissioned) values (%s,%s,%s,%s,%s,%s,%s,%s,'2024-04-02') returning id", *m)["id"] for m in MACHINES]
    rnd, now = random.Random(7), datetime.now(timezone.utc)
    for i in range(26):
        k = rnd.choice([0, 0, 0, 1, 1, 2, 2, 3])
        model = MACHINES[k][1]
        code, title, cause, fix, parts, minutes = rnd.choice(HISTORY[model] + HISTORY[model][:1])
        start = now - timedelta(days=80 - i * 3 + rnd.random(), hours=rnd.randint(0, 6))
        db.run("""insert into work_orders(machine_id,title,fault_code,priority,status,assignee_id,created_by,opened_at,started_at,done_at,cause,resolution,parts)
                  values (%s,%s,%s,%s,'done',%s,%s,%s,%s,%s,%s,%s,%s)""", mids[k], title, code, rnd.choice([1, 2, 2, 3]), rnd.choice([ids[0], ids[2]]), ids[1],
               start - timedelta(minutes=rnd.randint(4, 50)), start, start + timedelta(minutes=round(minutes * rnd.uniform(.75, 1.35))), cause, fix, parts)
    db.run("insert into work_orders(machine_id,title,fault_code,priority,status,assignee_id,created_by,opened_at) values (%s,'Contrôler le niveau d''huile du compresseur','A03',2,'open',%s,%s,now()-interval '3 hours')", mids[2], ids[0], ids[1])
    vec = embed([n[2] for n in NOTES])
    for n, v in zip(NOTES, vec):
        ok = n[4] == "approved"
        db.run("insert into notes(model,title,symptom,fix,status,author_id,reviewer_id,reviewed_at,embedding) values (%s,%s,%s,%s,%s,%s,%s,%s,%s)", *n, ids[2], ids[1] if ok else None, now - timedelta(days=12) if ok else None, v)
    from .evaluate import run_and_store
    run_and_store()
