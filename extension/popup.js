// popup.js - Controller logic for the Chrome Extension Popup

const BACKEND_URL = "http://127.0.0.1:5000";

// Profile Fields Mapping
const profileFields = {
  name: "profName",
  email: "profEmail",
  degree: "profDegree",
  skills: "profSkills",
  projects: "profProjects",
  github: "profGithub",
  linkedin: "profLinkedin",
  summary: "profSummary"
};

// DOM Elements
const tabs = document.querySelectorAll(".tab-nav .tab-btn");
const panels = document.querySelectorAll(".app-content .tab-panel");
const statusAlert = document.getElementById("statusAlert");
const statusMessage = document.getElementById("statusMessage");

// On Load
document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initVersionTabs();
  loadProfile();
  loadSelectedText();
  detectUserEmail();
  checkJobFitMatch();
  setupEventHandlers();
});

// 1. Navigation / Tab Switching
function initTabs() {
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      panels.forEach(p => p.classList.remove("active"));
      
      tab.classList.add("active");
      const target = tab.getAttribute("data-tab");
      document.getElementById(target).classList.add("active");
      
      if (target === "jobfit-tab") {
        checkJobFitMatch(false);
      }
    });
  });
}

function switchToTab(tabId) {
  const navBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
  if (navBtn) {
    navBtn.click();
  }
}

// 2. Versions Inner Tabs
function initVersionTabs() {
  const verTabs = document.querySelectorAll(".ver-tab");
  const verPanels = document.querySelectorAll(".ver-panel");
  
  verTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      verTabs.forEach(t => t.classList.remove("active"));
      verPanels.forEach(p => p.classList.remove("active"));
      
      tab.classList.add("active");
      const ver = tab.getAttribute("data-ver");
      document.getElementById(`ver-${ver}`).classList.add("active");
    });
  });
}

// 3. Status Alert / Toast message
function showStatus(message, type = "info") {
  statusAlert.className = `status-alert ${type}`;
  statusMessage.innerText = message;
  
  // Clear existing timeout
  if (window.statusTimeout) {
    clearTimeout(window.statusTimeout);
  }
  
  // Hide after 4 seconds
  window.statusTimeout = setTimeout(() => {
    statusAlert.classList.add("hidden");
  }, 4000);
}

// 4. Local Profile Storage (chrome.storage.local)
function loadProfile() {
  chrome.storage.local.get(Object.keys(profileFields), (data) => {
    Object.entries(profileFields).forEach(([key, id]) => {
      if (data[key]) {
        document.getElementById(id).value = data[key];
      }
    });
  });
}

function getProfileData() {
  return new Promise((resolve) => {
    chrome.storage.local.get(Object.keys(profileFields), (data) => {
      resolve(data);
    });
  });
}

// 5. Selected Text Extraction
function loadSelectedText() {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    
    // We cannot query chrome:// pages or page scripts if extension isn't loaded correctly
    chrome.tabs.sendMessage(tabs[0].id, { action: "getSelectedText" }, (response) => {
      if (chrome.runtime.lastError) {
        console.log("Context script message failed (safe to ignore if not on active webpage).");
        return;
      }
      if (response && response.text) {
        document.getElementById("contextText").value = response.text;
        showStatus("Captured text context from webpage!", "info");
      }
    });
  });
}

// 5b. Auto-detect user email
function detectUserEmail() {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    chrome.tabs.sendMessage(tabs[0].id, { action: "detectUserEmail" }, (response) => {
      if (chrome.runtime.lastError) return;
      if (response && response.email) {
        const emailInput = document.getElementById("profEmail");
        if (!emailInput.value.trim()) {
          emailInput.value = response.email;
          showStatus("Detected your email address!", "success");
        }
      }
    });
  });
}

// 5c. Job Fit Analysis Evaluation
let lastScrapedJob = null;

