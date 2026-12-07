"""Read-only adapter for the existing Agent Hub loopback API."""
import http.client
import json
from urllib.parse import urlencode

try:
    from .runner_settings import KEY, MODEL, SESSION, identifier
except ImportError:  # python local/app.py
    from runner_settings import KEY, MODEL, SESSION, identifier

MAX_BYTES = 512 * 1024
PROVIDERS = ('codex', 'claude')
STATES = frozenset(('ready', 'preparing', 'pending', 'running', 'success', 'succeeded',
                    'completed', 'failed', 'interrupted', 'cancelled', 'closed', 'blocked', 'error'))


def state(value):
    return value if isinstance(value, str) and value in STATES else 'unknown'


class Hub:
    def __init__(self, port=None, read=None):
        self.port = int(port) if isinstance(port, str) and port.isascii() and port.isdecimal() and len(port) <= 5 else port
        if type(self.port) is not int or not 1 <= self.port <= 65535:
            self.port = None
        self.read = read or self._read

    def _read(self, path):
        if self.port is None:
            raise OSError('Agent Hub port not set')
        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=1.2)
        try:
            conn.request('GET', path, headers={'Accept':'application/json'})
            response = conn.getresponse()
            if response.status != 200 or response.headers.get_content_type() != 'application/json':
                raise OSError('Agent Hub response unavailable')
            data = response.read(MAX_BYTES + 1)
            if len(data) > MAX_BYTES:
                raise OSError('Agent Hub response exceeds local limit')
            return json.loads(data)
        finally:
            conn.close()

    def _try(self, path, kind):
        try:
            value = self.read(path)
            return value if isinstance(value, kind) else None
        except (OSError, ValueError, http.client.HTTPException, OverflowError):
            return None

    def options(self):
        result = {}
        payload = self._try('/api/models', dict)
        for runner in PROVIDERS:
            row = (payload or {}).get(runner)
            if not isinstance(row, dict):
                continue
            models = row.get('options')
            seen = set()
            opts = []
            for option in models[:400] if isinstance(models, list) else []:
                if not isinstance(option, dict) or not identifier(option.get('id'), MODEL) or option['id'] in seen:
                    continue
                mid = option['id']
                label = option.get('label')
                opts.append({'id':mid, 'label':label[:120] if isinstance(label, str) and label.strip() else mid})
                seen.add(mid)
            result[runner] = {'options':opts}
        return result

    def sessions(self):
        payload = self._try('/api/manual/sessions', list)
        if payload is None:
            return None
        return [{'id': row['id'], 'status': state(row.get('status'))}
                for row in payload[:100] if isinstance(row, dict) and identifier(row.get('id'), SESSION)]

    def overview(self):
        sessions = self.sessions()
        return {'state': 'connected' if sessions is not None else 'offline',
                'models': self.options(), 'sessions': sessions or []}

    def session(self, sid):
        if not identifier(sid, SESSION):
            raise ValueError('세션 ID가 올바르지 않아요.')
        summary = self._try('/api/manual/session?' + urlencode({'id':sid}), dict)
        if summary is None:
            return {'state':'offline'}
        if summary.get('id') != sid:
            return {'state':'unavailable'}
        turn = summary.get('last_turn')
        turn_id = turn.get('id') if isinstance(turn, dict) else None
        last = self._try('/api/manual/turn?' + urlencode({'id':turn_id}), dict) if identifier(turn_id, KEY) else None
        active = state(summary.get('status'))
        reported = None
        runner = None
        if last and last.get('id') == turn_id and last.get('session_id') == sid and last.get('discussion') is not True:
            runner = last.get('agent') if last.get('agent') in PROVIDERS else None
            # The current manual API normally supplies no actual model. Never infer from catalog/default.
            if runner and identifier(last.get('actual_model'), MODEL):
                reported = last['actual_model']
        return {'state':'connected', 'status':active, 'lastStatus':state(turn.get('status')) if isinstance(turn, dict) else None,
                'runner':runner, 'model':reported}
