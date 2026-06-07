function analyzeResume(resumeText, jobDescription) {
  const cacheKey = getAtsCacheKey(resumeText, jobDescription);
  const cached = getAtsCachedResult(cacheKey);
  if (cached) return cached;

  const normalizedResume = resumeText.toLowerCase();
  const normalizedJob = jobDescription.toLowerCase();

  const techSkills = [
    'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust',
    'ruby', 'php', 'swift', 'kotlin', 'scala', 'html', 'css', 'sql',
    'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask',
    'spring', 'next.js', 'tailwind', 'bootstrap', 'jquery', 'sass',
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins',
    'git', 'github actions', 'ci/cd', 'linux', 'nginx', 'redis',
    'postgresql', 'mongodb', 'mysql', 'firebase', 'supabase', 'graphql',
    'rest api', 'api', 'microservices', 'system design', 'oop', 'dsa',
    'data structures', 'algorithms', 'machine learning', 'deep learning',
    'tensorflow', 'pytorch', 'nlp', 'computer vision', 'data science',
    'pandas', 'numpy', 'matplotlib', 'tableau', 'power bi', 'excel',
    'figma', 'photoshop', 'ui/ux', 'agile', 'scrum', 'jira',
  ];

  const softSkills = [
    'leadership', 'communication', 'teamwork', 'problem solving',
    'critical thinking', 'time management', 'collaboration', 'adaptability',
    'analytical', 'presentation', 'mentoring',
  ];

  const educationTerms = [
    'b.tech', 'b.e', 'm.tech', 'm.e', 'bca', 'mca', 'bsc', 'msc',
    'computer science', 'information technology', 'electronics',
    'cgpa', 'gpa', 'university', 'college', 'degree',
  ];

  const experienceTerms = [
    'internship', 'intern', 'experience', 'work', 'project', 'developed',
    'built', 'designed', 'implemented', 'optimized', 'deployed',
    'years of experience', 'full-time', 'part-time', 'freelance',
  ];

  const actionVerbs = [
    'achieved', 'increased', 'reduced', 'improved', 'led', 'managed',
    'created', 'launched', 'delivered', 'transformed', 'spearheaded',
    'architected', 'engineered', 'accelerated', 'generated',
  ];

  const certTerms = [
    'certified', 'certification', 'certificate', 'aws certified',
    'azure certified', 'google cloud', 'coursera', 'udemy', 'udacity',
    'google analytics', 'hubspot', 'salesforce', 'pmp', 'scrum master',
  ];

  function countMatches(terms, text) {
    let count = 0;
    terms.forEach(function (term) {
      var regex = new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
      if (regex.test(text)) count++;
    });
    return count;
  }

  function findKeywords(terms, text, present) {
    var result = [];
    terms.forEach(function (term) {
      var regex = new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
      var inResume = regex.test(normalizedResume);
      var inJob = regex.test(normalizedJob);
      if (present && inJob && !inResume) result.push(term);
      if (!present && inJob) result.push(term);
    });
    return result;
  }

  var jobTechSkills = findKeywords(techSkills, normalizedJob, false);
  var missingKeywords = findKeywords(techSkills, normalizedJob, true);
  var missingSoft = findKeywords(softSkills, normalizedJob, true);
  var resumeTechCount = countMatches(techSkills, normalizedResume);
  var jobTechCount = jobTechSkills.length;

  var resumeExpCount = countMatches(experienceTerms, normalizedResume);
  var resumeEduCount = countMatches(educationTerms, normalizedResume);
  var resumeSoftCount = countMatches(softSkills, normalizedResume);
  var resumeActionCount = countMatches(actionVerbs, normalizedResume);
  var resumeCertCount = countMatches(certTerms, normalizedResume);

  var techScore = jobTechCount > 0 ? (resumeTechCount / jobTechCount) * 30 : 15;
  var expScore = Math.min(resumeExpCount * 4, 20);
  var eduScore = Math.min(resumeEduCount * 4, 15);
  var softScore = Math.min(resumeSoftCount * 2.5, 10);
  var structScore = 0;
  var wordCount = resumeText.split(/\s+/).length;
  if (wordCount >= 200 && wordCount <= 600) structScore += 5;
  else if (wordCount >= 100) structScore += 3;
  if (resumeText.split(/\n/).length >= 5) structScore += 5;
  var actionScore = Math.min(resumeActionCount * 1.5, 5);
  var certScore = Math.min(resumeCertCount * 2.5, 5);

  var totalScore = Math.min(Math.round(techScore + expScore + eduScore + softScore + structScore + actionScore + certScore), 100);
  totalScore = Math.max(totalScore, 5);

  var improvements = [];

  if (missingKeywords.length > 0) {
    improvements.push({
      area: 'Technical Skills Gap',
      suggestion: 'Add experience with: ' + missingKeywords.slice(0, 6).join(', ') + '.',
      priority: missingKeywords.length > 4 ? 'high' : 'medium',
    });
  }

  if (resumeExpCount < 3) {
    improvements.push({
      area: 'Experience Depth',
      suggestion: 'Quantify your project impact with metrics — e.g., "improved performance by 40%".',
      priority: 'high',
    });
  } else if (resumeExpCount < 5) {
    improvements.push({
      area: 'Experience Depth',
      suggestion: 'Add more project details with specific technologies used and outcomes achieved.',
      priority: 'medium',
    });
  }

  if (resumeEduCount < 2) {
    improvements.push({
      area: 'Education Details',
      suggestion: 'Add your CGPA, relevant coursework, and academic achievements.',
      priority: 'medium',
    });
  }

  if (wordCount < 100) {
    improvements.push({
      area: 'Resume Length',
      suggestion: 'Expand your resume to 200-400 words with more project details.',
      priority: 'high',
    });
  } else if (wordCount > 600) {
    improvements.push({
      area: 'Resume Length',
      suggestion: 'Consider trimming to under 500 words — recruiters spend ~7 seconds scanning.',
      priority: 'medium',
    });
  }

  if (resumeSoftCount < 2) {
    improvements.push({
      area: 'Soft Skills',
      suggestion: 'Highlight leadership, teamwork, and communication from group projects.',
      priority: 'low',
    });
  }

  if (missingSoft.length > 0) {
    improvements.push({
      area: 'Soft Skills Alignment',
      suggestion: 'Mention: ' + missingSoft.slice(0, 3).join(', ') + ' in your experience section.',
      priority: 'medium',
    });
  }

  if (resumeActionCount < 3) {
    improvements.push({
      area: 'Action Verbs',
      suggestion: 'Use strong action verbs like "achieved", "delivered", "optimized" to describe your work.',
      priority: 'low',
    });
  }

  if (resumeCertCount === 0) {
    improvements.push({
      area: 'Certifications',
      suggestion: 'Add relevant certifications (AWS, Google, Coursera) to boost credibility.',
      priority: 'low',
    });
  }

  if (resumeText.length < 50) {
    improvements.push({
      area: 'Resume Content',
      suggestion: 'Paste your full resume text for a more accurate analysis.',
      priority: 'high',
    });
  }

  if (structScore < 5) {
    improvements.push({
      area: 'Resume Structure',
      suggestion: 'Organize with clear sections: Summary, Skills, Experience, Education, Projects.',
      priority: 'medium',
    });
  }

  var result = {
    match_score: totalScore,
    missing_keywords: missingKeywords.slice(0, 12),
    missing_soft_skills: missingSoft.slice(0, 4),
    actionable_improvements: improvements,
    summary: totalScore >= 80
      ? 'Strong match! You are well-aligned with this role.'
      : totalScore >= 60
        ? 'Good foundation. Address the gaps below to strengthen your application.'
        : totalScore >= 40
          ? 'Moderate match. Several key skills need attention.'
          : 'Significant gaps detected. Focus on the high-priority improvements.',
    breakdown: {
      technical: Math.min(Math.round(techScore), 30),
      experience: Math.min(Math.round(expScore), 20),
      education: Math.min(Math.round(eduScore), 15),
      soft_skills: Math.min(Math.round(softScore), 10),
      structure: structScore,
      action_verbs: Math.min(Math.round(actionScore), 5),
      certifications: Math.min(Math.round(certScore), 5),
    },
    analysis_meta: {
      word_count: wordCount,
      action_verb_count: resumeActionCount,
      cert_count: resumeCertCount,
      section_count: resumeText.split(/\n/).length,
    },
  };

  setAtsCachedResult(cacheKey, result);
  return result;
}

