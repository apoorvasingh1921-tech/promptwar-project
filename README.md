# Nivaran AI

Nivaran AI is a prototype for PromptWars × DevLinkHub PS-04:
**Grievance Root-Cause Intelligence and Repeat-Complaint Prevention.**

## What it demonstrates
- Hindi/English grievance analysis
- Category and department mapping
- Priority and confidence
- Likely root-cause explanation
- Preventive intervention recommendations
- Repeat-risk / pattern dashboard
- Privacy and human-review guardrails

## Run locally
```bash
npm install
npm start
```
Open http://localhost:3000

## Optional Gemini mode
Set `GEMINI_API_KEY` as a server environment variable. The app will use Gemini for generative analysis and fall back to local prototype intelligence if the API is unavailable.

## Deployment
Deploy this Node/Express app on any Node-compatible host. Set `GEMINI_API_KEY` in the host's environment variables. Do not commit `.env` or API keys.

## Important
The dashboard uses synthetic prototype data only. It is not connected to CM Helpline 181 or any government/personal grievance records.
