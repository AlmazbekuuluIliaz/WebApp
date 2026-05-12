const API_BASE = "/api/v1";

const appointmentStatuses = {
  pending: "Новая",
  confirmed: "Подтверждена",
  completed: "Завершена",
  cancelled: "Отменена",
};

const orderStatuses = {
  created: "Создан",
  paid: "Оплачен",
  processing: "В обработке",
  delivered: "Доставлен",
  cancelled: "Отменен",
};

const paymentStatuses = {
  pending: "Ожидает",
  paid: "Оплачено",
  failed: "Ошибка",
  refunded: "Возврат",
};

let accessToken = null;
let state = {
  appointments: [],
  services: [],
  specialists: [],
  products: [],
  orders: [],
  users: [],
  schedule: [],
};
let activeStatusFilter = "all";
let selectedAppointmentId = null;

const formatMoney = (value) => `${Number(value).toLocaleString("ru-RU")} ₸`;

// --- API ---

async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail));
  }
  if (res.status === 204) return null;
  return res.json();
}

async function login(phone, password) {
  const data = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ phone, password }),
  });
  if (data.user.role !== "admin") {
    throw new Error("Доступ разрешён только администраторам");
  }
  accessToken = data.accessToken;
}

async function loadAll() {
  const [appts, svcs, specs, prods, ords, usrs, sched] = await Promise.all([
    apiFetch("/admin/appointments?limit=100"),
    apiFetch("/admin/services?limit=100"),
    apiFetch("/admin/specialists?limit=100"),
    apiFetch("/admin/products?limit=100"),
    apiFetch("/admin/orders?limit=100"),
    apiFetch("/admin/users?limit=100"),
    apiFetch("/admin/doctor-schedule?limit=100"),
  ]);
  state.appointments = appts.items;
  state.services = svcs.items;
  state.specialists = specs.items;
  state.products = prods.items;
  state.orders = ords.items;
  state.users = usrs.items;
  state.schedule = sched.items;
  if (!selectedAppointmentId && state.appointments.length > 0) {
    selectedAppointmentId = state.appointments[0].id;
  }
}

// --- Render ---

function statusBadge(status, labels) {
  return `<span class="status-badge ${status}">${labels[status] || status}</span>`;
}

function renderMetrics() {
  const today = new Date().toISOString().slice(0, 10);
  const todaysAppointments = state.appointments.filter((a) => a.date === today);
  const pending = state.appointments.filter((a) => a.status === "pending");
  const revenue = state.orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalPrice, 0);
  const lowStock = state.products.filter((p) => p.stock <= 5);

  document.querySelector("#metricAppointments").textContent = todaysAppointments.length;
  document.querySelector("#metricPending").textContent = pending.length;
  document.querySelector("#metricRevenue").textContent = formatMoney(revenue);
  document.querySelector("#metricServices").textContent = state.services.filter((s) => s.isActive).length;
  document.querySelector("#metricStock").textContent = lowStock.length;
}

function renderPriorityList() {
  const priority = state.appointments.filter((a) => a.status === "pending");
  document.querySelector("#priorityList").innerHTML = priority
    .map(
      (a) => `
      <article class="action-item">
        <strong>${a.patientName}</strong>
        <span>${a.service.title}, ${a.date} ${a.time}</span>
        <small>${a.comment || ""}</small>
      </article>
    `
    )
    .join("");
}

function renderSchedule() {
  const html = state.schedule
    .map(
      (slot) => `
      <article class="timeline-item">
        <time>${slot.startTime}</time>
        <div>
          <strong>${slot.specialist.fullName}</strong>
          <small>${slot.date}, ${slot.startTime}–${slot.endTime}</small>
        </div>
      </article>
    `
    )
    .join("");
  const empty = "<p style='padding:1rem;color:var(--text-2)'>Расписание пусто</p>";
  document.querySelector("#schedulePreview").innerHTML = html || empty;
  document.querySelector("#scheduleBoard").innerHTML = html || empty;
}

