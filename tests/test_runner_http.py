import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import tempfile
from threading import Thread
import unittest
from unittest.mock import patch

from local import app
from local.runner_settings import Store
from local.runner_sources import Hub


def start(handler):
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


class FakeAgentHub(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/manual/sessions':
            rows = [{'id':'manual-test','status':'running','source':'PRIVATE'}]
        elif self.path == '/api/models':
            rows = {'claude':{'options':[{'id':'sonnet','label':'Sonnet'}]}}
        elif self.path == '/api/manual/session?id=manual-test':
            rows = {'id':'manual-test','status':'running','last_turn':{'id':'t-123','status':'running'}}
        elif self.path == '/api/manual/turn?id=t-123':
            rows = {'id':'t-123','session_id':'manual-test','agent':'claude','reply':'PRIVATE'}
        else:
            self.send_response(302)
            self.send_header('Location','/api/models')
            self.end_headers()
            return
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps(rows).encode())

    def log_message(self,*args):
        pass


class RunnerHTTP(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.hub = start(FakeAgentHub)
        cls.team = start(app.Handler)

    @classmethod
    def tearDownClass(cls):
        for s in [cls.team,cls.hub]:
            s.shutdown()
            s.server_close()
        cls.temp.cleanup()

    def setUp(self):
        self.store = Store(Path(self.temp.name)/(self._testMethodName + '.json'))
        self.patch = patch.multiple(app, RUNNER_STORE=self.store, RUNNER_HUB=Hub(self.hub.server_port))
        self.patch.start()
        self.addCleanup(self.patch.stop)

    def call(self, path, body=None, headers=None):
        conn = http.client.HTTPConnection('127.0.0.1',self.team.server_port,timeout=2)
        try:
            hdr = {'Content-Type':'application/json'} if body is not None else {}
            hdr.update(headers or {})
            conn.request('POST' if body is not None else 'GET',path,
                         body=json.dumps(body) if body is not None else None,headers=hdr)
            r = conn.getresponse()
            return r.status, dict(r.headers), json.loads(r.read())
        finally:
            conn.close()

    def test_edit_is_first_party_and_json_only(self):
        req={'group':'roles','key':'dev','value':{'runner':'hermes'}}
        for headers in [{'Origin':'https://other.example'}, {'Host':'other.example'}, {'Sec-Fetch-Site':'cross-site'}]:
            code, hdr, _ = self.call('/api/runner-settings',req,headers)
            self.assertEqual(code,403)
            self.assertNotIn('Access-Control-Allow-Origin',hdr)
        self.assertEqual(self.call('/api/runner-settings',req,{'Content-Type':'text/plain'})[0],415)
        self.assertEqual(self.call('/api/runner-settings',req)[0],200)

    def test_read_and_settings_are_separate(self):
        code, hdr, overview = self.call('/api/runner-overview?project=demo')
        self.assertEqual(code,200)
        self.assertEqual(hdr['Cache-Control'],'no-store')
        self.assertNotIn('PRIVATE',json.dumps(overview))
        self.assertEqual(self.call('/api/runner-settings?project=demo',
            {'group':'sessions','key':'task-1','value':'manual-test'})[0],200)
        base='/api/runner-session?project=demo&task=task-1'
        before=self.call(base)[2]
        self.assertEqual((before['runner'],before['status'],before['model']),('claude','running',None))
        code, _, _ = self.call('/api/runner-settings?project=demo',
            {'group':'tasks','key':'task-1','value':{'runner':'hermes'}})
        self.assertEqual(code,200)
        self.assertEqual(self.call(base)[2], before)
        self.assertEqual(self.call('/api/runner-session?project=other&task=task-1')[2],{'state':'unlinked'})
        self.assertEqual(self.call('/api/runner-settings?project=demo',
            {'group':'roles','key':'dev','value':{'runner':'claude','model':'sonnet'}})[0],200)
        self.assertEqual(self.call('/api/runner-settings?project=demo',
            {'group':'roles','key':'qa','value':{'runner':'codex','model':'sonnet'}})[0],400)

    def test_agent_redirect_is_not_followed(self):
        with self.assertRaises(OSError):
            Hub(self.hub.server_port)._read('/unexpected')
