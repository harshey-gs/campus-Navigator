/* ==========================================================================
   CampusOS Application Controller
   ========================================================================== */

let campusState = loadCampusData();
let activeRole = 'Student';
let activeModule = 'chatbot';
let chatHistory = [
  {
    sender: 'ai',
    text: 'Welcome to CampusOS. Ask about course schedules, attendance thresholds, available labs, or upcoming campus events.',
    meta: 'CampusOS Assistant'
  }
];

document.addEventListener('DOMContentLoaded', () => {
  initAuthAndWorkspaceLaunch();
  initMobileMenu();
  initScrollReveals();
  initTaglineReveal();
  initFAQ();
  initLegalModal();
  initWorkspaceControls();
  syncHeroStats();
  renderModule('chatbot');
});

/* --------------------------------------------------------------------------
   Navigation & Mobile Menu (B7)
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const menu = document.getElementById('mobile-menu');
  if (!toggle || !menu) return;

  const items = menu.querySelectorAll('.mobile-menu-item');
  items.forEach((item, idx) => {
    const delay = Math.min(idx * 60, 400);
    item.style.transitionDelay = `${delay}ms`;
  });

  const setMenuState = open => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    menu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    setMenuState(!isOpen);
  });

  menu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setMenuState(false));
  });
}

/* --------------------------------------------------------------------------
   Scroll Reveals via IntersectionObserver (B7)
   -------------------------------------------------------------------------- */
function initScrollReveals() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  els.forEach(el => observer.observe(el));
}

/* --------------------------------------------------------------------------
   Tagline Word by Word Reveal (B11)
   -------------------------------------------------------------------------- */
function initTaglineReveal() {
  const target = document.getElementById('tagline-reveal');
  if (!target) return;

  const words = target.textContent.trim().split(/\s+/);
  target.innerHTML = words.map(w => `<span class="tagline-word">${escapeHtml(w)}</span>`).join(' ');

  const wordEls = Array.from(target.querySelectorAll('.tagline-word'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced) {
    wordEls.forEach(el => el.classList.add('is-lit'));
    return;
  }

  let ticking = false;
  const updateWords = () => {
    ticking = false;
    const triggerY = window.innerHeight * 0.72;
    wordEls.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= triggerY) {
        el.classList.add('is-lit');
      }
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateWords);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  updateWords();
}

/* --------------------------------------------------------------------------
   FAQ & Legal Modals
   -------------------------------------------------------------------------- */
function initFAQ() {
  document.querySelectorAll('.faq-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.getAttribute('data-open') === 'true';
      item.setAttribute('data-open', String(!isOpen));
      btn.setAttribute('aria-expanded', String(!isOpen));
    });
  });
}

function initLegalModal() {
  const modal = document.getElementById('legal-modal');
  const title = document.getElementById('legal-modal-title');
  const body = document.getElementById('legal-modal-body');
  const closeBtn = document.getElementById('close-modal-btn');

  const content = {
    privacy: {
      title: 'Privacy policy',
      text: '<p>CampusOS processes all student records, attendance calculations, and AI drafts locally inside your browser session. No personal data is transmitted to external servers.</p><p>Built in privacy checks warn users before publishing content that contains personal email addresses or phone numbers.</p>'
    },
    terms: {
      title: 'Terms of use',
      text: '<p>CampusOS provides AI assisted academic, administrative, and career guidance drafts for educational use.</p><p>Official grades, attendance condonations, and disciplinary notices must always be reviewed and approved by authorized faculty or campus administrators.</p>'
    }
  };

  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-modal');
      title.textContent = content[key].title;
      body.innerHTML = content[key].text;
      modal.classList.add('is-open');
      closeBtn.focus();
    });
  });

  const close = () => modal.classList.remove('is-open');
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });
}

/* --------------------------------------------------------------------------
   Workspace Controls & Live Stats
   -------------------------------------------------------------------------- */
function syncHeroStats() {
  const attEl = document.getElementById('hero-stat-attendance');
  const resEl = document.getElementById('hero-stat-resources');
  const fbEl = document.getElementById('hero-stat-feedback');

  const avgAtt = campusState.students.length
    ? (campusState.students.reduce((a, s) => a + s.attendance, 0) / campusState.students.length).toFixed(1)
    : '0.0';
  const availRes = campusState.resources.filter(r => r.status === 'Available').length;
  const avgFb = campusState.feedback.length
    ? (campusState.feedback.reduce((a, f) => a + f.rating, 0) / campusState.feedback.length).toFixed(1)
    : '0.0';

  if (attEl) attEl.textContent = `${avgAtt}%`;
  if (resEl) resEl.textContent = `${availRes} / ${campusState.resources.length}`;
  if (fbEl) fbEl.textContent = `${avgFb} / 5`;
}

function initWorkspaceControls() {
  const roleNotes = {
    Student: 'Student view: Chatbot, academic assistance, career guidance, and event registration prioritized.',
    Faculty: 'Faculty view: Performance analysis, attendance recovery notices, and assignment generation prioritized.',
    Administrator: 'Administrator view: Resource management, feedback issue clustering, and campus reporting prioritized.'
  };

  document.querySelectorAll('.role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeRole = btn.getAttribute('data-role');
      document.getElementById('role-context-note').textContent = roleNotes[activeRole];
      renderModule(activeModule);
    });
  });

  document.querySelectorAll('.module-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.module-tab').forEach(t => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      activeModule = tab.getAttribute('data-module');
      showSkeletonThenRender(activeModule);
    });
  });

  document.getElementById('reset-demo-btn').addEventListener('click', () => {
    campusState = resetCampusData();
    syncHeroStats();
    renderModule(activeModule);
  });
}

