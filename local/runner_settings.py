"""Local preferences only. No execution or scheduler integration."""
import json
import os
from pathlib import Path
import re
import tempfile
import threading

ROLES = frozenset(('pm', 'dev', 'infra', 'qa', 'ops'))
RUNNERS = frozenset(('hermes', 'codex', 'claude'))
KEY = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,79}')
SESSION = re.compile(r'manual-[A-Za-z0-9_-]{1,75}')
MODEL = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}')


def identifier(value, rule=KEY):
    return isinstance(value, str) and rule.fullmatch(value) is not None


def effective(project, role, task):
    return project['tasks'].get(task, project['roles'].get(role, {}))


class Store:
    def __init__(self, path):
        self.path = Path(path)
        self.lock = threading.Lock()

    def _load(self):
        try:
            with self.path.open(encoding='utf-8') as stream:
                return json.load(stream)
        except FileNotFoundError:
            return {}

    def get(self, project):
        if not identifier(project):
            raise ValueError('프로젝트 ID는 영문·숫자·점·밑줄·하이픈만 사용할 수 있어요.')
        with self.lock:
            return self._load().get(project, {'roles': {}, 'tasks': {}, 'sessions': {}})

    def set(self, project, group, key, choice, models, sessions=frozenset()):
        if not identifier(project) or not identifier(key) or group not in ('roles', 'tasks', 'sessions'):
            raise ValueError('프로젝트, 역할 또는 작업 ID가 올바르지 않아요.')
        if group == 'roles' and key not in ROLES:
            raise ValueError('지원하지 않는 역할이에요.')
        if group == 'sessions' and choice is not None:
            if not identifier(choice, SESSION) or choice not in sessions:
                raise ValueError('세션에 연결할 수 없어요. Agent Hub 연결을 확인해 주세요.')
        elif choice is not None:
            if not isinstance(choice, dict) or set(choice) - {'runner', 'model'}:
                raise ValueError('실행기 선택이 올바르지 않아요.')
            runner = choice.get('runner')
            model = choice.get('model')
            if not isinstance(runner, str) or runner not in RUNNERS:
                raise ValueError('지원하지 않는 실행기예요.')
            if model is not None and (runner == 'hermes' or not identifier(model, MODEL)
                                      or model not in models.get(runner, ())):
                raise ValueError('현재 모델 목록에서 선택하거나 실행기 기본 모델을 사용해 주세요.')
            choice = {'runner': runner, **({'model': model} if model is not None else {})}

        with self.lock:
            data = self._load()
            current = data.setdefault(project, {'roles': {}, 'tasks': {}, 'sessions': {}})
            if choice is None:
                current[group].pop(key, None)
            else:
                current[group][key] = choice
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=self.path.parent,
                                             delete=False) as stream:
                temp = Path(stream.name)
                try:
                    json.dump(data, stream, ensure_ascii=False, indent=2)
                    stream.flush()
                    os.fsync(stream.fileno())
                except BaseException:
                    stream.close()
                    temp.unlink(missing_ok=True)
                    raise
            try:
                os.replace(temp, self.path)
            finally:
                temp.unlink(missing_ok=True)
            return current
