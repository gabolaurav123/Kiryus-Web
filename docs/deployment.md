# Desplegar y mantener Kiryus

## Servicio en Seenode

Usar el servicio existente **Kiryus-Web** en la rama `main` del repositorio [gabolaurav123/Kiryus-Web](https://github.com/gabolaurav123/Kiryus-Web). El dominio principal es [www.comunidadkiryus.org](https://www.comunidadkiryus.org/). El enlace técnico de Seenode sirve la misma aplicación. El panel requiere el origen principal configurado.

| Campo | Producción |
| --- | --- |
| Runtime | Node.js 24, Basic, 512 MB, una réplica |
| Build | `npx --yes pnpm@11.19.0 install --frozen-lockfile && npx --yes pnpm@11.19.0 build` |
| Arranque | `node scripts/start.mjs` |
| Puerto del servicio y variable `PORT` | `3000` |
| `NEXT_PUBLIC_SITE_URL` | `https://www.comunidadkiryus.org` |
| `SITE_INDEXABLE` | `true` |
| `NEXT_TELEMETRY_DISABLED` | `1` |

El proceso escucha en `0.0.0.0`. El script de arranque inicia el puente de WhatsApp en un puerto interno aleatorio de `127.0.0.1` y pasa la credencial efímera de ese puente al servidor de Next.js. Mantener una réplica para evitar que dos procesos intenten vincular el mismo dispositivo. No abrir el puerto interno en Seenode.

## Base de datos y secretos

1. Dentro de Puerto Cancún, identificar la instancia PostgreSQL existente de Gimnasio del Cerebro. Usar su conexión en la variable secreta `DATABASE_URL` de Kiryus-Web. No hace falta contratar otro servicio, crear un volumen ni cambiar el nombre de la base o su URL.
2. Confirmar que el rol de conexión puede usar y crear objetos en `kiryus` y, si todavía no existe el esquema, crearlo. Los módulos comprueban el esquema de conexión antes de inicializar las tablas. La aplicación utiliza hasta cuatro conexiones PostgreSQL en su grupo principal y hasta dos en el puente por proceso. Comprobar la capacidad compartida antes de aumentar réplicas.
3. Configurar `CRM_ADMIN_EMAIL` y como secreto una sola opción entre `CRM_ADMIN_PASSWORD` y `CRM_ADMIN_PASSWORD_HASH`. Configurar también `SESSION_SECRET` con una clave aleatoria distinta de la de Gimnasio y estable de al menos 32 caracteres. Conservarla por separado para restaurar los mensajes cifrados.
4. Definir `CRM_LEADS_ENABLED`. Con `true` se habilita la recepción de consultas con consentimiento y el seguimiento comercial. Con `false` sigue disponible el contacto público por WhatsApp. Mantener `CRM_TRUST_PROXY_HEADERS=false` salvo verificación del proxy.
5. Usar las variables del proceso de Seenode. Las variables públicas se incorporan al build. Cambiar `NEXT_PUBLIC_SITE_URL` o `SITE_INDEXABLE` requiere volver a compilar. Aplicar cambios privados reinicia el servicio. Consultar [operación del panel](crm.md) para rotar contraseñas y vincular el teléfono.

El almacenamiento del contenedor es efímero. SQLite se conserva para desarrollo mediante `pnpm admin:local`. Con `DATABASE_URL` configurada el servicio usa PostgreSQL. No hay sincronización automática entre almacenes. El fallo de PostgreSQL puede impedir el acceso al panel, al inventario y a las visitas. Los textos de páginas se sirven desde la última lectura pública disponible o los textos iniciales.

## Antes y después del despliegue

1. Revisar el commit y los resultados de [GitHub Actions](https://github.com/gabolaurav123/Kiryus-Web/actions). La CI comprueba instalación congelada, tipos, lint, pruebas, build, rutas y CRM. No publica en Seenode. Para repetir los controles locales con un origen HTTPS de prueba, seguir el [README](../README.md).
2. Respaldar el esquema `kiryus` antes de cambios de estructura. Ensayar las restauraciones en una base aislada con credenciales de prueba. No restaurar toda la instancia sobre la base compartida. Una vista previa necesita su propia base de pruebas, una URL HTTPS exclusiva, `SITE_INDEXABLE=false` y ningún teléfono de producción vinculado.
3. Desplegar el commit elegido en el servicio existente y revisar build y arranque. El build intenta preparar [DB-IP Country Lite](https://db-ip.com/) localmente. Si el mapa no se descarga, el servicio sigue disponible y los informes pueden mostrar ubicaciones sin determinar.
4. Comprobar el commit activo, navegación móvil y de escritorio, estado HTTP de portada, blog, formularios y recursos, y redirecciones antiguas. Revisar HTTPS, canonical, robots y sitemap. El dominio raíz debe redirigir a `www` conservando rutas y parámetros. Los cambios de aplicación no requieren modificar el dominio ni los registros DNS.
5. Confirmar que `/admin` exige una sesión y que las API privadas rechazan accesos sin permisos. Iniciar sesión en el dominio principal. Verificar el acceso a cuentas, contenido, inventario, ventas, visitantes y WhatsApp. Usar registros de prueba y ventas ficticias únicamente en un entorno aislado. Para el QR la persona autorizada debe escanear desde el teléfono de la comunidad.
6. Registrar commit, fecha y comprobaciones realizadas. Si hay una regresión, desplegar la última versión compatible con el esquema existente y verificar de nuevo. Conservar `DATABASE_URL` y `SESSION_SECRET`. Evitar publicar logs con secretos, contactos o mensajes.

## Dominio

Wix administra el dominio y el DNS. En la migración del 3 de octubre de 2026, el panel de Seenode del servicio `975066` indicaba un registro A en la raíz hacia `94.237.83.139` y un CNAME en `www` hacia `up-de-fra1-k8s-1.apps.run-on-seenode.com`. Es un registro histórico. Para cualquier migración futura, contrastar los destinos con el panel vigente y preservar los registros de correo y otros servicios. Consultar el [plan de migración](migration-plan.md).

## Artículos de archivo en MDX

Las publicaciones del panel usan fichas de PostgreSQL y aparecen al publicarse. Los artículos de archivo se mantienen en `src/content/articles/` y pasan por `src/lib/articles.ts`. Solo los MDX aprobados con `status: published` se incluyen en la web pública. El borrador de ejemplo debe permanecer en `draft`.

`borrador-editorial.mdx` es una plantilla interna. Permanece en `draft`, no aparece públicamente y su URL devuelve 404. Crear un archivo nuevo llamado exactamente como su slug. Su frontmatter publicado debe contener:

```yaml
slug: slug-confirmado
title: "Título revisado"
summary: "Resumen del artículo"
category: naturaleza
author:
  name: "Autoría real confirmada"
  type: Person
date: "YYYY-MM-DD"
status: draft
```

El ejemplo no es una publicación válida hasta reemplazar los marcadores con datos reales. Mantener `draft` durante la revisión. Las categorías preparadas son `naturaleza`, `practicas-sostenibles` y `vida-comunitaria`. La autoría puede tener `type: Person` o `Organization`, según quién escribió el artículo.

Campos opcionales: `aldea` (`argentina` o `colombia`), `legacy: espana` para material histórico, `updatedAt` (fecha real de modificación) y `cover`, con `src`, `alt`, `width` y `height`. La portada debe ser local bajo `/images/`, tener procedencia y permiso documentados, y usar sus dimensiones reales. Omitirla cuando no exista una imagen confirmada.

La fecha debe ser una cadena entre comillas y existir en el calendario. La fecha de modificación no puede preceder a la publicación. El cuerpo empieza con títulos `##`, porque la plantilla de lectura ya presenta un H1.

MDX se compila únicamente desde archivos editoriales confiables y revisados. No utilizar texto del formulario, contenido de visitantes, URLs remotas ni imports dinámicos como fuente MDX. La compilación bloquea expresiones JavaScript. No incluir secretos en el frontmatter ni en el cuerpo. Los textos ingresados en el panel se almacenan por separado y no se compilan como MDX.

Después de la aprobación editorial, cambiar a `status: published`, ejecutar las comprobaciones, revisar la página y desplegar. Cada alta, baja o cambio de slug MDX requiere un nuevo build. Al retirar un artículo, revisar enlaces y decidir una redirección editorial cuando exista un destino adecuado.
