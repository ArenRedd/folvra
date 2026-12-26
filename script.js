(() => {
  // src/interactions/local-file.js
  function textureUrl(url) {
    return window.FolvraLocalTextures?.[url.split("/").pop()] ?? url;
  }
  async function prepareLocalTextures() {
    if (location.protocol !== "file:") return;
    await new Promise((resolve) => {
      const pack = document.createElement("script");
      pack.src = "./vendor/local-textures.js";
      pack.onload = pack.onerror = resolve;
      document.head.append(pack);
    });
    for (const image of document.querySelectorAll("img[src]")) {
      const local = textureUrl(image.src);
      if (local !== image.src) image.src = local;
    }
    for (const plate of document.querySelectorAll("[data-mask]")) {
      plate.dataset.mask = textureUrl(plate.dataset.mask);
    }
  }

  // src/interactions/visit.js
  function download(filename, mime, contents) {
    const url = URL.createObjectURL(new Blob([contents], { type: mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6e4);
  }
  function startVisits(dialog) {
    const booking = dialog.querySelector(".booking-content");
    const start = booking.querySelector("input");
    const contact = dialog.querySelector(".contact-content");
    const message = contact.querySelector("textarea");
    const localInput = (date) =>
      new Date(+date - date.getTimezoneOffset() * 6e4)
        .toISOString()
        .slice(0, 16);
    contact.querySelector("#download-inquiry").addEventListener("click", () => {
      if (!contact.reportValidity()) return;
      const fields = new FormData(contact);
      download(
        "folvra-studio-inquiry.txt",
        "text/plain;charset=utf-8",
        [
          "Folvra \u2014 Studio inquiry",
          "",
          fields.get("studio"),
          fields.get("email"),
          "",
          message.value.trim(),
          "",
        ].join("\n"),
      );
      contact.querySelector(".save-status").textContent = "Inquiry file ready.";
    });
    document
      .querySelector('[data-dialog="booking"]')
      .addEventListener("click", () => {
        dialog.querySelector(".login-content").hidden = true;
        contact.hidden = true;
        booking.hidden = false;
        dialog.querySelector("#dialog-title").textContent = "Book a demo";
        dialog.querySelector("#dialog-label").textContent = "Studio visit";
        booking.querySelector(".save-status").textContent = "";
        const tomorrow = /* @__PURE__ */ new Date();
        start.min = localInput(tomorrow);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(10, 0, 0, 0);
        start.value = localInput(tomorrow);
        start.setCustomValidity("");
        dialog.showModal();
        start.focus();
      });
    start.addEventListener("input", () => start.setCustomValidity(""));
    booking.addEventListener("submit", (event) => {
      event.preventDefault();
      const date = new Date(start.value);
      if (!Number.isFinite(+date) || date <= /* @__PURE__ */ new Date()) {
        start.setCustomValidity("Choose a time in the future.");
        start.reportValidity();
        return;
      }
      const stamp = (value) =>
        value
          .toISOString()
          .replace(/[-:]/g, "")
          .replace(/\.\d{3}/, "");
      const url = new URL(location.href);
      url.hash = "ledger";
      url.search = "";
      download(
        "folvra-studio-demo.ics",
        "text/calendar;charset=utf-8",
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Folvra//Studio visit//EN",
          "BEGIN:VEVENT",
          "UID:" + date.getTime() + "-studio-demo@folvra",
          "DTSTAMP:" + stamp(/* @__PURE__ */ new Date()),
          "DTSTART:" + stamp(date),
          "DTEND:" + stamp(/* @__PURE__ */ new Date(+date + 12e5)),
          "SUMMARY:Folvra self-guided studio demo",
          "URL:" + url.href,
          "END:VEVENT",
          "END:VCALENDAR",
          "",
        ].join("\r\n"),
      );
      booking.querySelector(".save-status").textContent =
        "Calendar file ready.";
    });
    dialog.addEventListener("close", () => {
      booking.hidden = true;
    });
  }

  // src/interactions/navigation.js
  function startNavigation() {
    "use strict";
    const page = document.querySelector(".page");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scrollEngine;
    const content = page.querySelector(".page-content");
    function configureScroll() {
      if (reduced.matches) {
        scrollEngine?.destroy();
        scrollEngine = null;
        document.documentElement.classList.remove("has-locomotive");
        return;
      }
      if (!scrollEngine && window.LocomotiveScroll) {
        scrollEngine = new LocomotiveScroll({
          lenisOptions: {
            wrapper: page,
            content,
            lerp: 0.13,
            smoothWheel: true,
            syncTouch: false,
          },
        });
        document.documentElement.classList.add("has-locomotive");
      }
    }
    page.addEventListener("tourbegin", () =>
      scrollEngine?.scrollTo(0, { immediate: true, force: true }),
    );
    const printedCopy = document.querySelectorAll(
      [
        ".hero-summary",
        ".ap-intro",
        ".ap-caption h3",
        ".sv-intro-copy",
        ".sv-card h3",
        ".sv-card-copy",
        "#letters-title",
        ".art-caption h2",
        ".quote-text",
        ".foundation-summary",
        ".footer-lead > p",
      ].join(","),
    );
    for (const element of printedCopy) element.classList.add("press-reveal");
    const printedLines = document.querySelectorAll(".ink-title,.press-reveal");
    const inkObserver = new IntersectionObserver(
      (entries2) => {
        for (const entry of entries2)
          entry.target.classList.toggle("ink-visible", entry.isIntersecting);
      },
      { root: page, rootMargin: "0px 0px -3% 0px" },
    );
    for (const element of printedLines) inkObserver.observe(element);
    configureScroll();
    reduced.addEventListener("change", configureScroll);
    document.fonts.ready.then(() =>
      requestAnimationFrame(() => scrollEngine?.resize()),
    );
    function navigateTo(section, immediate = false) {
      if (scrollEngine) {
        scrollEngine.scrollTo(section, { immediate });
      } else {
        section.scrollIntoView({ block: "start", behavior: "instant" });
      }
    }
    const menuToggle = document.querySelector(".menu-button");
    const menu = document.querySelector("#mobile-menu");
    const closeMenu = () => {
      menu.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
    };
    menuToggle.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".topbar")) closeMenu();
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;
      const section = document.getElementById(anchor.hash.slice(1));
      if (!section) return;
      e.preventDefault();
      closeMenu();
      navigateTo(section);
      if (location.hash !== anchor.hash)
        history.pushState(null, "", anchor.hash);
    });
    function restoreLocation() {
      let name;
      try {
        name = decodeURIComponent(location.hash.slice(1));
      } catch {
        return;
      }
      if (!name) {
        navigateTo(document.getElementById("home"), true);
        return;
      }
      const aliases = {
        top: "home",
        main: "home",
        ledger: "platform",
        workflow: "solutions",
        handoffs: "transfers",
        numbers: "letters",
      };
      const target = document.getElementById(aliases[name] || name);
      if (target) navigateTo(target, true);
    }
    if (!location.hash) page.focus({ preventScroll: true });
    else
      document.fonts.ready.then(() => requestAnimationFrame(restoreLocation));
    window.addEventListener("popstate", () =>
      requestAnimationFrame(restoreLocation),
    );
    window.addEventListener("hashchange", () =>
      requestAnimationFrame(restoreLocation),
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.hidden) {
        closeMenu();
        menuToggle.focus();
      }
    });
    const entries = [
      "PRINT RUN / 480 COPIES",
      "PROJECT / BF-034",
      "ADVANCE RECEIVED",
      "PAPER / 120 GSM",
      "CREW DAY / 08",
      "COST CODE / TW-824",
      "PROOF / SIGNED",
      "BATCH / 72",
      "INVOICE / KV-091",
      "FREIGHT BOOKED",
      "EDITION / 16",
      "BINDERY / 240 UNITS",
      "DEPOSIT / 35%",
      "VENDOR / VEYSETT",
      "STOCKHOLM / SEK",
      "SUPPLIER PAID",
      "PAYMENT / 831.65",
      "RESERVE / 14,160.32",
    ];
    let seed = 29528;
    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    document.querySelectorAll(".ledger-light").forEach((layer) => {
      const canvas = layer.querySelector("canvas");
      const hero = !layer.classList.contains("foundation-matrix");
      function paint() {
        canvas.width = 1944;
        canvas.height = Math.max(
          200,
          Math.round(
            1944 * (layer.clientHeight / Math.max(1, layer.clientWidth)),
          ),
        );
        const ctx = canvas.getContext("2d");
        const printSize = Math.max(
          11,
          Math.round((11 * canvas.width) / Math.max(1, layer.clientWidth)),
        );
        ctx.font = printSize + 'px "Geist Mono", monospace';
        seed = 29528;
        for (let y = 4; y < canvas.height + 12; y += printSize * 1.8) {
          let x = -135 * random();
          while (x < canvas.width) {
            const label = entries[Math.floor(random() * entries.length)];
            ctx.fillStyle =
              "rgba(73,68,55," +
              (hero ? 0.15 : 0.07) * (0.28 + 0.72 * random()) +
              ")";
            ctx.fillText(label, x, y);
            x += ctx.measureText(label).width + 8 + random() * 25;
          }
        }
        if (hero) {
          const paper = layer.parentElement.querySelector(".hero-paper canvas");
          paper.width = canvas.width;
          paper.height = canvas.height;
          paper.getContext("2d").drawImage(canvas, 0, 0);
        }
      }
      new ResizeObserver(paint).observe(layer);
      document.fonts.ready.then(paint);
      if (!hero) return;
      const section = layer.closest("section");
      section.addEventListener("pointermove", (e) => {
        const box = section.getBoundingClientRect();
        layer.style.setProperty(
          "--spot-x",
          (100 * (e.clientX - box.left)) / box.width + "%",
        );
        layer.style.setProperty(
          "--spot-y",
          (100 * (e.clientY - box.top)) / box.height + "%",
        );
        layer.style.setProperty("--spot-alpha", "1");
      });
      section.addEventListener("pointerleave", () =>
        layer.style.setProperty("--spot-alpha", "0"),
      );
    });
    const dialog = document.querySelector("#local-dialog");
    const form = dialog.querySelector(".contact-content");
    const message = form.querySelector("textarea");
    const status = form.querySelector(".save-status");
    startVisits(dialog);
    document
      .querySelectorAll('[data-dialog]:not([data-dialog="booking"])')
      .forEach((button) =>
        button.addEventListener("click", () => {
          closeMenu();
          const contact = button.dataset.dialog === "contact";
          form.hidden = !contact;
          dialog.querySelector(".login-content").hidden = contact;
          dialog.querySelector("#dialog-title").textContent = contact ? "Studio inquiry" : "The studio ledger";
          dialog.querySelector("#dialog-label").textContent = contact ? "Contact" : "Demo workspace";
          status.textContent = "";
          dialog.showModal();
        }),
      );
    dialog
      .querySelector(".dialog-close")
      .addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dialog.close();
      }
    });
    dialog.querySelector("#open-portfolio").addEventListener("click", () => {
      dialog.close();
      navigateTo(document.querySelector("#platform"));
    });
    try {
      const draft = JSON.parse(localStorage.getItem("folvra-inquiry-draft") || "null");
      if (draft) {
        for (const key of ["studio", "email", "message"]) form.elements[key].value = draft[key] || "";
      } else {
        message.value = localStorage.getItem("folvra-project-inquiry") || "";
      }
    } catch {}
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!message.value.trim()) {
        message.focus();
        return;
      }
      try {
        localStorage.setItem("folvra-inquiry-draft", JSON.stringify(Object.fromEntries(new FormData(form))));
        status.textContent = "Draft saved on this device.";
      } catch {
        status.textContent =
          "This browser could not save the draft. You can copy your inquiry above.";
      }
    });
    if (!reduced.matches) {
      const observer = new IntersectionObserver(
        (records) =>
          records.forEach((record) => {
            if (!record.isIntersecting) return;
            record.target.classList.remove("waiting");
            if (record.target.classList.contains("foundation-art"))
              record.target.classList.add("placing");
            observer.unobserve(record.target);
          }),
        { root: page, threshold: 0.08 },
      );
      document.querySelectorAll(".motion-in,.foundation-art").forEach((el) => {
        if (el.classList.contains("motion-in")) el.classList.add("waiting");
        observer.observe(el);
      });
    }
  }

  // src/interactions/advance.js
  var storageKey = "folvra.demo.architectural-study.advance.v1";
  var advanceAmount = 9600;
  function readAdvance() {
    try {
      return localStorage.getItem(storageKey) === "recorded";
    } catch {
      return false;
    }
  }
  var recorded = readAdvance();
  function hasAdvance() {
    return recorded;
  }
  function toggleAdvance() {
    recorded = !recorded;
    try {
      if (recorded) localStorage.setItem(storageKey, "recorded");
      else localStorage.removeItem(storageKey);
    } catch {}
    window.dispatchEvent(new Event("advancechange"));
  }
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) {
      recorded = readAdvance();
      window.dispatchEvent(new Event("advancechange"));
    }
  });

  // src/interactions/ledger.js
  function startLedger() {
    const platform = document.getElementById("platform");
    if (!platform) return;
    const within = (selector) => platform.querySelector(selector);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const periods = ["All", "1H", "1D", "1W", "1Y"];
    const quarters = {
      Q3: {
        opening: 54500,
        received: 142880,
        spent: 112619.48,
        range: "Jul 1 \u2013 Sep 30",
        envelopes: [42180.2, 28420, 14160.32],
      },
      Q2: {
        opening: 46280,
        received: 117600,
        spent: 109380,
        range: "Apr 1 \u2013 Jun 30",
        envelopes: [26100, 18100, 10300],
      },
      Q1: {
        opening: 38600,
        received: 98400,
        spent: 90720,
        range: "Jan 1 \u2013 Mar 31",
        envelopes: [24200, 14200, 7880],
      },
    };
    const closing = (q) =>
      Number((q.opening + q.received - q.spent).toFixed(2));
    const dollars = (value, digits = 2) =>
      "$" +
      value.toLocaleString("en-US", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
    const invoices = {
      Q3: { id: "TW-824", supplier: "Ternwick", job: "BF-034", amount: 3420 },
      Q2: { id: "VE-208", supplier: "Veysett", job: "OR-027", amount: 1880 },
      Q1: { id: "KE-017", supplier: "Kelmora", job: "SA-014", amount: 2460 },
    };
    const invoiceStages = { Q1: 0, Q2: 0, Q3: 0 };
    const statusNames = ["Received", "Approved", "Paid"];
    let period = "Q3",
      interval = 0,
      view = "balance";
    function setBalance(value) {
      within(".ap-balance-value").textContent = dollars(Math.floor(value), 0);
      within(".ap-amount em").textContent = value.toFixed(2).slice(-3);
    }
    let plotted = [];
    const scrubber = within(".receipt-scrubber");
    function inspectReceipt(value) {
      const i = Math.max(0, Math.min(plotted.length - 1, Math.round(value)));
      if (!plotted.length) return;
      scrubber.value = String(i);
      const x = i / (plotted.length - 1),
        y = plotted[i];
      const formatted = dollars(4800 - (y / 110) * 3200);
      within(".sample-guide").setAttribute(
        "d",
        "M" + (500 * x).toFixed(2) + " 110V" + y.toFixed(2),
      );
      const dot = within(".sample-dot");
      dot.style.left = x * 100 + "%";
      dot.style.top = (y / 110) * 100 + "%";
      within(".ap-chart-amount").textContent = formatted;
      scrubber.setAttribute(
        "aria-valuetext",
        formatted + " in receipts, sample " + (i + 1) + " of " + plotted.length,
      );
    }
    scrubber.addEventListener("input", () =>
      inspectReceipt(Number(scrubber.value)),
    );
    scrubber.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || event.buttons) return;
      const box = scrubber.getBoundingClientRect();
      inspectReceipt(
        ((event.clientX - box.left) / box.width) * (plotted.length - 1),
      );
    });
    function drawChart() {
      const seed = interval + (3 - Number(period.slice(1))) * 3;
      const anchors = [
        58, 77, 38, 81, 46, 71, 64, 91, 76, 88, 73, 69, 79, 63, 48, 54, 50, 61,
        47, 75, 82, 74, 81, 87, 72, 66, 82, 62, 67, 57, 72, 63, 75, 56, 68,
      ];
      const prices = [],
        bars = [];
      plotted = [];
      let state = 1619 + seed * 169;
      const noise = () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
      };
      for (let n = 0; n < 175; n++) {
        const p = n / 174,
          ix = Math.min(
            anchors.length - 2,
            Math.floor(p * (anchors.length - 1)),
          );
        const q = p * (anchors.length - 1) - ix,
          h =
            anchors[(ix + seed) % anchors.length] * (1 - q) +
            anchors[(ix + seed + 1) % anchors.length] * q;
        const y = 110 - h * 0.66 + (noise() - 0.5) * 5;
        plotted.push(y);
        prices.push(
          (n ? "L" : "M") + (p * 500).toFixed(2) + " " + y.toFixed(2),
        );
        const barHeight = Math.max(
          4,
          h * (0.56 + noise() * 0.65) * (0.82 + 0.16 * Math.sin(p * 18)),
        );
        bars.push(
          "M" +
            (p * 500).toFixed(2) +
            " 110v-" +
            barHeight.toFixed(2) +
            "h2.3V110z",
        );
      }
      within(".ap-bars").setAttribute("d", bars.join(""));
      within(".ap-trend").setAttribute("d", prices.join(""));
      const month = ["Jan", "Apr", "Jul"][Number(period.slice(1)) - 1];
      const labels = [
        ["Week 1", "", "Wk 4", "", "Wk 7", "", "Wk 10", "", "Wk 13"],
        ["09:00", "", "09:15", "", "09:30", "", "09:45", "", "10:00"],
        ["09:00", "", "11:00", "", "13:00", "", "15:00", "", "17:00"],
        ["Mon", "", "Tue", "", "Wed", "", "Thu", "", "Fri"],
        ["Jan", "", "Apr", "", "Jul", "", "Oct", "", "Dec"],
      ][interval];
      within(".receipt-label").textContent =
        interval === 0
          ? "Receipts \xB7 " + month + " quarter"
          : "Receipts \xB7 " + periods[interval];
      Array.from(within(".ap-ticks").children).forEach(
        (tick, i) => (tick.textContent = labels[i]),
      );
      inspectReceipt(Number(scrubber.value));
    }
    function pressed(group, index) {
      Array.from(group.querySelectorAll("button")).forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === index));
      });
    }
    function wireGroup(selector, select) {
      const group = within(selector);
      const buttons = Array.from(group.querySelectorAll("button"));
      group.addEventListener("click", (event) => {
        const index = buttons.indexOf(event.target.closest("button"));
        if (index >= 0) select(index);
      });
      return (index) => pressed(group, index);
    }
    function repaint(element, kind = "readout-change") {
      if (motion.matches || element.closest("[hidden]")) return;
      const frames =
        kind === "chart"
          ? [{ clipPath: "inset(0 98% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }]
          : [
              { opacity: 0.28, transform: "translateY(5px)" },
              { opacity: 1, transform: "translateY(0)" },
            ];
      element.animate(frames, {
        duration: kind === "chart" ? 720 : 360,
        easing: "cubic-bezier(.2,.7,.25,1)",
      });
    }
    function renderQuarter() {
      const quarter = quarters[period],
        invoice = invoices[period],
        stage = invoiceStages[period];
      const payment = stage === 2 ? invoice.amount : 0;
      const advance = period === "Q3" && hasAdvance() ? advanceAmount : 0;
      within(".advance-receipt").hidden = !advance;
      const available = closing(quarter) - payment + advance;
      setBalance(available);
      const totals = {
        received: quarter.received + advance,
        spent: quarter.spent + payment,
        opening: quarter.opening,
      };
      for (const [field, value] of Object.entries(totals))
        within("[data-ap-stat=" + field + "]").textContent = dollars(value);
      within("[data-range]").textContent = quarter.range;
      platform.querySelectorAll("[data-envelope]").forEach((output, index) => {
        const amount =
          quarter.envelopes[index] + (index === 1 ? advance - payment : 0);
        output.textContent = dollars(amount);
        output
          .closest("[style]")
          .style.setProperty("--h", (100 * amount) / available + "%");
      });
      within(".invoice-state").textContent = statusNames[stage];
      within(".invoice-amount").textContent = dollars(invoice.amount);
      for (const node of platform.querySelectorAll("[data-invoice]"))
        node.textContent = invoice[node.dataset.invoice];
      within(".invoice-action").textContent = [
        "Approve invoice",
        "Post payment",
        "Reset example",
      ][stage];
      within(".invoice-pane").dataset.stage = stage;
      Array.from(within(".invoice-steps").children).forEach((item, index) => {
        item.classList.toggle("complete", index <= stage);
        if (index === stage) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      });
      drawChart();
    }
    const quarterButtons = wireGroup(".ap-years", (index) => {
      period = ["Q3", "Q2", "Q1"][index];
      quarterButtons(index);
      renderQuarter();
      repaint(within("#view-" + view));
    });
    const intervalButtons = wireGroup(".ap-windows", (index) => {
      interval = index;
      intervalButtons(index);
      drawChart();
      repaint(within(".ap-plot"), "chart");
    });
    const viewKeys = ["balance", "receipts", "invoice"];
    function showView(index) {
      view = viewKeys[index];
      viewButtons(index);
      for (const key of viewKeys) within("#view-" + key).hidden = key !== view;
      repaint(within("#view-" + view));
      if (view === "receipts") repaint(within(".ap-plot"), "chart");
    }
    const viewButtons = wireGroup(".ledger-views", showView);
    function advanceInvoice() {
      invoiceStages[period] = (invoiceStages[period] + 1) % 3;
      renderQuarter();
      repaint(within(".invoice-state"));
    }
    within(".invoice-action").addEventListener("click", advanceInvoice);
    const currencies = [
      ["USD", 1],
      ["EUR", 0.92],
      ["GBP", 0.79],
      ["JPY", 151.2],
      ["CAD", 1.37],
    ];
    let currency = 0,
      budget = 0;
    function showCurrency(index) {
      currency = index;
      currencyButtons(index);
      const [code, rate] = currencies[index];
      within(".converted-code").textContent = code;
      within(".converted-value").textContent = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
        currencyDisplay: "narrowSymbol",
      }).format(1250 * rate);
      repaint(within(".converted"));
    }
    const currencyButtons = wireGroup(".ap-currency", showCurrency);
    const budgets = [
      [18640, 12480, 7, 16, "Brindlefold"],
      [32400, 23600, 11, 24, "Ternwick"],
      [7850, 5320, 4, 9, "Orriven"],
    ];
    const starred = /* @__PURE__ */ new Set();
    function showBudget(index) {
      budget = index;
      budgetButtons(index);
      const [total, committed, suppliers, orders, studio] = budgets[index];
      within(".budget-amount").textContent = dollars(total);
      const fields = [
        dollars(committed),
        dollars(total - committed),
        suppliers,
        orders,
        studio,
      ];
      platform
        .querySelectorAll("[data-budget]")
        .forEach((el) => (el.textContent = fields[Number(el.dataset.budget)]));
      within(".budget-meter i").style.width = (committed / total) * 100 + "%";
      within(".ap-star").setAttribute(
        "aria-pressed",
        String(starred.has(index)),
      );
      within(".ap-star").textContent = starred.has(index) ? "\u2605" : "\u2606";
      repaint(within(".ap-market-info"));
    }
    const budgetButtons = wireGroup(".ap-order", showBudget);
    within(".ap-star").addEventListener("click", () => {
      if (starred.has(budget)) starred.delete(budget);
      else starred.add(budget);
      showBudget(budget);
    });
    function playback(selector, advance, delay) {
      const surface = within(selector),
        toggle = surface.querySelector(".demo-play");
      let enabled = !motion.matches,
        inView = false,
        hovering = false,
        explicitPlay = false,
        timer;
      function schedule() {
        clearTimeout(timer);
        const focused = surface.contains(document.activeElement);
        const running =
          enabled &&
          inView &&
          !document.hidden &&
          !platform.closest(".playing") &&
          (explicitPlay || (!hovering && !focused));
        surface.classList.toggle("demo-running", running);
        toggle.setAttribute(
          "aria-label",
          (enabled ? "Pause " : "Play ") + toggle.dataset.demoName + " demo",
        );
        toggle.title = toggle.getAttribute("aria-label");
        toggle.dataset.enabled = String(enabled);
        if (running)
          timer = setTimeout(() => {
            advance();
            schedule();
          }, delay);
      }
      surface.addEventListener("click", (event) => {
        if (!event.target.closest("button,input")) return;
        if (toggle.contains(event.target)) {
          enabled = !enabled;
          explicitPlay = enabled;
        } else {
          enabled = false;
          explicitPlay = false;
        }
        schedule();
      });
      surface.addEventListener("input", () => {
        enabled = false;
        explicitPlay = false;
        schedule();
      });
      surface.addEventListener("pointerenter", (e) => {
        hovering = e.pointerType === "mouse";
        schedule();
      });
      surface.addEventListener("pointerleave", () => {
        hovering = false;
        explicitPlay = false;
        schedule();
      });
      surface.addEventListener("focusin", (e) => {
        if (e.target !== toggle) explicitPlay = false;
        schedule();
      });
      surface.addEventListener("focusout", () => queueMicrotask(schedule));
      new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting && entry.intersectionRatio >= 0.35;
          schedule();
        },
        { root: document.querySelector(".page"), threshold: [0, 0.35] },
      ).observe(surface);
      new MutationObserver(schedule).observe(
        platform.closest(".gallery-wall"),
        {
          attributes: true,
          attributeFilter: ["class"],
        },
      );
      document.addEventListener("visibilitychange", schedule);
      motion.addEventListener("change", () => {
        enabled = !motion.matches;
        explicitPlay = false;
        schedule();
      });
      schedule();
    }
    window.addEventListener("advancechange", renderQuarter);
    renderQuarter();
    showBudget(0);
    playback(
      ".ap-dash",
      () => {
        if (view === "invoice") {
          if (invoiceStages[period] < 2) {
            advanceInvoice();
            return;
          }
          advanceInvoice();
        }
        showView((viewKeys.indexOf(view) + 1) % viewKeys.length);
      },
      4700,
    );
    playback(
      ".currency-window",
      () => showCurrency((currency + 1) % currencies.length),
      3600,
    );
    playback(
      ".ap-market",
      () => showBudget((budget + 1) % budgets.length),
      4200,
    );
    document
      .querySelector(".page")
      .addEventListener("tourbegin", () => showView(0));
    const observe = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("ap-seen");
          observe.unobserve(entry.target);
        }
      },
      { threshold: 0.035 },
    );
    platform.classList.add("ap-ready");
    platform
      .querySelectorAll(".ap-reveal")
      .forEach((el) => observe.observe(el));
  }

  // src/interactions/letters.js
  function startLetters() {
    const section = document.getElementById("letters");
    if (!section) return;
    const pages = [...section.querySelectorAll("[data-letter-page]")];
    const count = section.querySelector("[data-letter-count]");
    const number = (value) => String(value).padStart(2, "0");
    let index = 0;
    for (const button of section.querySelectorAll("[data-step]")) {
      button.addEventListener("click", () => {
        pages[index].hidden = true;
        index =
          (index + Number(button.dataset.step) + pages.length) % pages.length;
        pages[index].hidden = false;
        count.textContent = number(index + 1) + " / " + number(pages.length);
      });
    }
  }

  // src/interactions/water.js
  function startWater() {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const vertex = `#version 300 es
    out vec2 screenUv;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
      screenUv = vec2((p.x + 1.0) * .5, (1.0 - p.y) * .5);
      gl_Position = vec4(p, 0, 1);
    }`;
    const fragment = `#version 300 es
    precision highp float;
    in vec2 screenUv;
    out vec4 color;
    uniform sampler2D photo, mask;
    uniform vec2 span, origin;
    uniform float t, horizon, strength;
    void main() {
      vec2 uv = origin + screenUv * span;
      if (uv.y < horizon) discard;
      float wet = texture(mask, uv).r;
      if (wet < .006) discard;
      float depth = clamp((uv.y-horizon)/(1.0-horizon),0.0,1.0);
      float distanceFade = smoothstep(.008,.19,depth);
      // Perspective compresses wave spacing towards the far shore.
      vec2 plane = vec2((uv.x-.5)/(depth+.36), 1.0/(depth+.36));
      float broad = sin(15.7*plane.y + 3.5*plane.x - .82*t);
      float crossWind = sin(27.3*plane.y - 9.0*plane.x + 1.16*t + .8*broad);
      float ripple = sin(58.1*plane.y + 12.7*plane.x - 1.53*t + 1.5*crossWind);
      float fine = sin(102.3*plane.y - 16.1*plane.x + 1.87*t + 1.9*ripple);
      float swell = .48*broad + .32*crossWind + .15*ripple + .05*fine;
      float amplitude = distanceFade * (.14 + .86*depth) * strength * wet;
      vec2 bend = vec2(.00155*(.6*crossWind+.4*ripple), .0056*swell) * amplitude;
      vec3 reflected = texture(photo, clamp(uv + bend, vec2(.0003), vec2(.9997))).rgb;
      float luma = dot(reflected, vec3(.2126,.7152,.0722));
      // Modulate glints already in the image, preserving its light direction.
      float glint = smoothstep(.27,.81,luma) * (.52*ripple + .48*fine);
      reflected += amplitude * (.031*glint + .006*swell);
      color = vec4(reflected, wet);
    }`;
    function makeRenderer(plate, photo, shoreline) {
      const canvas = plate.querySelector("canvas");
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        powerPreference: "low-power",
      });
      if (!gl) return null;
      const program = gl.createProgram();
      for (const [kind, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return null;
      }
      gl.useProgram(program);
      const uniforms = {};
      for (const name of [
        "photo",
        "mask",
        "span",
        "origin",
        "t",
        "horizon",
        "strength",
      ])
        uniforms[name] = gl.getUniformLocation(program, name);
      [photo, shoreline].forEach((image, unit) => {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR,
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(unit ? uniforms.mask : uniforms.photo, unit);
      });
      const lake = plate.classList.contains("lake-water");
      const horizon = lake ? 0.523 : 0.535;
      gl.uniform1f(uniforms.horizon, horizon);
      gl.uniform1f(uniforms.strength, lake ? 0.8 : 1);
      let scissorHeight = 0;
      function resize() {
        const w = plate.clientWidth,
          h = plate.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min(devicePixelRatio, 1.5, 2400 / Math.max(w, h));
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
        const sx = w / (scale * photo.naturalWidth),
          sy = h / (scale * photo.naturalHeight);
        const style = getComputedStyle(plate);
        const ox = (1 - sx) * parseFloat(style.getPropertyValue("--focus-x"));
        const oy = (1 - sy) * parseFloat(style.getPropertyValue("--focus-y"));
        gl.uniform2f(uniforms.span, sx, sy);
        gl.uniform2f(uniforms.origin, ox, oy);
        scissorHeight = Math.min(
          canvas.height,
          Math.max(0, Math.ceil(canvas.height * (1 - (horizon - oy) / sy)) + 1),
        );
      }
      const observer = new ResizeObserver(resize);
      observer.observe(plate);
      resize();
      return {
        draw(seconds) {
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(0, 0, canvas.width, scissorHeight);
          gl.uniform1f(uniforms.t, seconds);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        disconnect() {
          observer.disconnect();
        },
      };
    }
    for (const plate of document.querySelectorAll(".water-plate")) {
      let frame = function (now) {
        tick = 0;
        if (!allowed()) return;
        if (!last || now - last >= 1e3 / 30 - 0.8) {
          elapsed += last ? Math.min(now - last, 80) / 1e3 : 0;
          renderer.draw(elapsed);
          plate.classList.add("is-flowing");
          last = now;
        }
        tick = requestAnimationFrame(frame);
      };
      const photo = plate.querySelector("img"),
        canvas = plate.querySelector("canvas");
      const toggle = plate.parentElement.querySelector(".demo-play");
      let visible = false,
        ready2 = null,
        renderer = null,
        tick = 0,
        elapsed = 0,
        last = 0;
      const allowed = () =>
        visible &&
        !document.hidden &&
        !reduced.matches &&
        toggle.dataset.enabled !== "false";
      async function sync() {
        if (!allowed()) {
          cancelAnimationFrame(tick);
          tick = 0;
          last = 0;
          if (reduced.matches) plate.classList.remove("is-flowing");
          return;
        }
        if (!ready2) {
          const mask = new Image();
          mask.src = plate.dataset.mask;
          ready2 = Promise.all([photo.decode(), mask.decode()])
            .then(() => makeRenderer(plate, photo, mask))
            .catch(() => null);
        }
        renderer = await ready2;
        if (renderer && allowed() && !tick) tick = requestAnimationFrame(frame);
      }
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        cancelAnimationFrame(tick);
        tick = 0;
        last = 0;
        plate.classList.remove("is-flowing");
        renderer?.disconnect();
        renderer = null;
        ready2 = Promise.resolve(null);
      });
      canvas.addEventListener("webglcontextrestored", () => {
        ready2 = null;
        sync();
      });
      new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          sync();
        },
        { root: document.querySelector(".page") },
      ).observe(plate);
      new MutationObserver(sync).observe(toggle, {
        attributes: true,
        attributeFilter: ["data-enabled"],
      });
      document.addEventListener("visibilitychange", sync);
      reduced.addEventListener("change", sync);
    }
  }

  // src/interactions/workflow.js
  function startWorkflow() {
    const services = document.querySelector(".sv-section");
    if (!services) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (window.IntersectionObserver && !reduce.matches) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("sv-arrived");
            observer.unobserve(entry.target);
          }
        },
        { threshold: 0.04 },
      );
      for (const el of document.querySelectorAll(".sv-appear"))
        observer.observe(el);
    }
    if (
      window.matchMedia("(hover: hover) and (pointer:fine)").matches &&
      !reduce.matches
    ) {
      for (const card of services.querySelectorAll(".sv-card")) {
        card.addEventListener(
          "pointermove",
          (event) => {
            const rect = card.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            const tilt = card.closest(".engraved-edition") ? 0.23 : 1;
            card.style.setProperty("--sv-tilt-x", `${-y * 13 * tilt}deg`);
            card.style.setProperty("--sv-tilt-y", `${x * 18 * tilt}deg`);
            card.style.setProperty("--sv-tilt-z", `${x * 7 * tilt}deg`);
          },
          { passive: true },
        );
        card.addEventListener("pointerleave", () => {
          for (const axis of ["x", "y", "z"])
            card.style.removeProperty(`--sv-tilt-${axis}`);
        });
      }
    }
  }

  // src/interactions/walkthrough-track.json
  var walkthrough_track_default = {
    camera: [
      [0, 1, 0, 0],
      [2.4, 1, 0, 0],
      [2.4667, 1.0751, -0.05924, -955e-5],
      [2.5333, 1.19, -0.15041, -0.0241],
      [2.6, 1.3051, -0.24168, -0.03881],
      [2.6667, 1.4177, -0.33065, -0.05392],
      [2.7333, 1.5231, -0.41445, -0.06701],
      [2.8, 1.6198, -0.49115, -0.07941],
      [2.8667, 1.705, -0.55863, -0.09066],
      [2.9333, 1.7784, -0.61645, -0.10079],
      [3, 1.8381, -0.6638, -0.10843],
      [3.0667, 1.8853, -0.70158, -0.11363],
      [3.1333, 1.925, -0.7353, -0.11231],
      [3.2, 1.9487, -0.75198, -0.1214],
      [3.2667, 1.9707, -0.77085, -0.11987],
      [3.3333, 1.9813, -0.77869, -0.12326],
      [3.4, 1.9914, -0.78635, -0.12496],
      [3.4667, 1.9952, -0.78933, -0.12573],
      [3.5333, 1.9979, -0.79122, -0.12684],
      [3.6, 1.9993, -0.79217, -0.12741],
      [3.6667, 1.9993, -0.79218, -0.12755],
      [3.7333, 1.9994, -0.7921, -0.12785],
      [3.8, 1.9993, -0.79203, -0.12798],
      [3.8667, 1.9991, -0.79187, -0.12806],
      [3.9333, 1.9993, -0.79001, -0.1273],
      [4, 1.9995, -0.77207, -0.12121],
      [4.0667, 1.9996, -0.75023, -0.11324],
      [4.1333, 1.9998, -0.73084, -0.10671],
      [4.2, 1.9996, -0.71508, -0.10094],
      [4.2667, 2.0001, -0.70328, -0.09671],
      [4.3333, 1.9998, -0.6887, -0.09188],
      [4.4, 2.0002, -0.63234, -0.08153],
      [4.4667, 1.9998, -0.56228, -0.07068],
      [4.5333, 1.9995, -0.4871, -0.06034],
      [4.6, 1.9994, -0.40521, -0.05254],
      [4.6667, 1.9999, -0.33288, -0.04629],
      [4.7333, 1.9995, -0.27395, -0.04175],
      [4.8, 1.9995, -0.22877, -0.03814],
      [4.8667, 2.0001, -0.19479, -0.03545],
      [4.9333, 1.9999, -0.16886, -0.03334],
      [5, 2, -0.14948, -0.03212],
      [5.0667, 1.9999, -0.13517, -0.0306],
      [5.1333, 2.0001, -0.14965, -0.02777],
      [5.2, 1.9998, -0.19815, -0.02238],
      [5.2667, 1.9995, -0.25544, -0.01717],
      [5.3333, 1.9997, -0.31769, -0.01269],
      [5.4, 1.9999, -0.37318, -917e-5],
      [5.4667, 1.9996, -0.41753, -66e-4],
      [5.5333, 1.9995, -0.45191, -441e-5],
      [5.6, 1.9997, -0.47812, -316e-5],
      [5.6667, 1.9995, -0.49767, -209e-5],
      [5.7333, 1.9996, -0.5125, -112e-5],
      [5.8, 1.9992, -0.5231, -65e-5],
      [5.8667, 1.9998, -0.51653, -19e-4],
      [5.9333, 1.9993, -0.46462, -792e-5],
      [6, 1.9997, -0.40303, -0.01452],
      [6.0667, 1.9996, -0.34428, -0.0208],
      [6.1333, 1.9996, -0.29608, -0.02528],
      [6.2, 1.9997, -0.25833, -0.02885],
      [6.2667, 1.9995, -0.22969, -0.03115],
      [6.3333, 1.9995, -0.20776, -0.03362],
      [6.4, 2, -0.19188, -0.03511],
      [6.4667, 2.0002, -0.17966, -0.03655],
      [6.5333, 1.9999, -0.17051, -0.03718],
      [6.6, 1.9998, -0.16366, -0.0377],
      [6.6667, 1.9999, -0.15856, -0.03837],
      [6.7333, 1.8485, -0.13298, -0.03254],
      [6.8, 1.5727, -0.08949, -0.02198],
      [6.8667, 1.3999, -0.06233, -0.01554],
      [6.9333, 1.2874, -0.04472, -0.01104],
      [7, 1.2068, -0.032, -794e-5],
      [7.0667, 1.1475, -0.02512, -566e-5],
      [7.1333, 1.1035, -0.0153, -398e-5],
      [7.2, 1.0735, -0.0113, -282e-5],
      [7.2667, 1.0511, -778e-5, -196e-5],
      [7.3333, 1.0348, -521e-5, -134e-5],
      [7.45, 1.012, -15e-4, -5e-4],
      [7.58, 1, 0, 0],
    ],
    scroll: [
      [0, 0],
      [6.86, 0],
      [6.933, 9],
      [7, 84],
      [7.067, 213],
      [7.133, 313],
      [7.2, 395],
      [7.267, 463],
      [7.333, 510],
      [7.4, 544],
      [7.4667, 567.4],
      [7.5333, 584.5],
      [7.6, 597.1],
      [7.6667, 607],
      [7.7333, 612.5],
      [7.8, 615.4],
      [7.9333, 618.8],
      [8.0667, 619.5],
      [8.1333, 628.2],
      [8.2667, 659.2],
      [8.3333, 669.3],
      [8.5333, 712.8],
      [8.6, 723.5],
      [8.6667, 729.5],
      [8.7333, 733.5],
      [8.8667, 736.9],
      [9, 738.2],
      [9.8, 738.2],
      [9.8667, 742.9],
      [9.9333, 782.3],
      [10, 859.2],
      [10.0667, 974.4],
      [10.1333, 1037.3],
      [10.2, 1082.1],
      [10.2667, 1114.3],
      [10.3333, 1137.1],
      [10.4, 1153.1],
      [10.4667, 1166.5],
      [10.5333, 1175.8],
      [10.6, 1181.2],
      [10.6667, 1184.5],
      [10.8, 1187.8],
      [11.8667, 1188.5],
      [11.9333, 1194.5],
      [12, 1222.7],
      [12.0667, 1274.2],
      [12.1333, 1361.2],
      [12.2667, 1483.7],
      [12.3333, 1535.2],
      [12.4, 1563.4],
      [12.4667, 1582.7],
      [12.6, 1607.5],
      [12.7333, 1622.2],
      [12.9333, 1627.6],
      [13.4, 1628.2],
      [13.4667, 1640.3],
      [13.5333, 1696.5],
      [13.6, 1808.3],
      [13.7333, 1965.6],
      [13.8667, 2063.9],
      [13.9333, 2089.4],
      [14, 2108.1],
      [14.0667, 2122.2],
      [14.2, 2140.9],
      [14.2667, 2147],
      [14.3333, 2149.7],
      [14.5333, 2153],
      [15.1333, 2153],
      [15.2, 2176.4],
      [15.2667, 2226.6],
      [15.3333, 2282.1],
      [15.4, 2312.9],
      [15.4667, 2347],
      [15.5333, 2365.1],
      [15.6, 2381.1],
      [15.7333, 2404.6],
      [15.8, 2409.9],
      [15.8667, 2412.6],
      [16.0667, 2416.1],
      [16.8, 2416.1],
      [16.8667, 2441.5],
      [16.9333, 2516.5],
      [17, 2594.7],
      [17.0667, 2649.6],
      [17.1333, 2689],
      [17.2, 2714.9],
      [17.2667, 2734.2],
      [17.3333, 2750.1],
      [17.4, 2760.6],
      [17.4667, 2769.1],
      [17.5333, 2774.3],
      [17.7333, 2780.1],
      [19.1333, 2780.8],
      [19.2, 2785.5],
      [19.2667, 2831.5],
      [19.3333, 2838.2],
      [19.4, 2923.9],
      [19.4667, 2984.2],
      [19.5333, 3031.6],
      [19.6, 3061.7],
      [19.6667, 3081.8],
      [19.7333, 3095.8],
      [19.8, 3107.2],
      [19.8667, 3116.6],
      [19.9333, 3122],
      [20, 3125.3],
      [20.1333, 3128.7],
      [21.4667, 3129.4],
      [21.5333, 3139.4],
      [21.6, 3190.9],
      [21.6667, 3201.7],
      [21.7333, 3254.5],
      [21.8, 3323.4],
      [21.8667, 3352.2],
      [21.9333, 3375.6],
      [22, 3393],
      [22.0667, 3407.1],
      [22.1333, 3417.7],
      [22.2, 3425.1],
      [22.2667, 3429.8],
      [22.4, 3433.8],
      [22.8, 3435.1],
      [22.8667, 3449.8],
      [22.9333, 3477.2],
      [23, 3508],
      [23.0667, 3534.1],
      [23.1333, 3552.9],
      [23.2, 3568.3],
      [23.2667, 3579],
      [23.3333, 3587.7],
      [23.4, 3592.4],
      [23.5333, 3596.4],
      [23.6667, 3597.8],
      [24.8, 3597.8],
      [24.8667, 3601.8],
      [24.9333, 3639.3],
      [25, 3723.6],
      [25.0667, 3805.3],
      [25.1333, 3868.9],
      [25.2, 3904.3],
      [25.2667, 3933.8],
      [25.3333, 3955.9],
      [25.4, 3971.9],
      [25.5333, 3992.6],
      [25.6, 3997.3],
      [25.6667, 4e3],
      [25.8667, 4003.3],
      [26.3333, 4003.3],
      [26.4, 4008.7],
      [26.4667, 4035.5],
      [26.5333, 4090.8],
      [26.6, 4124.9],
      [26.6667, 4149.7],
      [26.7333, 4167],
      [26.8, 4178.3],
      [26.8667, 4191.7],
      [26.9333, 4200.4],
      [27, 4205.1],
      [27.1333, 4209.1],
      [29.9333, 4209.1],
      [30, 4219.1],
      [30.1333, 4253.9],
      [30.2, 4288.1],
      [30.2667, 4310.9],
      [30.3333, 4322.9],
      [30.4, 4339.6],
      [30.4667, 4349.7],
      [30.5333, 4354.4],
      [30.6, 4358.4],
      [30.7333, 4359.7],
      [30.8, 4382.5],
      [30.8667, 4474.8],
      [30.9333, 4536.4],
      [31, 4543.8],
      [31.3333, 4539.1],
      [33.016, 4538.8],
    ],
    pointer: [
      [0, 259, 408],
      [1.167, 259, 408],
      [1.25, 265, 343],
      [1.333, 294, 266],
      [1.417, 350, 209],
      [1.5, 422, 174],
      [1.583, 326, 550],
      [1.667, 569, 178],
      [1.75, 323, 550],
      [1.833, 692, 210],
      [1.917, 746, 212],
      [2, 787, 200],
      [2.083, 810, 179],
      [2.167, 813, 160],
      [2.25, 794, 150],
      [2.333, 767, 152],
      [2.417, 739, 165],
      [2.483, 696, 185],
      [2.55, 643, 200],
      [2.617, 587, 200],
      [2.683, 553, 187],
      [2.75, 561, 172],
      [2.817, 605, 168],
      [2.883, 666, 186],
      [3.017, 794, 244],
      [3.083, 856, 261],
      [3.15, 910, 254],
      [3.217, 947, 227],
      [3.283, 959, 197],
      [3.35, 944, 178],
      [3.417, 908, 178],
      [3.483, 859, 196],
      [3.617, 754, 246],
      [3.683, 710, 268],
      [3.75, 672, 291],
      [3.817, 632, 320],
      [3.883, 587, 345],
      [3.95, 549, 361],
      [4.017, 535, 370],
      [4.083, 529, 369],
      [4.15, 525, 362],
      [4.283, 529, 356],
      [4.35, 548, 355],
      [4.617, 463, 368],
      [4.683, 436, 371],
      [4.75, 432, 374],
      [4.817, 440, 376],
      [5.083, 492, 381],
      [5.15, 462, 383],
      [5.42, 544, 352],
      [5.52, 590, 335],
      [5.7, 638, 318],
      [5.87, 642, 340],
      [6.01, 596, 362],
      [6.15, 518, 365],
      [6.217, 495, 371],
      [6.283, 487, 374],
      [6.35, 488, 376],
      [6.483, 499, 377],
      [6.683, 677, 428],
      [6.75, 659, 394],
      [6.817, 615, 354],
      [6.883, 581, 325],
      [6.95, 556, 305],
      [7.083, 523, 281],
      [7.167, 510, 271],
      [7.333, 494, 259],
      [7.583, 485, 252],
      [20.333, 482, 250],
      [20.417, 459, 240],
      [20.5, 387, 224],
      [20.583, 302, 226],
      [20.667, 239, 249],
      [20.75, 203, 287],
      [20.833, 186, 329],
      [20.917, 181, 360],
      [21, 178, 377],
      [21.083, 178, 386],
      [21.167, 177, 390],
      [21.333, 177, 394],
      [27.25, 178, 395],
      [27.333, 194, 399],
      [27.417, 252, 407],
      [27.5, 332, 409],
      [27.583, 407, 405],
      [27.667, 455, 400],
      [27.75, 481, 398],
      [27.833, 494, 396],
      [27.917, 501, 396],
      [28.083, 505, 395],
      [28.167, 503, 372],
      [28.25, 515, 298],
      [28.333, 562, 216],
      [28.417, 632, 166],
      [28.5, 692, 158],
      [28.583, 709, 167],
      [28.667, 676, 174],
      [28.75, 622, 180],
      [28.833, 576, 195],
      [28.917, 550, 222],
      [29.083, 531, 301],
      [29.167, 510, 339],
      [29.25, 463, 372],
      [29.333, 402, 410],
      [29.417, 348, 451],
      [29.5, 311, 483],
      [29.583, 290, 501],
      [29.667, 280, 511],
      [29.75, 275, 515],
      [29.95, 271, 519],
      [31.85, 271, 519],
      [32.05, 450, 549],
      [32.25, 866, 616],
      [32.45, 911, 629],
      [33.016, 911, 629],
    ],
  };

  // src/interactions/walkthrough.js
  function startWalkthrough() {
    const page = document.querySelector(".page");
    const wall = document.querySelector(".gallery-wall");
    const trigger = document.querySelector(".tour-trigger");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = new Image();
    pointer.className = "tour-pointer";
    const arrow = "./art/pointer.webp",
      hand = "./art/grab.webp";
    pointer.src = arrow;
    pointer.alt = "";
    pointer.hidden = true;
    document.body.append(pointer);
    const placements = [
      [0, null, 0],
      [8.08, ".ap-feature-grid", 238],
      [9.3, ".ap-feature-grid", 121],
      [11.65, ".ap-showcase", 160],
      [
        13.25,
        document.querySelector(".hf-story")
          ? "#hf-methods-title"
          : ".sv-intro .sv-eyebrow",
        383,
      ],
      [14.85, "#payment", 317],
      [16.4, "#payment", 52],
      [18.4, "#cost-journal", 80],
      [21.4, "#letters .folio-label", 141],
      [24.35, ".journal-stage", 229],
      [26.15, ".journal-stage", -177],
      [29.2, ".foundation-copy .overline", 184],
      [32.5, null, -1],
    ];
    let raf = 0,
      initialTime = 0,
      anchors = [],
      nextFlip = 0;
    function progress(time, start2, end) {
      return Math.min(1, Math.max(0, (time - start2) / (end - start2)));
    }
    function dashboard(time) {
      const wipe = (p) => ((1 - (1 - p) ** 2) * 100).toFixed(2) + "%";
      [10.19, 10.32, 10.45, 10.56].forEach((opening, i) => {
        const amount = 1 - (1 - progress(time, opening, opening + 0.64)) ** 2;
        wall.style.setProperty("--shutter-" + i, (i + amount) * 25 + "%");
      });
      wall.style.setProperty(
        "--dash-rise",
        (1 - progress(time, 10.58, 11.12)) * 3.15 + "cqw",
      );
      wall.style.setProperty(
        "--small-wipe",
        wipe(progress(time, 7.19, 7.99)),
      );
      wall.style.setProperty(
        "--dash-opacity",
        1 - (1 - progress(time, 10.66, 11.02)) ** 2,
      );
      wall.style.setProperty("--readout-opacity", progress(time, 11.1, 11.37));
      wall.style.setProperty(
        "--chart-inset",
        100 * (1 - progress(time, 11.44, 12.62)) + "%",
      );
    }
    const flips = [
      [0.12, 2],
      [2.53, 4],
      [4.1, 1],
      [4.68, 3],
      [5.47, 2],
      [6.28, 0],
    ];
    function sample(track, x) {
      let lo = 0,
        hi = track.length - 1;
      if (x <= track[lo][0]) return track[lo].slice(1);
      if (x >= track[hi][0]) return track[hi].slice(1);
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (track[mid][0] <= x) lo = mid;
        else hi = mid;
      }
      const a = track[lo],
        b = track[hi],
        s = (x - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((v, i) => v + (b[i + 1] - v) * s);
    }
    function scrollAnchors() {
      const bounds = page.getBoundingClientRect(),
        max = page.scrollHeight - page.clientHeight;
      return placements.map(([t, selector, y]) => {
        const el = selector && document.querySelector(selector);
        const parent = el && el.closest(".motion-in.waiting");
        const lift = parent
          ? new DOMMatrixReadOnly(getComputedStyle(parent).transform).m42
          : 0;
        const top = el
          ? el.getBoundingClientRect().top - bounds.top + page.scrollTop - lift
          : 0;
        const live = selector
          ? top - ((y - 47) * bounds.height) / 626
          : y === -1
            ? max
            : 0;
        return [
          sample(walkthrough_track_default.scroll, t)[0],
          Math.max(0, Math.min(max, live)),
        ];
      });
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      wall.style.transform = "";
      wall.classList.remove("playing");
      pointer.hidden = true;
      document
        .querySelector(".hero .ledger-light")
        .style.setProperty("--spot-alpha", "0");
      trigger.setAttribute("aria-label", "Play the 33-second walkthrough");
    }
    function draw(now) {
      const time = Math.min((now - initialTime) / 1e3, 33.016),
        desktop = innerWidth > 900;
      let [scale, dx, dy] = sample(walkthrough_track_default.camera, time);
      if (!desktop || reduced.matches) {
        scale = 1;
        dx = 0;
        dy = 0;
      }
      const widthRatio = page.clientWidth / 972,
        heightRatio = page.clientHeight / 626;
      scale = Math.max(1, scale);
      const originalX = (dx * 1118 + (scale - 1) * 73) * widthRatio;
      const originalY = (dy * 720 + (scale - 1) * 47) * heightRatio;
      const tx = Math.min(
        0,
        Math.max((1 - scale) * page.clientWidth, originalX),
      );
      const ty = Math.min(
        0,
        Math.max((1 - scale) * page.clientHeight, originalY),
      );
      wall.style.transform =
        scale === 1
          ? ""
          : "matrix(" + [scale, 0, 0, scale, tx, ty].join(",") + ")";
      if (time < 11.1 || !wall.style.getPropertyValue("--small-wipe"))
        dashboard(time);
      const raw = sample(walkthrough_track_default.scroll, time)[0];
      if (time >= 29.2)
        anchors[anchors.length - 1][1] = page.scrollHeight - page.clientHeight;
      const target = sample(anchors, raw)[0];
      if (
        !reduced.matches ||
        Math.abs(target - page.scrollTop) > page.clientHeight * 0.7 ||
        time === 33.016
      )
        page.scrollTop = target;
      const [x, y] = sample(walkthrough_track_default.pointer, time);
      if (desktop && !reduced.matches) {
        pointer.hidden = false;
        const grabbing = time > 4.44 && time < 6.68;
        if (grabbing !== pointer.classList.contains("grabbing")) {
          pointer.classList.toggle("grabbing", grabbing);
          pointer.src = grabbing ? hand : arrow;
        }
        const pointerX = (x - 73) * widthRatio + tx - originalX;
        const pointerY = (y - 47) * heightRatio + ty - originalY;
        const cursorScale =
          Math.min(widthRatio, heightRatio) * (time < 7 ? scale : 1);
        pointer.style.transform =
          "translate3d(" +
          (pointerX - 7 * cursorScale) +
          "px," +
          (pointerY - 5 * cursorScale) +
          "px,0) scale(" +
          cursorScale +
          ")";
        if (time < 7) {
          const hero = document.querySelector(".hero"),
            light = hero.querySelector(".ledger-light"),
            box = hero.getBoundingClientRect();
          light.style.setProperty("--spot-alpha", time > 1.1 ? "1" : "0");
          light.style.setProperty(
            "--spot-x",
            ((pointerX - box.left) / box.width) * 100 + "%",
          );
          light.style.setProperty(
            "--spot-y",
            ((pointerY - box.top) / box.height) * 100 + "%",
          );
        }
      }
      while (nextFlip < flips.length && time >= flips[nextFlip][0]) {
        document.querySelectorAll(".coin")[flips[nextFlip][1]].click();
        nextFlip++;
      }
      if (time < 33.016) raf = requestAnimationFrame(draw);
      else stop();
    }
    function start() {
      if (raf) {
        stop();
        return;
      }
      if (document.querySelector("dialog[open]")) return;
      document.querySelector("#mobile-menu").hidden = true;
      document
        .querySelector(".menu-button")
        .setAttribute("aria-expanded", "false");
      page.dispatchEvent(new Event("tourbegin"));
      page.scrollTop = 0;
      page.focus({ preventScroll: true });
      anchors = scrollAnchors();
      wall.classList.add("playing");
      trigger.setAttribute("aria-label", "Stop walkthrough");
      initialTime = performance.now();
      nextFlip = 0;
      raf = requestAnimationFrame(draw);
    }
    trigger.addEventListener("click", start);
    document.addEventListener("keydown", (e) => {
      if (
        e.target.closest('input,textarea,[contenteditable="true"],dialog') ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.key.toLowerCase() === "p" && !e.repeat) {
        e.preventDefault();
        start();
      } else if (raf && !["Shift", "Control", "Alt", "Meta"].includes(e.key))
        stop();
    });
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (raf && !trigger.contains(e.target)) stop();
      },
      true,
    );
    document.addEventListener(
      "wheel",
      () => {
        if (raf) stop();
      },
      { passive: true, capture: true },
    );
    window.addEventListener("resize", () => {
      if (raf) stop();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && raf) stop();
    });
    if (location.hash === "#walkthrough") document.fonts.ready.then(start);
  }

  // vendor:three
  var TextureLoader = FolvraThree.TextureLoader;
  var Vector3 = FolvraThree.Vector3;
  var Scene = FolvraThree.Scene;
  var OrthographicCamera = FolvraThree.OrthographicCamera;
  var WebGLRenderer = FolvraThree.WebGLRenderer;
  var CylinderGeometry = FolvraThree.CylinderGeometry;
  var Texture = FolvraThree.Texture;
  var CanvasTexture = FolvraThree.CanvasTexture;
  var SRGBColorSpace = FolvraThree.SRGBColorSpace;
  var RepeatWrapping = FolvraThree.RepeatWrapping;
  var MeshStandardMaterial = FolvraThree.MeshStandardMaterial;
  var MeshBasicMaterial = FolvraThree.MeshBasicMaterial;
  var Mesh = FolvraThree.Mesh;
  var AmbientLight = FolvraThree.AmbientLight;
  var DirectionalLight = FolvraThree.DirectionalLight;
  var ShaderMaterial = FolvraThree.ShaderMaterial;
  var PlaneGeometry = FolvraThree.PlaneGeometry;
  var Camera = FolvraThree.Camera;
  var NoColorSpace = FolvraThree.NoColorSpace;
  var NoBlending = FolvraThree.NoBlending;
  var Vector2 = FolvraThree.Vector2;
  var Vector4 = FolvraThree.Vector4;

  // src/interactions/material-maps.js
  var surfaces = [
    {
      selector: '[data-finish="steel"]',
      name: "handoff-robot-bleed",
      metal: 1,
      normal: "./art/normal-handoff-robot-bleed.webp",
      roughness: "./art/roughness-handoff-robot-bleed.webp",
      depth: "./art/depth-handoff-robot-bleed.webp",
    },
    {
      selector: '[data-finish="clockwork"]',
      name: "hand-clockwork-bleed",
      metal: 1,
      normal: "./art/normal-hand-clockwork-bleed.webp",
      roughness: "./art/roughness-hand-clockwork-bleed.webp",
      depth: "./art/depth-hand-clockwork-bleed.webp",
    },
    {
      selector: '[data-finish="porcelain"]',
      name: "hand-porcelain-bleed",
      metal: 0,
      normal: "./art/normal-hand-porcelain-bleed.webp",
      roughness: "./art/roughness-hand-porcelain-bleed.webp",
      depth: "./art/depth-hand-porcelain-bleed.webp",
    },
    {
      selector: ".hf-human",
      name: "handoff-human-bleed",
      metal: 0,
      normal: "./art/normal-handoff-human-bleed.webp",
      roughness: "./art/roughness-handoff-human-bleed.webp",
      depth: "./art/depth-handoff-human-bleed.webp",
    },
    {
      selector: ".hf-pouch",
      name: "handoff-pouch",
      metal: 0,
      normal: "./art/normal-handoff-pouch.webp",
      roughness: "./art/roughness-handoff-pouch.webp",
      depth: "./art/depth-handoff-pouch.webp",
    },
    {
      selector: ".hf-artist",
      name: "services-figure",
      metal: 0,
      normal: "./art/normal-services-figure.webp",
      roughness: "./art/roughness-services-figure.webp",
      depth: "./art/depth-services-figure.webp",
    },
    {
      selector: "#payment .sv-object",
      name: "service-payment",
      metal: 1,
      normal: "./art/normal-service-payment.webp",
      roughness: "./art/roughness-service-payment.webp",
      depth: "./art/depth-service-payment.webp",
    },
    {
      selector: "#accounts .sv-object",
      name: "service-accounts",
      metal: 0,
      normal: "./art/normal-service-accounts.webp",
      roughness: "./art/roughness-service-accounts.webp",
      depth: "./art/depth-service-accounts.webp",
    },
    {
      selector: "#ledger .sv-object",
      name: "service-ledger",
      metal: 0,
      normal: "./art/normal-service-ledger.webp",
      roughness: "./art/roughness-service-ledger.webp",
      depth: "./art/depth-service-ledger.webp",
    },
    {
      selector: "#connectivity .sv-object",
      name: "service-connectivity",
      metal: 1,
      normal: "./art/normal-service-connectivity.webp",
      roughness: "./art/roughness-service-connectivity.webp",
      depth: "./art/depth-service-connectivity.webp",
    },
    {
      selector: ".from-left",
      name: "left",
      metal: 0,
      normal: "./art/normal-left.webp",
      roughness: "./art/roughness-left.webp",
      depth: "./art/depth-left.webp",
    },
    {
      selector: ".from-right",
      name: "right",
      metal: 0,
      normal: "./art/normal-right.webp",
      roughness: "./art/roughness-right.webp",
      depth: "./art/depth-right.webp",
    },
    {
      selector: ".field-room",
      name: "field-studio",
      metal: 0,
      normal: "./art/normal-field-studio.webp",
      roughness: "./art/roughness-field-studio.webp",
      depth: "./art/depth-field-studio.webp",
    },
    {
      selector: ".field-printer",
      name: "field-printer",
      metal: 0,
      normal: "./art/normal-field-printer.webp",
      roughness: "./art/roughness-field-printer.webp",
      depth: "./art/depth-field-printer.webp",
    },
    {
      selector: ".foundation-art .hand",
      name: "foundation-hand",
      metal: 0,
      normal: "./art/normal-foundation-hand.webp",
      roughness: "./art/roughness-foundation-hand.webp",
      depth: "./art/depth-foundation-hand.webp",
    },
    {
      selector: ".foundation-art .stone",
      name: "foundation-stone",
      metal: 0,
      normal: "./art/normal-foundation-stone.webp",
      roughness: "./art/roughness-foundation-stone.webp",
      depth: "./art/depth-foundation-stone.webp",
    },
    {
      selector: ".harbor-water img",
      name: "harbor-water",
      metal: 0,
      normal: "./art/normal-harbor-water.webp",
      roughness: "./art/roughness-harbor-water.webp",
      depth: "./art/depth-harbor-water.webp",
    },
    {
      selector: ".lake-water img",
      name: "lake-water",
      metal: 0,
      normal: "./art/normal-lake-water.webp",
      roughness: "./art/roughness-lake-water.webp",
      depth: "./art/depth-lake-water.webp",
    },
    {
      selector: ".ap-ruins",
      name: "platform-ruins",
      metal: 0,
      normal: "./art/normal-platform-ruins.webp",
      roughness: "./art/roughness-platform-ruins.webp",
      depth: "./art/depth-platform-ruins.webp",
    },
    {
      selector: ".coin img, .hf-token",
      name: "studio-token",
      metal: 1,
      normal: "./art/normal-studio-token.webp",
      roughness: "./art/roughness-studio-token.webp",
      depth: "./art/depth-studio-token.webp",
    },
  ];
  var coinMaps = surfaces.find((s) => s.name === "studio-token");

  // src/interactions/paint-shader.js
  var paintLighting = `
  vec3 studioDirection(vec2 aim) {
    return normalize(vec3(aim.x*1.15, .48+aim.y*.85, .9));
  }
  vec3 illuminate(vec3 paint, vec3 N, vec2 aim, float plane, float roughness,
                  float metal, float visibility) {
    vec3 L=studioDirection(aim), V=normalize(vec3(aim*.17,1.));
    float ndl=max(dot(N,L),0.), nv=max(dot(N,V),0.);
    vec3 R=reflect(-V,N), H=normalize(L+V);
    float rough=clamp(max(roughness,length(fwidth(N))*.50),.085,.98);
    float nh=max(dot(N,H),0.), alignment=max(dot(R,L),0.);
    float fres=pow(1.-nv,5.);
    float tight=pow(alignment,mix(102.,5.,rough*rough));
    float broad=pow(max(dot(R,normalize(vec3(.76,.32,.47))),0.),6.);
    float bounce=pow(max(dot(R,normalize(vec3(-.54,-.62,.54))),0.),5.);
    vec3 env=vec3(.006,.005,.004)+vec3(.15,.15,.145)*broad+vec3(.20,.12,.055)*bounce;
    float brass=smoothstep(.04,.29,paint.r-paint.b);
    vec3 f0=mix(vec3(.042),mix(vec3(.56,.57,.58),vec3(.89,.72,.36),brass),metal);
    float spec=(tight*2.0+pow(nh,mix(176.,12.,rough))*.88)*(1.-rough*.88);
    vec3 light=vec3(1.,.92,.79);
    // All layers use the same stage-coordinate band, so it continues across
    // the separate pauldron plates, brass pins and foil impressions.
    float sweep=exp(-pow((plane-aim.x*.61+aim.y*.19)/(.068+.11*rough),2.));
    float foil=metal*(1.-rough)*sweep;
    vec3 col=paint*mix(.59+.79*ndl,.59+.51*ndl,metal)*mix(.68,1.,visibility);
    // Tarnished recesses in the painted plates reflect less than the raised polish.
    float polish=smoothstep(.008,.26,dot(paint,vec3(.2126,.7152,.0722)));
    float exposure=mix(.13,1.,polish)*mix(.45,1.,visibility);
    col+=f0*(env+light*spec*visibility)*(.72+.35*fres)*mix(1.,exposure,metal);
    col+=mix(vec3(.80,.51,.25),vec3(1.,.94,.77),nh)*foil*(.035+.16*nh)*exposure;
    vec3 gain=max(col-paint,0.);
    return max(vec3(0.),min(paint,col)+gain/(1.+1.3*gain));
  }
`;

  // src/interactions/coin-light.js
  var loader = new TextureLoader();
  var mapSet = null;
  var ready = null;
  function coinTextures() {
    if (!ready) {
      mapSet = {};
      ready = Promise.all(
        ["normal", "depth", "roughness"].map(
          (key) =>
            new Promise((resolve, reject) => {
              mapSet[key] = loader.load(
                textureUrl(coinMaps[key]),
                resolve,
                void 0,
                reject,
              );
            }),
        ),
      );
    }
    return mapSet;
  }
  function lightMint(stamp, stage, canvas, camera, repaint) {
    const controls = new AbortController(),
      opts = { signal: controls.signal, passive: true };
    const fine = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    const lamp = { value: new Vector3() },
      stageAxis = { value: new Vector3() },
      power = { value: 0 };
    let pointer = null;
    const maps = coinTextures();
    let loaded = false;
    ready.then(
      () => {
        loaded = true;
        repaint();
      },
      () => {},
    );
    stamp.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        normalMapPaint: { value: maps.normal },
        depthMapPaint: { value: maps.depth },
        roughnessMapPaint: { value: maps.roughness },
        lampPos: lamp,
        stageAxis,
        lampPower: power,
      });
      shader.vertexShader =
        "varying vec3 vLampPos;\nvarying vec3 vFaceNormal;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvLampPos=mvPosition.xyz; vFaceNormal=normalize(normalMatrix*normal);",
        );
      shader.fragmentShader =
        `
      varying vec3 vLampPos; varying vec3 vFaceNormal;
      uniform sampler2D normalMapPaint, depthMapPaint, roughnessMapPaint;
      ${paintLighting}
      uniform vec3 lampPos,stageAxis; uniform float lampPower;
    ` +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
      #include <map_fragment>
      if(lampPower>0.0){
        vec3 paintedNormal=normalize(texture2D(normalMapPaint,vMapUv).xyz*2.-1.);
        float rough=texture2D(roughnessMapPaint,vMapUv).r;
        float height=texture2D(depthMapPaint,vMapUv).r;
        vec3 N=normalize(vFaceNormal);
        vec3 dp1=dFdx(vLampPos), dp2=dFdy(vLampPos);
        vec2 du1=dFdx(vMapUv), du2=dFdy(vMapUv);
        vec3 p2=cross(dp2,N), p1=cross(N,dp1);
        vec3 T=p2*du1.x+p1*du2.x, B=p2*du1.y+p1*du2.y;
        float scale=inversesqrt(max(1.e-8,max(dot(T,T),dot(B,B))));
        N=normalize(T*scale*paintedNormal.x+B*scale*paintedNormal.y+N*paintedNormal.z);
        float plane=dot(vec3(vLampPos.xy,1.),stageAxis);
        vec3 lit=illuminate(diffuseColor.rgb,N,lampPos.xy,plane-height*.013,rough,1.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,lit,lampPower);
      }
    `,
        );
    };
    function move(e) {
      if (!fine.matches || e.pointerType === "touch") {
        clear();
        return;
      }
      pointer = { x: e.clientX, y: e.clientY };
      repaint();
    }
    function clear() {
      if (pointer) {
        pointer = null;
        repaint();
      }
    }
    stage.addEventListener("pointermove", move, opts);
    stage.addEventListener("pointerleave", clear, opts);
    stage.addEventListener("pointercancel", clear, opts);
    window.addEventListener("blur", clear, opts);
    fine.addEventListener("change", clear, opts);
    return {
      update() {
        power.value = loaded && pointer && fine.matches ? 1 : 0;
        if (!power.value) return;
        const box = canvas.getBoundingClientRect();
        if (!box.width || !box.height) {
          power.value = 0;
          return;
        }
        const area = stage.getBoundingClientRect();
        lamp.value.set(
          ((pointer.x - area.left) / area.width) * 2 - 1,
          1 - ((pointer.y - area.top) / area.height) * 2,
          0,
        );
        const sx = box.width / camera.right,
          sy = box.height / -camera.bottom;
        stageAxis.value.set(
          (0.85 * sx) / area.width,
          (0.53 * sy) / area.height,
          (0.85 * (box.left - area.left)) / area.width -
            (0.53 * (box.top - area.top)) / area.height -
            0.16,
        );
      },
      close() {
        controls.abort();
      },
    };
  }

  // src/interactions/coins.js
  function startCoins() {
    const stage = document.querySelector(".hero-scene");
    const arc = stage.querySelector(".coin-arc");
    const buttons = [...arc.querySelectorAll(".coin")];
    const textureImage = buttons[0].querySelector("img");
    const canvas = document.createElement("canvas");
    canvas.className = "coin-stage";
    canvas.setAttribute("aria-hidden", "true");
    stage.append(canvas);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const poses = [-0.35, 0.62, -0.28, 0.81, -0.48];
    const spins = buttons.map(() => 0);
    let mintLight,
      renderer,
      camera,
      meshes = [];
    let box,
      timer = 0,
      elapsed = 0,
      previousTime = 0,
      visible = false;
    function prepareRenderer() {
      if (renderer || reduced.matches || canvas.dataset.renderer === "fallback")
        return;
      try {
        const context = canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          premultipliedAlpha: true,
        });
        if (!context) throw new Error("No WebGL2 context");
        renderer = new WebGLRenderer({
          canvas,
          context,
          alpha: true,
          antialias: true,
        });
        renderer.setClearColor(0, 0);
        const face = new Texture(textureImage);
        face.center.set(0.5, 0.5);
        face.rotation = Math.PI / 2;
        face.colorSpace = SRGBColorSpace;
        face.needsUpdate = true;
        const strip = document.createElement("canvas");
        strip.width = 16;
        strip.height = 8;
        const ctx = strip.getContext("2d");
        ctx.fillStyle = "#ac7b36";
        ctx.fillRect(0, 0, 16, 8);
        ctx.fillStyle = "#6c471f";
        ctx.fillRect(0, 0, 4, 8);
        ctx.fillStyle = "#e2b66c";
        ctx.fillRect(5, 0, 4, 8);
        const rimTexture = new CanvasTexture(strip);
        rimTexture.colorSpace = SRGBColorSpace;
        rimTexture.wrapS = RepeatWrapping;
        rimTexture.repeat.x = 76;
        const rim = new MeshStandardMaterial({
          map: rimTexture,
          roughness: 0.66,
          metalness: 0.18,
        });
        const stamp = new MeshBasicMaterial({
          map: face,
          transparent: true,
          alphaTest: 0.08,
        });
        const cylinder = new CylinderGeometry(1, 1, 0.145, 72);
        cylinder.rotateX(Math.PI / 2);
        meshes = buttons.map(() => {
          const mesh = new Mesh(cylinder, [rim, stamp, stamp]);
          scene.add(mesh);
          return mesh;
        });
        camera = new OrthographicCamera(0, 1, 0, -1, 0.1, 1600);
        camera.position.z = 800;
        mintLight = lightMint(
          stamp,
          stage.closest(".hero"),
          canvas,
          camera,
          () => {
            if (visible && !timer) schedule();
          },
        );
        scene.add(new AmbientLight(16771523, 1.6));
        const sun = new DirectionalLight(16770990, 2.7);
        sun.position.set(-12, 19, 23);
        scene.add(sun);
        canvas.dataset.renderer = "three";
        stage.classList.add("coins-in-3d");
      } catch {
        canvas.dataset.renderer = "fallback";
        stage.classList.remove("coins-in-3d");
        renderer?.dispose();
        renderer = null;
      }
    }
    const scene = new Scene();
    function measure() {
      const left = stage.querySelector(".from-left"),
        right = stage.querySelector(".from-right");
      const anchor = (el, x2, y2) => ({
        x: el.offsetLeft + el.offsetWidth * x2,
        y: el.offsetTop + el.offsetHeight * y2,
      });
      const start2 = anchor(left, 0.91, 0.33),
        end = anchor(right, 0.095, 0.36),
        w = stage.clientWidth;
      const mobile = matchMedia("(max-width:900px)").matches;
      const size = w * (mobile ? 0.081 : 0.064),
        rise = w * (mobile ? 0.105 : 0.1);
      const x = Math.floor(start2.x - size),
        y = Math.floor(Math.min(start2.y, end.y) - rise - size);
      const width = Math.ceil(end.x - start2.x + 2 * size),
        height = Math.ceil(Math.max(start2.y, end.y) + size - y);
      box = { start: start2, end, size, rise, x, y, width, height };
      Object.assign(canvas.style, {
        left: x + "px",
        top: y + "px",
        width: width + "px",
        height: height + "px",
      });
      if (renderer) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
        renderer.setSize(width, height, false);
        camera.right = width;
        camera.bottom = -height;
        camera.updateProjectionMatrix();
      }
      paint();
    }
    function paint() {
      if (!box || !textureImage.naturalWidth) return;
      const { start: start2, end, rise, size, x, y } = box;
      const shift = reduced.matches ? 0 : Math.max(0, elapsed - 0.8) / 4.8;
      for (let i = 0; i < buttons.length; i++) {
        const t = (0.1 + i * 0.2 + shift) % 1;
        const edge = Math.min(1, t / 0.11, (1 - t) / 0.11);
        const diameter =
          size *
          Math.max(0.015, edge * edge * (3 - 2 * edge)) *
          (0.92 + 0.1 * Math.sin(Math.PI * t));
        const cx = start2.x + (end.x - start2.x) * t,
          cy = start2.y + (end.y - start2.y) * t - rise * Math.sin(Math.PI * t);
        const yaw =
          poses[i] +
          (reduced.matches ? 0 : shift * 2 * Math.PI * 1.6) +
          2 * Math.PI * (1 - spins[i]) ** 2;
        const button = buttons[i];
        button.style.left = cx + "px";
        button.style.top = cy + "px";
        button.style.width = Math.max(30, size * 1.12) + "px";
        if (renderer) {
          const mesh = meshes[i];
          mesh.position.set(cx - x, -(cy - y), 0);
          mesh.scale.setScalar(diameter / 2);
          mesh.rotation.set(
            0.15 * Math.sin(t * Math.PI * 2) - 0.13,
            yaw,
            0.18 * Math.cos(Math.PI * t),
            "ZXY",
          );
        } else {
          const image = button.firstElementChild;
          image.style.width = diameter + "px";
          image.style.height = diameter + "px";
          image.style.transform =
            "translate(-50%,-50%) rotateZ(" +
            0.15 * Math.cos(Math.PI * t) +
            "rad) rotateY(" +
            yaw +
            "rad)";
        }
      }
      if (renderer) {
        mintLight.update();
        renderer.render(scene, camera);
      }
    }
    function tick(now) {
      timer = 0;
      const dt = previousTime ? Math.min(0.08, (now - previousTime) / 1e3) : 0;
      previousTime = now;
      if (!arc.matches(":focus-within")) elapsed += dt;
      for (let i = 0; i < spins.length; i++)
        spins[i] = Math.max(0, spins[i] - dt / 1.05);
      paint();
      schedule();
    }
    function schedule() {
      if (timer) cancelAnimationFrame(timer);
      timer = 0;
      if (visible && !reduced.matches && !document.hidden)
        timer = requestAnimationFrame(tick);
      else {
        previousTime = 0;
        paint();
      }
    }
    buttons.forEach((button, i) => {
      const flip = () => {
        if (!reduced.matches && !spins[i]) spins[i] = 1;
      };
      button.addEventListener("click", flip);
      button.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse") flip();
      });
    });
    function start() {
      prepareRenderer();
      measure();
      schedule();
      canvas.dataset.motion = reduced.matches ? "still" : "transfer";
    }
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      mintLight?.close();
      renderer = null;
      canvas.dataset.renderer = "fallback";
      stage.classList.remove("coins-in-3d");
      measure();
    });
    new ResizeObserver(measure).observe(stage);
    for (const hand of stage.querySelectorAll(".hero-hand"))
      hand.addEventListener("load", measure);
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      },
      { root: document.querySelector(".page") },
    ).observe(stage);
    reduced.addEventListener("change", () => {
      elapsed = 0;
      start();
    });
    document.addEventListener("visibilitychange", schedule);
    textureImage.decode().then(start);
  }

  // src/interactions/paint-renderer.js
  var vertexShader = `
