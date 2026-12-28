/* ==========================================================================
   CampusOS Data Store (localStorage backed with realistic seed data)
   ========================================================================== */

const STORAGE_KEY = 'campusos_state_v1';

const DEFAULT_DATA = {
  students: [
    { id: 'CS2401', name: 'Aarav Kulkarni', department: 'Computer Science', semester: 5, attendance: 91.4, marks: 86.5, skills: ['Python', 'Machine Learning', 'SQL'], interests: 'Applied AI and Data Engineering' },
    { id: 'CS2402', name: 'Meera Nair', department: 'Computer Science', semester: 5, attendance: 68.2, marks: 64.0, skills: ['JavaScript', 'UI Design', 'React'], interests: 'Frontend Systems and Product Design' },
    { id: 'EC2408', name: 'Rohan Deshmukh', department: 'Electronics', semester: 3, attendance: 72.5, marks: 71.8, skills: ['C++', 'Embedded Systems', 'PCB'], interests: 'Robotics and IoT Hardware' },
    { id: 'CS2414', name: 'Ananya Verma', department: 'Computer Science', semester: 7, attendance: 94.8, marks: 92.3, skills: ['Cloud', 'Docker', 'Python'], interests: 'Distributed Systems and Site Reliability' },
    { id: 'ME2405', name: 'Kabir Sharma', department: 'Mechanical', semester: 5, attendance: 63.7, marks: 58.4, skills: ['CAD', 'Thermodynamics', 'MATLAB'], interests: 'Automotive Simulation and Manufacturing' },
    { id: 'BT2411', name: 'Diya Menon', department: 'Biotechnology', semester: 3, attendance: 88.1, marks: 83.9, skills: ['Bioinformatics', 'R', 'Genomics'], interests: 'Computational Biology and Lab Automation' }
  ],
  courses: [
    { code: 'CS301', title: 'Artificial Intelligence Foundations', faculty: 'Dr. Kavita Rao', schedule: 'Mon, Wed 10:00 AM', room: 'Block B Room 204', enrolled: 64 },
    { code: 'CS305', title: 'Database Management Systems', faculty: 'Prof. Vikram Joshi', schedule: 'Tue, Thu 11:30 AM', room: 'Block A Lab 3', enrolled: 58 },
    { code: 'EC202', title: 'Digital Signal Processing', faculty: 'Dr. Siddharth Iyer', schedule: 'Mon, Fri 02:00 PM', room: 'Electronics Wing 108', enrolled: 47 },
    { code: 'ME304', title: 'Thermal Engineering', faculty: 'Prof. Rajeshwari Kulkarni', schedule: 'Wed, Fri 09:00 AM', room: 'Mechanical Block 112', enrolled: 52 }
  ],
  resources: [
    { id: 'RES101', name: 'AI Compute Lab 1', type: 'Laboratory', capacity: 42, status: 'Available', custodian: 'Dr. Kavita Rao', nextSlot: 'Today 02:00 PM' },
    { id: 'RES102', name: 'Seminar Hall Chanakya', type: 'Auditorium', capacity: 180, status: 'Booked', custodian: 'Events Office', nextSlot: 'Tomorrow 10:30 AM' },
    { id: 'RES103', name: 'Electronics Prototyping Bench', type: 'Equipment', capacity: 16, status: 'Available', custodian: 'Dr. Siddharth Iyer', nextSlot: 'Today 04:00 PM' },
    { id: 'RES104', name: 'Lecture Room B204', type: 'Classroom', capacity: 70, status: 'Maintenance', custodian: 'Campus Facilities', nextSlot: 'Monday 09:00 AM' },
    { id: 'RES105', name: 'Portable 4K Lecture Capture Kit', type: 'Equipment', capacity: 4, status: 'Available', custodian: 'Media Cell', nextSlot: 'Immediate Pickup' }
  ],
  events: [
    { id: 'EVT01', title: 'Annual AI Systems Hackathon', date: '2026-12-08', time: '09:30 AM', venue: 'Seminar Hall Chanakya', organizer: 'CS Department', registered: 118, capacity: 180, description: 'Twenty four hour team build focused on campus automation and student productivity.' },
    { id: 'EVT02', title: 'Placement Readiness Clinic', date: '2026-12-12', time: '02:00 PM', venue: 'Lecture Room B204', organizer: 'Career Cell', registered: 54, capacity: 70, description: 'Mock technical interviews and portfolio reviews with alumni engineers.' },
    { id: 'EVT03', title: 'Embedded Robotics Workshop', date: '2026-12-16', time: '11:00 AM', venue: 'Electronics Wing 108', organizer: 'Robotics Club', registered: 31, capacity: 40, description: 'Hands on microcontroller sensor integration and PID control tuning.' }
  ],
  feedback: [
    { id: 'FB01', student: 'Anonymous', category: 'Wi-Fi and IT', rating: 2, comment: 'Hostel Block C Wi-Fi drops frequently during evening online quizzes.', date: '2026-11-24' },
    { id: 'FB02', student: 'Aarav Kulkarni', category: 'Teaching', rating: 5, comment: 'CS301 AI Foundations lab exercises are clear and practical.', date: '2026-11-23' },
    { id: 'FB03', student: 'Anonymous', category: 'Facilities', rating: 2, comment: 'Projector bulb in Room B204 is dim and AC vents need servicing.', date: '2026-11-22' },
    { id: 'FB04', student: 'Anonymous', category: 'Library', rating: 4, comment: 'Extended library hours during exam week helped a lot, need more power outlets.', date: '2026-11-21' },
    { id: 'FB05', student: 'Meera Nair', category: 'Wi-Fi and IT', rating: 2, comment: 'Campus portal login times out on mobile browsers during registration.', date: '2026-11-20' }
  ]
};

function loadCampusData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
      return structuredClone(DEFAULT_DATA);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveCampusData(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota fallback silently ignored
  }
}

function resetCampusData() {
  const fresh = structuredClone(DEFAULT_DATA);
  saveCampusData(fresh);
  return fresh;
}
