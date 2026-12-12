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
Section
 SetOutPath "$INSTDIR"
 File "@STAGE@/*"
 File "@ROOT@/windows/CanchaLab.ico"
 SetOutPath "$INSTDIR\dist"
 File /r "@ROOT@/dist/*"
 SetOutPath "$INSTDIR"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "DisplayName" "Cancha Lab"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
 CreateShortcut "$DESKTOP\Cancha Lab.lnk" "$INSTDIR\python.exe" '"$INSTDIR\app.py" --abrir' "$INSTDIR\CanchaLab.ico" 0 SW_SHOWMINIMIZED
 CreateShortcut "$SMPROGRAMS\Cancha Lab.lnk" "$INSTDIR\python.exe" '"$INSTDIR\app.py" --abrir' "$INSTDIR\CanchaLab.ico" 0 SW_SHOWMINIMIZED
 IfSilent +2
 ExecShell "open" "$SMPROGRAMS\Cancha Lab.lnk"
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\Cancha Lab.lnk"
 Delete "$SMPROGRAMS\Cancha Lab.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CanchaLab"
 @CLEAN@
 Delete "$INSTDIR\CanchaLab.ico"
 RMDir /r "$INSTDIR\dist"
 Delete "$INSTDIR\Desinstalar.exe"
 RMDir "$INSTDIR"
SectionEnd
