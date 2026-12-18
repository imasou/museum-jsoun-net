#!/usr/bin/env python3
"""Copy static/ to public/, the folder that gets deployed.

python3 build.py                 build
python3 build.py --serve [port]  build, then serve http://localhost:8001 (reload the
page to pick up edits)
"""

import functools
import http.server
import pathlib
import datetime
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC, OUT = ROOT / "static", ROOT / "public"


def build():
    # public/ is generated: never edit it
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(SRC, OUT)
    # says which build a visitor is running (shown in the console and as the
    # tooltip of the "online" corner text)
    now = datetime.datetime.now(datetime.timezone.utc)
    (OUT / "version.txt").write_text(now.strftime("%Y-%m-%d %H:%M UTC") + "\n")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".woff2": "font/woff2",
    }

    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/index.html"):
            shutil.copytree(SRC, OUT, dirs_exist_ok=True)
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def serve(port):
    print(f"serving {OUT} at http://localhost:{port} (Ctrl-C to stop)")
    handler = functools.partial(Handler, directory=str(OUT))
    try:
        http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    build()
    if "--serve" in sys.argv:
        rest = sys.argv[sys.argv.index("--serve") + 1 :]
        serve(int(rest[0]) if rest else 8001)
