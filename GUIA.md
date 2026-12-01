# Guía: poner en marcha «Mis libros»

Esta guía te lleva de cero a tener tu web funcionando en internet, gratis y sin depender de Claude. Calcula unos 30 minutos la primera vez. No hace falta saber programar.

**Cómo funciona:**

- **GitHub Pages** guarda y muestra la web (los archivos `index.html`, `css`, `js`). Gratis.
- **Supabase** guarda tus libros en una base de datos y comprueba que eres tú quien entra. Gratis.
- Solo tú puedes ver y editar los libros, con tu correo y tu contraseña.

**Archivos que tienes:**

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página principal |
| `css/estilos.css` | El aspecto (colores, tamaños) |
| `js/app.js` | El funcionamiento. No hace falta tocarlo |
| `js/importar-epub.js` y `js/jszip.min.js` | Leen tus epub para importarlos |
| `js/config.js` | **El único archivo que tendrás que editar** (paso 5) |
| `supabase/esquema.sql` | Crea la base de datos (paso 3) |
| `supabase/actualizacion-1.sql` | Añade «Leído» y «Mis notas» a una base de datos ya creada |
| `supabase/actualizacion-2.sql` | Añade la «Lista de deseos» a una base de datos ya creada |
| `GUIA.md` | Esta guía |

---

## Paso 0. Pruébala en tu ordenador (opcional, 1 minuto)

Abre la carpeta y haz doble clic en `index.html`. Se abrirá en el navegador en **modo demostración**, con tres libros de ejemplo. Puedes añadir, editar, buscar y borrar para ver cómo es. En este modo los libros se guardan solo en ese navegador, así que no metas aún tu biblioteca de verdad.

---

## Paso 1. Crea tu cuenta de GitHub

1. Entra en <https://github.com/signup>.
2. Escribe tu correo, una contraseña y un nombre de usuario. **Apunta el nombre de usuario**: formará parte de la dirección de tu web (por ejemplo `antonio-libros.github.io`).
3. Confirma el correo con el código que te envían.
4. Elige el plan **Free** si te lo pregunta.

---

## Paso 2. Crea tu cuenta y tu proyecto en Supabase

1. Entra en <https://supabase.com> y pulsa **Start your project**.
2. Lo más cómodo es pulsar **Continue with GitHub** y usar la cuenta del paso 1.
3. Si te pide crear una organización, ponle cualquier nombre (por ejemplo `Antonio`) y elige el plan **Free**.
4. Pulsa **New project** y rellena:
   - **Project name:** `libros`
   - **Database Password:** pulsa *Generate a password* y **guárdala en un sitio seguro**. No la vas a necesitar en el día a día, y nunca debes ponerla en la web.
   - **Region:** la más cercana, por ejemplo *West EU (Ireland)* o *Central EU (Frankfurt)*.
5. Pulsa **Create new project** y espera un par de minutos a que termine de prepararse.

---

## Paso 3. Crea la tabla de libros

1. En el menú de la izquierda de Supabase, entra en **SQL Editor** (el icono `>_`).
2. Pulsa **New query** (o el botón **+**).
3. Abre el archivo `supabase/esquema.sql` con el Bloc de notas (o TextEdit en Mac), **selecciona todo y cópialo**.
4. Pégalo en el editor de Supabase y pulsa **Run** (abajo a la derecha).
5. Debe aparecer **«Success. No rows returned»**. Eso es lo correcto.

Si Supabase muestra un aviso sobre «operaciones destructivas», es por las líneas que borran reglas antiguas antes de crearlas. Puedes confirmar sin miedo: la base de datos está vacía.

---

## Paso 4. Crea tu usuario y cierra la puerta a los demás

**Crear tu usuario:**

1. En el menú de la izquierda, entra en **Authentication** y luego en **Users**.
2. Pulsa **Add user** → **Create new user**.
3. Escribe tu correo y la contraseña con la que entrarás en la web.
4. Deja marcada la casilla **Auto Confirm User**.
5. Pulsa **Create user**.

**Impedir que otros se registren:**

1. En **Authentication**, busca **Sign In / Providers** (en algunas versiones está en *Providers* o *Settings*).
2. Desactiva **Allow new users to sign up**.
3. Pulsa **Save**.

Así nadie más puede crearse una cuenta. Y aunque alguien lo intentara, las reglas del paso 3 hacen que cada usuario solo vea sus propios libros.

---

## Paso 5. Conecta la web con Supabase

Necesitas dos datos de Supabase:

