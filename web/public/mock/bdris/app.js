(function () {
  var isHardMode = new URLSearchParams(window.location.search).get('hard') === '1';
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
  document.getElementById('btnNextStep2').addEventListener('click', function () {
    if (isHardMode) {
      var saved = {};
      document.querySelectorAll('input, select, textarea').forEach(function (el) {
        if (!el.id) return;
        if (el.type === 'radio') {
          if (el.checked) saved['radio_' + el.name] = el.value;
        } else if (el.type !== 'file') {
          saved[el.id] = el.value;
        }
      });
      sessionStorage.setItem('mock_bdris_hard_state', JSON.stringify(saved));
      sessionStorage.setItem('mock_bdris_hard_step', '3');
      window.location.reload();
      return;
    }
    showStep(3);
  });
  document.getElementById('btnPrevStep3').addEventListener('click', function () { showStep(2); });
  document.getElementById('btnNextStep3').addEventListener('click', function () {
    if (isHardMode) {
      var fatherInput = document.getElementById('fatherNameBn');
      if (fatherInput && !fatherInput.value.trim()) {
        fatherInput.setAttribute('aria-invalid', 'true');
        var err = document.getElementById('hardStep3Error');
        if (!err) {
          err = document.createElement('div');
          err.id = 'hardStep3Error';
          err.className = 'invalid-feedback';
          err.style.color = '#C8102E';
          err.textContent = 'পিতার নাম (বাংলা) আবশ্যক';
          fatherInput.parentElement.appendChild(err);
        }
        return;
      }
    }
    showStep(4);
  });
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
    sessionStorage.removeItem('mock_bdris_hard_state');
    sessionStorage.removeItem('mock_bdris_hard_step');
    showStep(6);
  });

  if (isHardMode) {
    // 1. Dependent dropdown with 1.5s loading delay on #division -> #district (with 2 plausible Dhaka options)
    var divisionEl = document.getElementById('division');
    var districtEl = document.getElementById('district');
    if (divisionEl && districtEl) {
      var hardDistrictHtml =
        '<option value="">নির্বাচন করুন</option>' +
        '<option value="dhaka-north">ঢাকা উত্তর</option>' +
        '<option value="dhaka-south">ঢাকা দক্ষিণ</option>' +
        '<option value="gazipur">গাজীপুর</option>';
      districtEl.innerHTML = '<option value="">বিভাগ নির্বাচন করুন</option>';
      divisionEl.addEventListener('change', function () {
        districtEl.innerHTML = '<option value="">লোড হচ্ছে...</option>';
        setTimeout(function () {
          districtEl.innerHTML = hardDistrictHtml;
        }, 1500);
      });
    }

    // 2. Readonly date picker on #childDob
    var dobEl = document.getElementById('childDob');
    if (dobEl) {
      dobEl.readOnly = true;
    }

    // 3. File size limit on #hospitalCertUpload (5MB)
    if (fileInput) {
      fileInput.setAttribute('data-max-bytes', '5242880');
    }

    // 4. Restore state after Step 2 -> Step 3 full page reload
    var savedStep = sessionStorage.getItem('mock_bdris_hard_step');
    var savedRaw = sessionStorage.getItem('mock_bdris_hard_state');
    if (savedRaw) {
      try {
        var savedObj = JSON.parse(savedRaw);
        Object.keys(savedObj).forEach(function (k) {
          if (k.indexOf('radio_') === 0) {
            var rName = k.slice(6);
            var r = document.querySelector('input[name="' + rName + '"][value="' + savedObj[k] + '"]');
            if (r) r.checked = true;
          } else {
            var el = document.getElementById(k);
            if (el) el.value = savedObj[k];
          }
        });
        if (savedObj.childNameBn) controlledChildNameBn = savedObj.childNameBn;
      } catch (e) {}
    }
    if (savedStep) {
      showStep(Number(savedStep));
    }
  }
})();
