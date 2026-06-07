const DB_KEY = "campus_recruit_db";
const SESSION_KEY = "campus_recruit_session";
const DB_SEED_VERSION = 8;

function generateId() {
  return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
}

function getDefaultDb() {
  return {
    seedVersion: 0,
    users: [],
    studentDetails: {},
    jobs: [],
    applications: [],
    interviewSlots: [],
    atsCache: {},
    studentResumes: [],
    atsHistory: [],
    interviewNotes: {},
    blogs: [],
    savedJobs: [],
    notifications: [],
    events: [],
    workshops: [],
    workshopRegistrations: [],
    loginHistory: [],
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const db = getDefaultDb();
      saveDb(db);
      return db;
    }
    return JSON.parse(raw);
  } catch {
    const db = getDefaultDb();
    saveDb(db);
    return db;
  }
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(userId) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function getCurrentUser() {
  const session = getSession();
  if (!session) return null;
  const db = loadDb();
  return db.users.find((u) => u.id === session.userId) || null;
}

function findUserByEmail(email) {
  const db = loadDb();
  return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
}

function registerUser({ fullName, email, password, userRole, branch, cgpa, backlogs }) {
  const db = loadDb();
  if (findUserByEmail(email)) {
    return { error: "An account with this email already exists." };
  }

  const user = {
    id: generateId(),
    full_name: fullName,
    email: email.toLowerCase(),
    password,
    user_role: userRole,
    company_meta: null,
    created_at: new Date().toISOString(),
  };

  db.users.push(user);

  if (userRole === "student") {
    db.studentDetails[user.id] = {
      id: user.id,
      branch: branch || "Not specified",
      cgpa: parseFloat(cgpa) || 0,
      backlogs: parseInt(backlogs, 10) || 0,
      skills: [],
      resume_url: null,
      university: "",
      year: "",
    };
  }

  saveDb(db);
  setSession(user.id);
  return { user };
}

function loginUser(email, password) {
  const user = findUserByEmail(email);
  if (!user || user.password !== password) {
    return { error: "Invalid email or password." };
  }
  setSession(user.id);
  logLoginActivity(user.id, user.full_name, user.email, user.user_role);
  return { user };
}

function logLoginActivity(userId, fullName, email, role) {
  const db = loadDb();
  if (!db.loginHistory) db.loginHistory = [];
  db.loginHistory.push({
    id: generateId(),
    user_id: userId,
    full_name: fullName || 'Unknown',
    email: email || '',
    role: role || '',
    user_agent: navigator.userAgent || '',
    timestamp: new Date().toISOString(),
  });
  saveDb(db);
  // Try to enrich with IP/location async (non-blocking)
  try {
    fetch('https://ipapi.co/json/').then(function (r) { return r.json(); }).then(function (data) {
      if (!data || data.error) return;
      var db2 = loadDb();
      var entry = db2.loginHistory && db2.loginHistory[db2.loginHistory.length - 1];
      if (entry) {
        entry.ip = data.ip || '';
        entry.city = data.city || '';
        entry.region = data.region || '';
        entry.country = data.country_name || '';
        entry.org = data.org || '';
        saveDb(db2);
      }
    }).catch(function () {});
  } catch(e) {}
}

function logoutUser() {
  clearSession();
}

function getStudentDetails(userId) {
  const db = loadDb();
  return db.studentDetails[userId] || null;
}

function upsertStudentDetails(userId, data) {
  const db = loadDb();
  const existing = db.studentDetails[userId] || { id: userId };
  db.studentDetails[userId] = Object.assign(existing, {
    branch: data.branch,
    cgpa: parseFloat(data.cgpa) || 0,
    backlogs: parseInt(data.backlogs, 10) || 0,
    skills: data.skills || existing.skills || [],
    resume_url: data.resume_url || null,
    university: data.university || existing.university || "",
    year: data.year || existing.year || "",
    phone: data.phone || existing.phone || "",
  });
  saveDb(db);
  return db.studentDetails[userId];
}

function getOpenJobs() {
  const db = loadDb();
  return db.jobs.filter((j) => j.status === "open");
}

function getJobsByCompany(companyId) {
  const db = loadDb();
  return db.jobs.filter((j) => j.company_id === companyId);
}

function getAllJobs() {
  return loadDb().jobs;
}

function createJob(companyId, jobData) {
  const db = loadDb();
  const job = {
    id: generateId(),
    company_id: companyId,
    title: jobData.title,
    description: jobData.description,
    min_cgpa: parseFloat(jobData.min_cgpa),
    max_backlogs: parseInt(jobData.max_backlogs, 10),
    allowed_branches: jobData.allowed_branches,
    ctc: jobData.ctc,
    status: "open",
    job_type: jobData.job_type || "internship",
    duration: jobData.duration || "6 months",
    mode: jobData.mode || "hybrid",
    location: jobData.location || "Bangalore",
    created_at: new Date().toISOString(),
  };
  db.jobs.push(job);
  saveDb(db);
  return job;
}

function getCompanyMeta(companyId) {
  const db = loadDb();
  const user = db.users.find((u) => u.id === companyId);
  if (!user || !user.company_meta) {
    return { initials: "CO", color: "#5e5ce6", sector: "Technology" };
  }
  return user.company_meta;
}

function getCompanyName(companyId) {
  const db = loadDb();
  const company = db.users.find((u) => u.id === companyId);
  return company ? company.full_name : "Company";
}

function getApplicationsByStudent(studentId) {
  const db = loadDb();
  return db.applications.filter((a) => a.student_id === studentId);
}

function getApplicationsForCompany(companyId) {
  const db = loadDb();
  const jobIds = db.jobs.filter((j) => j.company_id === companyId).map((j) => j.id);
  return db.applications.filter((a) => jobIds.includes(a.job_id));
}

function getAllApplications() {
  return loadDb().applications;
}

function hasApplied(studentId, jobId) {
  const db = loadDb();
  return db.applications.some(
    (a) => a.student_id === studentId && a.job_id === jobId
  );
}

function getApplicationById(applicationId) {
  const db = loadDb();
  return db.applications.find((a) => a.id === applicationId) || null;
}

function createApplication(studentId, jobId, eligibilityPassed, formData) {
  const db = loadDb();
  const application = {
    id: generateId(),
    student_id: studentId,
    job_id: jobId,
    status: "applied",
    eligibility_passed: eligibilityPassed,
    form_data: formData,
    created_at: new Date().toISOString(),
  };
  db.applications.push(application);
  saveDb(db);
  return application;
}

