/* ==========================================================================
   CampusOS Dedicated Workspace Dashboard Controller (MongoDB Backed)
   ========================================================================== */

let wsToken = localStorage.getItem('campusos_token') || '';
let wsData = null;
let activeSection = 'overview';
let cafeCart = {};
let selectedTableId = null;
let cafeCategory = 'All';
let selectedBusCode = '1a';
let busSearchQuery = '';
let wsChatHistory = [
  {
    sender: 'ai',
    text: 'Welcome to your CampusOS Workspace Assistant. Ask about exams, attendance, courses, labs, or campus events.',
    meta: 'CampusOS AI'
  }
];

document.addEventListener('DOMContentLoaded', () => {
  initAuthGate();
  initNotificationDrawer();
  loadWorkspace();
});

function getAuthHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${wsToken}`
  };
}

function showToast(message) {
  const toast = document.getElementById('ws-toast');
  const text = document.getElementById('ws-toast-text');
  if (!toast || !text) return;
  text.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* --------------------------------------------------------------------------
   Auth Gate & Bootstrap
   -------------------------------------------------------------------------- */
function initAuthGate() {
  const gate = document.getElementById('ws-auth-gate');
  const form = document.getElementById('ws-login-form');
  const errEl = document.getElementById('ws-login-error');
  let selectedRole = 'student';

  gate.querySelectorAll('[data-ws-role]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedRole = btn.dataset.wsRole;
      gate.querySelectorAll('[data-ws-role]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  document.getElementById('ws-demo-student').addEventListener('click', () => {
    selectedRole = 'student';
    gate.querySelectorAll('[data-ws-role]').forEach(b => b.classList.toggle('is-active', b.dataset.wsRole === 'student'));
    document.getElementById('ws-email').value = 'Dhanyathasm@gmail.com';
    document.getElementById('ws-password').value = 'student123';
  });

  document.getElementById('ws-demo-staff').addEventListener('click', () => {
    selectedRole = 'staff';
    gate.querySelectorAll('[data-ws-role]').forEach(b => b.classList.toggle('is-active', b.dataset.wsRole === 'staff'));
    document.getElementById('ws-email').value = 'Tanushree@gmu.ac.in';
    document.getElementById('ws-password').value = 'staff123';
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    errEl.style.display = 'none';
    const email = document.getElementById('ws-email').value.trim();
    const password = document.getElementById('ws-password').value;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: selectedRole })
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || 'Login failed.';
        errEl.style.display = 'block';
        return;
      }
      wsToken = data.token;
      localStorage.setItem('campusos_token', wsToken);
      localStorage.setItem('campusos_user', JSON.stringify(data.user));
      await loadWorkspace();
    } catch {
      errEl.textContent = 'Cannot reach server. Ensure Node server is running.';
      errEl.style.display = 'block';
    }
  });

  document.getElementById('ws-logout-btn').addEventListener('click', async () => {
    if (wsToken) {
      await fetch('/api/auth/logout', { method: 'POST', headers: getAuthHeaders() }).catch(() => {});
    }
    localStorage.removeItem('campusos_token');
    localStorage.removeItem('campusos_user');
    wsToken = '';
    wsData = null;
    showAuthGate();
  });
}

function showAuthGate() {
  document.getElementById('ws-auth-gate').style.display = 'flex';
  document.getElementById('ws-shell').style.display = 'none';
}

async function loadWorkspace() {
  wsToken = localStorage.getItem('campusos_token') || '';
  if (!wsToken) {
    showAuthGate();
    return;
  }

  try {
    const res = await fetch('/api/workspace/bootstrap', {
      headers: { Authorization: `Bearer ${wsToken}` }
    });
    if (!res.ok) {
      localStorage.removeItem('campusos_token');
      showAuthGate();
      return;
    }
    wsData = await res.json();
    document.getElementById('ws-auth-gate').style.display = 'none';
    document.getElementById('ws-shell').style.display = 'block';

    const u = wsData.user;
    document.getElementById('ws-role-badge').textContent = u.role === 'staff' ? 'Staff Portal' : 'Student Portal';
    document.getElementById('ws-user-meta').textContent = `${u.name} • ${u.userId} • ${u.department}`;

    renderSidebar();
    renderNotifications();
    renderSection(activeSection);
  } catch {
    showAuthGate();
  }
}

/* --------------------------------------------------------------------------
   Notifications
   -------------------------------------------------------------------------- */
function initNotificationDrawer() {
  const toggle = document.getElementById('notif-toggle-btn');
  const drawer = document.getElementById('notif-drawer');
  const closeBtn = document.getElementById('close-notif-btn');
  const markAllBtn = document.getElementById('mark-all-read-btn');
  const staffForm = document.getElementById('staff-notif-form');

  const setOpen = open => {
    drawer.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  toggle.addEventListener('click', () => setOpen(!drawer.classList.contains('is-open')));
  closeBtn.addEventListener('click', () => setOpen(false));

  markAllBtn.addEventListener('click', async () => {
    await fetch('/api/notifications/read-all', { method: 'POST', headers: getAuthHeaders() });
    wsData.notifications.forEach(n => {
      if (!n.readBy.includes(wsData.user.userId)) n.readBy.push(wsData.user.userId);
    });
    renderNotifications();
    showToast('All notifications marked as read');
  });

  staffForm.addEventListener('submit', async e => {
    e.preventDefault();
    const title = document.getElementById('ntf-title').value.trim();
    const message = document.getElementById('ntf-message').value.trim();
    const audience = document.getElementById('ntf-audience').value;
    if (!title || !message) return;

    const res = await fetch('/api/notifications', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ title, message, audience })
    });
    const data = await res.json();
    if (res.ok) {
      wsData.notifications.unshift(data.notification);
      staffForm.reset();
      renderNotifications();
      showToast('Announcement sent to campus');
    }
  });
}

function renderNotifications() {
  if (!wsData) return;
  const userId = wsData.user.userId;
  const isStaff = wsData.user.role === 'staff';
  document.getElementById('staff-notif-form').style.display = isStaff ? 'flex' : 'none';

  const unread = wsData.notifications.filter(n => !(n.readBy || []).includes(userId));
  const badge = document.getElementById('notif-badge');
  badge.textContent = String(unread.length);
  badge.style.display = unread.length > 0 ? 'inline-flex' : 'none';

  const list = document.getElementById('notif-list');
  if (!wsData.notifications.length) {
    list.innerHTML = '<p class="caption-2 text-muted">No notifications yet.</p>';
    return;
  }

  list.innerHTML = wsData.notifications
    .map(n => {
      const isUnread = !(n.readBy || []).includes(userId);
      const timeStr = n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Just now';
      return `
        <article class="notif-item ${isUnread ? 'is-unread' : ''}">
          <div class="flex-between">
            <span class="title-4">${escapeHtml(n.title)}</span>
            <span class="pill caption-5 ${isUnread ? 'pill-info' : ''}">${escapeHtml(n.type || 'info')}</span>
          </div>
          <p class="body-6 text-secondary" style="margin-top: 4px;">${escapeHtml(n.message)}</p>
          <p class="caption-5 text-muted" style="margin-top: 6px;">${escapeHtml(timeStr)}</p>
        </article>
      `;
    })
    .join('');
}

/* --------------------------------------------------------------------------
   Role-Based Sidebar Navigation
   -------------------------------------------------------------------------- */
function getNavItems() {
  const isStaff = wsData.user.role === 'staff';
  const items = [
    { id: 'overview', label: 'Dashboard Overview', icon: 'ph-squares-four', group: 'CORE' }
  ];

  if (isStaff) {
    items.push(
      { id: 'student-overview', label: 'Student Overview', icon: 'ph-users-three', group: 'STAFF TOOLS' },
      { id: 'attendance', label: 'Attendance', icon: 'ph-calendar-check', group: 'STAFF TOOLS' },
      { id: 'student-reports', label: 'Student Reports', icon: 'ph-chart-bar', group: 'STAFF TOOLS' }
    );
  } else {
    items.push(
      { id: 'staff-overview', label: 'Staff Overview', icon: 'ph-chalkboard-teacher', group: 'STUDENT TOOLS' },
      { id: 'fees', label: 'Fees & Payments', icon: 'ph-credit-card', group: 'STUDENT TOOLS' }
    );
  }

  items.push(
    { id: 'academic', label: 'Academic Overview', icon: 'ph-graduation-cap', group: 'CAMPUS' },
    { id: 'exams', label: 'Examination System', icon: 'ph-exam', group: 'CAMPUS' },
    { id: 'events-ops', label: 'Events & Operations', icon: 'ph-buildings', group: 'CAMPUS' },
    { id: 'cafeteria', label: 'Cafeteria', icon: 'ph-fork-knife', group: 'SERVICES' },
    { id: 'bus-routes', label: 'Bus Routes', icon: 'ph-bus', group: 'SERVICES' },
    { id: 'ai-assistant', label: 'AI Assistant', icon: 'ph-robot', group: 'SERVICES' }
  );
  return items;
}

function renderSidebar() {
  const sidebar = document.getElementById('dash-sidebar');
  const items = getNavItems();
  let lastGroup = '';

  sidebar.innerHTML = items
    .map(item => {
      const groupHeading =
        item.group !== lastGroup
          ? `<div class="dash-nav-group-label caption-4">${escapeHtml(item.group)}</div>`
          : '';
      lastGroup = item.group;
      return `
        ${groupHeading}
        <button type="button" class="module-tab button-sm ${item.id === activeSection ? 'is-active' : ''}" data-section="${item.id}">
          <i class="ph ${item.icon}" aria-hidden="true"></i>
          <span>${escapeHtml(item.label)}</span>
        </button>
      `;
    })
    .join('');

  sidebar.querySelectorAll('[data-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSection = btn.dataset.section;
      sidebar.querySelectorAll('[data-section]').forEach(b => b.classList.toggle('is-active', b === btn));
      renderSection(activeSection);
    });
  });
}

function switchSection(sectionId) {
  activeSection = sectionId;
  renderSidebar();
  renderSection(sectionId);
}

function renderSection(sectionId) {
  const main = document.getElementById('dash-main');
  if (!main || !wsData) return;

  switch (sectionId) {
    case 'overview':
      renderDashboardOverview(main);
      break;
    case 'student-overview':
      renderStudentOverview(main);
      break;
    case 'attendance':
      renderAttendanceSection(main);
      break;
    case 'student-reports':
      renderStudentReportsSection(main);
      break;
    case 'staff-overview':
      renderStaffOverview(main);
      break;
    case 'fees':
      renderFeesSection(main);
      break;
    case 'academic':
      renderAcademicOverview(main);
      break;
    case 'exams':
      renderExaminationSystem(main);
      break;
    case 'events-ops':
      renderEventsAndOps(main);
      break;
    case 'cafeteria':
      renderCafeteriaSection(main);
      break;
    case 'bus-routes':
      renderBusRoutes(main);
      break;
    case 'ai-assistant':
      renderAIAssistant(main);
      break;
    default:
      renderDashboardOverview(main);
  }
}

/* --------------------------------------------------------------------------
   1. Dashboard Overview
   -------------------------------------------------------------------------- */
function renderDashboardOverview(main) {
  const isStaff = wsData.user.role === 'staff';
  const myProfile = wsData.students.find(s => s.id === wsData.user.userId) || wsData.students[0];
  const pendingFees = wsData.fees.filter(f => f.status === 'Pending');
  const pendingTotal = pendingFees.reduce((s, f) => s + f.amount, 0);
  const lowAttCount = wsData.students.filter(s => s.attendance < 75).length;

  const kpis = isStaff
    ? [
        { label: 'TOTAL STUDENTS', val: wsData.students.length, sub: `${lowAttCount} below 75% attendance` },
        { label: 'ACTIVE COURSES', val: wsData.courses.length, sub: 'Running this semester' },
        { label: 'UPCOMING EXAMS', val: wsData.exams.length, sub: 'Hall tickets active' },
        { label: 'CAMPUS EVENTS', val: wsData.events.length, sub: `${wsData.resources.filter(r => r.status === 'Available').length} facilities available` }
      ]
    : [
        { label: 'MY ATTENDANCE', val: `${myProfile ? myProfile.attendance : 85}%`, sub: (myProfile?.attendance || 85) >= 75 ? 'Exam eligible' : 'Below 75% threshold' },
        { label: 'CURRENT SCORE', val: `${myProfile ? myProfile.marks : 82}%`, sub: `${wsData.courses.length} enrolled courses` },
        { label: 'FEES DUE', val: `Rs. ${pendingTotal.toLocaleString()}`, sub: `${pendingFees.length} pending invoice(s)` },
        { label: 'UPCOMING EXAMS', val: wsData.exams.length, sub: 'Next: ' + (wsData.exams[0]?.date || 'TBA') }
      ];

  const cards = getNavItems().filter(i => i.id !== 'overview');

  main.innerHTML = `
    <div class="stack-400">
      <div class="flex-between">
        <div class="stack-100">
          <span class="caption-3 text-muted">${isStaff ? 'STAFF WORKSPACE' : 'STUDENT WORKSPACE'}</span>
          <h1 class="heading-4">Welcome back, ${escapeHtml(wsData.user.name)}</h1>
          <p class="body-6 text-secondary">Connected to MongoDB • All changes, bookings, and payments persist in real time.</p>
        </div>
        <button type="button" class="btn btn-primary button-sm" onclick="switchSection('cafeteria')">
          <i class="ph ph-fork-knife" aria-hidden="true"></i>
          <span>Book Cafeteria Table &amp; Meal</span>
        </button>
      </div>

      <div class="stat-grid-4">
        ${kpis
          .map(
            k => `
          <article class="card-compact stack-100">
            <span class="caption-4 text-muted">${escapeHtml(k.label)}</span>
            <p class="heading-5 font-mono">${escapeHtml(k.val)}</p>
            <p class="caption-2 text-secondary">${escapeHtml(k.sub)}</p>
          </article>
        `
          )
          .join('')}
      </div>

      <div class="stack-200">
        <h2 class="title-2">Quick Launch Modules</h2>
        <div class="grid-3">
          ${cards
            .map(
              c => `
            <article class="card-compact stack-100">
              <div class="flex-row">
                <i class="ph ${c.icon}" style="font-size: 20px;" aria-hidden="true"></i>
                <h3 class="title-3">${escapeHtml(c.label)}</h3>
              </div>
              <p class="caption-2 text-muted">${escapeHtml(c.group)}</p>
              <div>
                <button type="button" class="btn btn-secondary button-sm" onclick="switchSection('${c.id}')">Open</button>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------------------
   2. Student Overview (Staff Only)
   -------------------------------------------------------------------------- */
function renderStudentOverview(main) {
  let query = '';
  let dept = 'All';

  const draw = () => {
    const depts = ['All', ...new Set(wsData.students.map(s => s.department))];
    const filtered = wsData.students.filter(s => {
      const matchQ = s.name.toLowerCase().includes(query.toLowerCase()) || s.id.toLowerCase().includes(query.toLowerCase());
      const matchD = dept === 'All' || s.department === dept;
      return matchQ && matchD;
    });

    main.innerHTML = `
      <div class="stack-300">
        <div class="flex-between">
          <div class="stack-100">
            <h1 class="heading-5">Student Overview</h1>
            <p class="body-6 text-secondary">View, filter, and add student profiles stored in MongoDB.</p>
          </div>
          <span class="pill caption-4 pill-info">${filtered.length} Students</span>
        </div>

        <div class="flex-row">
          <input type="text" id="stu-search" class="input" style="max-width: 280px;" placeholder="Search by name or ID..." value="${escapeHtml(query)}">
          <select id="stu-dept" class="select" style="max-width: 220px;">
            ${depts.map(d => `<option value="${escapeHtml(d)}" ${d === dept ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Sem</th>
                <th>Attendance</th>
                <th>Marks</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  s => `
                <tr>
                  <td class="font-mono">${escapeHtml(s.id)}</td>
                  <td>${escapeHtml(s.name)}</td>
                  <td>${escapeHtml(s.department)}</td>
                  <td>${s.semester}</td>
                  <td class="font-mono">${s.attendance}%</td>
                  <td class="font-mono">${s.marks}%</td>
                  <td>
                    <span class="pill caption-5 ${s.attendance >= 75 && s.marks >= 65 ? 'pill-good' : 'pill-risk'}">
                      ${s.attendance >= 75 && s.marks >= 65 ? 'Good Standing' : 'Needs Review'}
                    </span>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <form id="add-student-form" class="card-compact stack-200">
          <h3 class="title-3">Add New Student Record</h3>
          <div class="grid-3">
            <input type="text" id="new-stu-id" class="input" placeholder="Student ID (e.g. CS2490)" required>
            <input type="text" id="new-stu-name" class="input" placeholder="Full Name" required>
            <input type="text" id="new-stu-dept" class="input" placeholder="Department" value="Computer Science" required>
            <input type="number" id="new-stu-sem" class="input" placeholder="Semester" value="5" min="1" max="8">
            <input type="number" id="new-stu-att" class="input" placeholder="Attendance %" value="88" min="0" max="100" step="0.1">
            <input type="number" id="new-stu-marks" class="input" placeholder="Marks %" value="82" min="0" max="100" step="0.1">
          </div>
          <div>
            <button type="submit" class="btn btn-primary button-sm">Save Student to MongoDB</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('stu-search').addEventListener('input', e => {
      query = e.target.value;
      draw();
    });
    document.getElementById('stu-dept').addEventListener('change', e => {
      dept = e.target.value;
      draw();
    });
    document.getElementById('add-student-form').addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        id: document.getElementById('new-stu-id').value.trim(),
        name: document.getElementById('new-stu-name').value.trim(),
        department: document.getElementById('new-stu-dept').value.trim(),
        semester: Number(document.getElementById('new-stu-sem').value),
        attendance: Number(document.getElementById('new-stu-att').value),
        marks: Number(document.getElementById('new-stu-marks').value)
      };
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        wsData.students.push(data.student);
        showToast(`Added student ${data.student.name}`);
        draw();
      } else {
        showToast(data.error || 'Could not add student');
      }
    });
  };
  draw();
}

