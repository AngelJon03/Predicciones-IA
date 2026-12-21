// Ejecutar después de tsc. El borrado nativo conserva selectores y enlaces para el APK.
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
for(const nombre of ['app','partidos']){
  const src=readFileSync(new URL('./src/'+nombre+'.ts',import.meta.url),'utf8');
  const js=stripTypeScriptTypes(src).replace(/[ \t]+$/gm,'');
  writeFileSync(new URL('../dist/'+nombre+'.js',import.meta.url),js);
}
