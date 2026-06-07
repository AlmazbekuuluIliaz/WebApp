const ADMIN_CONFIG = Object.freeze({
  apiBase: "/api/v1",
  brandName: "Беатрис",
  panelName: "Административная панель",
  documentTitle: "Административная панель",
  homeUrl: "/admin",
  locale: "ru-RU",
  currencySymbol: "₸",
  overviewStartDate: "2026-05-14",
  phonePlaceholder: "+77000000000",
  paginationSizes: [10, 20, 50, 100],
  ...(window.ADMIN_CONFIG || {}),
});

const API_BASE = ADMIN_CONFIG.apiBase.replace(/\/+$/, "");

const appointmentStatuses = {
  pending: "Новая заявка",
  confirmed: "Подтверждена",
  completed: "Завершена",
  cancelled: "Отменена",
};

const orderStatuses = {
  created: "Создан",
  paid: "Оплачен",
  processing: "В отправке",
  delivered: "Доставлен",
  cancelled: "Отменен",
};

const paymentStatuses = {
  pending: "Ожидает",
  paid: "Оплачено",
  failed: "Ошибка",
  refunded: "Возврат",
};

const paymentMethods = {
  card_online: "Картой онлайн",
  cash_on_delivery: "Наличными при получении",
};

const deliveryMethods = {
  courier: "Курьер",
  pickup: "Самовывоз",
};

let accessToken = null;
let state = {
  appointments: [],
  services: [],
  specialists: [],
  products: [],
  serviceCategories: [],
  productCategories: [],
  orders: [],
  users: [],
  schedule: [],
  recommendations: [],
  productsSort: { key: "title", dir: "asc" },
  productsPage: 1,
  productsPerPage: 10,
  ordersSort: { key: "createdAt", dir: "desc" },
  ordersPage: 1,
  ordersPerPage: 10,
};
let activeStatusFilter = "all";
let selectedAppointmentId = null;
let selectedServiceCategoryId = null;

const formatMoney = (value) => `${Number(value).toLocaleString(ADMIN_CONFIG.locale)} ${ADMIN_CONFIG.currencySymbol}`;
const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(ADMIN_CONFIG.locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const OVERVIEW_START_DATE = new Date(`${ADMIN_CONFIG.overviewStartDate}T00:00:00`);

function getOverviewDate() {
  const now = new Date();
  const localToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return localToday < OVERVIEW_START_DATE ? OVERVIEW_START_DATE : localToday;
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getFullYear()}`;
}

// --- Sort / pagination helpers ---

function sortRows(rows, key, dir, accessor) {
  const sign = dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const va = accessor(a, key);
    const vb = accessor(b, key);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sign;
    return String(va).localeCompare(String(vb), "ru") * sign;
  });
}

function pageSlice(rows, page, perPage) {
  return rows.slice((page - 1) * perPage, page * perPage);
}

function renderSortIcons(scope, sort) {
  document.querySelectorAll(`[data-sort-${scope}]`).forEach((th) => {
    const key = th.dataset[`sort${scope.charAt(0).toUpperCase() + scope.slice(1)}`];
    const arrow = th.querySelector(".sort-arrow");
    if (!arrow) return;
    if (key === sort.key) {
      arrow.textContent = sort.dir === "asc" ? "▲" : "▼";
      arrow.classList.add("is-active");
    } else {
      arrow.textContent = "↕";
      arrow.classList.remove("is-active");
    }
  });
}

function renderTableFooter(targetId, total, page, perPage, prefix) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  const sizes = ADMIN_CONFIG.paginationSizes;
  document.querySelector(targetId).innerHTML = `
    <div class="pagination-info">Показано ${from}–${to} из ${total}</div>
    <div class="pagination-controls">
      <label class="pagination-size">На странице
        <select data-pagination-size="${prefix}">
          ${sizes.map((n) => `<option value="${n}" ${n === perPage ? "selected" : ""}>${n}</option>`).join("")}
        </select>
      </label>
      <button class="status-action" type="button" data-pagination="${prefix}" data-pagination-dir="prev" ${page <= 1 ? "disabled" : ""}>‹</button>
      <span class="pagination-page">${page} / ${totalPages}</span>
      <button class="status-action" type="button" data-pagination="${prefix}" data-pagination-dir="next" ${page >= totalPages ? "disabled" : ""}>›</button>
    </div>
  `;
}

const CYRILLIC_TO_LATIN = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z",
  и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

function slugify(value) {
  return value
    .toLowerCase()
    .split("")
    .map((ch) => (ch in CYRILLIC_TO_LATIN ? CYRILLIC_TO_LATIN[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function wireAutoSlug(formSelector) {
  const form = document.querySelector(formSelector);
  if (!form) return;
  const titleInput = form.elements.title;
  const slugInput = form.elements.slug;
  if (!titleInput || !slugInput) return;
  slugInput.addEventListener("input", () => {
    slugInput.dataset.userEdited = "true";
  });
  titleInput.addEventListener("input", () => {
    if (slugInput.dataset.userEdited === "true") return;
    slugInput.value = slugify(titleInput.value);
  });
}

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
  const [appts, svcs, specs, prods, serviceCats, productCats, ords, usrs, sched, recs] = await Promise.all([
    apiFetch("/admin/appointments?limit=100"),
    apiFetch("/admin/services?limit=100"),
    apiFetch("/admin/specialists?limit=100"),
    apiFetch("/admin/products?limit=100"),
    apiFetch("/service-categories"),
    apiFetch("/admin/product-categories"),
    apiFetch("/admin/orders?limit=100"),
    apiFetch("/admin/users?limit=100"),
    apiFetch("/admin/doctor-schedule?limit=100"),
    apiFetch("/admin/recommendations?limit=100"),
  ]);
  state.appointments = appts.items;
  state.services = svcs.items;
  state.specialists = specs.items;
  state.products = prods.items;
  state.serviceCategories = serviceCats;
  state.productCategories = productCats;
  state.orders = ords.items;
  state.users = usrs.items;
  state.schedule = sched.items;
  state.recommendations = recs.items;
  if (!selectedAppointmentId && state.appointments.length > 0) {
    selectedAppointmentId = state.appointments[0].id;
  }
}

// --- Render ---

function statusBadge(status, labels) {
  return `<span class="status-badge ${status}">${labels[status] || status}</span>`;
}

function renderMetrics() {
  const overviewDate = getOverviewDate();
  const today = formatDateKey(overviewDate);
  const todaysAppointments = state.appointments.filter((a) => a.date === today);
  const pending = state.appointments.filter((a) => a.status === "pending");
  const revenue = state.orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
  const activeServices = state.services.filter((s) => s.isActive !== false);
  const totalStock = state.products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);

  document.querySelector("#overviewDate").textContent = formatDisplayDate(overviewDate);
  document.querySelector("#metricAppointments").textContent = todaysAppointments.length;
  document.querySelector("#metricPending").textContent = pending.length;
  document.querySelector("#metricRevenue").textContent = formatMoney(revenue);
  document.querySelector("#metricServices").textContent = activeServices.length;
  document.querySelector("#metricStock").textContent = totalStock;
}

function renderPriorityList() {
  const priority = state.appointments.filter((a) => a.status === "pending");
  const container = document.querySelector("#priorityList");

  if (priority.length === 0) {
    container.innerHTML = `<p class="muted">Нет записей, ожидающих подтверждения.</p>`;
    return;
  }

  container.innerHTML = priority
    .map(
      (a) => `
      <article
        class="action-item"
        data-row-search="${a.patientName} ${a.patientPhone || ""} ${a.service.title} ${a.specialist.fullName} ${a.comment || ""}"
        data-select-appointment="${a.id}"
      >
        <header class="action-item-head">
          <div class="action-item-patient">
            <strong>${a.patientName}</strong>
            <small>${a.patientPhone || "телефон не указан"}</small>
          </div>
          ${statusBadge(a.status, appointmentStatuses)}
        </header>
        <dl class="action-item-body">
          <div><dt>Услуга</dt><dd>${a.service.title}</dd></div>
          <div><dt>Специалист</dt><dd>${a.specialist.fullName}</dd></div>
          <div><dt>Когда</dt><dd>${a.date} ${a.time}</dd></div>
          ${a.comment ? `<div><dt>Комментарий</dt><dd>${a.comment}</dd></div>` : ""}
        </dl>
        <div class="action-item-actions">
          <button class="status-action" type="button" data-appointment="${a.id}" data-next-status="confirmed">Подтвердить</button>
          <button class="status-action danger" type="button" data-appointment="${a.id}" data-next-status="cancelled">Отменить</button>
        </div>
      </article>
    `
    )
    .join("");
}

function renderSchedule() {
  const scheduleCard = (slot, showActions) => `
      <article class="timeline-item" data-row-search="${slot.specialist.fullName} ${slot.date} ${slot.startTime} ${slot.endTime}">
        <time>${slot.startTime}–${slot.endTime}</time>
        <div>
          <strong>${slot.specialist.fullName}</strong>
          <small>${slot.date}</small>
          ${slot.isAvailable ? statusBadge("confirmed", { confirmed: "Доступно" }) : statusBadge("cancelled", { cancelled: "Скрыто" })}
          ${
            showActions
              ? `<div class="table-actions">
                  <button class="status-action" type="button" data-schedule-edit="${slot.id}">Изменить</button>
                  ${slot.isAvailable
                    ? `<button class="status-action danger" type="button" data-schedule-delete="${slot.id}">Скрыть</button>`
                    : `<button class="status-action" type="button" data-schedule-restore="${slot.id}">Вернуть</button>`}
                </div>`
              : ""
          }
        </div>
      </article>
    `;
  const previewHtml = state.schedule.map((slot) => scheduleCard(slot, false)).join("");
  const boardHtml = state.schedule.map((slot) => scheduleCard(slot, true)).join("");
  const empty = "<p style='padding:1rem;color:var(--text-2)'>Расписание пусто</p>";
  document.querySelector("#schedulePreview").innerHTML = previewHtml || empty;
  document.querySelector("#scheduleBoard").innerHTML = boardHtml || empty;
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
    ${
      appointment.status === "pending"
        ? isAppointmentInSchedule(appointment)
          ? `<p class="schedule-hint ok">✓ Время совпадает с расписанием специалиста — можно подтвердить.</p>`
          : `<p class="schedule-hint warn">✕ Время вне текущего расписания специалиста. Свяжитесь с пациентом по телефону ${appointment.patientPhone} и предложите другое время.</p>`
        : ""
    }
    <dl>
      <div><dt>Телефон</dt><dd>${appointment.patientPhone}</dd></div>
      <div><dt>Услуга</dt><dd>${appointment.service.title}</dd></div>
      <div><dt>Специалист</dt><dd>${appointment.specialist.fullName}</dd></div>
      <div><dt>Дата и время</dt><dd>${appointment.date} в ${appointment.time}</dd></div>
      <div><dt>Комментарий</dt><dd>${appointment.comment || "—"}</dd></div>
    </dl>
  `;
}