function getJobById(jobId) {
  const db = loadDb();
  return db.jobs.find((j) => j.id === jobId) || null;
}

function getStudentCount() {
  const db = loadDb();
  return db.users.filter((u) => u.user_role === "student").length;
}

function getAllCompanies() {
  const db = loadDb();
  return db.users.filter((u) => u.user_role === "company");
}

function resetDemoData() {
  localStorage.removeItem(DB_KEY);
  clearSession();
  loadDb();
  seedDemoData(true);
}

function quickLogin(email) {
  seedDemoData();
  const user = findUserByEmail(email);
  if (!user) {
    return { error: "Demo account missing. Reset demo data from home page." };
  }
  setSession(user.id);
  return { user };
}

function updateApplicationStatus(applicationId, status, companyId) {
  const db = loadDb();
  const app = db.applications.find((a) => a.id === applicationId);
  if (!app) return { error: "Application not found." };

  const job = db.jobs.find((j) => j.id === app.job_id);
  if (!job || job.company_id !== companyId) {
    return { error: "Not allowed to update this application." };
  }

  const valid = [
    "applied",
    "test_shortlist",
    "interviewing",
    "selected",
    "rejected",
  ];
  if (!valid.includes(status)) {
    return { error: "Invalid status." };
  }

  app.status = status;
  saveDb(db);
  return { application: app };
}

function withdrawApplication(applicationId, studentId) {
  const db = loadDb();
  const app = db.applications.find((a) => a.id === applicationId);
  if (!app) return { error: "Application not found." };
  if (app.student_id !== studentId) return { error: "Not your application." };
  if (app.status === 'selected' || app.status === 'rejected') return { error: 'Cannot withdraw a finalized application.' };
  app.status = 'withdrawn';
  saveDb(db);
  return { application: app };
}

function ensureDemoUser(db, account) {
  var existing = db.users.find(function (u) { return u.email === account.email; });
  if (existing) return existing;
  var user = {
    id: generateId(),
    email: account.email,
    password: account.password,
    full_name: account.full_name,
    user_role: account.user_role,
    created_at: new Date().toISOString(),
  };
  db.users.push(user);
  if (account.student_id) user.student_id = account.student_id;
  if (account.branch) {
    db.studentDetails[user.id] = {
      branch: account.branch,
      cgpa: account.cgpa,
      backlogs: account.backlogs,
      university: account.university,
      year: account.year,
      skills: [],
      resume_url: null,
      phone: account.phone || "",
    };
  }
  if (account.company_meta) {
    user.company_meta = account.company_meta;
  }
  return user;
}

const DEMO_ACCOUNTS = [
  {
    email: "student@demo.com",
    password: "demo123",
    full_name: "Priya Sharma",
    user_role: "student",
    branch: "CSE",
    cgpa: 8.2,
    backlogs: 0,
    university: "RV College of Engineering",
    year: "4th Year",
    phone: "+91 98765 43210",
  },
  {
    email: "arjun@demo.com",
    password: "demo123",
    full_name: "Arjun Mehta",
    user_role: "student",
    branch: "ECE",
    cgpa: 7.6,
    backlogs: 0,
    university: "BMS College of Engineering",
    year: "4th Year",
    phone: "+91 87654 32109",
  },
  {
    email: "sneha@demo.com",
    password: "demo123",
    full_name: "Sneha Patel",
    user_role: "student",
    branch: "IT",
    cgpa: 7.1,
    backlogs: 1,
    university: "PES University",
    year: "3rd Year",
    phone: "+91 76543 21098",
  },
  {
    email: "hr@techcorp.demo",
    password: "demo123",
    full_name: "TechCorp India",
    user_role: "company",
    company_meta: { initials: "TC", color: "#5e5ce6", sector: "Enterprise SaaS" },
  },
  {
    email: "campus@razorpay.demo",
    password: "demo123",
    full_name: "Razorpay",
    user_role: "company",
    company_meta: { initials: "RZ", color: "#0C2451", sector: "Fintech" },
  },
  {
    email: "careers@flipkart.demo",
    password: "demo123",
    full_name: "Flipkart",
    user_role: "company",
    company_meta: { initials: "FK", color: "#2874F0", sector: "E-commerce" },
  },
  {
    email: "campus@infosys.demo",
    password: "demo123",
    full_name: "Infosys",
    user_role: "company",
    company_meta: { initials: "IN", color: "#007CC3", sector: "IT Services" },
  },
  {
    email: "india-campus@microsoft.demo",
    password: "demo123",
    full_name: "Microsoft India",
    user_role: "company",
    company_meta: { initials: "MS", color: "#00A4EF", sector: "Technology" },
  },
  {
    email: "eng-hiring@swiggy.demo",
    password: "demo123",
    full_name: "Swiggy",
    user_role: "company",
    company_meta: { initials: "SW", color: "#FC8019", sector: "Food Tech" },
  },
  {
    email: "amzn-campus@amazon.demo",
    password: "demo123",
    full_name: "Amazon",
    user_role: "company",
    company_meta: { initials: "AM", color: "#FF9900", sector: "E-commerce & Cloud" },
  },
  {
    email: "campus@gs.demo",
    password: "demo123",
    full_name: "Goldman Sachs",
    user_role: "company",
    company_meta: { initials: "GS", color: "#6B96C3", sector: "Finance" },
  },
  {
    email: "tpo@college.demo",
    password: "demo123",
    full_name: "Dr. Rajesh Kumar",
    user_role: "tpo",
    },
  ];

// ─── Export & Database Stats ─────────────────────────────────────

