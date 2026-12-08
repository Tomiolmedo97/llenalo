# NaftaAR — Comparador de Precios de Combustibles en Argentina

Aplicación web en tiempo real para comparar los precios de combustibles en estaciones de servicio **YPF, Shell, Axion y Puma** en toda la Argentina.

## Fuente oficial de datos
Los precios se obtienen directamente en vivo desde el portal de datos abiertos de la **Secretaría de Energía de la Nación** ([Precios en Surtidor — Resolución 314/2016](https://datos.energia.gob.ar/dataset/precios-en-surtidor)), con caché de servidor de 5 minutos y actualización manual o automática en vivo.

## Funcionalidades
- **Comparativa de las 4 banderas principales**: YPF, Shell, Axion Energy y Puma Energy, con sus nombres comerciales reales (*Infinia, V-Power, Quantium, Max Premium*, etc.).
- **Todos los combustibles**: Nafta Súper, Nafta Premium, Gasoil Común (Grado 2), Gasoil Premium (Grado 3) y GNC, en horario **Diurno** y **Nocturno**.
- **Filtros geográficos completos**: 24 jurisdicciones de Argentina + localidades dinámicas + geolocalización (**Cerca mío**).
- **Calculadora de tanque lleno**: estimá el costo exacto por tanque y el ahorro mensual según bandera.
- **Mapa interactivo + tabla detallada**: ubicá cada estación en el mapa con pines de precio por color y abrí indicaciones directo en Google Maps.

## Cómo ejecutarlo localmente
```bash
npm install
npm run dev
```
Abrir `http://localhost:3000`.
