# API and Database Documentation
## AI Email Writing Agent Platform

---

## 1. API Endpoint Documentation

All endpoints run on the local backend server (default: `http://127.0.0.1:5000`) and return application/json responses.

---

### 1.1 `POST /generate-email`
Generates a complete email based on custom prompt parameters and candidate profile memory.

* **Headers**:
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "email_type": "Job Application",
    "tone": "Professional",
    "requirement": "Apply for frontend developer position at Notion",
    "context_text": "Notion is looking for a React developer with 2 years of experience.",
    "profile": {
      "name": "Jane Doe",
      "email": "janedoe@gmail.com",
      "degree": "B.S. in CS",
      "skills": "React, JavaScript, CSS",
      "summary": "Experienced frontend developer."
    }
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "subject": "Application for Frontend Developer Position - Jane Doe",
    "body": "Dear Hiring Team,\n\nI am writing to express my strong interest...\n\nBest regards,\nJane Doe\njanedoe@gmail.com"
  }
  ```
* **Error Responses**:
  * `400 Bad Request`: If `"requirement"` parameter is missing.
    ```json
    { "error": "Requirement is required" }
    ```

---

### 1.2 `POST /parse-resume`
Extracts text contents from uploaded document files and calls Gemini to format profile fields.

* **Headers**:
  * `Content-Type: multipart/form-data`
* **Request Body (FormData)**:
  * `file`: A binary file stream (`.pdf`, `.docx`, or `.txt` limit 5MB).
* **Success Response (200 OK)**:
  ```json
  {
    "name": "Alex Smith",
    "degree": "Master of Computer Science",
    "skills": "Python, SQL, PyTorch, Docker, Git",
    "projects": "Parsed projects list...",
    "summary": "Parsed summary of qualifications..."
  }
  ```
* **Error Responses**:
  * `400 Bad Request`: File missing or file format not supported.
  * `500 Internal Server Error`: Text extraction library or model parsing failed.

---

### 1.3 `POST /recommend-job-fit`
Evaluates candidate profile fields against scraped job requirements.

* **Headers**:
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "job_title": "AI Engineer",
    "company": "Google",
    "job_description": "Must have Python, PyTorch, and Gemini API experience.",
    "profile": {
      "name": "John Doe",
      "skills": "Python, PyTorch, SQL"
    }
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "fit_score": 75,
    "matching_skills": ["Python", "PyTorch"],
    "missing_skills": ["Gemini API"],
    "analysis": "John presents strong baseline skills but lacks Gemini experience...",
    "recommendations": [
      "Learn Gemini API integration.",
      "Highlight Python projects."
    ]
  }
  ```

---

### 1.4 `POST /generate-versions`
Generates three different versions of the draft: Short, Detailed, and Confident.

* **Headers**:
  * `Content-Type: application/json`
* **Request Body**: Same parameters as `/generate-email`.
* **Success Response (200 OK)**:
  ```json
  {
    "short": {
      "subject": "Short Subject",
      "body": "Short body contents..."
    },
    "detailed": {
      "subject": "Detailed Subject",
      "body": "Detailed body contents..."
    },
    "confident": {
      "subject": "Confident Subject",
      "body": "Confident body contents..."
    }
  }
  ```

---

### 1.5 `POST /improve-email`
Improves an existing draft body based on an improvement modifier (shorter, formal, grammar, friendly).

* **Headers**:
  * `Content-Type: application/json`
* **Request Body**:
  ```json
  {
    "body": "hello this is john i want job",
    "action": "formal"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "body": "Dear hiring manager, my name is John and I would like to express my interest..."
  }
  ```

---

## 2. Database & Storage Schema Documentation

The extension uses Chrome Storage API (`chrome.storage.local`) sandbox database.

### 2.1 Storage Keys & Specifications
| Storage Key | Data Type | Description |
|---|---|---|
| `name` | String | Candidate's Full Name. |
| `email` | String | Candidate's Email Address (used in signoffs). |
| `degree` | String | Candidate's Degree/Education major. |
| `skills` | String | Comma-separated list of technical/soft skills. |
| `projects` | String | List of projects. |
| `github` | String | Absolute link to candidate's GitHub profile. |
| `linkedin` | String | Absolute link to candidate's LinkedIn profile. |
| `summary` | String | Professional summary/bio. |

### 2.2 Storage Data Model JSON Example
```json
{
  "name": "Jane Doe",
  "email": "janedoe@gmail.com",
  "degree": "B.S. in Computer Science",
  "skills": "React, Node.js, Python, Flask, Git",
  "projects": "- Portfolio: Built responsive UI.\n- Backend API: Flask microservice.",
  "github": "https://github.com/janedoe",
  "linkedin": "https://linkedin.com/in/janedoe",
  "summary": "Enthusiastic developer focused on building clean web apps."
}
```

### 2.3 Storage Backup and Recovery Strategy
* Since data is sandboxed locally by Chrome, clearing browser data or uninstalling the extension wipes local storage.
* **Backup Option**: Users can click "Save Profile Memory" to commit edits.
* **Migration Plan**: In future cloud phases, this data structure will migrate to a MongoDB or PostgreSQL user profiles collection.
