import {readdir, readFile} from "node:fs/promises";
export const frames={};
for(const file of (await readdir("tools",{recursive:true})).filter(name=>name.endsWith(".json"))){
  const {frames:captures,build,browser}=JSON.parse(await readFile("tools/"+file,"utf8"));
  const locale=file.includes("/")?file.split("/")[0]:"en";
  for(const [name,frame] of Object.entries(captures)){
    const id=locale==="en"?name:locale+"/"+name;
    if(frames[id]||frame.locale && frame.locale!==locale) throw Error("Unexpected capture "+id);
    frames[id]={...frame,locale,build,browser,source:file};
  }
}
