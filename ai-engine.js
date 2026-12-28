/* ==========================================================================
   CampusOS AI Engine
   Unified client side intelligence across all 10 campus modules.
   ========================================================================== */

const CampusAI = {
  /* 1. AI Chatbot: Answers questions about courses, campus, and administration */
  answerQuery(query, state, role) {
    const q = query.toLowerCase().trim();
    const lowAttendance = state.students.filter(s => s.attendance < 75);
    const availableRes = state.resources.filter(r => r.status === 'Available');

    if (q.includes('attendance') || q.includes('75') || q.includes('low')) {
      const names = lowAttendance.map(s => `${s.name} (${s.attendance}%)`).join(', ');
      return {
        answer: `Campus policy requires at least 75% attendance per semester. Currently ${lowAttendance.length} students are below threshold: ${names || 'none'}. Students between 65% and 74.9% may apply for medical or academic condonation through the Faculty Advisor desk.`,
        source: 'Attendance Policy & Live Roster',
        confidence: 'High'
      };
    }

    if (q.includes('course') || q.includes('schedule') || q.includes('class') || q.includes('cs301') || q.includes('faculty')) {
      const list = state.courses.map(c => `${c.code} ${c.title} with ${c.faculty} (${c.schedule}, ${c.room})`).join(' | ');
      return {
        answer: `Active courses this term (${state.courses.length} total): ${list}.`,
        source: 'Academic Timetable Registry',
        confidence: 'High'
      };
    }

    if (q.includes('event') || q.includes('hackathon') || q.includes('workshop') || q.includes('seminar')) {
      const evts = state.events.map(e => `${e.title} on ${e.date} at ${e.time} in ${e.venue} (${e.registered}/${e.capacity} registered)`).join(' | ');
      return {
        answer: `Upcoming campus events: ${evts}. You can register or publish new events inside the Event Management tab.`,
        source: 'Campus Events Calendar',
        confidence: 'High'
      };
    }

    if (q.includes('lab') || q.includes('room') || q.includes('resource') || q.includes('equipment') || q.includes('book')) {
      const resList = availableRes.map(r => `${r.name} (${r.type}, capacity ${r.capacity}, next slot ${r.nextSlot})`).join(' | ');
      return {
        answer: `There are ${availableRes.length} resources available right now: ${resList}.`,
        source: 'Campus Resource Inventory',
        confidence: 'High'
      };
    }

    if (q.includes('exam') || q.includes('grade') || q.includes('marks') || q.includes('gpa')) {
      const avgMarks = (state.students.reduce((acc, s) => acc + s.marks, 0) / state.students.length).toFixed(1);
      return {
        answer: `Current cohort average score is ${avgMarks}%. End semester examinations begin December 18, 2026. Hall tickets unlock automatically for students meeting the 75% attendance requirement.`,
        source: 'Examination & Performance Cell',
        confidence: 'Medium'
      };
    }

    return {
      answer: `Viewing as ${role}. I can look up live course schedules, attendance thresholds, available labs and classrooms, upcoming campus events, or student performance summaries. Try asking about "low attendance", "available labs", "course schedule", or "upcoming events".`,
      source: 'CampusOS Assistant',
      confidence: 'Medium'
    };
  },

  /* 2. Academic Assistance: Notes, Quizzes, Summaries, Practice Questions */
  generateAcademicMaterial(topic, mode, level) {
    const cleanTopic = topic.trim() || 'Artificial Intelligence Foundations';
    const difficulty = level || 'Undergraduate';

    if (mode === 'notes') {
      return {
        title: `Structured Study Notes: ${cleanTopic}`,
        sections: [
          `1. Core Definition (${difficulty}): ${cleanTopic} focuses on systematic problem modeling, algorithmic reasoning, and measurable evaluation against real campus or industry constraints.`,
          `2. Key Mechanisms: Identify inputs, state representation, objective function, and validation metrics before selecting an implementation strategy.`,
          `3. Common Pitfalls: Overfitting to small sample sets, ignoring edge cases in noisy inputs, and skipping baseline comparisons.`,
          `4. Exam Checklist: Be ready to compare time complexity, accuracy tradeoffs, and one practical deployment scenario.`
        ]
      };
    }

    if (mode === 'summary') {
      return {
        title: `Executive Summary: ${cleanTopic}`,
        sections: [
          `Overview: ${cleanTopic} connects theoretical foundations with applied system design for ${difficulty} learners.`,
          `Three Takeaways: First, clear problem framing reduces downstream errors. Second, empirical validation matters more than complexity. Third, ethical safeguards ensure reliable adoption.`,
          `Recommended Next Step: Complete the five question self check quiz and review lab exercises.`
        ]
      };
    }

    if (mode === 'quiz') {
      return {
        title: `Practice Quiz: ${cleanTopic} (${difficulty})`,
        questions: [
          { q: `Which metric best evaluates a predictive model in ${cleanTopic} when classes are imbalanced?`, options: ['Raw accuracy only', 'Precision, Recall, and F1 score', 'Training duration', 'File size'], answerIndex: 1 },
          { q: `What is the primary purpose of a validation split in ${cleanTopic}?`, options: ['Increase training speed', 'Detect overfitting before final testing', 'Remove missing labels', 'Compress storage'], answerIndex: 1 },
          { q: `Why is human review required in campus AI decisions?`, options: ['To slow down workflows', 'To verify fairness, context, and accountability', 'To replace all software', 'To avoid documentation'], answerIndex: 1 }
        ]
      };
    }

    return {
      title: `Practice Questions: ${cleanTopic}`,
      sections: [
        `Q1 (Conceptual): Explain the core tradeoff involved in ${cleanTopic} using a concrete ${difficulty} example.`,
        `Q2 (Applied): Design a three step workflow applying ${cleanTopic} to solve a campus scheduling bottleneck.`,
        `Q3 (Critical Thinking): Identify two failure modes in ${cleanTopic} and describe how you would test for them.`
      ]
    };
  },

  /* 3. Student Performance Analysis */
  analyzePerformance(students) {
    if (!students.length) {
      return { avgMarks: 0, avgAttendance: 0, topPerformers: [], atRisk: [], insights: [] };
    }
    const avgMarks = Number((students.reduce((s, x) => s + x.marks, 0) / students.length).toFixed(1));
    const avgAttendance = Number((students.reduce((s, x) => s + x.attendance, 0) / students.length).toFixed(1));
    const topPerformers = [...students].sort((a, b) => b.marks - a.marks).slice(0, 3);
    const atRisk = students.filter(s => s.marks < 65 || s.attendance < 75);

    const insights = [
      `Cohort average stands at ${avgMarks}% marks with ${avgAttendance}% average attendance across ${students.length} tracked students.`,
      `Correlation check: Students with attendance above 85% average ${(students.filter(s => s.attendance >= 85).reduce((a, b) => a + b.marks, 0) / Math.max(1, students.filter(s => s.attendance >= 85).length)).toFixed(1)}% marks.`,
      atRisk.length
        ? `${atRisk.length} students require faculty mentoring due to marks below 65% or attendance below 75%.`
        : 'All tracked students currently meet both attendance and academic standing thresholds.'
    ];

    return { avgMarks, avgAttendance, topPerformers, atRisk, insights };
  },

  /* 4. Attendance Analysis */
  analyzeAttendance(students, threshold = 75) {
    const low = students.filter(s => s.attendance < threshold);
    const healthy = students.filter(s => s.attendance >= threshold);
    const recommendations = low.map(s => {
      const deficit = (threshold - s.attendance).toFixed(1);
      const classesNeeded = Math.max(2, Math.ceil((threshold - s.attendance) * 0.6));
      return {
        student: s,
        deficit,
        classesNeeded,
        notice: `${s.name} (${s.id}) is at ${s.attendance}%, ${deficit}% below the ${threshold}% requirement. Attending the next ${classesNeeded} consecutive sessions restores compliance.`
      };
    });

    return { low, healthy, recommendations };
  },

  /* 5. Feedback Analysis */
  analyzeFeedback(feedbackList) {
    if (!feedbackList.length) {
      return { avgRating: 0, negativeCount: 0, positiveCount: 0, topIssues: [] };
    }
    const avgRating = Number((feedbackList.reduce((a, f) => a + f.rating, 0) / feedbackList.length).toFixed(2));
    const negative = feedbackList.filter(f => f.rating <= 2);
    const positive = feedbackList.filter(f => f.rating >= 4);

    const byCategory = {};
    negative.forEach(item => {
      byCategory[item.category] = (byCategory[item.category] || 0) + 1;
    });

    const topIssues = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({
        category,
        count,
        action: category === 'Wi-Fi and IT'
          ? 'Schedule access point load audit in Hostel Block C and optimize portal session timeouts.'
          : category === 'Facilities'
            ? 'Dispatch Campus Facilities team to inspect projector and HVAC maintenance in Block B.'
            : 'Coordinate department review with student representatives.'
      }));

    return {
      avgRating,
      negativeCount: negative.length,
      positiveCount: positive.length,
      topIssues
    };
  },

  /* 7. Career Guidance */
  recommendCareers(skillsText, interestText, gpaOrMarks) {
    const combined = `${skillsText} ${interestText}`.toLowerCase();
    const score = Number(gpaOrMarks) || 78;
    const pathways = [
      {
        match: ['python', 'machine learning', 'ai', 'data', 'sql', 'bioinformatics', 'r'],
        role: 'Machine Learning and Data Engineer',
        fit: score >= 80 ? '92% Match' : '84% Match',
        reason: 'Strong alignment with quantitative modeling, Python tooling, and analytical workflows.',
        nextSteps: 'Build two end to end portfolio projects, complete CS301 capstone, and join the AI Systems Hackathon.'
      },
      {
        match: ['javascript', 'ui', 'react', 'design', 'frontend', 'product'],
        role: 'Product Frontend Engineer',
        fit: '89% Match',
        reason: 'Matches interface engineering, accessibility, and interactive web architecture skills.',
        nextSteps: 'Ship a documented design system case study and attend the Placement Readiness Clinic.'
      },
      {
        match: ['c++', 'embedded', 'pcb', 'robotics', 'iot', 'cad', 'matlab', 'thermal'],
        role: 'Embedded Systems and Simulation Engineer',
        fit: '87% Match',
        reason: 'Direct fit for hardware interfacing, control loops, and physical system modeling.',
        nextSteps: 'Book the Electronics Prototyping Bench and enroll in the Embedded Robotics Workshop.'
      },
      {
        match: ['cloud', 'docker', 'distributed', 'reliability', 'linux'],
        role: 'Cloud Infrastructure and SRE',
        fit: '90% Match',
        reason: 'Fits automation, container orchestration, and resilient backend operations.',
        nextSteps: 'Practice container deployment labs in AI Compute Lab 1 and prepare system design notes.'
      }
    ];

    const matched = pathways.filter(p => p.match.some(k => combined.includes(k)));
    if (matched.length) return matched;

    return [
      {
        role: 'Technical Solutions Analyst',
        fit: '81% Match',
        reason: 'Broad foundation suited for cross functional software, operations, and campus consulting roles.',
        nextSteps: 'Select one technical specialization track and schedule a Career Cell mentoring session.'
      }
    ];
  },

  /* 9. AI Content Generation */
  generateContent(docType, topic, audience) {
    const cleanTopic = topic.trim() || 'Mid Semester Campus Update';
    const target = audience || 'Students and Faculty';

    if (docType === 'assignment') {
      return `ASSIGNMENT BRIEF: ${cleanTopic}\nTarget Audience: ${target}\n\nObjective:\nAnalyze a real campus operational challenge related to ${cleanTopic} and propose a structured, measurable solution.\n\nDeliverables:\n1. Problem statement with baseline metrics (300 words).\n2. Proposed workflow diagram and resource requirements.\n3. Responsible AI and privacy checklist.\n\nEvaluation Rubric:\nClarity (30%), Technical Feasibility (40%), Ethical Safeguards (30%).`;
    }
    if (docType === 'announcement') {
      return `CAMPUS ANNOUNCEMENT\nTo: ${target}\nSubject: ${cleanTopic}\n\nPlease note the updated schedule and guidelines for ${cleanTopic}. All participants should confirm registration through the CampusOS Event Management portal at least 24 hours in advance. For accessibility accommodations or resource bookings, contact the Campus Coordinator desk.`;
    }
    if (docType === 'quiz') {
      return `QUICK ASSESSMENT: ${cleanTopic}\nAudience: ${target}\n\n1. Define the primary objective of ${cleanTopic} in two sentences.\n2. List two measurable indicators used to verify success.\n3. Describe one potential risk when automating this process and how human review mitigates it.`;
    }
    return `EXECUTIVE CAMPUS REPORT: ${cleanTopic}\nPrepared For: ${target}\n\nSummary:\nOperations remain stable with 84.6% average attendance across tracked cohorts and 3 of 5 campus resources immediately available for booking.\n\nPriority Actions:\n1. Address recurring Wi-Fi and IT feedback in Hostel Block C.\n2. Schedule faculty check ins for students below the 75% attendance threshold.\n3. Confirm venue readiness for upcoming December academic events.`;
  },

  /* 10. Responsible AI Usage Guardrails */
  auditContent(text) {
    const issues = [];
    const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
    const phoneRegex = /\b\d{10}\b/;

    if (emailRegex.test(text)) {
      issues.push('Detected an email address. Remove personal emails before sharing AI outputs.');
    }
    if (phoneRegex.test(text)) {
      issues.push('Detected a ten digit phone number. Redact phone numbers to protect student privacy.');
    }
    if (text.trim().length < 20) {
      issues.push('Input is short. Provide clear context so generated guidance stays accurate.');
    }

    return {
      safe: issues.length === 0,
      issues,
      notice: 'Responsible AI Notice: Generated outputs are decision support drafts. Faculty or administrators must verify grades, attendance actions, and official notices before publication.'
    };
  }
};
