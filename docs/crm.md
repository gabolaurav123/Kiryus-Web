# Panel del equipo y consultas

El panel de Kiryus se abre en [www.comunidadkiryus.org/admin](https://www.comunidadkiryus.org/admin). En **Equipo y vendedores**, el administrador crea cuentas individuales, cambia roles, restablece contraseñas y desactiva accesos. La cuenta principal se configura desde Seenode. El correo funciona como identificador de acceso. Crear una cuenta en el panel no crea un buzón de correo.

| Área | Administración | Edición | Ventas |
| --- | --- | --- | --- |
| Resumen | Sí | Sí | Sí |
| Editar páginas, publicaciones y eventos | Editar y publicar | Editar y publicar | Sin acceso |
| Inventario | Gestionar | Gestionar | Consultar fichas comerciales publicadas |
| Ventas y compradores | Registrar, revisar y anular ventas | Sin acceso | Registrar ventas y consultar las propias |
| Leads y seguimiento, cuando está activado | Leer, actualizar, exportar y eliminar | Sin acceso | Leer, actualizar y dejar notas |
| Equipo, visitantes y WhatsApp por QR | Gestionar | Sin acceso | Sin acceso |

## Configuración en Seenode

Configurar las variables en **Kiryus-Web → Entornos**. Marcar como secretos la conexión, las credenciales y la clave de cifrado. Evitar compartir capturas con valores visibles.

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.comunidadkiryus.org` en producción. La URL debe coincidir con el origen del navegador. |
| `DATABASE_URL` | URL completa de la base PostgreSQL existente del Gimnasio del Cerebro. Kiryus crea y usa su propio esquema `kiryus`. |
| `CRM_ADMIN_EMAIL` | Dirección de la cuenta principal. Debe ser distinta de los correos del resto del equipo. |
| `CRM_ADMIN_PASSWORD` | Contraseña inicial de 10 a 256 caracteres. Tiene prioridad sobre el hash. Reemplazar el valor temporal por una clave larga y exclusiva. |
| `CRM_ADMIN_PASSWORD_HASH` | Alternativa a la contraseña directa. Generar con `node scripts/hash-crm-password.mjs` y retirar `CRM_ADMIN_PASSWORD` para usarla. |
| `SESSION_SECRET` | Clave aleatoria, estable y exclusiva de Kiryus de al menos 32 caracteres para cifrar WhatsApp. |
| `CRM_LEADS_ENABLED` | `true` habilita el formulario del CRM y su seguimiento. Con `false`, las consultas públicas se preparan para WhatsApp. |
| `CRM_TRUST_PROXY_HEADERS` | Mantener en `false` salvo que el proxy sobrescriba siempre la cabecera `X-Forwarded-For` enviada por el cliente. |

Al rotar la contraseña principal, guardar el nuevo secreto en Seenode y reiniciar el servicio. Las sesiones de esa cuenta se invalidan al sincronizar la nueva credencial. La contraseña temporal no caduca por sí misma. El generador de hash solicita una contraseña oculta de 14 a 256 caracteres y usa scrypt con una sal aleatoria. Las contraseñas del resto del equipo también requieren entre 14 y 256 caracteres.

PostgreSQL tiene prioridad sobre SQLite. La conexión remota solicita TLS. El usuario de base necesita permisos para crear el esquema o acceso a un esquema `kiryus` ya preparado, con permisos de uso y creación de objetos. Las tablas se inicializan bajo demanda. El esquema separa los nombres de las tablas. Los permisos reales dependen del rol PostgreSQL y conviene restringirlos a Kiryus. La aplicación no migra datos anteriores de SQLite ni intenta escribir en SQLite si PostgreSQL falla.

## Contenido y ventas

- En **Editar páginas**, guardar un borrador y revisarlo sobre la página real. Publicar aplica los cambios directamente. El historial permite recuperar una versión anterior como borrador. Si se detecta una edición simultánea, actualizar la vista antes de intentar guardar otra vez.
- En **Publicaciones**, **Eventos** e **Inventario**, gestionar artículos, secciones de inicio, productos, e-books, planes, cursos, talleres y eventos. Las fichas pasan por borrador, publicado, oculto o papelera. Para publicar un evento se necesita una fecha. Revisar la moneda y el destino HTTPS de cada enlace.
- En **Ventas**, registrar manualmente una operación ya confirmada, con comprador, contacto y cantidad. El sistema calcula el importe según la ficha y descuenta las existencias cuando hay una cantidad definida. Administración puede anular ventas y restituir unidades. **Compradores** agrupa los contactos de las ventas visibles para esa cuenta.
- Catálogo, ventas, compradores, estadísticas de visitantes y WhatsApp por QR requieren PostgreSQL. Las operaciones de Hotmart y Fanz se gestionan por separado. El panel no cobra, confirma pagos ni importa automáticamente operaciones externas.

## Consultas y visitas

El formulario solo crea una consulta si está habilitado y la persona acepta guardar sus datos para el seguimiento. El enlace a WhatsApp prepara un mensaje que el visitante debe enviar. No se envían respuestas automáticas. Las notas internas admiten hasta 8000 caracteres. La lista admite búsquedas por nombre, correo, teléfono y mensaje, filtros de estado, aldea e interés y páginas de 25 consultas.

**Visitantes** agrupa navegadores que aceptaron la medición. Cuenta visitantes, sesiones, páginas vistas y visitantes recurrentes. El directorio permite revisar recorridos de 7, 14, 30 o 90 días. La sesión se renueva tras 30 minutos de inactividad. Una persona con varios dispositivos puede contar varias veces. El panel excluye visitas del equipo con sesión activa, bots reconocidos y señales DNT o GPC.

El sitio usa una cookie aleatoria y almacenamiento local. PostgreSQL conserva un identificador derivado, rutas públicas sin parámetros, hora, dispositivo, dominio de origen y ubicación aproximada cuando está disponible. La base local de [DB-IP Country Lite](https://db-ip.com/) permite estimar el país sin guardar la IP en la tabla de visitas. Al aceptar las estadísticas y enviar una consulta, se marca que hubo contacto sin copiar el mensaje al directorio. La elección se puede modificar desde Privacidad. El proceso elimina registros de más de 90 días al usar el módulo, con una comprobación por hora como máximo.

## Vincular WhatsApp y responder

1. Arrancar una sola réplica con `node scripts/start.mjs`. El proceso lee `DATABASE_URL` y `SESSION_SECRET` del entorno antes de arrancar Next. Una ejecución directa de Next omite el puente de WhatsApp.
2. Abrir **WhatsApp → Vincular WhatsApp** con una cuenta administradora. En el teléfono de la comunidad abrir **Dispositivos vinculados → Vincular un dispositivo** y escanear el QR. Si vence, renovar el código. Tratar el QR como una credencial.
3. Comprobar el estado conectado y el número vinculado. Solo se registran los textos y pies de archivo de nuevos mensajes individuales recibidos. El panel permite responder manualmente en conversaciones existentes. Muestra hasta 100 mensajes por conversación en una ventana de 90 días. No importa el historial anterior, grupos ni archivos adjuntos.
4. Para retirar la vinculación, usar **Desvincular** y comprobar los dispositivos vinculados en el teléfono. Esto elimina las claves locales de conexión. Los mensajes existentes siguen su ciclo de conservación. El puente elimina los mensajes de más de 90 días al arrancar.

La integración usa Baileys y depende de WhatsApp Web. Las credenciales, claves de sesión y contenido de los mensajes se cifran con AES-256-GCM. Los metadatos de cuenta, identificadores y fechas permanecen en la base de datos. Mantener el secreto de cifrado fuera del repositorio y respaldarlo por separado. Cambiarlo sin migrar los datos cifrados impide leerlos. Los valores `WHATSAPP_BRIDGE_PORT` y `WHATSAPP_BRIDGE_TOKEN` los genera el proceso de arranque para comunicarse localmente. No publicar ese puerto ni fijar esos valores en Seenode.

## Acceso y límites

Las sesiones caducan en ocho horas. Las cookies son `HttpOnly`, `SameSite=Strict` y `Secure` en producción. Para escribir en el panel se valida el origen exacto y se comprueban los permisos en el servidor. Cambiar el rol, contraseña, correo o estado de una cuenta revoca sus sesiones.

En 15 minutos se admiten 30 intentos de acceso globales y cinco por correo. El formulario admite hasta 200 intentos por hora, 30 por red compartida y tres por correo. Con cabeceras de proxy verificadas se aplican cinco intentos de acceso por IP cada 15 minutos y 12 intentos de consulta por IP y hora. Los límites se guardan en el almacén seleccionado. La exportación CSV aplica filtros, neutraliza fórmulas y se limita a 10 000 consultas. Proteger los CSV como cualquier otra copia de datos personales.

## Operación y conservación

Respaldar el esquema `kiryus` y probar la restauración en una base aislada. Revisar la retención de consultas, ventas, mensajes, exportaciones y copias del proveedor con el responsable del sitio. La eliminación de una fila activa no modifica las copias anteriores. No registrar contraseñas, datos de contacto, QR ni mensajes en logs o incidencias.

Probar cambios con datos ficticios y una base de pruebas independiente. `pnpm test:crm` comprueba el servidor de producción en bucle local con SQLite temporal, credenciales efímeras y reinicio. El build y la prueba necesitan el mismo `NEXT_PUBLIC_SITE_URL` HTTPS. Consultar [despliegue y verificación](deployment.md) para revisar el servicio.

## Abrir el panel en esta computadora

Desde la carpeta del proyecto, con Node.js 24 y las dependencias instaladas, ejecutá `pnpm admin:local`. La primera vez te pedirá el correo de la cuenta principal y una contraseña de 14 a 256 caracteres. La contraseña se ingresa dos veces y permanece oculta.

Cuando Next esté listo, abrí [el panel local](http://127.0.0.1:3006/admin) e iniciá sesión. Podés gestionar el equipo, guardar borradores y publicar en esa copia local. Las consultas públicas siguen por WhatsApp. Para salir, presioná Ctrl+C. Al ejecutar el mismo comando otro día, encontrarás la misma cuenta y los mismos datos.

La cuenta (correo y hash de la contraseña) y las bases SQLite se guardan en `.kiryus/panel-local` dentro de tu carpeta de usuario, fuera del repositorio. Con el servidor detenido, copiá esa carpeta completa para respaldar tu trabajo. Si el puerto está ocupado, usá `pnpm admin:local --port 3010` y abrí la dirección que imprima la terminal.

El lanzador local fuerza SQLite y desactiva el almacenamiento de consultas, las conexiones de WhatsApp y las credenciales de producción. Con `pnpm dev`, si se configuran credenciales sin `DATABASE_URL`, se usa `.crm-data/` o el directorio absoluto indicado por `CRM_DATA_DIR`. Respaldar SQLite con la aplicación detenida, incluyendo archivos WAL y SHM. Para revisar el panel completo, usar PostgreSQL de prueba, un origen HTTPS de prueba y secretos independientes.
