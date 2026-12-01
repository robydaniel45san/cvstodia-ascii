# CVSTODIA // ASCII — ARPG Penitente

ARPG 3D-a-ASCII 100% en caracteres monoespaciados, inspirado en el proyecto de `@Ansenjeo` fusionado con el universo, combate e iconografía de *Blasphemous*.

## Jugar en línea (GitHub Pages)
- **URL en vivo**: https://robydaniel45san.github.io/cvstodia-ascii/

## Cómo ejecutar localmente
- Haz doble clic en `jugar.bat`, o ejecuta en terminal:
  ```powershell
  cd "f:\Difficult Games Bash\blasphemous-ascii"
  pnpm install
  pnpm run dev
  ```
- Abre `http://127.0.0.1:5179/` en tu navegador.

## Contenido completo
- **Modo Historia (Campaña de 6 Capítulos + 2 Finales)** y **Modo Libre**:
  - **Cinemáticas ilustradas 100% en código ASCII** para Prólogo, Capítulos II–V y ambos Epílogos (reproducibles desde el Códice `[L]`).
  - **Brújula dorada ASCII en vivo** y rastreador de capítulo/objetivo activo con **2 Decisiones Morales Penitentes** (*Gracia* vs *Tormento*) y **2 Finales distintos** (*El Silencio del Milagro* y *El Nuevo Trono de Ceniza*).
- **Mapa Gigante estilo Diablo (320×270 · 7 comarcas interconectadas)** explorables a pie, a galope (`[M]`), con **Automapa Diablo traslúcido en vivo (`[U]`)**, **Niebla de Guerra** y **Viaje Rápido (`[TAB]`)**:
  - **Atrio del Milagro y Calzada Real (Norte)**: *Serafín del Milagro* y *Escribar, Hijo del Milagro*
  - **Encrucijada de Albero (Centro)**: plaza central, Puente del Calvario sobre el Río de Ceniza y Altar de la Fortuna
  - **Osario de la Faz Denegrida (Oeste)**: *Nuestra Señora de la Faz Denegrida*, *Cámara de las Velas* e *Inquisidor de Cera*
  - **Jardín de las Espinas Pétreas (Este)**: *Ten Piedad de las Espinas*, *Bosque de Zarzas* y *Tirso*
  - **Camino de los Cipreses (Sur)**: senda del peregrino bajo lluvia ASCII, cementerio, ermita y *Deogracias*
  - **Cripta de las Cenizas Olvidadas (Suroeste)** y **Claustro de los Mártires (Sureste)**: 2 mazmorras Diablo repletas de **Campeones Élite**, **8 Cofres del Milagro (`¤`)**, **5 Altares de Bendición (`▲`)** y **8 Reliquias**!
- **4.º Jefe Secreto**: *Escribar, Hijo del Milagro* (invocable desde cualquier Reclinatorio) + material supremo `†§. Milagro`.
- **4 Héroes Jugables en Vivo (`[1] / [2] / [3] / [4]` o clic en la Hermandad)**:
  - **`[1]` El Penitente** (*DPS Equilibrado*): Mea Culpa combo 4x, Estocada del Milagro, Debla y Juicio del Milagro.
  - **`[2]` Crisanta** (*Vanguardia / Asesina Veloz*): Filo Veloz (+24% cadencia, doble arco carmesí), Corte Fantasma, Tríada de 3 Lanzas y Tormenta de Agonía.
  - **`[3]` Viridiana** (*Oráculo · SANADORA*): Incienso sagrado a distancia con curación de zona, Paso de Luz, Escudo Sanador, Orbe de Bálsamo (`[Q]`), **Gran Cura + Resurrección (`[E]`)**, Santuario curativo (`[R]`), Nova de Luz (`[X]`) y **Milagro de Resurrección 100% (`[G]`)**.
  - **`[4]` Redento** (*Peregrino · TANQUE*): +48% HP y +45% Defensa, Martillo/Rueda con ondas sísmicas (+55% aturdimiento), Carga del Mártir, Muro y Cadena de Martirio.
  - Los otros 3 héroes (incluido *El Penitente* cuando juegas como *Viridiana*, *Crisanta* o *Redento*) pelean de forma autónoma a tu lado.
- **Combate fulminante con estilo**: Rango `D → SSS`, combo fluido de 4 golpes, Estocada instantánea (`SHIFT`), Parry perfecto con devolución de proyectiles (`RMB`), Esquive Milagroso ×2 cargas (`SPACE`), Pacto de Sangre (`B`), 4 Plegarias (`Q / E / R / X`), Ejecuciones de élites/jefes (`E`) y Definitiva (`G`).
- **Forja de Relicario (`[C]`)**: 13 materiales ASCII en tiempo real, 12 Runas del Rosario engarzables, colores de aureola/manto y vista 3D ASCII giratoria.
- **Códice (`[L]`)**, **6 Reliquias coleccionables**, **Reclinatorios con mejoras por Lágrimas** y **autoguardado automático** en `localStorage`.

## Controles
| Tecla | Acción |
| :--- | :--- |
| `1` / `2` / `3` / `4` | **Cambiar de héroe en vivo**: Penitente / Crisanta / **Viridiana (Sanadora)** / Redento (Tanque) |
| `WASD` / Flechas | Moverse / Galopar |
| `LMB` (clic o mantener) | **Combo fluido de 4 golpes** con auto-apuntado magnético y retroceso |
| `SHIFT` | **Estocada del Milagro** instantánea (cancela combo, 4 sombras ASCII) |
| `RMB` | **Parry de Espina** (cancela ataque al instante, devuelve proyectiles) |
| `SPACE` | **Esquive Penitente ×2 cargas** (cancela ataque + cámara lenta al límite) |
| `Q` / `E` / `R` / `X` | **Saeta** / **Debla** (o Interactuar / Ejecutar) / **Sigilo** / **Cántico** |
| `B` / `G` | **Pacto de Sangre (Filo Sangriento)** / **Juicio del Milagro (Definitiva)** |
| `F` | **Matraz Biliar** (curación) |
| `M` | Montar / Desmontar **Corcel de Ceniza** |
| `TAB` / `U` / `L` / `C` | **Mapa Gigante ASCII** / **Automapa Diablo traslúcido** / **Códice** / **Forja** |
| `P` / `V` / `K` / `N` | **Hermandad** / **Clima** / **Iluminación (Clara/Antorcha)** / **Audio** |