function escapeHtml(t) {
  if (t == null) return '';
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getDatabaseStats() {
  var db = loadDb();
  return {
    users: (db.users || []).length,
    jobs: (db.jobs || []).length,
    applications: (db.applications || []).length,
    interviewSlots: (db.interviewSlots || []).length,
    blogs: (db.blogs || []).length,
    events: (db.events || []).length,
    workshops: (db.workshops || []).length,
    workshopRegistrations: (db.workshopRegistrations || []).length,
    notifications: (db.notifications || []).length,
    savedJobs: (db.savedJobs || []).length,
    atsHistory: (db.atsHistory || []).length,
    studentResumes: (db.studentResumes || []).length,
    loginHistory: (db.loginHistory || []).length,
  };
}

function exportToCSV(headers, rows, filename) {
  var csvContent = headers.join(',') + '\n';
  rows.forEach(function (row) {
    var escaped = row.map(function (cell) {
      var str = String(cell == null ? '' : cell);
      if (str.indexOf(',') !== -1 || str.indexOf('"') !== -1 || str.indexOf('\n') !== -1) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    });
    csvContent += escaped.join(',') + '\n';
  });
  var blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  var link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename + '.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function exportTableToCSV(tableName) {
  var db = loadDb();
  var data = db[tableName] || [];
  if (data.length === 0) { alert('No data in "' + tableName + '" table.'); return; }
  var headers = Object.keys(data[0]);
  var rows = data.map(function (row) {
    return headers.map(function (h) { return row[h]; });
  });
  exportToCSV(headers, rows, tableName + '_export');
}

function exportWorkshopRegistrationsToCSV(workshopId) {
  var ws = getWorkshopById(workshopId);
  var title = ws ? ws.title : 'workshop';
  var regs = getWorkshopRegistrations(workshopId);
  if (regs.length === 0) { alert('No registrations for this workshop.'); return; }
  var headers = ['#', 'Full Name', 'Email', 'Phone', 'Branch', 'Year', 'Registered At'];
  var rows = regs.map(function (r, i) {
    return [i + 1, r.full_name, r.email, r.phone, r.branch || '—', r.year || '—', new Date(r.registered_at).toLocaleString()];
  });
  exportToCSV(headers, rows, title.replace(/[^a-z0-9]/gi, '_') + '_registrations');
}

function exportApplicationsToCSV() {
  var apps = getAllApplications();
  if (apps.length === 0) { alert('No applications found.'); return; }
  var headers = ['ID', 'Student ID', 'Job ID', 'Status', 'Applied At'];
  var rows = apps.map(function (a) {
    return [a.id, a.student_id, a.job_id, a.status, new Date(a.created_at || a.applied_at).toLocaleString()];
  });
  exportToCSV(headers, rows, 'all_applications');
}

function exportUsersToCSV() {
  var users = loadDb().users || [];
  if (users.length === 0) { alert('No users found.'); return; }
  var headers = ['Name', 'Email', 'Role', 'Registered At'];
  var rows = users.map(function (u) {
    return [u.full_name || '—', u.email || '—', u.user_role || '—', u.created_at ? new Date(u.created_at).toLocaleString() : '—'];
  });
  exportToCSV(headers, rows, 'all_users');
}

function buildJobsCatalog(companiesByEmail) {
  const J = function (companyEmail, data) {
    return Object.assign(
      {
        id: generateId(),
        company_id: companiesByEmail[companyEmail].id,
        status: "open",
        job_type: "internship",
        created_at: new Date().toISOString(),
      },
      data
    );
  };

  return [
    J("hr@techcorp.demo", {
      title: "Software Engineering Intern",
      description:
        "Join our platform team building next-gen B2B tools. You'll ship features in React/Node, participate in code reviews, and own a capstone project over 6 months.",
      min_cgpa: 7.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "ECE"],
      ctc: "₹45,000 / month",
      duration: "6 months",
      mode: "hybrid",
      location: "Bangalore",
    }),
    J("hr@techcorp.demo", {
      title: "Product Management Intern",
      description:
        "Work with PMs on roadmap discovery, user research, and PRDs. Ideal for analytical minds with strong communication.",
      min_cgpa: 7.0,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "MBA"],
      ctc: "₹40,000 / month",
      duration: "6 months",
      mode: "onsite",
      location: "Bangalore",
    }),
    J("campus@razorpay.demo", {
      title: "Backend Engineering Intern",
      description:
        "Build high-throughput payment APIs in Go/Java. Mentorship from senior engineers, on-call shadowing, and fintech exposure.",
      min_cgpa: 8.0,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT"],
      ctc: "₹60,000 / month",
      duration: "6 months",
      mode: "hybrid",
      location: "Bangalore",
    }),
    J("campus@razorpay.demo", {
      title: "Data Science Intern",
      description:
        "Fraud detection, risk models, and experimentation. Python, SQL, and basic ML required.",
      min_cgpa: 7.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "ECE"],
      ctc: "₹55,000 / month",
      duration: "6 months",
      mode: "remote",
      location: "Remote",
    }),
    J("careers@flipkart.demo", {
      title: "SDE Intern — Supply Chain",
      description:
        "Optimize logistics algorithms and build internal tools at India's largest e-commerce scale.",
      min_cgpa: 7.5,
      max_backlogs: 1,
      allowed_branches: ["CSE", "IT", "ISE"],
      ctc: "₹50,000 / month",
      duration: "6 months",
      mode: "onsite",
      location: "Bangalore",
    }),
    J("careers@flipkart.demo", {
      title: "Android Development Intern",
      description:
        "Ship features on the Flipkart app. Kotlin, Jetpack Compose, and performance tuning.",
      min_cgpa: 7.0,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT"],
      ctc: "₹48,000 / month",
      duration: "6 months",
      mode: "hybrid",
      location: "Bangalore",
    }),
    J("campus@infosys.demo", {
      title: "Systems Engineering Intern",
      description:
        "Enterprise consulting exposure, mainframe modernization, and cloud migration projects.",
      min_cgpa: 6.5,
      max_backlogs: 2,
      allowed_branches: [],
      ctc: "₹25,000 / month",
      duration: "12 months",
      mode: "onsite",
      location: "Mysore / Pune",
    }),
    J("campus@infosys.demo", {
      title: "Digital Specialist Intern",
      description:
        "Salesforce, ServiceNow, and low-code platforms. Training provided.",
      min_cgpa: 6.0,
      max_backlogs: 3,
      allowed_branches: [],
      ctc: "₹22,000 / month",
      duration: "6 months",
      mode: "onsite",
      location: "Multiple cities",
    }),
    J("india-campus@microsoft.demo", {
      title: "Explore Microsoft Intern",
      description:
        "Rotational program across Azure, Office, and Gaming. World-class mentorship and conversion opportunities.",
      min_cgpa: 8.0,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "ECE"],
      ctc: "₹1,25,000 / month",
      duration: "12 weeks",
      mode: "hybrid",
      location: "Hyderabad / Bangalore",
    }),
    J("india-campus@microsoft.demo", {
      title: "Cloud Solutions Intern",
      description:
        "Customer-facing technical role supporting Azure adoption. Certifications sponsored.",
      min_cgpa: 7.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT"],
      ctc: "₹80,000 / month",
      duration: "6 months",
      mode: "hybrid",
      location: "Hyderabad",
    }),
    J("eng-hiring@swiggy.demo", {
      title: "Full Stack Engineering Intern",
      description:
        "Build features for restaurant partners and delivery logistics. Fast-paced startup environment.",
      min_cgpa: 7.0,
      max_backlogs: 1,
      allowed_branches: ["CSE", "IT", "MCA"],
      ctc: "₹42,000 / month",
      duration: "6 months",
      mode: "hybrid",
      location: "Bangalore",
    }),
    J("eng-hiring@swiggy.demo", {
      title: "ML Engineering Intern",
      description:
        "Demand forecasting, ETA prediction, and recommendation systems.",
      min_cgpa: 7.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT"],
      ctc: "₹55,000 / month",
      duration: "6 months",
      mode: "onsite",
      location: "Bangalore",
    }),
    J("amzn-campus@amazon.demo", {
      title: "SDE Intern — AWS",
      description:
        "Distributed systems at global scale. Leadership principles culture, bar-raiser interviews.",
      min_cgpa: 7.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "ECE"],
      ctc: "₹1,10,000 / month",
      duration: "6 months",
      mode: "onsite",
      location: "Bangalore / Chennai",
    }),
    J("amzn-campus@amazon.demo", {
      title: "Business Intelligence Intern",
      description:
        "SQL, QuickSight, and data pipelines for retail operations.",
      min_cgpa: 7.0,
      max_backlogs: 1,
      allowed_branches: ["CSE", "IT", "ISE"],
      ctc: "₹65,000 / month",
      duration: "6 months",
      mode: "hybrid",
      location: "Bangalore",
    }),
    J("campus@gs.demo", {
      title: "Engineering Analyst Intern",
      description:
        "Low-latency trading systems, risk analytics, and quantitative research support.",
      min_cgpa: 8.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "ECE"],
      ctc: "₹1,50,000 / month",
      duration: "10 weeks",
      mode: "onsite",
      location: "Bangalore",
    }),
    J("campus@gs.demo", {
      title: "Operations Analyst Intern",
      description:
        "Process optimization and data-driven decision making in global markets.",
      min_cgpa: 7.5,
      max_backlogs: 0,
      allowed_branches: ["CSE", "IT", "MBA"],
      ctc: "₹90,000 / month",
      duration: "8 weeks",
      mode: "onsite",
      location: "Bangalore",
    }),
    J("hr@techcorp.demo", {
      title: "Graduate Trainee — Full Time",
      description:
        "Rotational program leading to full-time offer. All engineering branches welcome with strong academics.",
      min_cgpa: 6.5,
      max_backlogs: 2,
      allowed_branches: [],
      ctc: "12 LPA",
      job_type: "fulltime",
      duration: "Permanent",
      mode: "hybrid",
      location: "Bangalore",
    }),
  ];
}

