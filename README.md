# Comunidad Kiryus

Web de la comunidad en Argentina y Colombia con el legado histórico de España, recursos, blog y un panel privado. Construida con React, Next.js App Router y TypeScript.

- [Web pública](https://www.comunidadkiryus.org/) y [acceso al equipo](https://www.comunidadkiryus.org/admin).
- [Guía del panel, credenciales y permisos](docs/crm.md).
- [Configuración y verificación en Seenode](docs/deployment.md).
- [Guía editorial](docs/editorial-guide.md), [auditoría de contenido](docs/content-audit.md) e [inventario de imágenes](docs/images.md).

## Desarrollo local

Usar Node.js 24 y pnpm 11.19.0 desde la raíz del repositorio. En PowerShell, para una copia nueva sin `.env.local`, ejecutar

```powershell
npx --yes pnpm@11.19.0 install --frozen-lockfile
Copy-Item -LiteralPath .env.example -Destination .env.local
npx --yes pnpm@11.19.0 dev
```

Abrir [localhost:3000](http://localhost:3000). Para revisar usuarios y el editor con SQLite local, detener el servidor anterior y ejecutar `pnpm admin:local`. El comando solicita credenciales en la primera ejecución, guarda los datos en la carpeta del usuario y abre el servicio en [127.0.0.1:3006](http://127.0.0.1:3006/admin).

Para probar el catálogo, ventas, estadísticas o chat, configurar una base PostgreSQL aislada. Evitar usar los secretos de producción en desarrollo. El chat se inicia únicamente desde el script de arranque con `DATABASE_URL` y `SESSION_SECRET` en el entorno del proceso.

## Panel de administración

| Función | Disponibilidad |
| --- | --- |
| Cuentas, roles, sesiones, páginas, borradores e historial | PostgreSQL o SQLite local |
| Consultas y seguimiento con consentimiento | PostgreSQL o SQLite con `CRM_LEADS_ENABLED=true` |
| Publicaciones, eventos, cursos, productos, planes y e-books | PostgreSQL |
| Ventas manuales, compradores e inventario | PostgreSQL |
| Estadísticas y directorio de visitas con consentimiento por 90 días | PostgreSQL |
| WhatsApp vinculado por QR y respuestas manuales | PostgreSQL, clave de cifrado y una réplica del servicio |

Administración gestiona accesos y permisos. Edición se ocupa de las páginas y el catálogo. Ventas consulta el inventario publicado, gestiona sus operaciones y atiende las consultas si se habilitan. El panel registra compras manualmente. Los cobros externos se tramitan con sus proveedores.

## Web pública

La portada enlaza las aldeas activas, el contenido de la comunidad y los recursos publicados. España se presenta en `/legado/espana`. Las antiguas direcciones españolas redirigen allí. Verificar las condiciones de las sedes y las fuentes de las fotografías antes de publicar cambios.

El formulario permite coordinar visitas, voluntariados, estadías y colaboraciones. Una URL como `/involucrate?interes=voluntariado&aldea=colombia` preselecciona el motivo y la sede. El contacto por WhatsApp prepara un mensaje para que lo revise y envíe la persona interesada. El formulario con CRM requiere consentimiento explícito para guardar la consulta. La medición de visitas se acepta por separado.

| Ubicación | Función |
| --- | --- |
| `src/app/` | Páginas públicas y privadas, rutas de API, metadatos y sitemap |
| `src/components/admin/` | Panel, permisos visibles y herramientas de trabajo |
| `src/lib/postgres.ts` | Conexión a PostgreSQL y esquema propio `kiryus` |
| `src/lib/crm/` y `src/lib/cms/` | Cuentas, sesiones, consultas, textos e historial |
| `src/lib/catalog/` y `src/lib/visits.ts` | Publicaciones, inventario, ventas y estadísticas |
| `scripts/whatsapp-bridge.mjs` | Vinculación del teléfono y mensajes individuales |
| `src/lib/participation.ts` y `src/lib/config.ts` | Opciones de contacto y perfiles oficiales |
| `src/content/` y `public/images/` | Contenido base, artículos MDX, marca y fotografías |

Los textos del editor y las fichas publicadas desde el panel se aplican sin recompilar. Los artículos MDX del repositorio requieren un nuevo build. Conservar el borrador editorial de ejemplo en estado `draft`. Los derechos de las fotografías y de la marca corresponden a sus titulares.

## Pruebas y despliegue

Para reproducir la comprobación de [GitHub Actions](https://github.com/gabolaurav123/Kiryus-Web/actions) en una terminal PowerShell de pruebas, usar un origen HTTPS de prueba tanto al compilar como al ejecutar las verificaciones HTTP.

```powershell
$env:NEXT_PUBLIC_SITE_URL = 'https://preview.example.com'
$env:SITE_INDEXABLE = 'false'
$env:DATABASE_URL = ''
$env:SESSION_SECRET = ''
npx --yes pnpm@11.19.0 check
```

`check` ejecuta tipos, lint, pruebas, build y comprobaciones HTTP de rutas y CRM. El build intenta descargar un mapa de países para consultas locales. Si falla, la ubicación puede quedar sin determinar.

Seenode utiliza el servicio **Kiryus-Web**, la rama `main` de [gabolaurav123/Kiryus-Web](https://github.com/gabolaurav123/Kiryus-Web) y el puerto 3000. Iniciar con `node scripts/start.mjs`. Configurar las cuentas y secretos únicamente en **Entornos**. PostgreSQL se comparte con Gimnasio del Cerebro mediante el esquema independiente `kiryus`. Revisar las [instrucciones de producción](docs/deployment.md) antes de desplegar.