function showSkeletonThenRender(mod) {
  const panel = document.getElementById('workspace-panel');
  panel.innerHTML = `
    <div class="stack-200" aria-label="Loading module">
      <div class="skeleton-block" style="width: 42%;"></div>
      <div class="skeleton-block" style="width: 70%;"></div>
      <div class="skeleton-block skeleton-tall"></div>
      <div class="skeleton-block skeleton-tall"></div>
    </div>
  `;
  setTimeout(() => renderModule(mod), 180);
}

/* --------------------------------------------------------------------------
   Module Renderer
   -------------------------------------------------------------------------- */
function renderModule(mod) {
  const panel = document.getElementById('workspace-panel');
  if (!panel) return;

  switch (mod) {
    case 'chatbot': renderChatbot(panel); break;
    case 'academic': renderAcademic(panel); break;
    case 'performance': renderPerformance(panel); break;
    case 'attendance': renderAttendance(panel); break;
    case 'feedback': renderFeedback(panel); break;
    case 'events': renderEvents(panel); break;
    case 'career': renderCareer(panel); break;
    case 'resources': renderResources(panel); break;
    case 'content': renderContentStudio(panel); break;
    case 'responsible': renderResponsibleAI(panel); break;
  }
}

/* 1. AI Chatbot */
function renderChatbot(panel) {
  panel.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h3 class="heading-5">AI Campus Chatbot</h3>
          <p class="body-6 text-secondary">Ask about courses, low attendance, available labs, exams, or campus events.</p>
        </div>
        <span class="pill caption-4 pill-info">Role: ${escapeHtml(activeRole)}</span>
      </div>

      <div class="flex-row">
        <button type="button" class="btn btn-secondary button-xsm quick-q" data-q="Which students have low attendance?">Low attendance</button>
        <button type="button" class="btn btn-secondary button-xsm quick-q" data-q="Show available labs and resources">Available labs</button>
        <button type="button" class="btn btn-secondary button-xsm quick-q" data-q="List active course schedules">Course schedules</button>
        <button type="button" class="btn btn-secondary button-xsm quick-q" data-q="What campus events are coming up?">Upcoming events</button>
      </div>

      <div class="chat-log" id="chat-log">
        ${chatHistory.map(m => `
          <div class="chat-msg ${m.sender === 'user' ? 'chat-msg-user' : 'chat-msg-ai'} stack-100">
            <p class="body-6">${escapeHtml(m.text)}</p>
            <span class="caption-5 text-muted">${escapeHtml(m.meta)}</span>
          </div>
        `).join('')}
      </div>

      <form id="chat-form" class="stack-100" novalidate>
        <div class="flex-row" style="align-items: stretch;">
          <input type="text" id="chat-input" class="input" placeholder="Ask a campus question..." aria-label="Campus question" style="flex: 1;">
          <button type="submit" class="btn btn-primary button-sm">
            <span>Ask assistant</span>
            <i class="ph ph-paper-plane-right" aria-hidden="true"></i>
          </button>
        </div>
        <span class="caption-4 field-error" id="chat-error">Enter a question before sending.</span>
      </form>
    </div>
  `;

  const log = document.getElementById('chat-log');
  log.scrollTop = log.scrollHeight;

  const submitQuery = text => {
    chatHistory.push({ sender: 'user', text, meta: activeRole });
    const res = CampusAI.answerQuery(text, campusState, activeRole);
    chatHistory.push({ sender: 'ai', text: res.answer, meta: `Source: ${res.source} | Confidence: ${res.confidence}` });
    renderChatbot(panel);
  };

  panel.querySelectorAll('.quick-q').forEach(btn => {
    btn.addEventListener('click', () => submitQuery(btn.getAttribute('data-q')));
  });

  document.getElementById('chat-form').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const err = document.getElementById('chat-error');
    if (!input.value.trim()) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');
    submitQuery(input.value.trim());
  });
}

/* 2. Academic Assistance */
function renderAcademic(panel) {
  panel.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h3 class="heading-5">Academic Assistance Studio</h3>
        <p class="body-6 text-secondary">Generate structured study notes, executive summaries, interactive quizzes, and practice questions.</p>
      </div>

      <form id="academic-form" class="grid-3" novalidate>
        <div class="field-group">
          <label class="title-4" for="acad-topic">Course or topic</label>
          <input id="acad-topic" class="input" type="text" value="Artificial Intelligence Foundations" placeholder="Enter topic">
          <span class="caption-4 field-error" id="acad-error">Enter a course or topic name.</span>
        </div>

        <div class="field-group">
          <label class="title-4" for="acad-mode">Material type</label>
          <select id="acad-mode" class="select">
            <option value="notes">Structured study notes</option>
            <option value="quiz">Interactive quiz</option>
            <option value="summary">Concise summary</option>
            <option value="practice">Practice questions</option>
          </select>
        </div>

        <div class="field-group">
          <label class="title-4" for="acad-level">Academic level</label>
          <select id="acad-level" class="select">
            <option value="Undergraduate">Undergraduate</option>
            <option value="Postgraduate">Postgraduate</option>
            <option value="First Year Foundation">First Year Foundation</option>
          </select>
        </div>

        <div style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-primary button-sm">
            <i class="ph ph-sparkle" aria-hidden="true"></i>
            <span>Generate study material</span>
          </button>
        </div>
      </form>

      <div id="academic-output" class="card-compact stack-200">
        <p class="body-6 text-muted">Choose a topic and material type above, then select Generate study material.</p>
      </div>
    </div>
  `;

  document.getElementById('academic-form').addEventListener('submit', e => {
    e.preventDefault();
    const topic = document.getElementById('acad-topic').value.trim();
    const err = document.getElementById('acad-error');
    if (!topic) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');

    const mode = document.getElementById('acad-mode').value;
    const level = document.getElementById('acad-level').value;
    const result = CampusAI.generateAcademicMaterial(topic, mode, level);
    const out = document.getElementById('academic-output');

    if (result.questions) {
      out.innerHTML = `
        <h4 class="title-2">${escapeHtml(result.title)}</h4>
        <div class="stack-200">
          ${result.questions.map((item, qi) => `
            <div class="card-inner-8 stack-100">
              <p class="body-4">${qi + 1}. ${escapeHtml(item.q)}</p>
              <div class="flex-row">
                ${item.options.map((opt, oi) => `
                  <button type="button" class="btn btn-secondary button-xsm quiz-opt" data-qi="${qi}" data-correct="${oi === item.answerIndex}">
                    ${escapeHtml(opt)}
                  </button>
                `).join('')}
              </div>
              <span class="caption-4 text-muted quiz-feedback" id="qf-${qi}">Select an answer to check.</span>
            </div>
          `).join('')}
        </div>
      `;
      out.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          const qi = btn.getAttribute('data-qi');
          const correct = btn.getAttribute('data-correct') === 'true';
          const fb = document.getElementById(`qf-${qi}`);
          fb.textContent = correct ? 'Correct answer verified.' : 'Incorrect choice. Review the core mechanism and try again.';
          fb.style.color = correct ? 'var(--status-good)' : 'var(--status-risk)';
        });
      });
    } else {
      out.innerHTML = `
        <h4 class="title-2">${escapeHtml(result.title)}</h4>
        <div class="stack-100">
          ${result.sections.map(s => `<p class="body-6 text-secondary">${escapeHtml(s)}</p>`).join('')}
        </div>
      `;
    }
  });
}