/* --------------------------------------------------------------------------
   3. Attendance (Staff Only)
   -------------------------------------------------------------------------- */
function renderAttendanceSection(main) {
  const draw = () => {
    const analysis = CampusAI.analyzeAttendance(wsData.students, 75);
    main.innerHTML = `
      <div class="stack-300">
        <div class="stack-100">
          <h1 class="heading-5">Attendance Management &amp; Alerts</h1>
          <p class="body-6 text-secondary">Mark or update student attendance and generate recovery advisories for students below 75%.</p>
        </div>

        <div class="grid-2">
          <article class="card-compact stack-100">
            <span class="caption-3 text-muted">COMPLIANT (&ge; 75%)</span>
            <p class="heading-4 font-mono" style="color: var(--status-good);">${analysis.healthy.length}</p>
          </article>
          <article class="card-compact stack-100">
            <span class="caption-3 text-muted">AT RISK (&lt; 75%)</span>
            <p class="heading-4 font-mono" style="color: var(--status-risk);">${analysis.low.length}</p>
          </article>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Department</th>
                <th>Attendance %</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              ${wsData.students
                .map(
                  s => `
                <tr>
                  <td class="font-mono">${escapeHtml(s.id)}</td>
                  <td>${escapeHtml(s.name)}</td>
                  <td>${escapeHtml(s.department)}</td>
                  <td>
                    <input type="number" class="input att-input" data-id="${escapeHtml(s.id)}" value="${s.attendance}" min="0" max="100" step="0.5" style="max-width: 110px;">
                  </td>
                  <td>
                    <button type="button" class="btn btn-secondary button-sm save-att-btn" data-id="${escapeHtml(s.id)}">Save</button>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="stack-200">
          <h3 class="title-3">AI Recovery Advisories</h3>
          ${
            analysis.recommendations.length
              ? analysis.recommendations
                  .map(
                    r => `
                <article class="card-compact stack-100">
                  <div class="flex-between">
                    <span class="title-4">${escapeHtml(r.student.name)} (${escapeHtml(r.student.id)})</span>
                    <span class="pill caption-5 pill-risk">-${r.deficit}% deficit</span>
                  </div>
                  <p class="body-6 text-secondary">${escapeHtml(r.notice)}</p>
                </article>
              `
                  )
                  .join('')
              : '<p class="body-6 text-secondary">All students currently meet the 75% attendance requirement.</p>'
          }
        </div>
      </div>
    `;

    main.querySelectorAll('.save-att-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const inp = main.querySelector(`.att-input[data-id="${id}"]`);
        const attendance = Number(inp.value);
        const res = await fetch(`/api/students/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({ attendance })
        });
        const data = await res.json();
        if (res.ok) {
          const idx = wsData.students.findIndex(s => s.id === id);
          if (idx >= 0) wsData.students[idx] = data.student;
          showToast(`Updated attendance for ${data.student.name}`);
          draw();
        }
      });
    });
  };
  draw();
}

