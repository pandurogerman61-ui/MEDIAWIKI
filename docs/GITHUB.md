# Código en GitHub

El repositorio conserva el código y su historial. El destino indicado por el propietario es [pandurogerman61-ui/MEDIAWIKI](https://github.com/pandurogerman61-ui/MEDIAWIKI). GitHub Free permite repositorios públicos y privados. No hace falta un correo institucional para esta opción. No se necesita activar facturación, Actions ni Codespaces para subir el código.

GitHub Pages no ejecuta PHP. Subir el repositorio no publica una instalación funcional de MediaWiki: MariaDB, el antivirus y la IA local siguen necesitando el equipo o un servidor. El despliegue se explica en [DESPLIEGUE.md](DESPLIEGUE.md).

## Crear el repositorio

1. Inicia sesión en tu cuenta de GitHub y abre [crear repositorio privado](https://github.com/new?name=guiawiki-amazonia&visibility=private).
2. Comprueba el propietario, el nombre y la visibilidad **Private**.
3. Deja desmarcadas las opciones para añadir README, `.gitignore` y licencia: el proyecto ya los incluye.
4. Pulsa **Create repository** y copia la URL HTTPS que termina en `.git`.

Si estás trabajando con Codex, conecta GitHub y proporciona la URL del repositorio. No compartas contraseñas, tokens ni códigos de verificación en la conversación. Inicia sesión sólo mediante el navegador o el gestor de credenciales de Git.

## Subir desde PowerShell

Abre PowerShell en la carpeta del proyecto. Con un repositorio local ya preparado y su primer commit creado, ejecuta:

```powershell
git remote add origin https://github.com/pandurogerman61-ui/MEDIAWIKI.git
git push -u origin main
```

`remote add` se usa sólo si todavía no hay un remoto llamado `origin`; se puede comprobar con `git remote -v`. Si Git solicita autenticación, utiliza el inicio de sesión que abra el gestor de credenciales. La contraseña de la cuenta no se pega en el comando.

## Qué se comparte

Se incluyen la extensión GuiaWiki, el backend, los instaladores, la configuración de ejemplo, los datos ficticios iniciales, las pruebas y la documentación.

`.gitignore` excluye `.env`, `.runtime`, respaldos, dependencias descargadas, modelos y archivos de credenciales. Los artículos creados en la instalación, las cuentas, los documentos privados y las contraseñas permanecen en el equipo; este repositorio no sustituye a una copia de seguridad de la wiki. [backup.py](../scripts/backup.py) permite respaldar la instalación por separado.

## Abrir una copia en otro Windows

Con Git y Python 3.11.8 o posterior instalados:

```powershell
git clone https://github.com/pandurogerman61-ui/MEDIAWIKI.git
cd MEDIAWIKI
python main.py setup
```

Después abre `main.py` en tu editor y pulsa **Run** para iniciar la aplicación y abrir el navegador; también sirve `accesos/Iniciar.cmd`. Es una instalación nueva con datos ficticios; no descarga los datos privados del equipo original. Consulta los requisitos y pasos completos en [README.md](../README.md) e [IA_LOCAL.md](IA_LOCAL.md).

Fuentes oficiales consultadas el 7 de diciembre de 2026: [planes de GitHub](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), [crear un repositorio](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository) y [límites de GitHub Pages para lenguajes del servidor](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).
