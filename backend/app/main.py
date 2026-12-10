import os
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

APP_ROOT = Path(__file__).resolve().parents[2]
PISTON_API_URL = os.getenv("PISTON_API_URL", "").rstrip("/")
PISTON_API_TOKEN = os.getenv("PISTON_API_TOKEN", "")
MAX_CODE_LENGTH = 50_000
MAX_STDIN_LENGTH = 10_000

LANGUAGE_ALIASES = {
    "c": ["c"], "cpp": ["cpp", "c++"], "python": ["python", "python3"],
    "java": ["java"], "javascript": ["javascript", "node", "nodejs"],
    "csharp": ["csharp", "c#"], "php": ["php"], "go": ["go"],
    "rust": ["rust"], "sql": ["sqlite", "sql"], "ruby": ["ruby"], "kotlin": ["kotlin"],
}
FILE_NAMES = {
    "c":"main.c","cpp":"main.cpp","python":"main.py","java":"Main.java",
    "javascript":"main.js","csharp":"main.cs","php":"main.php","go":"main.go",
    "rust":"main.rs","sql":"main.sql","ruby":"main.rb","kotlin":"Main.kt",
}

app = FastAPI(title="DevCompiler API",version="0.1.0",description="Backend gateway for the DevCompiler online IDE.")
app.add_middleware(CORSMiddleware,allow_origins=["*"],allow_credentials=False,allow_methods=["GET","POST"],allow_headers=["*"])

class ExecuteRequest(BaseModel):
    language: str = Field(min_length=1,max_length=30)
    code: str = Field(min_length=1,max_length=MAX_CODE_LENGTH)
    stdin: str = Field(default="",max_length=MAX_STDIN_LENGTH)

def auth_headers():
    headers={"Content-Type":"application/json"}
    if PISTON_API_TOKEN:
        headers["Authorization"]="Bearer "+PISTON_API_TOKEN
    return headers

async def get_runtimes(client):
    if not PISTON_API_URL:
        raise HTTPException(status_code=503,detail="Remote language sandbox is not configured. C and C++ run in the browser; configure a private Piston service for other languages.")
    try:
        response=await client.get(PISTON_API_URL+"/runtimes",headers=auth_headers(),timeout=8.0)
        response.raise_for_status()
        return response.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503,detail="Sandbox runtime service is unavailable. Configure PISTON_API_URL to point to your isolated Piston service.") from exc

@app.get("/api/health")
async def health():
    return {"status":"ok","service":"DevCompiler API","sandbox_configured":bool(PISTON_API_URL),"browser_languages":["htmlcss","javascript","c","cpp"]}

@app.get("/api/languages")
async def available_languages():
    async with httpx.AsyncClient() as client:
        runtimes=await get_runtimes(client)
    return {"runtimes":[{"language":item.get("language"),"version":item.get("version"),"aliases":item.get("aliases",[])} for item in runtimes]}

@app.post("/api/execute")
async def execute_code(request: ExecuteRequest):
    language_id=request.language.lower().strip()
    if language_id not in LANGUAGE_ALIASES:
        raise HTTPException(status_code=400,detail="This language is not supported by DevCompiler.")
    async with httpx.AsyncClient() as client:
        runtimes=await get_runtimes(client)
        accepted={item.lower() for item in LANGUAGE_ALIASES[language_id]}
        selected=next((runtime for runtime in runtimes if runtime.get("language","").lower() in accepted or accepted.intersection(alias.lower() for alias in runtime.get("aliases",[]))),None)
        if not selected:
            raise HTTPException(status_code=503,detail=f"{language_id} is not installed on the configured sandbox.")
        payload={
            "language":selected["language"],"version":selected["version"],
            "files":[{"name":FILE_NAMES[language_id],"content":request.code}],
            "stdin":request.stdin,"args":[],"compile_timeout":10000,"run_timeout":3000,
        }
        try:
            response=await client.post(PISTON_API_URL+"/execute",json=payload,headers=auth_headers(),timeout=20.0)
            response.raise_for_status()
            result=response.json()
        except httpx.HTTPStatusError as exc:
            detail="Sandbox rejected the execution request."
            try:
                detail=exc.response.json().get("message",detail)
            except ValueError:
                pass
            raise HTTPException(status_code=502,detail=detail) from exc
        except httpx.HTTPError as exc:
            raise HTTPException(status_code=503,detail="Could not reach the sandbox execution service.") from exc
    compile_result=result.get("compile") or {}
    run_result=result.get("run") or {}
    compile_output=compile_result.get("output","")
    output=run_result.get("stdout","") or run_result.get("output","")
    error=run_result.get("stderr","")
    if compile_result.get("code") not in (None,0):
        output=""
        error=compile_result.get("stderr") or compile_output or "Compilation failed."
    return {
        "language":result.get("language",language_id),"version":result.get("version"),
        "compile_output":compile_output[:12000],"output":output[:12000],"error":error[:12000],
        "exit_code":run_result.get("code"),
        "status":"success" if run_result.get("code")==0 else "error",
    }

frontend_dir=APP_ROOT/"frontend"
if frontend_dir.exists():
    app.mount("/",StaticFiles(directory=str(frontend_dir),html=True),name="frontend")
