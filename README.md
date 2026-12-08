# Brinca

Plataformas 2D en HTML5 Canvas, sin dependencias ni imágenes externas: **todo** (personaje, enemigos, decorados, sonidos) se genera por código.

Tres niveles, checkpoints, plataformas móviles, doble salto, monedas y récord de tiempo guardado en el navegador.

## Estructura

```
brinca/
├── index.html                 Estructura: canvas, HUD y pantallas
├── css/
│   └── style.css              Carcasa, HUD, menús y botones táctiles
├── js/
│   ├── config.js              Constantes de física y utilidades
│   ├── levels.js              Los 3 niveles (rejilla de texto)
│   ├── audio.js               Efectos de sonido con Web Audio
│   ├── world.js               Rejilla, colisiones y puntos de aparición
│   ├── entities.js            Jugador, enemigos, monedas, plataformas móviles
│   ├── input.js               Teclado y controles táctiles
│   ├── game.js                Bucle, estados, cámara, partículas y dibujo
│   └── main.js                Arranque
├── start.sh                   Servidor local (opcional)
└── PROYECTO.md                Ficha de memoria del proyecto
```

## Jugar

### Opción A · servidor local (recomendado)

```bash
cd brinca
bash start.sh            # http://127.0.0.1:8080
PORT=9000 bash start.sh  # otro puerto
```

### Opción B · abrir el archivo

Abre `index.html` con el navegador. Funciona sin servidor porque no se usan
módulos ES ni `fetch`: solo etiquetas `<script>` clásicas.

> En Android, si el gestor de archivos abre el HTML como `content://`, Chrome
> puede no cargar los archivos de `js/` y `css/`. En ese caso escribe la ruta
> `file:///sdcard/Documents/OpenCode/Brinca/index.html` en la barra de Chrome
> o usa el servidor local.

### Opción C · un solo archivo (la más fiable en Android)

```bash
python3 build.py        # genera Brinca.html con CSS y JS incrustados
```

`Brinca.html` es autosuficiente: ábrelo tocándolo en el gestor de archivos, sin
servidor y sin depender de carpetas vecinas. Es la forma recomendada si el
móvil bloquea la lectura de `/sdcard/Documents`.

## Controles

| Acción | Teclado | Táctil |
| --- | --- | --- |
| Mover | `←` `→` o `A` `D` | Botones ◀ ▶ |
| Saltar | `Espacio`, `↑`, `W` o `Z` | Botón SALTAR |
| Doble salto | Pulsa saltar otra vez en el aire | Igual |
| Pausa | `P` o `Esc` | Botón ❚❚ |
| Sonido | `M` | Botón ♪ |
| Reiniciar nivel | `R` | Menú de pausa |

El salto tiene altura variable: si sueltas el botón antes, saltas menos.
También hay *coyote time* y margen de pulsación, para que no se sienta rígido.

## Mecánicas

- **Vidas:** 3. Al recibir daño reapareces en el último punto de control.
- **Monedas:** 50 puntos cada una; los enemigos pisados valen 120.
- **Enemigos:** caminantes que dan media vuelta en los bordes y voladores con vaivén. Se eliminan saltándoles encima; tocarlos por el lado duele.
- **Plataformas móviles:** te llevan contigo mientras estás encima.
- **Meta:** la bandera. Al cruzarla se guarda tu récord de ese nivel.
- **Puntuación final:** 400 + 10 por moneda al superar cada nivel.

## Personalización rápida

- **Sensación del salto y la carrera:** constantes en `js/config.js` (`GRAVITY`, `JUMP`, `RUN`, `MAX_JUMPS`, `COYOTE`...).
- **Niveles:** `js/levels.js`. Cada nivel es un array de filas de 60 caracteres:

  | Símbolo | Significado |
  | --- | --- |
  | `.` | vacío |
  | `#` | tierra sólida |
  | `=` | plataforma sólida |
  | `^` | pinchos |
  | `o` | moneda |
  | `P` | inicio |
  | `E` | enemigo caminante |
  | `F` | enemigo volador |
  | `C` | punto de control |
  | `G` | meta |

  Las filas se construyen con `d(n)` (n huecos) y `h(n)` (n tierras) para no contar a mano.
  Las plataformas móviles van aparte, en `movers`, con coordenadas en casillas.
- **Colores:** cada nivel define su `theme` (cielo, colinas, tierra, plataformas...).
- **Dificultad:** `speed` de los enemigos en `js/entities.js` (`Walker.speed`, `Flyer.speed`).

## Notas técnicas

- Canvas 2D con `devicePixelRatio` limitado a 2 y delta de tiempo máximo de 1/30 s.
- Vista de 440 px de alto con escala uniforme; el lienzo se ajusta a la ventana manteniendo 16:9.
- Colisiones AABB por ejes, con pasos de medio tile para evitar atravesar paredes a gran velocidad.
- Cámara con seguimiento suavizado y límites del nivel.
- Audio sintetizado (osciladores) y silencio recordado solo durante la sesión.
- Si algo falla, aparece un aviso rojo abajo con el mensaje y la línea del error.
