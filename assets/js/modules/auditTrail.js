import { dom, utils, setNavState } from "../app.js";

export function renderAuditTrail() {
  document.querySelector("header h1").textContent = "Audit Trail";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("audit");

  dom.contentArea.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="row g-3 align-items-end">
      <div class="col-12 col-md-3">
        <label for="atInicio" class="form-label">Fecha y hora de inicio</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="atInicio" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-3">
        <label for="atFin" class="form-label">Fecha y hora de fin</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="atFin" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-3">
        <div class="form-check mb-2">
          <input class="form-check-input" type="checkbox" id="atChkTag">
          <label class="form-check-label" for="atChkTag">Ingresar Tag</label>
        </div>
        <input type="text" id="atTag" class="form-control" placeholder="Escribe la TAG..." disabled>
      </div>
      <div class="col-12 col-md-8">
        <div class="d-grid gap-2 d-md-flex justify-content-md-end">
          <button id="atBuscar" class="btn btn-primary flex-grow-1">Buscar</button>
          <button id="atExcel" class="btn btn-success flex-grow-1">Generar Excel</button>
          <button id="atPDF"    class="btn btn-danger  flex-grow-1">Generar PDF</button>
        </div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3">
    <div class="table-responsive">
      <table id="atTabla" class="table table-striped table-hover w-100 align-middle">
        <thead>
          <tr>
            <th>Fecha/Hora</th><th>Usuarios</th><th>Descripcion</th><th>Tag</th>
            <th>Comentario</th><th>Valor_actual</th><th>Valor_nuevo</th>
          </tr>
        </thead><tbody></tbody>
      </table>
    </div>
  </div>`;

  if ($.fn.dataTable.isDataTable("#atTabla"))
    $("#atTabla").DataTable().destroy();
  const dt = $("#atTabla").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  const fpIni = flatpickr("#atInicio", {
    locale: "es",
    enableTime: true,
    time_24hr: true,
    minuteIncrement: 5,
    dateFormat: "Y-m-d H:i",
    altInput: true,
    altFormat: "d/m/Y H:i",
    defaultDate: new Date(Date.now() - 60 * 60 * 1000),
    allowInput: true,
  });
  const fpFin = flatpickr("#atFin", {
    locale: "es",
    enableTime: true,
    time_24hr: true,
    minuteIncrement: 5,
    dateFormat: "Y-m-d H:i",
    altInput: true,
    altFormat: "d/m/Y H:i",
    defaultDate: new Date(),
    allowInput: true,
  });
  fpIni.config.onChange.push((sel) => {
    if (sel[0]) {
      fpFin.set("minDate", sel[0]);
      const f = fpFin.selectedDates[0];
      if (!f || f <= sel[0])
        fpFin.setDate(new Date(sel[0].getTime() + 30 * 60 * 1000), true);
    }
  });
  fpFin.config.onChange.push((sel) => {
    if (sel[0]) fpIni.set("maxDate", sel[0]);
    else fpIni.set("maxDate", null);
  });

  const chk = document.getElementById("atChkTag");
  const tag = document.getElementById("atTag");
  chk.addEventListener("change", () => {
    tag.disabled = !chk.checked;
    if (!chk.checked) tag.value = "";
  });

  document.getElementById("atBuscar").addEventListener("click", () => {
    const ini = document.getElementById("atInicio").value;
    const fin = document.getElementById("atFin").value;
    if (!ini || !fin) {
      utils.toast("warning", "Selecciona fecha/hora de inicio y fin.");
      return;
    }
    const tIni = new Date(ini.replace(" ", "T"));
    const tFin = new Date(fin.replace(" ", "T"));
    if (tFin <= tIni) {
      utils.toast(
        "error",
        "La fecha/hora de fin debe ser mayor a la de inicio."
      );
      return;
    }
    const filtroTag = chk.checked ? (tag.value || "").trim() : "";
    const rows = utils.generarDatosAuditDemo(tIni, tFin, filtroTag);
    dt.clear().rows.add(rows).draw();
    utils.toast("success", `Se cargaron ${rows.length} registros.`);
  });

  document.getElementById("atExcel").addEventListener("click", () => {
    const rows = dt.rows({ search: "applied" }).data().toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }
    const headers = [
      "Fecha/Hora",
      "Usuarios",
      "Descripcion",
      "Tag",
      "Comentario",
      "Valor_actual",
      "Valor_nuevo",
    ];
    const resumen = [
      ["Módulo", "Audit Trail", ""],
      ["Inicio", document.getElementById("atInicio")?.value || "", ""],
      ["Fin", document.getElementById("atFin")?.value || "", ""],
      ["Tag (opcional)", document.getElementById("atTag")?.value || "—", ""],
      ["Generado", new Date().toLocaleString(), ""],
    ];
    const blanco = [["", "", ""]];
    const aoa = [...resumen, ...blanco, headers, ...rows];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const start = resumen.length + blanco.length + 1;
    const end = start + rows.length;
    ws["!autofilter"] = { ref: `A${start}:G${end}` };
    ws["!freeze"] = { xSplit: 0, ySplit: start };
    ws["!cols"] = Array.from({ length: headers.length }).map(() => ({
      wch: 16,
    }));
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const iniVal = (document.getElementById("atInicio")?.value || "").replace(
      /\D/g,
      ""
    );
    const finVal = (document.getElementById("atFin")?.value || "").replace(
      /\D/g,
      ""
    );
    const tagVal = (document.getElementById("atTag")?.value || "")
      .trim()
      .replace(/\s+/g, "_");
    const filename = `reporte_AuditTrail${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }${tagVal ? `_${tagVal}` : ""}.xlsx`;
    XLSX.writeFile(wb, filename);
    utils.toast("success", "Excel generado.");
  });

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

  document.getElementById("atPDF").addEventListener("click", async () => {
    const rows = $("#atTabla")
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

    // --- Logo a la IZQUIERDA (opcional) ---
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

    // --- Cabecera a la DERECHA del logo ---
    const headerX = marginX + (hasLogo ? logoW + gap : 0);
    let y = startY - 2;

    doc.setFontSize(16);
    doc.setTextColor(60, 0, 0);
    doc.text("Audit Trail", headerX, y);

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    y += 6;

    const ini = document.getElementById("atInicio")?.value || "—";
    const fin = document.getElementById("atFin")?.value || "—";
    const tagV = document.getElementById("atChkTag")?.checked
      ? document.getElementById("atTag")?.value || "—"
      : "—";

    doc.text(`Rango: ${ini}  a  ${fin}`, headerX, y);
    y += 5;
    doc.text(`Tag (opcional): ${tagV}`, headerX, y);
    y += 5;
    doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, headerX, y);

    // --- Tabla de detalle ---
    const headers = [
      "Fecha/Hora",
      "Usuarios",
      "Descripcion",
      "Tag",
      "Comentario",
      "Valor_actual",
      "Valor_nuevo",
    ];
    const tableStartY = Math.max(startY + (hasLogo ? logoH + 10 : 20), y + 8);
    const pw = doc.internal.pageSize.getWidth();

    doc.autoTable({
      startY: tableStartY,
      head: [headers],
      body: rows,
      styles: { fontSize: 8.5, cellPadding: 1.5 },
      headStyles: { fillColor: [128, 0, 0], textColor: 255, halign: "center" },
      columnStyles: {
        0: { cellWidth: 30 }, // Fecha/Hora
        1: { cellWidth: 26 }, // Usuarios
        2: { cellWidth: 70 }, // Descripcion
        3: { cellWidth: 26 }, // Tag
        4: { cellWidth: 60 }, // Comentario
        5: { cellWidth: 28 }, // Valor_actual
        6: { cellWidth: 28 }, // Valor_nuevo
      },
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

    // --- Nombre del archivo ---
    const iniVal = ini.replace(/\D/g, "");
    const finVal = fin.replace(/\D/g, "");
    const tagFile =
      tagV === "—" ? "" : `_${String(tagV).trim().replace(/\s+/g, "_")}`;
    const filename = `reporte_AuditTrail${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }${tagFile}.pdf`;

    doc.save(filename);
    utils.toast("success", "PDF generado.");
  });
}
