const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
class Element {
  constructor() {
    this.attrs = {}; this.handlers = {}; this.dataset = {}; this.value = '';
    this.textContent = ''; this.innerHTML = ''; this.maxLength = 80; this.validity = { valid: true };
    const values = new Set();
    this.classList = { add: (x) => values.add(x), contains: (x) => values.has(x), toggle: (x, force) => { const add = force ?? !values.has(x); add ? values.add(x) : values.delete(x); return add; } };
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(k, fn) { this.handlers[k] = fn; }
  focus() { this.focused = true; }
  querySelectorAll() { return []; }
}
const elements = new Map();
const element = (id) => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
const saved = new Map();
let response = { ok: true, json: async () => [] };
let called = '';
const context = vm.createContext({
  document: { documentElement: new Element(), querySelector: element, querySelectorAll: () => [], addEventListener: () => {} },
  window: { PORTFOLIO_CONFIG: { githubUsername: 'lllzidlll' }, matchMedia: () => ({ matches: false }), scrollY: 0, addEventListener: () => {}, scrollTo: () => {} },
  localStorage: { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) },
  fetch: async (url) => { called = url; return response; }, AbortController, setTimeout, clearTimeout, console
});
const run = (s) => vm.runInContext(s, context);
const flush = () => new Promise((resolve) => setImmediate(resolve));
run(fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'));
(async () => {
  await flush();
  assert.match(called, /users\/lllzidlll\/repos/);
  assert.equal(element('#project-status').textContent, '표시할 프로젝트가 없습니다.');
  console.log('PASS 공개 저장소 API 주소와 빈 목록');
  element('#theme-toggle').handlers.click();
  assert.equal(saved.get('jh-theme'), 'dark');
  assert.equal(context.document.documentElement.dataset.theme, 'dark');
  element('#theme-toggle').handlers.click();
  assert.equal(saved.get('jh-theme'), 'light');
  console.log('PASS 테마 전환과 localStorage');
  element('#menu-toggle').handlers.click();
  assert.equal(element('#menu-toggle').attrs['aria-expanded'], 'true');
  assert.equal(element('#nav-links').classList.contains('active'), true);
  element('#menu-toggle').handlers.click();
  assert.equal(element('#nav-links').classList.contains('active'), false);
  console.log('PASS 메뉴 열기와 닫기');
  context.window.scrollY = 301; run('updateScroll()');
  assert.equal(element('#scroll-top').hidden, false);
  assert.equal(element('#site-header').classList.contains('scrolled'), true);
  context.window.scrollY = 0; run('updateScroll()');
  assert.equal(element('#scroll-top').hidden, true);
  console.log('PASS 스크롤 헤더와 맨 위 버튼');
  response = { ok: true, json: async () => [{ name: '<script>alert(1)</script>', language: 'JavaScript', description: 'A & B', stargazers_count: 2, html_url: 'javascript:alert(1)' }] };
  const pending = run('loadProjects()');
  assert.equal(element('#project-grid').attrs['aria-busy'], 'true');
  await pending;
  assert.match(element('#project-grid').innerHTML, /&lt;script&gt;/);
  assert.match(element('#project-grid').innerHTML, /A &amp; B/);
  assert.doesNotMatch(element('#project-grid').innerHTML, /javascript:/);
  assert.match(element('#project-status').textContent, /1개의 프로젝트/);
  run("state.language='Python';renderProjects()");
  assert.equal(element('#project-status').textContent, '표시할 프로젝트가 없습니다.');
  console.log('PASS 로딩·성공·필터와 외부 텍스트 처리');
  response = { ok: false, status: 403 }; await run('loadProjects()');
  assert.match(element('#project-status').textContent, /요청 한도/);
  assert.equal(element('#retry-button').hidden, false);
  response = { ok: true, json: async () => [] };
  element('#retry-button').handlers.click(); await flush();
  assert.equal(element('#retry-button').hidden, true);
  console.log('PASS API 오류와 재시도');
  const submit = () => element('#contact-form').handlers.submit({ preventDefault: () => {} });
  submit();
  assert.equal(element('#contact-name').attrs['aria-invalid'], 'true');
  element('#contact-name').value = '윤정현'; element('#contact-email').value = 'wrong'; element('#contact-message').value = '안녕하세요'; submit();
  assert.match(element('#email-error').textContent, /올바른 이메일/);
  element('#contact-email').value = 'example@example.com'; submit();
  assert.match(element('#form-status').textContent, /입력 확인이 완료/);
  console.log('PASS 필수값·이메일·성공 메시지');
  element('#contact-name').handlers.input(); assert.equal(element('#form-status').textContent, '');
  console.log('PASS 입력 후 성공 상태 초기화');
  console.log('8개 검증 묶음 통과. DOM 어댑터와 가짜 API를 사용했으며 실제 화면 확인은 별도입니다.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
