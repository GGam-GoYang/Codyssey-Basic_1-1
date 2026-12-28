// 여러 이벤트와 렌더링 함수가 함께 쓰는 값만 한 곳에서 관리합니다.
const STATE = {
  menuOpen: false,
  selectedTheme: null,
  submitted: false,
  sending: false,
  projects: [],
  projectStatus: 'loading',
  projectError: '',
  selectedLanguage: '전체'
};

const typeGreeting = () => {
  const greeting = document.querySelector('#greeting');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  // 원문으로 줄 높이를 확보하고 화면 낭독기에는 한 번만 전달
  const fullText = document.createElement('span');
  fullText.classList.add('full-text');
  fullText.textContent = greeting.textContent;
  const typed = document.createElement('span');
  typed.setAttribute('aria-hidden', 'true');
  greeting.replaceChildren(fullText, typed);

  let index = 0;
  const timer = setInterval(() => {
    index += 1;
    if (motion.matches || index >= fullText.textContent.length) {
      clearInterval(timer);
      greeting.textContent = fullText.textContent;
      return;
    }
    typed.textContent = fullText.textContent.slice(0, index);
  }, 55);
};

typeGreeting();

const menuButton = document.querySelector('#menu-toggle');
const menu = document.querySelector('#menu-links');
const navigation = document.querySelector('nav');
const desktop = window.matchMedia('(min-width: 768px)');

const renderMenu = () => {
  menu.classList.toggle('active', STATE.menuOpen);
  menuButton.setAttribute('aria-expanded', String(STATE.menuOpen));
  menuButton.setAttribute('aria-label', STATE.menuOpen ? '메뉴 닫기' : '메뉴 열기');
  menuButton.textContent = STATE.menuOpen ? '× 닫기' : '☰ 메뉴';
};

menuButton.hidden = false;
navigation.classList.add('enhanced');
renderMenu();

menuButton.addEventListener('click', () => {
  STATE.menuOpen = !STATE.menuOpen;
  renderMenu();
});

menu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    STATE.menuOpen = false;
    renderMenu();
    if (!desktop.matches) menuButton.focus();
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && STATE.menuOpen) {
    STATE.menuOpen = false;
    renderMenu();
    menuButton.focus();
  }
});

desktop.addEventListener('change', () => {
  STATE.menuOpen = false;
  renderMenu();
});

const themeButton = document.querySelector('#theme-toggle');
const themeKey = 'portfolio.theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

const currentTheme = () => STATE.selectedTheme ?? (systemTheme.matches ? 'dark' : 'light');

const renderTheme = () => {
  const theme = currentTheme();
  const root = document.documentElement;
  root.classList.add('switching-theme');
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  const label = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;

  // 새 테마를 한 번에 적용한 뒤 호버와 스크롤 효과를 다시 켠다.
  void root.offsetWidth;
  root.classList.remove('switching-theme');
};

try {
  const saved = localStorage.getItem(themeKey);
  if (saved === 'dark' || saved === 'light') STATE.selectedTheme = saved;
} catch {
  // 저장소 접근이 제한된 경우 시스템 설정 사용
}
renderTheme();
themeButton.hidden = false;

systemTheme.addEventListener('change', () => {
  if (STATE.selectedTheme === null) renderTheme();
});

themeButton.addEventListener('click', () => {
  STATE.selectedTheme = currentTheme() === 'light' ? 'dark' : 'light';
  renderTheme();
  try {
    localStorage.setItem(themeKey, STATE.selectedTheme);
  } catch {
    // 저장할 수 없어도 현재 화면의 테마는 유지
  }
});

const contactForm = document.querySelector('#contact-form');
const fields = contactForm.querySelectorAll('[required]');
const formStatus = document.querySelector('#form-status');
const submitButton = contactForm.querySelector('button');
const formId = contactForm.dataset.formId;
const canSend = /^[a-z0-9]+$/i.test(formId);
if (canSend) {
  document.querySelector('#contact-notice').textContent = '이름, 이메일, 메시지를 Formspree를 통해 전송합니다.';
  submitButton.textContent = '보내기';
}