1. **La dirección del proyecto (Project URL).** Pulsa el botón **Connect** de la parte de arriba, o entra en **Project Settings** → **Data API**. Tiene esta forma: `https://abcdefghijk.supabase.co`
2. **La clave pública.** Entra en **Project Settings** → **API Keys**. Copia la **Publishable key** (empieza por `sb_publishable_`). Si tu proyecto solo muestra claves «legacy», copia la **anon public** (empieza por `eyJ`).

> ⚠️ **No copies nunca** la *Secret key* ni la *service_role*. Esas dan acceso total y no deben estar en la web.

Ahora abre `js/config.js` con el Bloc de notas y sustituye los dos valores de ejemplo, **dejando las comillas**:

```js
window.LIBROS_CONFIG = {
  supabaseUrl: "https://abcdefghijk.supabase.co",
  supabaseKey: "sb_publishable_xxxxxxxxxxxxxxxx"
};
```

Guarda el archivo. Si ahora haces doble clic en `index.html`, ya no verás el aviso de demostración, sino la pantalla de **Entrar**. Prueba con el correo y la contraseña del paso 4.

> La clave pública queda a la vista de cualquiera que mire el código de la web. Es normal y está pensada para eso: sin tu contraseña no permite leer ni escribir nada.

---

## Paso 6. Sube la web a GitHub

1. Entra en <https://github.com/new>.
2. **Repository name:** `libros`.
3. Elige **Public**. GitHub Pages gratis necesita que el repositorio sea público. Lo que se ve es el código de la web, **no tus libros**, que están en Supabase protegidos con tu contraseña.
4. Pulsa **Create repository**.
5. En la página que aparece, pulsa el enlace **uploading an existing file**.
6. Abre la carpeta de la web en tu ordenador, **selecciona todo su contenido** (`index.html`, `css`, `js`, `supabase`, `GUIA.md`) y **arrástralo** a la ventana de GitHub. Importante: arrastra lo que hay *dentro* de la carpeta, no la carpeta entera, para que `index.html` quede en la raíz.
7. Espera a que se suban todos y pulsa **Commit changes**.

---

## Paso 7. Publica la web con GitHub Pages

1. En tu repositorio `libros`, entra en **Settings** (arriba a la derecha).
2. En el menú de la izquierda, pulsa **Pages**.
3. En **Source** elige **Deploy from a branch**.
4. En **Branch** elige **main** y la carpeta **/ (root)**. Pulsa **Save**.
5. Espera uno o dos minutos y recarga la página. Arriba aparecerá: *«Your site is live at…»*.

Tu web estará en:

```
https://TU-USUARIO.github.io/libros/
```

Guárdala en favoritos. En el móvil puedes usar *Añadir a pantalla de inicio* para tenerla como una app.

**Último ajuste en Supabase:** en **Authentication** → **URL Configuration**, pon esa dirección en **Site URL** y pulsa **Save**. Así, si algún día pides recuperar la contraseña, el correo te llevará a tu web.

¡Listo! 🎉

---

## Uso diario

- **Añadir libro:** botón **+ Añadir libro**. Solo el título es obligatorio. Al escribir el autor o la serie te sugiere los que ya tienes, para que no queden escritos de dos formas.
- **Personajes:** en el formulario, **+ Añadir personaje** añade una fila con nombre y resumen. La ✕ la quita.
- **Buscar:** el buscador mira en título, autor, serie, sinopsis y personajes, sin importar tildes ni mayúsculas.
- **Filtros:** por autor, serie y año, y puedes cambiar el orden. **Limpiar** los quita todos.
- **Ficha:** al pulsar un libro ves todos sus datos y los demás libros de la misma serie.
- **Número en la serie:** admite decimales (por ejemplo `2.5` para una novela corta entre el 2 y el 3).

### Importar tus libros electrónicos
1. Pulsa **Importar carpeta**.
2. Elige qué libros cuentan como leídos: los que llevan «leido» o «malo» en el nombre del archivo, todos los de la carpeta o ninguno.
3. Pulsa **Elegir carpeta…** y selecciona la carpeta (también lee las subcarpetas). El navegador te preguntará si quieres «subir» los archivos: en realidad no se sube nada, solo se leen en tu ordenador. Acepta.
4. Revisa la lista. Los libros que ya tenías aparecen desmarcados, para no duplicarlos.
5. Pulsa **Importar**.

Qué se rellena solo: título, autor, sinopsis y serie salen del propio epub; el año, la serie (si el epub no la trae) y «leído» o «malo» salen del nombre del archivo. «MALO» y «MUY MALO» van a **Mis notas**. Si algún dato no queda bien, corrígelo desde la ficha con **Editar**.

---

## Mantenimiento

