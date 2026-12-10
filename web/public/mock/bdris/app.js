(function () {
  var currentStep = 1;
  var CAPTCHA_EXPECTED = '7K4M9';

  // Simulate a React-style controlled input on #childNameBn:
  // Direct `.value = "..."` without dispatching an `input` event is reverted on blur/next!
  var controlledChildNameBn = '';
  var childNameInput = document.getElementById('childNameBn');
  if (childNameInput) {
    childNameInput.addEventListener('input', function (e) {
      controlledChildNameBn = e.target.value;
    });
    childNameInput.addEventListener('blur', function () {
      if (childNameInput.value !== controlledChildNameBn) {
        childNameInput.value = controlledChildNameBn;
      }
    });
  }

  var fileInput = document.getElementById('hospitalCertUpload');
  var fileStatus = document.getElementById('hospitalCertStatus');
  if (fileInput && fileStatus) {
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files.length > 0) {
        var f = fileInput.files[0];
        fileStatus.textContent = 'সংযুক্ত ফাইল: ' + f.name + ' (' + f.size + ' bytes)';
      } else {
        fileStatus.textContent = 'কোনো ফাইল সংযুক্ত হয়নি';
      }
    });
  }

  function showStep(stepNumber) {
    currentStep = stepNumber;
    var panels = document.querySelectorAll('.step-panel');
    panels.forEach(function (panel, idx) {
      panel.classList.toggle('active', idx + 1 === stepNumber);
    });

    var pills = document.querySelectorAll('.step-pill');
    pills.forEach(function (pill, idx) {
      var n = idx + 1;
      pill.classList.toggle('active', n === stepNumber);
      pill.classList.toggle('done', n < stepNumber);
    });

    if (stepNumber === 5) {
      renderReview();
    }
  }

  function val(id) {
    var el = document.getElementById(id);
    if (!el) return '';
    if (el.tagName === 'SELECT') {
      var opt = el.options[el.selectedIndex];
      return opt ? opt.text + ' (' + el.value + ')' : el.value;
    }
    return el.value || '';
  }

  function renderReview() {
    var table = document.getElementById('reviewSummaryTable');
    if (!table) return;
    var genderEl = document.querySelector('input[name="childGender"]:checked');
    var fileLabel =
      fileInput && fileInput.files && fileInput.files.length > 0
        ? fileInput.files[0].name
        : 'সংযুক্ত নেই';

    var rows = [
      ['বিভাগ / জেলা', val('division') + ' / ' + val('district')],
      ['উপজেলা ও কার্যালয়', val('upazila') + ' — ' + val('officeName')],
      ['শিশুর নাম (বাংলা)', controlledChildNameBn || val('childNameBn')],
      ['শিশুর নাম (English)', val('childNameEn')],
      ['জন্ম তারিখ ও লিঙ্গ', val('childDob') + ' / ' + (genderEl ? genderEl.value : '')],
      ['পিতার নাম ও এনআইডি', val('fatherNameBn') + ' (' + val('fatherNid') + ')'],
      ['মাতার নাম ও এনআইডি', val('motherNameBn') + ' (' + val('motherNid') + ')'],
      ['সংযুক্ত সনদ', fileLabel],
    ];

    table.innerHTML = rows
      .map(function (r) {
        return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>';
      })
      .join('');
  }

  document.getElementById('btnNextStep1').addEventListener('click', function () { showStep(2); });
  document.getElementById('btnPrevStep2').addEventListener('click', function () { showStep(1); });
  document.getElementById('btnNextStep2').addEventListener('click', function () { showStep(3); });
  document.getElementById('btnPrevStep3').addEventListener('click', function () { showStep(2); });
  document.getElementById('btnNextStep3').addEventListener('click', function () { showStep(4); });
  document.getElementById('btnPrevStep4').addEventListener('click', function () { showStep(3); });

  document.getElementById('btnNextStep4').addEventListener('click', function () {
    var captchaInput = document.getElementById('captchaInput');
    var errEl = document.getElementById('captchaError');
    var entered = (captchaInput.value || '').trim().toUpperCase();
    if (entered !== CAPTCHA_EXPECTED) {
      errEl.textContent = 'সঠিক ক্যাপচা কোড লিখুন (যেমন: 7K4M9)';
      return;
    }
    errEl.textContent = '';
    showStep(5);
  });

  document.getElementById('btnPrevStep5').addEventListener('click', function () { showStep(4); });

  document.getElementById('btnFinalSubmit').addEventListener('click', function () {
    var trackingEl = document.getElementById('trackingNumber');
    var rand = Math.floor(100000 + Math.random() * 900000);
    trackingEl.textContent = 'BDRIS-2026-' + rand;
    showStep(6);
  });
})();