varying vec2 vUv;
void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}
`;
  var fragmentShader = `
uniform sampler2D paintTex, normalTex, depthTex, roughTex;
uniform vec4 region, imageBox;
uniform vec2 aim;
uniform vec3 stageAxis;
uniform float metalMode, reliefPixels;
varying vec2 vUv;
${paintLighting}
vec3 encodeColor(vec3 c) {
  return mix(12.92*c,1.055*pow(max(c,vec3(.00001)),vec3(1./2.4))-.055,step(.0031308,c));
}
void main(){
  vec2 local=region.xy+vec2(vUv.x,1.-vUv.y)*region.zw;
  vec2 uv=(local-imageBox.xy)/imageBox.zw;
  if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) discard;
  uv.y=1.-uv.y;
  vec4 originalPaint=texture2D(paintTex,uv);
  if(originalPaint.a<.02)discard;
  float h=texture2D(depthTex,uv).r;
  // A shallow depth card. Anchor the cut edges and shift internal paint by
  // relative depth. This also keeps skin and the pouch registered on contact.
  vec2 shifted=uv+aim*(h-.45)*reliefPixels/imageBox.zw;
  float solid=min(originalPaint.a,texture2D(paintTex,shifted).a);
  uv=mix(uv,shifted,smoothstep(.78,.99,solid));
  vec4 base=texture2D(paintTex,uv);
  vec3 N=normalize(texture2D(normalTex,uv).xyz*2.-1.);
  h=texture2D(depthTex,uv).r;
  float rough=texture2D(roughTex,uv).r;
  vec3 L=studioDirection(aim);
  vec2 stepUv=L.xy/max(.35,L.z)*min(11.,min(imageBox.z,imageBox.w)*.028)/imageBox.zw;
  float blocker=0.;
  for(int i=1;i<=5;i++){
    float t=float(i);
    float other=texture2D(depthTex,uv+stepUv*t).r;
    blocker=max(blocker,(other-h-.031*t)/(.10+.035*t));
  }
  float visibility=1.-.72*clamp(blocker,0.,1.);
  float metal=metalMode>1.5 ? 1.-smoothstep(.43,.62,rough) : metalMode;
  float plane=dot(vec3(local,1.),stageAxis);
  vec3 lit=illuminate(base.rgb,N,aim,plane,rough,metal,visibility);
  vec3 original=encodeColor(originalPaint.rgb);
  vec3 change=clamp(encodeColor(lit),0.,1.)-original;
  // Source-over decomposition. Only the difference is composited on the
  // full-resolution painting, so fine brushwork and animated water stay sharp.
  vec3 needed=max(change/max(vec3(.001),1.-original),-change/max(vec3(.001),original));
  float amount=clamp(max(needed.r,max(needed.g,needed.b)),.0001,1.);
  vec3 overlay=clamp(original+change/amount,0.,1.);
  float a=amount*originalPaint.a;
  gl_FragColor=vec4(overlay*a,a);
}
`;
  function makePaintRenderer(onLoss) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      depth: false,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const renderer = new WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      premultipliedAlpha: true,
    });
    renderer.setClearColor(0, 0);
    const uniforms = {
      paintTex: { value: null },
      normalTex: { value: null },
      depthTex: { value: null },
      roughTex: { value: null },
      region: { value: new Vector4() },
      imageBox: { value: new Vector4() },
      aim: { value: new Vector2() },
      stageAxis: { value: new Vector3() },
      metalMode: { value: 0 },
      reliefPixels: { value: 0 },
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new PlaneGeometry(2, 2),
      scene = new Scene(),
      camera = new Camera(),
      mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const textures = /* @__PURE__ */ new Map();
    function getTexture(image, isPaint) {
      if (!textures.has(image)) {
        const texture = new Texture(image);
        texture.colorSpace = isPaint ? SRGBColorSpace : NoColorSpace;
        texture.needsUpdate = true;
        textures.set(image, texture);
      }
      return textures.get(image);
    }
    canvas.addEventListener("webglcontextlost", onLoss);
    return {
      draw(map, patch, region, imageBox, aim, axis, metal, reliefPixels) {
        const { ctx, canvas: out } = patch;
        if (canvas.width < out.width || canvas.height < out.height)
          renderer.setSize(
            Math.max(canvas.width, out.width),
            Math.max(canvas.height, out.height),
            false,
          );
        renderer.setViewport(0, 0, out.width, out.height);
        renderer.setScissor(0, 0, out.width, out.height);
        renderer.setScissorTest(true);
        for (const [name, key] of [
          ["paintTex", "paint"],
          ["normalTex", "normal"],
          ["depthTex", "depth"],
          ["roughTex", "roughness"],
        ])
          uniforms[name].value = getTexture(map[key], key === "paint");
        uniforms.region.value.fromArray(region);
        uniforms.imageBox.value.fromArray(imageBox);
        uniforms.aim.value.set(aim.x, aim.y);
        uniforms.stageAxis.value.fromArray(axis);
        uniforms.metalMode.value = metal;
        uniforms.reliefPixels.value = reliefPixels;
        renderer.render(scene, camera);
        ctx.globalCompositeOperation = "copy";
        ctx.drawImage(
          canvas,
          0,
          canvas.height - out.height,
          out.width,
          out.height,
          0,
          0,
          out.width,
          out.height,
        );
      },
      close() {
        canvas.removeEventListener("webglcontextlost", onLoss);
        for (const texture of textures.values()) texture.dispose();
        textures.clear();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      },
    };
  }

  // src/interactions/surface-light.js
  var limit = (n, a, b) => Math.max(a, Math.min(b, n));
  function loadImage(url) {
    const img = new Image();
    img.src = textureUrl(url);
    return img.decode().then(() => img);
  }
  async function readMaps(spec, art, ruins) {
    let paint;
    if (ruins) {
      const url = getComputedStyle(art, "::before").backgroundImage.match(
        /^url\(["']?(.*?)["']?\)$/,
      );
      if (!url) return null;
      paint = loadImage(url[1]);
    } else {
      const source =
        art.tagName === "IMG" ? art : document.querySelector(".hf-mint");
      paint = source.decode().then(() => source);
    }
    const [color, normal, depth, roughness] = await Promise.all([
      paint,
      ...[spec.normal, spec.depth, spec.roughness].map(loadImage),
    ]);
    return {
      paint: color,
      normal,
      depth,
      roughness,
      w: normal.naturalWidth,
      h: normal.naturalHeight,
    };
  }
  function readPixels(image, w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  }
  function makePatch(surface) {
    const { art, ruins } = surface;
    const box = document.createElement("span");
    box.className = "paint-light";
    box.setAttribute("aria-hidden", "true");
    const corners = [
      [0, 0],
      [100, 0],
      [0, 100],
    ].map(([x, y]) => {
      const pin = document.createElement("i");
      pin.style.cssText =
        "position:absolute;width:0;height:0;left:" + x + "%;top:" + y + "%";
      box.append(pin);
      return pin;
    });
    const canvas = document.createElement("canvas");
    box.append(canvas);
    if (ruins) art.prepend(box);
    else if (art.closest(".water-plate")) art.parentElement.append(box);
    else art.after(box);
    return { box, corners, canvas, ctx: canvas.getContext("2d") };
  }
  function syncBox(surface, css, w, h) {
    const { art, ruins, patch } = surface;
    const s = patch.box.style;
    s.left = (ruins ? 0 : art.offsetLeft) + "px";
    s.top = (ruins ? 0 : art.offsetTop) + "px";
    s.width = w + "px";
    s.height = h + "px";
    for (const key of [
      "transform",
      "transformOrigin",
      "translate",
      "rotate",
      "scale",
      "clipPath",
      "zIndex",
      "opacity",
      "visibility",
      "maskImage",
      "maskSize",
      "maskRepeat",
    ])
      if (s[key] !== css[key]) s[key] = css[key];
  }
  function sweepAxis(patch, zone, w, h) {
    const [o, a, b] = patch.corners.map((el) => el.getBoundingClientRect());
    const project = (x, y) =>
      (0.85 * x) / zone.width - (0.53 * y) / zone.height;
    return [
      project(a.x - o.x, a.y - o.y) / w,
      project(b.x - o.x, b.y - o.y) / h,
      project(o.x - zone.left, o.y - zone.top) - 0.16,
    ];
  }
  function renderSurface(surface, aim, zone, w, h, css, renderer) {
    const { map, patch, ruins } = surface;
    if (!w || !h) return false;
    const { canvas, ctx } = patch;
    const axis = sweepAxis(patch, zone, w, h);
    const signature = [
      aim.x.toFixed(3),
      aim.y.toFixed(3),
      ...axis.map((s) => s.toFixed(5)),
      w,
      h,
      css.objectPosition,
    ].join("/");
    if (patch.signature === signature) return patch.visible;
    patch.signature = signature;
    const resolution = renderer
      ? Math.min(1.25, devicePixelRatio, 1280 / w, 960 / h)
      : Math.min(1, 500 / w, 420 / h);
    const bw = Math.max(1, Math.round(w * resolution)),
      bh = Math.max(1, Math.round(h * resolution));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
      patch.buffer = null;
    }
    Object.assign(canvas.style, {
      left: "0",
      top: "0",
      width: w + "px",
      height: h + "px",
    });
    let iw = w,
      ih = h,
      ox = 0,
      oy = 0;
    const fit = ruins ? "cover" : css.objectFit;
    if (fit === "cover" || fit === "contain") {
      const ratio = (fit === "cover" ? Math.max : Math.min)(
        w / map.w,
        h / map.h,
      );
      iw = map.w * ratio;
      ih = map.h * ratio;
      const pos = ruins
        ? [55, 50]
        : css.objectPosition.split(" ").map(parseFloat);
      ox = ((w - iw) * pos[0]) / 100;
      oy = ((h - ih) * pos[1]) / 100;
    }
    if (renderer) {
      renderer.draw(
        map,
        patch,
        [0, 0, w, h],
        [ox, oy, iw, ih],
        aim,
        axis,
        surface.spec.metal,
        surface.robotHand
          ? Math.min(18, Math.min(iw, ih) * 0.04)
          : Math.min(4.2, Math.min(iw, ih) * 0.007),
      );
      patch.visible = true;
      return true;
    }
    if (!map.pixels) {
      map.pixels = Object.fromEntries(
        ["paint", "normal", "depth", "roughness"].map((key) => [
          key,
          readPixels(map[key], map.w, map.h),
        ]),
      );
    }
    const pixels = map.pixels.normal;
    const buffer = (patch.buffer ||= ctx.createImageData(bw, bh)),
      data = buffer.data;
    const lx = aim.x * 1.15,
      ly = 0.48 + aim.y * 0.85;
    const length = Math.hypot(lx, ly, 0.9),
      hx = lx / length,
      hy = ly / length,
      hz = 0.9 / length;
    const halfLength = Math.sqrt(2 + 2 * hz);
    let visible = false;
    for (let j = 0, k = 0; j < bh; j++) {
      const py = ((j + 0.5) * h) / bh,
        row = Math.floor(((py - oy) * map.h) / ih);
      for (let i = 0; i < bw; i++, k += 4) {
        const px = ((i + 0.5) * w) / bw,
          col = Math.floor(((px - ox) * map.w) / iw);
        if (col < 0 || row < 0 || col >= map.w || row >= map.h) {
          data[k + 3] = 0;
          continue;
        }
        const t = (row * map.w + col) * 4,
          alpha = map.pixels.paint[t + 3];
        if (alpha < 5) {
          data[k + 3] = 0;
          continue;
        }
        const nx = pixels[t] / 127.5 - 1,
          ny = pixels[t + 1] / 127.5 - 1,
          nz = pixels[t + 2] / 127.5 - 1;
        const rough = map.pixels.roughness[t] / 255,
          depth = map.pixels.depth[t] / 255;
        const slope = nx * hx + ny * hy + nz * hz,
          half = Math.max(0, (slope + nz) / halfLength);
        const sheen = Math.pow(half, 100 - 82 * rough) * (1 - rough);
        const response =
          (slope - 0.61) * 0.37 + sheen * (surface.spec.metal ? 0.7 : 0.2);
        const bright = response >= 0;
        data[k] = bright ? 255 : 42;
        data[k + 1] = bright ? 233 : 35;
        data[k + 2] = bright ? 202 : 30;
        data[k + 3] = Math.min(
          188,
          Math.abs(response) * alpha * (0.58 + 0.42 * depth),
        );
        if (data[k + 3] > 2) visible = true;
      }
    }
    ctx.putImageData(buffer, 0, 0);
    patch.visible = visible;
    return visible;
  }
  function startSurfaceLight(page) {
    const fine = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    const controls = new AbortController(),
      opts = { passive: true, signal: controls.signal };
    const loaded = /* @__PURE__ */ new Map();
    let renderer,
      gpuFailed = false;
    function getRenderer() {
      if (!renderer && !gpuFailed) {
        try {
          renderer = makePaintRenderer((e) => {
            e.preventDefault();
            gpuFailed = true;
            renderer?.close();
            renderer = null;
            for (const s of live) s.patch.signature = null;
            geometry();
          });
          gpuFailed = !renderer;
        } catch {
          gpuFailed = true;
        }
      }
      return renderer;
    }
    const nearby = /* @__PURE__ */ new Set(),
      byElement = /* @__PURE__ */ new Map(),
      live = /* @__PURE__ */ new Set();
    let cursor = null,
      frame = 0,
      settle = 0,
      last = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const surface = byElement.get(entry.target);
          if (entry.isIntersecting) nearby.add(surface);
          else {
            nearby.delete(surface);
            hide(surface);
          }
        }
        schedule();
      },
      { root: page },
    );
    for (const spec of surfaces) {
      for (const art of page.querySelectorAll(spec.selector)) {
        const zone =
          art.closest(
            ".hf-spread,.sv-card,.transfer-scene,.hero,.testimonial-art,.foundation,.ap-feature,.ap-showcase",
          ) ||
          art.closest(".water-plate")?.parentElement ||
          art.parentElement;
        const surface = {
          art,
          spec,
          zone,
          ruins: art.matches(".ap-ruins"),
          robotHand: art.hasAttribute("data-finish"),
        };
        byElement.set(art, surface);
        observer.observe(art);
      }
    }
    function getMaps(surface) {
      const key = surface.spec.name;
      if (!loaded.has(key))
        loaded.set(
          key,
          readMaps(surface.spec, surface.art, surface.ruins).catch(() => null),
        );
      return loaded.get(key);
    }
    function hide(surface) {
      if (surface.patch) surface.patch.box.removeAttribute("data-on");
      live.delete(surface);
    }
    function stop() {
      cursor = null;
      cancelAnimationFrame(frame);
      frame = 0;
      for (const surface of live) hide(surface);
    }
    function schedule() {
      if (cursor && fine.matches && !frame) frame = requestAnimationFrame(draw);
    }
    function draw(now) {
      frame = 0;
      if (!cursor || !fine.matches || document.hidden) return;
      if ((gpuFailed || !renderer) && now - last < 30) {
        schedule();
        return;
      }
      last = now;
      const { x, y } = cursor;
      for (const surface of nearby) {
        const { art, ruins } = surface,
          zone = surface.zone.getBoundingClientRect();
        const inside =
          x >= zone.left &&
          x <= zone.right &&
          y >= zone.top &&
          y <= zone.bottom;
        if (!inside || !art.offsetHeight || art.closest(".coins-in-3d .coin")) {
          hide(surface);
          continue;
        }
        const css = getComputedStyle(art, ruins ? "::before" : null);
        if (
          css.visibility !== "visible" ||
          Number(css.opacity) < 0.02 ||
          art.closest("[hidden]")
        ) {
          hide(surface);
          continue;
        }
        if (!surface.map) {
          if (!surface.pending)
            surface.pending = getMaps(surface).then((map) => {
              surface.map = map;
              schedule();
            });
          continue;
        }
        surface.patch ||= makePatch(surface);
        const w = art.offsetWidth,
          h = art.offsetHeight;
        syncBox(surface, css, w, h);
        let lightBounds = zone;
        if (surface.robotHand) {
          const hand = art.getBoundingClientRect();
          const left = Math.max(zone.left, hand.left, 0);
          const top = Math.max(zone.top, hand.top, 0);
          const width = Math.min(zone.right, hand.right, innerWidth) - left;
          const height = Math.min(zone.bottom, hand.bottom, innerHeight) - top;
          if (width <= 0 || height <= 0) {
            hide(surface);
            continue;
          }
          lightBounds = { left, top, width, height };
        }
        const aim = {
          x: limit(((x - lightBounds.left) / lightBounds.width) * 2 - 1, -1, 1),
          y: limit(1 - ((y - lightBounds.top) / lightBounds.height) * 2, -1, 1),
        };
        if (renderSurface(surface, aim, lightBounds, w, h, css, getRenderer())) {
          surface.patch.box.setAttribute("data-on", "");
          live.add(surface);
        } else hide(surface);
      }
      if (now < settle) schedule();
    }
    function move(event) {
      if (!fine.matches || event.pointerType === "touch") {
        stop();
        return;
      }
      cursor = { x: event.clientX, y: event.clientY };
      settle = performance.now() + 530;
      schedule();
    }
    function geometry() {
      settle = performance.now() + 530;
      schedule();
    }
    page.addEventListener("pointermove", move, opts);
    page.addEventListener("pointerleave", stop, opts);
    page.addEventListener("pointercancel", stop, opts);
    page.addEventListener("scroll", geometry, opts);
    page.addEventListener("change", geometry, opts);
    window.addEventListener("resize", geometry, opts);
    window.addEventListener("blur", stop, opts);
    document.addEventListener("visibilitychange", stop, opts);
    fine.addEventListener("change", stop, opts);
    return () => {
      stop();
      controls.abort();
      observer.disconnect();
      renderer?.close();
      loaded.clear();
      for (const s of byElement.values()) s.patch?.box.remove();
    };
  }

  // src/interactions/engraving.js
  var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  function setType(root) {
    const headings = [...root.querySelectorAll("h1,h2,.ap-caption h3")].filter(
      (el) => !el.closest("[hidden]") && el.textContent.trim(),
    );
    for (const heading of headings) {
      const tree = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (tree.nextNode()) nodes.push(tree.currentNode);
      const label = heading.textContent.trim().replace(/\s+/g, " ");
      const count = nodes.reduce(
        (n, t) => n + Array.from(t.data.trim()).filter((c) => c.trim()).length,
        0,
      );
      let index = 0;
      heading.setAttribute(
        "aria-label",
        heading.getAttribute("aria-label") || label,
      );
      for (const text of nodes) {
        const frag = document.createDocumentFragment();
        for (const word of text.data.split(/(\s+)/)) {
          if (!word.trim()) {
            frag.append(word);
            continue;
          }
          const group = document.createElement("span");
          group.className = "ink-word";
          group.setAttribute("aria-hidden", "true");
          for (const char of Array.from(word)) {
            const letter = document.createElement("span");
            letter.className = "ink-letter";
            letter.style.setProperty(
              "--order",
              ((index++ / Math.max(1, count - 1)) * 0.66).toFixed(4),
            );
            letter.textContent = char;
            group.append(letter);
          }
          frag.append(group);
        }
        text.replaceWith(frag);
      }
      heading.classList.add("letterpress");
    }
    return headings;
  }
  function startEngraving(page, story) {
    const spread = story.querySelector(".hf-spread");
    const field = page.querySelector(".testimonial-art");
    const paper = spread.querySelector(".hf-paper-print");
    const controls = new AbortController(),
      reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const hover = matchMedia("(hover: hover) and (pointer: fine)");
    const titles = setType(page);
    const scrollTitles = titles.filter((el) => !el.closest(".hf-stage"));
    const visible = /* @__PURE__ */ new Set();
    const roots = field ? [spread, field] : [spread];
    let active = null,
      pointerFrame = 0,
      scrollFrame = 0,
      smoothX = 0,
      smoothY = 0,
      goalX = 0,
      goalY = 0,
      spotX = 0.5,
      spotY = 0.5;
    const eventOpts = { passive: true, signal: controls.signal };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else {
            visible.delete(e.target);
            if (e.target.classList.contains("letterpress"))
              e.target.style.setProperty(
                "--type-progress",
                e.boundingClientRect.top < 0 ? "1" : "0",
              );
          }
        }
        scroll();
      },
      { root: page, rootMargin: "14% 0px" },
    );
    scrollTitles.forEach((el) => observer.observe(el));
    if (field) observer.observe(field);
    function drawScroll() {
      scrollFrame = 0;
      if (reduced.matches) return;
      const height = page.clientHeight,
        rootTop = page.getBoundingClientRect().top;
      for (const el of visible) {
        const box = el.getBoundingClientRect(),
          y = box.top - rootTop;
        if (el === field) {
          const weight = clamp(
            (height * 0.5 - y - box.height * 0.5) /
              ((height + box.height) * 0.5),
            -1,
            1,
          );
          el.style.setProperty("--field-travel", weight.toFixed(4));
        } else {
          const amount = clamp(
            (height * 0.975 - y) /
              Math.min(height * 0.25, Math.max(106, box.height * 0.88)),
          );
          el.style.setProperty("--type-progress", amount.toFixed(4));
        }
      }
    }
    function scroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(drawScroll);
    }
    function drawPointer() {
      pointerFrame = 0;
      if (!active || reduced.matches || !hover.matches) return;
      smoothX += (goalX - smoothX) * 0.33;
      smoothY += (goalY - smoothY) * 0.33;
      active.style.setProperty("--relief-x", smoothX.toFixed(3));
      active.style.setProperty("--relief-y", smoothY.toFixed(3));
      active.style.setProperty("--foil-x", (spotX * 100).toFixed(2) + "%");
      active.style.setProperty("--foil-y", (spotY * 100).toFixed(2) + "%");
      if (Math.abs(goalX - smoothX) + Math.abs(goalY - smoothY) > 8e-3)
        pointerFrame = requestAnimationFrame(drawPointer);
    }
    function release() {
      if (active) {
        active.removeAttribute("data-lit");
        active.style.setProperty("--relief-x", "0");
        active.style.setProperty("--relief-y", "0");
      }
      active = null;
      smoothX = smoothY = 0;
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
    }
    function point(event) {
      if (!hover.matches || reduced.matches || event.pointerType === "touch")
        return;
      const el = event.currentTarget;
      if (active !== el) {
        release();
        active = el;
        el.setAttribute("data-lit", "");
      }
      const box = el.getBoundingClientRect();
      spotX = clamp((event.clientX - box.left) / Math.max(box.width, 1));
      spotY = clamp((event.clientY - box.top) / Math.max(box.height, 1));
      goalX = spotX * 2 - 1;
      goalY = spotY * 2 - 1;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(drawPointer);
    }
    roots.forEach((el) => {
      el.addEventListener("pointermove", point, eventOpts);
      el.addEventListener("pointerleave", release, eventOpts);
      el.addEventListener("pointercancel", release, eventOpts);
    });
    const scanTargets = [
      ...page.querySelectorAll(
        ".hf-register-list li,.demo-window,.testimonial-art",
      ),
    ];
    const scanObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          e.target.toggleAttribute("data-impressed", e.isIntersecting);
      },
      { root: page, threshold: 0.22 },
    );
    scanTargets.forEach((el) => scanObserver.observe(el));
    function preferences() {
      release();
      scroll();
    }
    hover.addEventListener("change", preferences, { signal: controls.signal });
    reduced.addEventListener("change", preferences, {
      signal: controls.signal,
    });
    page.addEventListener("scroll", scroll, eventOpts);
    window.addEventListener("resize", scroll, eventOpts);
    page.classList.add("engraved-edition");
    paper.setAttribute("data-printed", "");
    drawScroll();
    return () => {
      release();
      controls.abort();
      observer.disconnect();
      scanObserver.disconnect();
      cancelAnimationFrame(scrollFrame);
    };
  }

  // src/interactions/handoff.js
  var clamp2 = (n) => Math.max(0, Math.min(1, n));
  function phase(value, from, to) {
    const t = clamp2((value - from) / (to - from));
    return t * t * (3 - 2 * t);
  }
  var mix = (a, b, t) => a + (b - a) * t;
  function mint(layer, image, count, onLost, repaint) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    });
    if (!gl) return null;
    canvas.className = "hf-gl";
    const renderer = new WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
    renderer.setClearColor(0, 0);
    const scene = new Scene(),
      camera = new OrthographicCamera(0, 1, 0, -1, 0.1, 2e3);
    camera.position.z = 900;
    const face = new Texture(image);
    face.colorSpace = SRGBColorSpace;
    face.center.set(0.5, 0.5);
    face.rotation = Math.PI / 2;
    face.needsUpdate = true;
    const strip = document.createElement("canvas");
    strip.width = 16;
    strip.height = 4;
    const ctx = strip.getContext("2d");
    for (const [x, w, col] of [
      [0, 16, "#ae834b"],
      [0, 5, "#6b4b2e"],
      [6, 4, "#e3c791"],
    ]) {
      ctx.fillStyle = col;
      ctx.fillRect(x, 0, w, 4);
    }
    const rimTexture = new CanvasTexture(strip);
    rimTexture.colorSpace = SRGBColorSpace;
    rimTexture.wrapS = RepeatWrapping;
    rimTexture.repeat.x = 76;
    const rim = new MeshStandardMaterial({
      map: rimTexture,
      roughness: 0.62,
      metalness: 0.2,
    });
    const stamp = new MeshBasicMaterial({
      map: face,
      transparent: true,
      alphaTest: 0.08,
    });
    const geo = new CylinderGeometry(1, 1, 0.14, 72);
    geo.rotateX(Math.PI / 2);
    const meshes = Array.from({ length: count }, () => {
      const m = new Mesh(geo, [rim, stamp, stamp]);
      scene.add(m);
      return m;
    });
    scene.add(new AmbientLight(16772307, 1.6));
    const sun = new DirectionalLight(16770230, 2.8);
    sun.position.set(-4, 7, 8);
    scene.add(sun);
    const lamp = lightMint(
      stamp,
      layer.closest(".hf-spread"),
      canvas,
      camera,
      repaint,
    );
    canvas.addEventListener("webglcontextlost", onLost);
    layer.append(canvas);
    return {
      size(w, h) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
        renderer.setSize(w, h, false);
        camera.right = w;
        camera.bottom = -h;
        camera.updateProjectionMatrix();
      },
      draw(coins) {
        lamp.update();
        meshes.forEach((m, i) => {
          const c = coins[i];
          m.visible = c.size > 0.25;
          m.position.set(c.x, -c.y, c.z);
          m.rotation.set(c.pitch, c.yaw, c.roll);
          m.scale.setScalar(c.size * 0.5);
        });
        renderer.render(scene, camera);
      },
      close() {
        lamp.close();
        canvas.removeEventListener("webglcontextlost", onLost);
        geo.dispose();
        rim.dispose();
        stamp.dispose();
        face.dispose();
        rimTexture.dispose();
        renderer.dispose();
        canvas.remove();
      },
    };
  }
  function startHandoff() {
    const story = document.querySelector(".hf-story");
    if (!story) return () => {};
    const el = (s) => story.querySelector(s),
      stage = el(".hf-stage"),
      spread = el(".hf-spread"),
      page = story.closest(".page");
    const opening = el(".hf-opening"),
      work = el(".hf-work"),
      hands = el(".hf-hands"),
      pouch = el(".hf-pouch"),
      artist = el(".hf-artist");
    const robot = el(".hf-robot"),
      human = el(".hf-human"),
      title = el(".hf-title"),
      foot = el(".hf-opening-foot"),
      copy = el(".hf-work-copy");
    const layer = el(".hf-money"),
      stamp = el(".hf-mint"),
      tokens = [...story.querySelectorAll(".hf-token")],
      state = el(".commission-state"),
      button = el("#commission-advance");
    const picker = el(".hf-hand-picker");
    const radios = [...picker.querySelectorAll("input")];
    const finishes = [...robot.querySelectorAll("img")];
    const finger = el(".hf-finger"),
      front = finger.querySelector("img"),
      support = el(".hf-support");
    const cradle = el(".hf-cradle");
    function chooseFinish(id) {
      const selected = radios.find((input) => input.value === id) || radios[0];
      selected.checked = true;
      for (const image of finishes)
        image.hidden = image.dataset.finish !== selected.value;
      story.dataset.hand = selected.value;
      front.src = finishes.find(
        (image) => image.dataset.finish === selected.value,
      ).src;
      robot.style.setProperty(
        "--painted-silhouette",
        'url("' + front.src + '")',
      );
    }
    function chooseFromRadio(event) {
      chooseFinish(event.target.value);
      measure();
    }
    picker.addEventListener("change", chooseFromRadio);
    chooseFinish(
      new URLSearchParams(location.search).get("hand") ||
        radios.find((input) => input.checked)?.value,
    );
    const feeText = state.textContent,
      buttonText = button.textContent;
    let focusWorkflow = false;
    function requested(event) {
      if (event.detail === 0 && event.target.closest('a[href="#solutions"]')) {
        focusWorkflow = true;
        if (!story.hasAttribute("data-scrub")) requestAnimationFrame(focusEnd);
      }
    }
    function focusEnd() {
      if (focusWorkflow) {
        focusWorkflow = false;
        el("#sv-title").focus({ preventScroll: true });
      }
    }
    story.addEventListener("click", requested);
    function showAdvance() {
      document.getElementById("study-received").textContent = hasAdvance()
        ? "$9,600"
        : "$0";
      document.getElementById("study-balance").textContent = hasAdvance()
        ? "$15,200"
        : "$24,800";
      state.textContent = hasAdvance()
        ? "$9,600 received \xB7 $15,200 remaining"
        : feeText;
      button.textContent = hasAdvance() ? "Undo advance" : buttonText;
    }
    showAdvance();
    window.addEventListener("advancechange", showAdvance);
    button.addEventListener("click", toggleAdvance);
    layer.style.setProperty("--coin-face", 'url("' + stamp.src + '")');
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer = null,
      failed = false,
      w = 0,
      h = 0,
      range = 1,
      top = 0,
      geom,
      frame = 0,
      last = -1,
      visible = true;
    const stopLight = startSurfaceLight(page);
    const stopEngraving = startEngraving(page, story);
    const entered = performance.now();
    let introDone = !!location.hash || page.scrollTop > 2 || reduced.matches;
    function lost(event) {
      event.preventDefault();
      failed = true;
      renderer?.close();
      renderer = null;
      last = -1;
      schedule();
    }
    function measure() {
      const active = !reduced.matches && page.clientHeight >= 450;
      story.toggleAttribute("data-scrub", active);
      const pageBox = page.getBoundingClientRect(),
        storyBox = story.getBoundingClientRect();
      top = storyBox.top - pageBox.top + page.scrollTop;
      const width = spread.clientWidth;
      const minKnotY =
        title.offsetTop +
        title.offsetHeight +
        Math.min(14, width * 8e-3) +
        human.offsetHeight * 0.477;
      hands.style.setProperty(
        "--heading-clearance",
        width >= 700 ? Math.ceil(minKnotY) + "px" : "0px",
      );
      const saved = [
        pouch.style.translate,
        pouch.style.scale,
        pouch.style.rotate,
        robot.style.translate,
        robot.style.rotate,
      ];
      pouch.style.translate = pouch.style.scale = pouch.style.rotate = "none";
      robot.style.translate = robot.style.rotate = "none";
      const bag = pouch.getBoundingClientRect(),
        rest = support.getBoundingClientRect();
      robot.style.rotate = "-6deg";
      const turned = cradle.getBoundingClientRect(),
        base = bag.left + 0.49 * bag.width;
      const approach = Math.min(width * 0.096, 148);
      const rise = Math.min(0.105 * bag.height, 13);
      const restX = base - 1.38 * bag.width - rest.x,
        restY = bag.bottom + 0.14 * bag.height - rest.y;
      const receiveX = base - approach - turned.x,
        receiveY = bag.bottom - rise + 0.018 * bag.height - turned.y;
      [
        pouch.style.translate,
        pouch.style.scale,
        pouch.style.rotate,
        robot.style.translate,
        robot.style.rotate,
      ] = saved;
      const grip = {
        restX,
        restY,
        receiveX,
        receiveY,
        approach,
        rise,
        bagHeight: bag.height,
      };
      if (!active) {
        introDone = true;
        story.style.setProperty("--hero-ink", "1");
        story.style.setProperty("--workflow-ink", "1");
        story.style.setProperty("--seal-opacity", ".28");
        story.style.setProperty("--seal-rotation", "0deg");
        robot.style.setProperty("--contact", "0");
        opening.inert = false;
        work.inert = false;
        picker.inert = false;
        picker.style.opacity = "";
        work.style.opacity = "";
        artist.style.opacity = "";
        artist.style.translate = "";
        copy.style.opacity = "";
        for (const e of [human, robot, pouch, title, foot, copy]) {
          e.style.translate = "";
          e.style.rotate = "";
          e.style.scale = "";
          e.style.opacity = "";
        }
        robot.style.translate = restX + "px " + restY + "px";
        finger.style.opacity = 0;
        hands.style.opacity = "";
        layer.hidden = true;
        el("#solutions").style.top = work.offsetTop + spread.offsetTop + "px";
        renderer?.close();
        renderer = null;
        return;
      }
      layer.hidden = false;
      el("#solutions").style.top = "";
      w = spread.clientWidth;
      h = spread.clientHeight;
      range = Math.max(1, story.offsetHeight - stage.offsetHeight);
      geom = {
        ...grip,
        knotX: hands.offsetLeft + pouch.offsetLeft,
        knotY: pouch.offsetTop,
        laptopX: artist.offsetLeft + artist.offsetWidth * 0.57,
        laptopY: artist.offsetTop + artist.offsetHeight * 0.33,
      };
      renderer?.size(w, h);
      last = -1;
      schedule();
    }
    function paint() {
      frame = 0;
      if (
        !story.hasAttribute("data-scrub") ||
        !visible ||
        document.hidden ||
        !geom
      )
        return;
      const p = clamp2((page.scrollTop - top) / range);
      const age = (performance.now() - entered) / 1150;
      if (p > 8e-3 || age >= 1 || reduced.matches) introDone = true;
      if (
        Math.abs(last - p) < 15e-6 &&
        introDone &&
        story.dataset.entered === "true"
      )
        return;
      last = p;
      const intro = introDone ? 1 : phase(age, 0, 1);
      story.dataset.entered = String(introDone);
      if (!introDone) schedule();
      const give = phase(p, 8e-3, 0.285),
        release = phase(p, 0.325, 0.56),
        withdraw = phase(p, 0.44, 0.71),
        exchange = 1 - phase(p, 0.45, 0.69);
      const entry = 1 - intro,
        rightEntry = w * 0.115 * entry,
        leftEntry = w * 0.145 * entry;
      const carriedX = rightEntry - geom.approach * give,
        carriedY = -geom.rise * give;
      human.style.translate =
        carriedX +
        w * 0.17 * release +
        "px " +
        (carriedY - h * 0.14 * release + entry * h * 0.018) +
        "px";
      const rx =
        mix(geom.restX, geom.receiveX, give) - leftEntry - w * 0.125 * withdraw;
      const ry =
        mix(geom.restY, geom.receiveY, give) +
        entry * h * 0.03 +
        h * 0.086 * withdraw;
      robot.style.translate = finger.style.translate = rx + "px " + ry + "px";
      robot.style.rotate = finger.style.rotate =
        -6 * give + 3 * withdraw + entry * 1.2 + "deg";
      finger.style.opacity = 0;
      robot.style.setProperty(
        "--contact",
        String(phase(p, 0.185, 0.29) * (1 - phase(p, 0.375, 0.505))),
      );
      const moveX = carriedX - 0.016 * w * release,
        moveY = carriedY + 0.02 * h * release + entry * h * 0.018;
      pouch.style.translate = moveX + "px " + moveY + "px";
      const open = phase(p, 0.335, 0.49),
        vanish = phase(p, 0.39, 0.55);
      pouch.style.scale =
        1 +
        0.12 * open -
        0.99 * vanish +
        " " +
        (1 - 0.14 * open - 0.85 * vanish);
      pouch.style.rotate = -Math.sin(Math.PI * give) * 8 + open * 7 + "deg";
      pouch.style.opacity = 1 - vanish;
      const inkIn = introDone ? 1 : phase(age, 0.03, 0.91),
        inkOut = phase(p, 0.25, 0.49);
      story.style.setProperty("--hero-ink", String(inkIn * (1 - inkOut)));
      story.style.setProperty("--workflow-ink", String(phase(p, 0.62, 0.83)));
      story.style.setProperty(
        "--seal-opacity",
        String((0.14 + 0.1 * intro + 0.13 * give) * (1 - phase(p, 0.53, 0.86))),
      );
      story.style.setProperty(
        "--seal-rotation",
        entry * -18 + give * 8 + release * 6 + "deg",
      );
      hands.style.opacity = exchange;
      title.style.opacity = 1 - phase(p, 0.39, 0.5);
      title.style.translate = "0 " + -h * 0.048 * phase(p, 0.16, 0.48) + "px";
      const footAlpha = (1 - phase(p, 0.15, 0.255)) * (0.65 + 0.35 * intro);
      foot.style.opacity = footAlpha;
      picker.style.opacity = footAlpha;
      picker.inert = p > 0.27;
      const reveal = phase(p, 0.54, 0.84),
        words = phase(p, 0.58, 0.81);
      work.style.opacity = 1;
      artist.style.opacity = reveal;
      copy.style.opacity = words;
      copy.style.translate = "0 " + (1 - words) * 19 + "px";
      artist.style.translate =
        (1 - reveal) * w * 0.05 + "px " + (1 - reveal) * h * 0.042 + "px";
      opening.inert = p >= 0.3;
      work.inert = p < 0.77;
      if (p > 0.96) focusEnd();
      const coinWindow = p > 0.32 && p < 0.935;
      layer.style.visibility = coinWindow ? "visible" : "hidden";
      if (!coinWindow) return;
      if (!renderer && !failed && stamp.naturalWidth) {
        try {
          renderer = mint(layer, stamp, tokens.length, lost, () => {
            if (layer.style.visibility === "visible") refresh();
          });
          if (renderer) renderer.size(w, h);
          else failed = true;
        } catch {
          failed = true;
          renderer?.close();
          renderer = null;
        }
      }
      const x0 = geom.knotX - geom.approach - 0.015 * w,
        y0 = geom.knotY - geom.rise + 0.57 * geom.bagHeight,
        size = Math.min(w * (w < 701 ? 0.087 : 0.075), h * 0.135);
      const coins = tokens.map((token, i) => {
        const f = i / (tokens.length - 1),
          side = f - 0.5;
        const fan = phase(p, 0.33 + 0.048 * f, 0.58 + 0.037 * f),
          land = phase(p, 0.58 + 0.046 * f, 0.855 + 0.072 * f);
        const crest = Math.sin(Math.PI * fan);
        const x = mix(
          mix(x0, w * (0.5 + side * 0.65), fan),
          geom.laptopX,
          land,
        );
        const y =
          mix(
            mix(
              y0,
              h * (0.43 + side * side * 0.63 + 0.055 * Math.sin(i * 1.7)),
              fan,
            ) -
              crest * h * 0.12,
            geom.laptopY,
            land,
          ) -
          Math.sin(Math.PI * land) * h * (0.08 + 0.1 * f);
        const diameter =
          size *
          (0.7 + (0.25 * (i % 3)) / 2) *
          phase(p, 0.33 + 0.042 * f, 0.42 + 0.043 * f) *
          (1 - phase(land, 0.48, 1));
        const c = {
          x,
          y,
          z: 2 + i * 2,
          size: diameter,
          pitch: 0.17 * Math.sin(i + p * 8),
          yaw: side + 0.4 + fan * (3.4 + i * 0.55) + land * (2.8 + i * 0.23),
          roll: side * 0.6 + fan * (side + 0.2),
        };
        if (!renderer) {
          token.style.opacity = diameter > 0.25 ? 1 : 0;
          token.style.width = token.style.height = diameter + "px";
          token.style.transform =
            "translate(" +
            x +
            "px," +
            y +
            "px) translate(-50%,-50%) rotate(" +
            -c.roll +
            "rad) scaleX(" +
            Math.max(0.11, Math.abs(Math.cos(c.yaw))) +
            ")";
        } else token.style.opacity = 0;
        return c;
      });
      renderer?.draw(coins);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function refresh() {
      last = -1;
      schedule();
    }
    page.addEventListener("scroll", schedule, { passive: true });
    const observer = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) refresh();
      },
      { root: page, rootMargin: "10% 0px" },
    );
    observer.observe(story);
    const resize = new ResizeObserver(measure);
    resize.observe(page);
    resize.observe(spread);
    reduced.addEventListener("change", measure);
    document.addEventListener("visibilitychange", refresh);
    [artist, pouch, stamp].forEach((img) =>
      img.addEventListener("load", measure),
    );
    measure();
    document.fonts.ready.then(measure);
    return () => {
      stopLight();
      stopEngraving();
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      page.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", measure);
      document.removeEventListener("visibilitychange", refresh);
      [artist, pouch, stamp].forEach((img) =>
        img.removeEventListener("load", measure),
      );
      window.removeEventListener("advancechange", showAdvance);
      button.removeEventListener("click", toggleAdvance);
      story.removeEventListener("click", requested);
      picker.removeEventListener("change", chooseFromRadio);
      renderer?.close();
    };
  }

  // Footer proofs are opt-in so each print can be reviewed in the same layout.
  function showFooterProof() {
    const print = new URLSearchParams(location.search).get("footer");
    if (!["fine-dither", "round-halftone", "engraved-halftone"].includes(print)) return;
    const footer = document.querySelector("#colophon");
    const illustration = new Image();
    illustration.alt = "";
    illustration.className = "footer-proof-plate";
    illustration.decoding = "async";
    illustration.width = 2400;
    illustration.height = 709;
    illustration.onerror = () => {
      illustration.remove();
      footer.classList.remove("with-print-proof");
    };
    illustration.src = "./art/footer-" + print + ".png";
    footer.querySelector(".footer-lead").append(illustration);
    footer.classList.add("with-print-proof");
  }

  // start.js
  showFooterProof();
  startNavigation();
  startLedger();
  startLetters();
  startWorkflow();
  startWalkthrough();
  window.FolvraLocalTexturesReady = prepareLocalTextures();
  window.FolvraLocalTexturesReady.then(() => {
    startWater();
    startCoins();
    startHandoff();
  });
})();
