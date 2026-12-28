require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const DB_NAME = process.env.MONGODB_DB || 'campusos';

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname)));

app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    res.status(500).json({ error: 'Database connection failed.' });
  }
});

let db;
let dbPromise;

async function connectToDatabase() {
  if (db) return db;

  if (!dbPromise) {
    dbPromise = (async () => {
      const client = new MongoClient(MONGODB_URI);
      await client.connect();
      db = client.db(DB_NAME);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }

  return dbPromise;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, originalHash] = stored.split(':');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(originalHash, 'hex'));
}

async function seedDatabase() {
  const usersCol = db.collection('users');
  await usersCol.updateOne(
    { userId: 'CS2401' },
    {
      $set: {
        userId: 'CS2401',
        name: 'Dhanya',
        email: 'dhanyathasm@gmail.com',
        passwordHash: hashPassword('student123'),
        role: 'student',
        department: 'Computer Science',
        semester: 5
      },
      $setOnInsert: { createdAt: new Date() }
    },
    { upsert: true }
  );
  await usersCol.updateOne(
    { userId: 'STF101' },
    {
      $set: {
        userId: 'STF101',
        name: 'Tanushree',
        email: 'tanushree@gmu.ac.in',
        passwordHash: hashPassword('staff123'),
        role: 'staff',
        department: 'Computer Science',
        designation: 'Associate Professor'
      },
      $setOnInsert: { createdAt: new Date() }
    },
    { upsert: true }
  );
  const userCount = await usersCol.countDocuments();
  if (userCount < 3) {
    await usersCol.updateOne(
      { userId: 'CS2402' },
      {
        $setOnInsert: {
          userId: 'CS2402',
          name: 'Meera Nair',
          email: 'meera@campusos.edu',
          passwordHash: hashPassword('student123'),
          role: 'student',
          department: 'Computer Science',
          semester: 5,
          createdAt: new Date()
        }
      },
      { upsert: true }
    );
  }

  const studentsCol = db.collection('students');
  if ((await studentsCol.countDocuments()) === 0) {
    await studentsCol.insertMany([
      { id: 'CS2401', name: 'Dhanya', department: 'Computer Science', semester: 5, attendance: 91.4, marks: 86.5, skills: ['Python', 'Machine Learning', 'SQL'], interests: 'Applied AI and Data Engineering' },
      { id: 'CS2402', name: 'Meera Nair', department: 'Computer Science', semester: 5, attendance: 68.2, marks: 64.0, skills: ['JavaScript', 'UI Design', 'React'], interests: 'Frontend Systems and Product Design' },
      { id: 'EC2408', name: 'Rohan Deshmukh', department: 'Electronics', semester: 3, attendance: 72.5, marks: 71.8, skills: ['C++', 'Embedded Systems', 'PCB'], interests: 'Robotics and IoT Hardware' },
      { id: 'CS2414', name: 'Ananya Verma', department: 'Computer Science', semester: 7, attendance: 94.8, marks: 92.3, skills: ['Cloud', 'Docker', 'Python'], interests: 'Distributed Systems and Site Reliability' },
      { id: 'ME2405', name: 'Kabir Sharma', department: 'Mechanical', semester: 5, attendance: 63.7, marks: 58.4, skills: ['CAD', 'Thermodynamics', 'MATLAB'], interests: 'Automotive Simulation and Manufacturing' },
      { id: 'BT2411', name: 'Diya Menon', department: 'Biotechnology', semester: 3, attendance: 88.1, marks: 83.9, skills: ['Bioinformatics', 'R', 'Genomics'], interests: 'Computational Biology and Lab Automation' }
    ]);
  } else {
    await studentsCol.updateOne({ id: 'CS2401' }, { $set: { name: 'Dhanya' } });
  }

  const staffCol = db.collection('staff');
  if ((await staffCol.countDocuments()) === 0) {
    await staffCol.insertMany([
      { id: 'STF101', name: 'Tanushree', department: 'Computer Science', designation: 'Associate Professor', subjects: ['CS301 Artificial Intelligence', 'CS402 Machine Learning'], officeHours: 'Mon, Wed 02:00 PM - 04:00 PM', room: 'Block B - 208', email: 'tanushree@gmu.ac.in', status: 'Available' },
      { id: 'STF102', name: 'Prof. Vikram Joshi', department: 'Computer Science', designation: 'Assistant Professor', subjects: ['CS305 Database Management Systems'], officeHours: 'Tue, Thu 03:00 PM - 04:30 PM', room: 'Block A - 114', email: 'vikram@campusos.edu', status: 'In Class' },
      { id: 'STF103', name: 'Dr. Siddharth Iyer', department: 'Electronics', designation: 'Professor & HOD', subjects: ['EC202 Digital Signal Processing', 'EC310 Embedded Systems'], officeHours: 'Mon, Fri 11:00 AM - 01:00 PM', room: 'Electronics Wing - 102', email: 'siddharth@campusos.edu', status: 'Available' },
      { id: 'STF104', name: 'Prof. Rajeshwari Kulkarni', department: 'Mechanical', designation: 'Senior Lecturer', subjects: ['ME304 Thermal Engineering'], officeHours: 'Wed, Fri 02:30 PM - 04:00 PM', room: 'Mechanical Block - 105', email: 'rajeshwari@campusos.edu', status: 'Available' },
      { id: 'STF105', name: 'Dr. Nandini Bose', department: 'Biotechnology', designation: 'Associate Professor', subjects: ['BT201 Computational Biology'], officeHours: 'Tue, Thu 10:00 AM - 12:00 PM', room: 'Bio Sciences - 301', email: 'nandini@campusos.edu', status: 'On Leave' }
    ]);
  } else {
    await staffCol.updateOne({ id: 'STF101' }, { $set: { name: 'Tanushree', email: 'tanushree@gmu.ac.in' } });
  }

  const coursesCol = db.collection('courses');
  if ((await coursesCol.countDocuments()) === 0) {
    await coursesCol.insertMany([
      { code: 'CS301', title: 'Artificial Intelligence Foundations', faculty: 'Dr. Kavita Rao', schedule: 'Mon, Wed 10:00 AM', room: 'Block B Room 204', enrolled: 64, credits: 4 },
      { code: 'CS305', title: 'Database Management Systems', faculty: 'Prof. Vikram Joshi', schedule: 'Tue, Thu 11:30 AM', room: 'Block A Lab 3', enrolled: 58, credits: 4 },
      { code: 'EC202', title: 'Digital Signal Processing', faculty: 'Dr. Siddharth Iyer', schedule: 'Mon, Fri 02:00 PM', room: 'Electronics Wing 108', enrolled: 47, credits: 3 },
      { code: 'ME304', title: 'Thermal Engineering', faculty: 'Prof. Rajeshwari Kulkarni', schedule: 'Wed, Fri 09:00 AM', room: 'Mechanical Block 112', enrolled: 52, credits: 4 }
    ]);
  }

  const examsCol = db.collection('exams');
  if ((await examsCol.countDocuments()) === 0) {
    await examsCol.insertMany([
      { id: 'EXM01', courseCode: 'CS301', title: 'Artificial Intelligence Foundations', date: '2026-12-18', time: '09:30 AM - 12:30 PM', room: 'Exam Hall A1', type: 'End Semester', maxMarks: 100 },
      { id: 'EXM02', courseCode: 'CS305', title: 'Database Management Systems', date: '2026-12-21', time: '09:30 AM - 12:30 PM', room: 'Block A Lab 3', type: 'End Semester', maxMarks: 100 },
      { id: 'EXM03', courseCode: 'EC202', title: 'Digital Signal Processing', date: '2026-12-23', time: '02:00 PM - 05:00 PM', room: 'Electronics Wing 108', type: 'End Semester', maxMarks: 100 },
      { id: 'EXM04', courseCode: 'ME304', title: 'Thermal Engineering', date: '2026-12-26', time: '09:30 AM - 12:30 PM', room: 'Mechanical Block 112', type: 'End Semester', maxMarks: 100 }
    ]);
  }

  const feesCol = db.collection('fees');
  if ((await feesCol.countDocuments()) === 0) {
    await feesCol.insertMany([
      { id: 'FEE01', studentId: 'CS2401', title: 'Semester 5 Tuition Fee', category: 'Tuition', amount: 42500, dueDate: '2026-12-15', status: 'Paid', paidAt: '2026-11-18', receiptId: 'RCP-88412', method: 'UPI' },
      { id: 'FEE02', studentId: 'CS2401', title: 'AI Compute Lab & Library Fee', category: 'Laboratory', amount: 4800, dueDate: '2026-12-18', status: 'Pending', paidAt: null, receiptId: null, method: null },
      { id: 'FEE03', studentId: 'CS2401', title: 'End Semester Examination Fee', category: 'Examination', amount: 1850, dueDate: '2026-12-14', status: 'Pending', paidAt: null, receiptId: null, method: null },
      { id: 'FEE04', studentId: 'CS2402', title: 'Semester 5 Tuition Fee', category: 'Tuition', amount: 42500, dueDate: '2026-12-15', status: 'Pending', paidAt: null, receiptId: null, method: null }
    ]);
  }

  const eventsCol = db.collection('events');
  if ((await eventsCol.countDocuments()) === 0) {
    await eventsCol.insertMany([
      { id: 'EVT01', title: 'Annual AI Systems Hackathon', date: '2026-12-08', time: '09:30 AM', venue: 'Seminar Hall Chanakya', organizer: 'CS Department', registered: 118, capacity: 180, description: 'Twenty four hour team build focused on campus automation and student productivity.' },
      { id: 'EVT02', title: 'Placement Readiness Clinic', date: '2026-12-12', time: '02:00 PM', venue: 'Lecture Room B204', organizer: 'Career Cell', registered: 54, capacity: 70, description: 'Mock technical interviews and portfolio reviews with alumni engineers.' },
      { id: 'EVT03', title: 'Embedded Robotics Workshop', date: '2026-12-16', time: '11:00 AM', venue: 'Electronics Wing 108', organizer: 'Robotics Club', registered: 31, capacity: 40, description: 'Hands on microcontroller sensor integration and PID control tuning.' }
    ]);
  }

  const resourcesCol = db.collection('resources');
  if ((await resourcesCol.countDocuments()) === 0) {
    await resourcesCol.insertMany([
      { id: 'RES101', name: 'AI Compute Lab 1', type: 'Laboratory', capacity: 42, status: 'Available', custodian: 'Dr. Kavita Rao', nextSlot: 'Today 02:00 PM' },
      { id: 'RES102', name: 'Seminar Hall Chanakya', type: 'Auditorium', capacity: 180, status: 'Booked', custodian: 'Events Office', nextSlot: 'Tomorrow 10:30 AM' },
      { id: 'RES103', name: 'Electronics Prototyping Bench', type: 'Equipment', capacity: 16, status: 'Available', custodian: 'Dr. Siddharth Iyer', nextSlot: 'Today 04:00 PM' },
      { id: 'RES104', name: 'Lecture Room B204', type: 'Classroom', capacity: 70, status: 'Maintenance', custodian: 'Campus Facilities', nextSlot: 'Monday 09:00 AM' },
      { id: 'RES105', name: 'Portable 4K Lecture Capture Kit', type: 'Equipment', capacity: 4, status: 'Available', custodian: 'Media Cell', nextSlot: 'Immediate Pickup' }
    ]);
  }

  const feedbackCol = db.collection('feedback');
  if ((await feedbackCol.countDocuments()) === 0) {
    await feedbackCol.insertMany([
      { id: 'FB01', student: 'Anonymous', category: 'Wi-Fi and IT', rating: 2, comment: 'Hostel Block C Wi-Fi drops frequently during evening online quizzes.', date: '2026-11-24' },
      { id: 'FB02', student: 'Aarav Kulkarni', category: 'Teaching', rating: 5, comment: 'CS301 AI Foundations lab exercises are clear and practical.', date: '2026-11-23' },
      { id: 'FB03', student: 'Anonymous', category: 'Facilities', rating: 2, comment: 'Projector bulb in Room B204 is dim and AC vents need servicing.', date: '2026-11-22' }
    ]);
  }

  const notificationsCol = db.collection('notifications');
  if ((await notificationsCol.countDocuments()) === 0) {
    await notificationsCol.insertMany([
      { id: 'NTF01', title: 'End Semester Exam Timetable Published', message: 'CS301, CS305, EC202, and ME304 exam dates are live. Check Examination System for hall details.', audience: 'all', type: 'exam', readBy: [], createdAt: new Date(Date.now() - 3600000 * 3) },
      { id: 'NTF02', title: 'Attendance Threshold Alert', message: 'Students below 75% attendance must meet their Faculty Advisor before December 12.', audience: 'all', type: 'attendance', readBy: [], createdAt: new Date(Date.now() - 3600000 * 8) },
      { id: 'NTF03', title: 'Fee Payment Window Open', message: 'Lab and Examination fees are due by December 18. Pay online in Fees & Payments.', audience: 'student', type: 'fees', readBy: [], createdAt: new Date(Date.now() - 3600000 * 16) },
      { id: 'NTF04', title: 'Cafeteria Winter Specials Live', message: 'Pre-book your lunch table and meal combo online to skip the 1:00 PM queue.', audience: 'all', type: 'cafeteria', readBy: [], createdAt: new Date(Date.now() - 3600000 * 24) }
    ]);
  }

  const menuCol = db.collection('cafeteria_menu');
  const hasSouthIndian = await menuCol.findOne({ id: 'SI01' });
  if (!hasSouthIndian) {
    await menuCol.deleteMany({});
    await menuCol.insertMany([
      { id: 'SI01', name: 'Idli Vada Sambar & Coconut Chutney', category: 'Breakfast', price: 60, veg: true, prepTime: '8 mins', calories: '340 kcal', available: true },
      { id: 'SI02', name: 'Ghee Masala Dosa & Filter Coffee', category: 'Breakfast', price: 85, veg: true, prepTime: '10 mins', calories: '450 kcal', available: true },
      { id: 'SI03', name: 'Ven Pongal & Medu Vada', category: 'Breakfast', price: 75, veg: true, prepTime: '8 mins', calories: '410 kcal', available: true },
      { id: 'SI04', name: 'Rava Onion Uttapam', category: 'Breakfast', price: 80, veg: true, prepTime: '10 mins', calories: '380 kcal', available: true },
      { id: 'SI05', name: 'Pesarattu & Ginger Chutney', category: 'Breakfast', price: 85, veg: true, prepTime: '10 mins', calories: '390 kcal', available: true },
      { id: 'SI06', name: 'Traditional South Indian Banana Leaf Meals', category: 'Main Meals', price: 130, veg: true, prepTime: '10 mins', calories: '720 kcal', available: true },
      { id: 'SI07', name: 'Bisi Bele Bath & Boondi Raita', category: 'Main Meals', price: 95, veg: true, prepTime: '8 mins', calories: '520 kcal', available: true },
      { id: 'SI08', name: 'Curd Rice & Mango Pickle', category: 'Main Meals', price: 70, veg: true, prepTime: '5 mins', calories: '390 kcal', available: true },
      { id: 'SI09', name: 'Chettinad Chicken Biryani & Salna', category: 'Main Meals', price: 180, veg: false, prepTime: '12 mins', calories: '680 kcal', available: true },
      { id: 'SI10', name: 'Malabar Parotta & Vegetable Kurma', category: 'Main Meals', price: 110, veg: true, prepTime: '10 mins', calories: '540 kcal', available: true },
      { id: 'SI11', name: 'Maddur Vada & Banana Bajji (3 pcs)', category: 'Snacks', price: 50, veg: true, prepTime: '6 mins', calories: '290 kcal', available: true },
      { id: 'SI12', name: 'Mysore Bonda & Kara Chutney', category: 'Snacks', price: 45, veg: true, prepTime: '6 mins', calories: '260 kcal', available: true },
      { id: 'SI13', name: 'Kuzhi Paniyaram (6 pcs) & Mint Chutney', category: 'Snacks', price: 65, veg: true, prepTime: '8 mins', calories: '310 kcal', available: true },
      { id: 'SI14', name: 'Kumbakonam Degree Filter Coffee', category: 'Beverages', price: 35, veg: true, prepTime: '4 mins', calories: '90 kcal', available: true },
      { id: 'SI15', name: 'Spiced Neer Mor (Buttermilk)', category: 'Beverages', price: 30, veg: true, prepTime: '3 mins', calories: '65 kcal', available: true },
      { id: 'SI16', name: 'Elaneer (Tender Coconut) Cooler', category: 'Beverages', price: 55, veg: true, prepTime: '3 mins', calories: '80 kcal', available: true }
    ]);
  }

  const tablesCol = db.collection('cafeteria_tables');
  if ((await tablesCol.countDocuments()) === 0) {
    await tablesCol.insertMany([
      { id: 'T1', label: 'Table T1', seats: 2, zone: 'Window Deck', status: 'Available' },
      { id: 'T2', label: 'Table T2', seats: 2, zone: 'Window Deck', status: 'Available' },
      { id: 'T3', label: 'Table T3', seats: 4, zone: 'Central Atrium', status: 'Available' },
      { id: 'T4', label: 'Table T4', seats: 4, zone: 'Central Atrium', status: 'Reserved' },
      { id: 'T5', label: 'Table T5', seats: 6, zone: 'Group Booth', status: 'Available' },
      { id: 'T6', label: 'Table T6', seats: 4, zone: 'Quiet Study Pod', status: 'Available' },
      { id: 'T7', label: 'Table T7', seats: 2, zone: 'Courtyard Patio', status: 'Available' },
      { id: 'T8', label: 'Table T8', seats: 6, zone: 'Courtyard Patio', status: 'Available' }
    ]);
  }

  const busCol = db.collection('bus_routes');
  if ((await busCol.countDocuments()) === 0) {
    await busCol.insertMany([
      {
        code: '1a',
        order: 1,
        name: 'Belludi',
        timings: '6.50 / 7.50 / 8.50 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.01.00 PM (1).jpeg',
        stops: ['GMIT (Departure)', 'Belludi', 'Bypass', 'Vidyanagar Petrol Bunk', 'Srikanth Talkies', 'Shivamogga Circle', 'Harapanahalli Circle', 'KSRTC Bus Stand', 'Reliance Petrol Bunk', 'Railway Gate', 'Doddabathi', 'GMIT (Arrival)']
      },
      {
        code: '1b',
        order: 2,
        name: 'Guttur',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.59 PM (1).jpeg',
        stops: ['GMIT (Departure)', 'Guttur', 'St. Johns School', 'Mysore Kirloskar Ltd.', 'A.K. Colony', 'Harapanahalli Circle', 'KSRTC Bus Stand', 'Reliance Petrol Bunk', 'Railway Gate', 'Amaravathi', 'Court', 'Doddabathi', 'GMIT (Arrival)']
      },
      {
        code: '1c',
        order: 3,
        name: 'Kumarapatnam',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.59 PM.jpeg',
        stops: ['GMIT (Departure)', 'Kumarpatnam', 'Raghavendra Temple', 'Harapanahalli Circle', 'KSRTC Bus Stand', 'Reliance Petrol Bunk', 'Railway Gate', 'Doddabathi', 'GMIT (Arrival)']
      },
      {
        code: '2',
        order: 4,
        name: 'Alur',
        timings: '6.00 / 7.00 AM',
        arrival: '7.50 / 8.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.58 PM (1).jpeg',
        stops: ['GMIT (Departure)', 'Alur Hatti', 'Alur', 'Mallapura', 'Kadajji', 'Putaknal', 'Bethur', 'Petrol Bunk', 'Basapura Cross', 'Ganesh Bhavan', 'Sulthan Gold Palace', 'GMIT (Arrival)']
      },
      {
        code: '3',
        order: 5,
        name: 'Kadlebalu',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.58 PM.jpeg',
        stops: ['GMIT (Departure)', 'Anjaneya Temple', 'SBI ATM', 'Ninchana School', 'Society', 'KSS College', 'Durgambika School', 'Chikkamani Badavane', 'GMIT (Arrival)']
      },
      {
        code: '4',
        order: 6,
        name: 'Saraswati Badavane',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.57 PM (1).jpeg',
        stops: ['GMIT (Departure)', 'Water Tank', 'Roti Ghar', 'Venkateshwara Temple', 'Boys Hostel Road', 'Anjaneya Temple', 'Bhadra PU College', 'Canara Bank', 'BIET Backside Gate', 'Shamanur', 'Batli Building', 'Bapuji Kalyana Mantapa', 'MBA College Cross', 'SS Layout', 'Bhantrubhavana', 'GMIT (Arrival)']
      },
      {
        code: '5',
        order: 7,
        name: 'Ramanagara',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.01.01 PM (2).jpeg',
        stops: ['GMIT (Departure)', 'Baghirathi Circle', 'Kalidasa Circle', 'D R Circle', 'Saibaba Temple', 'SS Hospital', 'Ramanagara', 'GMIT (Arrival)']
      },
      {
        code: '6',
        order: 8,
        name: 'Vidhyanagar',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.57 PM (2).jpeg',
        stops: ['GMIT (Departure)', 'Stadium', 'Nituvalli Circle', 'Govt. ITI College', 'More Shop', 'Vani Ricemill', 'Syndicate Bank', 'Ganesha Temple', 'Vidyanagar 6th Bus Stop', 'Vidyanagar 5th Bus Stop', 'Anjaneya Temple', 'Eshwara Temple', 'Vidyanagar 2nd Bus Stop', 'Vidyanagar 1st Bus Stop', 'Nuthan College', 'SRP School', 'GMIT (Arrival)']
      },
      {
        code: '7',
        order: 9,
        name: 'Bada Cross',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.57 PM.jpeg',
        stops: ['GMIT (Departure)', 'Ganesha Temple', 'Avaragere', 'DCM', 'KSRTC Bus Stand', 'Sulthan Gold Palace', 'Ahaar 2000', 'High School Field', 'Aruna Talkies', 'Vinobhanagar', 'Pooja Hotel', 'LIC Office Branch 2', 'GMIT (Arrival)']
      },
      {
        code: '8',
        order: 10,
        name: 'Anjaneya Badavane',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.01.01 PM (2).jpeg',
        stops: ['GMIT (Departure)', 'Anjaneya Badavane', 'Vidyanagar Petrol Bunk', 'Srikanth Talkies', 'Shivamogga Circle', 'Harapanahalli Circle', 'KSRTC Bus Stand', 'Doddabathi', 'GMIT (Arrival)']
      },
      {
        code: '9',
        order: 11,
        name: 'KSFC',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.01.01 PM (1).jpeg',
        stops: ['GMIT (Departure)', 'Ring Road Circle', 'Perfect Driving School', 'Soukhyada Hospital', 'Water Tank', 'Gundi Circle', 'Vidyarthi Bhavan', 'KEB Circle', 'Jayadeva Circle', 'High School Field', 'Aruna Talkies', 'Vinobhanagara', 'Pooja Hotel', 'LIC Office Branch 2', 'GMIT (Arrival)']
      },
      {
        code: '10',
        order: 12,
        name: 'Kondajji',
        timings: '6.40 / 7.40 / 8.40 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.01.01 PM.jpeg',
        stops: ['GMIT (Departure)', 'Kondajji', 'Kakkargolla', 'Avaragolla', 'Yeragunti', 'Ashok Nagara', 'RTO Office', 'Medplus', 'Sibara', 'Shivali Talkies', 'New Court', 'LIC Office', 'GMIT (Arrival)']
      },
      {
        code: '11',
        order: 13,
        name: 'Budhal Road',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.00.57 PM (2).jpeg',
        stops: ['GMIT (Departure)', 'Budhal Road', 'Stadium', 'Nituvalli Circle', 'Govt. ITI College', 'Vidyanagar', 'Nuthan College', 'SRP School', 'GMIT (Arrival)']
      },
      {
        code: '12',
        order: 14,
        name: 'Hondada Circle',
        timings: '7.00 / 8.00 / 9.00 AM',
        arrival: '7.50 / 8.50 / 9.50 AM',
        contact: '9448873484',
        image: '/bus_route/WhatsApp Image 2026-12-24 at 8.01.00 PM.jpeg',
        stops: ['GMIT (Departure)', 'Hondada Circle', 'Sibara Circle', 'Double Road', 'Shivali Talkies', 'Forest Office', 'Food Court', 'Pooja Hotel', 'LIC Office Branch 2', 'Sub Registrar Office', 'GMIT (Arrival)']
      }
    ]);
  }
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const session = await db.collection('sessions').findOne({
      token,
      expiresAt: { $gt: new Date() }
    });
    if (!session) {
      return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    }

    const user = await db.collection('users').findOne(
      { userId: session.userId, role: session.role },
      { projection: { passwordHash: 0 } }
    );
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Authentication check failed.' });
  }
}

