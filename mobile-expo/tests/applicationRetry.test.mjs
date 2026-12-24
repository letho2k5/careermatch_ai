import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);

// Render the real component with a small hook host and mocked transport. This
// keeps retry tests offline and never writes to the shared Web database.
function mount(page, responses, applications = [], applicationId = null, options = {}) {
  const values = [];
  const dependencies = [];
  const cleanups = [];
  const requests = [];
  const withdrawals = [];
  const alerts = [];
  let index = 0;
  let effects = [];
  const react = {
    createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat() }; },
    useState(initial) {
      const slot = index++;
      if (!(slot in values)) values[slot] = initial;
      return [values[slot], next => { values[slot] = typeof next === 'function' ? next(values[slot]) : next; }];
    },
    useRef(initial) {
      const slot = index++;
      if (!(slot in values)) values[slot] = { current: initial };
      return values[slot];
    },
    useEffect(effect, deps) {
      const slot = index++;
      const old = dependencies[slot];
      if (!old || deps.some((value, i) => !Object.is(value, old[i]))) {
        if (cleanups[slot]) cleanups[slot]();
        dependencies[slot] = deps;
        effects.push(() => { cleanups[slot] = effect(); });
      }
    },
  };
  const list = async (_token, pageNumber = 1) => {
    requests.push(pageNumber);
    const result = responses.shift();
    if (result instanceof Error) throw result;
    return result;
  };
  class ApiError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
  const apiClient = { ApiError, api: {} };
  const modules = {
    react: { __esModule: true, default: react, ...react },
    'react-native': { ActivityIndicator: 'ActivityIndicator', Alert: { alert: (...args) => alerts.push(args) }, Pressable: 'Pressable', StyleSheet: { create: value => value }, TextInput: 'TextInput', View: 'View' },
    './theme/FigmaText': { __esModule: true, default: 'Text' },
    './api/client': apiClient,
    './api/applications': { createApplicationsApi: () => ({ list, detail: list, withdraw: async (token, id) => { withdrawals.push({ token, id }); if (options.withdrawError) throw new ApiError(options.withdrawError); return options.withdrawResult; } }), applicationErrorMessage: () => '' },
    './api/cvs': { createCvsApi: () => ({ list }) },
    './api/runtime': { session: { current: () => ({ accessToken: 'token', user: { role: 'STUDENT', email: '' } }) } },
  };
  const source = fs.readFileSync(require.resolve('../Apply.tsx'), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(output, { module, exports: module.exports, require: name => {
    if (!(name in modules)) throw new Error(`Unexpected module: ${name}`);
    return modules[name];
  }, console, Error });
  const props = { page, job: { id: 'job', title: 'Job', company: 'Company', salary: '' }, profile: null, applications, setApplications: update => { props.applications = typeof update === 'function' ? update(props.applications) : update; }, applicationId, setApplicationId() {}, navigate() {} };
  const render = () => {
    index = 0;
    effects = [];
    const tree = module.exports.default(props);
    effects.forEach(effect => effect());
    return tree;
  };
  render.setPage = next => { props.page = next; };
  render.requests = requests;
  render.withdrawals = withdrawals;
  render.alerts = alerts;
  render.applications = () => props.applications;
  return render;
}

function find(node, predicate) {
  if (!node || typeof node !== 'object') return undefined;
  if (predicate(node)) return node;
  for (const child of node.children || []) {
    if (Array.isArray(child)) {
      for (const nested of child) { const found = find(nested, predicate); if (found) return found; }
    } else { const found = find(child, predicate); if (found) return found; }
  }
}
const hasText = (node, text) => !!find(node, item => item.type === 'Text' && item.children.includes(text));
const retry = node => find(node, item => item.type === 'Pressable' && hasText(item, 'Thử lại'));
const flush = () => new Promise(resolve => setImmediate(resolve));

test('CV load error offers retry and then shows the returned CV', async () => {
  const render = mount('apply-cv', [new Error('network failed'), { data: [{ id: 'cv-1', originalName: 'My CV.pdf', sizeBytes: 1000, latestAnalysis: null }], page: 1, pageSize: 20, total: 1 }]);
  render();
  await flush();
  let tree = render();
  assert.ok(hasText(tree, 'Không thể tải CV'));
  assert.ok(!hasText(tree, 'Chưa có CV trong tài khoản'));
  assert.ok(retry(tree));
  retry(tree).props.onPress();
  render();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'My CV.pdf'));
  assert.ok(!hasText(tree, 'Không thể tải CV'));
});

