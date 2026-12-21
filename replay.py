"""Create a private offline replay kit. Exclude SQLite files and all reviewer input."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
from ledger import HOME, ROOT, FILES, MANIFEST, verify, digest

CODE = """
README.md .gitignore research.md corruption-index-project.md audit_2024.py audit_2024.json
build_data.py index.html art.js data.js app.js annotations.js style.css smoke.cjs
ledger.py schema.sql serve.py sources.json review.html review.css review.js
test_ledger.py review_smoke.cjs replay.py
""".split()


def pack():
    verify()
    kit = HOME / "civic-ledger-replay.zip"
    files = [ROOT / name for name in CODE]
    files.extend(sorted(path for path in (ROOT / "assets").iterdir()
                        if path.suffix in (".jpg", ".woff2", ".txt") and not path.is_symlink()))
    files.extend(FILES / name for name in MANIFEST)
    with TemporaryDirectory(dir=HOME) as tmp:
        output = Path(tmp) / kit.name
        with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=4) as archive:
            for path in files:
                archive.write(path, Path("civic-ledger") / path.relative_to(ROOT))
        output.replace(kit)
    print(kit, digest(kit))


if __name__ == "__main__":
    pack()
