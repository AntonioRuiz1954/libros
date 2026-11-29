/* ===============================================================
   Mis libros: lectura de archivos EPUB para la importación.
   Todo ocurre en tu navegador: los libros no se suben a ningún
   sitio, solo se leen sus datos (título, autor, sinopsis…).
   =============================================================== */
(function () {
  "use strict";

  const normal = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const limpiarEspacios = (s) => String(s ?? "").replace(/[_\s]+/g, " ").trim();

  // Distancia entre dos palabras (para tolerar erratas como "Gimnez" / "Giménez")
  function distancia(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[a.length][b.length];
  }

  function palabraDeAutor(palabra, palabrasAutor) {
    const partes = normal(palabra).replace(/[.,]/g, "").split("-").filter(Boolean);
    if (!partes.length) return true;
    return partes.every((p) => palabrasAutor.some((a) => a === p || (p.length >= 5 && a.length >= 5 && distancia(a, p) <= 2)));
  }

  // "Cortazar, Julio" → "Julio Cortazar"
  function darVueltaNombre(n) {
    const m = String(n || "").match(/^([^,]+),\s*(.+)$/);
    return m ? `${m[2].trim()} ${m[1].trim()}` : String(n || "").trim();
  }

  // ---------- Lo que dice el nombre del archivo ----------
  function analizarNombre(nombre) {
    let base = limpiarEspacios(nombre.replace(/\.epub$/i, ""));
    const r = { leido: false, nota: null, anio: null, numero: null, prefijo: "", titulo: base, autorArchivo: null };

    const marca = base.match(/\s+(muy\s+malo|malo|le[ií]do)\s*$/i);
    if (marca) {
      const w = normal(marca[1]).replace(/\s+/g, " ");
      r.leido = true;
      if (w === "malo") r.nota = "Malo";
      if (w === "muy malo") r.nota = "Muy malo";
      base = base.slice(0, marca.index).trim();
      r.titulo = base;
    }

    // Formatos "027 - Título", "Apellido, Nombre - Título" y "Título - Autor"
    const guion = base.match(/^(.+?)\s+-\s+(.+)$/);
    if (guion && !/(?:^|\s)(1[4-9]\d\d|20\d\d)\s/.test(base)) {
      const [, izq, der] = guion;
      if (/^\d+$/.test(izq.trim())) {
        r.numero = Number(izq);
        r.titulo = der.trim();
      } else if (/^[^,]+,\s*[^,]+$/.test(izq.trim()) && !/,/.test(der)) {
        r.autorArchivo = izq.trim();
        r.titulo = der.trim();
      } else {
        r.titulo = izq.trim();
        r.autorArchivo = der.trim();
      }
      return r;
    }

    const anio = base.match(/(?:^|\s)(1[4-9]\d\d|20\d\d)(?=\s)/);
    if (anio) {
      r.anio = Number(anio[1]);
      r.prefijo = base.slice(0, anio.index).trim();
      r.titulo = base.slice(anio.index + anio[0].length).trim();
      return r;
    }
    const num = base.match(/(?:^|\s)(\d{1,2})(?=\s)/);
    if (num) {
      r.numero = Number(num[1]);
      r.prefijo = base.slice(0, num.index).trim();
      r.titulo = base.slice(num.index + num[0].length).trim();
    }
    return r;
  }

  // ---------- Lo que dice el propio EPUB ----------
  function textoDeHtml(html) {
    if (!html) return null;
    const conSaltos = String(html)
      .replace(/<\s*br\s*\/?>/gi, "\n")
      .replace(/<\/\s*(p|div|h\d|li)\s*>/gi, "\n\n");
    const doc = new DOMParser().parseFromString(conSaltos, "text/html");
    const t = (doc.body ? doc.body.textContent : conSaltos)
      .replace(/[ \t\r\f\v]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    return t || null;
  }

  // Algunos epub empiezan la sinopsis con "Año de publicación: 2002 Sinopsis: …"
  function quitarCabecera(t) {
    if (!t) return t;
    const m = t.match(/^[\s\S]{0,160}?sinopsis\s*:\s*/i);
    return m ? t.slice(m[0].length).trim() || t : t;
  }

  async function leerOpf(archivo) {
    const zip = await window.JSZip.loadAsync(archivo);
    const cont = zip.file("META-INF/container.xml");
    if (!cont) throw new Error("no es un epub válido");
    const contXml = new DOMParser().parseFromString(await cont.async("text"), "application/xml");
    const rf = contXml.getElementsByTagNameNS("*", "rootfile")[0];
    const ruta = rf && rf.getAttribute("full-path");
    const opfArchivo = ruta && zip.file(ruta);
    if (!opfArchivo) throw new Error("no se encontraron los datos del libro");
    const opf = new DOMParser().parseFromString(await opfArchivo.async("text"), "application/xml");

    const dc = (tag) => [...opf.getElementsByTagNameNS("*", tag)];
    const primero = (tag) => { const e = dc(tag)[0]; return e ? limpiarEspacios(e.textContent) : null; };
    const metas = dc("meta");
    const meta = (nombre) => { const m = metas.find((x) => x.getAttribute("name") === nombre); return m ? m.getAttribute("content") : null; };

    const creadores = dc("creator");
    const autores = creadores
      .filter((c) => { const rol = c.getAttribute("opf:role") || c.getAttribute("role"); return !rol || rol === "aut"; })
      .map((c) => limpiarEspacios(c.textContent))
      .filter(Boolean);

    let anio = null;
    for (const d of dc("date")) {
      const ev = (d.getAttribute("opf:event") || d.getAttribute("event") || "").toLowerCase();
      if (ev.includes("modification")) continue;
      const m = d.textContent.match(/(1[4-9]\d\d|20\d\d)/);
      if (m) { anio = Number(m[1]); if (ev.includes("publication")) break; }
    }

    let serie = meta("calibre:series");
    let numero = meta("calibre:series_index");
    if (!serie) {
      const col = metas.find((x) => x.getAttribute("property") === "belongs-to-collection");
      if (col) {
        serie = col.textContent.trim();
        const id = col.getAttribute("id");
        const pos = id && metas.find((x) => x.getAttribute("property") === "group-position" && x.getAttribute("refines") === "#" + id);
        if (pos) numero = pos.textContent.trim();
      }
    }

    return {
      titulo: primero("title"),
      autor: autores.join(" y ") || null,
      sinopsis: quitarCabecera(textoDeHtml(dc("description")[0] ? dc("description")[0].textContent : null)),
      anio,
      serie: serie ? limpiarEspacios(serie) : null,
      numero: numero && !isNaN(Number(numero)) ? Number(numero) : null,
    };
  }

  // ---------- Juntar todo ----------
  function combinar(archivo, n, m, carpetaAutor) {
    const autor = (m && m.autor) || (n.autorArchivo ? darVueltaNombre(n.autorArchivo) : null) || carpetaAutor || n.prefijo || null;
    let serie = m && m.serie;
    let numero = m && m.numero;

    if (!serie && n.prefijo) {
      const palabrasAutor = normal([autor, carpetaAutor].filter(Boolean).join(" ")).split(/[\s\-&]+/).filter(Boolean)
        .concat(["y", "&", "-", "e"]);
      const palabras = n.prefijo.split(/\s+/);
      let i = 0;
      while (i < palabras.length && palabraDeAutor(palabras[i], palabrasAutor)) i++;
      const resto = palabras.slice(i).join(" ").trim();
      if (resto && normal(resto) !== normal(autor)) serie = resto;
    }
    if (serie && numero == null && n.numero != null) numero = n.numero;

    let titulo = (m && m.titulo) || n.titulo || archivo.name.replace(/\.epub$/i, "");
    if (/^(unknown|desconocido|sin t[ií]tulo)$/i.test(titulo)) titulo = n.titulo;

    return {
      titulo,
      autor,
      serie: serie || null,
      numero_serie: serie ? (numero ?? null) : null,
      anio: n.anio || (m && m.anio) || null,
      sinopsis: (m && m.sinopsis) || null,
      personajes: [],
      leido: n.leido,
      notas: n.nota,
      _archivo: archivo.webkitRelativePath || archivo.name,
      _marcaLeido: n.leido,
    };
  }

  // Numera los libros de cada serie por año cuando el archivo no dice el número
  function numerarSeries(libros) {
    const grupos = new Map();
    for (const l of libros) {
      if (!l.serie) continue;
      const k = normal(l.autor) + "|" + normal(l.serie);
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(l);
    }
    for (const g of grupos.values()) {
      if (g.some((l) => l.numero_serie != null)) continue;
      g.sort((a, b) => (a.anio ?? 9999) - (b.anio ?? 9999));
      g.forEach((l, i) => { l.numero_serie = i + 1; });
    }
  }

  /**
   * Lee una lista de archivos (de un <input type="file" webkitdirectory>).
   * progreso(hechos, total) se llama según avanza.
   */
  async function analizar(archivos, progreso) {
    const epubs = [...archivos].filter((a) => /\.epub$/i.test(a.name));
    const ignorados = archivos.length - epubs.length;
    const libros = [];
    const errores = [];
    let hechos = 0;

    const tarea = async (a) => {
      const partes = (a.webkitRelativePath || a.name).split("/");
      const carpeta = partes.length >= 3 ? darVueltaNombre(partes[partes.length - 2]) : null;
      const n = analizarNombre(a.name);
      let m = null;
      try { m = await leerOpf(a); } catch (e) { errores.push(`${a.name}: ${e.message}`); }
      libros.push(combinar(a, n, m, carpeta));
      hechos++;
      if (progreso) progreso(hechos, epubs.length);
    };

    // De 4 en 4 para no saturar el navegador
    let i = 0;
    const trabajadores = Array.from({ length: 4 }, async () => {
      while (i < epubs.length) await tarea(epubs[i++]);
    });
    await Promise.all(trabajadores);

    numerarSeries(libros);
    libros.sort((a, b) => String(a._archivo).localeCompare(String(b._archivo), "es"));
    return { libros, ignorados, errores };
  }

  window.LeerEpubs = { analizar, analizarNombre, normal };
})();
