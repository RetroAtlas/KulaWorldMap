"""The documents under docs/, as a test that holds one of their sentences reads them."""
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parents[2] / "docs"
RUN_ON = re.compile(r"(?<=\S)\n *(?=[^\s#>|])(?![-*+] |\d+[.)] |```)")


def doc(name):
    """The document `name` with no line ending inside a paragraph."""
    return RUN_ON.sub(" ", (DOCS / name).read_text())
