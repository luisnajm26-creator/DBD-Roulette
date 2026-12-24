@echo off
rem Crea DBD-Ruleta.exe en la carpeta de la ruleta.
set "LIBS=%~dp0..\webview2"
if not exist "%LIBS%\Microsoft.Web.WebView2.WinForms.dll" (
  echo Faltan en la carpeta webview2 las bibliotecas del paquete NuGet Microsoft.Web.WebView2:
  echo   lib\net462: Microsoft.Web.WebView2.Core.dll y Microsoft.Web.WebView2.WinForms.dll
  echo   runtimes\win-x64\native: WebView2Loader.dll
  exit /b 1
)
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /utf8output /target:winexe /platform:x64 /codepage:65001 /r:"%LIBS%\Microsoft.Web.WebView2.Core.dll" /r:"%LIBS%\Microsoft.Web.WebView2.WinForms.dll" /out:"%~dp0..\DBD-Ruleta.exe" "%~dp0overlay.cs"
