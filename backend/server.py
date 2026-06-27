# server.py - Flask backend server for AI Email Writing Agent

import os
import json
import io
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import google.generativeai as genai
import pypdf
import docx2txt

# Helper to extract text from file stream based on extension
def extract_text_from_file(file_storage):
    filename = file_storage.filename.lower()
    file_bytes = file_storage.read()
    
    if filename.endswith(".pdf"):
        pdf_file = io.BytesIO(file_bytes)
        reader = pypdf.PdfReader(pdf_file)
        text = ""
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        return text
    
    elif filename.endswith(".docx"):
        docx_file = io.BytesIO(file_bytes)
        text = docx2txt.process(docx_file)
        return text
    
    else: # txt
        try:
            return file_bytes.decode("utf-8")
        except UnicodeDecodeError:
            return file_bytes.decode("latin-1")

# Load environment variables
load_dotenv()

# Initialize Flask App
app = Flask(__name__)
CORS(app) # Allow Chrome extension requests

# Get API key from environment
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    print("\n" + "="*80)
    print("WARNING: GEMINI_API_KEY environment variable is not set!")
    print("Please copy backend/.env.example to backend/.env and add your Gemini API key.")
    print("="*80 + "\n")
else:
    genai.configure(api_key=GEMINI_API_KEY)

# Helper function to generate content from Gemini
def get_gemini_json_response(prompt):
    if not GEMINI_API_KEY:
        raise ValueError("Gemini API key is missing. Please configure backend/.env with your GEMINI_API_KEY.")
    
    # Using gemini-2.5-flash as it is fast and efficient for email writing tasks
    model = genai.GenerativeModel("gemini-2.5-flash")
    
    response = model.generate_content(
        prompt,
        generation_config={"response_mime_type": "application/json"}
    )
    
    # Parse the text response as JSON
    try:
        data = json.loads(response.text)
        return data
    except json.JSONDecodeError as e:
        print("Failed to parse JSON from Gemini response:", response.text)
        raise e

# Helper to build profile details string
def build_profile_str(profile):
    if not profile:
        return ""
    
    parts = []
    if profile.get("name"): parts.append(f"User's Full Name: {profile['name']}")
    if profile.get("email"): parts.append(f"User's Email Address: {profile['email']}")
    if profile.get("degree"): parts.append(f"Degree/Education: {profile['degree']}")
    if profile.get("skills"): parts.append(f"Technical & Soft Skills: {profile['skills']}")
    if profile.get("projects"): parts.append(f"Projects:\n{profile['projects']}")
    if profile.get("github"): parts.append(f"GitHub Profile: {profile['github']}")
    if profile.get("linkedin"): parts.append(f"LinkedIn Profile: {profile['linkedin']}")
    if profile.get("summary"): parts.append(f"Professional Summary:\n{profile['summary']}")
    
    return "\n".join(parts) if parts else ""

# 1. Endpoint: POST /generate-email
@app.route("/generate-email", methods=["POST"])
def generate_email():
    data = request.json or {}
    email_type = data.get("email_type", "Job Application")
    tone = data.get("tone", "Professional")
    requirement = data.get("requirement", "")
    context_text = data.get("context_text", "")
    profile = data.get("profile", {})

    if not requirement:
        return jsonify({"error": "Requirement is required"}), 400

    profile_details = build_profile_str(profile)
    user_name = profile.get("name", "[Your Name]")

    # Construct prompt
    prompt = f"""
You are an expert AI email writing assistant. Your task is to write a highly professional, well-structured email based on the user's requirement.

Email Configuration:
- Email Type: {email_type}
- Email Tone: {tone}
- User's Specific Requirement: {requirement}
"""

    if context_text:
        prompt += f"\n- Webpage/Context text (the email you are replying to, or job description): \n\"\"\"\n{context_text}\n\"\"\"\n"

    if profile_details:
        prompt += f"\n- User's Real Profile Details (Use ONLY what is relevant, DO NOT invent fake experiences):\n\"\"\"\n{profile_details}\n\"\"\"\n"

    prompt += f"""
Guidelines for writing:
1. Provide a clear, catchy, and professional Subject line.
2. Write a complete email body that starts with a polite salutation (e.g. 'Dear [Recipient Name],' or 'Hi [Recipient Name],').
3. Keep the body text concise, natural, and clear. Avoid verbose sentences or flowery, generic AI clichés.
4. Strictly do NOT invent experience, degrees, projects, skills, github link, or linkedin profile if they are not provided in the User's Profile Details. If necessary, use polite brackets like '[Company Name]' or '[Specific Date]'.
5. Include the user's profile details only when relevant (e.g. for internships, job applications, referral requests).
6. End the email body with a polite signoff (e.g. 'Best regards,') followed by the user's name: {user_name} and include contact details (e.g. email address) if provided.

You must return a JSON response matching this schema:
{{
  "subject": "Clean Email Subject Line",
  "body": "Complete email body including Salutation and Signoff with user name"
}}
"""

    try:
        response_json = get_gemini_json_response(prompt)
        return jsonify(response_json)
    except Exception as e:
        print("Error in /generate-email:", e)
        return jsonify({"error": str(e)}), 500

