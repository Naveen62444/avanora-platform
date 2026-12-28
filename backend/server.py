"""Avanora optional AI backend. Run separately; never deploy API keys to GitHub Pages."""
import os
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
app=FastAPI(title="Avanora AI")
origins=[x.strip() for x in os.getenv("AVANORA_ALLOWED_ORIGINS", "http://localhost:8000").split(",") if x.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_methods=["POST"],allow_headers=["Content-Type"])
class Review(BaseModel):
 provider:str
 resume:str=Field(max_length=20000)
 job_description:str=Field(max_length=20000)
@app.post("/api/review")
async def review(req:Review):
 providers={
 "openai":("OPENAI_API_KEY","https://api.openai.com/v1/chat/completions","gpt-4.1-mini"),
 "openrouter":("OPENROUTER_API_KEY","https://openrouter.ai/api/v1/chat/completions","openai/gpt-4.1-mini"),
 "deepseek":("DEEPSEEK_API_KEY","https://api.deepseek.com/chat/completions","deepseek-chat"),
 "mistral":("MISTRAL_API_KEY","https://api.mistral.ai/v1/chat/completions","mistral-small-latest"),
 "grok":("XAI_API_KEY","https://api.x.ai/v1/chat/completions","grok-3-mini"),
 "groq":("GROQ_API_KEY","https://api.groq.com/openai/v1/chat/completions","llama-3.3-70b-versatile"),
 "together":("TOGETHER_API_KEY","https://api.together.xyz/v1/chat/completions","meta-llama/Llama-3.3-70B-Instruct-Turbo"),
 "fireworks":("FIREWORKS_API_KEY","https://api.fireworks.ai/inference/v1/chat/completions","accounts/fireworks/models/llama-v3p3-70b-instruct"),
 "perplexity":("PERPLEXITY_API_KEY","https://api.perplexity.ai/chat/completions","sonar"),
 "cerebras":("CEREBRAS_API_KEY","https://api.cerebras.ai/v1/chat/completions","llama3.3-70b"),
 "nvidia":("NVIDIA_API_KEY","https://integrate.api.nvidia.com/v1/chat/completions","meta/llama-3.3-70b-instruct"),
 }
 prompt="Review the CV against the job description. Separate evidenced matches, unsupported or missing requirements, ATS readability suggestions and factual rewrite proposals. Never invent qualifications. Do not predict hiring outcomes.\nCV:\n"+req.resume+"\nJOB:\n"+req.job_description
 async with httpx.AsyncClient(timeout=40) as client:
  if req.provider in providers:
   env,url,model=providers[req.provider];key=os.getenv(env)
   if not key:raise HTTPException(503,f"{env} is not configured")
   r=await client.post(url,headers={"Authorization":f"Bearer {key}"},json={"model":os.getenv(req.provider.upper()+"_MODEL",model),"messages":[{"role":"user","content":prompt}]})
   if r.status_code!=200:raise HTTPException(502,"AI provider request failed")
   return {"review":r.json()["choices"][0]["message"]["content"]}
  if req.provider=="anthropic":
   key=os.getenv("ANTHROPIC_API_KEY")
   if not key:raise HTTPException(503,"ANTHROPIC_API_KEY is not configured")
   r=await client.post("https://api.anthropic.com/v1/messages",headers={"x-api-key":key,"anthropic-version":"2023-06-01"},json={"model":os.getenv("ANTHROPIC_MODEL","claude-sonnet-4-5"),"max_tokens":1800,"messages":[{"role":"user","content":prompt}]})
   if r.status_code!=200:raise HTTPException(502,"AI provider request failed")
   return {"review":"\n".join(x.get("text","") for x in r.json().get("content",[]))}
  if req.provider=="gemini":
   key=os.getenv("GEMINI_API_KEY")
   if not key:raise HTTPException(503,"GEMINI_API_KEY is not configured")
   model=os.getenv("GEMINI_MODEL","gemini-2.5-flash")
   r=await client.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",headers={"x-goog-api-key":key},json={"contents":[{"parts":[{"text":prompt}]}]})
   if r.status_code!=200:raise HTTPException(502,"AI provider request failed")
   return {"review":"\n".join(p.get("text","") for c in r.json().get("candidates",[]) for p in c.get("content",{}).get("parts",[]))}
 raise HTTPException(400,"Unsupported provider")