function getLearningLink(keyword) {
  var map = {
    'javascript': 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    'typescript': 'https://www.typescriptlang.org/docs/',
    'python': 'https://docs.python.org/3/tutorial/',
    'react': 'https://react.dev/learn',
    'angular': 'https://angular.io/tutorial',
    'vue': 'https://vuejs.org/tutorial/',
    'node.js': 'https://nodejs.org/en/learn/',
    'docker': 'https://docs.docker.com/get-started/',
    'kubernetes': 'https://kubernetes.io/docs/tutorials/',
    'aws': 'https://aws.amazon.com/training/',
    'azure': 'https://learn.microsoft.com/en-us/training/azure/',
    'gcp': 'https://cloud.google.com/learn',
    'git': 'https://git-scm.com/doc',
    'sql': 'https://www.w3schools.com/sql/',
    'mongodb': 'https://university.mongodb.com/',
    'machine learning': 'https://www.coursera.org/learn/machine-learning',
    'deep learning': 'https://www.deeplearning.ai/',
    'tensorflow': 'https://www.tensorflow.org/learn',
    'pytorch': 'https://pytorch.org/tutorials/',
    'docker': 'https://docs.docker.com/get-started/',
  };
  return map[keyword.toLowerCase()] || 'https://www.google.com/search?q=learn+' + encodeURIComponent(keyword) + '+for+internship';
}

