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
let theme = 'light';

const renderTheme = () => {
  document.documentElement.dataset.theme = theme;
  const label = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
};

try {
  if (localStorage.getItem(themeKey) === 'dark') theme = 'dark';
} catch {
  // 저장소 접근이 제한된 경우 기본 테마 사용
}
renderTheme();
themeButton.hidden = false;

themeButton.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  renderTheme();
  try {
    localStorage.setItem(themeKey, theme);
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
