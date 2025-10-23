import { dom, utils, setNavState } from "../app.js";

export function renderFiltrosPrensa() {
  document.querySelector("header h1").textContent = "Filtros Prensa";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("filtros");

  dom.contentArea.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="row g-3">
      <div class="col-12">
        <div class="form-check form-check-inline">
          <input class="form-check-input" type="radio" name="filtroPrensa" id="fp1" value="Filtro Prensa 1">
          <label class="form-check-label" for="fp1">Filtro Prensa 1</label>
        </div>
        <div class="form-check form-check-inline">
          <input class="form-check-input" type="radio" name="filtroPrensa" id="fp2" value="Filtro Prensa 2">
          <label class="form-check-label" for="fp2">Filtro Prensa 2</label>
        </div>
      </div>
    </div>
  </div>
  <div id="filtro-form-wrapper"></div>`;

  document.querySelectorAll('input[name="filtroPrensa"]').forEach((r) => {
    r.addEventListener("change", (e) =>
      renderFormularioFiltroPrensa(e.target.value)
    );
  });
}

function renderFormularioFiltroPrensa(filtroNombre) {
  const wrap = document.getElementById("filtro-form-wrapper");
  wrap.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="row g-3 align-items-end">
      <div class="col-12 col-md-3">
        <label for="fpInicio" class="form-label">Fecha y hora de inicio</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="fpInicio" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-3">
        <label for="fpFin" class="form-label">Fecha y hora de fin</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="fpFin" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-8">
        <div class="d-grid gap-2 d-md-flex justify-content-md-end">
          <button id="fpBuscar" class="btn btn-primary flex-grow-1">Buscar</button>
          <button id="fpExcel" class="btn btn-success flex-grow-1">Generar Excel</button>
          <button id="fpPDF"    class="btn btn-danger  flex-grow-1">Generar PDF</button>
        </div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3">
    <div class="table-responsive">
      <table id="fpTabla" class="table table-striped table-hover w-100 align-middle">
        <thead><tr><th>Fecha/Hora</th><th>Evento</th><th>Valor</th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </div>`;

  if ($.fn.dataTable.isDataTable("#fpTabla"))
    $("#fpTabla").DataTable().destroy();
  const dt = $("#fpTabla").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  const fpIni = flatpickr("#fpInicio", {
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
  const fpFin = flatpickr("#fpFin", {
    locale: "es",
    enableTime: true,
    time_24hr: true,
    minuteIncrement: 5,
    dateFormat: "Y-m-d H:i",
    altInput: true,
    altFormat: "d/m/Y H:i",
    defaultDate: new Date(Date.now() + 60 * 60 * 1000),
    allowInput: true,
  });
  fpIni.config.onChange.push((sel) => {
    if (sel[0]) {
      fpFin.set("minDate", sel[0]);
      const f = fpFin.selectedDates[0];
      if (!f || f <= sel[0])
        fpFin.setDate(new Date(sel[0].getTime() + 60 * 60 * 1000), true);
    }
  });
  fpFin.config.onChange.push((sel) => {
    if (sel[0]) fpIni.set("maxDate", sel[0]);
    else fpIni.set("maxDate", null);
  });

  document.getElementById("fpBuscar").addEventListener("click", () => {
    const ini = document.getElementById("fpInicio").value;
    const fin = document.getElementById("fpFin").value;
    if (!ini || !fin) {
      utils.toast(
        "warning",
        "Por favor, selecciona fecha/hora de inicio y fin."
      );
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
    const data = utils.generarDatosDemo(filtroNombre, tIni, tFin);
    dt.clear().rows.add(data).draw();
    utils.toast("success", `Se cargaron ${data.length} registros.`);
  });

  document.getElementById("fpExcel").addEventListener("click", () => {
    const headers = ["Fecha/Hora", "Evento", "Valor"];
    const rows = dt.rows({ search: "applied" }).data().toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }
    const resumen = [
      ["Filtro", filtroNombre, ""],
      ["Inicio", document.getElementById("fpInicio")?.value || "", ""],
      ["Fin", document.getElementById("fpFin")?.value || "", ""],
      ["Generado", new Date().toLocaleString(), ""],
    ];
    const blanco = [["", "", ""]];
    const aoa = [...resumen, ...blanco, headers, ...rows];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const start = resumen.length + blanco.length + 1;
    const end = start + rows.length;
    ws["!autofilter"] = { ref: `A${start}:C${end}` };
    ws["!freeze"] = { xSplit: 0, ySplit: start };
    ws["!cols"] = Array.from({ length: 3 }).map(() => ({ wch: 20 }));
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const iniVal = (document.getElementById("fpInicio")?.value || "").replace(
      /\D/g,
      ""
    );
    const finVal = (document.getElementById("fpFin")?.value || "").replace(
      /\D/g,
      ""
    );
    const filename = `reporte_${filtroNombre.replace(/\s+/g, "_")}${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.xlsx`;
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

  document.getElementById("fpPDF").addEventListener("click", async () => {
    const rows = $("#fpTabla")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }

    const { jsPDF } = window.jspdf;
    // Para 3 columnas basta portrait; si prefieres más espacio horizontal, usa landscape.
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const marginX = 15;
    const startY = 18;

    // Logo opcional a la IZQUIERDA
    const logo = await loadLogoNormalized("assets/img/logo.png");
    const logoW = 30,
      logoH = 15,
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

    // Cabecera a la DERECHA del logo (o desde el margen si no hay logo)
    const headerX = marginX + (hasLogo ? logoW + gap : 0);
    let y = startY - 2;

    doc.setFontSize(16);
    doc.setTextColor(60, 0, 0);
    doc.text("Reporte de Filtro Prensa", headerX, y);

    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    y += 6;
    const inicio = document.getElementById("fpInicio")?.value || "—";
    const fin = document.getElementById("fpFin")?.value || "—";
    doc.text(`Filtro: ${filtroNombre}`, headerX, y);
    y += 5;
    doc.text(`Rango: ${inicio}  a  ${fin}`, headerX, y);
    y += 5;
    doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, headerX, y);

    // Tabla
    const headers = ["Fecha/Hora", "Evento", "Valor"];
    const tableStartY = Math.max(startY + (hasLogo ? logoH + 8 : 18), y + 6);
    const pw = doc.internal.pageSize.getWidth();

    doc.autoTable({
      startY: tableStartY,
      head: [headers],
      body: rows,
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [128, 0, 0], textColor: 255, halign: "center" },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      theme: "striped",
      columnStyles: {
        0: { cellWidth: 50 }, // Fecha/Hora
        1: { cellWidth: 90 }, // Evento
        2: { cellWidth: 30 }, // Valor
      },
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

    // Nombre del archivo
    const iniVal = inicio.replace(/\D/g, "");
    const finVal = fin.replace(/\D/g, "");
    const filename = `reporte_${filtroNombre.replace(/\s+/g, "_")}${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.pdf`;
    doc.save(filename);

    utils.toast("success", "PDF generado.");
  });
}