test('application load retry fetches again and clears the previous error', async () => {
  const render = mount('applications', [new Error('network failed'), { data: [] }]);
  render();
  await flush();
  let tree = render();
  assert.ok(hasText(tree, 'Không thể tải hồ sơ'));
  assert.ok(retry(tree));
  retry(tree).props.onPress();
  render();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'Chưa có hồ sơ ứng tuyển'));
  assert.ok(!hasText(tree, 'Không thể tải hồ sơ'));
});

for (const page of ['application-detail', 'application-timeline']) {
  test(`${page} hides cached data after a failed refresh and retries`, async () => {
    const cached = { id: 'app-1', jobId: 'job-1', title: 'Cached job', company: 'Company', name: '', email: '', phone: '', university: '', availability: '', cvName: 'CV', cvSize: 0, cvId: null, cover: '', createdAt: '2026-01-01T00:00:00.000Z', status: 'SUBMITTED', history: [], interviews: [] };
    const fresh = { id: 'app-1', status: 'REVIEWING', submittedAt: '2026-01-01T00:00:00.000Z', coverLetter: null, job: { id: 'job-1', title: 'Fresh job', company: { name: 'Company' } }, cv: null, history: [], interviews: [] };
    const render = mount(page, [new Error('refresh failed'), fresh], [cached], 'app-1');
    render();
    await flush();
    let tree = render();
    assert.ok(hasText(tree, 'refresh failed'));
    assert.ok(!hasText(tree, 'Cached job'));
    assert.ok(retry(tree));
    retry(tree).props.onPress();
    render();
    await flush();
    tree = render();
    assert.ok(hasText(tree, 'Fresh job'));
    assert.ok(!hasText(tree, 'refresh failed'));
  });
}

const cvRecord = (id, originalName) => ({ id, originalName, sizeBytes: 1000, latestAnalysis: null });
const cvList = (page, data, total = 2) => ({ page, pageSize: 1, total, data });

test('CV pagination retries a failed page without losing the selected CV', async () => {
  const first = cvRecord('cv-1', 'First CV.pdf');
  const second = cvRecord('cv-2', 'Second CV.pdf');
  const render = mount('apply-cv', [cvList(1, [first]), new Error('page failed'), cvList(2, [second])]);
  render();
  await flush();
  let tree = render();
  assert.deepEqual(render.requests, [1]);
  find(tree, item => item.type === 'Pressable' && hasText(item, 'First CV.pdf')).props.onPress();
  tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Xem thêm CV')).props.onPress();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'page failed'));
  assert.equal(find(tree, item => item.type === 'Pressable' && hasText(item, 'First CV.pdf')).props.accessibilityState.checked, true);
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Thử tải thêm CV')).props.onPress();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'First CV.pdf'));
  assert.ok(hasText(tree, 'Second CV.pdf'));
  assert.ok(!hasText(tree, 'Xem thêm CV'));
  assert.deepEqual(render.requests, [1, 2, 2]);
});

test('a CV missing from its former page stays selected until found again', async () => {
  const first = cvRecord('cv-1', 'First CV.pdf');
  const selected = cvRecord('cv-2', 'Selected CV.pdf');
  const other = cvRecord('cv-3', 'Other CV.pdf');
  const render = mount('apply-cv', [cvList(1, [first]), cvList(2, [selected]), cvList(1, [first]), cvList(2, [other]), cvList(2, [selected])]);
  render();
  await flush();
  let tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Xem thêm CV')).props.onPress();
  await flush();
  tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Selected CV.pdf')).props.onPress();
  render.setPage('apply-review');
  render();
  render.setPage('apply-cv');
  render();
  await flush();
  tree = render();
  const cached = find(tree, item => item.type === 'Pressable' && hasText(item, 'Selected CV.pdf'));
  assert.equal(cached.props.accessibilityState.checked, true);
  assert.equal(cached.props.disabled, true);
  assert.equal(find(tree, item => item.type === 'Pressable' && hasText(item, 'Tiếp tục: Xem lại hồ sơ  →')).props.disabled, true);
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Xem thêm CV')).props.onPress();
  await flush();
  tree = render();
  assert.equal(find(tree, item => item.type === 'Pressable' && hasText(item, 'Selected CV.pdf')).props.accessibilityState.checked, true);
  assert.equal(find(tree, item => item.type === 'Pressable' && hasText(item, 'Tiếp tục: Xem lại hồ sơ  →')).props.disabled, false);
  assert.deepEqual(render.requests, [1, 2, 1, 2, 2]);
});

