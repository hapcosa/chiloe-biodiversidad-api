# web-publica — portal público de biodiversidad

SPA de divulgación para el archipiélago de Chiloé. Consume las lecturas
públicas de `especies-api`, que no piden sesión (ADR #29), con la app móvil como
referencia de contenido. Se sirve desde la raíz del gateway (ADR #32); el panel
de curaduría sigue bajo `/curaduria/`.

## Alcance v1

- Inicio con reinos, especies destacadas, territorio y encuentros.
- Catálogo con búsqueda y filtros por reino, conservación y endemismo.
- Ficha de especie con galería, atributos del reino y fuentes.
- Encuentros de la comunidad (solo aprobados y públicos, con la ubicación de
  especies amenazadas difuminada por el servidor) y su ficha.
- Icono de clima en la cabecera del inicio: estado y temperatura; al tocarlo
  abre una hoja con el veredicto para salir y las mareas (ver «Clima y
  mareas» más abajo).
- Guardados en `localStorage`: no hay cuentas ni sesión en el portal.
- Sin formularios de escritura: publicar sigue siendo tarea del panel y la app.
- `/privacidad` y `/eliminar-cuenta`: política de privacidad y cómo pedir el
  borrado de la cuenta, ambas exigidas por Play Store. El responsable y el correo
  de contacto viven en `src/datos/responsable.ts`.

## Fotos y créditos

Solo se muestran fotos del catálogo (`imagenes_urls`). Cada una lleva el autor,
la licencia y el enlace de origen de `fotos_creditos`, como exigen CC BY y
CC BY-SA (ADR #28). Una ficha sin fotos muestra el degradado de su reino: no
hay imágenes de relleno sin atribución. La lógica de créditos es la misma que
la de la app (`mobile/src/utils/creditos.ts`).

## Clima y mareas

Consume `GET /api/v1/clima` de `salidas-service` (ADR #33, contrato en
[su README](../salidas-service/README.md)). La hoja muestra el veredicto con
sus motivos y las reglas que lo deciden, hoy y mañana por franjas, amanecer y
atardecer (calculados en el navegador, `src/util/sol.ts`), la antigüedad del
dato con aviso si viene desactualizado y la atribución de MET Norway
(CC BY 4.0, obligatoria).

- Ubicación: Castro por defecto. El GPS se usa solo si la persona ya dio el
  permiso o toca «Usar mi ubicación»; nunca se pide al cargar la página. La
  coordenada sale del navegador redondeada a 0,01° y solo hacia nuestro
  backend. Fuera del área de Chiloé (`422`) se vuelve a Castro con un aviso.
- Ráfagas y probabilidad de lluvia llegan `null` en Chiloé y simplemente no se
  muestran.
- Si el servicio no responde (`503`), el icono no aparece.

Las mareas vienen de `GET /api/v1/mareas` (ADR #34), con el mismo punto que el
clima: la hoja muestra si la marea sube o baja y la próxima pleamar o bajamar
del puerto más cercano, las mareas de cada día bajo sus franjas, y en el pie la
cita al SHOA con su aviso (predicción astronómica, no sirve para navegar). La
lógica está en `src/datos/mareas.ts`. Si el endpoint falla (puerto lejos, tabla
sin cargar), la hoja se muestra igual, sin mareas.

## Desarrollo

```bash
cd services/web-publica
npm install
npm run dev
```

Queda en <http://localhost:5174>. El proxy de Vite envía `/api` al gateway de
desarrollo (`http://localhost:8080`); se puede cambiar con `WEB_API_TARGET`.

## Verificación

```bash
npm run lint
npm test
npm run build
```
