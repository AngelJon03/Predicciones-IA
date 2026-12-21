"""Genera el proyecto de plataforma en build sin modificar los clientes publicados."""
import os, platform, shutil, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
base=root/'app-flutter'
out=base/'build'/'cancha_lite'
win=platform.system()=='Windows'
target='windows' if win else 'android'
def run(cmd,*args,wd=out):
    subprocess.run([shutil.which(cmd) or cmd,*map(str,args)],cwd=wd,check=True)
if not out.exists():
    run('flutter','create','--no-pub','--empty','--platforms='+target,'--org=com.angeljon03',out,wd=root)
shutil.copy(base/'lib/main.dart',out/'lib/main.dart')
(out/'assets').mkdir(exist_ok=True)
run('node','app-flutter/catalogo.mjs',out/'assets/catalogo.json',wd=root)
(out/'pubspec.yaml').write_text("""name: cancha_lite
environment:
  sdk: '>=3.9.0 <4.0.0'
dependencies:
  flutter:
    sdk: flutter
flutter:
  uses-material-design: true
  assets:
    - assets/catalogo.json
""")
run('flutter','pub','get')
run('flutter','analyze','lib','--no-fatal-infos')
flags=['--crate-type=cdylib','--edition=2021','-O',root/'core-rust/lib.rs']
if win:
    run('flutter','build','windows','--release')
    folder=out/'build/windows/x64/runner/Release'
    run('rustc',*flags,'-o',folder/'cancha.dll')
    shutil.make_archive(str(base/'CanchaLite-Windows'),'zip',folder)
else:
    ndk=Path(os.environ['ANDROID_NDK_HOME'])/'toolchains/llvm/prebuilt/linux-x86_64/bin'
    dest=out/'android/app/src/main/jniLibs/arm64-v8a'
    dest.mkdir(parents=True,exist_ok=True)
    run('rustup','target','add','aarch64-linux-android')
    run('rustc',*flags,'--target=aarch64-linux-android','-C','linker='+str(ndk/'aarch64-linux-android24-clang'),'-o',dest/'libcancha.so')
    run('flutter','build','apk','--release','--target-platform','android-arm64')
    shutil.copy(out/'build/app/outputs/flutter-apk/app-release.apk',base/'CanchaLite-pruebas.apk')
