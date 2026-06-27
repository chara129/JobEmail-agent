# Extension, Backend, and AI Prompt Engineering Documentation
## AI Email Writing Agent Platform

---

## 1. Chrome Extension Architecture

The extension is designed around a three-tier script structure using Chrome's Manifest V3 architecture.

```text
               +-------------------------------------------------+
               |                   Side Panel                    |
               |                  (popup.js)                     |
               +-----------------------+-------------------------+
                                       |
                   Query active tab &  | Real-time Selection Change
                   extract details     | messaging & email relays
                                       v
               +-----------------------+-------------------------+
               |                 Content Script                  |
               |                  (content.js)                   |
               +-------------------------------------------------+
                                       ^
                                       | Inject script context
                                       | on install/reload
               +-----------------------+-------------------------+
               |               Background Service                |
               |                 (background.js)                 |
               +-------------------------------------------------+
```

### 1.1 Script Lifecycle & Manifest V3 Configuration
* **Background Service Worker (`background.js`)**: Runs as an ephemeral event-driven listener. It registers side panel default behaviors on launch. On extension reload, it queries all open tabs and uses `chrome.scripting.executeScript` to inject `content.js` dynamically.
* **Content Script (`content.js`)**: Loaded inside matching browser pages. Stays active as long as the page remains open. Emits a selection event (`selectionchange` and `mouseup` debounced handler) and handles page DOM interactions (scraping LinkedIn pages, modifying Gmail compose HTML).
* **Popup Controller (`popup.js`)**: Runs only when the Side Panel UI is visible. Shuts down and releases memory as soon as the panel is closed.

### 1.2 Communication Protocol (Messaging Schema)
| Message Action | Source Script | Target Script | Purpose |
|---|---|---|---|
| `getSelectedText` | `popup.js` | `content.js` | Fetches any highlighted text in the window context. |
| `detectUserEmail` | `popup.js` | `content.js` | Scans page titles for active user Google account email. |
| `getLinkedInJobDetails` | `popup.js` | `content.js` | Scrapes listings selectors from LinkedIn job postings. |
| `insertIntoGmail` | `popup.js` | `content.js` | Injects draft subject and body into Gmail editor. |
| `updateSelectionText` | `content.js` | `popup.js` | Syncs text highlights to popup in real-time. |

---

## 2. Backend Routing & Architecture

The backend microservice is built using Python Flask.

### 2.1 File Parser Integration
* **PDF Reader (`pypdf`)**: Extracts plain text from binary PDF data.
* **DOCX Reader (`docx2txt`)**: Unpacks XML tags to extract raw paragraph text from Microsoft Word documents.

### 2.2 Flask Controller Config
Routes request bodies, extracts payloads, formats system variables, and routes requests to Google Gemini using API key environments.

---

## 3. AI Prompt Engineering Documentation

The quality of email generations depends heavily on structured, contextual prompts.

### 3.1 Base System Prompt Template
```text
You are an expert AI email writing assistant. Your task is to write a highly professional, well-structured email based on the user's requirement.

Email Configuration:
- Email Type: {email_type}
- Email Tone: {tone}
- User's Specific Requirement: {requirement}
```

### 3.2 Context & Profile Memory Injections
If profile details exist, they are appended to the system instructions:
```text
- User's Real Profile Details (Use ONLY what is relevant, DO NOT invent fake experiences):
"""
User's Full Name: Jane Doe
User's Email Address: janedoe@gmail.com
Degree/Education: B.S. in Computer Science
Technical & Soft Skills: React, Node.js, Python, Git
"""
```

### 3.3 Prompt Engineering Guidelines (Hallucination Prevention)
To prevent the model from generating fictional credentials or mismatching tones, the backend includes strict guidelines:
1. **No Inventions**: Strictly do not invent experience, degrees, projects, skills, github link, or linkedin profile if they are not provided in the User's Profile Details. If necessary, use polite brackets like '[Company Name]'.
2. **Clear Signature**: End the email body with a polite signoff (e.g. 'Best regards,') followed by the user's name: {user_name} and include contact details (e.g. email address) if provided.
3. **Output Constraint**: You must return a JSON response matching this schema:
   ```json
   {
     "subject": "Clean Email Subject Line",
     "body": "Complete email body including Salutation and Signoff with user name"
   }
   ```
   This ensures we can parse the response programmatically without receiving verbose conversational text from the model.