/* --------------------------------------------------------------------------
   4. Student Reports (Staff Only)
   -------------------------------------------------------------------------- */
function renderStudentReportsSection(main) {
  const perf = CampusAI.analyzePerformance(wsData.students);
  const summaryText = perf.insights.join(' ');
  const audit = CampusAI.auditContent(summaryText);

  main.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h1 class="heading-5">Student Reports &amp; Performance Analytics</h1>
          <p class="body-6 text-secondary">Cohort insights, top performers, at-risk mentoring list, and individual marks updates.</p>
        </div>
        <button type="button" class="btn btn-secondary button-sm" onclick="window.print()">
          <i class="ph ph-printer" aria-hidden="true"></i>
          <span>Print Report</span>
        </button>
      </div>

      <div class="stat-grid-4">
        <article class="card-compact stack-100">
          <span class="caption-4 text-muted">AVERAGE MARKS</span>
          <p class="heading-5 font-mono">${perf.avgMarks}%</p>
        </article>
        <article class="card-compact stack-100">
          <span class="caption-4 text-muted">AVERAGE ATTENDANCE</span>
          <p class="heading-5 font-mono">${perf.avgAttendance}%</p>
        </article>
        <article class="card-compact stack-100">
          <span class="caption-4 text-muted">TOP PERFORMERS</span>
          <p class="heading-5 font-mono">${perf.topPerformers.length}</p>
        </article>
        <article class="card-compact stack-100">
          <span class="caption-4 text-muted">MENTORING NEEDED</span>
          <p class="heading-5 font-mono" style="color: var(--status-warn);">${perf.atRisk.length}</p>
        </article>
      </div>

      <article class="card-compact stack-100">
        <div class="flex-between">
          <h3 class="title-3">AI Executive Summary</h3>
          <span class="pill caption-5 ${audit.safe ? 'pill-good' : 'pill-warn'}">${audit.safe ? 'Privacy Verified' : 'Check PII'}</span>
        </div>
        ${perf.insights.map(i => `<p class="body-6 text-secondary">• ${escapeHtml(i)}</p>`).join('')}
        <p class="caption-5 text-muted">${escapeHtml(audit.notice)}</p>
      </article>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Marks %</th>
              <th>Attendance %</th>
              <th>Standing</th>
              <th>Update Marks</th>
            </tr>
          </thead>
          <tbody>
            ${wsData.students
              .map(
                s => `
              <tr>
                <td class="font-mono">${escapeHtml(s.id)}</td>
                <td>${escapeHtml(s.name)}</td>
                <td><input type="number" class="input marks-inp" data-id="${escapeHtml(s.id)}" value="${s.marks}" min="0" max="100" step="0.5" style="max-width: 100px;"></td>
                <td class="font-mono">${s.attendance}%</td>
                <td><span class="pill caption-5 ${s.marks >= 65 ? 'pill-good' : 'pill-risk'}">${s.marks >= 75 ? 'Distinction' : s.marks >= 65 ? 'Pass' : 'At Risk'}</span></td>
                <td><button type="button" class="btn btn-secondary button-sm save-marks-btn" data-id="${escapeHtml(s.id)}">Update</button></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  main.querySelectorAll('.save-marks-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const marks = Number(main.querySelector(`.marks-inp[data-id="${id}"]`).value);
      const res = await fetch(`/api/students/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ marks })
      });
      const data = await res.json();
      if (res.ok) {
        const idx = wsData.students.findIndex(s => s.id === id);
        if (idx >= 0) wsData.students[idx] = data.student;
        showToast(`Updated marks for ${data.student.name}`);
        renderStudentReportsSection(main);
      }
    });
  });
}

