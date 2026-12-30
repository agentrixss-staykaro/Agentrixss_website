const menuButton = document.querySelector('.menu');
const navigation = document.querySelector('#primary-navigation');

function setMenuOpen(open) {
  if (!menuButton || !navigation) return;
  navigation.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

menuButton?.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});
navigation?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setMenuOpen(false);
});
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const backgroundVideos = [...document.querySelectorAll('[data-video-src]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const observesVideos = 'IntersectionObserver' in window;
function syncBackgroundVideo() {
  backgroundVideos.forEach(video => {
    if (reducedMotion.matches || document.hidden || (observesVideos && video.dataset.inView !== 'true')) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = video.dataset.videoSrc;
    video.play().catch(() => {});
  });
}
reducedMotion.addEventListener?.('change', syncBackgroundVideo);
document.addEventListener('visibilitychange', syncBackgroundVideo);
if (observesVideos) {
  const videoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => { entry.target.dataset.inView = String(entry.isIntersecting); });
    syncBackgroundVideo();
  }, { threshold: 0.12 });
  backgroundVideos.forEach(video => videoObserver.observe(video));
}
syncBackgroundVideo();

const partnerLogos = document.querySelector('.partner-logos');
if (partnerLogos && 'IntersectionObserver' in window && !reducedMotion.matches) {
  const partnerObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    partnerLogos.classList.add('partner-logos-visible');
    partnerObserver.disconnect();
  }, { threshold: 0.15 });
  partnerObserver.observe(partnerLogos);
}

document.querySelectorAll('[data-enquiry-email]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const enquiry = new FormData(form);
    const value = field => String(enquiry.get(field) || '').trim();
    const status = form.querySelector('[data-form-status]');
    const emptyField = [
      ['name', 'your full name'],
      ['country', 'your country'],
      ['description', 'a project description']
    ].find(([field]) => !value(field));
    if (emptyField) {
      const [field, label] = emptyField;
      status.textContent = `Enter ${label} to continue.`;
      form.elements.namedItem(field).focus();
      return;
    }
    const phone = value('phone');
    const dialCode = value('dialCode');
    const phoneNumber = phone && dialCode && !phone.startsWith('+') ? `${dialCode} ${phone}` : phone;
    const subject = form.dataset.enquirySubject;
    const body = [
      ['Name', value('name')],
      ['Business email', value('email')],
      ['Company', value('company')],
      ['Country', value('country')],
      ['Phone / WhatsApp', phoneNumber],
      ['Service', value('service')],
      ['Engagement', value('engagement')],
      ['Estimated budget', value('budget')],
      ['Timeline', value('timeline')],
      ['Website', value('website')],
      ['Contact consent', value('consent') ? 'Yes' : '']
    ].filter(([, fieldValue]) => fieldValue)
      .map(([label, fieldValue]) => `${label}: ${fieldValue}`)
      .concat('', value('description'))
      .join('\r\n');
    status.textContent = `If the draft does not open, send your enquiry to ${form.dataset.enquiryEmail}.`;
    window.gtag?.('event', 'enquiry_draft_open');
    window.location.href = `mailto:${form.dataset.enquiryEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  form.querySelector('button[type="submit"]').disabled = false;
});

document.querySelectorAll('[data-demo-reset]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const status = form.querySelector('[data-reset-status]');
    status.textContent = 'Demo only: no reset email was sent and no account was changed.';
    form.reset();
  });
});

