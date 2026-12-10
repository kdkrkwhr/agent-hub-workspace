/* Agent Hub — 공개 데모 스크립트
   서버 없이 동작하는 정적 데모입니다. 모든 버튼은 안내만 하고 실제 실행은 하지 않습니다. */
(function () {
  "use strict";

  /* ── 토스트 ───────────────────────────────────────────── */
  var host = document.getElementById("toast-host");

  function toast(message) {
    if (!host || !message) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    host.appendChild(el);
    // 다음 프레임에 show 를 붙여 전환 효과를 준다.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { el.classList.add("show"); });
    });
    window.setTimeout(function () {
      el.classList.remove("show");
      window.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 260);
    }, 4200);
  }

  /* ── 역할별 제공자·모델 ──────────────────────────────── */
  var MODELS = {
    anthropic: ["opus", "sonnet", "haiku"],
    openai: ["gpt-6-astra", "gpt-5.6-terra"]
  };

  var INITIAL = {
    pm: { provider: "anthropic", model: "opus" },
    dev: { provider: "openai", model: "gpt-6-astra" },
    infra: { provider: "anthropic", model: "sonnet" },
    qa: { provider: "anthropic", model: "opus" },
    ops: { provider: "openai", model: "gpt-5.6-terra" }
  };

  function providerKey(label) {
    return label.indexOf("Anthropic") === 0 ? "anthropic" : "openai";
  }

  function fillModels(role, providerLabel, keepModel) {
    var modelSelect = document.querySelector('.role-model[data-role="' + role + '"]');
    if (!modelSelect) return null;
    var models = MODELS[providerKey(providerLabel)] || [];
    modelSelect.textContent = "";
    models.forEach(function (name) {
      var opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      modelSelect.appendChild(opt);
    });
    if (keepModel && models.indexOf(keepModel) !== -1) {
      modelSelect.value = keepModel;
    }
    return models[0] || null;
  }

  Array.prototype.forEach.call(document.querySelectorAll(".role-prov"), function (select) {
    var role = select.getAttribute("data-role");
    var initial = INITIAL[role];
    if (initial) {
      Array.prototype.forEach.call(select.options, function (opt) {
        if (providerKey(opt.value) === initial.provider) { select.value = opt.value; }
      });
    }
    fillModels(role, select.value, initial ? initial.model : null);

    select.addEventListener("change", function () {
      fillModels(role, select.value, null);
    });
  });

  /* ── 안내만 하는 버튼 ────────────────────────────────── */
  Array.prototype.forEach.call(document.querySelectorAll("[data-toast]"), function (btn) {
    btn.addEventListener("click", function () {
      toast(btn.getAttribute("data-toast"));
    });
  });

  /* ── 지시서 글자 수 ──────────────────────────────────── */
  var brief = document.getElementById("brief");
  var briefCount = document.getElementById("brief-count");
  if (brief && briefCount) {
    var syncCount = function () {
      briefCount.textContent = brief.value.length.toLocaleString("ko-KR") + " / 32,000자";
    };
    brief.addEventListener("input", syncCount);
    syncCount();
  }

  /* ── 지시서 접기/펼치기 ──────────────────────────────── */
  var threadToggle = document.getElementById("thread-toggle");
  var threadHidden = document.getElementById("thread-hidden");
  if (threadToggle && threadHidden) {
    threadToggle.addEventListener("click", function () {
      var open = threadHidden.hidden;
      threadHidden.hidden = !open;
      threadToggle.setAttribute("aria-expanded", open ? "true" : "false");
      threadToggle.textContent = (open ? "▾ " : "▸ ") + "업무 요청자의 지시서";
    });
  }

  /* ── 받을 에이전트 선택 ─────────────────────────────── */
  Array.prototype.forEach.call(document.querySelectorAll('input[name="recip"]'), function (box) {
    box.addEventListener("change", function () {
      var label = box.closest(".recip");
      if (!label) return;
      label.classList.toggle("on-qa", box.checked && box.value === "QA");
    });
  });

  /* ── 메시지 보내기 (예시 응답) ───────────────────────── */
  var thread = document.getElementById("thread");
  var compose = document.getElementById("compose");
  var send = document.getElementById("send");

  var REPLY = "두 경우 모두 자동 테스트로 확인했습니다. 결과가 없으면 ‘다른 검색어로 찾아보세요’ 안내가 표시되고, " +
              "결과가 있으면 기존 책 제목이 그대로 나옵니다. 회귀 테스트 2개 모두 통과했습니다.";

  function addMessage(kind, badgeClass, badgeText, metaText, text) {
    if (!thread) return;
    var wrap = document.createElement("div");
    wrap.className = "msg " + kind;

    var meta = document.createElement("div");
    meta.className = "msg-meta";

    var badge = document.createElement("span");
    badge.className = "who-badge " + badgeClass;
    badge.textContent = badgeText;
    meta.appendChild(badge);

    var metaSpan = document.createElement("span");
    metaSpan.textContent = metaText;
    meta.appendChild(metaSpan);

    var bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;

    wrap.appendChild(meta);
    wrap.appendChild(bubble);
    thread.appendChild(wrap);
    wrap.scrollIntoView({ block: "nearest" });
  }

  function clock() {
    var now = new Date();
    var hours = now.getHours();
    var half = hours < 12 ? "오전" : "오후";
    var h12 = hours % 12;
    if (h12 === 0) h12 = 12;
    return half + " " + String(h12).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  }

  if (send && compose && thread) {
    send.addEventListener("click", function () {
      var text = compose.value.trim();
      if (!text) {
        toast("보낼 메시지를 적어 주세요.");
        compose.focus();
        return;
      }

      var picked = [];
      Array.prototype.forEach.call(document.querySelectorAll('input[name="recip"]:checked'), function (box) {
        picked.push(box.value);
      });

      addMessage("me", "who-me", "나", (picked.length ? picked.join("·") + " AI에게" : "담당자에게") + " · " + clock(), text);
      compose.value = "";

      send.disabled = true;
      window.setTimeout(function () {
        addMessage("qa", "who-qa", "QA AI", "Claude · opus · 예시 응답 · " + clock(), REPLY);
        send.disabled = false;
      }, 900);
    });
  }

  /* ── 명령 복사 ──────────────────────────────────────── */
  var copyBtn = document.getElementById("copy-cmd");
  var cmd = document.getElementById("cmd");
  if (copyBtn && cmd) {
    copyBtn.addEventListener("click", function () {
      var text = cmd.textContent;
      var done = function () {
        copyBtn.textContent = "복사됨";
        window.setTimeout(function () { copyBtn.textContent = "복사"; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          toast("복사가 막혀 있어요. 명령을 직접 선택해 주세요.");
        });
      } else {
        toast("이 브라우저에서는 자동 복사를 쓸 수 없습니다.");
      }
    });
  }

  /* ── 변경 파일 목록 ─────────────────────────────────── */
  var filesBtn = document.getElementById("toggle-files");
  var fileList = document.getElementById("filelist");
  if (filesBtn && fileList) {
    filesBtn.addEventListener("click", function () {
      var open = !fileList.classList.contains("open");
      fileList.classList.toggle("open", open);
      filesBtn.setAttribute("aria-expanded", open ? "true" : "false");
      filesBtn.textContent = (open ? "▾ " : "▸ ") + "변경 파일 목록";
    });
  }

  /* ── 현재 섹션 표시 ─────────────────────────────────── */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a"));
  var sections = navLinks
    .map(function (link) { return document.getElementById(link.getAttribute("href").slice(1)); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  }
})();