test('loading another page does not overwrite a newer CV selection', async () => {
  const first = cvRecord('cv-1', 'First CV.pdf');
  const second = cvRecord('cv-2', 'Second CV.pdf');
  let finishPage;
  const pending = new Promise(resolve => { finishPage = resolve; });
  const render = mount('apply-cv', [{ page: 1, pageSize: 2, total: 3, data: [first, second] }, pending]);
  render();
  await flush();
  let tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'First CV.pdf')).props.onPress();
  tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Xem thêm CV')).props.onPress();
  tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Second CV.pdf')).props.onPress();
  render();
  finishPage({ page: 2, pageSize: 2, total: 3, data: [first] });
  await flush();
  tree = render();
  assert.equal(find(tree, item => item.type === 'Pressable' && hasText(item, 'Second CV.pdf')).props.accessibilityState.checked, true);
  assert.equal(find(tree, item => item.type === 'Pressable' && hasText(item, 'First CV.pdf')).props.accessibilityState.checked, false);
});

test('withdraw keeps cached CV and interviews when the detail refresh fails', async () => {
  const original = { id: 'app-1', status: 'SUBMITTED', submittedAt: '2026-01-01T00:00:00.000Z', coverLetter: null, job: { id: 'job-1', title: 'Job', company: { name: 'Company' } }, cv: { id: 'cv-1', originalName: 'Original CV.pdf', sizeBytes: 1000 }, history: [], interviews: [{ id: 'interview-1', status: 'CANCELLED', scheduledAt: '2026-02-01T00:00:00.000Z' }] };
  const updated = { ...original, status: 'WITHDRAWN' };
  const render = mount('application-detail', [original, new Error('network failed'), updated], [], 'app-1', { withdrawResult: { id: 'app-1', status: 'WITHDRAWN' } });
  render();
  await flush();
  let tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Rút hồ sơ ứng tuyển')).props.onPress();
  render.alerts[0][2][1].onPress();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'Hồ sơ đã được rút, nhưng chưa tải được chi tiết mới. Hãy thử tải lại.'));
  assert.equal(render.applications()[0].status, 'WITHDRAWN');
  assert.equal(render.applications()[0].cvName, 'Original CV.pdf');
  assert.equal(render.applications()[0].interviews[0].id, 'interview-1');
  assert.equal(render.withdrawals.length, 1);
  retry(tree).props.onPress();
  render();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'Original CV.pdf'));
  assert.equal(render.withdrawals.length, 1);
});

test('an uncertain withdraw outcome requires a detail refresh and never retries the POST', async () => {
  const original = { id: 'app-1', status: 'SUBMITTED', submittedAt: '2026-01-01T00:00:00.000Z', coverLetter: null, job: { id: 'job-1', title: 'Job', company: { name: 'Company' } }, cv: null, history: [], interviews: [] };
  const render = mount('application-detail', [original, { ...original, status: 'WITHDRAWN' }], [], 'app-1', { withdrawError: 'timeout' });
  render();
  await flush();
  let tree = render();
  find(tree, item => item.type === 'Pressable' && hasText(item, 'Rút hồ sơ ứng tuyển')).props.onPress();
  render.alerts[0][2][1].onPress();
  await flush();
  tree = render();
  assert.ok(hasText(tree, 'Chưa xác định được kết quả rút hồ sơ. Hãy tải lại chi tiết trước khi thử lại.'));
  assert.equal(render.withdrawals.length, 1);
  retry(tree).props.onPress();
  render();
  await flush();
  render();
  assert.equal(render.applications()[0].status, 'WITHDRAWN');
  assert.equal(render.withdrawals.length, 1);
});
