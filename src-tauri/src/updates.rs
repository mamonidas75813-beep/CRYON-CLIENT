// The webview cannot supply the release URL, key, installer path or installer bytes.
use super::{stop, Arc, Child, Mutex, Write, Duration};
use serde_json::{json,Value};
use tauri_plugin_updater::{Update,UpdaterExt};
use std::sync::mpsc::{sync_channel,SyncSender};

type Host = Arc<Mutex<Option<Child>>>;
pub fn notify(host: &Host, event: Value) {
    if let Ok(mut guard) = host.lock() {
        if let Some(input) = guard.as_mut().and_then(|child|child.stdin.as_mut()) {
            let _ = writeln!(input, "{}", event);
        }
    }
}

async fn fetch(app: &tauri::AppHandle, host: &Host)
    -> Result<Option<(Update,Vec<u8>)>,String> {
    let backend = host.clone();
    let handle = app.clone();
    let updater = app.updater_builder()
        .timeout(Duration::from_secs(300))
        .on_before_exit(move || { stop(&backend); handle.cleanup_before_exit(); })
        .build().map_err(|e| e.to_string())?;
    let Some(update) = updater.check().await.map_err(|e|e.to_string())? else {
        return Ok(None);
    };
    let repo = option_env!("CRYON_RELEASE_REPO").unwrap_or("");
    let version = &update.version;
    let expected = format!("https://github.com/{repo}/releases/download/v{version}/CRYON-CLIENT-Setup-{version}.exe");
    if version.split('.').count()!=3 || !version.bytes().all(|b|b.is_ascii_digit()||b==b'.')
        || update.download_url.as_str()!=expected {
        return Err("Unexpected release version or installer URL".into());
    }
    notify(host,json!({"type":"available","version":version}));
    let mut loaded=0u64;
    let mut previous=0;
    // The plugin verifies the signed bytes before returning them.
    let bytes = update.download(|chunk,total|{
        loaded+=chunk as u64;
        if let Some(size)=total.filter(|n|*n>0) {
            let pct=(loaded.saturating_mul(100)/size).min(99);
            if pct>previous {
                previous=pct;
                notify(host,json!({"type":"progress","percent":pct}));
            }
        }
    },||{}).await.map_err(|e|e.to_string())?;
    Ok(Some((update,bytes)))
}

pub fn start(app:tauri::AppHandle, host:Host) -> SyncSender<String> {
    let (tx,rx)=sync_channel::<String>(2);
    std::thread::spawn(move || {
        let mut ready:Option<(Update,Vec<u8>)>=None;
        for action in rx {
            match action.as_str() {
                "check" if ready.is_none() => {
                    match tauri::async_runtime::block_on(fetch(&app,&host)) {
                        Ok(Some((update,bytes)))=>{
                            let version=update.version.clone();
                            ready=Some((update,bytes));
                            notify(&host,json!({"type":"ready","version":version}));
                        }
                        Ok(None)=>notify(&host,json!({"type":"current"})),
                        Err(error)=>notify(&host,json!({"type":"failed","message":error})),
                    }
                }
                "install" => {
                    if let Some((update,bytes))=ready.take() {
                        if let Err(error)=update.install(bytes) {
                            notify(&host,json!({"type":"failed","message":error.to_string()}));
                        }
                    } else {
                        notify(&host,json!({"type":"failed","message":"No verified update in memory"}));
                    }
                }
                _=>{}
            }
        }
    });
    tx
}
