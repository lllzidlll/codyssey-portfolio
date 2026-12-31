'use strict';

// 외부 라이브러리 없이 이벤트 → 상태 → 렌더링 흐름을 구성합니다.
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const safeRead = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const safeWrite = (key, value) => { try { localStorage.setItem(key, value); } catch { /* 저장이 차단된 환경에서도 현재 화면은 사용 가능 */ } };
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const isUsername = (value) => /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(value);
const state = {
  theme: safeRead('jh-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  menuOpen: false,
  repos: [],
  projectStatus: 'idle',
  projectError: '',
  language: '전체',
  username: window.PORTFOLIO_CONFIG?.githubUsername || '',
  requestId: 0,
};

const renderTheme = () => {
  const dark = state.theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#theme-toggle').setAttribute('aria-pressed', String(dark));
  $('#theme-toggle').setAttribute('aria-label', dark ? '라이트 모드 켜기' : '다크 모드 켜기');
  $('#theme-icon').textContent = dark ? '☀' : '◐';
};
const renderMenu = () => {
  $('#nav-links').classList.toggle('active', state.menuOpen);
  $('#menu-toggle').setAttribute('aria-expanded', String(state.menuOpen));
  $('#menu-toggle').setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
};
$('#theme-toggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  safeWrite('jh-theme', state.theme);
  renderTheme();
});
$('#menu-toggle').addEventListener('click', () => { state.menuOpen = !state.menuOpen; renderMenu(); });
document.addEventListener('keydown', ({ key }) => {
  if (key === 'Escape' && state.menuOpen) { state.menuOpen = false; renderMenu(); $('#menu-toggle').focus(); }
});
const motion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const typing = $('#typing-text');
if (motion() === 'smooth' && typing) {
  const text = typing.textContent;
  let position = 0;
  typing.textContent = '';
  const typeNext = () => {
    typing.textContent = text.slice(0, ++position);
    if (position < text.length) setTimeout(typeNext, 48);
  };
  typeNext();
}
$$('a[href^="#"]').forEach((link) => link.addEventListener('click', (event) => {
  const target = $(link.getAttribute('href'));
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: motion() });
  state.menuOpen = false;
  renderMenu();
}));
const updateScroll = () => {
  $('#site-header').classList.toggle('scrolled', window.scrollY >= 60);
  $('#scroll-top').hidden = window.scrollY < 300;
};
window.addEventListener('scroll', updateScroll, { passive: true });
$('#scroll-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: motion() }));
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js-ready');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) { target.classList.add('visible'); observer.unobserve(target); }
    });
  }, { threshold: 0.2 });
  $$('.reveal').forEach((element) => observer.observe(element));
}

