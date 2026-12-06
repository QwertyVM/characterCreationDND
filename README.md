# Grimorio 2024 — Creador y Gestor de Personajes D&D 2024 (5.5e)

Aplicación web full-stack y base de conocimiento completa del **Manual del Jugador 2024** de Dungeons & Dragons (edición revisada 2024 / 5.5e en español).

## Ejecutar la aplicación web

### Opción 1: Modo desarrollo (Backend API + Frontend Vite con recarga)
En dos terminales:
```bash
npm run dev:backend   # API en http://localhost:3001 (SQLite en backend/data/characters.db)
npm run dev:frontend  # Web en http://localhost:5173 (proxy automático a /api)
```

### Opción 2: Modo producción en un solo puerto
```bash
npm run build
npm --prefix backend start   # Sirve API + Web compilada en http://localhost:3001
```

### Pruebas y recompilación del compendio
```bash
npm test                 # Suite automatizada del motor de reglas y API REST
npm run build:compendium # Recompila manual_jugador_2024/ -> backend/src/compendium/data/compendium.json
```

---

## Base de conocimiento del Manual del Jugador 2024

## Punto de entrada

- **Índice Maestro completo:** [`manual_jugador_2024/INDICE_MAESTRO.md`](manual_jugador_2024/INDICE_MAESTRO.md)
- **Mapa programático (secciones + índice de 388 conjuros):** [`manual_jugador_2024/metadata/mapa_secciones.json`](manual_jugador_2024/metadata/mapa_secciones.json)

## Estructura del proyecto

```text
charaterCreation/
├── README.md
└── manual_jugador_2024/
    ├── INDICE_MAESTRO.md
    ├── 00_introduccion.md
    ├── 01_como_jugar/          # Reglas básicas, d20, exploración, combate y estados
    ├── 02_crear_personaje/     # Creación paso a paso, progresión de niveles y multiclase
    ├── 03_clases/              # Resumen + 1 archivo independiente por cada una de las 12 clases (y sus 48 subclases)
    ├── 04_origenes/            # 16 trasfondos y 10 especies jugables
    ├── 05_dotes/               # Dotes de origen, generales, estilo de combate y don épico
    ├── 06_equipo/              # Monedas, armas, maestrías de armas, armaduras, herramientas y fabricación
    ├── 07_conjuros/            # Reglas de lanzamiento + conjuros segmentados alfabéticamente (A–C, D–G, H–M, N–R, S–Z)
    ├── 08_apendices/           # Multiverso, Perfiles de criaturas, Glosario de reglas e Índice de términos
    └── metadata/
        └── mapa_secciones.json # Índice JSON con rutas, rangos de páginas y conjuros
```

## Cómo usarlo en futuras consultas

1. Para consultar reglas, clases, subclases, especies, trasfondos, dotes o equipo, abre primero [`manual_jugador_2024/INDICE_MAESTRO.md`](manual_jugador_2024/INDICE_MAESTRO.md) y ve directo al archivo correspondiente.
2. Para buscar un conjuro por nombre, revisa el bloque alfabético correspondiente en `manual_jugador_2024/07_conjuros/` o busca en `spellsIndex` dentro de `manual_jugador_2024/metadata/mapa_secciones.json`.
3. Todas las páginas conservan su número original del libro (`<!-- Página del libro: X | PDF: Y -->`) para referencias exactas.
