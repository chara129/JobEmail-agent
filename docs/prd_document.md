# Product Requirements Document (PRD)
## AI Email Writing Agent Platform

---

## 1. Vision & Core Value Proposition
The **AI Email Writing Agent** aims to be the most fluid, contextual, and secure email helper in the industry. By running alongside the browser workspace (in Gmail and LinkedIn) in a persistent sidebar panel, it bridges the gap between candidate resumes and application requirements, enabling users to compose tailored, high-converting outreach messages with a single click.

---

## 2. Problem Statement
Writing applications, pitches, and professional follow-ups is slow, repetitive, and subject to mistakes. Copy-pasting details between LinkedIn job listings, resume files, email composition boxes, and translation/LLM tabs is frustrating. Professionals need a persistent tool that captures web context in real-time, matches it with their resume, and drafts custom emails in-context.

---

## 3. Goals & Success Metrics
### 3.1 Business & Usability Goals
* **Frictionless Onboarding**: Users must be able to load the extension, drag-and-drop their resume to parse details, and start drafting emails in under 3 minutes.
* **Persistent Flow**: Extension stays open as the user navigates pages or shifts focus.
* **Context Awareness**: Eliminate copy-pasting by detecting page selections and job listings automatically.

### 3.2 KPIs & Metrics
* **Task Duration**: Decrease average time spent drafting tailored cold pitches from 15 minutes to under 1 minute.
* **Interaction Rate**: At least 70% of extension sessions should utilize the inline text selection evaluator tool on LinkedIn.
* **Integration Reliability**: 99.9% successful insertion rate of generated drafts into Gmail compose forms.

---

## 4. Feature Priority Matrix (MoSCoW)
| Category | Feature Name | Description | Priority |
|---|---|---|---|
| **Must Have** | Side Panel UI | Workspace sidebar that remains open when tab focus changes. | P0 |
| **Must Have** | Resume Parser | PDF, DOCX, and TXT parsing via Gemini to populate profile. | P0 |
| **Must Have** | LinkedIn Fit Scorer | Real-time scraper, match calculator (0-100), and skill check. | P0 |
| **Must Have** | Gmail Direct Insert | One-click draft placement inside active Gmail compose divs. | P0 |
| **Should Have** | Real-time Selection Sync | Highlighting text automatically updates Side Panel fields. | P1 |
| **Should Have** | Multi-Version Drafting | Generates 3 versions (Short, Detailed, Confident) in tabs. | P1 |
| **Should Have** | In-page Selector | Hover tooltip evaluate triggers that display in-page overlay modals. | P1 |
| **Could Have** | Profile Auto-detect | Auto-populates email from Gmail titles. | P2 |
| **Won't Have** | Auto-Send Mail | Automatically clicking send is restricted to keep user-in-the-loop. | P3 |

---

## 5. User Stories & Acceptance Criteria
### 5.1 User Story 1: Profile Initialization via Resume Upload
**As a** job applicant,  
**I want to** drag and drop my resume file into the Profile tab,  
**So that** my name, degree, skills, and summary are automatically parsed and saved.

* **Acceptance Criteria (Gherkin)**:
  * **Given** the user has loaded the Side Panel and navigated to the **Profile** tab,
  * **When** they drag and drop a valid PDF/DOCX resume file into the upload dropzone,
  * **Then** the parsing spinner should display, the local Flask backend should extract the text, and the parsed Name, Degree, Skills, and Summary must automatically populate the inputs.
  * **And** these fields must immediately save to `chrome.storage.local`.

### 5.2 User Story 2: Inline LinkedIn Job Fit Matching
**As a** LinkedIn user searching for jobs,  
**I want to** highlight text in a job description and evaluate my fit directly on the page,  
**So that** I don't have to copy text or open a new extension popup.

* **Acceptance Criteria (Gherkin)**:
  * **Given** the user is viewing a LinkedIn job listing page,
  * **When** they select/highlight more than 30 characters of the job description,
  * **Then** a floating button labeled **✨ Evaluate Job Fit** must appear centered above the selection.
  * **And** clicking this button must open a modal showing a match score, analysis text, and skill tags.

---

## 6. Product Roadmap
### Phase 1: MVP Core Architecture (Q1)
* Set up Manifest V3 Side Panel and local Flask microservice routing.
* Implement basic prompt templates and Gmail integration.

### Phase 2: Resume Parsing & Context Scrapers (Q2) - *Current Milestone*
* Add document parsing endpoints (`pypdf`/`docx2txt`).
* Build LinkedIn DOM scrapers and circular match scoring rings.
* Implement inline selection change listeners and custom overlays.

### Phase 3: Cloud Deployment & Multi-Platform (Q3)
* Port Flask server to Cloud Run/AWS Lambda with Secure Key vaults.
* Add support for Outlook Web App (OWA) and Yahoo Mail compose areas.
* Introduce local caching strategies for scraped job fit metrics.

### Phase 4: Enterprise & Teams (Q4)
* Create team memory profiles (shared company descriptions and pitches).
* Build analytics dashboards to track email conversion rates and job applications.
