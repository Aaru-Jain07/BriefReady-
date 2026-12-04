#!/usr/bin/env python3
"""BriefReady dev server — run:  python dev_server.py
1. Downloads the real photos + world coastlines the first time (needs internet once; skipped if already there).
2. Starts the full backend (server/server.js) with Node and opens the site in your browser.
If Node.js is not installed, it serves the website with Python instead (offline mode: everything runs in the
browser — no server accounts, live data, translation service or alerts)."""
import os, shutil, subprocess, sys, threading, time, webbrowser, http.server, socketserver, functools, importlib.util

ROOT = os.path.dirname(os.path.abspath(__file__))
import socket


def free_port(start):
    """If an older BriefReady (or anything else) is still running on the port, use the next free one
    so you never end up looking at an old version."""
    for p in range(start, start + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", p)); return p
            except OSError:
                if p == start:
                    print("Port %d is busy (an old BriefReady window may still be open) - using another port." % p)
    return start


PORT = free_port(int(os.environ.get("PORT", "8787")))
URL = "http://localhost:%d" % PORT


def assets():
    try:
        spec = importlib.util.spec_from_file_location("fetch", os.path.join(ROOT, "others", "fetch_briefready_photos.py"))
        mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
        print("Checking photos and map data...")
        mod.ensure_assets()
    except Exception as e:
        print("  (skipped asset download:", e, ")")


def open_browser():
    time.sleep(1.8)
    webbrowser.open(URL)


def main():
    if "--no-fetch" not in sys.argv:
        assets()
    node = shutil.which("node")
    threading.Thread(target=open_browser, daemon=True).start()
    if node:
        print("Starting BriefReady backend with Node at", URL, "(Ctrl+C to stop)")
        env = dict(os.environ, PORT=str(PORT))
        try:
            return subprocess.call([node, os.path.join(ROOT, "server", "server.js")], cwd=ROOT, env=env)
        except KeyboardInterrupt:
            return 0
    print("Node.js not found - serving the website only (offline mode) at", URL)
    print("Install Node.js LTS from nodejs.org for the full backend. Ctrl+C to stop.")
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(ROOT, "public"))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
