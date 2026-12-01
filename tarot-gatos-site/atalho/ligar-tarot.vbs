' Liga o site do Tarot dos Gatos sem deixar janela aberta e abre o navegador.
' Se a porta 5178 ja responde, so abre o navegador.
Option Explicit

Const URL_SITE = "http://localhost:5178/"
Const URL_TESTE = "http://127.0.0.1:5178/"

Dim fso, sh, pastaSite, node, i
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

' A pasta do site e a pasta acima desta (atalho\..), qualquer que seja o diretorio atual.
pastaSite = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))

If Not SiteNoAr() Then
  node = sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
  If Not fso.FileExists(node) Then node = "node"
  sh.CurrentDirectory = pastaSite
  ' 0 = oculto, False = nao espera terminar
  sh.Run """" & node & """ """ & pastaSite & "\server.mjs""", 0, False

  For i = 1 To 40   ' ate ~10 segundos
    WScript.Sleep 250
    If SiteNoAr() Then Exit For
  Next
  If Not SiteNoAr() Then
    MsgBox "Nao consegui ligar o Tarot dos Gatos." & vbCrLf & _
      "Confira se o Node esta instalado (https://nodejs.org).", vbExclamation, "Tarot dos Gatos"
    WScript.Quit 1
  End If
End If

sh.Run URL_SITE

Function SiteNoAr()
  Dim http
  SiteNoAr = False
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 1000, 1000, 1000, 1000
  http.open "GET", URL_TESTE, False
  http.send
  If Err.Number = 0 Then
    If http.status = 200 Then SiteNoAr = True
  End If
  On Error GoTo 0
End Function
