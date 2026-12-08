# PROYECTO · Brinca

> Ficha de memoria del proyecto. **Léela antes de tocar nada** y actualízala tras cada cambio.

- **Fecha de inicio:** 06/12/2026
- **Tipo:** juego web de plataformas 2D
- **Tecnología:** HTML + CSS + JS puro, Canvas 2D, sin dependencias ni assets
- **Estado:** jugable · **sin verificar en navegador real** (terminal de la app caído)

---

## 1. Objetivo

Plataformas 2D con controles de teclado y táctiles: correr, salto con doble salto,
enemigos pisables, monedas, checkpoints, plataformas móviles y una meta por nivel.
Debe funcionar sin conexión y sin ningún archivo de imagen o sonido.

## 2. Rutas

| Uso | Ruta |
| --- | --- |
| Desarrollo (privada de la app) | `/data/user/0/com.oc.ide/files/brinca/` |
| Distribución visible en Android | `/storage/emulated/0/Documents/OpenCode/Brinca/` |
| URL de ejecución | `http://127.0.0.1:8080/` |

> La carpeta privada **no** es accesible desde Chrome ni desde el gestor de archivos.

## 3. Archivos

| Archivo | Función |
| --- | --- |
| `index.html` | Canvas, HUD, pantallas (título, pausa, resultados) y botones táctiles |
| `css/style.css` | Carcasa, HUD, menús y controles |
| `js/config.js` | Constantes de física, paleta y utilidades (`clamp`, `roundRect`...) |
| `js/levels.js` | 3 niveles como rejillas de texto + `movers` |
| `js/audio.js` | SFX sintetizados con Web Audio |
| `js/world.js` | Parseo del nivel, colisiones AABB, `solidAt` |
| `js/entities.js` | `Player`, `Walker`, `Flyer`, `Coin`, `Mover` |
| `js/input.js` | Teclado, botones táctiles multitáctiles, `axis/consumeJump` |
| `js/game.js` | Bucle, estados, cámara, partículas, HUD y dibujo |
| `js/main.js` | Arranque y captura de errores |
| `start.sh` | Servidor local en el puerto 8080 |
| `build.py` | Genera `Brinca.html` (versión de un solo archivo) |
| `Brinca.html` | Artefacto: todo incrustado, para abrir desde el gestor de archivos |
| `README.md` | Guía de uso y personalización |

## 4. Cómo ejecutar (Android)

```bash
cd /storage/emulated/0/Documents/OpenCode/Brinca
nohup python3 -m http.server 8080 --bind 127.0.0.1 >/dev/null 2>&1 &
xdg-open http://127.0.0.1:8080/
```

- `bash start.sh` hace lo mismo (sirve la carpeta y abre el navegador).

- También se puede abrir `index.html` directamente (scripts clásicos, sin módulos ES).
- PWA pendiente: no hay manifest ni service worker en esta versión.

## 5. Mecánicas (valores reales)

- Gravedad 2150 px/s², salto 720, caída máxima 1150, carrera 300, aceleración 2600.
- 2 saltos (`MAX_JUMPS`), corte variable del salto al soltar (×0,42).
- Coyote time 0,10 s · margen de salto 0,13 s · invulnerabilidad 1,3 s.
- 3 vidas; al morir se reinician los enemigos del nivel y reapareces en el checkpoint.
- Moneda +50 · enemigo pisado +120 · nivel superado +400 +10/moneda.
- Récord de tiempo por nivel en `localStorage` (`brinca-best-v1`).
- Niveles de 60×18 casillas (1920×576 px) y vista de 440 px de alto.

## 6. Decisiones técnicas

- **Scripts clásicos y `window.G`**: funciona con `file://`, a diferencia de los módulos ES.
- Colisión por ejes con subpasos de medio tile (`world.js`) para no atravesar paredes.
- Las plataformas móviles son objetos aparte: el jugador se "pega" a su parte superior y se le suma el delta.
- Los enemigos no se caen: comprueban el suelo 3 px delante y dan media vuelta.
- Los `F` (voladores) se colocan en la fila 13 para quedar por encima de la cabeza del jugador y no atravesar plataformas.
- Partículas dibujadas en espacio de mundo; cielo y colinas en espacio de pantalla con parallax.
- El HUD solo escribe en el DOM cuando cambia el texto (`setText`).
- Banner `#fatal` captura `error` y `unhandledrejection` y muestra mensaje + línea.

## 7. Problemas conocidos

1. **Terminal caído en toda la app**: `read ECONNRESET` en cada llamada (probado con `ls`, `echo`, `node`). Sin shell no se puede lanzar el servidor ni validar sintaxis con Node.
2. Sin verificación en navegador real: no se ha podido comprobar consola, FPS, táctil ni audio.
3. **Resuelto**: abrir desde el gestor de archivos entrega el HTML como `content://`, que no resuelve `js/` ni `css/` (pantalla en blanco). `Brinca.html`, generado con `python3 build.py`, incrusta todo y sí funciona por esa vía. `file:///sdcard/…` devuelve acceso denegado por el almacenamiento restringido de Android.
4. Sin manifest/service worker: no instalable como PWA.
5. Récord en `localStorage`: en modo privado no persiste (se captura la excepción).

## 8. Pendientes / próximos pasos

1. Abrir en Chrome con `http://127.0.0.1:8080/` y revisar consola y rendimiento.
2. Si aparece `#fatal`, corregir con el mensaje y la línea indicados.
3. Ajustar dificultad tras probar (velocidad de enemigos, número de monedas).
4. Añadir sonido de "nivel superado" más largo y música de fondo opcional.
5. Ideas: cuarta pantalla con jefe, bloques rompibles, ranking de puntos, PWA.

## 9. Bitácora

| Fecha | Cambio |
| --- | --- |
| 06/12/2026 | Creación del proyecto modular: 3 niveles, física con doble salto, enemigos, monedas, checkpoints, plataformas móviles, partículas, HUD y pantallas. |
| 06/12/2026 | Niveles validados por script: filas de 60, entidades sobre suelo, pinchos apoyados, huecos ≤ 4 casillas. |
| 06/12/2026 | Controles táctiles multitáctiles (mantener dirección + saltar), copia a almacenamiento compartido. |
| 06/12/2026 | `build.py` y `Brinca.html`: versión de un solo archivo para abrir desde el gestor de archivos (content://) sin depender de `js/` ni `css/`. |
