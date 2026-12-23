/* 규칙 기반 프롬프트 생성기 — 화면(DOM) 코드.
   calc.js(PromptCore)의 순수 규칙 기반 템플릿 조합 로직을 불러 씁니다.
   서버 전송·외부 라이브러리·쿠키·브라우저 저장소 없음. */
(function () {
  'use strict';

  var C = window.PromptCore;
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    purpose: 'blog',
    tone: 'friendly',
    format: 'bullets',
    topic: '',
    role: '',
    context: '',
    conditions: '',
    exclude: ''
  };
  var el = {};
  var toastTimer = null;
  var lastResult = null;

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function showToast(msg, isErr) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.toggle('err', !!isErr);
    el.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 3200);
  }

  function setChipState(container, attr, activeId) {
    if (!container) return;
    var btns = container.querySelectorAll('button[' + attr + ']');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute(attr) === activeId;
      btns[i].classList.toggle('is-active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function buildPurposeChips() {
    if (!el.purposeList) return;
    for (var i = 0; i < C.PURPOSES.length; i++) {
      (function (p) {
        var b = make('button', 'chip purpose-chip', p.short);
        b.type = 'button';
        b.setAttribute('data-purpose', p.id);
        b.setAttribute('aria-pressed', 'false');
        b.title = p.label + ' — ' + p.summary;
        b.addEventListener('click', function () {
          state.purpose = p.id;
          applyPurposeLabels();
          render();
        });
        el.purposeList.appendChild(b);
      })(C.PURPOSES[i]);
    }
  }

  function buildToneChips() {
    if (!el.toneList) return;
    for (var i = 0; i < C.TONES.length; i++) {
      (function (t) {
        var b = make('button', 'chip', t.label);
        b.type = 'button';
        b.setAttribute('data-tone', t.id);
        b.setAttribute('aria-pressed', 'false');
        b.title = t.hint;
        b.addEventListener('click', function () {
          state.tone = t.id;
          render();
        });
        el.toneList.appendChild(b);
      })(C.TONES[i]);
    }
  }

  function buildFormatChips() {
    if (!el.formatList) return;
    for (var i = 0; i < C.FORMATS.length; i++) {
      (function (f) {
        var b = make('button', 'chip', f.label);
        b.type = 'button';
        b.setAttribute('data-format', f.id);
        b.setAttribute('aria-pressed', 'false');
        b.title = f.hint;
        b.addEventListener('click', function () {
          state.format = f.id;
          render();
        });
        el.formatList.appendChild(b);
      })(C.FORMATS[i]);
    }
  }

  function applyPurposeLabels() {
    var p = C.getPurpose(state.purpose) || C.PURPOSES[0];
    if (el.topicLabel && el.topicLabel.firstChild) {
      el.topicLabel.firstChild.nodeValue = '2. ' + p.primaryLabel + ' ';
    }
    if (el.topic) {
      el.topic.placeholder = p.placeholder;
      el.topic.setAttribute('aria-label', p.primaryLabel);
    }
    if (el.topicHint) {
      el.topicHint.textContent = '「' + p.primaryLabel + '」에 해당하는 내용을 적는 필수 입력란입니다. 비어 있으면 조합을 중단하고 안내를 표시합니다.';
    }
  }

  function syncInputsFromState() {
    if (el.topic) el.topic.value = state.topic;
    if (el.role) el.role.value = state.role;
    if (el.context) el.context.value = state.context;
    if (el.conditions) el.conditions.value = state.conditions;
    if (el.exclude) el.exclude.value = state.exclude;
  }

  function render() {
    if (!C) return;
    setChipState(el.purposeList, 'data-purpose', state.purpose);
    setChipState(el.toneList, 'data-tone', state.tone);
    setChipState(el.formatList, 'data-format', state.format);

    var res = C.buildPrompt(state);
    lastResult = res;

    if (res.ok) {
      if (el.promptOutput) {
        el.promptOutput.textContent = res.text;
        el.promptOutput.classList.remove('is-empty');
      }
      if (el.validationMsg) {
        el.validationMsg.hidden = true;
        el.validationMsg.textContent = '';
      }
      if (el.resultMeta) {
        el.resultMeta.textContent = res.meta.purposeLabel + ' · ' + res.meta.toneLabel + ' · ' + res.meta.formatLabel +
          ' · ' + res.meta.charCount + '자 (공백 제외 ' + res.meta.charCountNoSpace + '자)';
      }
      if (el.copyBtn) el.copyBtn.disabled = false;
      if (el.downloadBtn) el.downloadBtn.disabled = false;
    } else {
      if (el.promptOutput) {
        el.promptOutput.textContent = '필수 입력란을 채우면 여기에 조합된 프롬프트가 표시됩니다.';
        el.promptOutput.classList.add('is-empty');
      }
      if (el.validationMsg) {
        el.validationMsg.hidden = false;
        el.validationMsg.textContent = res.error;
      }
      if (el.resultMeta) {
        el.resultMeta.textContent = '조합 대기 — ' + (res.requiredLabel ? '필수 입력: ' + res.requiredLabel : '목적을 선택해 주세요.');
      }
      if (el.copyBtn) el.copyBtn.disabled = true;
      if (el.downloadBtn) el.downloadBtn.disabled = true;
    }
  }

  function copyByFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function doCopy() {
    if (!lastResult || !lastResult.ok) return;
    var text = lastResult.text;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('조합된 프롬프트 ' + text.length + '자를 복사했습니다.');
      }, function () {
        if (copyByFallback(text)) showToast('조합된 프롬프트 ' + text.length + '자를 복사했습니다.');
        else showToast('복사에 실패했습니다. 결과 창을 직접 선택해 복사해 주세요.', true);
      });
    } else if (copyByFallback(text)) {
      showToast('조합된 프롬프트 ' + text.length + '자를 복사했습니다.');
    } else {
      showToast('복사에 실패했습니다. 결과 창을 직접 선택해 복사해 주세요.', true);
    }
  }

  function doDownload() {
    if (!lastResult || !lastResult.ok) return;
    var blob = new Blob([lastResult.text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'prompt-builder-' + state.purpose + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('prompt-builder-' + state.purpose + '.txt 파일로 내려받았습니다.');
  }

  function fillExample() {
    var ex = C.getExample(state.purpose);
    if (!ex) return;
    state.tone = ex.tone;
    state.format = ex.format;
    state.topic = ex.topic;
    state.role = ex.role;
    state.context = ex.context;
    state.conditions = ex.conditions;
    state.exclude = ex.exclude;
    syncInputsFromState();
    render();
    showToast('예시 입력값을 채웠습니다. 자유롭게 고쳐 보세요.');
  }

  function clearInputs() {
    state.topic = '';
    state.role = '';
    state.context = '';
    state.conditions = '';
    state.exclude = '';
    syncInputsFromState();
    render();
  }

  function bindInput(id, key) {
    var node = $(id);
    if (!node) return;
    node.addEventListener('input', function () {
      state[key] = node.value;
      render();
    });
  }

  function init() {
    el.purposeList = $('purposeList');
    el.toneList = $('toneList');
    el.formatList = $('formatList');
    el.topicLabel = $('topicLabel');
    el.topicRequired = $('topicRequired');
    el.topicHint = $('topicHint');
    el.topic = $('topic');
    el.role = $('role');
    el.context = $('context');
    el.conditions = $('conditions');
    el.exclude = $('exclude');
    el.exampleBtn = $('exampleBtn');
    el.resetBtn = $('resetBtn');
    el.resultMeta = $('resultMeta');
    el.validationMsg = $('validationMsg');
    el.promptOutput = $('promptOutput');
    el.copyBtn = $('copyBtn');
    el.downloadBtn = $('downloadBtn');
    el.themeToggle = $('themeToggle');
    el.toast = $('toast');
    el.year = $('year');

    buildPurposeChips();
    buildToneChips();
    buildFormatChips();
    applyPurposeLabels();

    bindInput('topic', 'topic');
    bindInput('role', 'role');
    bindInput('context', 'context');
    bindInput('conditions', 'conditions');
    bindInput('exclude', 'exclude');

    if (el.exampleBtn) el.exampleBtn.addEventListener('click', fillExample);
    if (el.resetBtn) el.resetBtn.addEventListener('click', clearInputs);
    if (el.copyBtn) el.copyBtn.addEventListener('click', doCopy);
    if (el.downloadBtn) el.downloadBtn.addEventListener('click', doDownload);

    if (el.themeToggle) {
      el.themeToggle.addEventListener('click', function () {
        var root = document.documentElement;
        var dark = root.getAttribute('data-theme') === 'dark';
        if (!root.getAttribute('data-theme')) {
          dark = typeof window !== 'undefined' && window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches;
        }
        root.setAttribute('data-theme', dark ? 'light' : 'dark');
        el.themeToggle.setAttribute('aria-label', (dark ? '라이트' : '다크') + ' 테마로 전환');
      });
    }

    if (el.year) el.year.textContent = String(new Date().getFullYear());

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