/* --------------------------------------------------------------------------
   5. Staff Overview (Student Only)
   -------------------------------------------------------------------------- */
function renderStaffOverview(main) {
  let deptFilter = 'All';
  const draw = () => {
    const depts = ['All', ...new Set(wsData.staff.map(s => s.department))];
    const list = wsData.staff.filter(s => deptFilter === 'All' || s.department === deptFilter);

    main.innerHTML = `
      <div class="stack-300">
        <div class="flex-between">
          <div class="stack-100">
            <h1 class="heading-5">Staff &amp; Faculty Overview</h1>
            <p class="body-6 text-secondary">Browse faculty office hours, taught subjects, cabin locations, and live availability.</p>
          </div>
          <select id="staff-dept-filter" class="select" style="max-width: 220px;">
            ${depts.map(d => `<option value="${escapeHtml(d)}" ${d === deptFilter ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
          </select>
        </div>

        <div class="grid-2">
          ${list
            .map(
              f => `
            <article class="card-compact stack-100">
              <div class="flex-between">
                <div>
                  <h3 class="title-3">${escapeHtml(f.name)}</h3>
                  <p class="caption-2 text-muted">${escapeHtml(f.designation)} • ${escapeHtml(f.department)}</p>
                </div>
                <span class="pill caption-5 ${f.status === 'Available' ? 'pill-good' : f.status === 'In Class' ? 'pill-warn' : 'pill-risk'}">${escapeHtml(f.status)}</span>
              </div>
              <p class="body-6 text-secondary"><strong>Subjects:</strong> ${escapeHtml((f.subjects || []).join(', '))}</p>
              <p class="caption-2 text-secondary"><strong>Office Hours:</strong> ${escapeHtml(f.officeHours)} • <strong>Room:</strong> ${escapeHtml(f.room)}</p>
              <p class="caption-2 font-mono text-muted">${escapeHtml(f.email)}</p>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('staff-dept-filter').addEventListener('change', e => {
      deptFilter = e.target.value;
      draw();
    });
  };
  draw();
}

/* --------------------------------------------------------------------------
   6. Fees & Payment System (Student Only)
   -------------------------------------------------------------------------- */
function renderFeesSection(main) {
  const totalPending = wsData.fees.filter(f => f.status === 'Pending').reduce((s, f) => s + f.amount, 0);
  const totalPaid = wsData.fees.filter(f => f.status === 'Paid').reduce((s, f) => s + f.amount, 0);

  main.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h1 class="heading-5">Fees &amp; Payment System</h1>
        <p class="body-6 text-secondary">Review semester tuition, laboratory, and examination fees and pay securely online.</p>
      </div>

      <div class="grid-2">
        <article class="card-compact stack-100">
          <span class="caption-3 text-muted">TOTAL PENDING DUE</span>
          <p class="heading-4 font-mono" style="color: ${totalPending > 0 ? 'var(--status-warn)' : 'var(--status-good)'};">Rs. ${totalPending.toLocaleString()}</p>
        </article>
        <article class="card-compact stack-100">
          <span class="caption-3 text-muted">TOTAL PAID THIS TERM</span>
          <p class="heading-4 font-mono" style="color: var(--status-good);">Rs. ${totalPaid.toLocaleString()}</p>
        </article>
      </div>

      <div class="stack-200">
        ${wsData.fees
          .map(
            f => `
          <article class="card-compact flex-between">
            <div class="stack-100" style="gap: 4px;">
              <div class="flex-row">
                <h3 class="title-3">${escapeHtml(f.title)}</h3>
                <span class="pill caption-5 ${f.status === 'Paid' ? 'pill-good' : 'pill-warn'}">${escapeHtml(f.status)}</span>
              </div>
              <p class="caption-2 text-secondary">Category: ${escapeHtml(f.category)} • Due Date: ${escapeHtml(f.dueDate)}${f.receiptId ? ` • Receipt: ${escapeHtml(f.receiptId)} (${escapeHtml(f.method)})` : ''}</p>
            </div>
            <div class="flex-row">
              <span class="title-2 font-mono">Rs. ${f.amount.toLocaleString()}</span>
              ${
                f.status === 'Pending'
                  ? `
                <select class="select fee-method-sel" data-fee="${escapeHtml(f.id)}" style="width: auto;">
                  <option value="UPI">UPI</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="NetBanking">NetBanking</option>
                </select>
                <button type="button" class="btn btn-primary button-sm pay-fee-btn" data-fee="${escapeHtml(f.id)}">Pay Now</button>
              `
                  : `<span class="caption-2 text-muted">Paid on ${escapeHtml(f.paidAt || '')}</span>`
              }
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  main.querySelectorAll('.pay-fee-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const feeId = btn.dataset.fee;
      const method = main.querySelector(`.fee-method-sel[data-fee="${feeId}"]`).value;
      const res = await fetch('/api/fees/pay', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ feeId, method })
      });
      const data = await res.json();
      if (res.ok) {
        const idx = wsData.fees.findIndex(f => f.id === feeId);
        if (idx >= 0) wsData.fees[idx] = data.fee;
        showToast(`Payment confirmed! Receipt ${data.fee.receiptId}`);
        await loadWorkspace();
      } else {
        showToast(data.error || 'Payment failed');
      }
    });
  });
}

/* --------------------------------------------------------------------------
   7. Academic Overview (Both Staff & Students)
   -------------------------------------------------------------------------- */