# 2. Endpoint: POST /improve-email
@app.route("/improve-email", methods=["POST"])
def improve_email():
    data = request.json or {}
    current_subject = data.get("current_subject", "")
    current_body = data.get("current_body", "")
    action = data.get("action", "grammar")
    profile = data.get("profile", {})

    if not current_body:
        return jsonify({"error": "Current email body is required"}), 400

    user_name = profile.get("name", "[Your Name]")

    # System instruction mapping
    instructions = {
      "shorter": "Make the email body significantly shorter, direct, and concise. Retain all key information but remove filler sentences.",
      "formal": "Make the tone highly formal and professional. Use elevated business English suitable for senior management or executive clients.",
      "grammar": "Correct all grammatical mistakes, punctuation errors, awkward phrasing, and spelling errors. Keep the length and tone identical to the input.",
      "friendly": "Make the tone warm, friendly, collaborative, and enthusiastic. Use polite, conversational language while maintaining professionalism."
    }

    action_instruction = instructions.get(action, instructions["grammar"])

    prompt = f"""
You are an expert email editor. Your task is to rewrite/improve the current email subject and body based on the specified improvement rule.

Current Subject: {current_subject}
Current Body:
\"\"\"
{current_body}
\"\"\"

Improvement Rule: {action_instruction}

Guidelines:
- Maintain the general structure (Subject, Salutation, Body, Signoff).
- Do not make up fake accomplishments or experiences.
- Ensure the email ends with a professional signoff and the user's name: {user_name}.

You must return a JSON response matching this schema:
{{
  "subject": "Improved Subject Line",
  "body": "Improved email body text"
}}
"""

    try:
        response_json = get_gemini_json_response(prompt)
        return jsonify(response_json)
    except Exception as e:
        print("Error in /improve-email:", e)
        return jsonify({"error": str(e)}), 500

# 3. Endpoint: POST /generate-versions
@app.route("/generate-versions", methods=["POST"])
def generate_versions():
    data = request.json or {}
    email_type = data.get("email_type", "Job Application")
    tone = data.get("tone", "Professional")
    requirement = data.get("requirement", "")
    context_text = data.get("context_text", "")
    profile = data.get("profile", {})

    if not requirement:
        return jsonify({"error": "Requirement is required"}), 400

    profile_details = build_profile_str(profile)
    user_name = profile.get("name", "[Your Name]")

    prompt = f"""
You are an expert AI email copywriter. Your task is to generate three distinct versions of the requested email based on the user's requirement.

Email Details:
- Email Type: {email_type}
- Original Target Tone: {tone}
- Requirement: {requirement}
"""

    if context_text:
        prompt += f"\n- Webpage Context: \n\"\"\"\n{context_text}\n\"\"\"\n"

    if profile_details:
        prompt += f"\n- User Profile Details:\n\"\"\"\n{profile_details}\n\"\"\"\n"

    prompt += f"""
Guidelines for the 3 versions:
1. "short": Focus on extreme brevity. Get straight to the point in 3-5 sentences.
2. "detailed": Provide detailed background context, structure the email nicely, explain key facts thoroughly.
3. "confident": Use strong, active, and persuasive language. Show confidence in skills or proposal.

- Do not make up fake credentials or experiences.
- Ensure each version has an appropriate subject line.
- Each version's body must start with a salutation and end with a signoff containing the user's name: {user_name}.

You must return a JSON response matching this schema:
{{
  "short": {{
    "subject": "Subject for short version",
    "body": "Complete body for short version"
  }},
  "detailed": {{
    "subject": "Subject for detailed version",
    "body": "Complete body for detailed version"
  }},
  "confident": {{
    "subject": "Subject for confident version",
    "body": "Complete body for confident version"
  }}
}}
"""

    try:
        response_json = get_gemini_json_response(prompt)
        return jsonify(response_json)
    except Exception as e:
        print("Error in /generate-versions:", e)
        return jsonify({"error": str(e)}), 500

