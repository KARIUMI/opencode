# OpenCode (Acode Plugin)

Plugin **100% Acode** (`com.kariumi.opco`, licencia MIT) que instala, gestiona e incrusta la interfaz web de **OpenCode** dentro de Acode en Android usando la terminal Alpine integrada.

## Qué hace esta versión (v1.1.0)
- **Solo Acode (Alpine):** sin dependencias de Termux ni AXS.
- **Instalación robusta:** prepara dependencias `musl`, intenta el instalador oficial standalone (`opencode.ai/v2/install`), tiene fallback a `npm install -g @opencode/cli` y verifica `opencode --version`.
- **Sockets PTY cortos:** usa `/tmp/oc_pty_<port>` y `/tmp/oc_st_<port>` para evitar el límite de 108 bytes de `AF_UNIX` en Android.
- **Auto-auth y pantalla completa:** genera contraseña criptográfica por instalación y abre la UI sin login manual.
- **Diagnóstico rápido:** botón **Copy Logs** en el menú y en errores.
- **Listo para `imiuk-core`:** ajuste opcional `Imiuk Core URL` para conectar con tu core privado.
