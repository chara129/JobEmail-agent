// content.js - Runs in the context of the active browser tab

console.log("AI Email Writing Agent Content Script loaded.");

// Inject a visual diagnostic badge to confirm content script injection is active
try {
  const existingBadge = document.getElementById("ai-debug-badge");
  if (existingBadge) existingBadge.remove();

  const debugBadge = document.createElement("div");
  debugBadge.id = "ai-debug-badge";
  debugBadge.style.cssText = `
    position: fixed !important;
    bottom: 15px !important;
    left: 15px !important;
    z-index: 2147483647 !important;
    background: #0f172a !important;
    color: #a78bfa !important;
    border: 1px solid #475569 !important;
    border-radius: 6px !important;
    padding: 6px 10px !important;
    font-size: 10px !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
    font-weight: 700 !important;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5) !important;
    pointer-events: none !important;
    opacity: 0.85 !important;
    transition: opacity 0.2s ease !important;
  `;
  debugBadge.innerText = "🤖 AI Agent: Active";
  document.body.appendChild(debugBadge);
} catch (e) {
  console.error("Failed to inject debug badge:", e);
}

// Elements for LinkedIn Floating Helper
let floatingBtn = null;
let fitModal = null;
let currentSelectionText = "";

// Show/Hide selection button logic
function showFloatingButton(x, y, text) {
  currentSelectionText = text;
  if (!floatingBtn) {
    floatingBtn = document.createElement("button");
    floatingBtn.innerHTML = "✨ Evaluate Job Fit";
    document.body.appendChild(floatingBtn);
    
    // Apply styling inline via cssText to bypass strict Content Security Policies (CSP)
    floatingBtn.style.cssText = `
      position: absolute !important;
      z-index: 2147483647 !important;
      background: linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 20px !important;
      padding: 8px 14px !important;
      font-size: 11px !important;
      font-weight: bold !important;
      cursor: pointer !important;
      box-shadow: 0 4px 14px rgba(0,0,0,0.4) !important;
      display: none;
      align-items: center !important;
      gap: 6px !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      transform: translate(-50%, -100%) !important;
      transition: transform 0.1s ease !important;
    `;

    // Add scale hover animations inline
    floatingBtn.addEventListener("mouseenter", () => {
      floatingBtn.style.transform = "translate(-50%, -100%) scale(1.05)";
    });
    floatingBtn.addEventListener("mouseleave", () => {
      floatingBtn.style.transform = "translate(-50%, -100%) scale(1)";
    });
    
    floatingBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      hideFloatingButton();
      openFitModal(currentSelectionText);
    });
  }
  
  floatingBtn.style.left = `${x}px`;
  floatingBtn.style.top = `${y - 10}px`; // Shift above top of selection
  floatingBtn.style.display = "flex";
}

function hideFloatingButton() {
  if (floatingBtn) {
    floatingBtn.style.display = "none";
  }
}

// Common text selection processor
function handleTextSelection() {
  const selection = window.getSelection();
  const text = selection.toString().trim();

  // 1. Send the text selection directly to popup/side panel in real-time
  if (text.length > 0) {
    try {
      chrome.runtime.sendMessage({ action: "updateSelectionText", text: text }, () => {
        const err = chrome.runtime.lastError;
      });
    } catch (err) {
      // Safe to ignore if Side Panel is closed
    }
  }

  // 2. Only show the floating button on LinkedIn
  if (!window.location.hostname.includes("linkedin.com")) {
    return;
  }

  // Show button on text selection length > 25 chars
  if (text.length > 25) {
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      if (rect.width > 0 && rect.height > 0) {
        // Calculate absolute document coordinates (centered above selection)
        const x = rect.left + window.scrollX + (rect.width / 2);
        const y = rect.top + window.scrollY;
        console.log(`Highlight detected: "${text.substring(0, 15)}...", positioned at: (${x}, ${y})`);
        showFloatingButton(x, y, text);
      }
    }
  }
}

