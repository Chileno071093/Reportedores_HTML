import { dom, utils, setNavState } from "../app.js";

export function renderCip() {
  document.querySelector("header h1").textContent = "Cleaning In Place";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("cip");

  dom.contentArea.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="text-center"><h2 class="h4 my-2">CIP</h2></div>
    <div class="row g-2 align-items-end mt-2">
      <div class="col-12 col-md-4">
        <label for="cipLote" class="form-label">Nombre del lote</label>
        <input type="text" id="cipLote" class="form-control" placeholder="Escribe el lote...">
      </div>

      <div class="col-12 col-md-8">
        <div class="d-grid gap-2 d-md-flex justify-content-md-end">
          <button id="cipBuscar" class="btn btn-primary flex-grow-1">Buscar</button>
          <button id="cipLimpiar" class="btn btn-outline-secondary flex-grow-1">Limpiar</button>
          <button id="cipExcel" class="btn btn-success flex-grow-1">Generar Excel</button>
          <button id="cipPDF" class="btn btn-danger flex-grow-1">Generar PDF</button>
        </div>
      </div>

    </div>
  </div>
  <div class="card card-soft p-3 mb-3">
    <div class="row">
      <div class="col-12 col-md-6 col-lg-4">
        <div><span class="fw-semibold">Fecha:</span> <span id="cipFecha">—</span></div>
        <div><span class="fw-semibold">Receta:</span> <span id="cipReceta">—</span></div>
        <div><span class="fw-semibold">Inicio del Ciclo:</span> <span id="cipInicio">—</span></div>
        <div><span class="fw-semibold">Fin del Ciclo:</span> <span id="cipFin">—</span></div>
      </div>
      <div class="col-12 col-md-6 col-lg-4">
        <div><span class="fw-semibold">Ciclo Abortado:</span> <span id="cipAbortado">—</span></div>
        <div><span class="fw-semibold">Lote de proceso:</span> <span id="cipLoteProc">—</span></div>
        <div><span class="fw-semibold">Usuario:</span> <span id="cipUsuario">—</span></div>
        <div><span class="fw-semibold">Tanque:</span> <span id="cipTanque">—</span></div>
      </div>
      <div class="col-12 col-lg-4">
        <small class="text-muted">Empresa:</small>
        <div class="fw-semibold" id="cipEmpresa">Nombre de la empresa</div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3">
    <div class="table-responsive">
      <table id="cipTabla" class="table table-striped table-hover w-100 align-middle">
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

  if ($.fn.dataTable.isDataTable("#cipTabla"))
    $("#cipTabla").DataTable().destroy();
  const dt = $("#cipTabla").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  document.getElementById("cipLimpiar").addEventListener("click", () => {
    document.getElementById("cipLote").value = "";
    llenarResumen({});
    dt.clear().draw();
    utils.toast("message", "Formulario y tabla limpiados.");
  });
  document.getElementById("cipBuscar").addEventListener("click", () => {
    const lote = (document.getElementById("cipLote").value || "").trim();
    if (!lote) {
      utils.toast("warning", "Escribe el nombre del lote.");
      return;
    }
    const resumen = utils.generarResumenCIPDemo(lote);
    llenarResumen(resumen);
    const rows = utils.generarDatosCIPDemo();
    dt.clear().rows.add(rows).draw();
    utils.toast(
      "success",
      `Se cargaron ${rows.length} registros para el lote "${lote}".`
    );
  });
  document.getElementById("cipExcel").addEventListener("click", () => {
    const rows = dt.rows({ search: "applied" }).data().toArray();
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
      ["Empresa", document.getElementById("cipEmpresa").textContent, ""],
      ["Fecha", document.getElementById("cipFecha").textContent, ""],
      ["Receta", document.getElementById("cipReceta").textContent, ""],
      [
        "Inicio del Ciclo",
        document.getElementById("cipInicio").textContent,
        "",
      ],
      ["Fin del Ciclo", document.getElementById("cipFin").textContent, ""],
      [
        "Ciclo Abortado",
        document.getElementById("cipAbortado").textContent,
        "",
      ],
      [
        "Lote de proceso",
        document.getElementById("cipLoteProc").textContent,
        "",
      ],
      ["Usuario", document.getElementById("cipUsuario").textContent, ""],
      ["Tanque", document.getElementById("cipTanque").textContent, ""],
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
    const lote = (document.getElementById("cipLote").value || "")
      .trim()
      .replace(/\s+/g, "_");
    const filename = `reporte_CIP${lote ? `_${lote}` : ""}.xlsx`;
    XLSX.writeFile(wb, filename);
    utils.toast("success", "Excel generado.");
  });

  function llenarResumen(data) {
    const set = (id, val) =>
      (document.getElementById(id).textContent = val ?? "—");
    set("cipFecha", data.fecha);
    set("cipReceta", data.receta);
    set("cipInicio", data.inicio);
    set("cipFin", data.fin);
    set("cipAbortado", data.abortado);
    set("cipLoteProc", data.lote);
    set("cipUsuario", data.usuario);
    set("cipTanque", data.tanque);
    set("cipEmpresa", data.empresa || "Nombre de la empresa");
  }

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

  document.getElementById("cipPDF").addEventListener("click", async () => {
    const rows = $("#cipTabla")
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

    // --- Logo a la IZQUIERDA (opcional)
    const logo = await loadLogoNormalized("assets/img/logo.png");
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
        console.warn("Logo inválido, continúo sin logo:", e?.message);
      }
    }

    // --- Cabecera a la DERECHA del logo
    const headerX = marginX + (hasLogo ? logoW + gap : 0);
    let y = startY - 2;

    doc.setFontSize(16);
    doc.setTextColor(60, 0, 0);
    doc.text("Reporte de CIP", headerX, y);

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    y += 6;

    const empresa = document.getElementById("cipEmpresa").textContent || "—";
    const fecha = document.getElementById("cipFecha").textContent || "—";
    const receta = document.getElementById("cipReceta").textContent || "—";
    const inicio = document.getElementById("cipInicio").textContent || "—";
    const fin = document.getElementById("cipFin").textContent || "—";
    const abortado = document.getElementById("cipAbortado").textContent || "—";
    const loteProc = document.getElementById("cipLoteProc").textContent || "—";
    const usuario = document.getElementById("cipUsuario").textContent || "—";
    const tanque = document.getElementById("cipTanque").textContent || "—";

    const lines = [
      `Empresa: ${empresa}`,
      `Fecha: ${fecha}`,
      `Receta: ${receta}`,
      `Inicio del Ciclo: ${inicio}`,
      `Fin del Ciclo: ${fin}`,
      `Ciclo Abortado: ${abortado}`,
      `Lote de proceso: ${loteProc}`,
      `Usuario: ${usuario}`,
      `Tanque: ${tanque}`,
    ];
    lines.forEach((txt) => {
      doc.text(txt, headerX, y);
      y += 5;
    });

    // --- Tabla de detalle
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
    const tableStartY = Math.max(startY + (hasLogo ? logoH + 8 : 18), y + 6);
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

    const lote =
      (document.getElementById("cipLote").value || "")
        .trim()
        .replace(/\s+/g, "_") || "sin_lote";
    const fechaISO = new Date().toISOString().slice(0, 10);
    const filename = `reporte_CIP_${lote}_${fechaISO}.pdf`;
    doc.save(filename);

    utils.toast("success", "PDF generado.");
  });
}