function checkJobFitMatch(force = false) {
  const jobfitPlaceholder = document.getElementById("jobfitPlaceholder");
  const jobfitActive = document.getElementById("jobfitActive");

  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (!tabs[0] || !tabs[0].url || !tabs[0].url.startsWith("http")) {
      showJobfitPlaceholder();
      return;
    }

    chrome.tabs.sendMessage(tabs[0].id, { action: "getLinkedInJobDetails" }, (response) => {
      // Synchronously inspect lastError immediately to prevent Chrome crashing
      if (chrome.runtime.lastError || !response || !response.success) {
        showJobfitPlaceholder();
        return;
      }

      // Execute async network calls and DOM rendering inside IIFE
      (async () => {
        const currentJobKey = `${response.jobTitle}_${response.company}`;
        if (lastScrapedJob === currentJobKey && !force) {
          showJobfitActive();
          return;
        }

        showJobfitActive();
        document.getElementById("jobfitTitle").innerText = response.jobTitle;
        document.getElementById("jobfitCompany").innerText = response.company;
        
        const ring = document.getElementById("jobfitScoreRing");
        ring.style.strokeDashoffset = "251.2";
        document.getElementById("jobfitScoreVal").innerText = "0";
        document.getElementById("jobfitAnalysis").innerText = "Evaluating job fit using Gemini AI...";
        document.getElementById("jobfitMatchingSkills").innerHTML = "";
        document.getElementById("jobfitMissingSkills").innerHTML = "";
        document.getElementById("jobfitRecommendations").innerHTML = "";
        document.getElementById("jobfitCreatePitchBtn").disabled = true;

        const profile = await getProfileData();
        
        try {
          const fitResponse = await fetch(`${BACKEND_URL}/recommend-job-fit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              job_title: response.jobTitle,
              company: response.company,
              job_description: response.jobDescription,
              profile
            })
          });

          if (!fitResponse.ok) throw new Error("Failed to evaluate job fit");

          const fitData = await fitResponse.json();
          
          window.currentJobDetails = {
            title: response.jobTitle,
            company: response.company,
            description: response.jobDescription
          };

          const score = Math.min(100, Math.max(0, parseInt(fitData.fit_score) || 0));
          document.getElementById("jobfitScoreVal").innerText = score;
          
          const offset = 251.2 - (score / 100) * 251.2;
          ring.style.strokeDashoffset = offset;

          if (score >= 80) ring.style.stroke = "#10b981";
          else if (score >= 60) ring.style.stroke = "#f59e0b";
          else ring.style.stroke = "#ef4444";

          document.getElementById("jobfitAnalysis").innerText = fitData.analysis || "No analysis provided.";

          const matchContainer = document.getElementById("jobfitMatchingSkills");
          if (fitData.matching_skills && fitData.matching_skills.length > 0) {
            fitData.matching_skills.forEach(skill => {
              const badge = document.createElement("span");
              badge.className = "skills-badge match";
              badge.innerText = skill;
              matchContainer.appendChild(badge);
            });
          } else {
            matchContainer.innerHTML = "<span style='font-size: 11px; color: var(--text-muted);'>None detected</span>";
          }

          const missingContainer = document.getElementById("jobfitMissingSkills");
          if (fitData.missing_skills && fitData.missing_skills.length > 0) {
            fitData.missing_skills.forEach(skill => {
              const badge = document.createElement("span");
              badge.className = "skills-badge missing";
              badge.innerText = skill;
              missingContainer.appendChild(badge);
            });
          } else {
            missingContainer.innerHTML = "<span style='font-size: 11px; color: var(--text-muted);'>None detected</span>";
          }

          const recList = document.getElementById("jobfitRecommendations");
          if (fitData.recommendations && fitData.recommendations.length > 0) {
            fitData.recommendations.forEach(rec => {
              const li = document.createElement("li");
              li.innerText = rec;
              recList.appendChild(li);
            });
          } else {
            recList.innerHTML = "<li>No specific recommendations.</li>";
          }

          document.getElementById("jobfitCreatePitchBtn").disabled = false;
          lastScrapedJob = currentJobKey;

        } catch (err) {
          console.error(err);
          document.getElementById("jobfitAnalysis").innerText = "Failed to load evaluation. Ensure backend is active.";
        }
      })();
    });
  });
}

function showJobfitPlaceholder() {
  document.getElementById("jobfitPlaceholder").classList.remove("hidden");
  document.getElementById("jobfitActive").classList.add("hidden");
}

function showJobfitActive() {
  document.getElementById("jobfitPlaceholder").classList.add("hidden");
  document.getElementById("jobfitActive").classList.remove("hidden");
}

// 6. Setup Buttons & Inputs Click Handlers
function setupEventHandlers() {
  // Save Profile
  document.getElementById("saveProfileBtn").addEventListener("click", () => {
    const dataToSave = {};
    Object.entries(profileFields).forEach(([key, id]) => {
      dataToSave[key] = document.getElementById(id).value.trim();
    });
    
    chrome.storage.local.set(dataToSave, () => {
      showStatus("Profile saved into local memory!", "success");
    });
  });

  // Generate Email
  const generateBtn = document.getElementById("generateBtn");
  generateBtn.addEventListener("click", async () => {
    const requirement = document.getElementById("userInput").value.trim();
    if (!requirement) {
      showStatus("Please enter your email requirement.", "error");
      return;
    }

    setLoading(generateBtn, true, "Generating...");
    const emailType = document.getElementById("emailType").value;
    const tone = document.getElementById("tone").value;
    const contextText = document.getElementById("contextText").value.trim();
    const profile = await getProfileData();

    try {
      const response = await fetch(`${BACKEND_URL}/generate-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email_type: emailType, tone, requirement, context_text: contextText, profile })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "Server error");
      }

      const data = await response.json();
      
      document.getElementById("editorSubject").value = data.subject || "";
      document.getElementById("editorBody").value = data.body || "";
      
      switchToTab("editor-tab");
      showStatus("Email generated successfully!", "success");
    } catch (error) {
      console.error(error);
      showStatus("Connection error: Make sure Flask backend is running on port 5000.", "error");
    } finally {
      setLoading(generateBtn, false, "Generate Email");
    }
  });

  // Generate 3 Versions
  const generateVersionsBtn = document.getElementById("generateVersionsBtn");
  generateVersionsBtn.addEventListener("click", async () => {
    const requirement = document.getElementById("userInput").value.trim();
    if (!requirement) {
      showStatus("Please enter your requirements in the Draft tab first.", "error");
      switchToTab("draft-tab");
      return;
    }

    setLoading(generateVersionsBtn, true, "Generating 3 versions...");
    const emailType = document.getElementById("emailType").value;
    const tone = document.getElementById("tone").value;
    const contextText = document.getElementById("contextText").value.trim();
    const profile = await getProfileData();

    try {
      const response = await fetch(`${BACKEND_URL}/generate-versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email_type: emailType, tone, requirement, context_text: contextText, profile })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "Server error");
      }

      const data = await response.json();
      
      // Populate text fields
      document.getElementById("ver-short-subject").innerText = data.short?.subject || "";
      document.getElementById("ver-short-body").value = data.short?.body || "";
      
      document.getElementById("ver-detailed-subject").innerText = data.detailed?.subject || "";
      document.getElementById("ver-detailed-body").value = data.detailed?.body || "";
      
      document.getElementById("ver-confident-subject").innerText = data.confident?.subject || "";
      document.getElementById("ver-confident-body").value = data.confident?.body || "";

      document.getElementById("versionsPlaceholder").classList.add("hidden");
      document.getElementById("versionsDisplay").classList.remove("hidden");
      showStatus("3 versions generated!", "success");
    } catch (error) {
      console.error(error);
      showStatus("Connection error: Make sure Flask backend is running on port 5000.", "error");
    } finally {
      setLoading(generateVersionsBtn, false, "Generate 3 Versions");
    }
  });

  // Apply "Use version" buttons
  const useVerBtns = document.querySelectorAll(".use-ver-btn");
  useVerBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const ver = btn.getAttribute("data-ver");
      const subject = document.getElementById(`ver-${ver}-subject`).innerText;
      const body = document.getElementById(`ver-${ver}-body`).value;
      
      document.getElementById("editorSubject").value = subject;
      document.getElementById("editorBody").value = body;
      
      switchToTab("editor-tab");
      showStatus(`Loaded ${ver} version into Editor!`, "success");
    });
  });

  // Copy Email Button
  document.getElementById("copyBtn").addEventListener("click", async () => {
    const subject = document.getElementById("editorSubject").value.trim();
    const body = document.getElementById("editorBody").value.trim();
    
    if (!body) {
      showStatus("No generated email to copy.", "error");
      return;
    }

    let fullText = "";
    if (subject) {
      fullText += `Subject: ${subject}\n\n`;
    }
    fullText += body;

    try {
      await navigator.clipboard.writeText(fullText);
      showStatus("Email copied to clipboard!", "success");
    } catch (err) {
      console.error("Clipboard copy failed:", err);
      showStatus("Failed to copy email.", "error");
    }
  });

  // Insert into Gmail Button
  document.getElementById("insertBtn").addEventListener("click", () => {
    const subject = document.getElementById("editorSubject").value.trim();
    const body = document.getElementById("editorBody").value.trim();

    if (!body) {
      showStatus("No email content to insert.", "error");
      return;
    }

    chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
      if (!tabs[0]) return;

      chrome.tabs.sendMessage(
        tabs[0].id,
        { action: "insertIntoGmail", subject, body },
        (response) => {
          if (chrome.runtime.lastError) {
            showStatus("Active page not supported. Make sure you are on a Gmail tab.", "error");
            return;
          }
          if (response && response.success) {
            showStatus(response.message, "success");
          } else {
            showStatus(response ? response.message : "Failed to insert into Gmail.", "error");
          }
        }
      );
    });
  });

  // Editor Improvements Click Handlers
  const improvements = [
    { id: "improveShorter", action: "shorter" },
    { id: "improveFormal", action: "formal" },
    { id: "improveGrammar", action: "grammar" },
    { id: "improveFriendly", action: "friendly" }
  ];

  improvements.forEach(item => {
    const btn = document.getElementById(item.id);
    btn.addEventListener("click", async () => {
      const currentSubject = document.getElementById("editorSubject").value.trim();
      const currentBody = document.getElementById("editorBody").value.trim();
      
      if (!currentBody) {
        showStatus("Write or generate an email first before improving.", "error");
        return;
      }

      // Disable all improvement buttons
      disableImproveBtns(true);
      showStatus(`Applying improvement: ${item.action}...`, "info");
      const profile = await getProfileData();

      try {
        const response = await fetch(`${BACKEND_URL}/improve-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            current_subject: currentSubject,
            current_body: currentBody, 
            action: item.action,
            profile 
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(errText || "Server error");
        }

        const data = await response.json();
        
        document.getElementById("editorSubject").value = data.subject || currentSubject;
        document.getElementById("editorBody").value = data.body || "";
        showStatus("Email polished and updated!", "success");
      } catch (error) {
        console.error(error);
        showStatus("Failed to connect or improve email.", "error");
      } finally {
        disableImproveBtns(false);
      }
    });
  });

  // Resume upload triggering and processing
  const uploadDropzone = document.getElementById("uploadDropzone");
  const resumeFileInput = document.getElementById("resumeFileInput");
  const uploadStatus = document.getElementById("uploadStatus");
  const uploadStatusText = document.getElementById("uploadStatusText");

  uploadDropzone.addEventListener("click", () => {
    resumeFileInput.click();
  });

  resumeFileInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    uploadStatus.classList.remove("hidden");
    uploadStatusText.innerText = "Extracting resume details...";

    try {
      const response = await fetch(`${BACKEND_URL}/parse-resume`, {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        const errMsg = await response.text();
        throw new Error(errMsg || "Failed to parse resume.");
      }

      const data = await response.json();

      if (data.name) document.getElementById("profName").value = data.name;
      if (data.email) document.getElementById("profEmail").value = data.email;
      if (data.degree) document.getElementById("profDegree").value = data.degree;
      if (data.skills) document.getElementById("profSkills").value = data.skills;
      if (data.projects) document.getElementById("profProjects").value = data.projects;
      if (data.github) document.getElementById("profGithub").value = data.github;
      if (data.linkedin) document.getElementById("profLinkedin").value = data.linkedin;
      if (data.summary) document.getElementById("profSummary").value = data.summary;

      // Auto save profile
      const dataToSave = {};
      Object.entries(profileFields).forEach(([key, id]) => {
        dataToSave[key] = document.getElementById(id).value.trim();
      });

      chrome.storage.local.set(dataToSave, () => {
        showStatus("Resume parsed and details imported!", "success");
      });

    } catch (err) {
      console.error(err);
      showStatus("Failed to parse resume: " + err.message, "error");
    } finally {
      uploadStatus.classList.add("hidden");
      resumeFileInput.value = "";
    }
  });

  // Job Fit Retry check button
  document.getElementById("jobfitRetryBtn").addEventListener("click", () => {
    checkJobFitMatch(true);
  });

  // Job Fit Create Application Pitch Email
  const jobfitCreatePitchBtn = document.getElementById("jobfitCreatePitchBtn");
  jobfitCreatePitchBtn.addEventListener("click", async () => {
    if (!window.currentJobDetails) return;

    setLoading(jobfitCreatePitchBtn, true, "Creating Pitch...");
    const profile = await getProfileData();

    try {
      const response = await fetch(`${BACKEND_URL}/generate-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email_type: "Job Application",
          tone: "Professional",
          requirement: `Draft a cover letter / tailored application email for the position of "${window.currentJobDetails.title}" at "${window.currentJobDetails.company}".`,
          context_text: window.currentJobDetails.description,
          profile
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "Server error");
      }

      const data = await response.json();

      document.getElementById("editorSubject").value = data.subject || "";
      document.getElementById("editorBody").value = data.body || "";

      switchToTab("editor-tab");
      showStatus("Tailored application email loaded into Editor!", "success");
    } catch (error) {
      console.error(error);
      showStatus("Connection error generating pitch.", "error");
    } finally {
      setLoading(jobfitCreatePitchBtn, false, "Create Pitch/Email for this Job");
    }
  });
}

// 7. Loading states UI controls
function setLoading(button, isLoading, text) {
  const btnText = button.querySelector(".btn-text");
  const spinner = button.querySelector(".spinner");

  button.disabled = isLoading;
  if (isLoading) {
    if (btnText) btnText.innerText = text;
    if (spinner) spinner.classList.remove("hidden");
  } else {
    if (btnText) btnText.innerText = text;
    if (spinner) spinner.classList.add("hidden");
  }
}

function disableImproveBtns(disable) {
  const buttons = ["improveShorter", "improveFormal", "improveGrammar", "improveFriendly"];
  buttons.forEach(id => {
    document.getElementById(id).disabled = disable;
  });
}

// 8. Listen for real-time text selection changes sent by content.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "updateSelectionText") {
    const contextText = document.getElementById("contextText");
    if (contextText) {
      contextText.value = request.text;
    }
  }
});