/* 3. Student Performance Analysis (with Add / Search / Update CRUD) */
function renderPerformance(panel, searchTerm = '') {
  const analysis = CampusAI.analyzePerformance(campusState.students);
  const filtered = campusState.students.filter(s =>
    `${s.id} ${s.name} ${s.department}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  panel.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h3 class="heading-5">Student Performance Analysis</h3>
          <p class="body-6 text-secondary">Add, search, update marks, and review AI cohort insights.</p>
        </div>
        <div class="flex-row">
          <span class="pill caption-4 font-mono">Avg Marks: ${analysis.avgMarks}%</span>
          <span class="pill caption-4 font-mono">At Risk: ${analysis.atRisk.length}</span>
        </div>
      </div>

      <div class="card-compact stack-100">
        <span class="caption-3 text-muted">AI COHORT INSIGHTS</span>
        ${analysis.insights.map(ins => `<p class="body-6 text-secondary">${escapeHtml(ins)}</p>`).join('')}
      </div>

      <div class="flex-between">
        <input type="search" id="perf-search" class="input" value="${escapeHtml(searchTerm)}" placeholder="Search by student ID, name, or department..." style="max-width: 340px;">
        <button type="button" id="toggle-add-student" class="btn btn-primary button-sm">
          <i class="ph ph-plus" aria-hidden="true"></i>
          <span>Add student</span>
        </button>
      </div>

      <form id="add-student-form" class="card-compact grid-3" style="display: none;" novalidate>
        <div class="field-group">
          <label class="caption-3" for="st-id">Student ID</label>
          <input id="st-id" class="input" type="text" placeholder="CS2499">
        </div>
        <div class="field-group">
          <label class="caption-3" for="st-name">Full name</label>
          <input id="st-name" class="input" type="text" placeholder="Priya Deshpande">
        </div>
        <div class="field-group">
          <label class="caption-3" for="st-dept">Department</label>
          <input id="st-dept" class="input" type="text" placeholder="Computer Science">
        </div>
        <div class="field-group">
          <label class="caption-3" for="st-att">Attendance (%)</label>
          <input id="st-att" class="input" type="number" min="0" max="100" step="0.1" value="84.5">
        </div>
        <div class="field-group">
          <label class="caption-3" for="st-marks">Marks (%)</label>
          <input id="st-marks" class="input" type="number" min="0" max="100" step="0.1" value="81.0">
        </div>
        <div class="field-group" style="justify-content: flex-end;">
          <button type="submit" class="btn btn-primary button-sm">Save student record</button>
        </div>
        <span class="caption-4 field-error" id="st-error" style="grid-column: 1 / -1;">Fill in ID, name, department, and valid percentages (0 to 100).</span>
      </form>

      ${filtered.length ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="caption-3">ID</th>
                <th class="caption-3">Student</th>
                <th class="caption-3">Department</th>
                <th class="caption-3">Attendance</th>
                <th class="caption-3">Marks</th>
                <th class="caption-3">Standing</th>
                <th class="caption-3">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => {
                const risk = s.marks < 65 || s.attendance < 75;
                return `
                  <tr>
                    <td class="caption-2 font-mono">${escapeHtml(s.id)}</td>
                    <td class="body-5">${escapeHtml(s.name)}</td>
                    <td class="caption-2 text-secondary">${escapeHtml(s.department)}</td>
                    <td class="caption-2 font-mono">${s.attendance}%</td>
                    <td class="caption-2 font-mono">${s.marks}%</td>
                    <td><span class="pill caption-4 ${risk ? 'pill-risk' : 'pill-good'}">${risk ? 'Needs review' : 'On track'}</span></td>
                    <td>
                      <button type="button" class="btn btn-secondary button-xsm boost-marks" data-id="${escapeHtml(s.id)}">Add 2% marks</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="card-compact stack-100">
          <p class="title-4">No matching student records</p>
          <p class="body-6 text-secondary">Clear your search filter or add a new student profile above.</p>
        </div>
      `}
    </div>
  `;

  document.getElementById('perf-search').addEventListener('input', e => {
    renderPerformance(panel, e.target.value);
  });

  document.getElementById('toggle-add-student').addEventListener('click', () => {
    const f = document.getElementById('add-student-form');
    f.style.display = f.style.display === 'none' ? 'grid' : 'none';
  });

  document.getElementById('add-student-form').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('st-id').value.trim();
    const name = document.getElementById('st-name').value.trim();
    const dept = document.getElementById('st-dept').value.trim();
    const att = Number(document.getElementById('st-att').value);
    const marks = Number(document.getElementById('st-marks').value);
    const err = document.getElementById('st-error');

    if (!id || !name || !dept || Number.isNaN(att) || Number.isNaN(marks) || att < 0 || att > 100 || marks < 0 || marks > 100) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');
    campusState.students.unshift({
      id,
      name,
      department: dept,
      semester: 5,
      attendance: Number(att.toFixed(1)),
      marks: Number(marks.toFixed(1)),
      skills: ['Python', 'Data Analysis'],
      interests: 'Software Systems'
    });
    saveCampusData(campusState);
    syncHeroStats();
    renderPerformance(panel, searchTerm);
  });

  panel.querySelectorAll('.boost-marks').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = campusState.students.find(s => s.id === btn.getAttribute('data-id'));
      if (target) {
        target.marks = Number(Math.min(100, target.marks + 2).toFixed(1));
        saveCampusData(campusState);
        renderPerformance(panel, searchTerm);
      }
    });
  });
}