/* --------------------------------------------------------------------------
   Auth Endpoints (MongoDB)
   -------------------------------------------------------------------------- */
app.get('/api/health', async (_req, res) => {
  try {
    await db.command({ ping: 1 });
    res.json({ ok: true, database: DB_NAME });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, department, userId } = req.body || {};
    const cleanRole = role === 'staff' ? 'staff' : role === 'student' ? 'student' : null;
    if (!name || !email || !password || !cleanRole) {
      return res.status(400).json({ error: 'Name, email, password, and role (student or staff) are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db.collection('users').findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const generatedId =
      (userId && String(userId).trim().toUpperCase()) ||
      `${cleanRole === 'staff' ? 'STF' : 'STU'}${Math.floor(1000 + Math.random() * 9000)}`;

    const userDoc = {
      userId: generatedId,
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: cleanRole,
      department: String(department || 'Computer Science').trim(),
      semester: cleanRole === 'student' ? 5 : undefined,
      designation: cleanRole === 'staff' ? 'Faculty Member' : undefined,
      createdAt: new Date()
    };

    await db.collection('users').insertOne(userDoc);

    // Ensure new student or staff also appears in directory collections
    if (cleanRole === 'student') {
      const existsStudent = await db.collection('students').findOne({ id: generatedId });
      if (!existsStudent) {
        await db.collection('students').insertOne({
          id: generatedId,
          name: userDoc.name,
          department: userDoc.department,
          semester: 5,
          attendance: 85.0,
          marks: 80.0,
          skills: ['Problem Solving', 'Teamwork'],
          interests: 'Smart Campus & Core Engineering'
        });
      }
      await db.collection('fees').insertOne({
        id: `FEE${Date.now().toString().slice(-4)}`,
        studentId: generatedId,
        title: 'Semester Tuition & Lab Fee',
        category: 'Tuition',
        amount: 45000,
        dueDate: '2026-12-20',
        status: 'Pending',
        paidAt: null,
        receiptId: null,
        method: null
      });
    } else {
      const existsStaff = await db.collection('staff').findOne({ id: generatedId });
      if (!existsStaff) {
        await db.collection('staff').insertOne({
          id: generatedId,
          name: userDoc.name,
          department: userDoc.department,
          designation: 'Faculty Member',
          subjects: ['General Advisory'],
          officeHours: 'Mon, Wed 02:00 PM - 04:00 PM',
          room: 'Academic Block 101',
          email: userDoc.email,
          status: 'Available'
        });
      }
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    await db.collection('sessions').insertOne({
      token,
      userId: userDoc.userId,
      role: userDoc.role,
      createdAt: new Date(),
      expiresAt
    });

    const { passwordHash: _removed, ...safeUser } = userDoc;
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await db.collection('users').findOne({ email: normalizedEmail });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        error: `This account is registered as ${user.role}. Please switch to the ${user.role} login option.`
      });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    await db.collection('sessions').insertOne({
      token,
      userId: user.userId,
      role: user.role,
      createdAt: new Date(),
      expiresAt
    });

    const { passwordHash: _removed, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  await db.collection('sessions').deleteOne({ token: req.token });
  res.json({ ok: true });
});

/* --------------------------------------------------------------------------
   Workspace Data & Operations (MongoDB)
   -------------------------------------------------------------------------- */
app.get('/api/workspace/bootstrap', requireAuth, async (req, res) => {
  try {
    const [
      students,
      staff,
      courses,
      exams,
      allFees,
      events,
      resources,
      feedback,
      notifications,
      cafeteriaMenu,
      cafeteriaTables,
      cafeteriaBookings,
      busRoutes
    ] = await Promise.all([
      db.collection('students').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('staff').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('courses').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('exams').find({}, { projection: { _id: 0 } }).sort({ date: 1 }).toArray(),
      db.collection('fees').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('events').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('resources').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('feedback').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('notifications').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray(),
      db.collection('cafeteria_menu').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('cafeteria_tables').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('cafeteria_bookings').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(20).toArray(),
      db.collection('bus_routes').find({}, { projection: { _id: 0 } }).sort({ order: 1 }).toArray()
    ]);

    const fees =
      req.user.role === 'student'
        ? allFees.filter(f => f.studentId === req.user.userId)
        : allFees;

    const visibleNotifications = notifications.filter(
      n => n.audience === 'all' || n.audience === req.user.role
    );

    res.json({
      user: req.user,
      students,
      staff,
      courses,
      exams,
      fees,
      events,
      resources,
      feedback,
      notifications: visibleNotifications,
      cafeteriaMenu,
      cafeteriaTables,
      cafeteriaBookings,
      busRoutes
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/students', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff') {
    return res.status(403).json({ error: 'Only staff can add student records.' });
  }
  const { id, name, department, semester, attendance, marks, skills, interests } = req.body || {};
  if (!id || !name) {
    return res.status(400).json({ error: 'Student ID and name are required.' });
  }
  const cleanId = String(id).trim().toUpperCase();
  const existing = await db.collection('students').findOne({ id: cleanId });
  if (existing) {
    return res.status(409).json({ error: `Student ${cleanId} already exists.` });
  }
  const doc = {
    id: cleanId,
    name: String(name).trim(),
    department: String(department || 'Computer Science').trim(),
    semester: Number(semester) || 5,
    attendance: Number(attendance) || 85,
    marks: Number(marks) || 80,
    skills: Array.isArray(skills) ? skills : String(skills || 'Python').split(',').map(s => s.trim()).filter(Boolean),
    interests: String(interests || 'Smart Campus Systems').trim()
  };
  await db.collection('students').insertOne(doc);
  res.status(201).json({ student: doc });
});

app.patch('/api/students/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff') {
    return res.status(403).json({ error: 'Only staff can update student attendance or marks.' });
  }
  const { attendance, marks } = req.body || {};
  const update = {};
  if (attendance !== undefined) update.attendance = Math.max(0, Math.min(100, Number(attendance)));
  if (marks !== undefined) update.marks = Math.max(0, Math.min(100, Number(marks)));
  const result = await db.collection('students').findOneAndUpdate(
    { id: req.params.id },
    { $set: update },
    { returnDocument: 'after', projection: { _id: 0 } }
  );
  if (!result) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  res.json({ student: result });
});

app.post('/api/exams', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff') {
    return res.status(403).json({ error: 'Only staff can schedule exams.' });
  }
  const { courseCode, title, date, time, room, type } = req.body || {};
  if (!courseCode || !title || !date) {
    return res.status(400).json({ error: 'Course code, title, and date are required.' });
  }
  const exam = {
    id: `EXM${Date.now().toString().slice(-4)}`,
    courseCode: String(courseCode).trim().toUpperCase(),
    title: String(title).trim(),
    date: String(date).trim(),
    time: String(time || '09:30 AM - 12:30 PM').trim(),
    room: String(room || 'Exam Hall A1').trim(),
    type: String(type || 'End Semester').trim(),
    maxMarks: 100
  };
  await db.collection('exams').insertOne(exam);
  await db.collection('notifications').insertOne({
    id: `NTF${Date.now().toString().slice(-5)}`,
    title: `New Exam Scheduled: ${exam.courseCode}`,
    message: `${exam.title} is scheduled on ${exam.date} (${exam.time}) at ${exam.room}.`,
    audience: 'all',
    type: 'exam',
    readBy: [],
    createdAt: new Date()
  });
  res.status(201).json({ exam });
});

app.post('/api/fees/pay', requireAuth, async (req, res) => {
  const { feeId, method } = req.body || {};
  if (!feeId) {
    return res.status(400).json({ error: 'Fee ID is required.' });
  }
  const fee = await db.collection('fees').findOne({ id: feeId });
  if (!fee) {
    return res.status(404).json({ error: 'Fee record not found.' });
  }
  if (fee.status === 'Paid') {
    return res.status(400).json({ error: 'This fee is already paid.' });
  }
  const receiptId = `RCP-${Math.floor(10000 + Math.random() * 90000)}`;
  const paidAt = new Date().toISOString().slice(0, 10);
  const updated = await db.collection('fees').findOneAndUpdate(
    { id: feeId },
    { $set: { status: 'Paid', paidAt, receiptId, method: method || 'UPI' } },
    { returnDocument: 'after', projection: { _id: 0 } }
  );
  await db.collection('notifications').insertOne({
    id: `NTF${Date.now().toString().slice(-5)}`,
    title: `Fee Payment Confirmed (${receiptId})`,
    message: `${fee.title} of Rs. ${fee.amount} paid via ${method || 'UPI'}.`,
    audience: 'student',
    type: 'fees',
    readBy: [],
    createdAt: new Date()
  });
  res.json({ fee: updated });
});

app.post('/api/events', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff') {
    return res.status(403).json({ error: 'Only staff can publish campus events.' });
  }
  const { title, date, time, venue, organizer, capacity, description } = req.body || {};
  if (!title || !date || !venue) {
    return res.status(400).json({ error: 'Title, date, and venue are required.' });
  }
  const event = {
    id: `EVT${Date.now().toString().slice(-4)}`,
    title: String(title).trim(),
    date: String(date).trim(),
    time: String(time || '10:00 AM').trim(),
    venue: String(venue).trim(),
    organizer: String(organizer || req.user.name).trim(),
    registered: 0,
    capacity: Number(capacity) || 100,
    description: String(description || 'Campus event').trim()
  };
  await db.collection('events').insertOne(event);
  res.status(201).json({ event });
});