// Track text selections via BOTH document selectionchange and mouseup events for bulletproof reliability
document.addEventListener("selectionchange", () => {
  if (window.selectionTimeout) {
    clearTimeout(window.selectionTimeout);
  }
  window.selectionTimeout = setTimeout(handleTextSelection, 250);
});

document.addEventListener("mouseup", (e) => {
  // Safely check node type to avoid closest() errors on text click
  const targetEl = e.target.closest ? e.target : e.target.parentElement;
  if (targetEl && (targetEl.closest(".ai-floating-btn") || targetEl.closest(".ai-fit-modal"))) {
    return;
  }
  
  if (window.selectionTimeout) {
    clearTimeout(window.selectionTimeout);
  }
  window.selectionTimeout = setTimeout(handleTextSelection, 50); // Immediate trigger on mouseup
});

// Hide floating button/modal on click elsewhere
document.addEventListener("mousedown", (e) => {
  const targetEl = e.target.closest ? e.target : e.target.parentElement;
  if (targetEl) {
    if (targetEl.closest(".ai-floating-btn") || targetEl.closest(".ai-fit-modal")) {
      return; // Keep them open if clicking inside them
    }
  }
  hideFloatingButton();
});

// Render Modal fit match evaluation
function openFitModal(jobDescription) {
  if (fitModal) {
    fitModal.remove();
  }

  fitModal = document.createElement("div");
  
  // Style modal panel inline to bypass Content Security Policy
  fitModal.style.cssText = `
    position: fixed !important;
    top: 50% !important;
    left: 50% !important;
    transform: translate(-50%, -50%) !important;
    width: 380px !important;
    max-height: 80vh !important;
    background: #0f172a !important;
    color: #f8fafc !important;
    border: 1px solid #475569 !important;
    border-radius: 12px !important;
    box-shadow: 0 12px 30px rgba(0,0,0,0.6) !important;
    z-index: 2147483647 !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
    padding: 16px !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 12px !important;
    overflow-y: auto !important;
    box-sizing: border-box !important;
  `;
  
  fitModal.innerHTML = `
    <button class="ai-fit-modal-close" title="Close" style="position: absolute !important; top: 12px !important; right: 12px !important; background: none !important; border: none !important; color: #94a3b8 !important; cursor: pointer !important; font-size: 20px !important; font-weight: bold !important; line-height: 1 !important; outline: none !important;">×</button>
    <h4 style="margin: 0 !important; padding: 0 !important; font-size: 15px !important; font-weight: 700 !important; color: #a78bfa !important;">AI Fit Match Analysis</h4>
    <div style="font-size: 11px; color: #94a3b8; margin-top: -6px; font-weight: 500;">Selected description evaluation</div>
    
    <div id="ai-modal-loading" style="text-align: center; padding: 25px 0; color: #a78bfa; font-size: 13px; font-weight: 600;">
      <span style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(167, 139, 250, 0.3); border-top-color: #a78bfa; border-radius: 50%; animation: spin 0.8s linear infinite; margin-right: 8px; vertical-align: middle;"></span>
      Evaluating fit score...
    </div>
    
    <div id="ai-modal-content" style="display: none; flex-direction: column; gap: 12px;">
      <div style="display: flex; flex-direction: column; align-items: center; gap: 4px; background: #1e293b; padding: 12px; border-radius: 8px; border: 1px solid #475569; position: relative;">
        <span style="font-size: 9px; text-transform: uppercase; font-weight: 700; color: #94a3b8; letter-spacing: 0.05em;">Fit Match Score</span>
        <span id="ai-modal-score" style="font-size: 28px; font-weight: 800; color: #10b981;">0%</span>
      </div>
      
      <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: -4px;">Analysis</div>
      <div id="ai-modal-analysis" style="font-size: 12px; line-height: 1.45; color: #e2e8f0; background: #1e293b; padding: 10px; border-radius: 6px; border: 1px solid #334155;"></div>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <div>
          <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #10b981; margin-bottom: 4px;">Matching Skills</div>
          <div id="ai-modal-matching" style="display: flex; flex-wrap: wrap; gap: 4px;"></div>
        </div>
        <div>
          <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #f87171; margin-bottom: 4px;">Missing Skills</div>
          <div id="ai-modal-missing" style="display: flex; flex-wrap: wrap; gap: 4px;"></div>
        </div>
      </div>
      
      <div>
        <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #38bdf8; margin-bottom: 4px;">Recommendations</div>
        <ul id="ai-modal-recs" style="padding-left: 16px; font-size: 11px; color: #cbd5e1; margin: 0; display: flex; flex-direction: column; gap: 6px;"></ul>
      </div>
    </div>
  `;

  // Inject spin keyframes style in sheet if not present (safe inline fallback)
  if (!document.getElementById("ai-spin-style")) {
    const s = document.createElement("style");
    s.id = "ai-spin-style";
    s.textContent = "@keyframes spin { to { transform: rotate(360deg); } }";
    document.head.appendChild(s);
  }

  document.body.appendChild(fitModal);

  // Close handler
  fitModal.querySelector(".ai-fit-modal-close").addEventListener("click", () => {
    fitModal.remove();
    fitModal = null;
  });

  // Fetch local storage profile details
  chrome.storage.local.get(["name", "email", "degree", "skills", "projects", "github", "linkedin", "summary"], async (profile) => {
    try {
      const response = await fetch("http://127.0.0.1:5000/recommend-job-fit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_title: "Selected LinkedIn Job",
          company: "LinkedIn Scraped Job",
          job_description: jobDescription,
          profile
        })
      });

      if (!response.ok) throw new Error("Server error");
      const fitData = await response.json();

      const loading = document.getElementById("ai-modal-loading");
      if (loading) loading.style.display = "none";
      
      const content = document.getElementById("ai-modal-content");
      if (content) content.style.display = "flex";

      const score = Math.min(100, Math.max(0, parseInt(fitData.fit_score) || 0));
      const scoreEl = document.getElementById("ai-modal-score");
      if (scoreEl) {
        scoreEl.innerText = `${score}%`;
        if (score >= 80) scoreEl.style.color = "#10b981";
        else if (score >= 60) scoreEl.style.color = "#f59e0b";
        else scoreEl.style.color = "#ef4444";
      }

      const analysisEl = document.getElementById("ai-modal-analysis");
      if (analysisEl) analysisEl.innerText = fitData.analysis || "No analysis provided.";

      const matchContainer = document.getElementById("ai-modal-matching");
      if (matchContainer) {
        if (fitData.matching_skills && fitData.matching_skills.length > 0) {
          fitData.matching_skills.forEach(skill => {
            const badge = document.createElement("span");
            badge.style = "font-size: 8px; font-weight: 700; padding: 2px 5px; border-radius: 4px; background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #34d399; text-transform: uppercase;";
            badge.innerText = skill;
            matchContainer.appendChild(badge);
          });
        } else {
          matchContainer.innerHTML = "<span style='color: #94a3b8; font-size: 10px;'>None</span>";
        }
      }

      const missingContainer = document.getElementById("ai-modal-missing");
      if (missingContainer) {
        if (fitData.missing_skills && fitData.missing_skills.length > 0) {
          fitData.missing_skills.forEach(skill => {
            const badge = document.createElement("span");
            badge.style = "font-size: 8px; font-weight: 700; padding: 2px 5px; border-radius: 4px; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; text-transform: uppercase;";
            badge.innerText = skill;
            missingContainer.appendChild(badge);
          });
        } else {
          missingContainer.innerHTML = "<span style='color: #94a3b8; font-size: 10px;'>None</span>";
        }
      }

      const recsContainer = document.getElementById("ai-modal-recs");
      if (recsContainer) {
        if (fitData.recommendations && fitData.recommendations.length > 0) {
          fitData.recommendations.forEach(rec => {
            const li = document.createElement("li");
            li.innerText = rec;
            recsContainer.appendChild(li);
          });
        } else {
          recsContainer.innerHTML = "<li>No specific recommendations.</li>";
        }
      }

    } catch (err) {
      console.error(err);
      const loading = document.getElementById("ai-modal-loading");
      if (loading) {
        loading.innerHTML = `<span style="color: #ef4444; font-size: 12px;">Failed to evaluate: Make sure local server is running on port 5000.</span>`;
      }
    }
  });
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getSelectedText") {
    const selectedText = window.getSelection().toString().trim();
    sendResponse({ text: selectedText });
  } 
  
  else if (request.action === "detectUserEmail") {
    const emailMatch = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9._-]+)/.exec(document.title);
    sendResponse({ email: emailMatch ? emailMatch[1] : null });
  }

  else if (request.action === "getLinkedInJobDetails") {
    try {
      if (!window.location.hostname.includes("linkedin.com")) {
        sendResponse({ 
          success: false, 
          message: "Please navigate to LinkedIn (linkedin.com/jobs) to use the Job Fit feature." 
        });
        return true;
      }

      const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title') || 
                      document.querySelector('.jobs-unified-top-card__job-title') || 
                      document.querySelector('h1.t-24') ||
                      document.querySelector('.t-24');
      const jobTitle = titleEl ? titleEl.innerText.trim() : "";

      const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name a') || 
                        document.querySelector('.job-details-jobs-unified-top-card__company-name') || 
                        document.querySelector('.jobs-unified-top-card__company-name a') || 
                        document.querySelector('.jobs-unified-top-card__company-name');
      const company = companyEl ? companyEl.innerText.trim().replace(/\n/g, '').replace(/\s+/g, ' ') : "";

      const descEl = document.querySelector('.jobs-description__content') || 
                     document.querySelector('#job-details') || 
                     document.querySelector('.jobs-description-content__text');
      const jobDescription = descEl ? descEl.innerText.trim() : "";

      if (!jobTitle && !jobDescription) {
        sendResponse({ 
          success: false, 
          message: "Could not detect job details on this page. Make sure a job listing is open." 
        });
      } else {
        sendResponse({ 
          success: true, 
          jobTitle, 
          company, 
          jobDescription 
        });
      }
    } catch (error) {
      console.error("Error scraping LinkedIn job details:", error);
      sendResponse({ success: false, message: "Error scraping details: " + error.message });
    }
  }

  else if (request.action === "insertIntoGmail") {
    try {
      if (!window.location.hostname.includes("mail.google.com")) {
        sendResponse({ 
          success: false, 
          message: "Please navigate to Gmail (mail.google.com) to use the direct insert feature." 
        });
        return true;
      }

      const subjectBox = document.querySelector('input[name="subjectbox"]') || 
                         document.querySelector('.aoT') || 
                         document.querySelector('input[placeholder="Subject"]');
                         
      const bodyBox = document.querySelector('div[aria-label="Message Body"]') || 
                      document.querySelector('div[role="textbox"][aria-label*="Body"]') || 
                      document.querySelector('.Am.Al.editable') ||
                      document.querySelector('.LW-avf');

      if (!bodyBox) {
        sendResponse({ 
          success: false, 
          message: "Gmail compose box is not open. Please click 'Compose' or open a draft first." 
        });
        return true;
      }

      if (request.subject && subjectBox) {
        subjectBox.value = request.subject;
        subjectBox.dispatchEvent(new Event('input', { bubbles: true }));
      }

      if (request.body && bodyBox) {
        const formattedBody = request.body.replace(/\n/g, '<br>');
        bodyBox.focus();
        bodyBox.innerHTML = formattedBody;
        bodyBox.dispatchEvent(new Event('input', { bubbles: true }));
      }

      sendResponse({ success: true, message: "Email inserted into Gmail successfully!" });
    } catch (error) {
      console.error("Error inserting into Gmail:", error);
      sendResponse({ success: false, message: "Error inserting email: " + error.message });
    }
  }
  return true;
});