const renderProjects = () => {
  const { projectStatus, projectError, repos, language, username } = state;
  const loading = projectStatus === 'loading';
  $('#project-grid').setAttribute('aria-busy', String(loading));
  $('#retry-button').hidden = projectStatus !== 'error';
  $('#project-status').classList.toggle('is-error', projectStatus === 'error');
  $('#project-grid').innerHTML = '';
  $('#project-filters').hidden = projectStatus !== 'success' || repos.length === 0;
  const valid = isUsername(username);
  ['#github-profile', '#github-footer'].forEach((selector) => {
    $(selector).href = valid ? `https://github.com/${encodeURIComponent(username)}` : 'https://github.com/';
  });
  if (loading) { $('#project-status').innerHTML = '<span class="spinner" aria-hidden="true"></span>프로젝트를 불러오는 중입니다…'; return; }
  if (projectStatus === 'error') { $('#project-status').textContent = `프로젝트를 불러올 수 없습니다. ${projectError}`; return; }
  if (projectStatus === 'idle') { $('#project-status').textContent = 'GitHub 계정 설정을 확인해 주세요.'; return; }
  const languages = ['전체', ...new Set(repos.map(({ language: repoLanguage }) => repoLanguage || '기타'))];
  $('#project-filters').innerHTML = languages.map((item) => `<button type="button" class="filter-button" data-language="${escapeHTML(item)}" aria-pressed="${item === language}">${escapeHTML(item)}</button>`).join('');
  const filtered = repos.filter((repo) => language === '전체' || (repo.language || '기타') === language);
  $('#project-status').textContent = filtered.length ? `${filtered.length}개의 프로젝트 · ${username}` : '표시할 프로젝트가 없습니다.';
  $('#project-grid').innerHTML = filtered.map(({ name, description, language: repoLanguage, stargazers_count, html_url }) => {
    // API 응답의 텍스트를 이스케이프하고 링크는 HTTPS github.com 주소만 허용합니다.
    const url = /^https:\/\/github\.com\//.test(html_url || '') ? html_url : `https://github.com/${encodeURIComponent(username)}`;
    return `<article class="project-card"><div class="project-top"><span>${escapeHTML(repoLanguage || '기타')}</span><span>★ ${Number(stargazers_count) || 0}</span></div><h3>${escapeHTML(name)}</h3><p>${escapeHTML(description || '저장소에서 코드와 작업 내용을 살펴보세요.')}</p><a class="text-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(name)} 저장소 새 창으로 보기">저장소 보기 ↗</a></article>`;
  }).join('');
};
const loadProjects = async () => {
  const requestId = ++state.requestId;
  state.projectStatus = 'loading'; state.language = '전체'; state.projectError = ''; renderProjects();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    // 공개 저장소를 페이지별로 모두 수집해, 저장소가 많아도 누락을 방지합니다.
    const repositories = [];
    for (let page = 1; ; page += 1) {
      const response = await fetch(`https://api.github.com/users/${encodeURIComponent(state.username)}/repos?sort=updated&per_page=100&page=${page}`, { signal: controller.signal });
      if (!response.ok) throw new Error(response.status === 404 ? '아이디를 확인해 주세요.' : response.status === 403 || response.status === 429 ? 'GitHub 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.' : `서버 응답 오류 (${response.status})`);
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error('응답 형식이 올바르지 않습니다.');
      repositories.push(...batch);
      if (batch.length < 100) break;
    }
    if (requestId !== state.requestId) return;
    state.repos = repositories;
    state.projectStatus = 'success';
  } catch (error) {
    if (requestId !== state.requestId) return;
    state.projectStatus = 'error';
    state.projectError = error.name === 'AbortError' ? '요청 시간이 초과되었습니다. 다시 시도해 주세요.' : error instanceof TypeError ? '네트워크 연결을 확인해 주세요.' : error.message;
  } finally {
    clearTimeout(timer);
    if (requestId === state.requestId) renderProjects();
  }
};
$('#retry-button').addEventListener('click', loadProjects);
$('#project-filters').addEventListener('click', ({ target }) => {
  const button = target.closest('[data-language]');
  if (!button) return;
  state.language = button.dataset.language; renderProjects();
  [...$('#project-filters').querySelectorAll('button')].find((element) => element.dataset.language === state.language)?.focus();
});

const formFields = ['name', 'email', 'message'];
const validateField = (name) => {
  const field = $(`#contact-${name}`);
  const value = field.value.trim();
  let error = '';
  if (!value) error = { name: '이름을 입력해 주세요.', email: '이메일을 입력해 주세요.', message: '메시지를 입력해 주세요.' }[name];
  else if (name === 'email' && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || !field.validity.valid)) error = '올바른 이메일 주소를 입력해 주세요.';
  else if (value.length > field.maxLength) error = `${field.maxLength}자 이하로 입력해 주세요.`;
  field.setAttribute('aria-invalid', String(Boolean(error)));
  $(`#${name}-error`).textContent = error;
  return !error;
};
formFields.forEach((name) => $(`#contact-${name}`).addEventListener('input', () => { validateField(name); $('#form-status').textContent = ''; }));
$('#contact-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const results = formFields.map((name) => validateField(name));
  if (results.every(Boolean)) { $('#form-status').textContent = '입력 확인이 완료되었습니다. 감사합니다! 학습용 폼이므로 메시지는 전송되지 않았습니다.'; }
  else { $('#form-status').textContent = ''; $(`#contact-${formFields[results.indexOf(false)]}`).focus(); }
});
renderTheme(); renderMenu(); updateScroll(); renderProjects();
if (isUsername(state.username)) loadProjects();
