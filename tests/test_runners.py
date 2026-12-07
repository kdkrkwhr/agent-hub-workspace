import json
import tempfile
import unittest
from pathlib import Path

from local.runner_settings import Store, effective
from local.runner_sources import Hub


class SettingsTest(unittest.TestCase):
    def test_defaults_overrides_and_reopen(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'runners.json'
            store = Store(path)
            self.assertEqual(effective(store.get('work'), 'dev', 'c1'), {})
            store.set('work', 'roles', 'dev', {'runner': 'codex', 'model': 'model-c'}, {'codex': {'model-c'}})
            store.set('work', 'tasks', 'c1', {'runner': 'claude'}, {})
            self.assertEqual(effective(Store(path).get('work'), 'dev', 'c1'), {'runner': 'claude'})
            self.assertEqual(effective(store.get('work'), 'dev', 'c2')['model'], 'model-c')
            self.assertEqual(effective(store.get('other'), 'dev', 'c1'), {})
            store.set('work', 'tasks', 'c1', None, {})
            self.assertEqual(effective(store.get('work'), 'dev', 'c1')['runner'], 'codex')

    def test_model_scope_and_session(self):
        with tempfile.TemporaryDirectory() as folder:
            store = Store(Path(folder)/'runners.json')
            for conf in ({'runner':'claude','model':'codex-only'}, {'runner':'hermes','model':'x'}, {'runner':'bogus'}):
                with self.assertRaises(ValueError):
                    store.set('a','roles','dev',conf,{'codex':{'codex-only'}})
            with self.assertRaises(ValueError):
                store.set('a','sessions','c1','manual-missing',{})
            store.set('a','sessions','c1','manual-x',{}, {'manual-x'})
            store.set('a','roles','dev',{'runner':'hermes'}, {})
            self.assertEqual(store.get('a')['sessions']['c1'],'manual-x')


class HubTest(unittest.TestCase):
    def test_projection(self):
        def fetch(path):
            if path == '/api/models':
                return {'codex': {'native_hint':'c', 'options':[{'id':'c','label':'C'}], 'private': 'test-secret'},
                        'claude': {'options':[{'id':'sonnet','label':'Sonnet'}]}, 'cursor': {}}
            if path == '/api/manual/sessions':
                return [{'id':'manual-x','status':'running','agent':'codex','source':'/private/source'}]
            if path.startswith('/api/manual/session?'):
                return {'id':'manual-x','status':'running','last_turn':{'id':'t-1','status':'running'},'summary':'test-secret'}
            return {'id':'t-1','session_id':'manual-x','agent':'codex','status':'running','reply':'test-secret'}
        hub = Hub(read=fetch)
        data = hub.overview()
        self.assertEqual(data['models']['codex']['options'], [{'id':'c','label':'C'}])
        self.assertNotIn('cursor', data['models'])
        self.assertNotIn('private', json.dumps(data))
        self.assertEqual(hub.session('manual-x'), {'state':'connected','status':'running','lastStatus':'running','runner':'codex','model':None})

    def test_offline_is_not_execution_failure(self):
        def offline(path):
            raise OSError()
        hub=Hub(read=offline)
        self.assertEqual(hub.session('manual-x'), {'state':'offline'})
        self.assertEqual(hub.overview()['models'], {})

    def test_missing_session_and_mixed_discussion(self):
        def fetch(path):
            if path.startswith('/api/manual/session?'):
                return {'id':'manual-x','status':'running','last_turn':{'id':'t-1','status':'running'}}
            return {'id':'t-1','session_id':'manual-x','status':'running','agent':'codex','discussion':True}
        hub=Hub(read=fetch)
        self.assertEqual(hub.session('manual-missing'), {'state':'unavailable'})
        self.assertIsNone(hub.session('manual-x')['runner'])
