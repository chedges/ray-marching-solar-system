"""Bundle the local styles, scripts, and embedded assets into one HTML file."""

import re
from pathlib import Path


root = Path(__file__).resolve().parent
page = (root / "index.html").read_text(encoding="utf-8")


def inline(match):
    tag = "style" if match[1] else "script"
    content = (root / (match[1] or match[2])).read_text(encoding="utf-8")
    return f"<{tag}>\n{content}\n</{tag}>"


page = re.sub(
    r'<link rel="stylesheet" href="([^"]+)"\s*/>|<script src="([^"]+)"></script>',
    inline,
    page,
)
if "<script src=" in page or 'rel="stylesheet"' in page:
    raise ValueError("The export still references external scripts or styles.")

output = root / "dist" / "Solar-System.html"
output.parent.mkdir(exist_ok=True)
output.write_text(page, encoding="utf-8")
print(output)