function seedSampleApplications(db, students, jobs) {
  if (db.applications.length > 0) return;

  const priya = students["student@demo.com"];
  const arjun = students["arjun@demo.com"];
  const sneha = students["sneha@demo.com"];
  if (!priya || !jobs.length) return;

  const sampleForm = {
    personal: {
      phone: "+91 98765 43210",
      linkedin: "linkedin.com/in/priyasharma",
      city: "Bangalore",
      dob: "2002-05-15",
    },
    academic: {
      university: "RV College of Engineering",
      year: "4th Year",
      branch: "CSE",
      cgpa: 8.2,
      backlogs: 0,
      semester: "8",
    },
    skills: {
      technical: "JavaScript, React, Node.js, Python",
      tools: "Git, Docker, Figma",
      certifications: "AWS Cloud Practitioner",
    },
    experience: {
      projects: "Campus placement portal, ML attendance system",
      prior_internships: "Startup web dev intern (2 months)",
    },
    preferences: {
      duration: "6 months",
      mode: "hybrid",
      location: "Bangalore",
      stipend_min: "40000",
      join_date: "2025-06-01",
    },
    documents: {
      resume_url: "https://drive.google.com/resume-priya",
      portfolio_url: "https://github.com/priyasharma",
      cover_letter: "Passionate about building products at scale.",
    },
    statement: {
      why_company: "Aligned with your mission and tech stack.",
      career_goals: "Full-time SDE role post-internship.",
    },
  };

  const apps = [
    { student: priya, jobIndex: 0, status: "interviewing", eligibility: true },
    { student: priya, jobIndex: 2, status: "test_shortlist", eligibility: true },
    { student: priya, jobIndex: 8, status: "applied", eligibility: true },
    { student: arjun, jobIndex: 4, status: "applied", eligibility: true },
    { student: arjun, jobIndex: 6, status: "rejected", eligibility: true },
    { student: sneha, jobIndex: 6, status: "applied", eligibility: true },
    { student: sneha, jobIndex: 9, status: "selected", eligibility: true },
  ];

  apps.forEach(function (a) {
    if (!a.student || !jobs[a.jobIndex]) return;
    db.applications.push({
      id: generateId(),
      student_id: a.student.id,
      job_id: jobs[a.jobIndex].id,
      status: a.status,
      eligibility_passed: a.eligibility,
      form_data: JSON.parse(JSON.stringify(sampleForm)),
      created_at: new Date(Date.now() - Math.random() * 14 * 86400000).toISOString(),
    });
  });
}

// ─── Phase 2: Interview Slots ─────────────────────────────────────────

function getInterviewSlots(filters) {
  const db = loadDb();
  let slots = db.interviewSlots || [];
  if (filters) {
    if (filters.job_id) slots = slots.filter(function (s) { return s.job_id === filters.job_id; });
    if (filters.company_id) slots = slots.filter(function (s) { return s.company_id === filters.company_id; });
    if (filters.status) slots = slots.filter(function (s) { return s.status === filters.status; });
    if (filters.student_id) slots = slots.filter(function (s) { return s.student_id === filters.student_id; });
  }
  return slots.sort(function (a, b) { return new Date(a.start_time) - new Date(b.start_time); });
}

