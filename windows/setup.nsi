Target amd64-unicode
RequestExecutionLevel user
Name "Cancha Lab"
OutFile "CanchaLab-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\CanchaLab"
SetCompressor zlib
!include "MUI2.nsh"
!define MUI_ICON "@ROOT@/windows/CanchaLab.ico"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
Function .onInit
 ; Esperar la salida del lanzador antes de sustituir el Python integrado.
 inicio:
 IfFileExists "$INSTDIR\python.exe" 0 listo
 StrCpy $0 100
 comprobar:
  ClearErrors
  FileOpen $1 "$INSTDIR\python.exe" a
  IfErrors ocupado
  FileClose $1
  IfFileExists "$INSTDIR\pythonw.exe" 0 listo
  FileOpen $1 "$INSTDIR\pythonw.exe" a
  IfErrors ocupado
  FileClose $1
  Goto listo
 ocupado:
  Sleep 150
  IntOp $0 $0 - 1
  IntCmp $0 0 preguntar preguntar comprobar
 preguntar:
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Usa Menú > Cerrar Cancha Lab o cierra la consola de la versión anterior y pulsa Reintentar." /SD IDCANCEL IDRETRY inicio
  Abort
 listo:
FunctionEnd
Section
 SetOutPath "$INSTDIR"
 File "@STAGE@/*"
 File "@ROOT@/windows/CanchaLab.ico"
 SetOutPath "$INSTDIR\dist"
 File /r "@ROOT@/dist/*"
 SetOutPath "$INSTDIR"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "DisplayName" "Cancha Lab"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "DisplayVersion" "@VERSION@"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
 CreateShortcut "$DESKTOP\Cancha Lab.lnk" "$INSTDIR\pythonw.exe" '"$INSTDIR\app.py" --abrir --instalado' "$INSTDIR\CanchaLab.ico" 0 SW_SHOWNORMAL
 CreateShortcut "$SMPROGRAMS\Cancha Lab.lnk" "$INSTDIR\pythonw.exe" '"$INSTDIR\app.py" --abrir --instalado' "$INSTDIR\CanchaLab.ico" 0 SW_SHOWNORMAL
 CreateShortcut "$SMPROGRAMS\Cerrar Cancha Lab.lnk" "$INSTDIR\pythonw.exe" '"$INSTDIR\app.py" --cerrar' "$INSTDIR\CanchaLab.ico"
 IfSilent +2
 ExecShell "open" "$SMPROGRAMS\Cancha Lab.lnk"
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\Cerrar Cancha Lab.lnk"
 Delete "$DESKTOP\Cancha Lab.lnk"
 Delete "$SMPROGRAMS\Cancha Lab.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab"
 @CLEAN@
 Delete "$INSTDIR\CanchaLab.ico"
 RMDir /r "$INSTDIR\dist"
 Delete "$INSTDIR\Desinstalar.exe"
 RMDir "$INSTDIR"
SectionEnd
