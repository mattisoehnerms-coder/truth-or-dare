# Lokaler Such-Proxy für das Pornhub-Popup.
# Holt Such-Ergebnisse von pornhub.org und gibt sie mit CORS-Freigabe weiter.
# Start: proxy.bat (oder: python proxy.py). Beenden: Strg+C.
import http.server
import urllib.parse
import urllib.request

PORT = 8766
TARGET = "https://www.pornhub.org/video/search"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0 Safari/537.36")


class Handler(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "600")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        part = urllib.parse.urlparse(self.path)
        if part.path != "/search":
            self.send_response(404)
            self._cors()
            self.end_headers()
            return
        q = urllib.parse.parse_qs(part.query).get("search", [""])[0]
        url = TARGET + "?" + urllib.parse.urlencode({"search": q})
        req = urllib.request.Request(url, headers={
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml",
            "Accept-Language": "en-US,en;q=0.9,de;q=0.8",
        })
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                data = r.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self._cors()
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:
            msg = ("proxy error: %s" % e).encode("utf-8", "replace")
            self.send_response(502)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(msg)))
            self._cors()
            self.end_headers()
            self.wfile.write(msg)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    print("Such-Proxy laeuft auf http://127.0.0.1:%d" % PORT)
    print("Fenster offen lassen. Beenden mit Strg+C.")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
