"""Local dev server for Deepansh Maurya's portfolio.

Usage:
    python run.py
"""
from __future__ import annotations

import functools
import http.server
import os
import socket
import sys
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEFAULT_PORT = 8000


def find_free_port(start: int = DEFAULT_PORT) -> int:
    for port in range(start, start + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return 0


def main() -> None:
    os.chdir(ROOT)
    port = int(sys.argv[1]) if len(sys.argv) > 1 else find_free_port(DEFAULT_PORT)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        actual_port = httpd.server_address[1]
        url = f"http://localhost:{actual_port}/"
        print(f"\n  Portfolio running at: {url}")
        print("  Press Ctrl+C to stop.\n")
        try:
            webbrowser.open(url)
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n  Server stopped.")


if __name__ == "__main__":
    main()