/* 4. Attendance Analysis */
function renderAttendance(panel) {
  const report = CampusAI.analyzeAttendance(campusState.students, 75);

  panel.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h3 class="heading-5">Attendance Analysis & Early Warning</h3>
          <p class="body-6 text-secondary">Tracks semester attendance against the 75% requirement and calculates recovery classes.</p>
        </div>
        <span class="pill caption-4 pill-warn">${report.low.length} below threshold</span>
      </div>

      <div class="stack-200">
        ${campusState.students.map(s => `
          <div class="card-compact stack-100">
            <div class="flex-between">
              <span class="body-4">${escapeHtml(s.name)} <span class="caption-2 font-mono text-muted">(${escapeHtml(s.id)})</span></span>
              <div class="flex-row">
                <span class="caption-2 font-mono">${s.attendance}%</span>
                <button type="button" class="btn btn-secondary button-xsm mark-present" data-id="${escapeHtml(s.id)}">Log present (+1.5%)</button>
              </div>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${s.attendance}%; background-color: ${s.attendance < 75 ? 'var(--status-risk)' : 'var(--status-good)'};"></div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card-compact stack-200">
        <span class="caption-3 text-muted">AI RECOVERY RECOMMENDATIONS</span>
        ${report.recommendations.length
          ? report.recommendations.map(r => `<p class="body-6 text-secondary">${escapeHtml(r.notice)}</p>`).join('')
          : '<p class="body-6 text-secondary">Every student meets the 75% attendance requirement.</p>'}
      </div>
    </div>
  `;

  panel.querySelectorAll('.mark-present').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = campusState.students.find(s => s.id === btn.getAttribute('data-id'));
      if (target) {
        target.attendance = Number(Math.min(100, target.attendance + 1.5).toFixed(1));
        saveCampusData(campusState);
        syncHeroStats();
        renderAttendance(panel);
      }
    });
  });
}

