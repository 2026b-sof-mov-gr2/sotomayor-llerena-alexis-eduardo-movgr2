# VoltU

Aplicación para iPhone y Android del taller de Aplicaciones Móviles de la EPN. Permite localizar enchufes para dispositivos personales, gestionar los conectores de cada ubicación y dar seguimiento a una reparación en el mismo teléfono.

## Abrir en tu iPhone con Expo Go

Conecta el Mac y el iPhone a la misma red Wi-Fi, instala Expo Go en el iPhone y ejecuta en esta carpeta.

```bash
npm ci
npm run ios
```

Escanea el QR de Expo con la cámara del iPhone y abre el proyecto en Expo Go. Si ya estaba abierto durante una actualización de dependencias, vuelve a abrirlo desde el QR. Ante un problema de caché puedes iniciar con `npm run ios -- --clear`.

Al abrir, el inventario estará vacío. En **Perfil → botón circular superior**, elige **Administrador**. En **Ajustes**, pulsa **Cargar ejemplos en SQLite** para recorrer la demostración. La selección de rol es local.

En iPhone el repositorio SQL usa `expo-sqlite`. El repositorio NoSQL usa colecciones de LokiJS con persistencia mediante AsyncStorage. Los datos de ambos repositorios son independientes y sobreviven a la recarga. Las operaciones SQL se ejecutan en una transacción. Un lote documental se valida y serializa antes de guardar una única versión confirmada, con control de revisión y una cola de escrituras.

El laboratorio de iOS permite guardar y recuperar por llave mediante **Preferencias locales**, **Preferencias SQLite** y **Almacenamiento protegido**. Este último utiliza Keychain mediante `expo-secure-store`. La versión Android propia conserva SharedPreferences, Preferences DataStore y EncryptedSharedPreferences para cumplir el taller.

El mapa de iPhone usa Apple Maps y **Cómo llegar** abre la navegación de Apple. Los formularios incluyen un botón **Listo** sobre el teclado de iOS y respetan las áreas seguras. El escaneo solicita permiso de cámara.

Para compilar una app iOS propia, instala Xcode completo y configura la firma de Apple. El comando `npm run ios:build` ejecuta `expo run:ios`. El flujo Expo Go permite probar desde el QR.

## Ejecutar en Android

Utiliza Node.js 24, Android Studio con Android SDK, un JDK compatible con Gradle y un dispositivo o emulador Android. Configura `ANDROID_HOME` y `JAVA_HOME` según tu instalación. La primera compilación necesita internet para resolver las dependencias de Android.

```bash
npm ci
npm run android
```

Expo genera la carpeta nativa Android a partir de la configuración del proyecto y enlaza el módulo Kotlin de `modules/volt-storage`. **La demostración de los mecanismos específicos de Android requiere la compilación propia de VoltU.** Expo Go usa el almacenamiento compatible con Expo descrito para iPhone. Los datos sobreviven al cierre de la app. La sesión de demostración empieza como estudiante con SQLite al abrir la app de nuevo.

## Recorrido para presentar el taller