function renderAppointmentDetail() {
  const appointment =
    state.appointments.find((a) => a.id === selectedAppointmentId) || state.appointments[0];
  if (!appointment) {
    document.querySelector("#appointmentDetail").innerHTML = "<p>Запись не выбрана.</p>";
    return;
  }
  document.querySelector("#appointmentDetail").innerHTML = `
    <div>
      <p class="eyebrow">Детали записи</p>
      <h3>${appointment.patientName}</h3>
    </div>
    ${statusBadge(appointment.status, appointmentStatuses)}
    <dl>
      <div><dt>Телефон</dt><dd>${appointment.patientPhone}</dd></div>
      <div><dt>Услуга</dt><dd>${appointment.service.title}</dd></div>
      <div><dt>Специалист</dt><dd>${appointment.specialist.fullName}</dd></div>
      <div><dt>Дата и время</dt><dd>${appointment.date} в ${appointment.time}</dd></div>
      <div><dt>Комментарий</dt><dd>${appointment.comment || "—"}</dd></div>
    </dl>
  `;
}

function renderAppointments() {
  const filtered = state.appointments.filter(
    (a) => activeStatusFilter === "all" || a.status === activeStatusFilter
  );

  document.querySelector("#appointmentsTable").innerHTML = filtered
    .map((a) => {
      const nextAction =
        a.status === "pending"
          ? `<button class="status-action" type="button" data-appointment="${a.id}" data-next-status="confirmed">Подтвердить</button>`
          : a.status === "confirmed"
            ? `<button class="status-action" type="button" data-appointment="${a.id}" data-next-status="completed">Завершить</button>`
            : `<button class="status-action" type="button" data-appointment="${a.id}" data-next-status="pending">Вернуть</button>`;

      return `
        <tr data-row-search="${a.patientName} ${a.patientPhone} ${a.service.title} ${a.specialist.fullName}" data-select-appointment="${a.id}">
          <td><strong>${a.patientName}</strong><small>${a.patientPhone}</small></td>
          <td>${a.service.title}</td>
          <td>${a.specialist.fullName}</td>
          <td><strong>${a.date}</strong><small>${a.time}</small></td>
          <td>${statusBadge(a.status, appointmentStatuses)}</td>
          <td>${nextAction}</td>
        </tr>
      `;
    })
    .join("");

  renderAppointmentDetail();
}

function renderServices() {
  document.querySelector("#servicesTable").innerHTML = state.services
    .map(
      (s) => `
      <tr data-row-search="${s.title} ${s.category.title} ${s.slug}">
        <td><strong>${s.title}</strong></td>
        <td>${s.category.title}</td>
        <td>${formatMoney(s.price)}</td>
        <td>${s.durationMinutes ?? "—"} мин</td>
        <td><small>${s.slug}</small></td>
        <td>${s.isActive ? statusBadge("confirmed", { confirmed: "Активна" }) : statusBadge("cancelled", { cancelled: "Скрыта" })}</td>
      </tr>
    `
    )
    .join("");

  const categories = [...new Set(state.services.map((s) => s.category.title))];
  document.querySelector("#serviceCategories").innerHTML = categories
    .map((cat) => {
      const count = state.services.filter((s) => s.category.title === cat).length;
      return `
        <article class="category-item">
          <strong>${cat}</strong>
          <span>${count} услуг(и)</span>
        </article>
      `;
    })
    .join("");
}

function renderSpecialists() {
  document.querySelector("#specialistsTable").innerHTML = state.specialists
    .map(
      (s) => `
      <tr data-row-search="${s.fullName} ${s.position} ${s.specialization}">
        <td><strong>${s.fullName}</strong></td>
        <td>${s.position}</td>
        <td>${s.specialization}</td>
        <td>${s.experienceYears ?? "—"} лет</td>
        <td>${s.isActive ? statusBadge("confirmed", { confirmed: "Активен" }) : statusBadge("cancelled", { cancelled: "Скрыт" })}</td>
      </tr>
    `
    )
    .join("");
}