function renderAtsAnalyzer(containerId, jobId, studentId) {
  var container = document.getElementById(containerId);
  if (!container) return;

  var job = getJobById(jobId);
  var user = getCurrentUser();
  if (!job || !user) {
    container.innerHTML = '<div class="ats-empty">Select a job to analyze.</div>';
    return;
  }

  var sid = studentId || user.id;
  var details = getStudentDetails(sid);
  var resumeUrl = details ? details.resume_url : '';
  var savedResumes = getStudentResumes(sid);

  container.innerHTML =
    '<div class="ats-split-layout">' +
    '  <div class="ats-left-panel">' +
    '    <div class="ats-panel-header">' +
    '      <h3>Resume Upload</h3>' +
    '      <p>Upload, paste, or select a saved resume</p>' +
    '    </div>' +
    '    <div class="ats-resume-manager" id="ats-resume-manager">' +
    '      <div class="ats-rm-row">' +
    '        <select id="ats-resume-select" class="ats-rm-select">' +
    '          <option value="">-- Saved Resumes --</option>' +
    '        </select>' +
    '        <button type="button" class="btn btn-sm btn-glass" id="ats-load-resume-btn" title="Load selected">↻</button>' +
    '        <button type="button" class="btn btn-sm btn-glass" id="ats-delete-resume-btn" title="Delete selected">✕</button>' +
    '      </div>' +
    '      <div class="ats-rm-row">' +
    '        <input type="text" id="ats-resume-name" placeholder="Resume name (e.g. v2 with projects)" class="ats-rm-input" />' +
    '        <button type="button" class="btn btn-sm btn-primary" id="ats-save-resume-btn">💾 Save</button>' +
    '      </div>' +
    '    </div>' +
    '    <div class="ats-drop-zone" id="ats-drop-zone">' +
    '      <div class="ats-drop-icon" id="ats-drop-icon">📄</div>' +
    '      <p class="ats-drop-text">Drag & drop your resume here</p>' +
    '      <p class="ats-drop-hint">Supports PDF and TXT files</p>' +
    '      <input type="file" id="ats-file-input" accept=".txt,.pdf" style="display:none" />' +
    '    </div>' +
    '    <div class="form-group">' +
    '      <label for="ats-resume-text">Resume Text</label>' +
    '      <textarea id="ats-resume-text" rows="8" placeholder="Paste the full text of your resume here..." style="font-size:0.8125rem">' + escapeHtml(resumeUrl ? 'Resume URL: ' + resumeUrl : '') + '</textarea>' +
    '    </div>' +
    '    <div class="form-group">' +
    '      <label for="ats-job-desc">Job Description</label>' +
    '      <textarea id="ats-job-desc" rows="5" placeholder="Paste the job description to match against..." style="font-size:0.8125rem">' + escapeHtml(job.description) + '</textarea>' +
    '    </div>' +
    '    <button type="button" class="btn btn-primary btn-block" id="ats-analyze-btn">Analyze Match →</button>' +
    '  </div>' +
    '  <div class="ats-right-panel">' +
    '    <div class="ats-panel-header">' +
    '      <h3>ATS Analysis Result</h3>' +
    '      <p>AI-powered match score & feedback</p>' +
    '    </div>' +
    '    <div id="ats-result-area">' +
    '      <div class="ats-placeholder">' +
    '        <div class="ats-placeholder-icon">⚡</div>' +
    '        <p>Paste your resume and click <strong>Analyze Match</strong> to see your ATS score, missing keywords, and actionable improvements.</p>' +
    '      </div>' +
    '    </div>' +
    '    <div id="ats-history-area" style="margin-top:1.5rem"></div>' +
    '  </div>' +
    '</div>';

  var dropZone = document.getElementById('ats-drop-zone');
  var fileInput = document.getElementById('ats-file-input');
  var resumeTextArea = document.getElementById('ats-resume-text');
  var resumeSelect = document.getElementById('ats-resume-select');
  var resumeNameInput = document.getElementById('ats-resume-name');

  function populateResumeSelect() {
    var saved = getStudentResumes(sid);
    resumeSelect.innerHTML = '<option value="">-- Saved Resumes (' + saved.length + ') --</option>';
    saved.forEach(function (r) {
      var opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name + ' (' + r.text.split(/\s+/).length + 'w)';
      resumeSelect.appendChild(opt);
    });
  }
  populateResumeSelect();

  document.getElementById('ats-load-resume-btn').addEventListener('click', function () {
    var id = resumeSelect.value;
    if (!id) { showToast('Select a saved resume first.', 'error'); return; }
    var r = getStudentResumeById(id);
    if (r) { resumeTextArea.value = r.text; showToast('Loaded: ' + r.name, 'success'); }
  });

  document.getElementById('ats-delete-resume-btn').addEventListener('click', function () {
    var id = resumeSelect.value;
    if (!id) { showToast('Select a saved resume to delete.', 'error'); return; }
    if (!confirm('Delete this saved resume?')) return;
    deleteStudentResume(id, sid);
    populateResumeSelect();
    showToast('Resume deleted.', 'info');
  });

  document.getElementById('ats-save-resume-btn').addEventListener('click', function () {
    var text = resumeTextArea.value.trim();
    if (!text) { showToast('Resume text is empty.', 'error'); return; }
    var name = resumeNameInput.value.trim() || 'Resume ' + (getStudentResumes(sid).length + 1);
    saveStudentResume(sid, name, text);
    populateResumeSelect();
    resumeNameInput.value = '';
    showToast('Saved as "' + name + '"', 'success');
  });

  function readFileContent(file) {
    var ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'txt') {
      var reader = new FileReader();
      reader.onload = function (ev) {
        resumeTextArea.value = ev.target.result;
        showToast('Resume loaded from ' + file.name, 'success');
      };
      reader.readAsText(file);
    } else if (ext === 'pdf') {
      dropZone.classList.add('ats-loading-pulse');
      dropZone.querySelector('.ats-drop-text').textContent = 'Extracting text from PDF...';
      var reader = new FileReader();
      reader.onload = function (ev) {
        var pdfData = new Uint8Array(ev.target.result);
        if (typeof pdfjsLib === 'undefined' || window.__pdfjsFailed) {
          dropZone.classList.remove('ats-loading-pulse');
          dropZone.querySelector('.ats-drop-text').textContent = 'Click to upload .txt file instead';
          showToast('PDF.js not available (CDN blocked). Use a .txt file or paste text.', 'error');
          return;
        }
        pdfjsLib.getDocument({ data: pdfData }).promise.then(function (pdf) {
          var fullText = '';
          var pagePromises = [];
          for (var i = 1; i <= pdf.numPages; i++) {
            pagePromises.push(pdf.getPage(i).then(function (page) {
              return page.getTextContent().then(function (textContent) {
                return textContent.items.map(function (item) {
                  return item.str;
                }).join(' ');
              });
            }));
          }
          Promise.all(pagePromises).then(function (pagesText) {
            fullText = pagesText.join('\n\n');
            resumeTextArea.value = fullText;
            dropZone.classList.remove('ats-loading-pulse');
            dropZone.querySelector('.ats-drop-text').textContent = 'Drag & drop your resume here';
            showToast('PDF extracted — ' + fullText.split(/\s+/).length + ' words loaded', 'success');
          });
        }).catch(function () {
          dropZone.classList.remove('ats-loading-pulse');
          dropZone.querySelector('.ats-drop-text').textContent = 'Drag & drop your resume here';
          showToast('Could not read PDF. Try pasting text manually.', 'error');
        });
      };
      reader.readAsArrayBuffer(file);
    } else {
      showToast('Please upload a .txt or .pdf file.', 'error');
    }
  }

  dropZone.addEventListener('dragover', function (e) {
    e.preventDefault();
    dropZone.classList.add('ats-drop-active');
  });

  dropZone.addEventListener('dragleave', function () {
    dropZone.classList.remove('ats-drop-active');
  });

  dropZone.addEventListener('drop', function (e) {
    e.preventDefault();
    dropZone.classList.remove('ats-drop-active');
    var file = e.dataTransfer.files[0];
    if (file) readFileContent(file);
  });

  dropZone.addEventListener('click', function () {
    fileInput.click();
  });

  fileInput.addEventListener('change', function () {
    var file = fileInput.files[0];
    if (file) readFileContent(file);
  });

  document.getElementById('ats-analyze-btn').addEventListener('click', function () {
    var resumeText = document.getElementById('ats-resume-text').value.trim();
    var jobDesc = document.getElementById('ats-job-desc').value.trim();
    if (!resumeText) {
      showToast('Please paste your resume text first.', 'error');
      return;
    }
    if (!jobDesc) {
      showToast('Please paste the job description.', 'error');
      return;
    }
    runAtsAnalysis(resumeText, jobDesc, sid, jobId);
  });

  renderScoreHistory(sid, jobId);
}