// Заявка = ожидает решения; Запись = принятая (подтверждена/завершена)
const APPOINTMENT_GROUPS = {
  requests: ["pending"],
  booked: ["confirmed", "completed"],
  cancelled: ["cancelled"],
};

function matchesAppointmentFilter(appointment) {
  if (activeStatusFilter === "all") return true;
  const group = APPOINTMENT_GROUPS[activeStatusFilter];
  return group ? group.includes(appointment.status) : appointment.status === activeStatusFilter;
}

// Заявка «в расписании», если её время попадает в доступное окно того же
// специалиста на ту же дату (по загруженному doctor_schedule).
function isAppointmentInSchedule(appointment) {
  return state.schedule.some(
    (slot) =>
      slot.isAvailable &&
      slot.specialist?.id === appointment.specialist?.id &&
      slot.date === appointment.date &&
      slot.startTime <= appointment.time &&
      appointment.time < slot.endTime
  );
}

function scheduleMatchBadge(appointment) {
  return isAppointmentInSchedule(appointment)
    ? `<span class="status-badge confirmed"> в расписании</span>`
    : `<span class="status-badge cancelled"> вне расписания</span>`;
}

function renderAppointments() {
  const counts = { all: state.appointments.length, requests: 0, booked: 0, cancelled: 0 };
  state.appointments.forEach((a) => {
    if (a.status === "pending") counts.requests += 1;
    else if (a.status === "confirmed" || a.status === "completed") counts.booked += 1;
    else if (a.status === "cancelled") counts.cancelled += 1;
  });
  document.querySelectorAll("[data-count]").forEach((el) => {
    el.textContent = counts[el.dataset.count] ?? 0;
  });

  const filtered = state.appointments.filter(matchesAppointmentFilter);

  document.querySelector("#appointmentsTable").innerHTML = filtered
    .map((a) => {
      const nextAction =
        a.status === "pending"
          ? `<button class="status-action" type="button" data-appointment="${a.id}" data-next-status="confirmed">Подтвердить</button>`
          : a.status === "confirmed"
            ? `<button class="status-action" type="button" data-appointment="${a.id}" data-next-status="completed">Завершить</button>`
            : `<button class="status-action" type="button" data-appointment="${a.id}" data-next-status="pending">Вернуть</button>`;

      const cancelAction =
        a.status === "pending" || a.status === "confirmed"
          ? `<button class="status-action danger" type="button" data-appointment="${a.id}" data-next-status="cancelled">Отменить</button>`
          : "";

      return `
        <tr data-row-search="${a.patientName} ${a.patientPhone} ${a.service.title} ${a.specialist.fullName}" data-select-appointment="${a.id}">
          <td><strong>${a.patientName}</strong><small>${a.patientPhone}</small></td>
          <td>${a.service.title}</td>
          <td>${a.specialist.fullName}</td>
          <td><strong>${a.date}</strong><small>${a.time}</small></td>
          <td>${statusBadge(a.status, appointmentStatuses)}${a.status === "pending" ? `<br />${scheduleMatchBadge(a)}` : ""}</td>
          <td><div class="table-actions">${nextAction}${cancelAction}</div></td>
        </tr>
      `;
    })
    .join("");

  renderAppointmentDetail();
}