# 4. Endpoint: POST /parse-resume
@app.route("/parse-resume", methods=["POST"])
def parse_resume():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    
    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400

    try:
        raw_text = extract_text_from_file(file)
        if not raw_text or not raw_text.strip():
            return jsonify({"error": "Failed to extract text from the file or file is empty."}), 400

        prompt = f"""
You are an expert recruiter and CV parser. Your task is to analyze the following raw resume text and extract the candidate's profile details.

Raw Resume Text:
\"\"\"
{raw_text}
\"\"\"

Guidelines:
1. Extract details accurately. Do NOT invent, hallucinate, or make up details. Only extract details that are explicitly present in the resume text.
2. For "skills", list the technical and soft skills as a single comma-separated line (e.g. "React, Node.js, Python, Project Management").
3. For "projects", describe the key projects in 2-3 sentences.
4. For "summary", draft a concise professional resume summary (around 3-4 sentences) based on their background.
5. If some details (like Degree, GitHub, or LinkedIn links) are not found in the resume, leave them as empty strings ("").

You must return a JSON response matching this schema:
{{
  "name": "Candidate's Full Name (or empty string)",
  "degree": "Candidate's Degree/Education (or empty string)",
  "skills": "Comma-separated skills list (or empty string)",
  "projects": "Short description of projects (or empty string)",
  "github": "GitHub profile link (or empty string)",
  "linkedin": "LinkedIn profile link (or empty string)",
  "summary": "Concise professional summary (or empty string)"
}}
"""
        response_json = get_gemini_json_response(prompt)
        return jsonify(response_json)
    except Exception as e:
        print("Error in /parse-resume:", e)
        return jsonify({"error": str(e)}), 500

# 5. Endpoint: POST /recommend-job-fit
@app.route("/recommend-job-fit", methods=["POST"])
def recommend_job_fit():
    data = request.json or {}
    job_title = data.get("job_title", "")
    company = data.get("company", "")
    job_description = data.get("job_description", "")
    profile = data.get("profile", {})

    if not job_description:
        return jsonify({"error": "Job description is required"}), 400

    profile_details = build_profile_str(profile)

    prompt = f"""
You are an expert technical recruiter. Your task is to evaluate how well the candidate's profile matches the specified job description.

Job Details:
- Title: {job_title}
- Company: {company}
- Job Description:
\"\"\"
{job_description}
\"\"\"

Candidate Profile Details:
\"\"\"
{profile_details}
\"\"\"

Evaluation instructions:
1. Calculate a "fit_score" (integer between 0 and 100) representing how well the candidate's skills and experience match the job requirements.
2. Identify "matching_skills" (list of strings) - candidate skills that are requested/relevant in the job description.
3. Identify "missing_skills" (list of strings) - candidate skills that are missing but highly requested in the job description.
4. Write a concise "analysis" (2-3 sentences) evaluating the candidate's fit.
5. Provide 2-3 specific "recommendations" (list of strings) on how the candidate can highlight their experience or what they should add to their resume/pitch.

You must return a JSON response matching this schema:
{{
  "fit_score": 85,
  "matching_skills": ["Python", "Flask", "REST APIs"],
  "missing_skills": ["Docker", "AWS"],
  "analysis": "A brief analysis of candidate fit...",
  "recommendations": [
    "Recommendation 1 on how to stand out",
    "Recommendation 2 on what to emphasize"
  ]
}}
"""

    try:
        response_json = get_gemini_json_response(prompt)
        return jsonify(response_json)
    except Exception as e:
        print("Error in /recommend-job-fit:", e)
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    # Load configuration port or default to 5000
    port = int(os.getenv("PORT", 5000))
    print(f"Starting Flask backend server on http://127.0.0.1:{port}...")
    app.run(host="127.0.0.1", port=port, debug=True)
