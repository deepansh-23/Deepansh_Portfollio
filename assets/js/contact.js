/* Contact modal: validation, honeypot, mailto hand-off */
import { $, $$, lockScroll, unlockScroll } from './utils.js';

const EMAIL = 'deepanshmaurya.23@gmail.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initContact() {
  const dialog = document.getElementById('contact-modal');
  if (!dialog) return;

  const form = $('[data-contact-form]', dialog);
  const formView = $('[data-view="form"]', dialog);
  const doneView = $('[data-view="done"]', dialog);
  const fallback = $('[data-fallback]', dialog);
  const restart = $('[data-restart]', dialog);

  let opener = null;

  function open(trigger) {
    document.dispatchEvent(new CustomEvent('dm:close-menu'));
    opener = trigger || document.activeElement;
    showForm();
    if (!dialog.open) dialog.showModal();
    lockScroll('modal');
    $('#cf-name', dialog)?.focus();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener('close', () => {
    unlockScroll('modal');
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    if (location.hash === '#contact') history.replaceState(null, '', location.pathname + location.search);
  });

  // click on the dimmed area (the <dialog> itself) closes
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
    if (e.target.closest('[data-close-modal]')) close();
  });

  // any element with [data-open-contact] opens the modal (links keep a mailto: href for no-JS)
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-contact]');
    if (!trigger) return;
    e.preventDefault();
    open(trigger);
  });

  if (location.hash === '#contact') open(null);

  /* ---- form ---- */
  function showForm() {
    formView.hidden = false;
    doneView.hidden = true;
  }

  function setError(field, message) {
    const wrap = field.closest('.field');
    const err = $('.field__error', wrap);
    if (message) {
      wrap.dataset.invalid = '';
      field.setAttribute('aria-invalid', 'true');
      err.textContent = message;
    } else {
      delete wrap.dataset.invalid;
      field.removeAttribute('aria-invalid');
      err.textContent = '';
    }
  }

  function validate() {
    const name = $('#cf-name', form);
    const email = $('#cf-email', form);
    const phone = $('#cf-phone', form);
    const message = $('#cf-message', form);
    let firstBad = null;
    const check = (field, msg) => {
      setError(field, msg);
      if (msg && !firstBad) firstBad = field;
    };

    check(name, name.value.trim().length < 2 ? 'Please enter your name.' : '');
    check(email, !EMAIL_RE.test(email.value.trim()) ? 'Please enter a valid email address.' : '');
    const phoneVal = phone.value.trim();
    check(phone, phoneVal && !/^[+\d][\d\s()\-]{5,}$/.test(phoneVal) ? 'Please enter a valid phone number or leave it empty.' : '');
    check(message, message.value.trim().length < 10 ? 'Please tell me a little more (at least 10 characters).' : '');

    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  $$('input, textarea', form).forEach((field) => {
    field.addEventListener('input', () => {
      if (field.closest('.field')?.dataset.invalid !== undefined) setError(field, '');
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // honeypot: humans never see this field, bots fill it. Abort silently.
    if ($('#cf-company', form).value) {
      close();
      return;
    }
    if (!validate()) return;

    const name = $('#cf-name', form).value.trim();
    const email = $('#cf-email', form).value.trim();
    const phone = $('#cf-phone', form).value.trim();
    const message = $('#cf-message', form).value.trim();

    const subject = `Portfolio enquiry from ${name}`;
    const body = [
      message,
      '',
      '--',
      `Name: ${name}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    fallback.href = href;
    formView.hidden = true;
    doneView.hidden = false;
    $('#cf-done-title', dialog).focus();
    window.location.href = href;
  });

  restart?.addEventListener('click', () => {
    form.reset();
    $$('.field', form).forEach((f) => {
      delete f.dataset.invalid;
      $('.field__error', f).textContent = '';
    });
    showForm();
    $('#cf-name', dialog).focus();
  });
}
