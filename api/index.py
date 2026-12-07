import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server import ApiMixin  # noqa: E402


class handler(ApiMixin, BaseHTTPRequestHandler):
    def do_POST(self):
        if not self.handle_api_post():
            self.send_error(HTTPStatus.NOT_FOUND)

    def do_GET(self):
        self.send_error(HTTPStatus.NOT_FOUND)