function renderAcademicOverview(main) {
  main.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h1 class="heading-5">Academic Overview &amp; AI Study Assistant</h1>
        <p class="body-6 text-secondary">Active semester courses, faculty schedules, and on-demand AI study notes and quizzes.</p>
      </div>

      <div class="grid-2">
        ${wsData.courses
          .map(
            c => `
          <article class="card-compact stack-100">
            <div class="flex-between">
              <span class="caption-3 font-mono text-muted">${escapeHtml(c.code)}</span>
              <span class="pill caption-5 pill-info">${c.credits || 4} Credits</span>
            </div>
            <h3 class="title-3">${escapeHtml(c.title)}</h3>
            <p class="body-6 text-secondary">${escapeHtml(c.faculty)} • ${escapeHtml(c.schedule)}</p>
            <p class="caption-2 text-muted">${escapeHtml(c.room)} • ${c.enrolled} enrolled</p>
          </article>
        `
          )
          .join('')}
      </div>

      <form id="ws-acad-form" class="card-compact stack-200">
        <h3 class="title-3">AI Academic Assistance</h3>
        <div class="grid-3">
          <input type="text" id="ws-acad-topic" class="input" placeholder="Enter topic..." value="Artificial Intelligence Foundations">
          <select id="ws-acad-mode" class="select">
            <option value="notes">Structured Study Notes</option>
            <option value="summary">Executive Summary</option>
            <option value="quiz">Interactive Practice Quiz</option>
            <option value="questions">Practice Questions</option>
          </select>
          <button type="submit" class="btn btn-primary button-sm">Generate Material</button>
        </div>
        <div id="ws-acad-out" class="stack-100"></div>
      </form>
    </div>
  `;

  const runGen = () => {
    const topic = document.getElementById('ws-acad-topic').value;
    const mode = document.getElementById('ws-acad-mode').value;
    const result = CampusAI.generateAcademicMaterial(topic, mode, 'Undergraduate');
    const out = document.getElementById('ws-acad-out');

    if (mode === 'quiz' && result.questions) {
      out.innerHTML = `
        <h4 class="title-4">${escapeHtml(result.title)}</h4>
        ${result.questions
          .map(
            (q, idx) => `
          <div class="card-inner-8 stack-100">
            <p class="body-5">${idx + 1}. ${escapeHtml(q.q)}</p>
            <p class="caption-2 text-secondary">Options: ${q.options.map(o => escapeHtml(o)).join(' | ')}</p>
            <p class="caption-3" style="color: var(--status-good);">Answer: ${escapeHtml(q.options[q.answerIndex])}</p>
          </div>
        `
          )
          .join('')}
      `;
    } else {
      out.innerHTML = `
        <h4 class="title-4">${escapeHtml(result.title)}</h4>
        ${(result.sections || []).map(s => `<p class="body-6 text-secondary">${escapeHtml(s)}</p>`).join('')}
      `;
    }
  };

  document.getElementById('ws-acad-form').addEventListener('submit', e => {
    e.preventDefault();
    runGen();
  });
  runGen();
}

/* --------------------------------------------------------------------------
   8. Examination System (Both Staff & Students)
   -------------------------------------------------------------------------- */
function renderExaminationSystem(main) {
  const isStaff = wsData.user.role === 'staff';
  const myStudent = wsData.students.find(s => s.id === wsData.user.userId);
  const eligible = !myStudent || myStudent.attendance >= 75;

  main.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h1 class="heading-5">Examination System</h1>
          <p class="body-6 text-secondary">Semester examination timetable, hall assignments, and hall ticket eligibility.</p>
        </div>
        ${
          !isStaff
            ? `<span class="pill caption-4 ${eligible ? 'pill-good' : 'pill-risk'}">${
                eligible ? 'Hall Ticket Unlocked (>=75% Attendance)' : 'Attendance Condonation Required'
              }</span>`
            : ''
        }
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Subject</th>
              <th>Date</th>
              <th>Time</th>
              <th>Hall / Room</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            ${wsData.exams
              .map(
                ex => `
              <tr>
                <td class="font-mono">${escapeHtml(ex.courseCode)}</td>
                <td>${escapeHtml(ex.title)}</td>
                <td class="font-mono">${escapeHtml(ex.date)}</td>
                <td>${escapeHtml(ex.time)}</td>
                <td>${escapeHtml(ex.room)}</td>
                <td><span class="pill caption-5 pill-info">${escapeHtml(ex.type)}</span></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      ${
        isStaff
          ? `
        <form id="add-exam-form" class="card-compact stack-200">
          <h3 class="title-3">Schedule New Examination</h3>
          <div class="grid-3">
            <input type="text" id="ex-code" class="input" placeholder="Course Code (e.g. CS402)" required>
            <input type="text" id="ex-title" class="input" placeholder="Subject Title" required>
            <input type="date" id="ex-date" class="input" required>
            <input type="text" id="ex-time" class="input" placeholder="Time" value="09:30 AM - 12:30 PM">
            <input type="text" id="ex-room" class="input" placeholder="Exam Hall" value="Exam Hall B2">
            <button type="submit" class="btn btn-primary button-sm">Publish Exam</button>
          </div>
        </form>
      `
          : ''
      }
    </div>
  `;

  if (isStaff) {
    document.getElementById('add-exam-form').addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        courseCode: document.getElementById('ex-code').value.trim(),
        title: document.getElementById('ex-title').value.trim(),
        date: document.getElementById('ex-date').value,
        time: document.getElementById('ex-time').value.trim(),
        room: document.getElementById('ex-room').value.trim()
      };
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        wsData.exams.push(data.exam);
        showToast(`Published exam ${data.exam.courseCode}`);
        await loadWorkspace();
      } else {
        showToast(data.error || 'Could not publish exam');
      }
    });
  }
}

/* --------------------------------------------------------------------------
   9. Events & School Operations (Both Staff & Students)
   -------------------------------------------------------------------------- */
function renderEventsAndOps(main) {
  const isStaff = wsData.user.role === 'staff';
  main.innerHTML = `
    <div class="stack-400">
      <div class="stack-100">
        <h1 class="heading-5">Events &amp; School Operations</h1>
        <p class="body-6 text-secondary">Register for campus events, book labs and classrooms, or submit campus feedback.</p>
      </div>

      <div class="stack-200">
        <h2 class="title-2">Campus Events</h2>
        <div class="grid-3">
          ${wsData.events
            .map(
              ev => `
            <article class="card-compact stack-100">
              <div class="flex-between">
                <span class="caption-4 font-mono text-muted">${escapeHtml(ev.date)}</span>
                <span class="pill caption-5 pill-info">${ev.registered}/${ev.capacity}</span>
              </div>
              <h3 class="title-3">${escapeHtml(ev.title)}</h3>
              <p class="caption-2 text-secondary">${escapeHtml(ev.description)}</p>
              <p class="caption-2 text-muted">${escapeHtml(ev.time)} • ${escapeHtml(ev.venue)}</p>
              <div>
                <button type="button" class="btn btn-secondary button-sm evt-rsvp-btn" data-id="${escapeHtml(ev.id)}">Register / RSVP</button>
              </div>
            </article>
          `
            )
            .join('')}
        </div>

        ${
          isStaff
            ? `
          <form id="add-event-form" class="card-compact stack-200">
            <h3 class="title-4">Publish Campus Event</h3>
            <div class="grid-3">
              <input type="text" id="ev-title" class="input" placeholder="Event Title" required>
              <input type="date" id="ev-date" class="input" required>
              <input type="text" id="ev-venue" class="input" placeholder="Venue" required>
              <input type="text" id="ev-time" class="input" placeholder="Time" value="10:00 AM">
              <input type="number" id="ev-cap" class="input" placeholder="Capacity" value="100">
              <button type="submit" class="btn btn-primary button-sm">Publish Event</button>
            </div>
          </form>
        `
            : ''
        }
      </div>

      <div class="stack-200">
        <h2 class="title-2">School Operations: Facilities &amp; Lab Booking</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Facility</th>
                <th>Type</th>
                <th>Capacity</th>
                <th>Next Slot</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${wsData.resources
                .map(
                  r => `
                <tr>
                  <td>${escapeHtml(r.name)}</td>
                  <td>${escapeHtml(r.type)}</td>
                  <td class="font-mono">${r.capacity}</td>
                  <td>${escapeHtml(r.nextSlot)}</td>
                  <td><span class="pill caption-5 ${r.status === 'Available' ? 'pill-good' : r.status === 'Booked' ? 'pill-warn' : 'pill-risk'}">${escapeHtml(r.status)}</span></td>
                  <td>
                    <button type="button" class="btn btn-secondary button-sm book-res-btn" data-id="${escapeHtml(r.id)}" ${r.status === 'Maintenance' ? 'disabled' : ''}>
                      ${r.status === 'Available' ? 'Book Slot' : 'Release'}
                    </button>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <form id="ws-fb-form" class="card-compact stack-200">
        <h3 class="title-3">Submit Campus Operations Feedback</h3>
        <div class="grid-2">
          <select id="ws-fb-cat" class="select">
            <option value="Facilities">Facilities</option>
            <option value="Wi-Fi and IT">Wi-Fi and IT</option>
            <option value="Teaching">Teaching</option>
            <option value="Library">Library</option>
          </select>
          <select id="ws-fb-rate" class="select">
            <option value="5">5 - Excellent</option>
            <option value="4">4 - Good</option>
            <option value="3">3 - Average</option>
            <option value="2">2 - Needs Attention</option>
            <option value="1">1 - Critical</option>
          </select>
        </div>
        <textarea id="ws-fb-comment" class="textarea" placeholder="Describe feedback or operational issue..." required></textarea>
        <div><button type="submit" class="btn btn-primary button-sm">Submit Feedback</button></div>
      </form>
    </div>
  `;

  main.querySelectorAll('.evt-rsvp-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const res = await fetch(`/api/events/${encodeURIComponent(btn.dataset.id)}/register`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        const idx = wsData.events.findIndex(e => e.id === data.event.id);
        if (idx >= 0) wsData.events[idx] = data.event;
        showToast(`Registered for ${data.event.title}`);
        renderEventsAndOps(main);
      } else {
        showToast(data.error || 'Could not register');
      }
    });
  });

  main.querySelectorAll('.book-res-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const res = await fetch(`/api/resources/${encodeURIComponent(btn.dataset.id)}/book`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok) {
        const idx = wsData.resources.findIndex(r => r.id === data.resource.id);
        if (idx >= 0) wsData.resources[idx] = data.resource;
        showToast(`${data.resource.name} is now ${data.resource.status}`);
        renderEventsAndOps(main);
      }
    });
  });

  if (isStaff) {
    document.getElementById('add-event-form').addEventListener('submit', async e => {
      e.preventDefault();
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: document.getElementById('ev-title').value.trim(),
          date: document.getElementById('ev-date').value,
          venue: document.getElementById('ev-venue').value.trim(),
          time: document.getElementById('ev-time').value.trim(),
          capacity: Number(document.getElementById('ev-cap').value)
        })
      });
      const data = await res.json();
      if (res.ok) {
        wsData.events.push(data.event);
        showToast('Event published');
        renderEventsAndOps(main);
      }
    });
  }

  document.getElementById('ws-fb-form').addEventListener('submit', async e => {
    e.preventDefault();
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        category: document.getElementById('ws-fb-cat').value,
        rating: Number(document.getElementById('ws-fb-rate').value),
        comment: document.getElementById('ws-fb-comment').value.trim()
      })
    });
    const data = await res.json();
    if (res.ok) {
      wsData.feedback.unshift(data.feedback);
      document.getElementById('ws-fb-comment').value = '';
      showToast('Feedback saved to MongoDB');
    }
  });
}

