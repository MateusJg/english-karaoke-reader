# English Karaoke Reader 4.0.3 — PWA

Aplicación de lectura en inglés con pronunciación y diccionario inglés-español editable. No requiere servidor Python, Flask, MarianMT ni una cuenta de pago. El diccionario inicial proviene de la versión 3.0.4. Los datos personales se guardan en IndexedDB del dispositivo, no en GitHub.

**Aplicación publicada:** [Abrir English Karaoke Reader](https://mateusjg.github.io/english-karaoke-reader/).

## 1. Publicar gratuitamente en GitHub Pages
1. Descomprime el ZIP. Entra en https://github.com y crea un repositorio público llamado `english-karaoke-reader` (plan gratuito).
2. En el repositorio, pulsa Add file > Upload files. Sube todos los archivos y la carpeta `icons` conservando su estructura. `index.html` debe quedar en la raíz, no dentro de otra carpeta. No subas tu diccionario privado ni textos personales.
3. Pulsa Commit changes en la rama `main`.
4. En Settings > Pages, selecciona Deploy from a branch, rama main, carpeta /(root), y Save.
5. Espera la publicación y abre la URL indicada en Pages, normalmente `https://TU-USUARIO.github.io/english-karaoke-reader/`. Usa HTTPS. No necesitas dominio propio.
6. Abre la página con Internet la primera vez. Espera a que el diccionario indique conectado y a que el service worker termine de instalarse. Recarga una vez y prueba el modo avión antes de depender de él.

## 2. Instalar
- Windows: Edge > menú > Aplicaciones > Instalar este sitio como aplicación (o icono de instalación en la barra).
- Android: Chrome > menú de tres puntos > Instalar aplicación o Añadir a pantalla de inicio.
- iOS/iPadOS: Safari > Compartir > Añadir a pantalla de inicio; si aparece, activa Abrir como app web. Los nombres dependen de la versión del sistema.
- No hay APK ni IPA. La instalación se hace desde la URL publicada.

## 3. Probar localmente en Windows (opcional)
Si ya tienes Python, abre una terminal en la carpeta y ejecuta `py -m http.server 8080`. Abre `http://localhost:8080`. Python solo sirve los archivos para esta prueba, no es una dependencia de la PWA publicada. No abras index.html directamente con file://. Los datos de localhost y GitHub Pages son independientes.

## 4. Uso diario
- Pegar texto: abre el editor, pega inglés y pulsa Aplicar texto. Editar texto permite corregir el contenido existente y aplicar cambios.
- Cargar documento: TXT, MD, CSV, TSV, JSON, HTML, XML, SRT, VTT, DOCX, ODT, EPUB y PDF experimental. Máximo 12 MB y 25.000 caracteres de lectura. PDF escaneado no admite OCR; convierte a TXT si falla. Los formatos comprimidos requieren DecompressionStream compatible.
- Escuchar: usa el botón de reproducción, pausa y detener. Puedes avanzar o retroceder por oraciones y repetir la oración.
- PC: pasa el cursor 450 ms para ver la traducción; clic sencillo reproduce/pausa; doble clic selecciona la palabra para editarla. Enter sobre una palabra también la selecciona.
- Celular: toca una palabra para ver su traducción y seleccionarla en el diccionario situado debajo del lector. Usa los botones de reproducción para escuchar/pausar. Desplázate al diccionario para editar.
- Diccionario: la palabra inglesa queda fija; escribe el significado y pulsa Guardar. Si no existe, se crea; si existe, se actualiza. La traducción flotante se actualiza. Busca por palabra o significado; pulsa × para eliminar (con confirmación). La lista muestra hasta 200 coincidencias.
- Pronunciar permite escuchar la palabra seleccionada.

## 5. Karaoke y voces
Modo Natural adaptativo: lee oraciones completas. Modo Sincronizado: pronuncia palabras por separado, con posibles pausas. Ajuste karaoke positivo adelanta el resaltado, negativo lo retrasa; empieza con 0 ms y 0.7×. Se guarda por voz y velocidad. La precisión depende de los eventos del motor de voz; no se garantiza sincronización exacta. Descarga una voz inglesa sin conexión desde los ajustes de voz del sistema (Android: texto a voz; iOS: contenido leído; Windows: voz/idioma). Algunas voces requieren Internet y pueden no aparecer en el navegador. Prueba en modo avión.

## 6. Migrar y respaldar diccionario
En v3.0.4 abre la aplicación y pulsa Copia de seguridad JSON. Transfiere el archivo al dispositivo. En v4, elige modo de importación y selecciona Importar copia JSON. Combinar conserva traducciones existentes; Actualizar sobrescribe coincidencias; Reemplazar borra el diccionario actual previa confirmación. Para migrar tus correcciones antiguas elige Actualizar. No se importa directamente diccionario.db.
Formato JSON: {"version":1,"entries":{"hello":"hola","world":"mundo"}}.
CSV: cabecera English,Español (o English,Spanish), dos columnas separadas por coma, UTF-8. Importar CSV actualiza coincidencias. Exportar CSV permite abrir en Excel; la exportación protege contra fórmulas. Para respaldo fiel utiliza JSON.
Cada dispositivo tiene su propio diccionario; no existe sincronización automática. Exporta JSON periódicamente y antes de borrar datos, cambiar de navegador o desinstalar. IndexedDB puede ser eliminado por el sistema o el usuario. Las actualizaciones normales en la misma URL conservan datos.

## 7. Actualizar publicación
Sube los archivos nuevos al mismo repositorio y ruta. Para futuras versiones cambia el nombre CACHE en sw.js y las versiones de los recursos tanto en index.html como en sw.js. Cierra todas las ventanas de la PWA y vuelve a abrir con conexión para activar la actualización. No borres datos del sitio para actualizar sin antes respaldar el diccionario.

## 8. Diagnóstico
Si no aparece la instalación, comprueba HTTPS, manifest y service worker. Si no hay traducciones, verifica que el JSON inicial esté publicado y que IndexedDB esté permitido. Si no hay voz, selecciona una voz inglesa instalada. Si falla la carga offline, vuelve a abrir con conexión y recarga. No uses navegación privada para guardar vocabulario.

## 9. Alcance de validación
Se verificaron la sintaxis JavaScript, el manifest, la actualización 4.0.2 → 4.0.3 con IndexedDB real y datos de prueba, la conservación del texto y diccionario, el reinicio del ajuste a 0 ms, la calibración adaptativa, la prioridad de los eventos de palabra, la pausa y reanudación y el uso offline en Chromium con motor de voz simulado. Quedan pendientes pruebas del audio real e instalación en Edge, Chrome Android y Safari iOS. La interfaz conserva el diseño base de v3.0.4 con ajustes móviles y modo oscuro según el sistema.

## Actualizar desde 4.0.0, 4.0.1 o 4.0.2
Antes de actualizar, exporta una copia JSON desde cada dispositivo. Extrae este ZIP sobre la carpeta del repositorio existente, conservando `.git`. Ejecuta `git add .`, `git commit -m "English Karaoke Reader v4.0.3"` y `git push`. Espera el despliegue en Actions. Abre la app con Internet; cierra y vuelve a abrir si es necesario. No borres los datos del sitio: se conserva el nombre y versión de IndexedDB.

## Cambios 4.0.1
- Tema claro, oscuro y automático; controles con contraste explícito.
- Diseño móvil compacto. Tocar una palabra selecciona su traducción, sin mover la reproducción. El botón Leer desde aquí permite comenzar desde una palabra del texto seleccionada.
- Aplicar cambios, cargar texto y detener reinician la posición; pausa conserva la posición. Se descartan eventos de voz de sesiones canceladas.
- Caché nueva y recarga al activar la actualización. La pronunciación y sincronización dependen del motor de voz.
- Prueba en celular: pega Hello people, escucha, edita y añade Today we learn English. Aplica cambios y pulsa Escuchar: debe comenzar en Hello. Toca English y guarda una traducción; pulsa Detener y Escuchar: debe comenzar en Hello. Comprueba los tres temas y el modo avión después de cargar la app.

## Correcciones 4.0.2
- Resaltado inicial inmediato y temporizador independiente de onstart; usa el estado de síntesis si falta el evento.
- Modo sincronizado: marca antes de solicitar cada palabra.
- Modo natural: estimación progresiva y ajuste con eventos de palabra; no retrocede por eventos tardíos.
- Ajuste inicial 0 ms para nuevas configuraciones; se conservan ajustes guardados. Si el resaltado se adelanta, reduce el ajuste.
- La estimación no garantiza sincronía exacta cuando el motor no proporciona eventos. Si falla el modo natural, prueba Sincronizado.
- Prueba en móvil con varias oraciones, pausa, reanudación y edición. No borres datos del sitio.

## Correcciones 4.0.3
- Prioridad a los eventos reales de palabra, incluso si corrigen una estimación adelantada.
- Espera de arranque conservadora si falta onstart; estimación inicial más lenta y ponderada por sílabas y puntuación.
- Calibración persistente por voz y velocidad a partir de la duración de las oraciones.
- El temporizador no compite con eventos frecuentes; vuelve a estimar si dejan de llegar.
- Ajuste manual reiniciado a 0 ms (clave nueva); afecta solo la estimación. Diccionario y textos conservados.
- Sin eventos de palabra, la sincronización natural sigue siendo aproximada; usa Sincronizado si necesitas seguimiento palabra por palabra, con posibles pausas.
- Prueba varias oraciones a 0.7× con ajuste 0 ms, luego repite el texto para comprobar la calibración.
- Validación: sintaxis y simulaciones del motor; audio real y dispositivos pendientes.
