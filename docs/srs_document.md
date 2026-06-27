# Software Requirements Specification (SRS)
## AI Email Writing Agent Platform

---

## 1. Executive Summary
The **AI Email Writing Agent** is a multi-component workspace tool designed to optimize professional communication workflows. By combining a lightweight Chrome Extension Side Panel with a secure local Python Flask microservice powered by Google Gemini AI, the platform automates email drafting, tone improvement, resume parsing, and contextual job fit evaluations. The primary goal is to empower job seekers, professionals, and students to quickly draft contextual, personalized, and grammatically flawless emails and pitches directly within their workflow pages (such as Gmail and LinkedIn) while securing credentials through locally hosted backend processing.

---

## 2. Project Background & Problem Statement
### 2.1 Background
Writing professional emails represents a significant daily workload for students and working professionals. Job seeking is particularly challenging, requiring applicants to synthesize details from their resume and customize applications for every job description. This process is time-consuming, repetitive, and often results in spelling errors, mismatched tones, or weak value propositions.

### 2.2 Problem Statement
Existing AI email writers suffer from several critical shortcomings:
1. **Context Fragmentation**: Users must manually switch tabs to copy job descriptions, open resume documents, draft text in chat tools, and then copy it back into email clients like Gmail.
2. **Privacy and Credentials Security**: Running raw API calls directly inside extension popup scripts exposes secret API keys to the browser context, where malicious scripts or tab inspectors can extract them.
3. **Lack of Dynamic Persistence**: Traditional browser extension popups collapse and close immediately when a user clicks outside of them (e.g. to copy text), wiping away any unsaved edits or progress.
4. **Poor Integration with In-Page Contexts**: Scrapers fail to extract content dynamically without requiring full page refreshes, and lack seamless in-context overlays directly inside target websites like LinkedIn.

### 2.3 Business Need
There is a clear business need for a secure, context-aware, persistent, and inline-integrated assistant that bridges the gap between candidate resumes, web pages (like LinkedIn job listings), and compose mail clients (like Gmail).

---

## 3. Objectives
* **Increase Efficiency**: Reduce the time spent drafting tailored cover letters and cold emails by 80%.
* **Secure Communications**: Provide a local Flask backend to process LLM queries, ensuring that user Gemini API keys are never exposed in the browser's frontend runtime environment.
* **Persistent Sidebar Workspace**: Use the Chrome Side Panel API to keep the user's workspace open and responsive during tab switching and navigation.
* **Real-time Contextual Relaying**: Capture and sync browser text selections to the composer in real-time.
* **Contextual Scrapers & Scorers**: Automatically scrape active LinkedIn Job listing selectors to score candidates and draft contextual emails.

---

## 4. Scope
### 4.1 In-Scope
* **Persistent Side Panel UI**: Multi-tab interface (Draft, Editor, Versions, Job Fit, Profile) built with Manifest V3.
* **Automated Gmail Integration**: Extraction of Google account email address from Gmail titles, and one-click insertion of formatted drafts (with `<br>` replacement) into active Gmail compose areas.
* **Local Resume Parser**: File dropzone supporting PDF, DOCX, and TXT files, parsed via Flask and structured by Gemini into a persistent profile.
* **LinkedIn Job Matcher**: Real-time DOM scraper pulling listings data, computing a 0-100 fit score, listing matching/missing skills, and delivering structured improvements.
* **AI Email Customization**: Dropdowns for email type (Internship, Application, Cold Email, Referral) and tone (Professional, Formal, Friendly, Confident, etc.).
* **One-Click Email Pitch Draft**: Generates cover letters tailored specifically to scraped job descriptions and the candidate's parsed profile.

### 4.2 Out-of-Scope
* Native Outlook or Slack integration (future phases).
* Multi-user cloud dashboard database (profile data remains local in the browser sandbox).
* Automated direct email sending (user review in Gmail composer is mandatory).

---

## 5. Stakeholders
* **End Users**: Job seekers, recruiters, sales representatives, and corporate professionals.
* **System Administrators / Developers**: Engineers maintaining the codebase and extending prompt lists.
* **Google API Gateway**: The cloud provider processing LLM queries.

---

## 6. Requirements
### 6.1 Functional Requirements (FR)
| ID | Requirement Name | Description | Priority |
|---|---|---|---|
| **FR-1.1** | Email Auto-Detection | Automatically scrape active Gmail page title to populate candidate email field. | High |
| **FR-1.2** | Resume Drag-and-Drop | Provide file dropzone supporting PDF, DOCX, and TXT uploads. | High |
| **FR-1.3** | Local Resume Parsing | Read uploaded documents on Flask backend and parse details using Gemini. | High |
| **FR-1.4** | Profile Memory Persistence | Save user profile fields locally using `chrome.storage.local`. | High |
| **FR-2.1** | Inline Selection Scanner | Listen for highlights on LinkedIn, show floating Evaluate Button, and open in-page modal. | Critical |
| **FR-2.2** | Real-time Text Relayer | Sync highlighted text on any tab directly to the Side Panel's selected text box. | High |
| **FR-2.3** | LinkedIn DOM Scraper | Scrape job title, company, and description from active LinkedIn pages. | High |
| **FR-2.4** | Job Fit Scoring | Evaluate profile against job description and return fit score, skill matching, and actions. | High |
| **FR-3.1** | Multi-Version Generator | Generate three distinct draft versions (Short, Detailed, Confident). | Medium |
| **FR-3.2** | Gmail Compose Insertion | Locate Gmail edit container and inject body/subject automatically. | High |

### 6.2 Non-Functional Requirements (NFR)
* **Security (NFR-1)**: User's Gemini API key must be stored in a backend `.env` file and never transmitted to client-side scripts.
* **Performance (NFR-2)**: Resume parsing response must complete in under 5 seconds, and email generation under 3 seconds.
* **Usability (NFR-3)**: Interface must adapt dynamically down to a width of `320px` to fit inside the Chrome Side Panel.
* **Reliability (NFR-4)**: Content scripts must handle dynamic SPA page updates on LinkedIn without throwing unhandled exceptions.

---

## 7. Assumptions, Constraints, and Risks
* **Assumptions**: The user has Python 3.11 installed locally and has configured a valid Google Gemini API key.
* **Constraints**: Extension must run within the rules of Chrome Manifest V3. No inline style tags can be used where site CSP blocks them.
* **Risks**: LinkedIn and Gmail frequently modify their DOM class names. The scrapers must use cascading backup class selectors to mitigate this.

---

## 8. Glossary
* **Manifest V3**: Google's latest extension platform framework prioritizing security and performance.
* **Side Panel API**: A MV3 browser feature providing a persistent column workspace.
* **Orphaned Content Script**: A script loaded on a tab whose connection to the extension is broken after reload.

---

## 9. References
* Google Chrome Extensions API Documentation: `https://developer.chrome.com/docs/extensions/`
* Google Gemini API Developer Documentation: `https://ai.google.dev/`
