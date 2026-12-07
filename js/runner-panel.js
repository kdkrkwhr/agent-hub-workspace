(function () {
  'use strict';
  const byId = id => document.getElementById('runner-' + id);
  const panel = byId('panel');
  if (!panel) return;

  const roles = {pm:'PM',dev:'Dev',infra:'Infra',qa:'QA',ops:'Ops'};
  const runners = {hermes:'Hermes',codex:'Codex',claude:'Claude Code'};
  const statuses = {ready:'대기',pending:'대기',preparing:'준비 중',running:'실행 중',
    success:'완료',succeeded:'완료',completed:'완료',failed:'실패',cancelled:'취소',
    interrupted:'중단',closed:'종료',blocked:'보류',error:'오류'};
  const feedback = text => { byId('feedback').textContent = text; };
  let project = 'default', loadSeq = 0, observeSeq = 0, busy = false, ready = false;
  let settings = {roles:{},tasks:{},sessions:{}};
  let hub = {models:{},sessions:[]};
  let cards = new Map();

  function options(el, list, selected) {
    el.replaceChildren();
    list.forEach(([id, label]) => el.add(new Option(label, id)));
    if (list.some(([id]) => id === selected)) el.value = selected;
  }

  async function request(path, body) {
    const response = await fetch(path, body === undefined ? {cache:'no-store'} : {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || '요청을 처리하지 못했어요.');
    return data;
  }

  function endpoint(name, task) {
    const qs = new URLSearchParams({project});
    if (task) qs.set('task',task);
    return '/api/runner-' + name + '?' + qs.toString();
  }

  function modelOptions(group, selected) {
    const runner = byId(group + '-choice').value;
    const el = byId(group + '-model');
    const models = hub.models[runner]?.options || [];
    const list = [['','실행기 기본 모델'], ...models.map(o => [o.id,o.label])];
    el.disabled = !runner || runner === 'hermes';
    if (selected && !list.some(([id]) => id === selected)) {
      list.push([selected, selected + ' (현재 목록에 없음)']);
    }
    options(el,list,selected);
    el.title = runner === 'claude'
      ? 'Claude Code 별칭이에요. 계정별 사용 가능 여부는 실행 시 확인돼요.'
      : (!models.length && runner === 'codex' ? '현재 모델 목록을 확인할 수 없어요.' : '');
  }

  function fill(group, value) {
    options(byId(group + '-choice'),
      [['',group === 'role' ? '미지정' : '역할 기본값 사용'], ...Object.entries(runners)],value?.runner);
    modelOptions(group,value?.model);
  }

  function showRole() {
    fill('role', settings.roles[byId('role').value]);
  }

  function showTask() {
    const key = byId('task').value;
    const role = cards.get(key)?.assignee;
    const override = settings.tasks[key];
    const next = override || settings.roles[role];
    fill('task', override);
    byId('effective').textContent = key ? (next
      ? '다음 실행용 선택: ' + runners[next.runner] + ' · ' + (next.model || '실행기 기본 모델') + (override ? ' (작업별)' : ' (역할 기본값)')
      : '다음 실행용 선택: 미지정') : '작업 카드를 선택해 주세요.';
    const saved = settings.sessions[key];
    const list = [['','연결 안 함'], ...hub.sessions.map(s => [s.id,s.id + ' · ' + (statuses[s.status] || '상태 확인 필요')])];
    if (saved && !list.some(([id]) => id === saved)) list.push([saved,saved + ' (현재 목록에 없음)']);
    options(byId('session'),list,saved);
    byId('session').disabled = !key;
    observe();
  }

  async function observe() {
    const key = byId('task').value;
    const seq = ++observeSeq;
    const out = byId('observed');
    if (!key || !settings.sessions[key]) {
      out.textContent = '관측 중인 Agent Hub 세션: 없음';
      return;
    }
    out.textContent = '연결된 세션 상태를 확인하는 중…';
    try {
      const x = await request(endpoint('session',key));
      if (seq !== observeSeq) return;
      out.textContent = x.state === 'connected'
        ? '관측한 세션: ' + (statuses[x.status] || '상태 미확인') +
          (x.lastStatus ? ' · 최근 실행: ' + (statuses[x.lastStatus] || '상태 미확인') : '') +
          ' · 최근 실행기: ' + (runners[x.runner] || '미확인') + ' · 실제 모델: ' + (x.model || '미확인')
        : '연결된 세션의 상태를 확인할 수 없어요.';
    } catch {
      if (seq === observeSeq) out.textContent = '연결된 세션의 상태를 확인할 수 없어요.';
    }
  }

  async function load(selectedCard) {
    const seq = ++loadSeq;
    const key = selectedCard || byId('task').value;
    try {
      const [summary, rows] = await Promise.all([request(endpoint('overview')),request('/api/kanban').catch(() => [])]);
      if (seq !== loadSeq) return;
      hub = summary.agentHub;
      settings = summary.settings;
      ready = true;
      const values = Array.isArray(rows) ? rows : [];
      cards = new Map(values.filter(r => r && typeof r.id === 'string' && r.id).map(r => [r.id,r]));
      options(byId('task'),[['','카드 선택'], ...[...cards].map(([id,r]) => [id,(r.title || '제목 없음') + ' · ' + id])],key);
      byId('hub-state').textContent = hub.state === 'connected' ? 'Agent Hub 연결됨' : 'Agent Hub 미연결';
      showRole();
      showTask();
    } catch {
      if (seq !== loadSeq) return;
      ready = false;
      byId('hub-state').textContent = '설정 조회 실패';
      feedback('로컬 설정을 불러오지 못했어요. 새로고침해 주세요.');
    }
  }

  function selection(group) {
    const runner = byId(group + '-choice').value;
    const model = byId(group + '-model').value;
    return runner ? {runner, ...(model ? {model} : {})} : null;
  }

  async function save(group, key, value) {
    if (busy || !ready) return;
    if (!key) { feedback('작업 카드를 먼저 선택해 주세요.'); return; }
    busy = true;
    const name = project, seq = loadSeq;
    feedback('저장 중…');
    try {
      const result = await request(endpoint('settings'),{group,key,value});
      if (name !== project) return;
      if (seq !== loadSeq) { await load(); return; }
      settings = result;
      showRole();
      showTask();
      feedback('저장했어요. 실행 중인 작업에는 영향이 없어요.');
    } catch (e) {
      if (name === project) feedback(e.message || '설정을 저장하지 못했어요.');
    } finally { busy = false; }
  }

  options(byId('role'),Object.entries(roles),'pm');
  try {
    const remembered = localStorage.getItem('team-hub-runner-project');
    if (remembered && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(remembered)) project = remembered;
  } catch {}
  byId('project').value = project;
  byId('project-form').addEventListener('submit', e => {
    e.preventDefault();
    if (busy) return;
    project = byId('project').value;
    ready = false;
    ++observeSeq;
    feedback('');
    try { localStorage.setItem('team-hub-runner-project',project); } catch {}
    load();
  });
  byId('role').addEventListener('change', showRole);
  byId('task').addEventListener('change', showTask);
  ['role','task'].forEach(group => byId(group + '-choice').addEventListener('change', () => modelOptions(group)));
  byId('role-form').addEventListener('submit', e => {
    e.preventDefault();
    save('roles',byId('role').value,selection('role'));
  });
  byId('task-form').addEventListener('submit', e => {
    e.preventDefault();
    save('tasks',byId('task').value,selection('task'));
  });
  byId('session-form').addEventListener('submit', e => {
    e.preventDefault();
    save('sessions',byId('task').value,byId('session').value || null);
  });
  byId('observe').addEventListener('click', observe);
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-runner-card]');
    if (!button) return;
    document.querySelector('.navbtn[data-role="dashboard"]')?.click();
    panel.scrollIntoView({block:'start'});
    const key = button.dataset.runnerCard;
    if (cards.has(key)) { byId('task').value = key; showTask(); }
    else load(key);
    byId('task').focus({preventScroll:true});
  });
  window.refreshRunnerPanel = () => load();
})();
