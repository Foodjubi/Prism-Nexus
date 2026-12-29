import {mkdir,copyFile} from "node:fs/promises";
for(const f of ["engine/types.ts","engine/gravity.ts","v4/config.ts","v4/engine.ts","v42/config.ts","v42/plinko.ts","v43/games.ts"]){const target="backend/supabase/functions/_shared/"+f;await mkdir(target.slice(0,target.lastIndexOf("/")),{recursive:true});await copyFile("src/"+f,target);}