function renderServices() {
  const visibleServices = selectedServiceCategoryId
    ? state.services.filter((s) => s.category.id === selectedServiceCategoryId)
    : state.services;

  document.querySelector("#servicesTable").innerHTML = visibleServices
    .map(
      (s) => `
      <tr data-row-search="${s.title} ${s.category.title} ${s.slug}">
        <td><strong>${s.title}</strong></td>
        <td>${s.category.title}</td>
        <td>${formatMoney(s.price)}</td>
        <td>${s.durationMinutes ?? "—"} мин</td>
        <td>${s.isActive ? statusBadge("confirmed", { confirmed: "Активна" }) : statusBadge("cancelled", { cancelled: "Скрыта" })}</td>
        <td>
          <div class="table-actions">
            <button class="status-action" type="button" data-service-edit="${s.id}">Изменить</button>
            ${s.isActive
              ? `<button class="status-action danger" type="button" data-service-delete="${s.id}">Скрыть</button>`
              : `<button class="status-action" type="button" data-service-restore="${s.id}">Вернуть</button>`}
            <button class="status-action danger" type="button" data-service-hard-delete="${s.id}">Удалить</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");

  document.querySelector("#serviceCategories").innerHTML = state.serviceCategories
    .map((cat) => {
      const count = state.services.filter((s) => s.category.id === cat.id).length;
      const isActive = cat.id === selectedServiceCategoryId;
      return `
        <article class="category-item${isActive ? " is-active" : ""}" data-service-category="${cat.id}" title="Клик — показать только услуги категории. Повторный клик — показать все.">
          <strong>${cat.title}</strong>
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
        <td>
          <div class="table-actions">
            <button class="status-action" type="button" data-specialist-edit="${s.id}">Изменить</button>
            ${s.isActive
              ? `<button class="status-action danger" type="button" data-specialist-delete="${s.id}">Скрыть</button>`
              : `<button class="status-action" type="button" data-specialist-restore="${s.id}">Вернуть</button>`}
            <button class="status-action danger" type="button" data-specialist-hard-delete="${s.id}">Удалить</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

function productSortAccessor(p, key) {
  switch (key) {
    case "title": return p.title;
    case "category": return p.category?.title;
    case "description": return p.description || "";
    case "price": return Number(p.price) || 0;
    case "stock": return Number(p.stock) || 0;
    case "slug": return p.slug;
    case "status": return p.isActive ? 1 : 0;
    default: return p.title;
  }
}

function renderProducts() {
  const sorted = sortRows(state.products, state.productsSort.key, state.productsSort.dir, productSortAccessor);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / state.productsPerPage));
  if (state.productsPage > totalPages) state.productsPage = totalPages;
  const page = pageSlice(sorted, state.productsPage, state.productsPerPage);

  const tbody = document.querySelector("#productsTable");
  if (total === 0) {
    tbody.innerHTML = `<tr><td class="empty-row" colspan="8">Товаров пока нет</td></tr>`;
  } else {
    tbody.innerHTML = page
      .map((p) => {
        const stockClass = p.stock <= 5 ? "stock-low" : "stock-ok";
        const thumb = p.imageUrl
          ? `<img class="product-thumb" src="${p.imageUrl}" alt="" loading="lazy" />`
          : `<div class="product-thumb is-empty" aria-hidden="true">—</div>`;
        return `
          <tr data-row-search="${p.title} ${p.category.title} ${p.slug}">
            <td>
              <div class="product-cell">
                ${thumb}
                <strong>${p.title}</strong>
              </div>
            </td>
            <td>${p.category.title}</td>
            <td class="desc-cell">${p.description || "—"}</td>
            <td>${formatMoney(p.price)}</td>
            <td><span class="${stockClass}">${p.stock} шт.</span></td>
            <td><small>${p.slug}</small></td>
            <td>${p.isActive ? statusBadge("confirmed", { confirmed: "Активен" }) : statusBadge("cancelled", { cancelled: "Скрыт" })}</td>
            <td>
              <div class="table-actions">
                <button class="status-action" type="button" data-product-edit="${p.id}">Изменить</button>
                ${p.isActive
                  ? `<button class="status-action danger" type="button" data-product-delete="${p.id}">Скрыть</button>`
                  : `<button class="status-action" type="button" data-product-restore="${p.id}">Вернуть</button>`}
                <button class="status-action danger" type="button" data-product-hard-delete="${p.id}">Удалить</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }
  renderSortIcons("products", state.productsSort);
  renderTableFooter("#productsFooter", total, state.productsPage, state.productsPerPage, "products");
}

function orderSortAccessor(o, key) {
  switch (key) {
    case "id": return o.orderNumber || o.id;
    case "recipient": return o.recipientName;
    case "totalPrice": return Number(o.totalPrice) || 0;
    case "paymentStatus": return o.paymentStatus;
    case "orderStatus": return o.orderStatus;
    case "createdAt": return o.createdAt ? new Date(o.createdAt).getTime() : 0;
    default: return o.id;
  }
}

function renderOrders() {
  const sorted = sortRows(state.orders, state.ordersSort.key, state.ordersSort.dir, orderSortAccessor);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / state.ordersPerPage));
  if (state.ordersPage > totalPages) state.ordersPage = totalPages;
  const page = pageSlice(sorted, state.ordersPage, state.ordersPerPage);

  const tbody = document.querySelector("#ordersTable");
  if (total === 0) {
    tbody.innerHTML = `<tr><td class="empty-row" colspan="8">Заказов пока нет</td></tr>`;
  } else {
    tbody.innerHTML = page
      .map((o) => {
        const options = Object.entries(orderStatuses)
          .map(
            ([value, label]) =>
              `<option value="${value}" ${o.orderStatus === value ? "selected" : ""}>${label}</option>`,
          )
          .join("");
        return `
          <tr data-row-search="${o.orderNumber || ""} ${o.recipientName || ""} ${o.recipientPhone || ""}">
            <td><strong>${o.orderNumber || "—"}</strong></td>
            <td>${formatDateTime(o.createdAt)}</td>
            <td>${o.recipientName || "—"}</td>
            <td>${deliveryMethods[o.deliveryMethod] || "—"}</td>
            <td>${formatMoney(o.totalPrice)}</td>
            <td>${statusBadge(o.paymentStatus, paymentStatuses)}<small class="cell-sub">${paymentMethods[o.paymentMethod] || ""}</small></td>
            <td>${statusBadge(o.orderStatus, orderStatuses)}</td>
            <td>
              <select class="status-select status-${o.orderStatus}" data-order-status="${o.id}" aria-label="Изменить статус заказа">${options}</select>
            </td>
          </tr>
        `;
      })
      .join("");
  }
  renderSortIcons("orders", state.ordersSort);
  renderTableFooter("#ordersFooter", total, state.ordersPage, state.ordersPerPage, "orders");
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
        <td>
          <div class="table-actions">
            <button class="status-action" type="button" data-user-edit="${u.id}">Изменить</button>
            <button class="status-action danger" type="button" data-user-delete="${u.id}">Удалить</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");

}

function renderRecommendations() {
  const container = document.querySelector("#recommendationsList");
  if (state.recommendations.length === 0) {
    container.innerHTML = "<p style='padding:1rem;color:var(--text-2)'>Пока нет рекомендаций</p>";
    return;
  }
  const usersById = new Map(state.users.map((u) => [u.id, u]));
  container.innerHTML = state.recommendations
    .map((rec) => {
      const patientName = rec.patientName || "Без пациента";
      const patientPhone = rec.patientPhone ? ` · ${rec.patientPhone}` : "";
      const patientTag = rec.patientId ? "" : " · гостевой";
      const doctor = usersById.get(rec.doctorId);
      const preview = rec.text.length > 120 ? rec.text.slice(0, 120) + "…" : rec.text;
      const created = rec.createdAt ? new Date(rec.createdAt).toLocaleDateString("ru-RU") : "—";
      return `
        <article class="recommendation-item">
          <strong>${patientName}${patientPhone}${patientTag}</strong>
          <small>врач: ${doctor ? doctor.fullName : "—"} · ${created}</small>
          <p>${preview}</p>
          <div class="table-actions">
            <button class="status-action" type="button" data-recommendation-edit="${rec.id}">Изменить</button>
            <button class="status-action danger" type="button" data-recommendation-delete="${rec.id}">Удалить</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function fillDialogSelects() {
  syncAppointmentSelects("service");
  const doctorOptions = state.users
    .filter((u) => u.role === "doctor")
    .map((u) => `<option value="${u.id}">${u.fullName} (${u.phone})</option>`)
    .join("");
  document.querySelector("#specialistUserId").innerHTML =
    `<option value="">Не привязан</option>` + doctorOptions;
  document.querySelector("#scheduleSpecialist").innerHTML = state.specialists
    .filter((s) => s.isActive)
    .map((s) => `<option value="${s.id}">${s.fullName}</option>`)
    .join("");
  document.querySelector("#serviceCategorySelect").innerHTML = state.serviceCategories
    .map((category) => `<option value="${category.id}">${category.title}</option>`)
    .join("");
  document.querySelector("#specialistSpecialization").innerHTML = state.serviceCategories
    .map((category) => `<option value="${category.title}">${category.title}</option>`)
    .join("");
  renderSpecialistServiceOptions(document.querySelector("#specialistSpecialization").value);
  document.querySelector("#productCategorySelect").innerHTML = state.productCategories
    .map((category) => `<option value="${category.id}">${category.title}</option>`)
    .join("");
  document.querySelector("#recommendationPatient").innerHTML =
    `<option value="">Гостевой пациент (из записи)</option>` +
    state.users
      .filter((u) => u.role === "patient")
      .map((u) => `<option value="${u.id}">${u.fullName} (${u.phone})</option>`)
      .join("");
  document.querySelector("#recommendationDoctor").innerHTML = state.users
    .filter((u) => u.role === "doctor")
    .map((u) => `<option value="${u.id}">${u.fullName} (${u.phone})</option>`)
    .join("");
  const appointmentOptions = state.appointments
    .map((a) => {
      const label = `${a.date} ${a.time} · ${a.patientName || "—"} → ${a.specialist?.fullName || "—"}`;
      return `<option value="${a.id}">${label}</option>`;
    })
    .join("");
  document.querySelector("#recommendationAppointment").innerHTML =
    `<option value="">Не привязана</option>` + appointmentOptions;
  document.querySelector("#recommendationProductIds").innerHTML = state.products
    .filter((p) => p.isActive)
    .map((p) => `<option value="${p.id}">${p.title}</option>`)
    .join("");
  document.querySelector("#orderUserId").innerHTML =
    `<option value="">Выберите покупателя</option>` +
    state.users
      .filter((u) => u.role === "patient")
      .map((u) => `<option value="${u.id}">${u.fullName} (${u.phone})</option>`)
      .join("");
}

function orderProductOptions() {
  return (
    `<option value="">Выберите товар</option>` +
    state.products
      .filter((p) => p.isActive)
      .map((p) => `<option value="${p.id}">${p.title} — ${formatMoney(p.price)}</option>`)
      .join("")
  );
}

function addOrderItemRow() {
  const container = document.querySelector("#orderItemsContainer");
  const row = document.createElement("div");
  row.className = "order-item-row";
  row.innerHTML = `
    <select class="order-item-product" required>${orderProductOptions()}</select>
    <input class="order-item-qty" type="number" min="1" step="1" value="1" required />
    <button class="status-action danger" type="button" data-order-item-remove>×</button>
  `;
  container.appendChild(row);
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function optionalText(value) {
  const trimmed = String(value || "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

function optionalNumber(value) {
  return value === "" || value == null ? null : Number(value);
}

function setSelectedOptions(select, values) {
  const selected = new Set(values || []);
  Array.from(select.options).forEach((option) => {
    option.selected = selected.has(option.value);
  });
}

function renderSelectOptions(select, items, selectedValue, getLabel, emptyLabel) {
  if (items.length === 0) {
    select.innerHTML = `<option value="" disabled>${emptyLabel}</option>`;
    return "";
  }

  select.innerHTML = items.map((item) => `<option value="${item.id}">${getLabel(item)}</option>`).join("");
  if (selectedValue && items.some((item) => item.id === selectedValue)) {
    select.value = selectedValue;
  }
  return select.value;
}

function activeAppointmentServices(specialistId = "") {
  const services = state.services.filter((service) => service.isActive);
  if (!specialistId) return services;
  const specialist = state.specialists.find((item) => item.id === specialistId);
  if (!specialist) return services;
  return services.filter((service) => (specialist.serviceIds || []).includes(service.id));
}

function activeAppointmentSpecialists(serviceId = "") {
  const specialists = state.specialists.filter((specialist) => specialist.isActive);
  if (!serviceId) return specialists;
  return specialists.filter((specialist) => (specialist.serviceIds || []).includes(serviceId));
}

function syncAppointmentSelects(changedField = "service") {
  const serviceSelect = document.querySelector("#appointmentService");
  const specialistSelect = document.querySelector("#appointmentSpecialist");
  const currentServiceId = serviceSelect.value;
  const currentSpecialistId = specialistSelect.value;

  if (changedField === "specialist") {
    const specialistId = renderSelectOptions(
      specialistSelect,
      activeAppointmentSpecialists(),
      currentSpecialistId,
      (specialist) => specialist.fullName,
      "Нет активных специалистов"
    );
    renderSelectOptions(
      serviceSelect,
      activeAppointmentServices(specialistId),
      currentServiceId,
      (service) => service.title,
      "Нет услуг для выбранного специалиста"
    );
    return;
  }

  const serviceId = renderSelectOptions(
    serviceSelect,
    activeAppointmentServices(),
    currentServiceId,
    (service) => service.title,
    "Нет активных услуг"
  );
  renderSelectOptions(
    specialistSelect,
    activeAppointmentSpecialists(serviceId),
    currentSpecialistId,
    (specialist) => specialist.fullName,
    "Нет специалистов для выбранной услуги"
  );
}

function renderSpecialistServiceOptions(specialization, selectedServiceIds = []) {
  const select = document.querySelector("#specialistServiceIds");
  const selected = new Set(selectedServiceIds || []);
  const services = state.services.filter(
    (service) =>
      service.isActive &&
      (service.category?.title === specialization || selected.has(service.id))
  );

  select.innerHTML =
    services.length > 0
      ? services
          .map((service) => `<option value="${service.id}">${service.title}</option>`)
          .join("")
      : `<option value="" disabled>Нет услуг для выбранной специализации</option>`;

  setSelectedOptions(select, selectedServiceIds);
}

function fillSpecialistForm(specialist = null) {
  const form = document.querySelector("#specialistForm");
  form.reset();
  form.elements.id.value = specialist?.id || "";
  form.elements.fullName.value = specialist?.fullName || "";
  form.elements.position.value = specialist?.position || "";
  form.elements.specialization.value = specialist?.specialization || "";
  form.elements.experienceYears.value = specialist?.experienceYears ?? "";
  form.elements.userId.value = specialist?.userId || "";
  form.elements.isActive.checked = specialist?.isActive ?? true;
  renderSpecialistServiceOptions(form.elements.specialization.value, specialist?.serviceIds || []);
  document.querySelector("#specialistDialogTitle").textContent = specialist ? "Редактировать врача" : "Добавить врача";
}

function getSpecialistPayload(form) {
  return {
    userId: optionalText(form.elements.userId.value),
    fullName: form.elements.fullName.value.trim(),
    position: form.elements.position.value.trim(),
    specialization: form.elements.specialization.value.trim(),
    experienceYears: optionalNumber(form.elements.experienceYears.value),
    serviceIds: Array.from(document.querySelector("#specialistServiceIds").selectedOptions).map((o) => o.value),
    isActive: form.elements.isActive.checked,
  };
}

function fillServiceForm(service = null) {
  const form = document.querySelector("#serviceForm");
  form.reset();
  form.elements.id.value = service?.id || "";
  form.elements.title.value = service?.title || "";
  form.elements.slug.value = service?.slug || "";
  form.elements.slug.dataset.userEdited = service ? "true" : "";
  form.elements.categoryId.value = service?.category?.id || state.serviceCategories[0]?.id || "";
  form.elements.price.value = service?.price ?? "";
  form.elements.durationMinutes.value = service?.durationMinutes ?? "";
  form.elements.imageUrl.value = service?.imageUrl || "";
  form.elements.description.value = service?.description || "";
  form.elements.contraindications.value = service?.contraindications || "";
  form.elements.isActive.checked = service?.isActive ?? true;
  document.querySelector("#serviceDialogTitle").textContent = service ? "Редактировать услугу" : "Добавить услугу";
}

function getServicePayload(form) {
  return {
    categoryId: form.elements.categoryId.value,
    title: form.elements.title.value.trim(),
    slug: form.elements.slug.value.trim(),
    description: form.elements.description.value.trim(),
    price: Number(form.elements.price.value),
    durationMinutes: optionalNumber(form.elements.durationMinutes.value),
    imageUrl: optionalText(form.elements.imageUrl.value),
    contraindications: optionalText(form.elements.contraindications.value),
    isActive: form.elements.isActive.checked,
  };
}

function fillProductForm(product = null) {
  const form = document.querySelector("#productForm");
  form.reset();
  form.elements.id.value = product?.id || "";
  form.elements.title.value = product?.title || "";
  form.elements.slug.value = product?.slug || "";
  form.elements.slug.dataset.userEdited = product ? "true" : "";
  form.elements.categoryId.value = product?.category?.id || state.productCategories[0]?.id || "";
  form.elements.price.value = product?.price ?? "";
  form.elements.stock.value = product?.stock ?? "";
  form.elements.imageUrl.value = product?.imageUrl || "";
  form.elements.description.value = product?.description || "";
  form.elements.isActive.checked = product?.isActive ?? true;
  document.querySelector("#productDialogTitle").textContent = product ? "Редактировать товар" : "Добавить товар";
}

function getProductPayload(form) {
  return {
    categoryId: form.elements.categoryId.value,
    title: form.elements.title.value.trim(),
    slug: form.elements.slug.value.trim(),
    description: form.elements.description.value.trim(),
    price: Number(form.elements.price.value),
    imageUrl: optionalText(form.elements.imageUrl.value),
    stock: Number(form.elements.stock.value),
    isActive: form.elements.isActive.checked,
  };
}

function fillScheduleForm(schedule = null) {
  const form = document.querySelector("#scheduleForm");
  form.reset();
  form.elements.id.value = schedule?.id || "";
  form.elements.specialistId.value = schedule?.specialist?.id || state.specialists[0]?.id || "";
  form.elements.date.value = schedule?.date || "";
  form.elements.startTime.value = schedule?.startTime || "";
  form.elements.endTime.value = schedule?.endTime || "";
  form.elements.isAvailable.checked = schedule?.isAvailable ?? true;
  document.querySelector("#scheduleDialogTitle").textContent = schedule ? "Редактировать окно записи" : "Добавить окно записи";
}

function getSchedulePayload(form) {
  return {
    specialistId: form.elements.specialistId.value,
    date: form.elements.date.value,
    startTime: form.elements.startTime.value,
    endTime: form.elements.endTime.value,
    isAvailable: form.elements.isAvailable.checked,
  };
}

function fillUserForm(user = null) {
  const form = document.querySelector("#userForm");
  const passwordField = document.querySelector("#userPasswordField");
  const passwordLabel = document.querySelector("#userPasswordLabel");
  form.reset();
  form.elements.id.value = user?.id || "";
  form.elements.fullName.value = user?.fullName || "";
  form.elements.phone.value = user?.phone || "";
  form.elements.email.value = user?.email || "";
  form.elements.role.value = user?.role || "patient";
  form.elements.password.value = "";
  form.elements.password.required = !user;
  passwordField.style.display = "";
  passwordLabel.textContent = user ? "Новый пароль" : "Пароль";
  form.elements.password.placeholder = user ? "Оставьте пустым, чтобы не менять" : "Минимум 8 символов";
  document.querySelector("#userDialogTitle").textContent = user ? "Редактировать пользователя" : "Добавить пользователя";
}

function getUserPayload(form, isEdit) {
  const payload = {
    fullName: form.elements.fullName.value.trim(),
    phone: form.elements.phone.value.trim(),
    email: optionalText(form.elements.email.value),
    role: form.elements.role.value,
  };
  if (!isEdit) {
    payload.password = form.elements.password.value;
  } else if (optionalText(form.elements.password.value)) {
    payload.password = form.elements.password.value;
  }
  return payload;
}

function fillRecommendationForm(rec = null) {
  const form = document.querySelector("#recommendationForm");
  form.reset();
  form.elements.id.value = rec?.id || "";
  form.elements.patientId.value = rec?.patientId || "";
  form.elements.doctorId.value = rec?.doctorId || state.users.find((u) => u.role === "doctor")?.id || "";
  form.elements.appointmentId.value = rec?.appointmentId || "";
  form.elements.text.value = rec?.text || "";
  setSelectedOptions(document.querySelector("#recommendationProductIds"), rec?.productIds || []);
  document.querySelector("#recommendationDialogTitle").textContent =
    rec ? "Редактировать рекомендацию" : "Добавить рекомендацию";
}

function getRecommendationPayload(form, isEdit) {
  const payload = {
    patientId: optionalText(form.elements.patientId.value),
    appointmentId: optionalText(form.elements.appointmentId.value),
    text: form.elements.text.value.trim(),
    productIds: Array.from(document.querySelector("#recommendationProductIds").selectedOptions).map((o) => o.value),
  };
  if (!isEdit) {
    payload.doctorId = form.elements.doctorId.value;
  } else if (form.elements.doctorId.value) {
    payload.doctorId = form.elements.doctorId.value;
  }
  return payload;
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
  renderRecommendations();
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

  // Sortable headers (товары + заказы) и пагинация
  document.addEventListener("click", (e) => {
    const sortHeader = e.target.closest("[data-sort-products], [data-sort-orders]");
    if (sortHeader) {
      const isProducts = "sortProducts" in sortHeader.dataset;
      const key = sortHeader.dataset[isProducts ? "sortProducts" : "sortOrders"];
      const sortState = isProducts ? state.productsSort : state.ordersSort;
      if (sortState.key === key) {
        sortState.dir = sortState.dir === "asc" ? "desc" : "asc";
      } else {
        sortState.key = key;
        sortState.dir = "asc";
      }
      (isProducts ? renderProducts : renderOrders)();
      return;
    }

    const pagBtn = e.target.closest("[data-pagination]");
    if (pagBtn) {
      const scope = pagBtn.dataset.pagination;
      const pageKey = scope === "products" ? "productsPage" : "ordersPage";
      const sizeKey = scope === "products" ? "productsPerPage" : "ordersPerPage";
      const total = scope === "products" ? state.products.length : state.orders.length;
      const totalPages = Math.max(1, Math.ceil(total / state[sizeKey]));
      if (pagBtn.dataset.paginationDir === "prev" && state[pageKey] > 1) state[pageKey] -= 1;
      if (pagBtn.dataset.paginationDir === "next" && state[pageKey] < totalPages) state[pageKey] += 1;
      (scope === "products" ? renderProducts : renderOrders)();
    }
  });

  document.addEventListener("change", (e) => {
    const sizeSel = e.target.closest("[data-pagination-size]");
    if (!sizeSel) return;
    const scope = sizeSel.dataset.paginationSize;
    const perPage = Number(sizeSel.value) || 10;
    if (scope === "products") {
      state.productsPerPage = perPage;
      state.productsPage = 1;
      renderProducts();
    } else if (scope === "orders") {
      state.ordersPerPage = perPage;
      state.ordersPage = 1;
      renderOrders();
    }
  });

  document.addEventListener("change", async (e) => {
    const statusSelect = e.target.closest("[data-order-status]");
    if (!statusSelect) return;
    const orderId = statusSelect.dataset.orderStatus;
    const newStatus = statusSelect.value;
    statusSelect.disabled = true;
    try {
      await apiFetch(`/admin/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ orderStatus: newStatus }),
      });
      await loadAll();
      renderAll();
      showToast("Статус заказа обновлён");
    } catch (err) {
      statusSelect.disabled = false;
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.addEventListener("click", async (e) => {
    const serviceCategoryItem = e.target.closest("[data-service-category]");
    if (serviceCategoryItem) {
      const clickedId = serviceCategoryItem.dataset.serviceCategory;
      selectedServiceCategoryId = selectedServiceCategoryId === clickedId ? null : clickedId;
      renderServices();
      return;
    }

    const orderItemRemove = e.target.closest("[data-order-item-remove]");
    if (orderItemRemove) {
      const container = document.querySelector("#orderItemsContainer");
      if (container.querySelectorAll(".order-item-row").length > 1) {
        orderItemRemove.closest(".order-item-row").remove();
      } else {
        showToast("В заказе должна быть хотя бы одна позиция");
      }
      return;
    }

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


    const specialistEditButton = e.target.closest("[data-specialist-edit]");
    if (specialistEditButton) {
      const specialist = state.specialists.find((item) => item.id === specialistEditButton.dataset.specialistEdit);
      if (specialist) {
        fillSpecialistForm(specialist);
        document.querySelector("#specialistDialog").showModal();
      }
      return;
    }

    const specialistDeleteButton = e.target.closest("[data-specialist-delete]");
    if (specialistDeleteButton) {
      if (!window.confirm("Скрыть этого специалиста из каталога?")) return;
      try {
        await apiFetch(`/admin/specialists/${specialistDeleteButton.dataset.specialistDelete}`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Специалист скрыт");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const specialistRestoreButton = e.target.closest("[data-specialist-restore]");
    if (specialistRestoreButton) {
      try {
        await apiFetch(`/admin/specialists/${specialistRestoreButton.dataset.specialistRestore}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: true }),
        });
        await loadAll();
        renderAll();
        showToast("Специалист возвращён в каталог");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const specialistHardDeleteButton = e.target.closest("[data-specialist-hard-delete]");
    if (specialistHardDeleteButton) {
      if (!window.confirm("Полностью удалить этого специалиста из базы? Действие необратимо.")) return;
      try {
        await apiFetch(`/admin/specialists/${specialistHardDeleteButton.dataset.specialistHardDelete}/hard`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Специалист удалён");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const scheduleEditButton = e.target.closest("[data-schedule-edit]");
    if (scheduleEditButton) {
      const schedule = state.schedule.find((item) => item.id === scheduleEditButton.dataset.scheduleEdit);
      if (schedule) {
        fillScheduleForm(schedule);
        document.querySelector("#scheduleDialog").showModal();
      }
      return;
    }

    const scheduleDeleteButton = e.target.closest("[data-schedule-delete]");
    if (scheduleDeleteButton) {
      if (!window.confirm("Скрыть это окно записи?")) return;
      try {
        await apiFetch(`/admin/doctor-schedule/${scheduleDeleteButton.dataset.scheduleDelete}`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Окно записи скрыто");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const scheduleRestoreButton = e.target.closest("[data-schedule-restore]");
    if (scheduleRestoreButton) {
      try {
        await apiFetch(`/admin/doctor-schedule/${scheduleRestoreButton.dataset.scheduleRestore}`, {
          method: "PATCH",
          body: JSON.stringify({ isAvailable: true }),
        });
        await loadAll();
        renderAll();
        showToast("Окно записи возвращено");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const userEditButton = e.target.closest("[data-user-edit]");
    if (userEditButton) {
      const user = state.users.find((item) => item.id === userEditButton.dataset.userEdit);
      if (user) {
        fillUserForm(user);
        document.querySelector("#userDialog").showModal();
      }
      return;
    }

    const userDeleteButton = e.target.closest("[data-user-delete]");
    if (userDeleteButton) {
      if (!window.confirm("Удалить этого пользователя?")) return;
      try {
        await apiFetch(`/admin/users/${userDeleteButton.dataset.userDelete}`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Пользователь удалён");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const serviceEditButton = e.target.closest("[data-service-edit]");
    if (serviceEditButton) {
      const service = state.services.find((item) => item.id === serviceEditButton.dataset.serviceEdit);
      if (service) {
        fillServiceForm(service);
        document.querySelector("#serviceDialog").showModal();
      }
      return;
    }

    const serviceDeleteButton = e.target.closest("[data-service-delete]");
    if (serviceDeleteButton) {
      if (!window.confirm("Скрыть эту услугу из каталога?")) return;
      try {
        await apiFetch(`/admin/services/${serviceDeleteButton.dataset.serviceDelete}`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Услуга скрыта");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const serviceRestoreButton = e.target.closest("[data-service-restore]");
    if (serviceRestoreButton) {
      try {
        await apiFetch(`/admin/services/${serviceRestoreButton.dataset.serviceRestore}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: true }),
        });
        await loadAll();
        renderAll();
        showToast("Услуга возвращена в каталог");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const serviceHardDeleteButton = e.target.closest("[data-service-hard-delete]");
    if (serviceHardDeleteButton) {
      if (!window.confirm("Полностью удалить эту услугу из базы? Действие необратимо.")) return;
      try {
        await apiFetch(`/admin/services/${serviceHardDeleteButton.dataset.serviceHardDelete}/hard`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Услуга удалена");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const productEditButton = e.target.closest("[data-product-edit]");
    if (productEditButton) {
      const product = state.products.find((item) => item.id === productEditButton.dataset.productEdit);
      if (product) {
        fillProductForm(product);
        document.querySelector("#productDialog").showModal();
      }
      return;
    }

    const productDeleteButton = e.target.closest("[data-product-delete]");
    if (productDeleteButton) {
      if (!window.confirm("Скрыть этот товар из каталога?")) return;
      try {
        await apiFetch(`/admin/products/${productDeleteButton.dataset.productDelete}`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Товар скрыт");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const productRestoreButton = e.target.closest("[data-product-restore]");
    if (productRestoreButton) {
      try {
        await apiFetch(`/admin/products/${productRestoreButton.dataset.productRestore}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: true }),
        });
        await loadAll();
        renderAll();
        showToast("Товар возвращён в каталог");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const productHardDeleteButton = e.target.closest("[data-product-hard-delete]");
    if (productHardDeleteButton) {
      if (!window.confirm("Полностью удалить этот товар из базы? Действие необратимо.")) return;
      try {
        await apiFetch(`/admin/products/${productHardDeleteButton.dataset.productHardDelete}/hard`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Товар удалён");
      } catch (err) {
        showToast(`Ошибка: ${err.message}`);
      }
      return;
    }

    const recommendationEditButton = e.target.closest("[data-recommendation-edit]");
    if (recommendationEditButton) {
      const rec = state.recommendations.find((item) => item.id === recommendationEditButton.dataset.recommendationEdit);
      if (rec) {
        fillRecommendationForm(rec);
        document.querySelector("#recommendationDialog").showModal();
      }
      return;
    }

    const recommendationDeleteButton = e.target.closest("[data-recommendation-delete]");
    if (recommendationDeleteButton) {
      if (!window.confirm("Удалить эту рекомендацию?")) return;
      try {
        await apiFetch(`/admin/recommendations/${recommendationDeleteButton.dataset.recommendationDelete}`, { method: "DELETE" });
        await loadAll();
        renderAll();
        showToast("Рекомендация удалена");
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
  document.querySelector("#openAppointmentDialog").addEventListener("click", () => {
    syncAppointmentSelects("service");
    dialog.showModal();
  });
  document.querySelector("#appointmentService").addEventListener("change", () => {
    syncAppointmentSelects("service");
  });
  document.querySelector("#appointmentSpecialist").addEventListener("change", () => {
    syncAppointmentSelects("specialist");
  });

  const specialistDialog = document.querySelector("#specialistDialog");
  document.querySelector("#openSpecialistDialog").addEventListener("click", () => {
    fillSpecialistForm();
    specialistDialog.showModal();
  });
  document.querySelector("#specialistSpecialization").addEventListener("change", (e) => {
    renderSpecialistServiceOptions(e.target.value);
  });

  const scheduleDialog = document.querySelector("#scheduleDialog");
  document.querySelector("#openScheduleDialog").addEventListener("click", () => {
    if (state.specialists.length === 0) {
      showToast("Сначала нужен специалист");
      return;
    }
    fillScheduleForm();
    scheduleDialog.showModal();
  });

  const userDialog = document.querySelector("#userDialog");
  document.querySelector("#openUserDialog").addEventListener("click", () => {
    fillUserForm();
    userDialog.showModal();
  });

  const serviceCategoryDialog = document.querySelector("#serviceCategoryDialog");
  document.querySelector("#openServiceCategoryDialog").addEventListener("click", () => {
    const form = document.querySelector("#serviceCategoryForm");
    form.reset();
    form.elements.slug.dataset.userEdited = "";
    serviceCategoryDialog.showModal();
  });

  const productCategoryDialog = document.querySelector("#productCategoryDialog");
  document.querySelector("#openProductCategoryDialog").addEventListener("click", () => {
    const form = document.querySelector("#productCategoryForm");
    form.reset();
    form.elements.slug.dataset.userEdited = "";
    productCategoryDialog.showModal();
  });

  wireAutoSlug("#serviceCategoryForm");
  wireAutoSlug("#productCategoryForm");
  wireAutoSlug("#serviceForm");
  wireAutoSlug("#productForm");

  const serviceDialog = document.querySelector("#serviceDialog");
  document.querySelector("#openServiceDialog").addEventListener("click", () => {
    if (state.serviceCategories.length === 0) {
      showToast("Сначала нужны категории услуг");
      return;
    }
    fillServiceForm();
    serviceDialog.showModal();
  });

  const productDialog = document.querySelector("#productDialog");
  document.querySelector("#openProductDialog").addEventListener("click", () => {
    if (state.productCategories.length === 0) {
      showToast("Сначала нужны категории товаров");
      return;
    }
    fillProductForm();
    productDialog.showModal();
  });

  const orderDialog = document.querySelector("#orderDialog");
  document.querySelector("#openOrderDialog").addEventListener("click", () => {
    const hasPatient = state.users.some((u) => u.role === "patient");
    if (!hasPatient) {
      showToast("Нет ни одного покупателя (пациента)");
      return;
    }
    if (state.products.filter((p) => p.isActive).length === 0) {
      showToast("Сначала нужен хотя бы один активный товар");
      return;
    }
    const form = document.querySelector("#orderForm");
    form.reset();
    document.querySelector("#orderItemsContainer").innerHTML = "";
    addOrderItemRow();
    orderDialog.showModal();
  });
  document.querySelector("#orderAddItem").addEventListener("click", addOrderItemRow);
  document.querySelector("#orderUserId").addEventListener("change", (e) => {
    const user = state.users.find((u) => u.id === e.target.value);
    if (!user) return;
    const form = document.querySelector("#orderForm");
    if (!form.elements.recipientName.value) form.elements.recipientName.value = user.fullName;
    if (!form.elements.recipientPhone.value) form.elements.recipientPhone.value = user.phone;
  });

  const recommendationDialog = document.querySelector("#recommendationDialog");
  document.querySelector("#openRecommendationDialog").addEventListener("click", () => {
    const hasDoctor = state.users.some((u) => u.role === "doctor");
    if (!hasDoctor) {
      showToast("Нужен хотя бы один врач");
      return;
    }
    fillRecommendationForm();
    recommendationDialog.showModal();
  });

  document.querySelector("#specialistForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const specialistId = form.elements.id.value;
    try {
      await apiFetch(specialistId ? `/admin/specialists/${specialistId}` : "/admin/specialists", {
        method: specialistId ? "PATCH" : "POST",
        body: JSON.stringify(getSpecialistPayload(form)),
      });
      specialistDialog.close();
      await loadAll();
      switchPanel("specialists");
      renderAll();
      showToast(specialistId ? "Врач обновлён" : "Врач успешно добавлен");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#scheduleForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const scheduleId = form.elements.id.value;
    try {
      await apiFetch(scheduleId ? `/admin/doctor-schedule/${scheduleId}` : "/admin/doctor-schedule", {
        method: scheduleId ? "PATCH" : "POST",
        body: JSON.stringify(getSchedulePayload(form)),
      });
      scheduleDialog.close();
      await loadAll();
      switchPanel("specialists");
      renderAll();
      showToast(scheduleId ? "Окно записи обновлено" : "Окно записи добавлено");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#userForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const userId = form.elements.id.value;
    try {
      await apiFetch(userId ? `/admin/users/${userId}` : "/admin/users", {
        method: userId ? "PATCH" : "POST",
        body: JSON.stringify(getUserPayload(form, Boolean(userId))),
      });
      userDialog.close();
      await loadAll();
      switchPanel("users");
      renderAll();
      showToast(userId ? "Пользователь обновлён" : "Пользователь добавлен");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#serviceForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const serviceId = form.elements.id.value;
    try {
      await apiFetch(serviceId ? `/admin/services/${serviceId}` : "/admin/services", {
        method: serviceId ? "PATCH" : "POST",
        body: JSON.stringify(getServicePayload(form)),
      });
      serviceDialog.close();
      await loadAll();
      switchPanel("services");
      renderAll();
      showToast(serviceId ? "Услуга обновлена" : "Услуга добавлена");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#serviceCategoryForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await apiFetch("/admin/service-categories", {
        method: "POST",
        body: JSON.stringify({
          title: form.elements.title.value.trim(),
          slug: form.elements.slug.value.trim(),
          description: optionalText(form.elements.description.value),
          imageUrl: optionalText(form.elements.imageUrl.value),
        }),
      });
      serviceCategoryDialog.close();
      await loadAll();
      switchPanel("services");
      renderAll();
      showToast("Категория добавлена");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#productCategoryForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await apiFetch("/admin/product-categories", {
        method: "POST",
        body: JSON.stringify({
          title: form.elements.title.value.trim(),
          slug: form.elements.slug.value.trim(),
        }),
      });
      productCategoryDialog.close();
      await loadAll();
      switchPanel("store");
      renderAll();
      showToast("Категория товаров добавлена");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#productForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const productId = form.elements.id.value;
    try {
      await apiFetch(productId ? `/admin/products/${productId}` : "/admin/products", {
        method: productId ? "PATCH" : "POST",
        body: JSON.stringify(getProductPayload(form)),
      });
      productDialog.close();
      await loadAll();
      switchPanel("store");
      renderAll();
      showToast(productId ? "Товар обновлён" : "Товар добавлен");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#orderForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const items = [...document.querySelectorAll("#orderItemsContainer .order-item-row")]
      .map((row) => ({
        productId: row.querySelector(".order-item-product").value,
        quantity: Number(row.querySelector(".order-item-qty").value),
      }))
      .filter((item) => item.productId && item.quantity >= 1);
    if (items.length === 0) {
      showToast("Добавьте хотя бы один товар");
      return;
    }
    const payload = {
      userId: form.elements.userId.value,
      items,
      paymentMethod: form.elements.paymentMethod.value,
      deliveryMethod: form.elements.deliveryMethod.value,
      deliveryAddress: form.elements.deliveryAddress.value.trim(),
      recipientName: form.elements.recipientName.value.trim(),
      recipientPhone: form.elements.recipientPhone.value.trim(),
      comment: optionalText(form.elements.comment.value),
    };
    try {
      await apiFetch("/admin/orders", { method: "POST", body: JSON.stringify(payload) });
      orderDialog.close();
      await loadAll();
      switchPanel("orders");
      renderAll();
      showToast("Заказ создан");
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.querySelector("#recommendationForm").addEventListener("submit", async (e) => {
    if (e.submitter?.value === "cancel") return;
    e.preventDefault();
    const form = e.currentTarget;
    const recId = form.elements.id.value;
    try {
      await apiFetch(recId ? `/admin/recommendations/${recId}` : "/admin/recommendations", {
        method: recId ? "PATCH" : "POST",
        body: JSON.stringify(getRecommendationPayload(form, Boolean(recId))),
      });
      recommendationDialog.close();
      await loadAll();
      switchPanel("users");
      renderAll();
      showToast(recId ? "Рекомендация обновлена" : "Рекомендация создана");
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

function applyAdminConfig() {
  document.title = ADMIN_CONFIG.documentTitle;
  document.documentElement.lang = ADMIN_CONFIG.locale.split("-")[0] || "ru";
  document.querySelectorAll("[data-admin-brand]").forEach((element) => {
    element.textContent = ADMIN_CONFIG.brandName;
  });
  document.querySelectorAll("[data-admin-panel-name]").forEach((element) => {
    element.textContent = ADMIN_CONFIG.panelName;
  });
  document.querySelectorAll("[data-admin-home-link]").forEach((element) => {
    element.href = ADMIN_CONFIG.homeUrl;
  });
  document.querySelectorAll("[data-admin-phone-placeholder]").forEach((element) => {
    element.placeholder = ADMIN_CONFIG.phonePlaceholder;
  });
}

applyAdminConfig();
bindLoginForm();
