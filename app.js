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
      leido: l.leido === true || l.leido === "true" || l.leido === "on",
      deseado: l.deseado === true || l.deseado === "true" || l.deseado === "on",
      notas: txt(l.notas),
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
      autor: "J. R. R. Tolkien", anio: 1954, leido: true,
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
      autor: "Miguel de Cervantes", anio: 1605, leido: true, notas: "Releer algún día.",
      sinopsis: "Un hidalgo manchego enloquece de tanto leer libros de caballerías y sale a recorrer los caminos como caballero andante.",
      personajes: [
        { nombre: "Don Quijote", resumen: "Alonso Quijano, hidalgo que se cree caballero andante." },
        { nombre: "Sancho Panza", resumen: "Labrador que lo acompaña como escudero." },
      ],
    },
    {
      titulo: "El retorno del Rey", serie: "El Señor de los Anillos", numero_serie: 3,
      autor: "J. R. R. Tolkien", anio: 1955, deseado: true, notas: "Buscar la edición de bolsillo.",
      sinopsis: "Última parte de la historia: la guerra por la Tierra Media llega a su fin.",
      personajes: [],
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
    async borrarVarios(ids) {
      const quitar = new Set(ids.map(String));
      this.escribir(this.leer().filter((l) => !quitar.has(String(l.id))));
    },
    async cambiarVarios(ids, cambios) {
      const elegidos = new Set(ids.map(String));
      this.escribir(this.leer().map((l) => (elegidos.has(String(l.id)) ? { ...l, ...cambios } : l)));
    },
  };

  const COLUMNAS = "id,titulo,serie,numero_serie,autor,anio,sinopsis,personajes,leido,notas,deseado";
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
    // De 200 en 200 para no hacer peticiones demasiado largas.
    async borrarVarios(ids) {
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await sb.from("libros").delete().in("id", ids.slice(i, i + 200));
        if (error) throw error;
      }
    },
    async cambiarVarios(ids, cambios) {
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await sb.from("libros").update(cambios).in("id", ids.slice(i, i + 200));
        if (error) throw error;
      }
    },
  };

  const datos = MODO_DEMO ? datosDemo : datosSupabase;

  // ---------- Estado ----------
  let libros = [];
  const FILTROS_VACIOS = { texto: "", autor: "", serie: "", anio: "", estado: "", orden: "titulo" };
  const filtros = { ...FILTROS_VACIOS };
  let listaActual = "biblioteca";   // "biblioteca" o "deseos"
  let modoSeleccion = false;
  const seleccion = new Set();      // ids de los libros marcados

  async function recargar() {
    libros = await datos.listar();
  }

  const esDeseo = (l) => l.deseado === true;
  const deLaLista = (cual) => libros.filter((l) => esDeseo(l) === (cual === "deseos"));
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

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

  function unicos(campo, lista = libros) {
    return [...new Set(lista.map((l) => l[campo]).filter((v) => v !== null && v !== undefined && v !== ""))];
  }

  function vistaLista(cual = "biblioteca") {
    if (cual !== listaActual) {
      // Al cambiar de lista se empieza de cero: sin filtros ni selección.
      Object.assign(filtros, FILTROS_VACIOS);
      modoSeleccion = false;
      seleccion.clear();
    }
    listaActual = cual;
    const deseos = cual === "deseos";
    const propios = deLaLista(cual);
    const autores = unicos("autor", propios).sort(comparar);
    const series = unicos("serie", propios).sort(comparar);
    const anios = unicos("anio", propios).sort((a, b) => b - a);
    const nBib = deLaLista("biblioteca").length;
    const nDes = deLaLista("deseos").length;

    app.innerHTML = `
      <nav class="pestanas" aria-label="Listas">
        <a href="#/" class="pestana${deseos ? "" : " activa"}">📚 Mi biblioteca <span class="cuenta">${nBib}</span></a>
        <a href="#/deseos" class="pestana pestana-deseos${deseos ? " activa" : ""}">★ Lista de deseos <span class="cuenta">${nDes}</span></a>
      </nav>
      ${deseos ? `<p class="suave explicacion">Libros que quieres leer pero todavía no tienes. Cuando consigas uno, ábrelo y pulsa «Ya lo tengo».</p>` : ""}
      <section class="filtros${deseos ? " filtros-deseos" : ""}">
        <input type="search" id="f-texto" placeholder="Buscar por título, autor, serie, sinopsis, personaje o notas…"
               value="${esc(filtros.texto)}" aria-label="Buscar">
        <select id="f-autor" aria-label="Autor">${opciones(autores, filtros.autor, "Todos los autores")}</select>
        <select id="f-serie" aria-label="Serie">${opciones(series, filtros.serie, "Todas las series")}</select>
        <select id="f-anio" aria-label="Año">${opciones(anios, filtros.anio, "Todos los años")}</select>
        ${deseos ? "" : `<select id="f-estado" aria-label="Leído o pendiente">
          <option value="">Leídos y pendientes</option>
          <option value="leido">Solo leídos</option>
          <option value="pendiente">Solo pendientes</option>
        </select>`}
        <select id="f-orden" aria-label="Ordenar">
          <option value="titulo">Ordenar por título</option>
          <option value="autor">Ordenar por autor</option>
          <option value="serie">Ordenar por serie</option>
          <option value="anio">Más antiguos primero</option>
          <option value="anio-desc">Más recientes primero</option>
        </select>
        <button type="button" id="f-limpiar" class="boton boton-suave">Limpiar</button>
      </section>
      <div class="barra-lista">
        <p id="contador" class="suave"></p>
        <button type="button" id="btn-seleccionar" class="boton boton-suave">☑ Seleccionar varios</button>
      </div>
      <section id="resultados" class="rejilla"></section>
      <div id="barra-sel" class="barra-seleccion" hidden>
        <p class="sel-n"><strong id="sel-n">0</strong> <span id="sel-txt">seleccionados</span></p>
        <div class="sel-botones">
          <button type="button" id="sel-todos" class="boton">Marcar todos los que se ven</button>
          <button type="button" id="sel-ninguno" class="boton">Desmarcar</button>
          ${deseos ? `<button type="button" id="sel-mover" class="boton boton-principal">✓ Ya los tengo</button>` : ""}
          <button type="button" id="sel-borrar" class="boton boton-peligro">🗑 Borrar</button>
          <button type="button" id="sel-cerrar" class="boton boton-suave">Terminar</button>
        </div>
      </div>`;

    document.getElementById("f-orden").value = filtros.orden;
    if (!deseos) document.getElementById("f-estado").value = filtros.estado;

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
    if (!deseos) enlazar("f-estado", "estado");
    enlazar("f-orden", "orden");
    document.getElementById("f-limpiar").addEventListener("click", () => {
      Object.assign(filtros, FILTROS_VACIOS);
      vistaLista(cual);
    });

    // ----- Selección de varios libros -----
    const caja = document.getElementById("resultados");
    document.getElementById("btn-seleccionar").addEventListener("click", () => cambiarModoSeleccion(!modoSeleccion));
    document.getElementById("sel-cerrar").addEventListener("click", () => cambiarModoSeleccion(false));
    caja.addEventListener("click", (e) => {
      if (!modoSeleccion) return;
      const tarjeta = e.target.closest(".libro");
      if (!tarjeta) return;
      e.preventDefault();
      const id = tarjeta.dataset.id;
      if (seleccion.has(id)) seleccion.delete(id); else seleccion.add(id);
      tarjeta.classList.toggle("seleccionado", seleccion.has(id));
      tarjeta.setAttribute("aria-pressed", seleccion.has(id));
      contarSeleccion();
    });
    document.getElementById("sel-todos").addEventListener("click", () => {
      caja.querySelectorAll(".libro").forEach((t) => { seleccion.add(t.dataset.id); t.classList.add("seleccionado"); t.setAttribute("aria-pressed", "true"); });
      contarSeleccion();
    });
    document.getElementById("sel-ninguno").addEventListener("click", () => {
      seleccion.clear();
      caja.querySelectorAll(".libro").forEach((t) => { t.classList.remove("seleccionado"); t.setAttribute("aria-pressed", "false"); });
      contarSeleccion();
    });
    document.getElementById("sel-borrar").addEventListener("click", confirmarBorrarVarios);
    if (deseos) document.getElementById("sel-mover").addEventListener("click", pasarABiblioteca);

    pintarResultados();
    cambiarModoSeleccion(modoSeleccion);
  }

  function cambiarModoSeleccion(activo) {
    modoSeleccion = activo;
    if (!activo) seleccion.clear();
    const btn = document.getElementById("btn-seleccionar");
    btn.textContent = activo ? "✕ Dejar de seleccionar" : "☑ Seleccionar varios";
    btn.classList.toggle("activo", activo);
    document.getElementById("barra-sel").hidden = !activo;
    const caja = document.getElementById("resultados");
    caja.classList.toggle("seleccionando", activo);
    caja.querySelectorAll(".libro").forEach((t) => {
      t.classList.toggle("seleccionado", seleccion.has(t.dataset.id));
      if (activo) t.setAttribute("aria-pressed", seleccion.has(t.dataset.id)); else t.removeAttribute("aria-pressed");
    });
    document.body.classList.toggle("con-barra-seleccion", activo);
    contarSeleccion();
  }

  function contarSeleccion() {
    const n = seleccion.size;
    const elN = document.getElementById("sel-n");
    if (!elN) return;
    elN.textContent = n;
    document.getElementById("sel-txt").textContent = n === 1 ? "libro seleccionado" : "libros seleccionados";
    document.getElementById("sel-borrar").disabled = n === 0;
    const mover = document.getElementById("sel-mover");
    if (mover) mover.disabled = n === 0;
  }

  function librosSeleccionados() {
    return libros.filter((l) => seleccion.has(String(l.id)));
  }

  // Ventana de confirmación para borrar varios libros a la vez.
  function confirmarBorrarVarios() {
    const elegidos = librosSeleccionados().sort((a, b) => comparar(a.titulo, b.titulo));
    if (!elegidos.length) return;
    const muestra = elegidos.slice(0, 8);
    const fondo = document.createElement("div");
    fondo.className = "dialogo-fondo";
    fondo.innerHTML = `
      <div class="tarjeta dialogo" role="alertdialog" aria-modal="true" aria-labelledby="dlg-titulo">
        <h2 id="dlg-titulo">¿Borrar ${plural(elegidos.length, "libro", "libros")}?</h2>
        <ul class="dialogo-lista">${muestra.map((l) => `<li>${esc(l.titulo)}${l.autor ? ` <span class="suave">· ${esc(l.autor)}</span>` : ""}</li>`).join("")}
          ${elegidos.length > muestra.length ? `<li class="suave">… y ${elegidos.length - muestra.length} más</li>` : ""}</ul>
        <p><strong>No se puede deshacer.</strong> Si quieres tenerlos guardados por si acaso, cancela y pulsa antes «Copia de seguridad».</p>
        <div class="acciones">
          <button type="button" id="dlg-si" class="boton boton-peligro-lleno">Sí, borrar ${plural(elegidos.length, "libro", "libros")}</button>
          <button type="button" id="dlg-no" class="boton">Cancelar</button>
        </div>
      </div>`;
    document.body.appendChild(fondo);
    const cerrar = () => { fondo.remove(); document.removeEventListener("keydown", teclado); };
    const teclado = (e) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("keydown", teclado);
    fondo.addEventListener("click", (e) => { if (e.target === fondo) cerrar(); });
    document.getElementById("dlg-no").addEventListener("click", cerrar);
    document.getElementById("dlg-no").focus();
    document.getElementById("dlg-si").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "Borrando…";
      try {
        await datos.borrarVarios(elegidos.map((l) => l.id));
        await recargar();
        cerrar();
        avisar(`${plural(elegidos.length, "libro borrado", "libros borrados")}.`);
        modoSeleccion = false;
        seleccion.clear();
        vistaLista(listaActual);
      } catch (err) {
        btn.disabled = false; btn.textContent = "Reintentar";
        avisar("No se pudo borrar: " + (err.message || err), "error");
      }
    });
  }

  async function pasarABiblioteca(e) {
    const elegidos = librosSeleccionados();
    if (!elegidos.length) return;
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await datos.cambiarVarios(elegidos.map((l) => l.id), { deseado: false });
      await recargar();
      avisar(`${plural(elegidos.length, "libro pasado", "libros pasados")} a tu biblioteca.`);
      modoSeleccion = false;
      seleccion.clear();
      vistaLista("deseos");
    } catch (err) {
      btn.disabled = false;
      avisar("No se pudo cambiar: " + (err.message || err), "error");
    }
  }

  function filtrarYOrdenar() {
    const t = normal(filtros.texto.trim());
    let r = deLaLista(listaActual).filter((l) => {
      if (filtros.autor && l.autor !== filtros.autor) return false;
      if (filtros.serie && l.serie !== filtros.serie) return false;
      if (filtros.anio && String(l.anio) !== String(filtros.anio)) return false;
      if (filtros.estado === "leido" && !l.leido) return false;
      if (filtros.estado === "pendiente" && l.leido) return false;
      if (!t) return true;
      const pj = (l.personajes || []).map((p) => p.nombre + " " + p.resumen).join(" ");
      return normal([l.titulo, l.autor, l.serie, l.sinopsis, l.notas, pj].join(" ")).includes(t);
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

  function etiquetaEstado(l) {
    if (esDeseo(l)) return `<span class="etiqueta etiqueta-deseo">★ Lo quiero</span>`;
    return l.leido ? `<span class="etiqueta etiqueta-leido">✓ Leído</span>` : `<span class="etiqueta">Pendiente</span>`;
  }

  function pintarResultados() {
    const deseos = listaActual === "deseos";
    const total = deLaLista(listaActual).length;
    const r = filtrarYOrdenar();
    const cont = document.getElementById("contador");
    const caja = document.getElementById("resultados");
    cont.textContent = total === 0 ? "" :
      r.length === total ? plural(total, "libro", "libros") :
      `${r.length} de ${plural(total, "libro", "libros")}`;
    document.getElementById("btn-seleccionar").hidden = total === 0;

    // Solo cuentan como seleccionados los libros que se ven en pantalla.
    const visibles = new Set(r.map((l) => String(l.id)));
    for (const id of [...seleccion]) if (!visibles.has(id)) seleccion.delete(id);
    contarSeleccion();

    if (total === 0) {
      caja.innerHTML = deseos
        ? `<div class="vacio"><p>Tu lista de deseos está vacía.<br>Apunta aquí los libros que quieres leer y todavía no tienes.</p><a href="#/nuevo/deseo" class="boton boton-principal">+ Añadir a la lista de deseos</a></div>`
        : `<div class="vacio"><p>Todavía no hay libros.</p><a href="#/nuevo" class="boton boton-principal">Añadir el primero</a></div>`;
      return;
    }
    if (r.length === 0) {
      caja.innerHTML = `<div class="vacio"><p>Ningún libro coincide con la búsqueda.</p></div>`;
      return;
    }
    caja.innerHTML = r.map((l, i) => {
      const id = String(l.id);
      const marcado = seleccion.has(id);
      return `
      <a class="tarjeta libro${marcado ? " seleccionado" : ""}" href="#/libro/${encodeURIComponent(l.id)}" data-id="${esc(id)}"${modoSeleccion ? ` aria-pressed="${marcado}"` : ""} style="--tono:${tono(l)};--i:${Math.min(i, 20)}">
        <span class="inicial" aria-hidden="true">${esc(inicialTitulo(l.titulo))}</span>
        <span class="casilla-sel" aria-hidden="true"></span>
        <h2>${esc(l.titulo)}</h2>
        ${l.serie ? `<p class="serie">${esc(textoSerie(l))}</p>` : ""}
        <p class="autor">${esc(l.autor || "Autor desconocido")}${l.anio ? ` · ${esc(l.anio)}` : ""}</p>
        <p class="etiquetas">${etiquetaEstado(l)}${l.notas ? `<span class="etiqueta etiqueta-nota" title="${esc(l.notas)}">${esc(l.notas.length > 24 ? l.notas.slice(0, 22) + "…" : l.notas)}</span>` : ""}</p>
      </a>`;
    }).join("");
  }

  function buscar(id) {
    return libros.find((l) => String(l.id) === String(id));
  }

  function vistaFicha(id) {
    const l = buscar(id);
    if (!l) { app.innerHTML = `<p class="vacio">No se encontró el libro. <a href="#/">Volver a la lista</a></p>`; return; }
    const pj = l.personajes || [];
    const deseo = esDeseo(l);
    const volver = deseo ? "#/deseos" : "#/";
    const otrosDeSerie = l.serie
      ? libros.filter((o) => o.serie === l.serie && o.id !== l.id)
          .sort((a, b) => (a.numero_serie ?? 0) - (b.numero_serie ?? 0))
      : [];

    app.innerHTML = `
      <p><a href="${volver}" class="volver">← Volver a ${deseo ? "la lista de deseos" : "la lista"}</a></p>
      <article class="tarjeta ficha" style="--tono:${tono(l)}">
        <h1>${esc(l.titulo)}</h1>
        <dl class="datos">
          ${l.autor ? `<div><dt>Autor</dt><dd>${esc(l.autor)}</dd></div>` : ""}
          ${l.serie ? `<div><dt>Serie</dt><dd>${esc(textoSerie(l))}</dd></div>` : ""}
          ${l.anio ? `<div><dt>Año de publicación</dt><dd>${esc(l.anio)}</dd></div>` : ""}
          ${deseo ? `<div><dt>Estado</dt><dd><span class="etiqueta etiqueta-deseo etiqueta-grande">★ En mi lista de deseos</span></dd></div>`
          : `<div><dt>Estado</dt><dd>
            <button type="button" id="btn-estado" class="etiqueta etiqueta-boton ${l.leido ? "etiqueta-leido" : ""}" title="Pulsa para cambiar">
              ${l.leido ? "✓ Leído" : "Pendiente"}
            </button></dd></div>`}
        </dl>
        ${l.notas ? `<h2>Mis notas</h2>${parrafos(l.notas)}` : ""}
        <h2>Sinopsis</h2>
        ${l.sinopsis ? parrafos(l.sinopsis) : `<p class="suave">Sin sinopsis.</p>`}
        <h2>Personajes</h2>
        ${pj.length ? `<ul class="personajes">${pj.map((p) => `
            <li><span class="inicial" aria-hidden="true">${esc((p.nombre || "?").trim().charAt(0).toUpperCase())}</span><strong>${esc(p.nombre || "Sin nombre")}</strong>${p.resumen ? `<div>${parrafos(p.resumen)}</div>` : ""}</li>`).join("")}</ul>`
          : `<p class="suave">Sin personajes.</p>`}
        ${otrosDeSerie.length ? `<h2>Más de la serie</h2><ul class="serie-lista">${otrosDeSerie.map((o) =>
            `<li><a href="#/libro/${encodeURIComponent(o.id)}">${o.numero_serie != null ? esc(o.numero_serie) + ". " : ""}${esc(o.titulo)}</a>${esDeseo(o) ? ` <span class="suave">(en la lista de deseos)</span>` : ""}</li>`).join("")}</ul>` : ""}
        <div class="acciones">
          ${deseo ? `<button type="button" id="btn-tengo" class="boton boton-principal">✓ Ya lo tengo: pasar a mi biblioteca</button>` : ""}
          <a href="#/editar/${encodeURIComponent(l.id)}" class="boton${deseo ? "" : " boton-principal"}">Editar</a>
          <button type="button" id="btn-borrar" class="boton boton-peligro">Borrar</button>
        </div>
        <div id="confirmar" class="confirmar" hidden>
          <p>¿Seguro que quieres borrar «${esc(l.titulo)}»? No se puede deshacer.</p>
          <button type="button" id="btn-si" class="boton boton-peligro">Sí, borrar</button>
          <button type="button" id="btn-no" class="boton">Cancelar</button>
        </div>
      </article>`;

    if (deseo) document.getElementById("btn-tengo").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      try {
        await datos.guardar({ deseado: false }, l.id);
        await recargar();
        avisar("¡Bien! Ya está en tu biblioteca.");
        vistaFicha(id);
      } catch (err) {
        e.currentTarget.disabled = false;
        avisar("No se pudo cambiar: " + (err.message || err), "error");
      }
    });

    if (!deseo) document.getElementById("btn-estado").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      try {
        await datos.guardar({ leido: !l.leido }, l.id);
        await recargar();
        avisar(!l.leido ? "Marcado como leído." : "Marcado como pendiente.");
        vistaFicha(id);
      } catch (err) {
        e.currentTarget.disabled = false;
        avisar("No se pudo cambiar: " + (err.message || err), "error");
      }
    });

    const conf = document.getElementById("confirmar");
    document.getElementById("btn-borrar").addEventListener("click", () => { conf.hidden = false; });
    document.getElementById("btn-no").addEventListener("click", () => { conf.hidden = true; });
    document.getElementById("btn-si").addEventListener("click", async (e) => {
      e.target.disabled = true;
      try {
        await datos.borrar(l.id);
        await recargar();
        avisar("Libro borrado.");
        location.hash = volver;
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

  function vistaFormulario(id, comoDeseo = false) {
    const l = id ? buscar(id) : { titulo: "", serie: "", numero_serie: "", autor: "", anio: "", sinopsis: "", personajes: [], leido: false, notas: "", deseado: comoDeseo };
    if (!l) { app.innerHTML = `<p class="vacio">No se encontró el libro. <a href="#/">Volver a la lista</a></p>`; return; }

    const sugerencias = (campo) => unicos(campo).sort(comparar).map((v) => `<option value="${esc(v)}">`).join("");

    app.innerHTML = `
      <p><a href="${id ? "#/libro/" + encodeURIComponent(id) : comoDeseo ? "#/deseos" : "#/"}" class="volver">← Cancelar</a></p>
      <section class="tarjeta">
        <h1 id="form-titulo">${id ? "Editar libro" : comoDeseo ? "Añadir a la lista de deseos" : "Añadir libro"}</h1>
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
          <label class="casilla casilla-deseo">
            <input type="checkbox" name="deseado"${esDeseo(l) ? " checked" : ""}> ★ Lista de deseos: lo quiero leer, pero todavía no lo tengo
          </label>
          <label class="casilla">
            <input type="checkbox" name="leido"${l.leido ? " checked" : ""}> Ya lo he leído
          </label>
          <label>Mis notas
            <textarea name="notas" rows="3" placeholder="Tu opinión, si te gustó, a quién se lo prestaste…">${esc(l.notas)}</textarea>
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
        leido: f.get("leido") === "on", deseado: f.get("deseado") === "on", notas: f.get("notas"),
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

    if (!id) {
      app.querySelector('input[name="deseado"]').addEventListener("change", (e) => {
        document.getElementById("form-titulo").textContent = e.target.checked ? "Añadir a la lista de deseos" : "Añadir libro";
      });
    }
    app.querySelector('input[name="titulo"]').focus();
  }


  // ---------- Importar desde una carpeta de libros electrónicos ----------
  function claveLibro(l) {
    return normal(l.titulo) + "|" + normal(l.autor);
  }

  function vistaImportar() {
    app.innerHTML = `
      <p><a href="#/" class="volver">← Volver a la lista</a></p>
      <section class="tarjeta importar">
        <h1>Importar libros electrónicos</h1>
        <p>Elige una carpeta con tus libros en formato <strong>epub</strong> (también lee las subcarpetas).
           Los libros <strong>no se suben</strong> a ningún sitio: la web solo lee en tu ordenador su título, autor,
           sinopsis, serie y año, y te enseña la lista para que la revises antes de guardarla.</p>
        <div class="formulario">
          <label>¿Cuáles están leídos?
            <select id="imp-leido">
              <option value="nombre">Los que tienen «leido» o «malo» en el nombre del archivo</option>
              <option value="todos">Todos los de esta carpeta</option>
              <option value="ninguno">Ninguno</option>
            </select>
          </label>
          <label class="boton boton-principal elegir-carpeta" for="imp-carpeta">📁 Elegir carpeta…</label>
          <input type="file" id="imp-carpeta" webkitdirectory directory multiple hidden>
        </div>
        <div id="imp-progreso" class="progreso" hidden>
          <div class="barra"><div id="imp-barra"></div></div>
          <p id="imp-texto" class="suave"></p>
        </div>
        <div id="imp-resultado"></div>
      </section>`;

    const entrada = document.getElementById("imp-carpeta");
    entrada.addEventListener("change", async () => {
      const archivos = [...entrada.files];
      if (!archivos.length) return;
      if (!window.JSZip || !window.LeerEpubs) {
        avisar("No se pudo cargar el lector de epub. Recarga la página.", "error");
        return;
      }
      const modo = document.getElementById("imp-leido").value;
      const prog = document.getElementById("imp-progreso");
      const barra = document.getElementById("imp-barra");
      const texto = document.getElementById("imp-texto");
      const resultado = document.getElementById("imp-resultado");
      resultado.innerHTML = "";
      prog.hidden = false;
      texto.textContent = "Leyendo libros…";

      const { libros: leidos, ignorados, errores } = await window.LeerEpubs.analizar(archivos, (h, t) => {
        barra.style.width = Math.round((h / t) * 100) + "%";
        texto.textContent = `Leyendo libros… ${h} de ${t}`;
      });
      prog.hidden = true;
      entrada.value = "";

      if (modo === "todos") leidos.forEach((l) => { l.leido = true; });
      if (modo === "ninguno") leidos.forEach((l) => { l.leido = false; });

      const existentes = new Map(libros.map((l) => [claveLibro(l), l]));
      const vistos = new Set();
      for (const l of leidos) {
        const k = claveLibro(l);
        const ya = existentes.get(k);
        l._deseo = ya && esDeseo(ya) && !vistos.has(k) ? ya : null;
        l._duplicado = vistos.has(k) ? "Repetido en la carpeta" : ya && !l._deseo ? "Ya está en tu biblioteca" : null;
        vistos.add(k);
      }
      pintarRevision(leidos, ignorados, errores);
    });
  }

  function pintarRevision(lista, ignorados, errores) {
    const resultado = document.getElementById("imp-resultado");
    if (!lista.length) {
      resultado.innerHTML = `<p class="error">No se encontró ningún archivo epub en esa carpeta.</p>`;
      return;
    }
    const nuevos = lista.filter((l) => !l._duplicado).length;
    resultado.innerHTML = `
      <h2>Revisa la lista</h2>
      <p>Se han encontrado <strong>${lista.length}</strong> libros${nuevos < lista.length ? `, de los que <strong>${lista.length - nuevos}</strong> ya estaban y se saltarán` : ""}.
         ${ignorados ? `Se han ignorado ${ignorados} archivos que no son epub.` : ""}
         Desmarca los que no quieras importar. Después podrás corregir cualquier dato desde la ficha del libro.</p>
      ${errores.length ? `<details class="suave"><summary>${errores.length} archivos no se pudieron leer por dentro (se importan con los datos del nombre)</summary><ul>${errores.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></details>` : ""}
      <div class="acciones">
        <button type="button" id="imp-guardar" class="boton boton-principal">Importar <span id="imp-n">${nuevos}</span> libros</button>
        <button type="button" id="imp-todos" class="boton">Marcar todos</button>
        <button type="button" id="imp-nada" class="boton">Desmarcar todos</button>
      </div>
      <div class="tabla-contenedor">
        <table class="tabla">
          <thead><tr><th></th><th>Título</th><th>Autor</th><th>Serie</th><th>Año</th><th>Leído</th><th>Notas</th><th>Sinopsis</th></tr></thead>
          <tbody>${lista.map((l, i) => `
            <tr class="${l._duplicado ? "repetido" : ""}" title="${esc(l._archivo)}">
              <td><input type="checkbox" class="imp-sel" data-i="${i}"${l._duplicado ? "" : " checked"} aria-label="Importar"></td>
              <td>${esc(l.titulo)}${l._duplicado ? `<br><small class="suave">${esc(l._duplicado)}</small>` : ""}${l._deseo ? `<br><small class="aviso-deseo">★ Estaba en tu lista de deseos: pasará a tu biblioteca</small>` : ""}</td>
              <td>${esc(l.autor || "")}</td>
              <td>${esc(l.serie || "")}${l.serie && l.numero_serie != null ? ` <small class="suave">nº ${esc(l.numero_serie)}</small>` : ""}</td>
              <td>${esc(l.anio || "")}</td>
              <td>${l.leido ? "✓" : ""}</td>
              <td>${esc(l.notas || "")}</td>
              <td>${l.sinopsis ? "Sí" : `<span class="suave">No</span>`}</td>
            </tr>`).join("")}</tbody>
        </table>
      </div>`;

    const contar = () => {
      const n = resultado.querySelectorAll(".imp-sel:checked").length;
      document.getElementById("imp-n").textContent = n;
      document.getElementById("imp-guardar").disabled = n === 0;
    };
    resultado.addEventListener("change", (e) => { if (e.target.classList.contains("imp-sel")) contar(); });
    document.getElementById("imp-todos").addEventListener("click", () => {
      resultado.querySelectorAll(".imp-sel").forEach((c) => { c.checked = true; }); contar();
    });
    document.getElementById("imp-nada").addEventListener("click", () => {
      resultado.querySelectorAll(".imp-sel").forEach((c) => { c.checked = false; }); contar();
    });
    contar();

    document.getElementById("imp-guardar").addEventListener("click", async (e) => {
      const marcados = [...resultado.querySelectorAll(".imp-sel:checked")].map((c) => lista[Number(c.dataset.i)]);
      if (!marcados.length) return;
      const nuevos = marcados.filter((l) => !l._deseo).map(limpiarLibro);
      const deseos = marcados.filter((l) => l._deseo);
      const elegidos = marcados;
      e.target.disabled = true;
      e.target.textContent = "Guardando…";
      try {
        if (nuevos.length) await datos.guardarVarios(nuevos);
        // Los que estaban en la lista de deseos: se pasan a la biblioteca
        // y se completan los datos que faltaban con los del epub.
        for (const l of deseos) {
          const viejo = l._deseo;
          const nuevo = limpiarLibro(l);
          const cambios = { deseado: false, leido: nuevo.leido || viejo.leido === true };
          for (const c of ["serie", "numero_serie", "anio", "sinopsis"]) {
            if ((viejo[c] === null || viejo[c] === undefined || viejo[c] === "") && nuevo[c] !== null) cambios[c] = nuevo[c];
          }
          await datos.guardar(cambios, viejo.id);
        }
        await recargar();
        avisar(`Importados ${elegidos.length} libros.`);
        location.hash = "#/";
      } catch (err) {
        e.target.disabled = false;
        e.target.textContent = "Reintentar";
        avisar("No se pudo importar: " + (err.message || err), "error");
      }
    });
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
    if (ruta[0] === "nuevo") return vistaFormulario(null, ruta[1] === "deseo" || listaActual === "deseos");
    if (ruta[0] === "deseos") return vistaLista("deseos");
    if (ruta[0] === "importar") return vistaImportar();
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
      if (/deseado/.test(err.message || "")) {
        app.innerHTML = `<p class="error">Falta un paso de la actualización 2: ejecuta en Supabase el archivo <strong>actualizacion-2.sql</strong> y recarga la página.</p>`;
        return;
      }
      app.innerHTML = `<p class="error">Error al cargar los libros: ${esc(err.message || err)}</p>
        <p class="suave">Si acabas de crear el proyecto, comprueba que ejecutaste el archivo esquema.sql (paso 3 de la guía).
        Si llevas tiempo sin usar la web, puede que Supabase haya pausado el proyecto: entra en supabase.com y pulsa «Restore».</p>`;
    }
  }

  iniciar();
})();