app.post('/api/events/:id/register', requireAuth, async (req, res) => {
  const event = await db.collection('events').findOne({ id: req.params.id });
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  if (event.registered >= event.capacity) {
    return res.status(400).json({ error: 'Event capacity is full.' });
  }
  const updated = await db.collection('events').findOneAndUpdate(
    { id: req.params.id },
    { $inc: { registered: 1 } },
    { returnDocument: 'after', projection: { _id: 0 } }
  );
  res.json({ event: updated });
});

app.patch('/api/resources/:id/book', requireAuth, async (req, res) => {
  const resDoc = await db.collection('resources').findOne({ id: req.params.id });
  if (!resDoc) {
    return res.status(404).json({ error: 'Resource not found.' });
  }
  if (resDoc.status === 'Maintenance') {
    return res.status(400).json({ error: 'Resource is currently under maintenance.' });
  }
  const nextStatus = resDoc.status === 'Available' ? 'Booked' : 'Available';
  const updated = await db.collection('resources').findOneAndUpdate(
    { id: req.params.id },
    { $set: { status: nextStatus } },
    { returnDocument: 'after', projection: { _id: 0 } }
  );
  res.json({ resource: updated });
});

app.post('/api/feedback', requireAuth, async (req, res) => {
  const { category, rating, comment } = req.body || {};
  if (!comment) {
    return res.status(400).json({ error: 'Feedback comment is required.' });
  }
  const fb = {
    id: `FB${Date.now().toString().slice(-4)}`,
    student: req.user.name,
    category: String(category || 'General').trim(),
    rating: Math.max(1, Math.min(5, Number(rating) || 4)),
    comment: String(comment).trim(),
    date: new Date().toISOString().slice(0, 10)
  };
  await db.collection('feedback').insertOne(fb);
  res.status(201).json({ feedback: fb });
});

