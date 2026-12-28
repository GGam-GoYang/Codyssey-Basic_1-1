const menuButton = document.querySelector('#menu-toggle');
const menu = document.querySelector('#menu-links');
const navigation = document.querySelector('nav');
const desktop = window.matchMedia('(min-width: 768px)');
let menuOpen = false;

const renderMenu = () => {
  menu.classList.toggle('active', menuOpen);
  menuButton.setAttribute('aria-expanded', String(menuOpen));
  menuButton.setAttribute('aria-label', menuOpen ? '메뉴 닫기' : '메뉴 열기');
  menuButton.textContent = menuOpen ? '× 닫기' : '☰ 메뉴';
};

menuButton.hidden = false;
navigation.classList.add('enhanced');
renderMenu();

menuButton.addEventListener('click', () => {
  menuOpen = !menuOpen;
  renderMenu();
});

menu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuOpen = false;
    renderMenu();
    if (!desktop.matches) menuButton.focus();
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuOpen) {
    menuOpen = false;
    renderMenu();
    menuButton.focus();
  }
});

desktop.addEventListener('change', () => {
  menuOpen = false;
  renderMenu();
});

const themeButton = document.querySelector('#theme-toggle');
const themeKey = 'portfolio.theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let selectedTheme = null;

const currentTheme = () => selectedTheme ?? (systemTheme.matches ? 'dark' : 'light');

const renderTheme = () => {
  const theme = currentTheme();
  const root = document.documentElement;
  root.classList.add('switching-theme');
  root.dataset.theme = theme;
  const label = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;

  // 새 테마를 한 번에 적용한 뒤 호버와 스크롤 효과를 다시 켠다.
  void root.offsetWidth;
  root.classList.remove('switching-theme');
};

try {
  const saved = localStorage.getItem(themeKey);
  if (saved === 'dark' || saved === 'light') selectedTheme = saved;
} catch {
  // 저장소 접근이 제한된 경우 시스템 설정 사용
}
renderTheme();
themeButton.hidden = false;

systemTheme.addEventListener('change', () => {
  if (selectedTheme === null) renderTheme();
});

themeButton.addEventListener('click', () => {
  selectedTheme = currentTheme() === 'light' ? 'dark' : 'light';
  renderTheme();
  try {
    localStorage.setItem(themeKey, selectedTheme);
  } catch {
    // 저장할 수 없어도 현재 화면의 테마는 유지
  }
});

const contactForm = document.querySelector('#contact-form');
const fields = contactForm.querySelectorAll('[required]');
const formStatus = document.querySelector('#form-status');
let submitted = false;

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
    if (submitted) validateField(field);
  });
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitted = true;
  formStatus.textContent = '';
  fields.forEach(validateField);
  const firstError = contactForm.querySelector('[aria-invalid="true"]');
  if (firstError) {
    firstError.focus();
    return;
  }
  formStatus.textContent = '입력한 내용을 확인했습니다. 모든 항목이 올바른 형식입니다.';
});

contactForm.querySelector('button').disabled = false;

const projectList = document.querySelector('#project-list');
const projectStatus = document.querySelector('#project-status');
const retryProjects = document.querySelector('#retry-projects');
const reposUrl = 'https://api.github.com/users/GGam-GoYang/repos?sort=updated&direction=desc&per_page=6';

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

const renderProjects = (state, repos = []) => {
  const messages = {
    loading: '프로젝트를 불러오는 중…',
    success: '최근 업데이트한 저장소',
    empty: '표시할 프로젝트가 없습니다.',
    error: '프로젝트를 불러올 수 없습니다.'
  };
  projectStatus.textContent = messages[state];
  retryProjects.hidden = state !== 'error';
  projectList.replaceChildren(...repos.map(createProjectCard));
};

const loadProjects = async () => {
  renderProjects('loading');
  try {
    const response = await fetch(reposUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`GitHub API: ${response.status}`);
    const repos = await response.json();
    if (!Array.isArray(repos)) throw new Error('잘못된 저장소 목록');
    renderProjects(repos.length ? 'success' : 'empty', repos);
  } catch {
    renderProjects('error');
  }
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
