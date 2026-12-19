const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function formatReadableDate(iso) {
  if (!iso) return "";
  const d = parseISODate(iso);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function isDateBookable(iso, { today, maxDate, closedDates = [] }) {
  const target = parseISODate(iso);
  if (target < today || target > maxDate) return false;
  return !closedDates.includes(iso);
}

export function resolveQuickDate(kind, { today, maxDate, closedDates = [] }) {
  if (kind === "today") {
    const iso = toISODate(today);
    return isDateBookable(iso, { today, maxDate, closedDates }) ? iso : null;
  }
  if (kind === "tomorrow") {
    const iso = toISODate(addDays(today, 1));
    return isDateBookable(iso, { today, maxDate, closedDates }) ? iso : null;
  }
  if (kind === "weekend") {
    // Find nearest upcoming Saturday or Sunday (including today if weekend)
    for (let offset = 0; offset <= 14; offset += 1) {
      const candidate = addDays(today, offset);
      const day = candidate.getDay();
      if (day === 6 || day === 0) {
        const iso = toISODate(candidate);
        if (isDateBookable(iso, { today, maxDate, closedDates })) {
          return iso;
        }
      }
    }
  }
  return null;
}

/**
 * Mounts an accessible, keyboard-operable calendar widget.
 */
export function createCalendar({
  container,
  advanceDays = 30,
  closedDates = [],
  selectedDate = "",
  now = new Date(),
  onSelect,
}) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const maxDate = addDays(today, advanceDays);

  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let currentSelected = selectedDate;
  let focusedISO =
    selectedDate && isDateBookable(selectedDate, { today, maxDate, closedDates })
      ? selectedDate
      : toISODate(today);

  if (currentSelected) {
    const selDate = parseISODate(currentSelected);
    viewYear = selDate.getFullYear();
    viewMonth = selDate.getMonth();
  }

  function clampMonth(y, m) {
    const minYm = today.getFullYear() * 12 + today.getMonth();
    const maxYm = maxDate.getFullYear() * 12 + maxDate.getMonth();
    const targetYm = y * 12 + m;
    if (targetYm < minYm) return { y: today.getFullYear(), m: today.getMonth() };
    if (targetYm > maxYm) return { y: maxDate.getFullYear(), m: maxDate.getMonth() };
    return { y, m };
  }

  function render({ restoreFocus = false } = {}) {
    container.textContent = "";

    const header = document.createElement("div");
    header.className = "cal__header";

    const monthTitle = document.createElement("span");
    monthTitle.className = "cal__month";
    monthTitle.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    monthTitle.setAttribute("aria-live", "polite");

    const nav = document.createElement("div");
    nav.className = "cal__nav";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "cal__nav-btn";
    prevBtn.setAttribute("aria-label", "Previous month");
    prevBtn.textContent = "‹";
    const atMinMonth =
      viewYear === today.getFullYear() && viewMonth === today.getMonth();
    prevBtn.disabled = atMinMonth;
    prevBtn.addEventListener("click", () => shiftMonth(-1));

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "cal__nav-btn";
    nextBtn.setAttribute("aria-label", "Next month");
    nextBtn.textContent = "›";
    const atMaxMonth =
      viewYear === maxDate.getFullYear() && viewMonth === maxDate.getMonth();
    nextBtn.disabled = atMaxMonth;
    nextBtn.addEventListener("click", () => shiftMonth(1));

    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);
    header.appendChild(monthTitle);
    header.appendChild(nav);
    container.appendChild(header);

    const weekdaysRow = document.createElement("div");
    weekdaysRow.className = "cal__weekdays";
    weekdaysRow.setAttribute("aria-hidden", "true");
    WEEKDAY_SHORT.forEach((wd) => {
      const span = document.createElement("span");
      span.className = "cal__weekday";
      span.textContent = wd;
      weekdaysRow.appendChild(span);
    });
    container.appendChild(weekdaysRow);

    const grid = document.createElement("div");
    grid.className = "cal__grid";
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", `${MONTH_NAMES[viewMonth]} ${viewYear}`);

    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let i = 0; i < startOffset; i += 1) {
      const spacer = document.createElement("span");
      spacer.className = "cal__day cal__day--outside";
      spacer.setAttribute("aria-hidden", "true");
      grid.appendChild(spacer);
    }

    const todayISO = toISODate(today);

    // Ensure focusedISO belongs to the displayed month for roving tabindex
    const focusDateObj = parseISODate(focusedISO);
    if (
      focusDateObj.getFullYear() !== viewYear ||
      focusDateObj.getMonth() !== viewMonth
    ) {
      const fallbackDay =
        viewYear === today.getFullYear() && viewMonth === today.getMonth()
          ? today.getDate()
          : 1;
      focusedISO = toISODate(new Date(viewYear, viewMonth, fallbackDay));
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(viewYear, viewMonth, day);
      const iso = toISODate(dateObj);
      const enabled = isDateBookable(iso, { today, maxDate, closedDates });
      const isSelected = iso === currentSelected;
      const isToday = iso === todayISO;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal__day";
      if (isToday) btn.classList.add("cal__day--today");
      if (isSelected) btn.classList.add("cal__day--selected");

      btn.textContent = String(day);
      btn.dataset.date = iso;
      btn.setAttribute("aria-label", formatReadableDate(iso));
      btn.setAttribute("aria-selected", String(isSelected));
      btn.tabIndex = iso === focusedISO ? 0 : -1;

      if (!enabled) {
        btn.disabled = true;
        btn.setAttribute("aria-disabled", "true");
      }

      btn.addEventListener("click", () => {
        if (!enabled) return;
        currentSelected = iso;
        focusedISO = iso;
        render({ restoreFocus: true });
        if (typeof onSelect === "function") onSelect(iso);
      });

      btn.addEventListener("keydown", (e) => handleGridKeydown(e, dateObj));
      grid.appendChild(btn);
    }

    container.appendChild(grid);

    if (restoreFocus) {
      const target = grid.querySelector(`[data-date="${focusedISO}"]`);
      if (target) target.focus();
    }
  }

  function shiftMonth(delta, focusDay = null) {
    const next = clampMonth(viewYear, viewMonth + delta);
    viewYear = next.y;
    viewMonth = next.m;
    if (focusDay !== null) {
      const maxD = new Date(viewYear, viewMonth + 1, 0).getDate();
      focusedISO = toISODate(
        new Date(viewYear, viewMonth, Math.min(focusDay, maxD))
      );
    }
    render({ restoreFocus: true });
  }

  function moveFocusToDate(targetDate) {
    let clamped = targetDate;
    if (clamped < today) clamped = today;
    if (clamped > maxDate) clamped = maxDate;
    viewYear = clamped.getFullYear();
    viewMonth = clamped.getMonth();
    focusedISO = toISODate(clamped);
    render({ restoreFocus: true });
  }

  function handleGridKeydown(e, currentDate) {
    const key = e.key;
    if (key === "ArrowLeft") {
      e.preventDefault();
      moveFocusToDate(addDays(currentDate, -1));
    } else if (key === "ArrowRight") {
      e.preventDefault();
      moveFocusToDate(addDays(currentDate, 1));
    } else if (key === "ArrowUp") {
      e.preventDefault();
      moveFocusToDate(addDays(currentDate, -7));
    } else if (key === "ArrowDown") {
      e.preventDefault();
      moveFocusToDate(addDays(currentDate, 7));
    } else if (key === "Home") {
      e.preventDefault();
      moveFocusToDate(addDays(currentDate, -currentDate.getDay()));
    } else if (key === "End") {
      e.preventDefault();
      moveFocusToDate(addDays(currentDate, 6 - currentDate.getDay()));
    } else if (key === "PageUp") {
      e.preventDefault();
      shiftMonth(-1, currentDate.getDate());
    } else if (key === "PageDown") {
      e.preventDefault();
      shiftMonth(1, currentDate.getDate());
    } else if (key === "Enter" || key === " ") {
      e.preventDefault();
      const iso = toISODate(currentDate);
      if (isDateBookable(iso, { today, maxDate, closedDates })) {
        currentSelected = iso;
        focusedISO = iso;
        render({ restoreFocus: true });
        if (typeof onSelect === "function") onSelect(iso);
      }
    }
  }

  render();

  return {
    setSelected(iso) {
      currentSelected = iso;
      if (iso) {
        const d = parseISODate(iso);
        viewYear = d.getFullYear();
        viewMonth = d.getMonth();
        focusedISO = iso;
      }
      render();
    },
    getBounds() {
      return { today, maxDate };
    },
  };
}