function runAtsAnalysis(resumeText, jobDescription, studentId, jobId) {
  var resultArea = document.getElementById('ats-result-area');
  resultArea.innerHTML =
    '<div class="ats-loading">' +
    '  <div class="ats-spinner"></div>' +
    '  <p>Analyzing resume against job description...</p>' +
    '</div>';

  setTimeout(function () {
    var result = analyzeResume(resumeText, jobDescription);
    renderAtsResult(resultArea, result);
    if (studentId && jobId) {
      addAtsScoreRecord(studentId, jobId, result.match_score, result.breakdown, result.missing_keywords);
      renderScoreHistory(studentId, jobId);
    }
  }, 800);
}

function renderScoreHistory(studentId, jobId) {
  var area = document.getElementById('ats-history-area');
  if (!area) return;
  var history = getAtsScoreHistoryForJob(studentId, jobId);
  if (history.length < 2) {
    area.innerHTML = '';
    return;
  }
  var html = '<div class="ats-history-panel">' +
    '  <div class="ats-history-header">' +
    '    <h4>Score History <span class="ats-history-count">' + history.length + ' analyses</span></h4>' +
    '  </div>' +
    '  <div class="ats-history-chart">';
  var max = Math.max.apply(null, history.map(function (h) { return h.score; }));
  var min = Math.min.apply(null, history.map(function (h) { return h.score; }));
  var latest = history[0].score;
  var first = history[history.length - 1].score;
  var trend = latest > first ? '↑' : latest < first ? '↓' : '→';
  var trendColor = latest > first ? '#30d158' : latest < first ? '#ff453a' : '#ff9f0a';
  history.slice(0, 8).reverse().forEach(function (rec, idx) {
    var barH = Math.max((rec.score / 100) * 60, 4);
    var d = new Date(rec.created_at);
    html +=
      '<div class="ats-history-bar-wrap" title="' + rec.score + '% on ' + d.toLocaleDateString() + '">' +
      '  <div class="ats-history-bar" style="height:' + barH + 'px;background:' + (rec.score >= 80 ? '#30d158' : rec.score >= 60 ? '#ff9f0a' : '#ff453a') + '"></div>' +
      '  <span class="ats-history-label">' + rec.score + '</span>' +
      '</div>';
  });
  html += '  </div>' +
    '  <div class="ats-history-trend">Trend: <span style="color:' + trendColor + ';font-weight:700">' + trend + ' (' + first + ' → ' + latest + ')</span></div>' +
    '</div>';
  area.innerHTML = html;
}

