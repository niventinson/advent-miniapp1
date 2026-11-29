(() => {
  "use strict";

  const MONTHS = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря",
  ];
  const WEEKDAYS = [
    "воскресенье", "понедельник", "вторник", "среда",
    "четверг", "пятница", "суббота",
  ];

  const DEMO_DATA = {
    v: 1,
    token: "",
    title: "Кофе",
    emoji: "☕",
    description: "Кофе на твой вкус, разговоры обо всём и, может быть, десерт.",
    places: ["Кофейня", "Решим вместе"],
    name: "",
    window_days: 90,
  };

  const tg = window.Telegram && window.Telegram.WebApp;
  const isTelegram = Boolean(tg && tg.platform && tg.platform !== "unknown");
  const canSend = Boolean(isTelegram && typeof tg.sendData === "function");
  let preview = !canSend;

  let data = DEMO_DATA;
  let dateKind = null;
  let selectedDateIso = null;
  let selectedPlace = "";
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);
  const dateOptions = $("dateOptions");
  const placeOptions = $("placeOptions");
  const customDateWrap = $("customDateWrap");
  const customDate = $("customDate");
  const customPlace = $("customPlace");
  const customPlaceWrap = $("customPlaceWrap");
  const placeSection = $("placeSection");
  const surpriseNote = $("surpriseNote");
  const note = $("note");
  const noteCounter = $("noteCounter");
  const timeInput = $("time");
  const selectedDateLabel = $("selectedDateLabel");
  const formError = $("formError");
  const submitButton = $("submitButton");
  const previewBadge = $("previewBadge");
  const toast = $("toast");

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function toIso(value) {
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }

  function fromIso(value) {
    if (!value) return null;
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day, 12, 0, 0);
  }

  function startOfDay(value) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0);
  }

  function todayLocal() {
    return startOfDay(new Date());
  }

  function addDays(value, amount) {
    const result = new Date(value);
    result.setDate(result.getDate() + amount);
    return startOfDay(result);
  }

  function formatDate(value) {
    return `${value.getDate()} ${MONTHS[value.getMonth()]}`;
  }

  function formatWeekdayDate(value) {
    const weekday = WEEKDAYS[value.getDay()];
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDate(value)}`;
  }

  function formatRange(start, end) {
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()}–${end.getDate()} ${MONTHS[start.getMonth()]}`;
    }
    return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
  }

  function weekendStart(today) {
    if (today.getDay() === 6) return today;
    const delta = (6 - today.getDay() + 7) % 7 || 7;
    return addDays(today, delta);
  }

  function decodePayload(value) {
    let base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    base64 += "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder("utf-8").decode(bytes));
  }

  function normaliseData(value) {
    const places = Array.isArray(value.places)
      ? value.places.filter((item) => typeof item === "string" && item.trim()).slice(0, 8)
      : [];
    return {
      ...DEMO_DATA,
      ...value,
      token: typeof value.token === "string" ? value.token : "",
      title: typeof value.title === "string" ? value.title : DEMO_DATA.title,
      emoji: typeof value.emoji === "string" ? value.emoji : DEMO_DATA.emoji,
      description: typeof value.description === "string" ? value.description : DEMO_DATA.description,
      places,
      name: typeof value.name === "string" ? value.name : "",
      window_days: Number.isFinite(Number(value.window_days)) ? Number(value.window_days) : 90,
    };
  }

  function loadData() {
    const raw = new URLSearchParams(window.location.search).get("d");
    if (!raw) return;
    try {
      data = normaliseData(decodePayload(raw));
    } catch (error) {
      console.warn("Не удалось разобрать данные открытки", error);
      preview = true;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3600);
  }

  function setFieldText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function fillCoupon() {
    setFieldText("couponTitle", data.title);
    setFieldText("couponEmoji", data.emoji || "❄️");
    setFieldText("couponDescription", data.description);
    setFieldText(
      "eyebrow",
      data.name
        ? `для тебя, ${data.name} · маленький сюрприз`
        : "для тебя · маленький сюрприз"
    );
    document.title = `${data.title} · новогодний купон`;

    if (preview) {
      previewBadge.hidden = false;
      previewBadge.textContent = isTelegram
        ? "Открой через кнопку в боте, чтобы отправить"
        : "Предпросмотр · открой через Telegram";
    }
  }

  function initTelegram() {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor("#f7e3e8");
      tg.setBackgroundColor("#f8e4e9");
      if (typeof tg.setBottomBarColor === "function") tg.setBottomBarColor("#f3d7df");
      if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();
    } catch (error) {
      console.warn("Telegram WebApp недоступен", error);
    }
  }

  function createSnow() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const container = $("snow");
    if (!container) return;
    const flakes = ["❄", "❅", "✻", "·", "❆"];
    for (let index = 0; index < 24; index += 1) {
      const flake = document.createElement("span");
      flake.className = "snowflake";
      flake.textContent = flakes[index % flakes.length];
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.fontSize = `${7 + Math.random() * 13}px`;
      flake.style.opacity = `${0.25 + Math.random() * 0.6}`;
      flake.style.animationDuration = `${12 + Math.random() * 18}s`;
      flake.style.animationDelay = `${-Math.random() * 28}s`;
      container.appendChild(flake);
    }
  }

  function setDateSelection(kind, iso, label) {
    dateKind = kind;
    selectedDateIso = iso || null;
    selectedDateLabel.textContent = label || "";
    [...dateOptions.querySelectorAll(".chip")].forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.kind === kind));
    });
    clearError();
  }

  function renderDateOptions() {
    const today = todayLocal();
    const tomorrow = addDays(today, 1);
    const weekend = weekendStart(today);
    const options = [
      { kind: "today", label: "Сегодня", note: `Сегодня, ${formatDate(today)}`, iso: toIso(today) },
      { kind: "tomorrow", label: "Завтра", note: `Завтра, ${formatDate(tomorrow)}`, iso: toIso(tomorrow) },
      {
        kind: "weekend",
        label: "На выходных",
        note: `Выходные, ${formatRange(weekend, addDays(weekend, 1))}`,
        iso: toIso(weekend),
      },
      { kind: "custom", label: "Другая дата", note: "", iso: null },
    ];

    dateOptions.innerHTML = "";
    options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.dataset.kind = option.kind;
      button.textContent = option.label;
      button.setAttribute("aria-pressed", "false");

      if (option.kind === "custom") {
        button.dataset.custom = "true";
        button.addEventListener("click", () => {
          customDateWrap.hidden = false;
          if (!customDate.value) {
            customDate.value = toIso(today);
          }
          const chosen = fromIso(customDate.value);
          if (chosen) {
            setDateSelection("custom", customDate.value, formatWeekdayDate(chosen));
          } else {
            setDateSelection("custom", null, "Выбери день в календаре");
          }
          customDate.focus({ preventScroll: true });
          customDate.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      } else {
        button.addEventListener("click", () => {
          customDateWrap.hidden = true;
          setDateSelection(option.kind, option.iso, option.note);
        });
      }

      dateOptions.appendChild(button);
    });

    const maxDate = addDays(today, Math.max(1, data.window_days));
    customDate.min = toIso(today);
    customDate.max = toIso(maxDate);
    customDate.value = toIso(today);
    customDate.addEventListener("change", () => {
      const chosen = fromIso(customDate.value);
      if (!chosen) {
        setDateSelection("custom", null, "Выбери день в календаре");
        return;
      }
      setDateSelection("custom", customDate.value, formatWeekdayDate(chosen));
    });
  }

  function renderPlaces() {
    const places = data.places || [];
    placeOptions.innerHTML = "";
    selectedPlace = "";

    if (!places.length) {
      surpriseNote.hidden = false;
      customPlaceWrap.hidden = true;
      placeOptions.hidden = true;
      const heading = placeSection.querySelector("h3");
      if (heading) heading.textContent = "Место — сюрприз";
      return;
    }

    places.forEach((place) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.textContent = place;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        selectedPlace = place;
        customPlace.value = "";
        [...placeOptions.querySelectorAll(".chip")].forEach((chip) => {
          chip.setAttribute("aria-pressed", String(chip === button));
        });
        clearError();
      });
      placeOptions.appendChild(button);
    });

    customPlace.addEventListener("input", () => {
      if (!customPlace.value.trim()) {
        return;
      }
      selectedPlace = "";
      [...placeOptions.querySelectorAll(".chip")].forEach((chip) => {
        chip.setAttribute("aria-pressed", "false");
      });
      clearError();
    });
  }

  function clearError() {
    formError.textContent = "";
  }

  function showError(message) {
    formError.textContent = message;
    formError.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function currentPlace() {
    const custom = customPlace.value.trim();
    if (custom) return custom;
    return selectedPlace;
  }

  function submit(event) {
    event.preventDefault();
    clearError();

    if (!dateKind || !selectedDateIso) {
      showError("Выбери, пожалуйста, день.");
      return;
    }
    const time = timeInput.value;
    if (!time) {
      showError("Выбери точное время.");
      timeInput.focus();
      return;
    }
    if ((data.places || []).length && !currentPlace()) {
      showError("Выбери место или напиши своё.");
      return;
    }
    if (preview) {
      showError("Это предпросмотр. Открой открытку через кнопку в боте.");
      showToast("Здесь только пример — отправка доступна в Telegram.");
      return;
    }
    if (!canSend) {
      showError("Открой эту страницу через кнопку в боте, чтобы отправить выбор.");
      return;
    }

    const payload = {
      v: 1,
      token: data.token,
      date_kind: dateKind,
      date_iso: selectedDateIso,
      time,
      place: currentPlace(),
      note: note.value.trim(),
    };

    submitButton.classList.add("is-loading");
    submitButton.querySelector(".seal-label").textContent = "Заворачиваю купон…";
    submitButton.disabled = true;

    try {
      tg.sendData(JSON.stringify(payload));
    } catch (error) {
      console.error("Не удалось отправить данные", error);
      submitButton.classList.remove("is-loading");
      submitButton.disabled = false;
      submitButton.querySelector(".seal-label").textContent = "Запечатать купон";
      showError("Не получилось отправить. Попробуй ещё раз или вернись в чат.");
    }
  }

  function initNoteCounter() {
    const update = () => {
      noteCounter.textContent = `${note.value.length} / 300`;
    };
    note.addEventListener("input", update);
    update();
  }

  function initCloseButton() {
    $("closeButton").addEventListener("click", () => {
      if (tg && typeof tg.close === "function" && isTelegram) {
        tg.close();
        return;
      }
      if (window.history.length > 1) window.history.back();
    });
  }

  function init() {
    loadData();
    fillCoupon();
    initTelegram();
    createSnow();
    renderDateOptions();
    renderPlaces();
    initNoteCounter();
    initCloseButton();
    $("couponForm").addEventListener("submit", submit);
  }

  init();
})();
