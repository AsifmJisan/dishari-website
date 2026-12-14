(function () {
  const VIEWS = [
    'nid-login-form',
    'nid-otp-form',
    'nid-face-verify',
    'nid-dashboard',
    'nid-correction-form',
    'nid-documents-step',
    'nid-fee-step',
    'nid-review-step',
    'nid-confirmation',
  ];

  const isHard = new URLSearchParams(window.location.search).get('hard') === '1';
  const STORAGE_KEY = 'dishari_mock_nid_state';

  function loadState() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { view: 'nid-login-form', hardRetried: false };
  }

  function saveState(next) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  function showView(viewId) {
    for (const id of VIEWS) {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', id !== viewId);
    }
    const st = loadState();
    st.view = viewId;
    saveState(st);
  }

  // Toggle optional correction groups
  const groups = ['name', 'father_name', 'mother_name', 'dob', 'blood_group', 'address'];
  for (const key of groups) {
    const chk = document.getElementById('chk-' + key);
    const grp = document.getElementById('grp-' + key);
    if (chk && grp) {
      chk.addEventListener('change', () => {
        grp.classList.toggle('hidden', !chk.checked);
      });
    }
  }

  document.getElementById('btn-login-submit')?.addEventListener('click', () => showView('nid-otp-form'));
  document.getElementById('btn-otp-submit')?.addEventListener('click', () => showView('nid-face-verify'));
  document.getElementById('btn-face-continue')?.addEventListener('click', () => showView('nid-dashboard'));
  document.getElementById('btn-go-correction')?.addEventListener('click', () => showView('nid-correction-form'));

  document.getElementById('btn-next-docs')?.addEventListener('click', () => {
    const st = loadState();
    if (isHard && !st.hardRetried) {
      st.hardRetried = true;
      saveState(st);
      document.getElementById('hard-error-banner')?.classList.remove('hidden');
      return;
    }
    if (isHard) {
      st.view = 'nid-documents-step';
      saveState(st);
      window.location.reload();
      return;
    }
    showView('nid-documents-step');
  });

  document.getElementById('btn-next-fee')?.addEventListener('click', () => showView('nid-fee-step'));
  document.getElementById('btn-pay-fee')?.addEventListener('click', () => showView('nid-review-step'));
  document.getElementById('btn-final-submit')?.addEventListener('click', () => showView('nid-confirmation'));

  // Restore saved view on load
  const initial = loadState();
  showView(initial.view || 'nid-login-form');
})();
