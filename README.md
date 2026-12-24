# Complejo Cabañas Los Armentinos — Web y Sistema de Reservas

Web pública para clientes + Panel privado de gestión de reservas sincronizado en tiempo real usando **Netlify + Netlify Blobs** (100% gratis, sin Firebase ni tarjetas).

## Qué incluye
- **Web Pública:** Detalle completo de Cabaña Tacuarita (hasta 4 personas) y Cabaña Gaviota (hasta 7 personas), comodidades, precios editables, calendario de disponibilidad en vivo, regla de estadía mínima (lunes a viernes mínimo 3 noches / 4 días; sábado y domingo flexible) y consulta directa por WhatsApp.
- **Panel de Dueños (PIN por defecto: `1234`):** Calendario interactivo por cabaña y estado, carga y edición de reservas con alertas de capacidad y superposición, listado con buscador, botón de WhatsApp y exportación a Excel (CSV), métricas de facturación y ranking de responsables, y configuración de precios/PIN sin tocar código.

## Cómo subirlo a Netlify (en 3 minutos)
> **Importante:** Para que la base de datos (Netlify Blobs) funcione, hay que desplegarlo conectando **GitHub con Netlify** (no con Drag & Drop).

1. **Subir a GitHub:**
   - Creá un repositorio nuevo en GitHub (ej. `cabanas-los-armentinos`, puede ser **Privado**).
   - Subí todos los archivos de esta carpeta (incluyendo `index.html`, `package.json`, `netlify.toml`, la carpeta `netlify/` y la carpeta `img/`).
2. **Conectar con Netlify:**
   - Entrá a [app.netlify.com](https://app.netlify.com) e iniciá sesión con GitHub.
   - Tocá **Add new site** -> **Import an existing project** -> **GitHub**.
   - Elegí el repositorio `cabanas-los-armentinos`.
   - Dejá la configuración por defecto y tocá **Deploy site**.
3. **¡Listo!**
   - En ~1 minuto Netlify te da tu link (ej. `https://cabanas-los-armentinos.netlify.app`). Podés cambiar el nombre del subdominio en *Site configuration -> Change site name*.
   - Para entrar al panel de dueños, tocá **Acceso Dueños** al pie de la página (o agregá `#admin` al final del link). PIN inicial: **`1234`** (podés cambiarlo desde la pestaña *Configuración*).
