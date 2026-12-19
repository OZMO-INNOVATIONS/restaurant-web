import { CONFIG } from "./config.js";
import {
  addDays,
  createCalendar,
  formatReadableDate,
  isDateBookable,
  resolveQuickDate,
  toISODate,
} from "./calendar.js";
import { downloadBookingICS } from "./ics.js";

const STORAGE_KEY = "irani_booking_draft";
const PERIOD_ORDER = ["Lunch", "Evening", "Late night"];

function parseTimeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatMinutes12h(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const timeStr = `${h12}:${String(m).padStart(2, "0")} ${period}`;
  const isLateNight = totalMinutes >= 1440;
  return {
    time24: `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    shortLabel: timeStr,
    label: isLateNight ? `${timeStr} (late night)` : timeStr,
    dayOffset: isLateNight ? 1 : 0,
  };
}

/**
 * Generates grouped Lunch / Evening / Late night slots from config.
 */
export function generateTimeSlots(
  selectedDateISO,
  now = new Date(),
  bookingCfg = CONFIG.booking
) {
  const startMin = parseTimeToMinutes(bookingCfg.firstSlot || "12:00");
  let endMin = parseTimeToMinutes(bookingCfg.lastSlot || "00:30");
  if (endMin < startMin) endMin += 1440;
  const step = Math.max(15, Number(bookingCfg.slotIntervalMinutes) || 30);
  const leadMs = (Number(bookingCfg.minLeadMinutes) || 60) * 60 * 1000;

  const todayISO = toISODate(now);
  const isToday = selectedDateISO === todayISO;
  const cutoffMs = now.getTime() + leadMs;

  const groups = {
    Lunch: [],
    Evening: [],
    "Late night": [],
  };

  for (let m = startMin; m <= endMin; m += step) {
    const info = formatMinutes12h(m);
    if (isToday && selectedDateISO) {
      const [y, mo, d] = selectedDateISO.split("-").map(Number);
      const [h, min] = info.time24.split(":").map(Number);
      const slotDate = new Date(y, mo - 1, d + info.dayOffset, h, min, 0, 0);
      if (slotDate.getTime() < cutoffMs) {
        continue;
      }
    }

    if (m >= 1440) {
      groups["Late night"].push(info);
    } else if (m < 960) {
      groups.Lunch.push(info);
    } else {
      groups.Evening.push(info);
    }
  }

  return groups;
}

/**
 * Normalizes and validates an Indian 10-digit mobile number starting 6-9.
 */
export function normalizeIndianPhone(raw) {
  let digits = String(raw || "").replace(/[^\d]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone(raw) {
  const digits = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

/**
 * Builds a clean, emoji-free WhatsApp message and wa.me URL.
 */
export function buildWhatsAppUrl(data) {
  const number =
    CONFIG.booking.whatsappNumber || CONFIG.restaurant.whatsappNumber;
  const lines = [
    `Table Request - ${CONFIG.restaurant.name}`,
    `Guests: ${data.guests}`,
    `Preferred Date: ${formatReadableDate(data.date)} (${data.date})`,
    `Preferred Time: ${data.timeLabel}`,
    `Seating Preference: ${data.seating}`,
    `Name: ${data.fullName}`,
    `Phone: +91 ${normalizeIndianPhone(data.phone)}`,
  ];
  if (data.email) lines.push(`Email: ${data.email}`);
  if (data.occasion) lines.push(`Occasion: ${data.occasion}`);
  if (data.notes) lines.push(`Notes: ${data.notes}`);
  lines.push("Please confirm availability by call or WhatsApp.");

  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}

function loadDraft() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveDraft(state) {
  try {
    const toStore = {
      guests: state.guests,
      date: state.date,
      timeValue: state.timeValue,
      timeLabel: state.timeLabel,
      dayOffset: state.dayOffset,
      seating: state.seating,
      fullName: state.fullName,
      phone: state.phone,
      email: state.email,
      occasion: state.occasion,
      notes: state.notes,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage errors
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function namespaceClone(fragment, prefix) {
  const attrsToPrefix = [
    "id",
    "for",
    "aria-describedby",
    "aria-labelledby",
    "aria-controls",
    "name",
  ];
  fragment.querySelectorAll("*").forEach((el) => {
    attrsToPrefix.forEach((attr) => {
      const val = el.getAttribute(attr);
      if (val && val.includes("tpl-")) {
        el.setAttribute(attr, val.replaceAll("tpl-", `${prefix}-`));
      }
    });
  });
}

export function initBooking({ inlineMount, dialogMount }) {
  const template = document.getElementById("booking-template");
  if (!template) return;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const defaultDate = toISODate(today);
  const draft = loadDraft();

  const state = {
    step: 1,
    guests: draft?.guests || 2,
    groupNoticeVisible: false,
    date: draft?.date || defaultDate,
    activePeriod: "Evening",
    calendarOpen: false,
    timeValue: draft?.timeValue || "",
    timeLabel: draft?.timeLabel || "",
    dayOffset: draft?.dayOffset || 0,
    seating: draft?.seating || "No preference",
    fullName: draft?.fullName || "",
    phone: draft?.phone || "",
    email: draft?.email || "",
    occasion: draft?.occasion || "",
    notes: draft?.notes || "",
    isSubmitting: false,
    submittedMode: "whatsapp",
    lastSubmittedData: null,
    lastWhatsAppUrl: CONFIG.restaurant.whatsappHref,
    errors: {},
  };

  const boundsMax = addDays(today, CONFIG.booking.advanceDays || 30);
  if (
    !isDateBookable(state.date, {
      today,
      maxDate: boundsMax,
      closedDates: CONFIG.booking.closedDates,
    })
  ) {
    state.date = "";
    state.timeValue = "";
    state.timeLabel = "";
  }

  const instances = [];

  function mountInstance(mountEl, prefix) {
    if (!mountEl) return;
    const fragment = template.content.cloneNode(true);
    namespaceClone(fragment, prefix);
    mountEl.textContent = "";
    mountEl.appendChild(fragment);
    const root = mountEl.querySelector("[data-booking-root]");
    const instance = createInstanceController(root, prefix);
    instances.push(instance);
  }

  function syncAll(exceptPrefix = null) {
    saveDraft(state);
    instances.forEach((inst) => {
      if (inst.prefix !== exceptPrefix) {
        inst.syncFromState();
      }
    });
  }

  function createInstanceController(root, prefix) {
    const form = root.querySelector("[data-booking-form]");
    const stepLabel = root.querySelector("[data-step-label]");
    const progSegs = root.querySelectorAll("[data-prog-seg]");
    const steps = {
      1: root.querySelector('[data-step="1"]'),
      2: root.querySelector('[data-step="2"]'),
      3: root.querySelector('[data-step="3"]'),
      success: root.querySelector('[data-step="success"]'),
      error: root.querySelector('[data-step="error"]'),
    };

    const decBtn = root.querySelector('[data-action="guests-dec"]');
    const incBtn = root.querySelector('[data-action="guests-inc"]');
    const guestsOut = root.querySelector("[data-guests-output]");
    const groupNotice = root.querySelector("[data-group-notice]");
    const dateStrip = root.querySelector("[data-date-strip]");
    const weekendBtn = root.querySelector('[data-quick-date="weekend"]');
    const toggleCalBtn = root.querySelector('[data-action="toggle-calendar"]');
    const calDrawer = root.querySelector("[data-cal-drawer]");
    const calMount = root.querySelector("[data-calendar-mount]");
    const slotTabsEl = root.querySelector("[data-slot-tabs]");
    const slotsMount = root.querySelector("[data-slots-mount]");
    const seatingRadios = root.querySelectorAll(
      `input[name="${prefix}-seating"]`
    );
    const step1Reason = root.querySelector("[data-step1-reason]");
    const toStep2Btn = root.querySelector('[data-action="to-step-2"]');

    const errorSummary = root.querySelector("[data-error-summary]");
    const nameInput = root.querySelector('[data-field="fullName"]');
    const phoneInput = root.querySelector('[data-field="phone"]');
    const phoneWrap = root.querySelector("[data-phone-wrap]");
    const emailInput = root.querySelector('[data-field="email"]');
    const occasionSelect = root.querySelector('[data-field="occasion"]');
    const notesInput = root.querySelector('[data-field="notes"]');
    const notesCount = root.querySelector("[data-notes-count]");
    const hpInput = root.querySelector("[data-hp]");
    const backTo1Btn = root.querySelector('[data-action="back-to-1"]');
    const toStep3Btn = root.querySelector('[data-action="to-step-3"]');

    const submitLine = root.querySelector("[data-submit-line]");
    const receiptEl = root.querySelector("[data-receipt]");
    const backTo2Btn = root.querySelector('[data-action="back-to-2"]');
    const submitBtn = root.querySelector('[data-action="submit"]');

    const successHeading = root.querySelector("[data-success-heading]");
    const successMessage = root.querySelector("[data-success-message]");
    const whatsappNote = root.querySelector("[data-whatsapp-note]");
    const successWaBtn = root.querySelector("[data-success-whatsapp]");
    const icsBtn = root.querySelector('[data-action="download-ics"]');
    const resetBtn = root.querySelector('[data-action="reset-booking"]');
    const errorHeading = root.querySelector("[data-error-heading]");
    const retryBtn = root.querySelector('[data-action="retry-submit"]');
    const errorWaBtn = root.querySelector("[data-error-whatsapp]");

    const calendarApi = createCalendar({
      container: calMount,
      advanceDays: CONFIG.booking.advanceDays,
      closedDates: CONFIG.booking.closedDates,
      selectedDate: state.date,
      now,
      onSelect(iso) {
        selectDate(iso);
      },
    });

    function selectDate(iso) {
      state.date = iso;
      state.timeValue = "";
      state.timeLabel = "";
      state.dayOffset = 0;
      calendarApi.setSelected(iso);
      renderDateControls();
      renderSlots();
      updateStep1Validity();
      syncAll(prefix);
    }

    function renderGuests() {
      guestsOut.textContent = String(state.guests);
      decBtn.disabled = state.guests <= 1;
      groupNotice.hidden = !state.groupNoticeVisible;
    }

    function renderDateControls() {
      const bounds = calendarApi.getBounds();
      dateStrip.textContent = "";

      const stripDates = [];
      for (let i = 0; i < 5; i += 1) {
        const d = addDays(bounds.today, i);
        const iso = toISODate(d);
        stripDates.push(iso);
        const enabled = isDateBookable(iso, {
          ...bounds,
          closedDates: CONFIG.booking.closedDates,
        });
        const isSelected = state.date === iso;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = isSelected ? "date-pill date-pill--selected" : "date-pill";
        btn.dataset.stripDate = iso;
        if (i === 0) btn.dataset.quickDate = "today";
        if (i === 1) btn.dataset.quickDate = "tomorrow";
        btn.disabled = !enabled;
        btn.setAttribute("aria-pressed", String(isSelected));
        btn.setAttribute("aria-label", formatReadableDate(iso));

        const top = document.createElement("span");
        top.className = "date-pill__day";
        top.textContent =
          i === 0
            ? "Today"
            : i === 1
              ? "Tmrw"
              : d.toLocaleDateString("en-IN", { weekday: "short" });

        const num = document.createElement("span");
        num.className = "date-pill__num";
        num.textContent = String(d.getDate());

        btn.appendChild(top);
        btn.appendChild(num);
        btn.addEventListener("click", () => {
          if (enabled) selectDate(iso);
        });
        dateStrip.appendChild(btn);
      }

      const weekendISO = resolveQuickDate("weekend", {
        ...bounds,
        closedDates: CONFIG.booking.closedDates,
      });
      if (weekendBtn) {
        weekendBtn.disabled = !weekendISO;
        weekendBtn.classList.toggle(
          "is-active",
          Boolean(weekendISO && state.date === weekendISO)
        );
      }

      const inStrip = stripDates.includes(state.date);
      toggleCalBtn.setAttribute("aria-expanded", String(state.calendarOpen));
      calDrawer.hidden = !state.calendarOpen;
      toggleCalBtn.textContent =
        !inStrip && state.date
          ? formatReadableDate(state.date)
          : state.calendarOpen
            ? "Hide calendar"
            : "All dates";
    }

    function renderSlots() {
      slotTabsEl.textContent = "";
      slotsMount.textContent = "";

      if (!state.date) {
        const p = document.createElement("p");
        p.className = "booking__hint";
        p.textContent = "Choose a date above to view preferred seating times.";
        slotsMount.appendChild(p);
        return;
      }

      const groups = generateTimeSlots(state.date, new Date(), CONFIG.booking);
      const totalSlots = PERIOD_ORDER.reduce(
        (sum, key) => sum + (groups[key]?.length || 0),
        0
      );

      if (totalSlots === 0) {
        state.timeValue = "";
        state.timeLabel = "";
        state.dayOffset = 0;
        const p = document.createElement("p");
        p.className = "booking__hint";
        p.textContent =
          "No remaining slots for today. Please choose tomorrow or another date.";
        slotsMount.appendChild(p);
        return;
      }

      // Auto-select period containing selected time, or first period with slots
      const selectedPeriod = PERIOD_ORDER.find((key) =>
        groups[key].some((s) => s.time24 === state.timeValue)
      );
      if (selectedPeriod) {
        state.activePeriod = selectedPeriod;
      } else {
        if (state.timeValue) {
          state.timeValue = "";
          state.timeLabel = "";
          state.dayOffset = 0;
        }
        if (!groups[state.activePeriod]?.length) {
          state.activePeriod =
            PERIOD_ORDER.find((key) => groups[key]?.length > 0) || "Evening";
        }
      }

      PERIOD_ORDER.forEach((periodName) => {
        const count = groups[periodName]?.length || 0;
        const tab = document.createElement("button");
        tab.type = "button";
        tab.role = "tab";
        tab.className = "slot-tab";
        tab.textContent = periodName;
        tab.disabled = count === 0;
        tab.setAttribute(
          "aria-selected",
          String(state.activePeriod === periodName)
        );
        tab.addEventListener("click", () => {
          if (count === 0) return;
          state.activePeriod = periodName;
          renderSlots();
        });
        slotTabsEl.appendChild(tab);
      });

      const activeSlots = groups[state.activePeriod] || [];
      const grid = document.createElement("div");
      grid.className =
        state.activePeriod === "Late night"
          ? "slot-grid slot-grid--late"
          : "slot-grid";

      activeSlots.forEach((slot) => {
        const isSelected = state.timeValue === slot.time24;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = isSelected ? "chip chip--selected" : "chip";
        btn.textContent =
          state.activePeriod === "Late night" ? slot.label : slot.shortLabel;
        btn.setAttribute("aria-pressed", String(isSelected));
        btn.addEventListener("click", () => {
          state.timeValue = slot.time24;
          state.timeLabel = slot.label;
          state.dayOffset = slot.dayOffset;
          renderSlots();
          updateStep1Validity();
          syncAll(prefix);
        });
        grid.appendChild(btn);
      });

      slotsMount.appendChild(grid);
    }

    function renderSeating() {
      seatingRadios.forEach((radio) => {
        const checked = radio.value === state.seating;
        radio.checked = checked;
        const card = radio.closest(".radio-card");
        if (card) card.classList.toggle("is-checked", checked);
      });
    }

    function updateStep1Validity() {
      const hasDate = Boolean(state.date);
      const hasTime = Boolean(state.timeValue);
      const valid = hasDate && hasTime;

      toStep2Btn.setAttribute("aria-disabled", String(!valid));
      if (!hasDate) {
        step1Reason.textContent = "Select a preferred date and time to continue.";
      } else if (!hasTime) {
        step1Reason.textContent = "Select a preferred time to continue.";
      } else {
        step1Reason.textContent = `${formatReadableDate(state.date)} · ${state.timeLabel}`;
      }
      return valid;
    }

    function validateField(fieldName) {
      let msg = "";
      if (fieldName === "fullName") {
        const v = state.fullName.trim();
        if (v.length < 2) msg = "Please enter your name.";
      } else if (fieldName === "phone") {
        if (!isValidIndianPhone(state.phone)) {
          msg = "Please enter a 10-digit mobile number.";
        }
      } else if (fieldName === "email") {
        const v = state.email.trim();
        if (v !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
          msg = "Please enter a valid email address.";
        }
      }

      if (msg) {
        state.errors[fieldName] = msg;
      } else {
        delete state.errors[fieldName];
      }

      const errEl = root.querySelector(`[data-error="${fieldName}"]`);
      const inputEl = root.querySelector(`[data-field="${fieldName}"]`);
      if (errEl) {
        errEl.textContent = msg;
        errEl.hidden = !msg;
      }
      if (inputEl) {
        if (msg) {
          inputEl.setAttribute("aria-invalid", "true");
        } else {
          inputEl.removeAttribute("aria-invalid");
        }
      }
      if (fieldName === "phone" && phoneWrap) {
        phoneWrap.classList.toggle("is-invalid", Boolean(msg));
      }

      return !msg;
    }

    function validateStep2() {
      const okName = validateField("fullName");
      const okPhone = validateField("phone");
      const okEmail = validateField("email");
      const allValid = okName && okPhone && okEmail;

      if (!allValid) {
        const messages = Object.values(state.errors);
        errorSummary.textContent = `Please check: ${messages.join(" ")}`;
        errorSummary.hidden = false;
        errorSummary.focus();
      } else {
        errorSummary.hidden = true;
        errorSummary.textContent = "";
      }
      return allValid;
    }

    function renderStep2Fields() {
      nameInput.value = state.fullName;
      phoneInput.value = state.phone;
      emailInput.value = state.email;
      occasionSelect.value = state.occasion;
      notesInput.value = state.notes;
      notesCount.textContent = `${state.notes.length} / 300`;
    }

    function renderReceipt() {
      receiptEl.textContent = "";
      const rows = [
        {
          key: "Guests",
          val: `${state.guests} ${state.guests === 1 ? "guest" : "guests"}`,
          targetStep: 1,
          focusSel: '[data-action="guests-inc"]',
        },
        {
          key: "Date",
          val: formatReadableDate(state.date),
          targetStep: 1,
          focusSel: "[data-strip-date]",
        },
        {
          key: "Preferred time",
          val: state.timeLabel,
          targetStep: 1,
          focusSel: "[data-slots-mount] button",
        },
        {
          key: "Seating",
          val: `${state.seating} (preference)`,
          targetStep: 1,
          focusSel: `input[name="${prefix}-seating"]`,
        },
        {
          key: "Name",
          val: state.fullName.trim(),
          targetStep: 2,
          focusSel: '[data-field="fullName"]',
        },
        {
          key: "Phone",
          val: `+91 ${normalizeIndianPhone(state.phone)}`,
          targetStep: 2,
          focusSel: '[data-field="phone"]',
        },
      ];

      if (state.email.trim()) {
        rows.push({
          key: "Email",
          val: state.email.trim(),
          targetStep: 2,
          focusSel: '[data-field="email"]',
        });
      }
      if (state.occasion) {
        rows.push({
          key: "Occasion",
          val: state.occasion,
          targetStep: 2,
          focusSel: '[data-field="occasion"]',
        });
      }
      if (state.notes.trim()) {
        rows.push({
          key: "Notes",
          val: state.notes.trim(),
          targetStep: 2,
          focusSel: '[data-field="notes"]',
        });
      }

      rows.forEach((row) => {
        const wrap = document.createElement("div");
        wrap.className = "receipt__row";

        const dt = document.createElement("dt");
        dt.className = "receipt__key";
        dt.textContent = row.key;

        const dd = document.createElement("dd");
        dd.className = "receipt__val-wrap";

        const valSpan = document.createElement("span");
        valSpan.className = "receipt__val";
        valSpan.textContent = row.val;

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "receipt__edit";
        editBtn.textContent = "Edit";
        editBtn.setAttribute("aria-label", `Edit ${row.key}`);
        editBtn.addEventListener("click", () => {
          setStep(row.targetStep);
          const focusTarget = root.querySelector(row.focusSel);
          if (focusTarget) focusTarget.focus();
        });

        dd.appendChild(valSpan);
        dd.appendChild(editBtn);
        wrap.appendChild(dt);
        wrap.appendChild(dd);
        receiptEl.appendChild(wrap);
      });
    }

    function renderSubmittingState() {
      submitLine.hidden = !state.isSubmitting;
      submitBtn.disabled = state.isSubmitting;
      submitBtn.setAttribute("aria-busy", String(state.isSubmitting));
      submitBtn.textContent = state.isSubmitting ? "Sending…" : "Request a Table";
    }

    function renderSuccessState() {
      const data = state.lastSubmittedData || state;
      const firstName =
        (data.fullName || "").trim().split(/\s+/)[0] || "Guest";
      const readableDate = formatReadableDate(data.date);
      successMessage.textContent = `Thank you, ${firstName}. We'll confirm your table for ${readableDate} at ${data.timeLabel} by call or WhatsApp. For same-day requests, calling is fastest.`;
      whatsappNote.hidden = state.submittedMode !== "whatsapp";
      successWaBtn.setAttribute("href", state.lastWhatsAppUrl);
    }

    function renderErrorState() {
      errorWaBtn.setAttribute("href", buildWhatsAppUrl(state));
    }

    function setStep(nextStep, { moveFocus = false } = {}) {
      state.step = nextStep;
      Object.entries(steps).forEach(([key, el]) => {
        if (!el) return;
        el.hidden = String(key) !== String(nextStep);
      });

      const stepLabels = {
        1: "Step 1 of 3 · Your table",
        2: "Step 2 of 3 · Your details",
        3: "Step 3 of 3 · Review & send",
        success: "Request received",
        error: "Unable to send",
      };
      stepLabel.textContent = stepLabels[nextStep] || "";

      const numericStep =
        nextStep === "success"
          ? 4
          : nextStep === "error"
            ? 3
            : Number(nextStep);
      progSegs.forEach((seg) => {
        const idx = Number(seg.dataset.progSeg);
        seg.classList.toggle("is-complete", idx < numericStep);
        seg.classList.toggle("is-active", idx === numericStep);
      });

      if (nextStep === 3) renderReceipt();
      if (nextStep === "success") {
        renderSuccessState();
        if (moveFocus) successHeading.focus();
      }
      if (nextStep === "error") {
        renderErrorState();
        if (moveFocus) errorHeading.focus();
      }
    }

    decBtn.addEventListener("click", () => {
      state.groupNoticeVisible = false;
      if (state.guests > 1) state.guests -= 1;
      renderGuests();
      syncAll(prefix);
    });

    incBtn.addEventListener("click", () => {
      const max = CONFIG.booking.maxPartySize || 12;
      if (state.guests >= max) {
        state.groupNoticeVisible = true;
      } else {
        state.guests += 1;
        state.groupNoticeVisible = false;
      }
      renderGuests();
      syncAll(prefix);
    });

    if (weekendBtn) {
      weekendBtn.addEventListener("click", () => {
        const bounds = calendarApi.getBounds();
        const iso = resolveQuickDate("weekend", {
          ...bounds,
          closedDates: CONFIG.booking.closedDates,
        });
        if (iso) selectDate(iso);
      });
    }

    toggleCalBtn.addEventListener("click", () => {
      state.calendarOpen = !state.calendarOpen;
      renderDateControls();
      if (state.calendarOpen) {
        const activeCell = calMount.querySelector('.cal__day[tabindex="0"]');
        if (activeCell) activeCell.focus();
      }
    });

    seatingRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        if (radio.checked) {
          state.seating = radio.value;
          renderSeating();
          syncAll(prefix);
        }
      });
    });

    toStep2Btn.addEventListener("click", () => {
      if (!updateStep1Validity()) {
        step1Reason.focus?.();
        return;
      }
      setStep(2);
      nameInput.focus();
      syncAll(prefix);
    });

    nameInput.addEventListener("input", () => {
      state.fullName = nameInput.value;
      if (state.errors.fullName) validateField("fullName");
      syncAll(prefix);
    });
    nameInput.addEventListener("blur", () => validateField("fullName"));

    phoneInput.addEventListener("input", () => {
      state.phone = phoneInput.value;
      if (state.errors.phone) validateField("phone");
      syncAll(prefix);
    });
    phoneInput.addEventListener("blur", () => validateField("phone"));

    emailInput.addEventListener("input", () => {
      state.email = emailInput.value;
      if (state.errors.email) validateField("email");
      syncAll(prefix);
    });
    emailInput.addEventListener("blur", () => validateField("email"));

    occasionSelect.addEventListener("change", () => {
      state.occasion = occasionSelect.value;
      syncAll(prefix);
    });

    notesInput.addEventListener("input", () => {
      state.notes = notesInput.value.slice(0, 300);
      notesCount.textContent = `${state.notes.length} / 300`;
      syncAll(prefix);
    });

    backTo1Btn.addEventListener("click", () => {
      setStep(1);
      syncAll(prefix);
    });

    toStep3Btn.addEventListener("click", () => {
      if (!validateStep2()) return;
      setStep(3);
      submitBtn.focus();
      syncAll(prefix);
    });

    backTo2Btn.addEventListener("click", () => {
      setStep(2);
      syncAll(prefix);
    });

    async function performSubmit() {
      if (state.isSubmitting) return;
      if (hpInput && hpInput.value.trim() !== "") {
        state.lastSubmittedData = { ...state };
        state.submittedMode = "honeypot";
        setStep("success", { moveFocus: true });
        return;
      }

      if (!updateStep1Validity()) {
        setStep(1);
        return;
      }
      if (!validateStep2()) {
        setStep(2);
        return;
      }

      state.isSubmitting = true;
      renderSubmittingState();

      const waUrl = buildWhatsAppUrl(state);
      state.lastWhatsAppUrl = waUrl;
      state.lastSubmittedData = { ...state };

      const useEndpoint =
        CONFIG.booking.mode === "endpoint" &&
        CONFIG.booking.endpointUrl &&
        CONFIG.booking.endpointUrl.trim() !== "";

      if (!useEndpoint) {
        state.submittedMode = "whatsapp";
        window.open(waUrl, "_blank", "noopener,noreferrer");
        state.isSubmitting = false;
        renderSubmittingState();
        clearDraft();
        setStep("success", { moveFocus: true });
        syncAll(prefix);
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const payload = {
          restaurant: CONFIG.restaurant.name,
          guests: state.guests,
          date: state.date,
          time: state.timeLabel,
          time24: state.timeValue,
          seating: state.seating,
          fullName: state.fullName.trim(),
          phone: `+91${normalizeIndianPhone(state.phone)}`,
          email: state.email.trim(),
          occasion: state.occasion,
          notes: state.notes.trim(),
        };

        const res = await fetch(CONFIG.booking.endpointUrl.trim(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        state.submittedMode = "endpoint";
        state.isSubmitting = false;
        renderSubmittingState();
        clearDraft();
        setStep("success", { moveFocus: true });
        syncAll(prefix);
      } catch {
        clearTimeout(timeoutId);
        state.isSubmitting = false;
        renderSubmittingState();
        setStep("error", { moveFocus: true });
        syncAll(prefix);
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (state.step === 1) {
        if (updateStep1Validity()) {
          setStep(2);
          nameInput.focus();
        }
        return;
      }
      if (state.step === 2) {
        if (validateStep2()) {
          setStep(3);
          submitBtn.focus();
        }
        return;
      }
      if (state.step === 3) {
        performSubmit();
      }
    });

    retryBtn.addEventListener("click", () => {
      setStep(3);
      performSubmit();
    });

    icsBtn.addEventListener("click", () => {
      const data = state.lastSubmittedData || state;
      downloadBookingICS(data);
    });

    resetBtn.addEventListener("click", () => {
      clearDraft();
      state.guests = 2;
      state.groupNoticeVisible = false;
      state.date = defaultDate;
      state.calendarOpen = false;
      state.timeValue = "";
      state.timeLabel = "";
      state.dayOffset = 0;
      state.seating = "No preference";
      state.fullName = "";
      state.phone = "";
      state.email = "";
      state.occasion = "";
      state.notes = "";
      state.errors = {};
      state.lastSubmittedData = null;
      syncAll();
      setStep(1);
    });

    function syncFromState() {
      renderGuests();
      calendarApi.setSelected(state.date);
      renderDateControls();
      renderSlots();
      renderSeating();
      updateStep1Validity();
      renderStep2Fields();
      renderSubmittingState();
      setStep(state.step);
    }

    syncFromState();

    return {
      prefix,
      syncFromState,
      focusStart() {
        const target = root.querySelector('[data-action="guests-inc"]');
        if (target) target.focus();
      },
    };
  }

  mountInstance(inlineMount, "inline");
  mountInstance(dialogMount, "dialog");

  return {
    focusDialogStart() {
      const dialogInst = instances.find((i) => i.prefix === "dialog");
      if (dialogInst) dialogInst.focusStart();
    },
  };
}

export function focusDialogStart() {
  const mount = document.querySelector('[data-booking-mount="dialog"]');
  const firstFocus = mount?.querySelector(
    '[data-action="guests-inc"], [data-success-heading]'
  );
  if (firstFocus) firstFocus.focus();
}