1. Abre **Perfil → botón circular superior → Administrador**. En **Ajustes**, pulsa **Cargar ejemplos en SQLite**. También puedes registrar un punto desde **Puntos**. La carga explícita de ejemplos crea tres puntos, trece conectores y un reporte pendiente en una base vacía.
2. En **Puntos**, cambia el switch de la barra superior a **NoSQL**. Registra un punto allí y vuelve a **SQLite** para comprobar la independencia de ambos inventarios. Al cambiar el motor se descartan filtros, selecciones y pantallas de detalle.
3. Desde **Resumen → Gestionar conectores**, filtra por ubicación, código o estado. Selecciona todos los resultados y aplica una acción de grupo. También puedes abrir un punto concreto, alternar entre lista y plano, añadir un conector o consultar su etiqueta QR.
4. En **Ajustes**, cambia a **Estudiante**. Busca por edificio, piso o ubicación, abre el punto y reporta una avería. Puedes registrar manualmente la ocupación desde el conector. **Mis reportes** muestra la actividad de la identidad estudiantil local.
5. Vuelve a **Administrador → Incidencias**, abre el reporte y asígnalo al técnico de guardia. Cambia a **Técnico**, inicia la revisión desde **Tareas**, añade observaciones y registra la resolución. Tras comprobar físicamente el conector, confirma el cierre. El sistema conserva la secuencia y recupera el estado operativo cuando ya no quedan reportes sin cerrar sobre ese conector.
6. En **Administrador → Ajustes → Laboratorio técnico**, abre **Comunicación REST**. Elige un ID del 1 al 100 y ejecuta GET o PUT. La pantalla muestra carga, código HTTP y respuesta del servicio. JSONPlaceholder devuelve el resultado del PUT sin conservar el cambio.
7. Abre la pantalla independiente **Gestión de secretos**, elige uno de los mecanismos disponibles en la plataforma, guarda una pareja llave–valor y recupera el valor introduciendo la llave con el mismo mecanismo. Cada mecanismo tiene su propio almacén. Para demostrar el ejercicio utiliza valores de prueba.

## Inventario y mantenimiento

- El conector conserva por separado su condición operativa y su ocupación reportada. Un conector nuevo empieza operativo, con ocupación desconocida. La ficha muestra la fecha del reporte manual cuando existe.
- El resumen calcula los indicadores en el repositorio activo. Las incidencias pendientes de reparación se ordenan por prioridad y antigüedad. Las resueltas permanecen abiertas hasta su cierre explícito. La sección de seguimiento identifica averías, mantenimiento y activos con reportes recurrentes.
- El punto contiene edificio, piso, ubicación, fechas, coordenadas opcionales y sus conectores. El formulario permite crear hasta 250 conectores por registro y previsualizar los códigos. Los códigos visibles son locales al punto. El QR contiene un UUID estable y el tipo de activo.
- La lista administrativa permite habilitar, deshabilitar, marcar averías, enviar a mantenimiento o eliminar. Las eliminaciones detallan el número de conectores o incidencias relacionados. El historial administrativo conserva la operación aunque se elimine el activo.
- La etiqueta se abre desde el punto o el menú del conector. Desde **Inicio**, el icono de escaneo abre la cámara o la búsqueda manual por el identificador impreso. Una etiqueta de otro inventario produce un error de activo desconocido.

## Persistencia académica

| Función | Implementación |
| --- | --- |
| Inventario SQL | SQLite de Android mediante SQLiteOpenHelper. Tablas de puntos, conectores, incidencias, historial y revisión. Las claves foráneas mantienen las relaciones. |
| Inventario NoSQL | Couchbase Lite Community para Android. Documentos independientes por punto, incidencia y operación. |
| Escrituras de grupo | Una transacción SQLite o un lote Couchbase por operación, incluida su entrada de auditoría. La revisión evita sobrescribir un inventario que haya cambiado. |
| Preferencias | SharedPreferences, Preferences DataStore y EncryptedSharedPreferences, con lectura por llave. |
| REST | Peticiones HTTPS a JSONPlaceholder desde la app. Requiere conexión. |

SQLite guarda los conectores en filas relacionadas y conserva su orden en el plano. Couchbase Lite los integra en el documento del punto. Cada incidencia guarda su actividad. Android aplica altas, cambios y bajas mediante el puente nativo. iOS usa sus adaptadores Expo para el motor elegido. La app empieza con ambas bases vacías. Los datos de la versión anterior existían únicamente en memoria.

## Registrar ubicaciones y usar el mapa

Los tres roles tienen una pestaña **Mapa**. En estudiante permite buscar puntos por edificio, piso o ubicación, consultar el detalle y reportar una avería. Administración puede tocar el mapa y pulsar **Registrar aquí**. El formulario conserva esa selección y también permite **Usar mi ubicación** o arrastrar el marcador. Las coordenadas se guardan junto al punto al pulsar **Guardar punto**, en el origen SQLite o NoSQL seleccionado. Para ubicar un registro anterior, usa **Sin ubicación en el mapa → Registrar ubicación** o edita el punto.