/* 5. Feedback Analysis */
function renderFeedback(panel) {
  const analysis = CampusAI.analyzeFeedback(campusState.feedback);

  panel.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h3 class="heading-5">Student Feedback Analysis</h3>
          <p class="body-6 text-secondary">Submit campus feedback and inspect AI clustered recurring issues.</p>
        </div>
        <div class="flex-row">
          <span class="pill caption-4 font-mono">Avg Rating: ${analysis.avgRating} / 5</span>
          <span class="pill caption-4 pill-risk">Issues Flagged: ${analysis.negativeCount}</span>
        </div>
      </div>

      <div class="card-compact stack-100">
        <span class="caption-3 text-muted">TOP RECURRING ISSUES DETECTED</span>
        ${analysis.topIssues.length
          ? analysis.topIssues.map(i => `<p class="body-6 text-secondary"><strong>${escapeHtml(i.category)} (${i.count} reports):</strong> ${escapeHtml(i.action)}</p>`).join('')
          : '<p class="body-6 text-secondary">No critical negative clusters detected.</p>'}
      </div>

      <form id="feedback-form" class="card-compact grid-3" novalidate>
        <div class="field-group">
          <label class="caption-3" for="fb-cat">Category</label>
          <select id="fb-cat" class="select">
            <option value="Wi-Fi and IT">Wi-Fi and IT</option>
            <option value="Facilities">Facilities</option>
            <option value="Teaching">Teaching</option>
            <option value="Library">Library</option>
          </select>
        </div>
        <div class="field-group">
          <label class="caption-3" for="fb-rating">Rating (1 to 5)</label>
          <select id="fb-rating" class="select">
            <option value="5">5 (Excellent)</option>
            <option value="4">4 (Good)</option>
            <option value="3">3 (Neutral)</option>
            <option value="2">2 (Needs attention)</option>
            <option value="1">1 (Critical issue)</option>
          </select>
        </div>
        <div class="field-group">
          <label class="caption-3" for="fb-comment">Feedback comment</label>
          <input id="fb-comment" class="input" type="text" placeholder="Describe your experience...">
        </div>
        <div style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-primary button-sm">Submit feedback</button>
          <span class="caption-4 field-error mt-200" id="fb-error">Please enter a feedback comment.</span>
        </div>
      </form>

      <div class="stack-100">
        ${campusState.feedback.map(f => `
          <div class="card-compact flex-between">
            <div class="stack-100">
              <span class="caption-3">${escapeHtml(f.category)} | Rating ${f.rating}/5</span>
              <p class="body-6 text-secondary">${escapeHtml(f.comment)}</p>
            </div>
            <span class="caption-4 font-mono text-muted">${escapeHtml(f.date)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  document.getElementById('feedback-form').addEventListener('submit', e => {
    e.preventDefault();
    const comment = document.getElementById('fb-comment').value.trim();
    const err = document.getElementById('fb-error');
    if (!comment) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');
    campusState.feedback.unshift({
      id: `FB${Date.now()}`,
      student: activeRole,
      category: document.getElementById('fb-cat').value,
      rating: Number(document.getElementById('fb-rating').value),
      comment,
      date: '2026-11-27'
    });
    saveCampusData(campusState);
    syncHeroStats();
    renderFeedback(panel);
  });
}

/* 6. Event Management */
function renderEvents(panel, search = '') {
  const list = campusState.events.filter(ev =>
    `${ev.title} ${ev.venue} ${ev.organizer}`.toLowerCase().includes(search.toLowerCase())
  );

  panel.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h3 class="heading-5">Campus Event Management</h3>
          <p class="body-6 text-secondary">Create event announcements, manage schedules, and track student registrations.</p>
        </div>
        <input type="search" id="evt-search" class="input" value="${escapeHtml(search)}" placeholder="Search events..." style="max-width: 260px;">
      </div>

      <form id="event-form" class="card-compact grid-3" novalidate>
        <div class="field-group">
          <label class="caption-3" for="ev-title">Event title</label>
          <input id="ev-title" class="input" type="text" placeholder="Cloud Architecture Seminar">
        </div>
        <div class="field-group">
          <label class="caption-3" for="ev-date">Date</label>
          <input id="ev-date" class="input" type="date" value="2026-12-20">
        </div>
        <div class="field-group">
          <label class="caption-3" for="ev-venue">Venue</label>
          <input id="ev-venue" class="input" type="text" placeholder="AI Compute Lab 1">
        </div>
        <div style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-primary button-sm">Publish event</button>
          <span class="caption-4 field-error mt-200" id="ev-error">Provide event title, date, and venue.</span>
        </div>
      </form>

      <div class="grid-2">
        ${list.map(ev => `
          <article class="card-compact stack-200">
            <div class="flex-between">
              <span class="caption-3 text-muted">${escapeHtml(ev.organizer)}</span>
              <span class="pill caption-4 font-mono">${ev.registered} / ${ev.capacity}</span>
            </div>
            <h4 class="title-3">${escapeHtml(ev.title)}</h4>
            <p class="body-6 text-secondary">${escapeHtml(ev.description)}</p>
            <div class="flex-between">
              <span class="caption-2 font-mono text-muted">${escapeHtml(ev.date)} | ${escapeHtml(ev.venue)}</span>
              <button type="button" class="btn btn-secondary button-xsm reg-evt" data-id="${escapeHtml(ev.id)}" ${ev.registered >= ev.capacity ? 'disabled' : ''}>
                ${ev.registered >= ev.capacity ? 'Full' : 'Register'}
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;

  document.getElementById('evt-search').addEventListener('input', e => renderEvents(panel, e.target.value));

  document.getElementById('event-form').addEventListener('submit', e => {
    e.preventDefault();
    const title = document.getElementById('ev-title').value.trim();
    const date = document.getElementById('ev-date').value;
    const venue = document.getElementById('ev-venue').value.trim();
    const err = document.getElementById('ev-error');
    if (!title || !date || !venue) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');
    campusState.events.unshift({
      id: `EVT${Date.now()}`,
      title,
      date,
      time: '10:00 AM',
      venue,
      organizer: activeRole,
      registered: 1,
      capacity: 100,
      description: `Scheduled by ${activeRole} via CampusOS Event Management.`
    });
    saveCampusData(campusState);
    renderEvents(panel, search);
  });

  panel.querySelectorAll('.reg-evt').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = campusState.events.find(ev => ev.id === btn.getAttribute('data-id'));
      if (target && target.registered < target.capacity) {
        target.registered += 1;
        saveCampusData(campusState);
        renderEvents(panel, search);
      }
    });
  });
}

