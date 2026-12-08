# VoltU
<!-- impeccable:product-schema 1 -->

## Platform

iPhone y Android · React Native con Expo y TypeScript.

## Usuarios y tareas

Los estudiantes y visitantes buscan enchufes por edificio y piso, consultan reportes manuales y notifican averías. Administración gestiona puntos y conectores, selecciona grupos para mantenimiento y asigna incidencias. El técnico de guardia consulta su trabajo y deja constancia de la reparación y su verificación.

## Alcance del taller

Cada instalación dispone de dos inventarios independientes, uno SQLite y otro documental. En iPhone y Expo Go se usan expo-sqlite y LokiJS con AsyncStorage. En la compilación Android propia se usan SQLite nativo y Couchbase Lite. El selector de rol sirve para recorrer el ciclo académico en un solo teléfono. La institución podrá incorporar identidades y sincronización mediante un backend en una fase posterior.

## Decisiones del producto

El estado operativo y la ocupación tienen registros separados. Cada etiqueta QR identifica un activo estable. El punto agrupa los conectores de una ubicación y puede tener coordenadas. Los indicadores, las tareas y la actividad se calculan en el origen seleccionado. El inventario empieza vacío y el administrador puede cargar los ejemplos desde Ajustes.