function renderAtsResult(container, result) {
  var score = result.match_score;
  var strokeColor = score >= 80 ? '#30d158' : score >= 60 ? '#ff9f0a' : score >= 40 ? '#ff9f0a' : '#ff453a';
  var circumference = 2 * Math.PI * 54;
  var dashOffset = circumference - (score / 100) * circumference;

  var improvementsHtml = '';
  result.actionable_improvements.forEach(function (imp) {
    var priorityBadge = imp.priority === 'high'
      ? '<span class="ats-priority ats-priority-high">High</span>'
      : imp.priority === 'medium'
        ? '<span class="ats-priority ats-priority-medium">Medium</span>'
        : '<span class="ats-priority ats-priority-low">Low</span>';
    improvementsHtml +=
      '<div class="ats-accordion-item">' +
      '  <button type="button" class="ats-accordion-trigger">' +
      '    <span>' + escapeHtml(imp.area) + '</span>' +
      '    ' + priorityBadge +
      '  </button>' +
      '  <div class="ats-accordion-body">' +
      '    <p>' + escapeHtml(imp.suggestion) + '</p>' +
      '  </div>' +
      '</div>';
  });

  var missingKeywordsHtml = '';
  if (result.missing_keywords.length > 0) {
    missingKeywordsHtml =
      '<div class="ats-keywords-section">' +
      '  <h4>Missing Keywords <span class="ats-count-badge">' + result.missing_keywords.length + '</span></h4>' +
      '  <div class="ats-keywords-list">';
    result.missing_keywords.forEach(function (kw) {
      var link = getLearningLink(kw);
      missingKeywordsHtml += '<span class="ats-keyword-tag"><a href="' + link + '" target="_blank" rel="noopener" title="Learn ' + kw + '">' + escapeHtml(kw) + ' ↗</a></span>';
    });
    missingKeywordsHtml += '  </div></div>';
  } else {
    missingKeywordsHtml =
      '<div class="ats-keywords-section">' +
      '  <p class="ats-good-match">✓ All key skills are covered!</p>' +
      '</div>';
  }

  var missingSoftHtml = '';
  if (result.missing_soft_skills && result.missing_soft_skills.length > 0) {
    missingSoftHtml =
      '<div class="ats-keywords-section" style="margin-top:0.75rem">' +
      '  <h4>Soft Skills to Highlight</h4>' +
      '  <div class="ats-keywords-list">';
    result.missing_soft_skills.forEach(function (kw) {
      missingSoftHtml += '<span class="ats-keyword-tag ats-soft-tag">' + escapeHtml(kw) + '</span>';
    });
    missingSoftHtml += '  </div></div>';
  }

  var breakdownHtml = '';
  var bd = result.breakdown;
  var sections = [
    { key: 'technical', label: 'Technical Skills', max: 30, color: '#6c5ce7' },
    { key: 'experience', label: 'Experience', max: 20, color: '#a855f7' },
    { key: 'education', label: 'Education', max: 15, color: '#22d3ee' },
    { key: 'soft_skills', label: 'Soft Skills', max: 10, color: '#30d158' },
    { key: 'structure', label: 'Resume Structure', max: 10, color: '#ff9f0a' },
    { key: 'action_verbs', label: 'Action Verbs', max: 5, color: '#ff6482' },
    { key: 'certifications', label: 'Certs & Awards', max: 5, color: '#5e5ce6' },
  ];
  sections.forEach(function (sec) {
    var val = bd[sec.key] || 0;
    var pct = sec.max > 0 ? (val / sec.max) * 100 : 0;
    breakdownHtml +=
      '<div class="ats-breakdown-row">' +
      '  <span>' + sec.label + '</span>' +
      '  <div class="ats-bar-track"><div class="ats-bar-fill" style="width:' + pct + '%;background:' + sec.color + '"></div></div>' +
      '  <span class="ats-bar-value">' + val + '/' + sec.max + '</span>' +
      '</div>';
  });

  var meta = result.analysis_meta || {};
  var metaHtml = '';
  if (meta.word_count) {
    metaHtml =
      '<div class="ats-meta-bar">' +
      '  <span>📝 ' + meta.word_count + ' words</span>' +
      '  <span>⚡ ' + (meta.action_verb_count || 0) + ' action verbs</span>' +
      '  <span>🏅 ' + (meta.cert_count || 0) + ' certs</span>' +
      '  <span>📑 ' + (meta.section_count || 0) + ' lines</span>' +
      '</div>';
  }

  container.innerHTML =
    '<div class="ats-result-dashboard">' +
    '  <div class="ats-score-section">' +
    '    <div class="ats-ring-container">' +
    '      <svg class="ats-ring" width="130" height="130" viewBox="0 0 130 130">' +
    '        <circle cx="65" cy="65" r="54" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="10" />' +
    '        <circle cx="65" cy="65" r="54" fill="none" stroke="' + strokeColor + '" stroke-width="10"' +
    '          stroke-linecap="round" stroke-dasharray="' + circumference + '" stroke-dashoffset="' + dashOffset + '"' +
    '          transform="rotate(-90 65 65)" style="transition: stroke-dashoffset 0.8s ease" />' +
    '      </svg>' +
    '      <div class="ats-ring-label">' +
    '        <span class="ats-score-value">' + score + '</span>' +
    '        <span class="ats-score-unit">/100</span>' +
    '      </div>' +
    '    </div>' +
    '    <p class="ats-summary-text">' + escapeHtml(result.summary) + '</p>' +
    '    ' + metaHtml +
    '  </div>' +
    '  <div class="ats-breakdown-section">' +
    '    <h4>Score Breakdown</h4>' +
    '    <div class="ats-breakdown-bar">' +
    '      ' + breakdownHtml +
    '    </div>' +
    '  </div>' +
    '  <div class="ats-details-section">' +
    '    ' + missingKeywordsHtml +
    '    ' + missingSoftHtml +
    '    <div class="ats-improvements-section">' +
    '      <h4>Actionable Improvements <span class="ats-count-badge">' + result.actionable_improvements.length + '</span></h4>' +
    '      <div class="ats-accordion">' +
    '        ' + improvementsHtml +
    '      </div>' +
    '    </div>' +
    '    <button type="button" class="btn btn-glass btn-block" id="ats-export-btn" style="margin-top:1rem">📥 Download Report</button>' +
    '  </div>' +
    '</div>';

  container.querySelectorAll('.ats-accordion-trigger').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var body = btn.nextElementSibling;
      var isOpen = body.classList.contains('ats-open');
      body.classList.toggle('ats-open');
      btn.classList.toggle('ats-trigger-open');
    });
  });

  document.getElementById('ats-export-btn').addEventListener('click', function () {
    exportAtsReport(result);
  });
}