/* --------------------------------------------------------------------------
   10. Cafeteria (Menu + Table Booking + Payment Option right on the page!)
   -------------------------------------------------------------------------- */
function renderCafeteriaSection(main) {
  const categories = ['All', 'Breakfast', 'Main Meals', 'Snacks', 'Beverages'];
  const menuList = wsData.cafeteriaMenu.filter(m => cafeCategory === 'All' || m.category === cafeCategory);

  const cartItems = Object.entries(cafeCart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const item = wsData.cafeteriaMenu.find(m => m.id === id);
      return item ? { ...item, qty, lineTotal: item.price * qty } : null;
    })
    .filter(Boolean);

  const totalAmount = cartItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const selectedTable = wsData.cafeteriaTables.find(t => t.id === selectedTableId);

  const makeDishPhoto = (bg1, bg2, accent, label, glyph) =>
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="240" height="150" rx="14" fill="url(#g)"/><circle cx="120" cy="70" r="46" fill="rgba(255,255,255,0.16)" stroke="${accent}" stroke-width="3"/><text x="120" y="82" text-anchor="middle" font-size="38">${glyph}</text><text x="120" y="135" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="600" fill="#ffffff">${label}</text></svg>`
    );

  const floatingDishes = [
    { label: 'Ghee Masala Dosa', img: makeDishPhoto('#7c2d12', '#c2410c', '#fde68a', 'Masala Dosa', '🥞'), style: 'top: 4%; left: 3%; --dur: 18s; --delay: -2s; --dx: 28px; --dy: -24px; --rot-a: -7deg; --rot-b: 5deg;' },
    { label: 'Idli Vada Sambar', img: makeDishPhoto('#14532d', '#15803d', '#bbf7d0', 'Idli Vada', '⚪'), style: 'top: 10%; right: 6%; --dur: 22s; --delay: -6s; --dx: -30px; --dy: 26px; --rot-a: 6deg; --rot-b: -5deg;' },
    { label: 'Degree Filter Coffee', img: makeDishPhoto('#451a03', '#78350f', '#fed7aa', 'Filter Coffee', '☕'), style: 'top: 42%; left: 46%; --dur: 19s; --delay: -4s; --dx: 22px; --dy: -34px; --rot-a: -4deg; --rot-b: 6deg;' },
    { label: 'Banana Leaf Meals', img: makeDishPhoto('#064e3b', '#047857', '#a7f3d0', 'South Meals', '🍃'), style: 'bottom: 18%; left: 5%; --dur: 24s; --delay: -9s; --dx: 34px; --dy: -22px; --rot-a: 5deg; --rot-b: -6deg;' },
    { label: 'Chettinad Biryani', img: makeDishPhoto('#7f1d1d', '#b91c1c', '#fecaca', 'Biryani', '🍚'), style: 'bottom: 10%; right: 8%; --dur: 21s; --delay: -3s; --dx: -26px; --dy: -30px; --rot-a: -6deg; --rot-b: 4deg;' },
    { label: 'Medu Vada', img: makeDishPhoto('#713f12', '#a16207', '#fef08a', 'Medu Vada', '🍩'), style: 'top: 62%; right: 32%; --dur: 25s; --delay: -11s; --dx: 18px; --dy: 28px; --rot-a: 4deg; --rot-b: -7deg;' }
  ];

  main.innerHTML = `
    <div class="stack-300 cafe-stage">
      <div class="cafe-float-bg" aria-hidden="true">
        ${floatingDishes
          .map(
            d => `
          <div class="cafe-float-photo" style="${d.style}">
            <img src="${d.img}" alt="">
            <span>${escapeHtml(d.label)}</span>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="stack-100">
        <h1 class="heading-5">South Indian Campus Cafeteria — Menu, Table &amp; Payment</h1>
        <p class="body-6 text-secondary">Browse our complete South Indian menu, pick an available table, and complete payment right here to confirm your booking.</p>
      </div>

      <div class="cafeteria-grid">
        <!-- Left Column: Menu & Table Selection -->
        <div class="stack-300">
          <!-- Menu -->
          <section class="card stack-200">
            <div class="flex-between">
              <h2 class="title-2">1. Cafeteria Menu</h2>
              <div class="flex-row">
                ${categories
                  .map(
                    cat => `
                  <button type="button" class="btn button-xsm ${cafeCategory === cat ? 'btn-primary' : 'btn-secondary'} cafe-cat-btn" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="stack-100">
              ${menuList
                .map(item => {
                  const qty = cafeCart[item.id] || 0;
                  return `
                  <article class="card-compact flex-between">
                    <div class="stack-100" style="gap: 2px;">
                      <div class="flex-row">
                        <span class="title-4">${escapeHtml(item.name)}</span>
                        <span class="pill caption-5 ${item.veg ? 'pill-good' : 'pill-warn'}">${item.veg ? 'Veg' : 'Non-Veg'}</span>
                      </div>
                      <p class="caption-2 text-muted">${escapeHtml(item.category)} • ${escapeHtml(item.prepTime)} • ${escapeHtml(item.calories)}</p>
                    </div>
                    <div class="flex-row">
                      <span class="title-3 font-mono">Rs. ${item.price}</span>
                      <div class="flex-row" style="gap: 6px;">
                        <button type="button" class="btn btn-secondary button-xsm cafe-qty-btn" data-id="${escapeHtml(item.id)}" data-delta="-1">-</button>
                        <span class="font-mono title-4" style="min-width: 20px; text-align: center;">${qty}</span>
                        <button type="button" class="btn btn-primary button-xsm cafe-qty-btn" data-id="${escapeHtml(item.id)}" data-delta="1">+</button>
                      </div>
                    </div>
                  </article>
                `;
                })
                .join('')}
            </div>
          </section>

          <!-- Table Selection -->
          <section class="card stack-200">
            <div class="flex-between">
              <h2 class="title-2">2. Select a Table</h2>
              <span class="caption-2 text-secondary">${wsData.cafeteriaTables.filter(t => t.status === 'Available').length} tables available</span>
            </div>

            <div class="table-grid">
              ${wsData.cafeteriaTables
                .map(t => {
                  const isReserved = t.status !== 'Available';
                  const isSelected = selectedTableId === t.id;
                  return `
                  <button type="button" class="cafe-table-card ${isSelected ? 'is-selected' : ''}" data-table="${escapeHtml(t.id)}" ${isReserved ? 'disabled' : ''}>
                    <div class="flex-between" style="width: 100%;">
                      <span class="title-4">${escapeHtml(t.label)}</span>
                      <span class="pill caption-5 ${isReserved ? 'pill-risk' : 'pill-good'}">${escapeHtml(t.status)}</span>
                    </div>
                    <span class="caption-2 text-secondary">${t.seats} Seats</span>
                    <span class="caption-5 text-muted">${escapeHtml(t.zone)}</span>
                  </button>
                `;
                })
                .join('')}
            </div>
          </section>
        </div>

        <!-- Right Column: Booking Summary & Payment Option -->
        <div class="stack-300">
          <form id="cafe-checkout-form" class="card stack-200">
            <h2 class="title-2">3. Booking &amp; Payment</h2>

            <div class="grid-2">
              <div class="stack-100" style="gap: 6px;">
                <label class="caption-3 text-muted" for="cafe-slot">TIME SLOT</label>
                <select id="cafe-slot" class="select">
                  <option value="12:30 PM - 01:15 PM">12:30 PM - 01:15 PM</option>
                  <option value="01:15 PM - 02:00 PM" selected>01:15 PM - 02:00 PM</option>
                  <option value="04:00 PM - 04:45 PM">04:00 PM - 04:45 PM</option>
                  <option value="06:30 PM - 07:15 PM">06:30 PM - 07:15 PM</option>
                </select>
              </div>
              <div class="stack-100" style="gap: 6px;">
                <label class="caption-3 text-muted" for="cafe-guests">GUESTS</label>
                <input type="number" id="cafe-guests" class="input" value="${selectedTable ? selectedTable.seats : 1}" min="1" max="8">
              </div>
            </div>

            <div class="card-compact stack-100">
              <div class="flex-between">
                <span class="caption-3 text-muted">SELECTED TABLE</span>
                <span class="title-4">${selectedTable ? `${escapeHtml(selectedTable.label)} (${escapeHtml(selectedTable.zone)})` : 'Takeaway / No table'}</span>
              </div>
              <div style="border-top: 1px solid var(--bg-border); padding-top: 8px;" class="stack-100">
                <span class="caption-3 text-muted">ORDER ITEMS</span>
                ${
                  cartItems.length
                    ? cartItems
                        .map(
                          i => `
                      <div class="flex-between caption-2">
                        <span>${i.qty}x ${escapeHtml(i.name)}</span>
                        <span class="font-mono">Rs. ${i.lineTotal}</span>
                      </div>
                    `
                        )
                        .join('')
                    : '<p class="caption-2 text-muted">No food items selected (table-only reservation or add items from menu).</p>'
                }
              </div>
              <div style="border-top: 1px solid var(--bg-border); padding-top: 8px;" class="flex-between">
                <span class="title-3">Total Payable</span>
                <span class="heading-5 font-mono">Rs. ${totalAmount}</span>
              </div>
            </div>

            <div class="stack-100" style="gap: 6px;">
              <label class="caption-3 text-muted" for="cafe-pay-method">PAYMENT OPTION</label>
              <select id="cafe-pay-method" class="select">
                <option value="Campus Wallet">Campus Wallet (Instant)</option>
                <option value="UPI">UPI (GPay / PhonePe)</option>
                <option value="Debit / Credit Card">Debit / Credit Card</option>
                <option value="Pay at Counter">Pay at Counter</option>
              </select>
            </div>

            <button type="submit" class="btn btn-primary button-md">
              <i class="ph ph-check-circle" aria-hidden="true"></i>
              <span>Confirm Booking &amp; Pay (Rs. ${totalAmount})</span>
            </button>
          </form>

          <section class="card-compact stack-100">
            <h3 class="title-4">Recent Confirmed Bookings</h3>
            ${
              wsData.cafeteriaBookings.length
                ? wsData.cafeteriaBookings
                    .slice(0, 4)
                    .map(
                      b => `
                  <div class="card-inner-8 stack-100" style="gap: 4px;">
                    <div class="flex-between">
                      <span class="font-mono title-4">${escapeHtml(b.bookingToken)}</span>
                      <span class="pill caption-5 pill-good">${escapeHtml(b.paymentStatus)} • Rs. ${b.totalAmount}</span>
                    </div>
                    <p class="caption-2 text-secondary">${escapeHtml(b.tableLabel)} • ${escapeHtml(b.timeSlot)}</p>
                    <p class="caption-5 text-muted">By ${escapeHtml(b.userName)} via ${escapeHtml(b.paymentMethod)}</p>
                  </div>
                `
                    )
                    .join('')
                : '<p class="caption-2 text-muted">No cafeteria bookings yet.</p>'
            }
          </section>
        </div>
      </div>
    </div>
  `;

  main.querySelectorAll('.cafe-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      cafeCategory = btn.dataset.cat;
      renderCafeteriaSection(main);
    });
  });

  main.querySelectorAll('.cafe-qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const delta = Number(btn.dataset.delta);
      cafeCart[id] = Math.max(0, (cafeCart[id] || 0) + delta);
      renderCafeteriaSection(main);
    });
  });

  main.querySelectorAll('.cafe-table-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const tId = btn.dataset.table;
      selectedTableId = selectedTableId === tId ? null : tId;
      renderCafeteriaSection(main);
    });
  });

  document.getElementById('cafe-checkout-form').addEventListener('submit', async e => {
    e.preventDefault();
    const items = Object.entries(cafeCart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ id, qty }));

    if (!selectedTableId && items.length === 0) {
      showToast('Please select a table or at least one menu item.');
      return;
    }

    const res = await fetch('/api/cafeteria/book', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        tableId: selectedTableId,
        timeSlot: document.getElementById('cafe-slot').value,
        guests: Number(document.getElementById('cafe-guests').value),
        items,
        paymentMethod: document.getElementById('cafe-pay-method').value
      })
    });
    const data = await res.json();
    if (res.ok) {
      cafeCart = {};
      selectedTableId = null;
      wsData.cafeteriaTables = data.tables;
      wsData.cafeteriaBookings.unshift(data.booking);
      showToast(`Cafeteria booked! Token ${data.booking.bookingToken}`);
      await loadWorkspace();
    } else {
      showToast(data.error || 'Booking failed');
    }
  });
}

/* --------------------------------------------------------------------------
   11. Campus AI Assistant
   -------------------------------------------------------------------------- */
function renderAIAssistant(main) {
  const roleLabel = wsData.user.role === 'staff' ? 'Staff' : 'Student';
  main.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h1 class="heading-5">CampusOS AI Assistant</h1>
        <p class="body-6 text-secondary">Ask questions grounded in your live MongoDB campus records.</p>
      </div>

      <div class="chat-feed" id="ws-chat-feed">
        ${wsChatHistory
          .map(
            m => `
          <div class="chat-msg ${m.sender === 'user' ? 'is-user' : 'is-ai'}">
            <p class="body-6">${escapeHtml(m.text)}</p>
            <div class="chat-meta caption-5">${escapeHtml(m.meta || '')}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <form id="ws-chat-form" class="flex-row">
        <input type="text" id="ws-chat-input" class="input" style="flex: 1;" placeholder="Ask about low attendance, exam dates, courses, or available labs..." required>
        <button type="submit" class="btn btn-primary button-sm">Ask AI</button>
      </form>
    </div>
  `;

  document.getElementById('ws-chat-form').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('ws-chat-input');
    const q = input.value.trim();
    if (!q) return;
    wsChatHistory.push({ sender: 'user', text: q, meta: wsData.user.name });
    const reply = CampusAI.answerQuery(q, wsData, roleLabel);
    wsChatHistory.push({
      sender: 'ai',
      text: reply.answer,
      meta: `${reply.source} • Confidence: ${reply.confidence}`
    });
    renderAIAssistant(main);
  });
}

/* --------------------------------------------------------------------------
   12. Bus Routes (Both Staff & Students, with Stop Details Photos)
   -------------------------------------------------------------------------- */
function renderBusRoutes(main) {
  const routes = wsData.busRoutes || [];
  const q = busSearchQuery.trim().toLowerCase();
  const filtered = routes.filter(r => {
    if (!q) return true;
    const hay = `${r.code} ${r.name} ${(r.stops || []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  });

  const activeRoute =
    filtered.find(r => r.code === selectedBusCode) ||
    routes.find(r => r.code === selectedBusCode) ||
    filtered[0] ||
    routes[0];

  if (activeRoute) {
    selectedBusCode = activeRoute.code;
  }

  main.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h1 class="heading-5">Campus Bus Routes &amp; Timings</h1>
          <p class="body-6 text-secondary">Select any route (${routes.length} routes from 1a to 12) to view stops, timings, and the official stop-details schedule card.</p>
        </div>
        <span class="pill caption-4 pill-info">${filtered.length} Routes</span>
      </div>

      <div class="flex-row">
        <input type="text" id="bus-search-input" class="input" style="max-width: 380px;" placeholder="Search route number, area, or stop (e.g. Vidyanagar, 1a, KSRTC)..." value="${escapeHtml(busSearchQuery)}">
        ${busSearchQuery ? '<button type="button" class="btn btn-secondary button-sm" id="bus-search-clear">Clear</button>' : ''}
      </div>

      <div class="bus-layout">
        <section class="card stack-200">
          <h2 class="title-2">Bus Routes</h2>
          <div class="bus-timeline">
            ${
              filtered.length
                ? filtered
                    .map(
                      r => `
                  <button type="button" class="bus-node ${activeRoute && activeRoute.code === r.code ? 'is-selected' : ''}" data-bus-code="${escapeHtml(r.code)}">
                    <span class="bus-badge">${escapeHtml(r.code)}</span>
                    <div class="stack-100" style="gap: 2px; flex: 1;">
                      <div class="flex-between">
                        <span class="title-3">${escapeHtml(r.name)}</span>
                        <span class="caption-4 font-mono text-muted">${escapeHtml(r.timings)}</span>
                      </div>
                      <p class="caption-2 text-secondary">${(r.stops || []).length} stops • GMIT Arrival ${escapeHtml(r.arrival)}</p>
                    </div>
                  </button>
                `
                    )
                    .join('')
                : '<p class="body-6 text-muted">No bus routes match your search.</p>'
            }
          </div>
        </section>

        <section class="card stack-200">
          ${
            activeRoute
              ? `
            <div class="flex-between">
              <div class="flex-row">
                <span class="bus-badge" style="margin-left: 0;">${escapeHtml(activeRoute.code)}</span>
                <div>
                  <h2 class="title-2">Route ${escapeHtml(activeRoute.code)} — ${escapeHtml(activeRoute.name)}</h2>
                  <p class="caption-2 text-secondary">Departure: ${escapeHtml(activeRoute.timings)} • Arrival: ${escapeHtml(activeRoute.arrival)}</p>
                </div>
              </div>
              <span class="pill caption-5 pill-good">Tel: ${escapeHtml(activeRoute.contact || '9448873484')}</span>
            </div>

            <div class="stack-100">
              <span class="caption-3 text-muted">STOP DETAILS PHOTO</span>
              <div class="bus-photo-frame">
                <img src="${encodeURI(activeRoute.image)}" alt="Bus Route ${escapeHtml(activeRoute.code)} ${escapeHtml(activeRoute.name)} stop details">
              </div>
            </div>

            <div class="stack-100">
              <span class="caption-3 text-muted">STOPS LIST (${(activeRoute.stops || []).length})</span>
              <div class="flex-row">
                ${(activeRoute.stops || [])
                  .map(s => `<span class="pill caption-5">${escapeHtml(s)}</span>`)
                  .join('')}
              </div>
            </div>
          `
              : '<p class="body-6 text-muted">Select a route to view details.</p>'
          }
        </section>
      </div>
    </div>
  `;

  const searchInp = document.getElementById('bus-search-input');
  searchInp.addEventListener('input', e => {
    busSearchQuery = e.target.value;
    renderBusRoutes(main);
    const nextInp = document.getElementById('bus-search-input');
    if (nextInp) {
      nextInp.focus();
      nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
    }
  });

  const clearBtn = document.getElementById('bus-search-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      busSearchQuery = '';
      renderBusRoutes(main);
    });
  }

  main.querySelectorAll('[data-bus-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedBusCode = btn.dataset.busCode;
      renderBusRoutes(main);
    });
  });
}
