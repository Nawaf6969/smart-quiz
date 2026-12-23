# Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
# Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
# AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

"""Small JSON store. Files live in ~/.smart_quiz."""

import copy
import json
import os
from pathlib import Path


class Store:
    """Reads and writes named JSON documents.

    With ``root=None`` nothing touches the disk, which is handy in tests.
    """

    def __init__(self, root=None):
        self.root = Path(root) if root else None
        self._memory = {}

    def _path(self, name):
        return self.root / f"{name}.json"

    def load(self, name, default):
        if self.root is None:
            return copy.deepcopy(self._memory.get(name, default))
        path = self._path(name)
        if not path.exists():
            return copy.deepcopy(default)
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(data, type(default)):
                raise ValueError("unexpected content")
            return data
        except (ValueError, OSError):
            # Keep the damaged file so nothing is lost by the next save.
            try:
                path.replace(path.with_suffix(".damaged"))
            except OSError:
                pass
            return copy.deepcopy(default)

    def save(self, name, data):
        if self.root is None:
            self._memory[name] = copy.deepcopy(data)
            return
        path = self._path(name)
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, path)

    def delete(self, name):
        self._memory.pop(name, None)
        if self.root is not None:
            self._path(name).unlink(missing_ok=True)

    def names(self, folder):
        """Names of the documents saved under a folder, e.g. ``library``."""
        if self.root is None:
            return [n for n in self._memory if n.startswith(folder + "/")]
        return [f"{folder}/{p.stem}" for p in (self.root / folder).glob("*.json")]


def default_store():
    return Store(os.environ.get("SMART_QUIZ_DATA") or Path.home() / ".smart_quiz")
