import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';

const ui = String.raw`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$f=New-Object System.Windows.Forms.Form
$f.Text='CRYON CLIENT | Uninstaller'
$f.StartPosition='CenterScreen'
$f.ClientSize=[Drawing.Size]::new(540,315)
$f.FormBorderStyle='FixedDialog'
$f.MaximizeBox=$false
$f.TopMost=$true
$f.BackColor=[Drawing.Color]::FromArgb(19,21,24)
$f.ForeColor=[Drawing.Color]::White
$f.Font=[Drawing.Font]::new('Segoe UI',10)
if(Test-Path -LiteralPath $env:CRYON_ICON){$f.Icon=[Drawing.Icon]::new($env:CRYON_ICON)}
function Add-TextLine($text,$y,$height,$size){
 $l=New-Object System.Windows.Forms.Label
 $l.Text=$text
 $l.Font=[Drawing.Font]::new('Segoe UI',$size)
 $l.SetBounds(28,$y,486,$height)
 $f.Controls.Add($l)
}
Add-TextLine 'Uninstall CRYON CLIENT' 22 47 20
Add-TextLine 'Remove the launcher from this PC. Your profiles will be kept unless you select the option below.' 80 55 10
$c=New-Object System.Windows.Forms.CheckBox
$c.Text="Delete all $env:CRYON_COUNT verified Cryon profile folders"
$c.SetBounds(28,136,480,30)
$f.Controls.Add($c)
Add-TextLine 'This permanently deletes their Minecraft versions, mods, worlds, screenshots and settings. Back up saves first.' 174 60 10
foreach($name in @('Cancel','Uninstall')){
 $b=New-Object System.Windows.Forms.Button
 $b.Text=$name
 $b.FlatStyle='Flat'
 $b.ForeColor=[Drawing.Color]::White
 if($name -eq 'Cancel'){$b.SetBounds(246,251,118,40);$b.DialogResult='Cancel';$f.CancelButton=$b}
 else{$b.SetBounds(379,251,130,40);$b.DialogResult='OK';$b.BackColor=[Drawing.Color]::FromArgb(151,47,57)}
 $f.Controls.Add($b)
}
if($f.ShowDialog() -eq 'OK'){if($c.Checked){'clear'}else{'keep'}}else{'cancel'}
`;
export async function uninstallDialog(app,count) {
  if(process.platform!=='win32')throw Error('Requires an installed Windows build.');
  const dir=path.dirname(process.execPath);
  const tauri=path.basename(dir).toLowerCase()==='resources' && path.basename(process.execPath).toLowerCase()==='node.exe';
  if(!tauri && !app.isPackaged)throw Error('No installed launcher found.');
  const exe=tauri?path.join(dir,'..','uninstall.exe'):path.join(dir,'Uninstall CRYON CLIENT.exe');
  if(!await fs.lstat(exe).then(s=>s.isFile(),()=>false))throw Error('Installer not found. Profiles were kept. Use the installed Setup edition.');
  const ps=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const {stdout}=await promisify(execFile)(ps,['-NoProfile','-STA','-EncodedCommand',Buffer.from(ui,'utf16le').toString('base64')],{
    windowsHide:true,env:{...process.env,CRYON_COUNT:String(count),CRYON_ICON:path.join(app.getAppPath(),'assets','icon.ico')}
  });
  const action=stdout.trim();
  if(!['clear','keep'].includes(action))return null;
  return {action,async start(){
    const child=spawn(exe,[],{cwd:os.tmpdir(),detached:true,stdio:'ignore'});
    await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});
    child.unref();
    if(tauri)app.closeDesktop();else app.quit();
  }};
}