function createInterviewSlot(jobId, companyId, startTime, endTime, meetingLink, roundType) {
  const db = loadDb();
  if (!db.interviewSlots) db.interviewSlots = [];
  const slot = {
    id: generateId(),
    job_id: jobId,
    company_id: companyId,
    student_id: null,
    start_time: startTime,
    end_time: endTime,
    meeting_link: meetingLink || '',
    round_type: roundType || 'technical',
    status: 'available',
    created_at: new Date().toISOString(),
  };
  db.interviewSlots.push(slot);
  saveDb(db);
  return slot;
}

function createInterviewSlotBatch(jobId, companyId, date, startHour, endHour, meetingLink, roundType) {
  const slots = [];
  const startDate = new Date(date + 'T' + String(startHour).padStart(2, '0') + ':00:00');
  const endDate = new Date(date + 'T' + String(endHour).padStart(2, '0') + ':00:00');
  const cursor = new Date(startDate);
  while (cursor < endDate) {
    const slotEnd = new Date(cursor.getTime() + 30 * 60 * 1000);
    slots.push(createInterviewSlot(jobId, companyId, cursor.toISOString(), slotEnd.toISOString(), meetingLink, roundType));
    cursor.setTime(slotEnd.getTime());
  }
  return slots;
}

function bookInterviewSlot(slotId, studentId) {
  const db = loadDb();
  const slot = (db.interviewSlots || []).find(function (s) { return s.id === slotId; });
  if (!slot) return { error: 'Slot not found.' };
  if (slot.status !== 'available') return { error: 'Slot is already booked.' };
  slot.status = 'booked';
  slot.student_id = studentId;
  saveDb(db);
  return { slot: slot };
}

function releaseInterviewSlot(slotId) {
  const db = loadDb();
  const slot = (db.interviewSlots || []).find(function (s) { return s.id === slotId; });
  if (!slot) return { error: 'Slot not found.' };
  slot.status = 'available';
  slot.student_id = null;
  saveDb(db);
  return { slot: slot };
}

function getBookedSlotsForStudent(studentId) {
  return getInterviewSlots({ student_id: studentId, status: 'booked' });
}

function cancelStudentInterviewSlot(slotId, studentId) {
  const db = loadDb();
  const slot = (db.interviewSlots || []).find(function (s) { return s.id === slotId; });
  if (!slot) return { error: 'Slot not found.' };
  if (slot.student_id !== studentId) return { error: 'This slot is not yours to cancel.' };
  slot.status = 'available';
  slot.student_id = null;
  saveDb(db);
  return { slot: slot };
}

function getStudentUpcomingInterviews(studentId) {
  const now = new Date().toISOString();
  const db = loadDb();
  return (db.interviewSlots || []).filter(function (s) {
    return s.student_id === studentId && s.status === 'booked' && s.start_time > now;
  }).sort(function (a, b) { return new Date(a.start_time) - new Date(b.start_time); });
}

function getStudentPastInterviews(studentId) {
  const now = new Date().toISOString();
  const db = loadDb();
  return (db.interviewSlots || []).filter(function (s) {
    return s.student_id === studentId && s.status === 'booked' && s.start_time <= now;
  }).sort(function (a, b) { return new Date(b.start_time) - new Date(a.start_time); });
}

function setInterviewNote(slotId, note) {
  const db = loadDb();
  if (!db.interviewNotes) db.interviewNotes = {};
  db.interviewNotes[slotId] = note;
  saveDb(db);
}

function getInterviewNote(slotId) {
  const db = loadDb();
  return (db.interviewNotes || {})[slotId] || '';
}

// ─── Phase 4: Blogs ─────────────────────────────────────────────

function getAllBlogs() {
  return (loadDb().blogs || []).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
}

function getBlogById(blogId) {
  return (loadDb().blogs || []).find(function (b) { return b.id === blogId; }) || null;
}

function getBlogsByCategory(category) {
  return (loadDb().blogs || []).filter(function (b) { return b.category === category; })
    .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
}

// ─── Phase 4: Saved Jobs ─────────────────────────────────────────

function getSavedJobs(studentId) {
  return (loadDb().savedJobs || []).filter(function (s) { return s.student_id === studentId; });
}

function isJobSaved(studentId, jobId) {
  return (loadDb().savedJobs || []).some(function (s) { return s.student_id === studentId && s.job_id === jobId; });
}

function toggleSaveJob(studentId, jobId) {
  const db = loadDb();
  if (!db.savedJobs) db.savedJobs = [];
  var existing = db.savedJobs.find(function (s) { return s.student_id === studentId && s.job_id === jobId; });
  if (existing) {
    db.savedJobs = db.savedJobs.filter(function (s) { return s.id !== existing.id; });
    saveDb(db);
    return { saved: false };
  }
  db.savedJobs.push({ id: generateId(), student_id: studentId, job_id: jobId, created_at: new Date().toISOString() });
  saveDb(db);
  return { saved: true };
}

// ─── Phase 4: Notifications ──────────────────────────────────────

function getNotifications(studentId) {
  return (loadDb().notifications || []).filter(function (n) { return n.student_id === studentId; })
    .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
}

function getUnreadNotificationCount(studentId) {
  return (loadDb().notifications || []).filter(function (n) { return n.student_id === studentId && !n.read; }).length;
}

function addNotification(studentId, type, message, link, detail) {
  const db = loadDb();
  if (!db.notifications) db.notifications = [];
  db.notifications.push({
    id: generateId(),
    student_id: studentId,
    type: type || 'info',
    message: message,
    link: link || '',
    detail: detail || '',
    read: false,
    created_at: new Date().toISOString(),
  });
  saveDb(db);
}

function markNotificationRead(notificationId) {
  const db = loadDb();
  var n = (db.notifications || []).find(function (x) { return x.id === notificationId; });
  if (n) { n.read = true; saveDb(db); }
}

function markAllNotificationsRead(studentId) {
  const db = loadDb();
  (db.notifications || []).forEach(function (n) {
    if (n.student_id === studentId) n.read = true;
  });
  saveDb(db);
}

// ─── Phase 4: Events ─────────────────────────────────────────────

function getAllEvents() {
  return (loadDb().events || []).sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
}

function getUpcomingEvents() {
  var now = new Date().toISOString().slice(0, 10);
  return (loadDb().events || []).filter(function (e) { return e.date >= now; })
    .sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
}

// ─── Phase 4: Seed Blogs & Events ────────────────────────────────