function exportAtsReport(result) {
  var lines = [];
  lines.push('═══════════════════════════════════════════');
  lines.push('  ATS RESUME ANALYSIS REPORT');
  lines.push('  Generated: ' + new Date().toLocaleString());
  lines.push('═══════════════════════════════════════════');
  lines.push('');
  lines.push('  Match Score: ' + result.match_score + '/100');
  lines.push('  Summary: ' + result.summary);
  lines.push('');
  lines.push('─── Breakdown ───');
  var bd = result.breakdown;
  lines.push('  Technical Skills:   ' + (bd.technical || 0) + '/30');
  lines.push('  Experience:         ' + (bd.experience || 0) + '/20');
  lines.push('  Education:          ' + (bd.education || 0) + '/15');
  lines.push('  Soft Skills:        ' + (bd.soft_skills || 0) + '/10');
  lines.push('  Resume Structure:   ' + (bd.structure || 0) + '/10');
  lines.push('  Action Verbs:       ' + (bd.action_verbs || 0) + '/5');
  lines.push('  Certs & Awards:     ' + (bd.certifications || 0) + '/5');
  lines.push('');
  if (result.missing_keywords && result.missing_keywords.length > 0) {
    lines.push('─── Missing Keywords ───');
    result.missing_keywords.forEach(function (kw) { lines.push('  ☐ ' + kw); });
    lines.push('');
  }
  lines.push('─── Improvements ───');
  result.actionable_improvements.forEach(function (imp) {
    lines.push('  [' + imp.priority.toUpperCase() + '] ' + imp.area);
    lines.push('    ' + imp.suggestion);
    lines.push('');
  });
  lines.push('═══════════════════════════════════════════');
  lines.push('  CampusRecruit — AI Resume Analyzer');

  var blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'ats-report-' + Date.now() + '.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Report downloaded!', 'success');
}
