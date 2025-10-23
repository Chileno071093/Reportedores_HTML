import { dom, utils, setNavState } from "../app.js";

export function renderCops() {
  document.querySelector("header h1").textContent = "Cleaning Out of Place";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("cops");

  const grid = document.createElement("div");
  grid.className = "row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3";
  grid.id = "cops-grid";
  ["COP 1", "COP 2", "COP 3"].forEach((label) => {
    const col = document.createElement("div");
    col.className = "col";
    const btn = document.createElement("a");
    btn.href = "#";
    btn.className = "menu-btn d-block";
    btn.textContent = label;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      renderFormularioCop(label);
    });
    col.appendChild(btn);
    grid.appendChild(col);
  });
  dom.contentArea.innerHTML = "";
  dom.contentArea.appendChild(grid);
}

function renderFormularioCop(copName) {
  document.querySelector("header h1").textContent = "Cleaning Out of Place";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none");
  setNavState("cop-detalle");

  dom.contentArea.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="text-center"><h2 class="h4 my-2">${copName}</h2></div>
    <div class="row g-2 align-items-end mt-2">
      <div class="col-12 col-md-4">
        <label for="copLote" class="form-label">Nombre del lote</label>
        <input type="text" id="copLote" class="form-control" placeholder="Escribe el lote...">
      </div>
      <div class="col-12 col-md-8">
        <div class="d-grid gap-2 d-md-flex justify-content-md-end">
          <button id="copBuscar"  class="btn btn-primary flex-grow-1">Buscar</button>
          <button id="copLimpiar" class="btn btn-outline-secondary flex-grow-1">Limpiar</button>
          <button id="copExcel"   class="btn btn-success flex-grow-1">Generar Excel</button>
          <button id="copPDF"     class="btn btn-danger flex-grow-1">Generar PDF</button>
        </div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3 mb-3">
    <div class="row">
      <div class="col-12 col-md-6 col-lg-4">
        <div><span class="fw-semibold">Fecha:</span> <span id="rFecha">—</span></div>
        <div><span class="fw-semibold">Receta:</span> <span id="rReceta">—</span></div>
        <div><span class="fw-semibold">Inicio del Ciclo:</span> <span id="rInicio">—</span></div>
        <div><span class="fw-semibold">Fin del Ciclo:</span> <span id="rFin">—</span></div>
      </div>
      <div class="col-12 col-md-6 col-lg-4">
        <div><span class="fw-semibold">Ciclo Abortado:</span> <span id="rAbortado">—</span></div>
        <div><span class="fw-semibold">Lote de proceso:</span> <span id="rLote">—</span></div>
        <div><span class="fw-semibold">Usuario:</span> <span id="rUsuario">—</span></div>
        <div><span class="fw-semibold">Tanque:</span> <span id="rTanque">—</span></div>
      </div>
      <div class="col-12 col-lg-4">
        <small class="text-muted">Empresa:</small>
        <div class="fw-semibold" id="rEmpresa">Nombre de la empresa</div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3">
    <div class="table-responsive">
      <table id="copTabla" class="table table-striped table-hover w-100 align-middle">
        <thead>
          <tr>
            <th>H_Inicio</th><th>H_Final</th><th>SP_Cond</th><th>mS_cmSI</th><th>mS_cmSF</th>
            <th>uS_cmRI</th><th>uS_cmRF</th><th>SP_Temp</th><th>C_Inicio</th><th>C_Final</th>
            <th>Flujo_GPM</th><th>Tim_Req</th>
          </tr>
        </thead><tbody></tbody>
      </table>
    </div>
  </div>`;

  if ($.fn.dataTable.isDataTable("#copTabla"))
    $("#copTabla").DataTable().destroy();
  const dt = $("#copTabla").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  document.getElementById("copLimpiar").addEventListener("click", () => {
    document.getElementById("copLote").value = "";
    llenarResumen({});
    dt.clear().draw();
    utils.toast("message", "Formulario y tabla limpiados.");
  });
  document.getElementById("copBuscar").addEventListener("click", () => {
    const lote = (document.getElementById("copLote").value || "").trim();
    if (!lote) {
      utils.toast("warning", "Escribe el nombre del lote.");
      return;
    }
    const resumen = utils.generarResumenCOPDemo(copName, lote);
    llenarResumen(resumen);
    const rows = utils.generarDatosCOPDemo();
    dt.clear().rows.add(rows).draw();
    utils.toast(
      "success",
      `Se cargaron ${rows.length} registros para el lote "${lote}".`
    );
  });
  document.getElementById("copExcel").addEventListener("click", () => {
    const rows = $("#copTabla")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }
    const headers = [
      "H_Inicio",
      "H_Final",
      "SP_Cond",
      "mS_cmSI",
      "mS_cmSF",
      "uS_cmRI",
      "uS_cmRF",
      "SP_Temp",
      "C_Inicio",
      "C_Final",
      "Flujo_GPM",
      "Tim_Req",
    ];
    const resumenAOA = [
      ["Empresa", document.getElementById("rEmpresa").textContent, ""],
      ["Fecha", document.getElementById("rFecha").textContent, ""],
      ["Receta", document.getElementById("rReceta").textContent, ""],
      ["Inicio del Ciclo", document.getElementById("rInicio").textContent, ""],
      ["Fin del Ciclo", document.getElementById("rFin").textContent, ""],
      ["Ciclo Abortado", document.getElementById("rAbortado").textContent, ""],
      ["Lote de proceso", document.getElementById("rLote").textContent, ""],
      ["Usuario", document.getElementById("rUsuario").textContent, ""],
      ["Tanque", document.getElementById("rTanque").textContent, ""],
    ];
    const blanco = [["", "", ""]];
    const aoa = [...resumenAOA, ...blanco, headers, ...rows];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const start = resumenAOA.length + blanco.length + 1;
    const end = start + rows.length;
    ws["!autofilter"] = { ref: `A${start}:L${end}` };
    ws["!freeze"] = { xSplit: 0, ySplit: start };
    ws["!cols"] = Array.from({ length: headers.length }).map(() => ({
      wch: 16,
    }));
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const lote = (document.getElementById("copLote").value || "")
      .trim()
      .replace(/\s+/g, "_");
    const filename = `reporte_${copName.replace(/\s+/g, "_")}${
      lote ? `_${lote}` : ""
    }.xlsx`;
    XLSX.writeFile(wb, filename);
    utils.toast("success", "Excel generado.");
  });

  function llenarResumen(data) {
    const set = (id, val) =>
      (document.getElementById(id).textContent = val ?? "—");
    set("rFecha", data.fecha);
    set("rReceta", data.receta);
    set("rInicio", data.inicio);
    set("rFin", data.fin);
    set("rAbortado", data.abortado);
    set("rLote", data.lote);
    set("rUsuario", data.usuario);
    set("rTanque", data.tanque);
    set("rEmpresa", data.empresa || "Nombre de la empresa");
  }

  // Normaliza un logo a JPEG seguro para jsPDF. Retorna { dataUrl, format:'JPEG' } o null.
  async function loadLogoNormalized(url) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return null;
      const blob = await res.blob();

      const img = await new Promise((resolve, reject) => {
        const u = URL.createObjectURL(blob);
        const im = new Image();
        im.onload = () => {
          URL.revokeObjectURL(u);
          resolve(im);
        };
        im.onerror = () => {
          URL.revokeObjectURL(u);
          reject(new Error("img load error"));
        };
        im.src = u;
      });

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      return { dataUrl, format: "JPEG" };
    } catch {
      return null;
    }
  }

  document.getElementById("copPDF").addEventListener("click", async () => {
    const rows = $("#copTabla")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const marginX = 12;
    const startY = 18;

    // --- Logo opcional a la IZQUIERDA ---
    const logo = await loadLogoNormalized("assets/img/logo.png"); // usa el helper normalizado
    const logoW = 32,
      logoH = 16,
      gap = 8;
    let hasLogo = false;
    if (logo) {
      try {
        doc.addImage(
          logo.dataUrl,
          logo.format,
          marginX,
          startY - 6,
          logoW,
          logoH
        );
        hasLogo = true;
      } catch (e) {
        console.warn("Logo inválido, continuo sin logo:", e?.message);
      }
    }

    // --- Bloque de texto a la DERECHA del logo (o desde el margen si no hay logo) ---
    const headerX = marginX + (hasLogo ? logoW + gap : 0); // arranque del texto
    let y = startY - 2;

    doc.setFontSize(16);
    doc.setTextColor(60, 0, 0);
    doc.text("Reporte de COP", headerX, y);

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    y += 6;
    const empresa = document.getElementById("rEmpresa").textContent || "—";
    const fecha = document.getElementById("rFecha").textContent || "—";
    const receta = document.getElementById("rReceta").textContent || "—";
    const inicio = document.getElementById("rInicio").textContent || "—";
    const fin = document.getElementById("rFin").textContent || "—";
    const abortado = document.getElementById("rAbortado").textContent || "—";
    const loteCab = document.getElementById("rLote").textContent || "—";
    const usuario = document.getElementById("rUsuario").textContent || "—";
    const tanque = document.getElementById("rTanque").textContent || "—";

    const lines = [
      `Empresa: ${empresa}`,
      `Fecha: ${fecha}`,
      `Receta: ${receta}`,
      `Inicio del Ciclo: ${inicio}`,
      `Fin del Ciclo: ${fin}`,
      `Ciclo Abortado: ${abortado}`,
      `Lote de proceso: ${loteCab}`,
      `Usuario: ${usuario}`,
      `Tanque: ${tanque}`,
    ];
    lines.forEach((txt) => {
      doc.text(txt, headerX, y);
      y += 5;
    });

    // (Opcional) Nombre del COP bajo el título, a la izquierda
    doc.setFontSize(11);
    doc.setTextColor(60, 0, 0);
    doc.text(String(copName), marginX, startY + (hasLogo ? logoH + 2 : 12));

    // --- Tabla de detalle debajo del bloque de cabecera ---
    const headers = [
      "H_Inicio",
      "H_Final",
      "SP_Cond",
      "mS_cmSI",
      "mS_cmSF",
      "uS_cmRI",
      "uS_cmRF",
      "SP_Temp",
      "C_Inicio",
      "C_Final",
      "Flujo_GPM",
      "Tim_Req",
    ];
    const tableStartY = Math.max(startY + (hasLogo ? logoH + 10 : 20), y + 6);
    const pw = doc.internal.pageSize.getWidth();

    doc.autoTable({
      startY: tableStartY,
      head: [headers],
      body: rows,
      styles: { fontSize: 8, cellPadding: 1.5 },
      headStyles: { fillColor: [128, 0, 0], textColor: 255, halign: "center" },
      theme: "striped",
      didDrawPage: () => {
        const py = doc.internal.pageSize.getHeight() - 8;
        doc.setFontSize(9);
        doc.setTextColor(120);
        doc.text(
          `Generado: ${new Date().toLocaleString("es-MX")}`,
          marginX,
          py
        );
        doc.text("© Mi Empresa - Área de Operaciones", pw - marginX, py, {
          align: "right",
        });
      },
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(`Página ${i} de ${pageCount}`, pw / 2, ph - 8, {
        align: "center",
      });
    }

    const fechaIso = new Date().toISOString().slice(0, 10);
    const filename = `reporte_${copName.replace(/\s+/g, "_")}_${(
      loteCab || "sin_lote"
    ).replace(/\s+/g, "_")}_${fechaIso}.pdf`;
    doc.save(filename);
    utils.toast("success", "PDF generado.");
  });
}
