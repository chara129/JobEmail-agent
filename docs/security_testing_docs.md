# Security and Testing Documentation
## AI Email Writing Agent Platform

---

## 1. Security Architecture

### 1.1 Threat Modeling & Mitigation
| Threat | Risk Level | Description | Mitigation Strategy |
|---|---|---|---|
| **API Key Leak** | Critical | Gemini API key is intercepted or exposed to the public. | Key is stored on local server `.env` variables and never loaded into the extension client-side context. |
| **Cross-Site Scripting (XSS)** | High | Malicious page text is injected into the extension popup or overlay DOM. | Text inputs are handled using safe DOM assignments (`innerText`/`value` properties). `innerHTML` is only used on controlled inline badges. |
| **CORS Access Bypass** | Medium | Arbitrary remote sites execute POST requests against local Flask endpoint. | CORS is configured locally to only allow queries from local origins or browser tab extensions. |

### 1.2 secrets Management
* No keys are committed to Git. The `.gitignore` file explicitly blocks `.env` from being checked in.
* Local backend uses `python-dotenv` to load values on startup.

### 1.3 OWASP Compliance Checks
* **Broken Object Level Authorization (BOLA)**: Storage sandboxing on the browser ensures users cannot access other profiles.
* **Security Misconfiguration**: Debug mode is only enabled locally. Production configurations disable debug mode.

---

## 2. Software Testing Documentation

Our QA strategy covers backend API logic, extension DOM operations, and user flows.

### 2.1 Test Cases Matrix
| Case ID | Feature Component | Scenario Description | Input Details | Expected Outcome |
|---|---|---|---|---|
| **TC-1.1** | Email Auto-Detect | Detects user email on Gmail. | Navigate to Gmail tab. Open Side Panel. | Email input in Profile tab auto-populates. |
| **TC-2.1** | Resume Dropzone | Drag PDF file upload. | Drop `resume.pdf` into dropzone. | Spinner starts. Fields parsed and saved. |
| **TC-3.1** | LinkedIn Matcher | Select text on LinkedIn. | Highlight description block (>30 chars). | Centered Evaluate button appears. |
| **TC-3.2** | LinkedIn Matcher | Click Evaluate Button. | Click floating button. | Modal opens. Match score shows correct colors. |
| **TC-4.1** | Gmail Direct Insert | Click "Insert into Gmail" | Active Gmail compose window. Click button. | Email is pasted, subject updated, no text escapes. |

### 2.2 Edge Cases & Negative Testing
* **Empty Resume File**: Uploading a blank TXT file returns an error toast: `"Failed to parse resume."` without crashing the backend thread.
* **Restricted Tabs**: Opening the extension on `chrome://extensions` disables the LinkedIn Matcher and shows a placeholder.
* **Corrupt JSON Response**: If Gemini returns malformed output, the backend retries or outputs a clean fallback JSON block.

### 2.3 Bug Reporting Template
```markdown
## Bug Report: [Short Description of Issue]

**Steps to Reproduce**:
1. Go to [Page/Tab Name]
2. Click/Select [Action Taken]
3. Observe [Result]

**Expected Behavior**:
[What should happen instead]

**Actual Behavior**:
[What happened - include console errors if any]

**Environment Details**:
* Browser: [e.g. Chrome 126]
* OS: [e.g. Windows 11]
```
