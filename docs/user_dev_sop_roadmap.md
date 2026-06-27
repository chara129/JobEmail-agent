# User Manual, Developer Guide, and Project SOPs
## AI Email Writing Agent Platform

---

## 1. User Manual

### 1.1 Installation Guide
1. **Flask Backend**:
   - Navigate to `backend/` directory.
   - Run virtual environment python interpreter to install requirements:
     ```bash
     venv/Scripts/pip install -r requirements.txt
     ```
   - Copy `.env.example` to `.env` and paste your Google Gemini API key:
     ```env
     GEMINI_API_KEY=AIzaSyYourGeminiApiKeyHere
     ```
   - Start the backend server:
     ```bash
     venv/Scripts/python server.py
     ```
2. **Chrome Extension**:
   - Open Google Chrome.
   - Go to `chrome://extensions/`.
   - Toggle **Developer mode** in the top-right corner.
   - Click **Load unpacked** and select the `extension/` directory.

### 1.2 Operations & Usage
* **Profile Setup**: Open the Side Panel by clicking the extension icon. Go to the **Profile** tab, select **Click to Upload Resume**, choose a file, and wait for details to extract. Review the fields and click **Save Profile Memory**.
* **Drafting Emails**: Navigate to **Draft**, select Email Type and Tone, specify your requirement, and click **Generate Email**.
* **Job Fit Matching**: Browse a job page on LinkedIn. Highlight any requirements section. Click the **✨ Evaluate Job Fit** button that appears. The modal will display match scores and recommendations. Click **Create Pitch/Email** to compile a custom cover letter.

---

## 2. Developer Guide

### 2.1 Coding Standards
* **JavaScript**: ES6+ modules. Use async IIFEs inside synchronous callbacks for extension message listeners. Add event listeners in `DOMContentLoaded` contexts.
* **Python**: PEP 8 style formatting. Use `try-except` wrappers around all network calls and endpoint outputs.

### 2.2 Adding Custom Email Types
To add a new email template/type selector:
1. Open [popup.html](file:///e:/AI%20agents/email-agent-extension/extension/popup.html).
2. Locate the `<select id="emailType">` dropdown block.
3. Append a new option tag:
   ```html
   <option value="New Type">New Type Outreach</option>
   ```

### 2.3 Swapping API Models
To swap to another model (e.g. Gemini 2.5 Pro):
1. Open [server.py](file:///e:/AI%20agents/email-agent-extension/backend/server.py).
2. Locate model initialization:
   ```python
   model = genai.GenerativeModel("gemini-2.5-flash")
   ```
3. Change `"gemini-2.5-flash"` to the desired target model string.

---

## 3. Project Standard Operating Procedures (SOP)

### 3.1 Git branching Strategy
* Maintain two primary branches: `main` (production-ready) and `develop` (integration branch).
* Developers branch feature changes from `develop` using name schemas: `feature/feature-name` or `bugfix/issue-name`.

### 3.2 Code Review Checklist
Before approving Pull Requests (PRs), reviewers must verify:
* [ ] No raw API keys or passwords are committed to the files.
* [ ] All file query operations use `lastFocusedWindow` instead of `currentWindow` to fit Side Panel rules.
* [ ] Selection listeners use text node closest fallbacks to prevent runtime DOM exceptions.

### 3.3 Incident Response Protocol
If the Gemini API key is leaked or revoked:
1. Revoke the key immediately in Google AI Studio dashboard.
2. Generate a new API key.
3. Update local `.env` variables.
4. Restart Flask backend service.
