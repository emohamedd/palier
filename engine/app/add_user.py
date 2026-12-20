"""Adds a person: python -m app.add_user name@company.eu "Full Name" manager"""
import getpass
import os
import sys

from . import db
from .security import hash_password

if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[3] not in ("technician", "manager"):
        sys.exit(__doc__)
    password = os.environ.get("NEW_PASSWORD") or getpass.getpass("Password (12 characters or more): ")
    if len(password) < 12:
        sys.exit("The password needs at least 12 characters.")
    db.start()
    db.run("""insert into users(email,name,role,password) values (%s,%s,%s,%s)
              on conflict (email) do update set name=excluded.name, role=excluded.role, password=excluded.password""",
           sys.argv[1].lower().strip(), sys.argv[2], sys.argv[3], hash_password(password))
    db.stop()
    print("Done:", sys.argv[1])