/* 7. Career Guidance */
function renderCareer(panel) {
  panel.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h3 class="heading-5">AI Career Guidance</h3>
        <p class="body-6 text-secondary">Match student skills, interests, and academic standing to career pathways and campus prep steps.</p>
      </div>

      <form id="career-form" class="grid-3" novalidate>
        <div class="field-group">
          <label class="caption-3" for="car-skills">Key skills</label>
          <input id="car-skills" class="input" type="text" value="Python, Machine Learning, SQL">
        </div>
        <div class="field-group">
          <label class="caption-3" for="car-interests">Interests</label>
          <input id="car-interests" class="input" type="text" value="Applied AI and Data Engineering">
        </div>
        <div class="field-group">
          <label class="caption-3" for="car-marks">Current average (%)</label>
          <input id="car-marks" class="input" type="number" min="0" max="100" value="86">
        </div>
        <div style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-primary button-sm">Recommend career pathways</button>
          <span class="caption-4 field-error mt-200" id="car-error">Enter at least one skill and interest.</span>
        </div>
      </form>

      <div id="career-output" class="stack-200"></div>
    </div>
  `;

  const runCareer = () => {
    const skills = document.getElementById('car-skills').value.trim();
    const interests = document.getElementById('car-interests').value.trim();
    const marks = document.getElementById('car-marks').value;
    const err = document.getElementById('car-error');

    if (!skills || !interests) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');

    const recs = CampusAI.recommendCareers(skills, interests, marks);
    document.getElementById('career-output').innerHTML = recs.map(r => `
      <article class="card-compact stack-100">
        <div class="flex-between">
          <h4 class="title-2">${escapeHtml(r.role)}</h4>
          <span class="pill caption-4 pill-good font-mono">${escapeHtml(r.fit)}</span>
        </div>
        <p class="body-6 text-secondary">${escapeHtml(r.reason)}</p>
        <p class="caption-2"><strong>Recommended next step:</strong> ${escapeHtml(r.nextSteps)}</p>
      </article>
    `).join('');
  };

  document.getElementById('career-form').addEventListener('submit', e => {
    e.preventDefault();
    runCareer();
  });
  runCareer();
}

/* 8. Resource Management */
function renderResources(panel, filter = '') {
  const list = campusState.resources.filter(r =>
    `${r.name} ${r.type} ${r.status}`.toLowerCase().includes(filter.toLowerCase())
  );

  panel.innerHTML = `
    <div class="stack-300">
      <div class="flex-between">
        <div class="stack-100">
          <h3 class="heading-5">Campus Resource Management</h3>
          <p class="body-6 text-secondary">Add, search, and toggle booking status for classrooms, labs, and equipment.</p>
        </div>
        <input type="search" id="res-search" class="input" value="${escapeHtml(filter)}" placeholder="Search resources..." style="max-width: 260px;">
      </div>

      <form id="resource-form" class="card-compact grid-3" novalidate>
        <div class="field-group">
          <label class="caption-3" for="res-name">Resource name</label>
          <input id="res-name" class="input" type="text" placeholder="Robotics Lab 2">
        </div>
        <div class="field-group">
          <label class="caption-3" for="res-type">Type</label>
          <select id="res-type" class="select">
            <option value="Classroom">Classroom</option>
            <option value="Laboratory">Laboratory</option>
            <option value="Equipment">Equipment</option>
            <option value="Auditorium">Auditorium</option>
          </select>
        </div>
        <div class="field-group">
          <label class="caption-3" for="res-cap">Capacity</label>
          <input id="res-cap" class="input" type="number" min="1" value="36">
        </div>
        <div style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-primary button-sm">Add resource</button>
          <span class="caption-4 field-error mt-200" id="res-error">Provide a valid resource name and capacity.</span>
        </div>
      </form>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="caption-3">Resource</th>
              <th class="caption-3">Type</th>
              <th class="caption-3">Capacity</th>
              <th class="caption-3">Status</th>
              <th class="caption-3">Next Slot</th>
              <th class="caption-3">Action</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => {
              const cls = r.status === 'Available' ? 'pill-good' : r.status === 'Booked' ? 'pill-warn' : 'pill-risk';
              return `
                <tr>
                  <td class="body-5">${escapeHtml(r.name)}</td>
                  <td class="caption-2 text-secondary">${escapeHtml(r.type)}</td>
                  <td class="caption-2 font-mono">${r.capacity}</td>
                  <td><span class="pill caption-4 ${cls}">${escapeHtml(r.status)}</span></td>
                  <td class="caption-2 text-muted">${escapeHtml(r.nextSlot)}</td>
                  <td>
                    <button type="button" class="btn btn-secondary button-xsm toggle-res" data-id="${escapeHtml(r.id)}">
                      ${r.status === 'Available' ? 'Book slot' : 'Mark available'}
                    </button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('res-search').addEventListener('input', e => renderResources(panel, e.target.value));

  document.getElementById('resource-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('res-name').value.trim();
    const type = document.getElementById('res-type').value;
    const cap = Number(document.getElementById('res-cap').value);
    const err = document.getElementById('res-error');

    if (!name || Number.isNaN(cap) || cap < 1) {
      err.classList.add('is-visible');
      return;
    }
    err.classList.remove('is-visible');
    campusState.resources.unshift({
      id: `RES${Date.now()}`,
      name,
      type,
      capacity: cap,
      status: 'Available',
      custodian: activeRole,
      nextSlot: 'Immediate Booking'
    });
    saveCampusData(campusState);
    syncHeroStats();
    renderResources(panel, filter);
  });

  panel.querySelectorAll('.toggle-res').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = campusState.resources.find(r => r.id === btn.getAttribute('data-id'));
      if (target) {
        target.status = target.status === 'Available' ? 'Booked' : 'Available';
        saveCampusData(campusState);
        syncHeroStats();
        renderResources(panel, filter);
      }
    });
  });
}

/* 9. AI Content Studio */
function renderContentStudio(panel) {
  panel.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h3 class="heading-5">AI Content Generation Studio</h3>
        <p class="body-6 text-secondary">Draft assignments, official campus announcements, quizzes, and executive reports with automatic privacy checks.</p>
      </div>

      <form id="content-form" class="grid-3" novalidate>
        <div class="field-group">
          <label class="caption-3" for="cnt-type">Document type</label>
          <select id="cnt-type" class="select">
            <option value="assignment">Assignment brief</option>
            <option value="announcement">Campus announcement</option>
            <option value="quiz">Quick assessment</option>
            <option value="report">Executive report</option>
          </select>
        </div>
        <div class="field-group">
          <label class="caption-3" for="cnt-topic">Topic or subject</label>
          <input id="cnt-topic" class="input" type="text" value="Smart Campus Energy Audit">
        </div>
        <div class="field-group">
          <label class="caption-3" for="cnt-aud">Target audience</label>
          <input id="cnt-aud" class="input" type="text" value="Undergraduate Engineering Students">
        </div>
        <div style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-primary button-sm">Generate draft</button>
        </div>
      </form>

      <div class="stack-100">
        <label class="caption-3" for="cnt-output">Generated draft (editable)</label>
        <textarea id="cnt-output" class="textarea font-mono" rows="8"></textarea>
        <div id="cnt-audit" class="caption-2 text-secondary"></div>
      </div>
    </div>
  `;

  const generate = () => {
    const docType = document.getElementById('cnt-type').value;
    const topic = document.getElementById('cnt-topic').value;
    const aud = document.getElementById('cnt-aud').value;
    const draft = CampusAI.generateContent(docType, topic, aud);
    const outEl = document.getElementById('cnt-output');
    outEl.value = draft;
    const audit = CampusAI.auditContent(draft);
    document.getElementById('cnt-audit').textContent = audit.notice;
  };

  document.getElementById('content-form').addEventListener('submit', e => {
    e.preventDefault();
    generate();
  });
  generate();
}

/* 10. Responsible AI Usage */
function renderResponsibleAI(panel) {
  panel.innerHTML = `
    <div class="stack-300">
      <div class="stack-100">
        <h3 class="heading-5">Responsible AI Governance & Privacy Scanner</h3>
        <p class="body-6 text-secondary">Verify drafts for personal data exposure, fairness, and human oversight before sharing across campus.</p>
      </div>

      <div class="grid-2">
        <article class="card-compact stack-100">
          <span class="caption-3 text-muted">CORE PRINCIPLE 01</span>
          <h4 class="title-3">Human in the loop verification</h4>
          <p class="body-6 text-secondary">AI recommendations never alter official grades, attendance standing, or disciplinary records without faculty approval.</p>
        </article>
        <article class="card-compact stack-100">
          <span class="caption-3 text-muted">CORE PRINCIPLE 02</span>
          <h4 class="title-3">Zero personal data leakage</h4>
          <p class="body-6 text-secondary">Prompts and announcements are scanned locally for email addresses and phone numbers before publication.</p>
        </article>
      </div>

      <form id="rai-form" class="stack-200" novalidate>
        <label class="title-4" for="rai-text">Test any announcement or prompt for privacy risks</label>
        <textarea id="rai-text" class="textarea" placeholder="Paste text here to scan for personal emails or phone numbers...">Reminder: Contact coordinator@campus.edu or 9876543210 for lab keys.</textarea>
        <div>
          <button type="submit" class="btn btn-primary button-sm">Run responsible AI audit</button>
        </div>
      </form>

      <div id="rai-result" class="card-compact stack-100"></div>
    </div>
  `;

  const runAudit = () => {
    const txt = document.getElementById('rai-text').value;
    const res = CampusAI.auditContent(txt);
    const box = document.getElementById('rai-result');
    box.innerHTML = `
      <div class="flex-between">
        <span class="title-4">Audit Result</span>
        <span class="pill caption-4 ${res.safe ? 'pill-good' : 'pill-risk'}">${res.safe ? 'Passed privacy check' : 'Action required'}</span>
      </div>
      ${res.issues.length
        ? res.issues.map(i => `<p class="body-6" style="color: var(--status-risk);">${escapeHtml(i)}</p>`).join('')
        : '<p class="body-6" style="color: var(--status-good);">No personal email addresses or ten digit phone numbers detected.</p>'}
      <p class="caption-2 text-muted">${escapeHtml(res.notice)}</p>
    `;
  };

  document.getElementById('rai-form').addEventListener('submit', e => {
    e.preventDefault();
    runAudit();
  });
  runAudit();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* --------------------------------------------------------------------------
   Top-Left Auth (Staff / Student) & Launch Workspace in New Page (MongoDB)
   -------------------------------------------------------------------------- */
function initAuthAndWorkspaceLaunch() {
  const loginBtn = document.getElementById('top-login-btn');
  const loginLabel = document.getElementById('top-login-label');
  const launchBtn = document.getElementById('top-launch-btn');
  const logoutBtn = document.getElementById('top-logout-btn');
  const modal = document.getElementById('auth-modal');
  const closeBtn = document.getElementById('close-auth-modal-btn');
  const subtitle = document.getElementById('auth-modal-subtitle');
  const form = document.getElementById('auth-form');
  const errorMsg = document.getElementById('auth-error-msg');
  const registerFields = document.getElementById('auth-register-fields');
  const submitBtn = document.getElementById('auth-submit-btn');

  if (!loginBtn || !launchBtn || !modal) return;

  let currentUser = null;
  let authRole = 'student';
  let authMode = 'login';
  let pendingWorkspaceLaunch = false;

  const updateTopBar = () => {
    if (currentUser) {
      const roleTag = currentUser.role === 'staff' ? 'Staff' : 'Student';
      loginLabel.textContent = `${currentUser.name} (${roleTag})`;
      logoutBtn.style.display = 'inline-flex';
    } else {
      loginLabel.textContent = 'Login (Staff / Student)';
      logoutBtn.style.display = 'none';
    }
  };

  const openWorkspaceNewPage = () => {
    const win = window.open('workspace.html', '_blank', 'noopener');
    if (!win) {
      window.location.href = 'workspace.html';
    }
  };

  const openAuthModal = (promptText) => {
    errorMsg.style.display = 'none';
    if (promptText) {
      subtitle.textContent = promptText;
    } else {
      subtitle.textContent = 'Sign in as Staff or Student to launch your workspace.';
    }
    modal.classList.add('is-open');
  };

  const closeAuthModal = () => {
    modal.classList.remove('is-open');
    pendingWorkspaceLaunch = false;
  };

  const syncSession = async () => {
    const token = localStorage.getItem('campusos_token');
    if (!token) {
      currentUser = null;
      updateTopBar();
      return;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        currentUser = data.user;
        localStorage.setItem('campusos_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('campusos_token');
        localStorage.removeItem('campusos_user');
        currentUser = null;
      }
    } catch {
      currentUser = null;
    }
    updateTopBar();
  };

  const handleLaunchClick = async () => {
    await syncSession();
    if (currentUser) {
      openWorkspaceNewPage();
    } else {
      pendingWorkspaceLaunch = true;
      openAuthModal('Please sign in as Staff or Student first to launch your workspace.');
    }
  };

  loginBtn.addEventListener('click', () => {
    pendingWorkspaceLaunch = false;
    openAuthModal('Sign in or create a Staff / Student account stored in MongoDB.');
  });

  launchBtn.addEventListener('click', handleLaunchClick);
  document.querySelectorAll('.js-launch-workspace').forEach(btn => {
    btn.addEventListener('click', handleLaunchClick);
  });

  logoutBtn.addEventListener('click', async () => {
    const token = localStorage.getItem('campusos_token');
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    localStorage.removeItem('campusos_token');
    localStorage.removeItem('campusos_user');
    currentUser = null;
    updateTopBar();
  });

  closeBtn.addEventListener('click', closeAuthModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeAuthModal();
  });

  modal.querySelectorAll('[data-auth-role]').forEach(btn => {
    btn.addEventListener('click', () => {
      authRole = btn.dataset.authRole;
      modal.querySelectorAll('[data-auth-role]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  modal.querySelectorAll('[data-auth-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      authMode = btn.dataset.authMode;
      modal.querySelectorAll('[data-auth-mode]').forEach(b => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.classList.toggle('btn-secondary', active);
        b.classList.toggle('btn-ghost', !active);
      });
      registerFields.style.display = authMode === 'register' ? 'flex' : 'none';
      submitBtn.querySelector('span').textContent = authMode === 'register' ? 'Create Account & Continue' : 'Sign In';
      errorMsg.style.display = 'none';
    });
  });

  document.getElementById('demo-student-fill').addEventListener('click', () => {
    authRole = 'student';
    modal.querySelectorAll('[data-auth-role]').forEach(b => b.classList.toggle('is-active', b.dataset.authRole === 'student'));
    document.getElementById('auth-email').value = 'Dhanyathasm@gmail.com';
    document.getElementById('auth-password').value = 'student123';
  });

  document.getElementById('demo-staff-fill').addEventListener('click', () => {
    authRole = 'staff';
    modal.querySelectorAll('[data-auth-role]').forEach(b => b.classList.toggle('is-active', b.dataset.authRole === 'staff'));
    document.getElementById('auth-email').value = 'Tanushree@gmu.ac.in';
    document.getElementById('auth-password').value = 'staff123';
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    errorMsg.style.display = 'none';

    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    const name = document.getElementById('auth-name').value.trim();
    const userId = document.getElementById('auth-userid').value.trim();
    const department = document.getElementById('auth-dept').value.trim();

    const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const payload =
      authMode === 'register'
        ? { name, email, password, role: authRole, userId, department }
        : { email, password, role: authRole };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        errorMsg.textContent = data.error || 'Authentication failed.';
        errorMsg.style.display = 'block';
        return;
      }

      localStorage.setItem('campusos_token', data.token);
      localStorage.setItem('campusos_user', JSON.stringify(data.user));
      currentUser = data.user;
      updateTopBar();

      const shouldLaunch = pendingWorkspaceLaunch;
      closeAuthModal();
      if (shouldLaunch) {
        openWorkspaceNewPage();
      }
    } catch {
      errorMsg.textContent = 'Unable to reach CampusOS server. Make sure the Node server is running.';
      errorMsg.style.display = 'block';
    }
  });

  syncSession();
}
