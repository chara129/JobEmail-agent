# Software Design Document (SDD)
## AI Email Writing Agent Platform

---

## 1. System Architecture Overview
The platform uses a decentralized hybrid architecture combining a local browser sandbox with a locally hosted backend service to manage secrets.

```mermaid
graph TD
    subgraph Browser Context
        direction TB
        SP[Side Panel UI - popup.html/js]
        CS[Content Script - content.js]
        LS[(Local Storage - chrome.storage.local)]
    end
    
    subgraph Local Server
        BS[Flask Server - server.py]
        PE[Prompt Builder Module]
    end
    
    subgraph Cloud Gateway
        G[Gemini Pro API]
    end

    SP <-->|Chrome Tabs Messaging| CS
    SP <-->|Chrome Storage API| LS
    SP -->|HTTP/REST POST| BS
    CS -->|HTTP/REST POST| BS
    BS <-->|Google SDK| G
```

---

## 2. Components
1. **Side Panel Frontend (`popup.html`/`popup.js`)**: Manages the tab workspace, controls file uploads, displays progress indicators, handles real-time selection updates, and manages event handlers.
2. **Content Script (`content.js`)**: Runs in the context of active browser tabs. Evaluates DOM configurations on LinkedIn/Gmail, queries active selections, draws inline UI popups, and relays text inputs.
3. **Background Worker (`background.js`)**: Configures runtime settings (Side Panel action defaults) and auto-injects scripting into new/open tabs.
4. **Flask Backend Server (`server.py`)**: Runs locally on `http://127.0.0.1:5000`. Acts as a proxy, parsing documents (PDF/DOCX/TXT) and communicating with Gemini using the API Key configured in `.env`.

---

## 3. Data Flow and Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant CS as content.js (LinkedIn Tab)
    participant SP as popup.js (Side Panel)
    participant BS as server.py (Flask)
    participant G as Gemini API

    User->>CS: Highlight Job Requirements
    CS->>SP: Relate selection text (updateSelectionText)
    SP->>User: Auto-populate Context Text in Draft panel
    CS->>User: Display centered "Evaluate Job Fit" button
    User->>CS: Click "Evaluate Job Fit"
    CS->>SP: Fetch stored profile memory
    CS->>BS: POST /recommend-job-fit (Job Description + Profile)
    BS->>G: Generate fit score & missing skills list
    G-->>BS: Returns JSON payload
    BS-->>CS: Returns structured JSON response
    CS->>User: Render styled overlay card on LinkedIn screen
```

---

## 4. Database & Storage Component Diagram
Chrome Local Storage (`chrome.storage.local`) stores profile metrics sandbox-isolated by the browser.

```mermaid
classDiagram
    class ProfileMemory {
        +String name
        +String email
        +String degree
        +String skills
        +String projects
        +String github
        +String linkedin
        +String summary
        +load()
        +save()
    }
```

---

## 5. Folder Structure
```text
email-agent-extension/
├── extension/
│   ├── manifest.json       # Extension Configuration Manifest
│   ├── background.js       # Auto-injector & Side Panel Controller
│   ├── content.js          # In-page Scraper, Listener, and Modal overlays
│   ├── popup.html          # Side Panel HTML layout
│   ├── popup.js            # Tabs UI Controller
│   ├── style.css           # Side Panel styling definitions
│   └── icons/
│       └── icon.svg        # Action Vector Icon
└── backend/
    ├── server.py           # Flask Backend Microservice
    ├── requirements.txt    # Python library dependencies
    ├── .env                # Secret variables (Gemini API Key)
    └── .env.example        # Environment variable template
```

---

## 6. Design Decisions & Justification
* **Side Panel API vs Popup Window**: Popups automatically collapse when focus is lost (like clicking compose in Gmail or selecting a PDF resume). The Side Panel API guarantees a persistent, resizable workspace that remains open throughout user workflow tasks.
* **Local Proxy Server vs Client-Side API Calls**: Executing Gemini queries directly in client-side scripts exposes the user's Gemini API key to web page inspectors. Routing requests through a local Flask server secures keys inside backend environment files (`.env`).
* **Direct DOM Manipulation for Tooltips**: Rather than using frames or web components, `content.js` constructs inline tooltips and overlay boxes with programmatic CSS (`style.cssText`) to bypass website stylesheet locks and strict Content Security Policies (CSP).

---

## 7. Security Architecture
* **CORS Restrictions**: Flask server CORS permissions are configured exclusively to handle requests from the browser, preventing general remote access.
* **Input Sanitization**: All content inputs (resumes, descriptions) are wrapped securely and passed via string parameters to Gemini, avoiding model prompt injection attacks.
* **Maximum Port Boundaries**: Backend binds strictly to `localhost` (`127.0.0.1:5000`) ensuring it does not expose ports on external network interfaces.

---

## 8. Error Handling & Recovery Plan
* **Flask Server Offline**: If the local server is down, the extension intercepts fetch errors and prints a descriptive error banner: `"Failed to load evaluation. Ensure backend is active."` instead of crashing.
* **Orphaned Content Scripts**: When extensions reload, content scripts lose connection. `background.js` automatically re-injects `content.js` into all open tabs, avoiding connection errors and eliminating the need to refresh pages.
