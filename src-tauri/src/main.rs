#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{io::{BufRead, BufReader, Write}, process::{Child, Command, Stdio}, sync::{Arc, Mutex}, thread, time::{Duration, Instant}};
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder, RunEvent};
use serde_json::Value;
#[cfg(windows)] use std::os::windows::process::CommandExt;

mod updates;

fn stop(child: &Arc<Mutex<Option<Child>>>) {
    if let Ok(mut guard)=child.lock() {
        if let Some(mut process)=guard.take() {
            if let Some(mut stdin)=process.stdin.take(){let _=stdin.write_all(b"quit\n");}
            let until=Instant::now()+Duration::from_secs(15);
            loop {
                if process.try_wait().ok().flatten().is_some(){break;}
                if Instant::now()>=until{let _=process.kill();let _=process.wait();break;}
                thread::sleep(Duration::from_millis(100));
            }
        }
    }
}
fn main() {
    let child=Arc::new(Mutex::new(None::<Child>));
    let setup_child=child.clone();
    let app=tauri::Builder::default()
    .plugin(tauri_plugin_single_instance::init(|app, _, _| {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.show();
            let _ = w.unminimize();
            let _ = w.set_focus();
        }
    })).setup(move |app| {
        let signed_feed=option_env!("CRYON_RELEASE_REPO").is_some();
        if signed_feed {
            app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
        }
        let resources=app.path().resource_dir()?.join("resources");
        let executable=resources.join("node.exe");
        let backend=resources.join("backend");
        let mut random=[0u8;32];
        getrandom::fill(&mut random).map_err(|e|std::io::Error::other(e.to_string()))?;
        let token=random.iter().map(|b|format!("{:02x}",b)).collect::<Vec<_>>().join("");
        // Accept a loopback origin only after this child reports its bound port and token.
        let trusted=Arc::new(Mutex::new(None::<String>));
        let allowed=trusted.clone();
        let window=WebviewWindowBuilder::new(app,"main",WebviewUrl::App("index.html".into()))
            .title("CRYON CLIENT").inner_size(1440.0,900.0).min_inner_size(1100.0,700.0)
            .on_navigation(move |url| allowed.lock().ok().is_some_and(|guard|
                guard.as_ref().is_some_and(|prefix|url.as_str().starts_with(prefix.as_str()))) || url.scheme()=="tauri" || (url.scheme()=="http" && url.host_str()==Some("tauri.localhost")))
            .on_new_window(|_,_|tauri::webview::NewWindowResponse::Deny)
            .build()?;
        let mut command=Command::new(executable);
        command.env("CRYON_UPDATE_BRIDGE", if signed_feed {"1"} else {"0"});
        command.arg(backend.join("src/main.js")).current_dir(&backend)
            .env("CRYON_TAURI_PORT","43827").env("CRYON_TAURI_TOKEN",&token)
            .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        #[cfg(windows)] command.creation_flags(0x08000000);
        let mut process=match command.spawn(){
            Ok(process)=>process,
            Err(error)=>{
                let code=error.raw_os_error().unwrap_or(0);
                let _=window.eval(&format!("document.body.textContent='CRYON CLIENT could not open node.exe (Windows error {code}). Repair the installation.'"));
                return Ok(());
            }
        };
        let stdout=process.stdout.take().ok_or_else(||std::io::Error::other("Backend output unavailable"))?;
        *setup_child.lock().map_err(|_|std::io::Error::other("Backend lock unavailable"))?=Some(process);

        let update_tx=signed_feed.then(||updates::start(app.handle().clone(),setup_child.clone()));
        let focus_host=setup_child.clone();
        window.on_window_event(move |event| {
            if let tauri::WindowEvent::Focused(focused)=event {
                updates::notify(&focus_host,serde_json::json!({"type":"focus","focused":focused}));
            }
        });
        thread::spawn(move || {
            let start=Instant::now();
            let mut ready=false;
            let mut reason=String::from("Backend stopped before startup. Check installation.");

            for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                if let Some(json)=line.strip_prefix("CRYON_CONTROL ") {
                    if let Ok(msg)=serde_json::from_str::<Value>(json) {
                        if msg["type"]=="ready" && !ready {
                            let Some(port)=msg["port"].as_u64().filter(|p|(1024..=65535).contains(p)) else {continue};
                            let prefix=format!("http://127.0.0.1:{port}/{token}/");
                            let expected=format!("{prefix}src/renderer/index.html");
                            if msg["url"].as_str()!=Some(expected.as_str()){continue;}
                            if let Ok(url)=expected.parse(){
                                if let Ok(mut guard)=trusted.lock(){*guard=Some(prefix);}

                                thread::sleep(Duration::from_millis(950).saturating_sub(start.elapsed()));
                                let _=window.eval("document.body.classList.add('done')");
                                thread::sleep(Duration::from_millis(180));
                                ready=window.navigate(url).is_ok();
                            }
                        } else if msg["type"]=="startup-error" {
                            reason=format!("Startup failed ({}). See %APPDATA%/Cryon-Tauri-Preview/startup.log",msg["code"].as_str().unwrap_or("unknown"));
                        } else if msg["type"]=="updater" && ready {
                            if let (Some(tx),Some(action))=(&update_tx,msg["action"].as_str()) {
                                if matches!(action,"check"|"install"){let _=tx.try_send(action.to_owned());}
                            }
                        } else if msg["type"]=="window" && ready {
                            match msg["action"].as_str(){Some("exit")=>{window.app_handle().exit(0);},Some("show")=>{let _=window.show();},Some("hide")=>{let _=window.hide();},Some("focus")=>{let _=window.set_focus();},_=>{}}
                        }
                    }
                }
            }
            if !ready {let _=window.eval(&format!("document.body.textContent={}",serde_json::json!(reason)));}
            else { let _=window.eval("document.body.textContent='Cryon backend stopped. Restart CRYON CLIENT.'"); }
        });
        Ok(())
    }).build(tauri::generate_context!()).expect("CRYON CLIENT failed to start");
    app.run(move |_,event| { if matches!(event,RunEvent::Exit){stop(&child);} });
}