function renderProducts() {
  document.querySelector("#productsTable").innerHTML = state.products
    .map((p) => {
      const stockClass = p.stock <= 5 ? "stock-low" : "stock-ok";
      return `
        <tr data-row-search="${p.title} ${p.category.title} ${p.slug}">
          <td><strong>${p.title}</strong></td>
          <td>${p.category.title}</td>
          <td>${formatMoney(p.price)}</td>
          <td><span class="${stockClass}">${p.stock} шт.</span></td>
          <td><small>${p.slug}</small></td>
          <td>${p.isActive ? statusBadge("confirmed", { confirmed: "Активен" }) : statusBadge("cancelled", { cancelled: "Скрыт" })}</td>
        </tr>
      `;
    })
    .join("");
}

function renderOrders() {
  document.querySelector("#ordersTable").innerHTML = state.orders
    .map((o) => {
      const nextStatus =
        o.orderStatus === "created" ? "paid" : o.orderStatus === "paid" ? "processing" : "delivered";
      const actionLabel = o.orderStatus === "delivered" ? "Закрыт" : "Дальше";
      return `
        <tr data-row-search="${o.id} ${o.recipientName || ""} ${o.recipientPhone || ""}">
          <td><strong>${o.id.slice(0, 8)}…</strong><small>${o.recipientPhone || "—"}</small></td>
          <td>${o.recipientName || "—"}</td>
          <td>${formatMoney(o.totalPrice)}</td>
          <td>${statusBadge(o.paymentStatus, paymentStatuses)}</td>
          <td>${statusBadge(o.orderStatus, orderStatuses)}</td>
          <td>
            <button class="status-action" type="button" data-order="${o.id}" data-next-order="${nextStatus}" ${o.orderStatus === "delivered" ? "disabled" : ""}>${actionLabel}</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderUsers() {
  document.querySelector("#usersTable").innerHTML = state.users
    .map(
      (u) => `
      <tr data-row-search="${u.fullName} ${u.phone} ${u.email || ""} ${u.role}">
        <td><strong>${u.fullName}</strong></td>
        <td>${u.phone}</td>
        <td>${u.email || "—"}</td>
        <td><span class="role-badge ${u.role}">${u.role}</span></td>
        <td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString("ru-RU") : "—"}</td>
      </tr>
    `
    )
    .join("");

  document.querySelector("#recommendationsList").innerHTML =
    "<p style='padding:1rem;color:var(--text-2)'>Рекомендации доступны через API</p>";
}

function fillDialogSelects() {
  document.querySelector("#appointmentService").innerHTML = state.services
    .filter((s) => s.isActive)
    .map((s) => `<option value="${s.id}">${s.title}</option>`)
    .join("");
  document.querySelector("#appointmentSpecialist").innerHTML = state.specialists
    .filter((s) => s.isActive)
    .map((s) => `<option value="${s.id}">${s.fullName}</option>`)
    .join("");
  document.querySelector("#specialistServiceIds").innerHTML = state.services
    .filter((s) => s.isActive)
    .map((s) => `<option value="${s.id}">${s.title}</option>`)
    .join("");
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function switchPanel(panelId) {
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === panelId);
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.panel === panelId);
  });
  document.querySelector("#globalSearch").value = "";
  applySearch("");
}

function applySearch(query) {
  const normalized = query.trim().toLowerCase();
  document.querySelectorAll("[data-row-search]").forEach((row) => {
    row.classList.toggle(
      "is-hidden-by-search",
      normalized.length > 0 && !row.dataset.rowSearch.toLowerCase().includes(normalized)
    );
  });
}

function renderAll() {
  renderMetrics();
  renderPriorityList();
  renderSchedule();
  renderAppointments();
  renderServices();
  renderSpecialists();
  renderProducts();
  renderOrders();
  renderUsers();
  fillDialogSelects();
}

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => switchPanel(button.dataset.panel));
  });

  document.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => switchPanel(button.dataset.jump));
  });

  document.querySelector("#globalSearch").addEventListener("input", (e) => applySearch(e.target.value));

  document.querySelectorAll("[data-status-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeStatusFilter = button.dataset.statusFilter;
      document.querySelectorAll("[data-status-filter]").forEach((b) => b.classList.remove("is-active"));
      button.classList.add("is-active");
      renderAppointments();
    });
  });

  document.addEventListener("click", async (e) => {
    const statusButton = e.target.closest("[data-appointment]");
    if (statusButton) {
      selectedAppointmentId = statusButton.dataset.appointment;
      try {
        await apiFetch(`/admin/appointments/${statusButton.dataset.appointment}`, {
          method: "PATCH",
          body: JSON.stringify({ status: statusButton.dataset.nextStatus }),
        });
        await loadAll();
        renderAll();
        showToast("Статус записи обновлён");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const row = e.target.closest("[data-select-appointment]");
    if (row && !e.target.closest("button")) {
      selectedAppointmentId = row.dataset.selectAppointment;
      renderAppointmentDetail();
      return;
    }

    const orderButton = e.target.closest("[data-order]");
    if (orderButton && !orderButton.disabled) {
      try {
        await apiFetch(`/admin/orders/${orderButton.dataset.order}`, {
          method: "PATCH",
          body: JSON.stringify({ orderStatus: orderButton.dataset.nextOrder }),
        });
        await loadAll();
        renderAll();
        showToast("Статус заказа обновлён");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const toastButton = e.target.closest("[data-toast]");
    if (toastButton) showToast(toastButton.dataset.toast);
  });

  document.querySelector("#logoutBtnNav").addEventListener("click", logout);

  const dialog = document.querySelector("#appointmentDialog");
  document.querySelector("#openAppointmentDialog").addEventListener("click", () => dialog.showModal());

  const specialistDialog = document.querySelector("#specialistDialog");
  document.querySelector("#openSpecialistDialog").addEventListener("click", () => {
    document.querySelector("#specialistForm").reset();
    specialistDialog.showModal();
  });

  document.querySelector("#specialistForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const serviceIds = Array.from(
      document.querySelector("#specialistServiceIds").selectedOptions
    ).map((o) => o.value);
    const experienceYears = fd.get("experienceYears");
    try {
      await apiFetch("/admin/specialists", {
        method: "POST",
        body: JSON.stringify({
          fullName: fd.get("fullName"),
          position: fd.get("position"),
          specialization: fd.get("specialization"),
          experienceYears: experienceYears ? parseInt(experienceYears, 10) : null,
          serviceIds,
          isActive: true,
        }),
      });
      specialistDialog.close();
      await loadAll();
      switchPanel("specialists");
      renderAll();
      showToast("Врач успешно добавлен");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#appointmentForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({
          serviceId: fd.get("serviceId"),
          specialistId: fd.get("specialistId"),
          date: fd.get("date"),
          time: fd.get("time"),
          patientName: fd.get("patientName"),
          patientPhone: fd.get("patientPhone"),
          comment: fd.get("comment") || null,
        }),
      });
      dialog.close();
      await loadAll();
      switchPanel("appointments");
      renderAll();
      showToast("Новая запись добавлена");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });
}

function showLoginScreen() {
  document.getElementById("loginScreen").style.display = "flex";
  document.getElementById("adminShell").style.display = "none";
}

function showAdminShell() {
  document.getElementById("loginScreen").style.display = "none";
  document.getElementById("adminShell").style.display = "";
}

async function logout() {
  try {
    await apiFetch("/auth/logout", { method: "POST" });
  } catch (_) {}
  accessToken = null;
  showLoginScreen();
}

function bindLoginForm() {
  const form = document.getElementById("loginForm");
  const errorEl = document.getElementById("loginError");
  const submitBtn = document.getElementById("loginSubmit");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";
    submitBtn.disabled = true;
    submitBtn.textContent = "Вхожу…";

    const phone = form.phone.value.trim();
    const password = form.password.value;

    try {
      await login(phone, password);
      await loadAll();
      showAdminShell();
      renderAll();
      bindEvents();
    } catch (err) {
      errorEl.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Войти";
    }
  });
}

bindLoginForm();
