// Run after tsc. Each locale launches an isolated server and Chromium context.
import {spawnSync} from "node:child_process";
import {languages} from "../dist/app/content.js";
for(const locale of languages){
  const {status,error}=spawnSync(process.execPath,["tools/capture.mjs","--locale="+locale,...process.argv.slice(2)],{stdio:"inherit"});
  if(error) throw error;
  if(status!==0) process.exit(status??1);
}
