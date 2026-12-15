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
 IfFileExists "$INSTDIR\CanchaLab.exe" 0 antiguo
 StrCpy $0 100
 nativo:
  ClearErrors
  FileOpen $1 "$INSTDIR\CanchaLab.exe" a
  IfErrors esperar
  FileClose $1
  Goto listo
 esperar:
  Sleep 150
  IntOp $0 $0 - 1
  IntCmp $0 0 preguntar preguntar nativo
 antiguo:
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
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Cierra Cancha Lab y pulsa Reintentar." /SD IDCANCEL IDRETRY inicio
  Abort
 listo:
FunctionEnd
Section
 SetOutPath "$INSTDIR"
 File /r "@STAGE@/*"
 File "@ROOT@/windows/CanchaLab.ico"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "DisplayName" "Cancha Lab"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "DisplayVersion" "@VERSION@"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
 CreateShortcut "$DESKTOP\Cancha Lab.lnk" "$INSTDIR\CanchaLab.exe"
 CreateShortcut "$SMPROGRAMS\Cancha Lab.lnk" "$INSTDIR\CanchaLab.exe"
 Delete "$SMPROGRAMS\Cerrar Cancha Lab.lnk"
 IfSilent +2
 ExecShell "open" "$SMPROGRAMS\Cancha Lab.lnk"
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\Cerrar Cancha Lab.lnk"
 Delete "$DESKTOP\Cancha Lab.lnk"
 Delete "$SMPROGRAMS\Cancha Lab.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab"
 Delete "$INSTDIR\CanchaLab.exe"
 RMDir /r "$INSTDIR\_internal"
 Delete "$INSTDIR\CanchaLab.ico"
 RMDir /r "$INSTDIR\dist"
 Delete "$INSTDIR\Desinstalar.exe"
 RMDir "$INSTDIR"
SectionEnd