app.post('/api/notifications', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff') {
    return res.status(403).json({ error: 'Only staff can broadcast campus notifications.' });
  }
  const { title, message, audience } = req.body || {};
  if (!title || !message) {
    return res.status(400).json({ error: 'Notification title and message are required.' });
  }
  const ntf = {
    id: `NTF${Date.now().toString().slice(-5)}`,
    title: String(title).trim(),
    message: String(message).trim(),
    audience: audience === 'student' || audience === 'staff' ? audience : 'all',
    type: 'announcement',
    readBy: [],
    createdAt: new Date()
  };
  await db.collection('notifications').insertOne(ntf);
  res.status(201).json({ notification: ntf });
});

app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
  await db.collection('notifications').updateMany(
    {},
    { $addToSet: { readBy: req.user.userId } }
  );
  res.json({ ok: true });
});

app.post('/api/cafeteria/book', requireAuth, async (req, res) => {
  try {
    const { tableId, timeSlot, guests, items, paymentMethod } = req.body || {};
    if (!tableId && (!Array.isArray(items) || items.length === 0)) {
      return res.status(400).json({ error: 'Select a cafeteria table or at least one menu item to book.' });
    }

    let tableLabel = 'Takeaway Counter';
    if (tableId) {
      const table = await db.collection('cafeteria_tables').findOne({ id: tableId });
      if (!table) {
        return res.status(404).json({ error: 'Selected table not found.' });
      }
      if (table.status !== 'Available') {
        return res.status(400).json({ error: `${table.label} is already reserved.` });
      }
      await db.collection('cafeteria_tables').updateOne(
        { id: tableId },
        { $set: { status: 'Reserved' } }
      );
      tableLabel = `${table.label} (${table.zone})`;
    }

    const menuItems = await db.collection('cafeteria_menu').find({}).toArray();
    const menuMap = new Map(menuItems.map(m => [m.id, m]));
    const orderLines = [];
    let totalAmount = 0;

    if (Array.isArray(items)) {
      for (const item of items) {
        const found = menuMap.get(item.id);
        const qty = Math.max(1, Number(item.qty) || 1);
        if (found) {
          const lineTotal = found.price * qty;
          totalAmount += lineTotal;
          orderLines.push({ id: found.id, name: found.name, qty, price: found.price, lineTotal });
        }
      }
    }

    const bookingToken = `CAF-${Math.floor(1000 + Math.random() * 9000)}`;
    const booking = {
      bookingToken,
      userId: req.user.userId,
      userName: req.user.name,
      role: req.user.role,
      tableId: tableId || null,
      tableLabel,
      timeSlot: String(timeSlot || '01:00 PM - 01:45 PM'),
      guests: Number(guests) || 1,
      items: orderLines,
      totalAmount,
      paymentMethod: String(paymentMethod || 'Campus Wallet'),
      paymentStatus: 'Paid',
      createdAt: new Date()
    };

    await db.collection('cafeteria_bookings').insertOne(booking);
    await db.collection('notifications').insertOne({
      id: `NTF${Date.now().toString().slice(-5)}`,
      title: `Cafeteria Booking Confirmed (${bookingToken})`,
      message: `${tableLabel} at ${booking.timeSlot}${orderLines.length ? ` • ${orderLines.length} meal item(s) • Rs. ${totalAmount}` : ''}`,
      audience: 'all',
      type: 'cafeteria',
      readBy: [],
      createdAt: new Date()
    });

    const tables = await db.collection('cafeteria_tables').find({}, { projection: { _id: 0 } }).toArray();
    res.status(201).json({ booking, tables });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`CampusOS server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
