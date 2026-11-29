/* ===============================================================
   Mis libros: lógica de la web
   No hace falta tocar este archivo para usar la web.
   =============================================================== */
(function () {
  "use strict";

  // ---------- Configuración y modo ----------
  const cfg = window.LIBROS_CONFIG || {};
  const MODO_DEMO =
    !cfg.supabaseUrl || !cfg.supabaseKey ||
    cfg.supabaseUrl.includes("TU-PROYECTO") || cfg.supabaseKey.includes("PEGA-AQUI");

  const sb = !MODO_DEMO && window.supabase
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey)
    : null;

  const app = document.getElementById("app");
  const menu = document.getElementById("menu");

  // ---------- Utilidades ----------
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const parrafos = (txt) => esc(txt).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  const normal = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const comparar = (a, b) => String(a ?? "").localeCompare(String(b ?? ""), "es", { sensitivity: "base", numeric: true });

  let temporizador;
  function avisar(texto, tipo = "ok") {
    const el = document.getElementById("mensaje");
    el.textContent = texto;
    el.className = "mensaje mensaje-" + tipo;
    el.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { el.hidden = true; }, 3500);
  }

  function limpiarLibro(l) {
    const num = (v) => (v === "" || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
    const txt = (v) => { const s = String(v ?? "").trim(); return s === "" ? null : s; };
    return {
      titulo: txt(l.titulo) || "Sin título",
      serie: txt(l.serie),
      numero_serie: num(l.numero_serie),
      autor: txt(l.autor),
      anio: num(l.anio) === null ? null : Math.trunc(num(l.anio)),
      sinopsis: txt(l.sinopsis),
      personajes: (Array.isArray(l.personajes) ? l.personajes : [])
        .map((p) => ({ nombre: String(p.nombre ?? "").trim(), resumen: String(p.resumen ?? "").trim() }))
        .filter((p) => p.nombre || p.resumen),
    };
  }

  // ---------- Acceso a datos ----------
  // Dos versiones con las mismas funciones: Supabase (real) y demo (navegador).
  const CLAVE_DEMO = "mis-libros-demo";

  const ejemplos = [
    {
      titulo: "La Comunidad del Anillo", serie: "El Señor de los Anillos", numero_serie: 1,
      autor: "J. R. R. Tolkien", anio: 1954,
      sinopsis: "Frodo Bolsón hereda un anillo que resulta ser el Anillo Único del Señor Oscuro Sauron. Para destruirlo, parte de la Comarca con un grupo de compañeros rumbo a Mordor.",
      personajes: [
        { nombre: "Frodo Bolsón", resumen: "Hobbit de la Comarca, portador del Anillo." },
        { nombre: "Gandalf", resumen: "Mago que guía a la Comunidad." },
        { nombre: "Aragorn", resumen: "Montaraz del Norte, heredero del trono de Gondor." },
      ],
    },
    {
      titulo: "Las dos torres", serie: "El Señor de los Anillos", numero_serie: 2,
      autor: "J. R. R. Tolkien", anio: 1954,
      sinopsis: "La Comunidad se ha dispersado. Frodo y Sam siguen hacia Mordor guiados por Gollum, mientras los demás se enfrentan a Saruman.",
      personajes: [
        { nombre: "Samsagaz Gamyi", resumen: "Jardinero y amigo leal de Frodo." },
        { nombre: "Gollum", resumen: "Antiguo portador del Anillo, obsesionado con recuperarlo." },
      ],
    },
    {
      titulo: "Don Quijote de la Mancha", serie: null, numero_serie: null,
      autor: "Miguel de Cervantes", anio: 1605,
      sinopsis: "Un hidalgo manchego enloquece de tanto leer libros de caballerías y sale a recorrer los caminos como caballero andante.",
      personajes: [
        { nombre: "Don Quijote", resumen: "Alonso Quijano, hidalgo que se cree caballero andante." },
        { nombre: "Sancho Panza", resumen: "Labrador que lo acompaña como escudero." },
      ],
    },
  ];

  const datosDemo = {
    leer() {
      try {
        const g = localStorage.getItem(CLAVE_DEMO);
        if (g) return JSON.parse(g);
      } catch (e) { /* sin almacenamiento */ }
      const lista = ejemplos.map((l, i) => ({ id: i + 1, ...l }));
      this.escribir(lista);
      return lista;
    },
    escribir(lista) {
      try { localStorage.setItem(CLAVE_DEMO, JSON.stringify(lista)); } catch (e) { /* sin almacenamiento */ }
    },
    async sesion() { return { demo: true }; },
    async entrar() { return { demo: true }; },
    async salir() {},
    async listar() { return this.leer(); },
    async guardar(libro, id) {
      const lista = this.leer();
      if (id) {
        const i = lista.findIndex((l) => String(l.id) === String(id));
        if (i < 0) throw new Error("No se encontró el libro.");
        lista[i] = { ...lista[i], ...libro };
        this.escribir(lista);
        return lista[i];
      }
      const nuevo = { id: lista.reduce((m, l) => Math.max(m, Number(l.id)), 0) + 1, ...libro };
      lista.push(nuevo);
      this.escribir(lista);
      return nuevo;
    },
    async guardarVarios(libros) {
      for (const l of libros) await this.guardar(l);
    },
    async borrar(id) {
      this.escribir(this.leer().filter((l) => String(l.id) !== String(id)));
    },
  };

  const COLUMNAS = "id,titulo,serie,numero_serie,autor,anio,sinopsis,personajes";
  const datosSupabase = {
    async sesion() {
      const { data } = await sb.auth.getSession();
      return data.session;
    },
    async entrar(email, clave) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password: clave });
      if (error) throw new Error("No se pudo entrar: revisa el correo y la contraseña.");
      return data.session;
    },
    async salir() { await sb.auth.signOut(); },
    async listar() {
      const todos = [];
      // Se piden de 1000 en 1000 por si la biblioteca crece mucho.
      for (let desde = 0; ; desde += 1000) {
        const { data, error } = await sb.from("libros").select(COLUMNAS).range(desde, desde + 999);
        if (error) throw error;
        todos.push(...data);
        if (data.length < 1000) break;
      }
      return todos;
    },
    async guardar(libro, id) {
      const q = id
        ? sb.from("libros").update(libro).eq("id", id)
        : sb.from("libros").insert(libro);
      const { data, error } = await q.select(COLUMNAS).single();
      if (error) throw error;
      return data;
    },
    async guardarVarios(libros) {
      for (let i = 0; i < libros.length; i += 200) {
        const { error } = await sb.from("libros").insert(libros.slice(i, i + 200));
        if (error) throw error;
      }
    },
    async borrar(id) {
      const { error } = await sb.from("libros").delete().eq("id", id);
      if (error) throw error;
    },
  };

  const datos = MODO_DEMO ? datosDemo : datosSupabase;

  // ---------- Estado ----------
  let libros = [];
  const filtros = { texto: "", autor: "", serie: "", anio: "", orden: "titulo" };

  async function recargar() {
    libros = await datos.listar();
  }

  // ---------- Vistas ----------
  function vistaEntrar(error) {
    menu.hidden = true;
    app.innerHTML = `
      <section class="tarjeta entrar">
        <h1>Entrar</h1>
        <p class="suave">Esta biblioteca es privada.</p>
        <form id="form-entrar" class="formulario">
          <label>Correo electrónico
            <input type="email" name="email" required autocomplete="username">
          </label>
          <label>Contraseña
            <input type="password" name="clave" required autocomplete="current-password">
          </label>
          ${error ? `<p class="error">${esc(error)}</p>` : ""}
          <button type="submit" class="boton boton-principal">Entrar</button>
        </form>
      </section>`;
    document.getElementById("form-entrar").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const btn = e.target.querySelector("button");
      btn.disabled = true; btn.textContent = "Entrando…";
      try {
        await datos.entrar(f.get("email"), f.get("clave"));
        await recargar();
        conectado = true;
        menu.hidden = false;
        mostrar();
      } catch (err) {
        vistaEntrar(err.message);
      }
    });
  }

  function opciones(valores, elegido, todos) {
    return `<option value="">${todos}</option>` + valores
      .map((v) => `<option value="${esc(v)}"${String(v) === String(elegido) ? " selected" : ""}>${esc(v)}</option>`)
      .join("");
  }

  function unicos(campo) {
    return [...new Set(libros.map((l) => l[campo]).filter((v) => v !== null && v !== undefined && v !== ""))];
  }

  function vistaLista() {
    const autores = unicos("autor").sort(comparar);
    const series = unicos("serie").sort(comparar);
    const anios = unicos("anio").sort((a, b) => b - a);

    app.innerHTML = `
      <section class="filtros">
        <input type="search" id="f-texto" placeholder="Buscar por título, autor, serie, sinopsis o personaje…"
               value="${esc(filtros.texto)}" aria-label="Buscar">
        <select id="f-autor" aria-label="Autor">${opciones(autores, filtros.autor, "Todos los autores")}</select>
        <select id="f-serie" aria-label="Serie">${opciones(series, filtros.serie, "Todas las series")}</select>
        <select id="f-anio" aria-label="Año">${opciones(anios, filtros.anio, "Todos los años")}</select>
        <select id="f-orden" aria-label="Ordenar">
          <option value="titulo">Ordenar por título</option>
          <option value="autor">Ordenar por autor</option>
          <option value="serie">Ordenar por serie</option>
          <option value="anio">Más antiguos primero</option>
          <option value="anio-desc">Más recientes primero</option>
        </select>
        <button type="button" id="f-limpiar" class="boton boton-suave">Limpiar</button>
      </section>
      <p id="contador" class="suave"></p>
      <section id="resultados" class="rejilla"></section>`;

    document.getElementById("f-orden").value = filtros.orden;

    const enlazar = (id, campo, evento = "change") => {
      document.getElementById(id).addEventListener(evento, (e) => {
        filtros[campo] = e.target.value;
        pintarResultados();
      });
    };
    enlazar("f-texto", "texto", "input");
    enlazar("f-autor", "autor");
    enlazar("f-serie", "serie");
    enlazar("f-anio", "anio");
    enlazar("f-orden", "orden");
    document.getElementById("f-limpiar").addEventListener("click", () => {
      Object.assign(filtros, { texto: "", autor: "", serie: "", anio: "", orden: "titulo" });
      vistaLista();
    });

    pintarResultados();
  }

  function filtrarYOrdenar() {
    const t = normal(filtros.texto.trim());
    let r = libros.filter((l) => {
      if (filtros.autor && l.autor !== filtros.autor) return false;
      if (filtros.serie && l.serie !== filtros.serie) return false;
      if (filtros.anio && String(l.anio) !== String(filtros.anio)) return false;
      if (!t) return true;
      const pj = (l.personajes || []).map((p) => p.nombre + " " + p.resumen).join(" ");
      return normal([l.titulo, l.autor, l.serie, l.sinopsis, pj].join(" ")).includes(t);
    });
    const porSerie = (a, b) => comparar(a.serie, b.serie) || (a.numero_serie ?? 0) - (b.numero_serie ?? 0) || comparar(a.titulo, b.titulo);
    const orden = {
      titulo: (a, b) => comparar(a.titulo, b.titulo),
      autor: (a, b) => comparar(a.autor, b.autor) || porSerie(a, b),
      serie: (a, b) => (!a.serie - !b.serie) || porSerie(a, b),
      anio: (a, b) => (a.anio ?? 99999) - (b.anio ?? 99999) || comparar(a.titulo, b.titulo),
      "anio-desc": (a, b) => (b.anio ?? -99999) - (a.anio ?? -99999) || comparar(a.titulo, b.titulo),
    }[filtros.orden] || ((a, b) => comparar(a.titulo, b.titulo));
    return r.sort(orden);
  }

  // Color propio para cada serie (o autor): el mismo texto siempre da el mismo color.
  function tono(l) {
    const base = normal(l.serie || l.autor || l.titulo);
    let h = 0;
    for (const c of base) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  }

  // Primera letra del título sin contar el artículo ("Las dos torres" → D)
  function inicialTitulo(t) {
    const limpio = String(t || "?").trim().replace(/^(el|la|los|las|un|una|unos|unas|lo|the|a|an)\s+/i, "");
    return (limpio || "?").charAt(0).toUpperCase();
  }

  function textoSerie(l) {
    if (!l.serie) return "";
    return l.numero_serie !== null && l.numero_serie !== undefined ? `${l.serie} · nº ${l.numero_serie}` : l.serie;
  }

  function pintarResultados() {
    const r = filtrarYOrdenar();
    const cont = document.getElementById("contador");
    const caja = document.getElementById("resultados");
    cont.textContent = libros.length === 0 ? "" :
      r.length === libros.length ? `${libros.length} ${libros.length === 1 ? "libro" : "libros"}` :
      `${r.length} de ${libros.length} libros`;

    if (libros.length === 0) {
      caja.innerHTML = `<div class="vacio"><p>Todavía no hay libros.</p><a href="#/nuevo" class="boton boton-principal">Añadir el primero</a></div>`;
      return;
    }
    if (r.length === 0) {
      caja.innerHTML = `<div class="vacio"><p>Ningún libro coincide con la búsqueda.</p></div>`;
      return;
    }
    caja.innerHTML = r.map((l, i) => `
      <a class="tarjeta libro" href="#/libro/${encodeURIComponent(l.id)}" style="--tono:${tono(l)};--i:${Math.min(i, 20)}">
        <span class="inicial" aria-hidden="true">${esc(inicialTitulo(l.titulo))}</span>
        <h2>${esc(l.titulo)}</h2>
        ${l.serie ? `<p class="serie">${esc(textoSerie(l))}</p>` : ""}
        <p class="autor">${esc(l.autor || "Autor desconocido")}${l.anio ? ` · ${esc(l.anio)}` : ""}</p>
      </a>`).join("");
  }

  function buscar(id) {
    return libros.find((l) => String(l.id) === String(id));
  }

  function vistaFicha(id) {
    const l = buscar(id);
    if (!l) { app.innerHTML = `<p class="vacio">No se encontró el libro. <a href="#/">Volver a la lista</a></p>`; return; }
    const pj = l.personajes || [];
    const otrosDeSerie = l.serie
      ? libros.filter((o) => o.serie === l.serie && o.id !== l.id)
          .sort((a, b) => (a.numero_serie ?? 0) - (b.numero_serie ?? 0))
      : [];

    app.innerHTML = `
      <p><a href="#/" class="volver">← Volver a la lista</a></p>
      <article class="tarjeta ficha" style="--tono:${tono(l)}">
        <h1>${esc(l.titulo)}</h1>
        <dl class="datos">
          ${l.autor ? `<div><dt>Autor</dt><dd>${esc(l.autor)}</dd></div>` : ""}
          ${l.serie ? `<div><dt>Serie</dt><dd>${esc(textoSerie(l))}</dd></div>` : ""}
          ${l.anio ? `<div><dt>Año de publicación</dt><dd>${esc(l.anio)}</dd></div>` : ""}
        </dl>
        <h2>Sinopsis</h2>
        ${l.sinopsis ? parrafos(l.sinopsis) : `<p class="suave">Sin sinopsis.</p>`}
        <h2>Personajes</h2>
        ${pj.length ? `<ul class="personajes">${pj.map((p) => `
            <li><span class="inicial" aria-hidden="true">${esc((p.nombre || "?").trim().charAt(0).toUpperCase())}</span><strong>${esc(p.nombre || "Sin nombre")}</strong>${p.resumen ? `<div>${parrafos(p.resumen)}</div>` : ""}</li>`).join("")}</ul>`
          : `<p class="suave">Sin personajes.</p>`}
        ${otrosDeSerie.length ? `<h2>Más de la serie</h2><ul class="serie-lista">${otrosDeSerie.map((o) =>
            `<li><a href="#/libro/${encodeURIComponent(o.id)}">${o.numero_serie != null ? esc(o.numero_serie) + ". " : ""}${esc(o.titulo)}</a></li>`).join("")}</ul>` : ""}
        <div class="acciones">
          <a href="#/editar/${encodeURIComponent(l.id)}" class="boton boton-principal">Editar</a>
          <button type="button" id="btn-borrar" class="boton boton-peligro">Borrar</button>
        </div>
        <div id="confirmar" class="confirmar" hidden>
          <p>¿Seguro que quieres borrar «${esc(l.titulo)}»? No se puede deshacer.</p>
          <button type="button" id="btn-si" class="boton boton-peligro">Sí, borrar</button>
          <button type="button" id="btn-no" class="boton">Cancelar</button>
        </div>
      </article>`;

    const conf = document.getElementById("confirmar");
    document.getElementById("btn-borrar").addEventListener("click", () => { conf.hidden = false; });
    document.getElementById("btn-no").addEventListener("click", () => { conf.hidden = true; });
    document.getElementById("btn-si").addEventListener("click", async (e) => {
      e.target.disabled = true;
      try {
        await datos.borrar(l.id);
        await recargar();
        avisar("Libro borrado.");
        location.hash = "#/";
      } catch (err) {
        e.target.disabled = false;
        avisar("No se pudo borrar: " + (err.message || err), "error");
      }
    });
  }

  function filaPersonaje(p = { nombre: "", resumen: "" }) {
    return `
      <div class="personaje">
        <input type="text" class="pj-nombre" placeholder="Nombre" value="${esc(p.nombre)}" aria-label="Nombre del personaje">
        <textarea class="pj-resumen" rows="2" placeholder="Resumen del personaje" aria-label="Resumen del personaje">${esc(p.resumen)}</textarea>
        <button type="button" class="boton boton-suave pj-quitar" title="Quitar personaje" aria-label="Quitar personaje">✕</button>
      </div>`;
  }

  function vistaFormulario(id) {
    const l = id ? buscar(id) : { titulo: "", serie: "", numero_serie: "", autor: "", anio: "", sinopsis: "", personajes: [] };
    if (!l) { app.innerHTML = `<p class="vacio">No se encontró el libro. <a href="#/">Volver a la lista</a></p>`; return; }

    const sugerencias = (campo) => unicos(campo).sort(comparar).map((v) => `<option value="${esc(v)}">`).join("");

    app.innerHTML = `
      <p><a href="${id ? "#/libro/" + encodeURIComponent(id) : "#/"}" class="volver">← Cancelar</a></p>
      <section class="tarjeta">
        <h1>${id ? "Editar libro" : "Añadir libro"}</h1>
        <form id="form-libro" class="formulario">
          <label>Título *
            <input type="text" name="titulo" required value="${esc(l.titulo)}">
          </label>
          <div class="dos-columnas">
            <label>Autor
              <input type="text" name="autor" list="lista-autores" value="${esc(l.autor)}">
            </label>
            <label>Año de publicación
              <input type="number" name="anio" step="1" value="${esc(l.anio)}">
            </label>
          </div>
          <div class="dos-columnas">
            <label>Serie
              <input type="text" name="serie" list="lista-series" value="${esc(l.serie)}" placeholder="Déjalo vacío si no es de una serie">
            </label>
            <label>Número en la serie
              <input type="number" name="numero_serie" step="any" min="0" value="${esc(l.numero_serie)}">
            </label>
          </div>
          <label>Sinopsis
            <textarea name="sinopsis" rows="6">${esc(l.sinopsis)}</textarea>
          </label>
          <fieldset>
            <legend>Personajes</legend>
            <div id="personajes">${(l.personajes || []).map(filaPersonaje).join("")}</div>
            <button type="button" id="btn-pj" class="boton">+ Añadir personaje</button>
          </fieldset>
          <div class="acciones">
            <button type="submit" class="boton boton-principal">Guardar</button>
          </div>
        </form>
        <datalist id="lista-autores">${sugerencias("autor")}</datalist>
        <datalist id="lista-series">${sugerencias("serie")}</datalist>
      </section>`;

    const caja = document.getElementById("personajes");
    document.getElementById("btn-pj").addEventListener("click", () => {
      caja.insertAdjacentHTML("beforeend", filaPersonaje());
      caja.lastElementChild.querySelector(".pj-nombre").focus();
    });
    caja.addEventListener("click", (e) => {
      if (e.target.classList.contains("pj-quitar")) e.target.closest(".personaje").remove();
    });

    document.getElementById("form-libro").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const libro = limpiarLibro({
        titulo: f.get("titulo"), autor: f.get("autor"), anio: f.get("anio"),
        serie: f.get("serie"), numero_serie: f.get("numero_serie"), sinopsis: f.get("sinopsis"),
        personajes: [...caja.querySelectorAll(".personaje")].map((d) => ({
          nombre: d.querySelector(".pj-nombre").value,
          resumen: d.querySelector(".pj-resumen").value,
        })),
      });
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = "Guardando…";
      try {
        const guardado = await datos.guardar(libro, id);
        await recargar();
        avisar("Libro guardado.");
        location.hash = "#/libro/" + encodeURIComponent(guardado.id);
      } catch (err) {
        btn.disabled = false; btn.textContent = "Guardar";
        avisar("No se pudo guardar: " + (err.message || err), "error");
      }
    });

    app.querySelector('input[name="titulo"]').focus();
  }

  // ---------- Copia de seguridad ----------
  document.getElementById("btn-exportar").addEventListener("click", () => {
    const copia = libros.map(({ id, ...resto }) => resto);
    const blob = new Blob([JSON.stringify(copia, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mis-libros-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    avisar(`Copia descargada (${copia.length} libros).`);
  });

  document.getElementById("input-importar").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    try {
      const contenido = JSON.parse(await archivo.text());
      if (!Array.isArray(contenido)) throw new Error("El archivo no es una copia de Mis libros.");
      const nuevos = contenido.map(limpiarLibro);
      await datos.guardarVarios(nuevos);
      await recargar();
      avisar(`Importados ${nuevos.length} libros.`);
      mostrar();
    } catch (err) {
      avisar("No se pudo importar: " + (err.message || err), "error");
    }
  });

  document.getElementById("btn-salir").addEventListener("click", async () => {
    await datos.salir();
    libros = [];
    if (MODO_DEMO) { avisar("En modo demostración no hay que salir."); return; }
    location.hash = "#/";
    vistaEntrar();
  });

  // ---------- Navegación ----------
  let conectado = false;

  function mostrar() {
    if (!conectado) return;
    const ruta = location.hash.replace(/^#\/?/, "").split("/");
    window.scrollTo(0, 0);
    if (ruta[0] === "libro" && ruta[1]) return vistaFicha(decodeURIComponent(ruta[1]));
    if (ruta[0] === "editar" && ruta[1]) return vistaFormulario(decodeURIComponent(ruta[1]));
    if (ruta[0] === "nuevo") return vistaFormulario(null);
    return vistaLista();
  }

  window.addEventListener("hashchange", mostrar);

  async function iniciar() {
    if (MODO_DEMO) document.getElementById("aviso-demo").hidden = false;
    if (!MODO_DEMO && !sb) {
      app.innerHTML = `<p class="error">No se pudo cargar Supabase. Revisa tu conexión a internet y recarga la página.</p>`;
      return;
    }
    if (sb) {
      sb.auth.onAuthStateChange((evento) => {
        if (evento === "SIGNED_OUT") { conectado = false; menu.hidden = true; vistaEntrar(); }
      });
    }
    try {
      const sesion = await datos.sesion();
      if (!sesion) return vistaEntrar();
      await recargar();
      conectado = true;
      menu.hidden = false;
      mostrar();
    } catch (err) {
      app.innerHTML = `<p class="error">Error al cargar los libros: ${esc(err.message || err)}</p>
        <p class="suave">Si acabas de crear el proyecto, comprueba que ejecutaste el archivo esquema.sql (paso 3 de la guía).
        Si llevas tiempo sin usar la web, puede que Supabase haya pausado el proyecto: entra en supabase.com y pulsa «Restore».</p>`;
    }
  }

  iniciar();
})();