### Copias de seguridad
Pulsa **Copia de seguridad** de vez en cuando (por ejemplo, una vez al mes). Se descarga un archivo `mis-libros-FECHA.json` con todos tus libros. Guárdalo en tu ordenador o en tu nube.

Con **Importar** puedes cargar uno de esos archivos. Ojo: importar **añade** los libros, no sustituye los que ya hay, así que si importas dos veces el mismo archivo tendrás duplicados.

### Si llevas más de una semana sin usarla
En el plan gratuito, Supabase **pausa** los proyectos que no se usan durante 7 días. Tus datos no se pierden. Si la web muestra un error al cargar:

1. Entra en <https://supabase.com/dashboard>.
2. Abre el proyecto `libros` y pulsa **Restore project**.
3. Espera unos minutos y recarga tu web.

### Cambiar algo de la web
Para editar un archivo directamente en GitHub: abre el archivo en tu repositorio, pulsa el icono del **lápiz** (✏️), haz el cambio y pulsa **Commit changes**. En uno o dos minutos la web se actualiza.

Si en el futuro vuelves a tener Claude y quieres añadir funciones, solo tienes que darle estos archivos.

### Cambiar la contraseña
En Supabase: **Authentication** → **Users** → los tres puntos junto a tu usuario → **Send password recovery**. Te llegará un correo con un enlace.

### Límites del plan gratuito
500 MB de base de datos. Un libro con sinopsis y personajes ocupa unos pocos KB, así que caben decenas de miles de libros.

---

## Si algo falla

| Lo que ves | Qué hacer |
|---|---|
| Sigue saliendo el aviso amarillo de «Modo demostración» | Revisa `js/config.js`: los dos valores deben estar entre comillas y sin los textos de ejemplo. |
| «No se pudo entrar: revisa el correo y la contraseña» | Comprueba que creaste el usuario (paso 4) con *Auto Confirm User* marcado. |
| «Error al cargar los libros… relation "libros" does not exist» | No se ejecutó el `esquema.sql`. Repite el paso 3. |
| Error al cargar tras días sin usarla | El proyecto está pausado. Mira «Si llevas más de una semana sin usarla». |
| La web de GitHub muestra «404» | Espera unos minutos. Si sigue, comprueba que `index.html` está en la raíz del repositorio y no dentro de una subcarpeta. |
| La web se ve sin estilos | Las carpetas `css` y `js` no se subieron bien. Súbelas de nuevo. |

---

## Actualización 1: «Leído», «Mis notas» e «Importar carpeta»

Si ya tenías la web funcionando antes de esta actualización:

1. **Supabase:** en **SQL Editor** → **New query**, pega el contenido de `supabase/actualizacion-1.sql` y pulsa **Run**. Debe salir «Success. No rows returned».
2. **GitHub:** en tu repositorio `libros`, pulsa **Add file** → **Upload files** y arrastra el *contenido* de la carpeta de la actualización. **No** incluye `js/config.js`, así que tus claves no se tocan. Pulsa **Commit changes**.
3. Espera un par de minutos, abre tu web y pulsa **Ctrl + F5**.

## Actualización 2: cinco fichas por fila, «Lista de deseos» y borrar varios a la vez

1. **Supabase:** en **SQL Editor** → **New query**, pega el contenido de `supabase/actualizacion-2.sql` y pulsa **Run**. Debe salir «Success. No rows returned». (Si el texto aparece traducido al español, desactiva el traductor de Chrome antes de pulsar Run.)
2. **GitHub:** en tu repositorio `libros`, pulsa **Add file** → **Upload files** y arrastra el *contenido* de la carpeta `actualizacion-2`. **No** incluye `js/config.js`, así que tus claves no se tocan. Pulsa **Commit changes**.
3. Espera un par de minutos, abre tu web y pulsa **Ctrl + F5**.

Qué trae:

- **Cinco fichas por fila** en pantallas anchas (en pantallas más pequeñas y en el móvil se colocan solas en menos columnas).
- **Lista de deseos:** arriba hay dos pestañas, «Mi biblioteca» y «Lista de deseos». Para apuntar un libro que quieres y no tienes, entra en «Lista de deseos» y pulsa **+ Añadir libro**. Cuando lo consigas, abre su ficha y pulsa **Ya lo tengo**. Si importas una carpeta y uno de los libros estaba en la lista de deseos, pasa solo a tu biblioteca.
- **Borrar varios a la vez:** pulsa **Seleccionar varios**, toca las fichas que quieras (se marcan con ✓) y pulsa **Borrar**. Antes de borrar, la web te enseña la lista y te pide confirmación. En la lista de deseos también puedes pasar varios a tu biblioteca de una vez con **Ya los tengo**.