El técnico ve primero los puntos de sus tareas asignadas sin cerrar, con acceso a cada incidencia. El filtro **Todos** permite consultar el resto del inventario. Desde el detalle del punto o de una incidencia se puede abrir su posición en el mapa o las indicaciones externas. **Ubicarme en el mapa** centra la cámara en una posición obtenida del teléfono. Los permisos se solicitan al pulsar esa acción. Si el GPS falla o se deniega el permiso, sigue disponible la selección manual.

## Mapa y límites de la demostración

El mapa muestra los puntos que tienen coordenadas. En Android, sin clave de Google Maps se utiliza un plano local orientado al norte con posiciones calculadas a partir de las coordenadas. **Cómo llegar** abre la navegación externa. Las coordenadas de los ejemplos son ilustrativas. Para activar la cartografía de Google en Android, configura una clave de Maps SDK for Android restringida al paquete y la firma y regenera la configuración nativa antes de compilar.

```bash
# Con GOOGLE_MAPS_API_KEY definida en el entorno
npx expo prebuild --platform android
npm run android
```

La disponibilidad proviene de reportes manuales y puede cambiar después del último reporte. El selector de roles sirve para una demostración local con una identidad por rol. La gestión multiusuario institucional, los permisos de producción y la sincronización entre dispositivos requieren un backend en una fase comercial posterior.

## Verificaciones

```bash
npm run typecheck
npm run lint
npm test
npx expo export --platform ios --output-dir /tmp/voltu-ios-bundle
npx expo export --platform android --output-dir /tmp/voltu-android-bundle
npx expo prebuild --platform android --no-install
cd android
./gradlew :app:assembleDebug
# Con un emulador o dispositivo conectado
./gradlew :volt-storage:connectedDebugAndroidTest
```

Las pruebas automatizadas de dominio cubren indicadores, independencia entre disponibilidad y operación, selecciones múltiples, eliminación relacionada, resolución de identificadores y el ciclo de mantenimiento. El escaneo de una etiqueta física requiere probar la app con una cámara y un QR legible.

La adaptación de iOS pasó TypeScript, ESLint, diecisiete pruebas de dominio, coordenadas, infraestructura y almacenamiento, y el empaquetado de Metro para iOS. Las pruebas de los adaptadores verifican persistencia al reabrir, independencia de repositorios, selección masiva, rechazo de revisiones antiguas, integridad y fallos de escritura. El equipo actual tiene Command Line Tools y carece de Xcode completo y del simulador iOS. La ejecución en un iPhone físico y el acceso a su Keychain y cámara quedan pendientes de comprobar en el dispositivo.

La prueba de integración en el emulador Android registró un punto usando una ubicación GPS simulada y comprobó su aparición al cambiar entre administrador, estudiante y técnico. La compilación Android con expo-location terminó correctamente. La captura de una posición física y la selección sobre Apple Maps requieren la comprobación en el iPhone.

Desde **Resumen → Cargar información**, administración registra edificio, piso, ubicación específica, referencia opcional y total de conectores. La selección en el mapa y la captura GPS se guardan con el punto. **Actualizar información** abre el inventario para editar los datos y acceder a la gestión de estados. Inicio, Resumen y las fichas muestran los conteos reales, con agrupación por edificio y piso. Los estados averiado y en mantenimiento se contabilizan por separado.

En **Cargar información**, el total genera una lista de conectores con un switch de habilitación para cada uno. El piso se elige entre las opciones existentes o mediante Otro piso. El formulario selecciona la ubicación por mapa o GPS y guarda los estados al pulsar Guardar punto. Al editar un punto también se muestran los switches de sus conectores. Zona, tipo de conexión y coordenadas numéricas se han retirado del formulario.