const getError = (field) => {
  if (!field.value.trim()) {
    return {
      name: '이름을 입력해 주세요.',
      email: '이메일을 입력해 주세요.',
      message: '메시지를 입력해 주세요.'
    }[field.id];
  }
  if (field.type === 'email' && (field.validity.typeMismatch || !/@[^@]+\.[^@]+$/.test(field.value))) {
    return '이메일 형식을 확인해 주세요. 예: name@example.com';
  }
  return '';
};

const validateField = (field) => {
  const error = getError(field);
  field.setAttribute('aria-invalid', String(Boolean(error)));
  document.querySelector(`#${field.id}-error`).textContent = error;
};

fields.forEach((field) => {
  field.addEventListener('input', () => {
    formStatus.textContent = '';
    if (STATE.submitted) validateField(field);
  });
});

const setSending = (sending) => {
  STATE.sending = sending;
  submitButton.disabled = STATE.sending;
  fields.forEach((field) => { field.readOnly = STATE.sending; });
};

contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (STATE.sending) return;
  STATE.submitted = true;
  formStatus.textContent = '';
  fields.forEach(validateField);
  const firstError = contactForm.querySelector('[aria-invalid="true"]');
  if (firstError) {
    firstError.focus();
    return;
  }
  if (!canSend) {
    formStatus.textContent = '입력한 내용을 확인했습니다. 모든 항목이 올바른 형식입니다.';
    return;
  }

  setSending(true);
  formStatus.textContent = '전송 중…';
  try {
    const response = await fetch(`https://formspree.io/f/${formId}`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(contactForm),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error('문의 전송 실패');
    contactForm.reset();
    STATE.submitted = false;
    formStatus.textContent = '문의가 접수됐습니다.';
  } catch {
    formStatus.textContent = '전송을 확인하지 못했습니다. 입력 내용은 그대로 남아 있습니다.';
  } finally {
    setSending(false);
  }
});

setSending(false);

const projectList = document.querySelector('#project-list');
const projectStatus = document.querySelector('#project-status');
const projectCount = document.querySelector('#project-count');
const retryProjects = document.querySelector('#retry-projects');
const reposUrl = 'https://api.github.com/users/GGam-GoYang/repos?sort=updated&direction=desc&per_page=100';

// 2026-12-28 GitHub 공개 응답에서 확인한 목록. 첫 방문에도 외부 요청 없이 표시합니다.
const savedProjects = [
  { name: 'Codyssey-Basic_1-1', description: 'AI/SW Basic 1-1 portfolio starter', language: 'JavaScript' },
  { name: 'Codyssey-E1-3', description: null, language: 'Python' },
  { name: 'Codyssey-E1-2', description: null, language: 'Python' },
  { name: 'Codyssey-E1-1', description: 'Codyssey E1-1 Personal Mission', language: 'HTML' }
];

const createProjectCard = ({ name, description, language }) => {
  const card = document.createElement('article');
  card.innerHTML = `
    <h3><a></a></h3>
    <p></p>
    <small></small>
  `;
  const link = card.querySelector('a');
  link.href = `https://github.com/GGam-GoYang/${encodeURIComponent(name)}`;
  link.textContent = name;
  card.querySelector('p').textContent = description || '설명 없음';
  card.querySelector('small').textContent = language || '언어 정보 없음';
  return card;
};

const projectFilters = document.querySelector('#project-filters');
const languageOf = (repo) => repo.language || '언어 정보 없음';

const renderProjectList = () => {
  const { projects, selectedLanguage } = STATE;
  const visible = selectedLanguage === '전체'
    ? projects
    : projects.filter((repo) => languageOf(repo) === selectedLanguage);

  projectFilters.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === selectedLanguage));
  });
  projectList.replaceChildren(...visible.map(createProjectCard));
  return visible.length;
};

projectFilters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-language]');
  if (!button) return;
  STATE.selectedLanguage = button.dataset.language;
  const count = renderProjectList();
  projectCount.textContent = `${STATE.selectedLanguage} · ${count}개 저장소`;
});

