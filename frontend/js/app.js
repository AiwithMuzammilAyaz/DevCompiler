(function () {
  "use strict";
  const languages = [
    {id:"htmlcss",name:"HTML / CSS",monaco:"html",extension:"html",icon:"HT",starter:'<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>My first page</title>\n  <style>body{font-family:Arial,sans-serif;padding:40px;background:#f3f4f6}h1{color:#5548c8}</style>\n</head>\n<body>\n  <h1>Hello, DevCompiler!</h1>\n  <p>Edit this HTML and CSS, then press Run Code to preview.</p>\n</body>\n</html>'},
    {id:"cpp",name:"C++",monaco:"cpp",extension:"cpp",icon:"C+",starter:'#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, DevCompiler!" << endl;\n    return 0;\n}'},
    {id:"c",name:"C",monaco:"c",extension:"c",icon:"C",starter:'#include <stdio.h>\n\nint main(void) {\n    printf("Hello, DevCompiler!\\n");\n    return 0;\n}'},
    {id:"python",name:"Python",monaco:"python",extension:"py",icon:"Py",starter:'name = "DevCompiler"\nprint("Hello from", name)'},
    {id:"java",name:"Java",monaco:"java",extension:"java",icon:"Jv",starter:'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, DevCompiler!");\n    }\n}'},
    {id:"javascript",name:"JavaScript",monaco:"javascript",extension:"js",icon:"JS",starter:'const message = "Hello, DevCompiler!";\nconsole.log(message);'},
    {id:"csharp",name:"C#",monaco:"csharp",extension:"cs",icon:"C#",starter:'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, DevCompiler!");\n    }\n}'},
    {id:"php",name:"PHP",monaco:"php",extension:"php",icon:"Ph",starter:'<?php\necho "Hello, DevCompiler!";\n?>'},
    {id:"go",name:"Go",monaco:"go",extension:"go",icon:"Go",starter:'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, DevCompiler!")\n}'},
    {id:"rust",name:"Rust",monaco:"rust",extension:"rs",icon:"Rs",starter:'fn main() {\n    println!("Hello, DevCompiler!");\n}'},
    {id:"sql",name:"SQL",monaco:"sql",extension:"sql",icon:"SQL",starter:'SELECT "Hello, DevCompiler!" AS message;'},
    {id:"ruby",name:"Ruby",monaco:"ruby",extension:"rb",icon:"Rb",starter:'message = "Hello, DevCompiler!"\nputs message'},
    {id:"kotlin",name:"Kotlin",monaco:"kotlin",extension:"kt",icon:"Kt",starter:'fun main() {\n    println("Hello, DevCompiler!")\n}'}
  ];
  const $ = id => document.getElementById(id);
  const state = {language:"cpp",editor:null,busy:false};
  const API_BASE = (window.DEVCOMPILER_API_BASE || "").replace(/\/$/,"");
  const currentLanguage = () => languages.find(item => item.id === state.language) || languages[0];

  function showOutput(value, kind) {
    $("output-placeholder").hidden = true;
    $("output-text").hidden = false;
    $("output-text").textContent = value || "(Program finished with no output.)";
    $("run-status").textContent = kind === "error" ? "Error" : "Finished";
    $("run-status").className = "run-status " + (kind || "success");
  }
  function setBusy(busy) {
    state.busy = busy;
    $("run-button").disabled = busy;
    $("run-button").innerHTML = busy ? "<span>◌</span> Running…" : "<span>▶</span> Run Code";
    if (busy) {
      $("run-status").textContent = "Running";
      $("run-status").className = "run-status running";
    }
  }
  function switchPanel(name) {
    document.querySelectorAll(".console-tab").forEach(tab => tab.classList.toggle("active",tab.dataset.panel===name));
    document.querySelectorAll(".console-panel").forEach(panel => panel.classList.toggle("active",panel.id===name+"-panel"));
  }
  function renderLanguageList() {
    $("language-list").innerHTML = languages.map(lang =>
      '<button class="language-item'+(lang.id===state.language?' selected':'')+'" data-language="'+lang.id+'" type="button"><span class="language-icon">'+lang.icon+'</span>'+lang.name+'</button>'
    ).join("");
    document.querySelectorAll(".language-item").forEach(button => button.addEventListener("click",()=>selectLanguage(button.dataset.language)));
  }
  function selectLanguage(id) {
    const next = languages.find(item=>item.id===id);
    if (!next) return;
    if (state.editor && state.language!==id) {
      const confirmed = state.editor.getValue()===currentLanguage().starter || window.confirm("Switch language? Unsaved editor code will be replaced.");
      if (!confirmed) { $("language-select").value=state.language; return; }
    }
    state.language=id;
    $("language-select").value=id;
    $("file-icon").textContent=next.icon;
    $("file-name").textContent=next.id==="java"?"Main.java":"main."+next.extension;
    $("editor-language").textContent=next.name;
    if (state.editor) {
      state.editor.setValue(next.starter);
      monaco.editor.setModelLanguage(state.editor.getModel(),next.monaco);
    }
    renderLanguageList();
    showOutput("Ready to run "+next.name+" code.","success");
  }
  function updateCursor() {
    if (!state.editor) return;
    const pos=state.editor.getPosition();
    if (pos) $("cursor-position").textContent="Ln "+pos.lineNumber+", Col "+pos.column;
  }
  function initEditor() {
    if (!window.require) {
      $("editor").innerHTML='<div class="editor-loading">The code editor could not load. Check your internet connection and refresh.</div>';
      return;
    }
    window.require.config({paths:{vs:"https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs"}});
    window.require(["vs/editor/editor.main"],function(){
      $("editor").innerHTML="";
      state.editor=monaco.editor.create($("editor"),{
        value:currentLanguage().starter,language:currentLanguage().monaco,theme:"vs-dark",
        automaticLayout:true,fontFamily:"'DM Mono', monospace",fontSize:13,lineHeight:23,
        minimap:{enabled:false},scrollBeyondLastLine:false,roundedSelection:true,
        padding:{top:17,bottom:17},tabSize:4,insertSpaces:true,renderLineHighlight:"gutter",
        overviewRulerBorder:false,scrollbar:{verticalScrollbarSize:8,horizontalScrollbarSize:8}
      });
      state.editor.onDidChangeCursorPosition(updateCursor);
      $("connection-label").textContent="Editor loaded • Ready";
      updateCursor();
    });
  }
  function runJavaScript(code) {
    return new Promise(resolve=>{
      const frame=document.createElement("iframe");
      frame.setAttribute("sandbox","allow-scripts");
      frame.setAttribute("aria-hidden","true");
      frame.style.cssText="position:absolute;width:0;height:0;border:0;visibility:hidden";
      const bridge='<!doctype html><meta charset="utf-8"><script>const send=(type,args)=>parent.postMessage({devcompiler:true,type,args},"*");["log","info","warn","error"].forEach(k=>{console[k]=(...a)=>send(k,a.map(v=>{try{return typeof v==="object"?JSON.stringify(v,null,2):String(v)}catch(e){return String(v)}}).join(" "))});window.onerror=m=>send("error",[m]);window.addEventListener("message",e=>{if(e.data&&e.data.devcompilerRun){try{new Function(e.data.code)();send("done",[])}catch(err){send("error",[err.stack||err.message])}}});<\/script>';
      let output=[];
      let finished=false;
      const cleanup=result=>{
        if(finished)return;
        finished=true;
        window.removeEventListener("message",receive);
        frame.remove();
        resolve(result);
      };
      const receive=event=>{
        if(event.source!==frame.contentWindow||!event.data||!event.data.devcompiler)return;
        if(event.data.type==="done")cleanup({output:output.join("\n")||"(Program finished with no output.)",error:false});
        else {
          output.push("["+event.data.type.toUpperCase()+"] "+event.data.args);
          if(event.data.type==="error")cleanup({output:output.join("\n"),error:true});
        }
      };
      window.addEventListener("message",receive);
      document.body.appendChild(frame);
      frame.srcdoc=bridge;
      frame.onload=()=>frame.contentWindow.postMessage({devcompilerRun:true,code:code},"*");
      setTimeout(()=>cleanup({output:output.join("\n")||"Execution timed out after 5 seconds.",error:true}),5000);
    });
  }
  // Keep one worker alive so the Clang toolchain and prepared C++ runtime
  // stay initialized between runs. This avoids repeating startup work.
  let cppWorker = null;
  let cppRunId = 0;
  function runClangWasm(code,stdin) {
    return new Promise(resolve => {
      let output = "";
      let finished = false;
      let timer = null;
      let phase = "compile";
      const runId = ++cppRunId;
      const finish = (result, stopWorker) => {
        if (finished) return;
        finished = true;
        if (timer) clearTimeout(timer);
        if (stopWorker && cppWorker) {
          cppWorker.terminate();
          cppWorker = null;
        }
        resolve({ output: result.output || "(Program finished with no output.)", error: !!result.error });
      };
      try {
        if (!cppWorker) cppWorker = new Worker("/engine/clang-worker.mjs?v=906ea357", { type: "module" });
      } catch (error) {
        finish({ output: "Could not start the C++ WebAssembly worker: " + error.message, error: true }, true);
        return;
      }
      const worker = cppWorker;
      timer = setTimeout(() => {
        finish({
          output: output + (phase === "run"
            ? "\nProgram stopped after 10 seconds (time limit)."
            : "\nC++ compiler startup or compilation took too long. Check your connection and try again."),
          error: true
        }, true);
      }, 180000);
      worker.onmessage = event => {
        if (runId !== cppRunId || worker !== cppWorker) return;
        const data = event.data || {};
        if (data.type === "status") {
          if (data.status === "loading") $("run-status").textContent = "Loading C++ compiler…";
          if (data.status === "compiling") $("run-status").textContent = "Compiling " + (state.language === "c" ? "C" : "C++") + "…";
          if (data.status === "running") {
            phase = "run";
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => finish({
              output: output + "\nProgram stopped after 10 seconds (time limit).",
              error: true
            }, true), 10000);
            $("run-status").textContent = "Running C++…";
          }
        } else if (data.type === "progress") {
          $("run-status").textContent = "Downloading compiler " + data.percent + "%…";
        } else if (data.type === "output") {
          output += data.text || "";
          $("output-placeholder").hidden = true;
          $("output-text").hidden = false;
          $("output-text").textContent = output;
        } else if (data.type === "done") {
          finish({ output: output, error: data.exitCode !== 0 }, false);
        }
      };
      worker.onerror = event => {
        finish({
          output: output + "\nC++ WebAssembly error: " + (event.message || "Worker failed to load."),
          error: true
        }, true);
      };
      worker.postMessage({ type: "run", language: state.language, code: code, stdin: stdin });
    });
  }
  async function runRemote(language,code) {
    const response=await fetch(API_BASE+"/api/execute",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({language:language,code:code,stdin:$("custom-input").value})
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.detail||data.message||"Compiler service returned HTTP "+response.status);
    const output=[data.compile_output||"",data.output||"",data.error||""].filter(Boolean).join("\n").trim();
    return {output:output||"(Program finished with no output.)",error:data.status==="error"||data.exit_code!==0};
  }
  async function runCode() {
    if(state.busy||!state.editor)return;
    const lang=currentLanguage(),code=state.editor.getValue();
    if(!code.trim()){showOutput("Write some code before running.","error");return;}
    setBusy(true);switchPanel("output");
    try {
      if(lang.id==="htmlcss") {
        $("preview-frame").srcdoc=code;
        switchPanel("preview");
        showOutput("HTML/CSS preview updated in the sandboxed frame.","success");
      } else {
        const result=lang.id==="javascript"?await runJavaScript(code):(lang.id==="cpp"||lang.id==="c")?await runClangWasm(code,$("custom-input").value):await runRemote(lang.id,code);
        showOutput(result.output,result.error?"error":"success");
      }
    } catch(error) {
      showOutput("Compiler connection unavailable.\n\n"+error.message+"\n\nJavaScript runs in your browser. Other languages require the DevCompiler backend and a configured sandbox execution service.","error");
    } finally {setBusy(false);}
  }
  function resetCode() {
    if(!state.editor)return;
    if(state.editor.getValue()!==currentLanguage().starter&&!window.confirm("Restore the starter code?"))return;
    state.editor.setValue(currentLanguage().starter);
    showOutput("Starter code restored.","success");
  }
  document.querySelectorAll(".console-tab").forEach(tab=>tab.addEventListener("click",()=>switchPanel(tab.dataset.panel)));
  $("language-select").addEventListener("change",event=>selectLanguage(event.target.value));
  $("run-button").addEventListener("click",runCode);
  $("reset-button").addEventListener("click",resetCode);
  $("clear-output").addEventListener("click",()=>{
    $("output-text").hidden=true;$("output-placeholder").hidden=false;
    $("run-status").textContent="Ready";$("run-status").className="run-status";
  });
  $("theme-button").addEventListener("click",()=>{
    document.body.classList.toggle("light");
    if(state.editor)monaco.editor.setTheme(document.body.classList.contains("light")?"vs":"vs-dark");
  });
  $("examples-button").addEventListener("click",()=>{
    if(!state.editor)return;
    const examples={
      cpp:'#include <iostream>\nusing namespace std;\nint main() {\n    int a=12,b=8;\n    cout << "Sum: " << a+b << endl;\n    return 0;\n}',
      python:'numbers = [4, 8, 15, 16, 23, 42]\nprint("Numbers:", numbers)\nprint("Total:", sum(numbers))',
      javascript:'const languages = ["C++", "Python", "JavaScript"];\nlanguages.forEach((language,index)=>console.log((index+1)+". "+language));'
    };
    if(examples[state.language])state.editor.setValue(examples[state.language]);
    else window.alert("A starter example is not available for this language yet.");
  });
  $("language-count").textContent=String(languages.length);
  renderLanguageList();
  initEditor();
})();