function seedBlogs(db) {
  db.blogs = [
    {
      id: generateId(),
      title: '5 Tips to Ace Your Technical Interview',
      excerpt: 'Technical interviews can be nerve-wracking. Here are proven strategies from hiring managers at top tech companies to help you prepare and succeed.',
      content: 'Technical interviews test not just your coding skills but your problem-solving approach. Here are 5 tips:\n\n1. Master the Fundamentals: Data structures, algorithms, and system design basics are non-negotiable.\n\n2. Practice Out Loud: Explain your thought process as you code. Interviewers want to see how you think.\n\n3. Ask Clarifying Questions: Don\'t jump into code. Understand the problem fully first.\n\n4. Write Clean Code: Use meaningful variable names, handle edge cases, and think about time complexity.\n\n5. Follow Up: Send a thank-you note mentioning something specific from the interview.',
      category: 'Interview Tips',
      author: 'CampusRecruit Team',
      read_time: '4 min',
      image: '🎯',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: generateId(),
      title: 'How to Write an ATS-Friendly Resume',
      excerpt: 'Most companies use Applicant Tracking Systems to filter resumes. Learn how to optimize yours to pass the ATS scan every time.',
      content: 'An ATS-friendly resume is structured and keyword-optimized. Key principles:\n\n• Use Standard Section Headings: Experience, Education, Skills, Projects\n• Include Job-Specific Keywords: Mirror the language from the job description\n• Avoid Graphics and Tables: ATS can\'t parse images or complex layouts\n• Use Simple Formatting: Bullet points, standard fonts, consistent date formats\n• Save as PDF or DOCX: Check the application instructions\n\nOur AI Resume Analyzer tool can help you check your ATS score instantly!',
      category: 'Resume Tips',
      author: 'Priya Sharma',
      read_time: '3 min',
      image: '📄',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: generateId(),
      title: 'Top Skills Recruiters Look for in 2025',
      excerpt: 'The job market is evolving fast. Discover which technical and soft skills will make you stand out to recruiters this year.',
      content: 'Based on analysis of 10,000+ job descriptions on our platform:\n\n🔥 Most In-Demand Tech Skills:\n• JavaScript/TypeScript — 72% of tech roles\n• Python — 65% (especially for AI/ML roles)\n• SQL — 58%\n• React — 45%\n• Cloud (AWS/Azure) — 40%\n\n💪 Top Soft Skills:\n• Communication — #1 across all roles\n• Problem-solving — 89% of job descriptions\n• Adaptability — Fast-growing requirement\n\nTip: Focus on building T-shaped skills — deep expertise in one area plus broad knowledge of adjacent fields.',
      category: 'Career Advice',
      author: 'CampusRecruit Team',
      read_time: '5 min',
      image: '📊',
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
    {
      id: generateId(),
      title: 'From Campus to Corporate: My Internship Journey',
      excerpt: 'A first-hand account of transitioning from college life to a corporate internship at a top fintech company.',
      content: 'When I started my internship at Razorpay, I was nervous. Here\'s what I learned:\n\nWeek 1-2: The Learning Curve\nEverything moves fast. Don\'t be afraid to ask questions. Your mentors expect you to be curious.\n\nWeek 3-4: First Project\nI was tasked with building an internal dashboard. Using React and Node.js, I shipped my first feature by week 4.\n\nMonth 2: Making an Impact\nBy now I was attending stand-ups, contributing to code reviews, and owning smaller features independently.\n\nKey Takeaways:\n• Communicate proactively\n• Document your work\n• Build relationships across teams\n• Ask for feedback regularly',
      category: 'Student Stories',
      author: 'Arjun Mehta',
      read_time: '6 min',
      image: '🌟',
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    {
      id: generateId(),
      title: 'Understanding CTC: What Every Student Should Know',
      excerpt: 'CTC vs take-home salary — understand the difference before you accept an offer. A complete breakdown for campus placements.',
      content: 'CTC (Cost to Company) is NOT your take-home salary. Here\'s what it includes:\n\n💰 Components:\n• Base Salary (40-50% of CTC)\n• Bonuses (performance + annual)\n• Stock Options/ESOPs\n• Benefits (insurance, gym, meals)\n• Retirement (PF, gratuity)\n\n🧮 Example: ₹12 LPA CTC\n• Base: ~₹6 LPA\n• Variable Bonus: ~₹1 LPA\n• Stock: ~₹2 LPA (vested over 4 years)\n• Benefits: ~₹2 LPA\n• PF: ~₹1 LPA\n\nTake-home: ~₹60,000/month\n\nAlways ask for a full compensation breakdown before accepting!',
      category: 'Career Advice',
      author: 'CampusRecruit Team',
      read_time: '4 min',
      image: '💰',
      created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    },
    {
      id: generateId(),
      title: 'Company Spotlight: Life as a Software Intern at Microsoft',
      excerpt: 'Get an inside look at what it\'s like to intern at Microsoft India — culture, projects, perks, and conversion tips.',
      content: 'Microsoft India hires hundreds of interns each year across Bangalore and Hyderabad.\n\n🏢 Culture: Inclusive, growth-oriented, with a strong emphasis on work-life balance.\n\n💻 Tech Stack: C#, .NET, Azure, TypeScript, React — but you\'ll find everything.\n\n🎁 Perks: Competitive stipend, housing allowance, gym membership, free meals, mentorship programs.\n\n📈 Conversion Rate: ~60% of interns get a full-time offer.\n\nTips from former interns:\n• Network with your pod and mentor\n• Present your project at the intern showcase\n• Ask for feedback mid-internship\n• Explore different teams through brown bag sessions',
      category: 'Company Insights',
      author: 'CampusRecruit Team',
      read_time: '5 min',
      image: '🏢',
      created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
  ];
}

function seedEvents(db) {
  var today = new Date();
  db.events = [
    {
      id: generateId(),
      title: 'Resume Building Workshop',
      description: 'Learn how to craft a standout resume with our placement experts. Bring your current resume for live feedback.',
      date: new Date(today.getTime() + 3 * 86400000).toISOString().slice(0, 10),
      time: '14:00',
      type: 'workshop',
      location: 'Seminar Hall A',
    },
    {
      id: generateId(),
      title: 'Mock Interview Drive — TechCorp',
      description: 'Practice your interview skills with real recruiters from TechCorp. Limited to 20 students.',
      date: new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10),
      time: '10:00',
      type: 'mock_interview',
      location: 'Online (Meet)',
    },
    {
      id: generateId(),
      title: 'Tech Talk: Future of AI in Fintech',
      description: 'Industry experts from Razorpay discuss how AI is transforming payments and what skills you need.',
      date: new Date(today.getTime() + 12 * 86400000).toISOString().slice(0, 10),
      time: '15:30',
      type: 'tech_talk',
      location: 'Auditorium',
    },
    {
      id: generateId(),
      title: 'Placement Drive — Microsoft India',
      description: 'On-campus recruitment drive for Explore Microsoft Internship program. Pre-placement talk at 9 AM.',
      date: new Date(today.getTime() + 20 * 86400000).toISOString().slice(0, 10),
      time: '09:00',
      type: 'placement_drive',
      location: 'Conference Hall',
    },
  ];
}

// ─── Phase 2: DB_SEED_VERSION bump ────────────────────────────────────

function seedDemoData(force) {
  const db = loadDb();

  if (!force && db.seedVersion === DB_SEED_VERSION) {
    return;
  }

  // Migrate existing student details with missing fields
  DEMO_ACCOUNTS.forEach(function (account) {
    if (account.user_role !== 'student') return;
    var existing = db.users.find(function (u) { return u.email === account.email; });
    if (!existing) return;
    var sd = db.studentDetails[existing.id];
    if (sd) {
      if (sd.skills === undefined) sd.skills = [];
      if (sd.resume_url === undefined) sd.resume_url = null;
      if (sd.phone === undefined) sd.phone = account.phone || "";
    }
  });

  if (force) {
    db.users = [];
    db.studentDetails = {};
    db.jobs = [];
    db.applications = [];
  }

  const companiesByEmail = {};
  const studentsByEmail = {};

  DEMO_ACCOUNTS.forEach(function (account) {
    const user = ensureDemoUser(db, account);
    if (account.user_role === "company") {
      companiesByEmail[account.email] = user;
    }
    if (account.user_role === "student") {
      studentsByEmail[account.email] = user;
    }
  });

  const needsCatalog = force || db.jobs.length < 15;

  if (needsCatalog) {
    db.jobs = buildJobsCatalog(companiesByEmail);
    db.applications = [];
    seedSampleApplications(db, studentsByEmail, db.jobs);

    db.interviewSlots = [];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    db.jobs.slice(0, 4).forEach(function (job) {
      for (let d = 0; d < 3; d++) {
        const day = new Date(tomorrow);
        day.setDate(day.getDate() + d);
        const dateStr = day.toISOString().slice(0, 10);
        for (let h = 9; h < 17; h++) {
          const start = new Date(day);
          start.setHours(h, 0, 0, 0);
          const end = new Date(start.getTime() + 30 * 60 * 1000);
          db.interviewSlots.push({
            id: generateId(),
            job_id: job.id,
            company_id: job.company_id,
            student_id: null,
            start_time: start.toISOString(),
            end_time: end.toISOString(),
            meeting_link: 'https://meet.google.com/' + generateId().slice(0, 12),
            status: 'available',
            created_at: new Date().toISOString(),
          });
        }
      }
    });
  }

  // Always (re-)seed blogs, events, workshops on version mismatch or if missing
  if (force || db.seedVersion !== DB_SEED_VERSION || !db.workshops || db.workshops.length < 4) {
    seedBlogs(db);
    seedEvents(db);
    seedWorkshops(db);
  }

  db.seedVersion = DB_SEED_VERSION;
  saveDb(db);
}

// ─── Missing CRUD: ATS Cache ─────────────────────────────────────

function getAtsCacheKey(jobId, studentId) {
  return jobId + '|' + studentId;
}

function getAtsCachedResult(key) {
  return (loadDb().atsCache || {})[key] || null;
}

function setAtsCachedResult(key, data) {
  const db = loadDb();
  if (!db.atsCache) db.atsCache = {};
  db.atsCache[key] = data;
  saveDb(db);
}

// ─── Missing CRUD: Student Resumes ───────────────────────────────

function getStudentResumes(studentId) {
  return (loadDb().studentResumes || []).filter(function (r) { return r.student_id === studentId; });
}

function getStudentResumeById(resumeId) {
  return (loadDb().studentResumes || []).find(function (r) { return r.id === resumeId; }) || null;
}

function saveStudentResume(studentId, name, content) {
  const db = loadDb();
  if (!db.studentResumes) db.studentResumes = [];
  const existing = db.studentResumes.find(function (r) { return r.student_id === studentId && r.name === name; });
  if (existing) {
    existing.content = content;
    existing.updated_at = new Date().toISOString();
  } else {
    db.studentResumes.push({
      id: generateId(),
      student_id: studentId,
      name: name,
      content: content,
      created_at: new Date().toISOString(),
    });
  }
  saveDb(db);
  return existing || db.studentResumes[db.studentResumes.length - 1];
}

function deleteStudentResume(resumeId) {
  const db = loadDb();
  db.studentResumes = (db.studentResumes || []).filter(function (r) { return r.id !== resumeId; });
  saveDb(db);
}

// ─── Missing CRUD: ATS Score History ──────────────────────────────

function addAtsScoreRecord(studentId, jobId, score, breakdown) {
  const db = loadDb();
  if (!db.atsHistory) db.atsHistory = [];
  db.atsHistory.push({
    id: generateId(),
    student_id: studentId,
    job_id: jobId,
    score: score,
    breakdown: breakdown || {},
    created_at: new Date().toISOString(),
  });
  saveDb(db);
}

function getAtsScoreHistoryForJob(jobId, studentId) {
  return (loadDb().atsHistory || []).filter(function (h) {
    return h.job_id === jobId && h.student_id === studentId;
  }).sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
}

// ─── Missing CRUD: Kanban ─────────────────────────────────────────

function getKanbanApplications(companyId) {
  const db = loadDb();
  const jobIds = db.jobs.filter(function (j) { return j.company_id === companyId; }).map(function (j) { return j.id; });
  return db.applications.filter(function (a) { return jobIds.indexOf(a.job_id) !== -1; }).map(function (a) {
    const student = db.users.find(function (u) { return u.id === a.student_id; });
    const details = db.studentDetails[a.student_id] || {};
    return Object.assign({}, a, {
      full_name: student ? student.full_name : 'Unknown',
      email: student ? student.email : '',
      branch: details.branch || '',
      cgpa: details.cgpa || 0,
    });
  });
}

function moveKanbanCard(applicationId, targetStatus, companyId) {
  const db = loadDb();
  const app = db.applications.find(function (a) { return a.id === applicationId; });
  if (!app) return { error: 'Application not found.' };
  const job = db.jobs.find(function (j) { return j.id === app.job_id; });
  if (!job || job.company_id !== companyId) return { error: 'Not allowed.' };
  const valid = ['applied', 'shortlisted', 'test_shortlist', 'interviewing', 'selected', 'rejected'];
  if (valid.indexOf(targetStatus) === -1) return { error: 'Invalid status.' };
  app.status = targetStatus;
  saveDb(db);
  return { success: true };
}

// ─── Workshop CRUD ────────────────────────────────────────────

function getAllWorkshops() {
  return (loadDb().workshops || []).sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
}

function getWorkshopById(id) {
  return (loadDb().workshops || []).find(function (w) { return w.id === id; }) || null;
}

function getUpcomingWorkshops() {
  var now = new Date().toISOString().slice(0, 10);
  return (loadDb().workshops || []).filter(function (w) { return w.date >= now; })
    .sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
}

function addWorkshop(data) {
  var db = loadDb();
  if (!db.workshops) db.workshops = [];
  var workshop = {
    id: generateId(),
    title: data.title,
    description: data.description || '',
    date: data.date,
    time: data.time || '10:00',
    location: data.location || '',
    capacity: parseInt(data.capacity) || 30,
    instructor: data.instructor || '',
    type: data.type || 'workshop',
    deadline: data.deadline || data.date,
    created_at: new Date().toISOString(),
  };
  db.workshops.push(workshop);
  saveDb(db);
  return workshop;
}

function deleteWorkshop(id) {
  var db = loadDb();
  db.workshops = (db.workshops || []).filter(function (w) { return w.id !== id; });
  db.workshopRegistrations = (db.workshopRegistrations || []).filter(function (r) { return r.workshop_id !== id; });
  saveDb(db);
}

function registerForWorkshop(workshopId, studentId, formData) {
  var db = loadDb();
  if (!db.workshopRegistrations) db.workshopRegistrations = [];
  var workshop = (db.workshops || []).find(function (w) { return w.id === workshopId; });
  if (!workshop) return { error: 'Workshop not found.' };
  var regs = db.workshopRegistrations.filter(function (r) { return r.workshop_id === workshopId; });
  if (regs.length >= workshop.capacity) return { error: 'Workshop is full.' };
  var already = db.workshopRegistrations.find(function (r) { return r.workshop_id === workshopId && r.student_id === studentId; });
  if (already) return { error: 'Already registered.' };
  var reg = {
    id: generateId(),
    workshop_id: workshopId,
    student_id: studentId,
    full_name: formData.full_name || '',
    email: formData.email || '',
    phone: formData.phone || '',
    branch: formData.branch || '',
    year: formData.year || '',
    registered_at: new Date().toISOString(),
  };
  db.workshopRegistrations.push(reg);
  saveDb(db);
  return { success: true, registration: reg };
}

function unregisterFromWorkshop(workshopId, studentId) {
  var db = loadDb();
  db.workshopRegistrations = (db.workshopRegistrations || []).filter(function (r) {
    return !(r.workshop_id === workshopId && r.student_id === studentId);
  });
  saveDb(db);
}

function getWorkshopRegistrations(workshopId) {
  return (loadDb().workshopRegistrations || []).filter(function (r) { return r.workshop_id === workshopId; });
}

function getStudentWorkshops(studentId) {
  var db = loadDb();
  var regs = (db.workshopRegistrations || []).filter(function (r) { return r.student_id === studentId; });
  return regs.map(function (r) {
    var workshop = (db.workshops || []).find(function (w) { return w.id === r.workshop_id; });
    return { registration: r, workshop: workshop || null };
  });
}

function getWorkshopRegistrationCount(workshopId) {
  return (loadDb().workshopRegistrations || []).filter(function (r) { return r.workshop_id === workshopId; }).length;
}

function isRegisteredForWorkshop(workshopId, studentId) {
  return !!(loadDb().workshopRegistrations || []).find(function (r) {
    return r.workshop_id === workshopId && r.student_id === studentId;
  });
}

// ─── Seed Workshops ───────────────────────────────────────────

function seedWorkshops(db) {
  var today = new Date();
  db.workshops = [
    {
      id: generateId(),
      title: 'Resume Building Workshop',
      description: 'Learn how to craft a standout resume with our placement experts. Bring your current resume for live feedback and get it reviewed on the spot.',
      date: new Date(today.getTime() + 3 * 86400000).toISOString().slice(0, 10),
      time: '14:00',
      location: 'Seminar Hall A',
      capacity: 30,
      instructor: 'Dr. Ananya Sharma',
      type: 'workshop',
      deadline: new Date(today.getTime() + 2 * 86400000).toISOString().slice(0, 10),
      created_at: new Date().toISOString(),
    },
    {
      id: generateId(),
      title: 'Aptitude Test Preparation Seminar',
      description: 'Master quantitative aptitude, logical reasoning, and verbal ability with proven strategies used by top placement toppers.',
      date: new Date(today.getTime() + 8 * 86400000).toISOString().slice(0, 10),
      time: '10:00',
      location: 'Auditorium',
      capacity: 100,
      instructor: 'Prof. Ramesh Iyer',
      type: 'seminar',
      deadline: new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10),
      created_at: new Date().toISOString(),
    },
    {
      id: generateId(),
      title: 'Soft Skills & GD Workshop',
      description: 'Group discussion techniques, body language, confidence building, and communication skills for campus placements.',
      date: new Date(today.getTime() + 14 * 86400000).toISOString().slice(0, 10),
      time: '09:00',
      location: 'Training Room 3',
      capacity: 25,
      instructor: 'Ms. Priya Mehta',
      type: 'workshop',
      deadline: new Date(today.getTime() + 12 * 86400000).toISOString().slice(0, 10),
      created_at: new Date().toISOString(),
    },
    {
      id: generateId(),
      title: 'Coding Interview Masterclass',
      description: 'Hands-on session covering DSA patterns, problem-solving strategies, and mock coding rounds with live feedback.',
      date: new Date(today.getTime() + 20 * 86400000).toISOString().slice(0, 10),
      time: '11:00',
      location: 'Computer Lab 2',
      capacity: 40,
      instructor: 'Mr. Arjun Nair',
      type: 'workshop',
      deadline: new Date(today.getTime() + 18 * 86400000).toISOString().slice(0, 10),
      created_at: new Date().toISOString(),
    },
  ];
}