const renderProjectStatus = () => {
  const messages = {
    loading: '저장된 목록을 표시하고 있습니다. 최신 프로젝트를 불러오는 중…',
    success: '최근 업데이트한 코디세이 저장소',
    empty: '표시할 코디세이 프로젝트가 없습니다.',
    error: `최신 프로젝트를 불러올 수 없습니다. ${STATE.projectError} 2026. 12. 28. 기준 목록입니다.`
  };
  retryProjects.hidden = STATE.projectStatus !== 'error';
  projectStatus.textContent = messages[STATE.projectStatus];
};

const renderProjects = () => {
  renderProjectStatus();
  projectFilters.hidden = STATE.projects.length === 0;
  projectCount.textContent = '';
  if (STATE.projects.length) {
    const languages = [...new Set(STATE.projects.map(languageOf))].sort();
    const buttons = ['전체', ...languages].map((language) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.language = language;
      button.textContent = language;
      return button;
    });
    projectFilters.replaceChildren(...buttons);
    if (!buttons.some((button) => button.dataset.language === STATE.selectedLanguage)) {
      STATE.selectedLanguage = '전체';
    }
    const count = renderProjectList();
    if (STATE.selectedLanguage !== '전체') {
      projectCount.textContent = `${STATE.selectedLanguage} · ${count}개 저장소`;
    }
  } else {
    projectFilters.replaceChildren();
    projectList.replaceChildren();
  }
};

const loadProjects = async () => {
  STATE.projects = savedProjects;
  STATE.projectStatus = 'loading';
  STATE.projectError = '';
  renderProjects();
  try {
    const response = await fetch(reposUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      const limited = response.status === 429 ||
        (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0');
      STATE.projectError = limited
        ? 'GitHub 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.'
        : `GitHub 응답 오류(HTTP ${response.status})입니다.`;
      STATE.projectStatus = 'error';
      renderProjectStatus();
      return;
    }
    const repos = await response.json();
    if (!Array.isArray(repos)) throw new Error('잘못된 저장소 목록');
    // 언어 필터와 카드가 같은 코디세이 목록을 사용하도록 먼저 선별합니다.
    STATE.projects = repos.filter((repo) => /^codyssey-/i.test(repo?.name)).slice(0, 6);
    STATE.projectStatus = STATE.projects.length ? 'success' : 'empty';
  } catch (error) {
    STATE.projectStatus = 'error';
    if (error.name === 'TimeoutError') {
      STATE.projectError = 'GitHub 응답 시간이 초과됐습니다.';
    } else if (error instanceof TypeError) {
      STATE.projectError = 'GitHub에 연결하지 못했습니다. 네트워크 상태를 확인해 주세요.';
    } else {
      STATE.projectError = '저장소 목록을 읽지 못했습니다.';
    }
    renderProjectStatus();
    return;
  }
  renderProjects();
};

retryProjects.addEventListener('click', loadProjects);

const topButton = document.querySelector('#back-to-top');
const header = document.querySelector('header');

const sectionLinks = [...menu.querySelectorAll('a')];
const linkedSections = sectionLinks.map((link) => document.querySelector(link.hash));

const renderScroll = () => {
  if (window.scrollY >= 60) navigation.classList.add('scrolled');
  else navigation.classList.remove('scrolled');
  topButton.hidden = window.scrollY < 300;

  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const current = atEnd
    ? sectionLinks.findIndex((link) => link.hash === (location.hash === '#footer' ? '#footer' : '#contact'))
    : linkedSections.findLastIndex((section) => section.getBoundingClientRect().top <= 100);
  sectionLinks.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
};

window.addEventListener('scroll', renderScroll, { passive: true });
window.addEventListener('resize', renderScroll);
window.addEventListener('hashchange', renderScroll);
new ResizeObserver(renderScroll).observe(document.querySelector('main'));
renderScroll();

topButton.addEventListener('click', () => {
  header.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
});

const revealThreshold = 0.2;
const sectionObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(({ target, intersectionRatio }) => {
    if (intersectionRatio >= revealThreshold) {
      target.classList.add('entered');
      observer.unobserve(target);
    }
  });
}, { threshold: revealThreshold });

document.querySelectorAll('main section:not(#contact)').forEach((section) => {
  sectionObserver.observe(section);
});

// 카드가 채워진 뒤 연락 영역의 실제 위치를 기준으로 감지
loadProjects().then(() => {
  sectionObserver.observe(document.querySelector('#contact'));
});
