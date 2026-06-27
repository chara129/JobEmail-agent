# AI Email Writing Agent

AI Email Writing Agent is an advanced Chrome Extension designed to be a personal AI assistant that helps users draft, polish, select context from pages, and insert professional emails directly into Gmail. 

The extension works alongside a Flask-based Python backend powered by the **Google Gemini API** (using the `gemini-2.5-flash` model) to construct context-aware, hyper-personalized emails without exposing your Gemini API key in the extension client code.

---

## 📄 Project Documentation

For complete, industry-standard engineering documentation of this project, refer to the following documents in the [docs/](file:///e:/AI%20agents/email-agent-extension/docs) directory:

1. **[Software Requirements Specification (SRS)](file:///e:/AI%20agents/email-agent-extension/docs/srs_document.md)**: Product scope, stakeholder requirements, and functional specifications.
2. **[Software Design Document (SDD)](file:///e:/AI%20agents/email-agent-extension/docs/sdd_document.md)**: Architectural component overlays, UML sequence diagrams, and design justifications.
3. **[Product Requirements Document (PRD)](file:///e:/AI%20agents/email-agent-extension/docs/prd_document.md)**: Product goals, priority matrices, Gherkin user stories, and feature roadmap.
4. **[API and Database Docs](file:///e:/AI%20agents/email-agent-extension/docs/api_database_docs.md)**: Endpoints schema, request/response models, and local storage database configurations.
5. **[Extension, Backend & AI Prompt Docs](file:///e:/AI%20agents/email-agent-extension/docs/extension_backend_prompt_docs.md)**: Service worker processes, model selection guidelines, and prompt engineering safety templates.
6. **[Security and Testing Specs](file:///e:/AI%20agents/email-agent-extension/docs/security_testing_docs.md)**: Threat modeling mitigation lists, OWASP security setups, test matrices, and QA checklists.
7. **[User Manual, Dev Guide & SOPs](file:///e:/AI%20agents/email-agent-extension/docs/user_dev_sop_roadmap.md)**: Onboarding instructions, code styling parameters, git branching policies, and release checklists.

---

## Folder Structure

```text
email-agent-extension/
├── docs/                   # Engineering & Product Documentation Suite
│   ├── srs_document.md
│   ├── sdd_document.md
│   ├── prd_document.md
│   ├── api_database_docs.md
│   ├── extension_backend_prompt_docs.md
│   ├── security_testing_docs.md
│   └── user_dev_sop_roadmap.md
├── extension/              # Chrome Extension Source Files
│   ├── manifest.json
│   ├── background.js
│   ├── popup.html
│   ├── popup.js
│   ├── content.js
│   ├── style.css
│   └── icons/
│       └── icon.svg
├── backend/                # Flask Microservice Backend Source Files
│   ├── server.py
│   ├── requirements.txt
│   ├── .env.example
│   └── .gitignore
└── README.md
```

---

## Features

1. **Modern Tabbed UI**: Sleek, glow-accented dark theme with 4 tabs:
   - **Draft**: Configure email type, tone, requirements, and webpage context.
   - **Editor**: Preview, edit, copy, or directly insert the generated subject and body.
   - **Versions**: Generate 3 distinct versions (Short, Detailed, Confident) and load any version directly.
   - **Profile**: Store user memory (Name, Degree, Skills, Projects, GitHub, LinkedIn, Resume Summary) locally to auto-fill details into prompts.
2. **Context-Aware Generation**: Automatically captures highlighted text on any webpage (job description, LinkedIn post, reply email thread) and passes it to the AI for drafting.
3. **Gmail Integration**: Automatically inputs subject and email body text into Gmail's active compose window elements with a single click.
4. **Smart Improvements**: One-click corrections to make your email *Shorter*, more *Formal*, *Grammatically Perfect*, or *Friendly*.
5. **Security First**: The Gemini API key remains secured in the local backend environment file.

---

## Setup Instructions

### 1. Get a Google Gemini API Key
1. Visit [Google AI Studio](https://aistudio.google.com/).
2. Log in with your Google account.
3. Click on **Create API Key**.
4. Copy the API key.

---

### 2. Run the Flask Backend
The extension communicates with the backend running locally on `http://127.0.0.1:5000`.

1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment (optional but recommended):
   ```bash
   # Windows
   python -m venv venv
   venv\Scripts\activate
   
   # macOS/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables:
   - Copy `.env.example` and rename it to `.env`.
   - Open `.env` and set your API key:
     ```env
     GEMINI_API_KEY=your_copied_api_key_here
     PORT=5000
     ```
5. Start the Flask server:
   ```bash
   python server.py
   ```
   The backend will start running on `http://127.0.0.1:5000`.

---

### 3. Load the Chrome Extension
1. Open Google Chrome.
2. Navigate to `chrome://extensions/`.
3. In the top-right corner, enable **Developer mode**.
4. Click on **Load unpacked** in the top-left corner.
5. Select the `extension` folder inside this project directory (`email-agent-extension/extension`).
6. The extension is now loaded and available in your toolbar!

---

### 4. Test Gmail Insertion
1. Open Google Chrome and go to [Gmail](https://mail.google.com/).
2. Click **Compose** to open a new mail compose dialog box.
3. Open the extension popup, go to the **Profile** tab, fill out your details, and click **Save Profile Memory**.
4. Go to the **Draft** tab, enter a requirement (e.g. "Draft an internship request for Python developer role"), and click **Generate Email**.
5. Once generated, the popup switches to the **Editor** tab.
6. Click **Insert into Gmail**. The Subject line and email body will populate automatically inside the active compose box!

---

## Future Improvements
- **Automatic Reply Drafts**: Auto-read the incoming email context directly inside the Gmail active thread.
- **Multiple Profiles**: Store separate profiles (e.g., Professional, Academic, Casual) to quickly switch contexts.
- **Custom Templates**: Save and load custom, reusable email layout structures.
