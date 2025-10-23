import { dom, utils, setNavState } from "../app.js";

export function renderTanques() {
  // Título y UI
  document.querySelector("header h1").textContent = "Tanques";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("tanques");

  const grid = document.createElement("div");
  grid.className = "row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3";
  grid.id = "tanques-grid";
  for (let i = 1; i <= 16; i++) {
    const numero = String(i).padStart(4, "0");
    const col = document.createElement("div");
    col.className = "col";
    const btn = document.createElement("a");
    btn.href = "#";
    btn.className = "menu-btn d-block";
    const tanqueId = `02-01-${numero}`;
    btn.textContent = `Tanque ${tanqueId}`;
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      renderFormularioTanque(tanqueId);
    });
    col.appendChild(btn);
    grid.appendChild(col);
  }
  dom.contentArea.innerHTML = "";
  dom.contentArea.appendChild(grid);
}

function renderFormularioTanque(tanqueId) {
  // Título y UI
  document.querySelector("header h1").textContent = `Tanque ${tanqueId}`;
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none");
  setNavState("tanque-detalle");

  dom.contentArea.innerHTML = `
    <div class="card card-soft p-3 mb-3">
      <div class="row g-3 align-items-end">
        <div class="col-12 col-md-3">
          <label for="dtInicio" class="form-label">Fecha y hora de inicio</label>
          <div class="input-group">
            <span class="input-group-text">📅</span>
            <input type="text" id="dtInicio" class="form-control" placeholder="DD/MM/AAAA HH:mm">
          </div>
        </div>
        <div class="col-12 col-md-3">
          <label for="dtFin" class="form-label">Fecha y hora de fin</label>
          <div class="input-group">
            <span class="input-group-text">📅</span>
            <input type="text" id="dtFin" class="form-control" placeholder="DD/MM/AAAA HH:mm">
          </div>
        </div>
        <div class="col-12 col-md-8">
          <div class="d-grid gap-2 d-md-flex justify-content-md-end">
            <button id="btnBuscar" class="btn btn-primary flex-grow-1">Buscar</button>
            <button id="btnReporteExcel" class="btn btn-success flex-grow-1">Generar Excel</button>
            <button id="btnReportePDF" class="btn btn-danger flex-grow-1">Generar PDF</button>
          </div>
        </div>
      </div>
    </div>
    <div class="card card-soft p-3">
      <div class="table-responsive">
        <table id="tabla-resultados" class="table table-striped table-hover w-100 align-middle">
          <thead><tr><th>Fecha/Hora</th><th>Evento</th><th>Valor</th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
    </div>`;

  if ($.fn.dataTable.isDataTable("#tabla-resultados"))
    $("#tabla-resultados").DataTable().destroy();
  const dt = $("#tabla-resultados").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  const fpIni = flatpickr("#dtInicio", {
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
  const fpFin = flatpickr("#dtFin", {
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

  document.getElementById("btnBuscar").addEventListener("click", () => {
    const ini = document.getElementById("dtInicio").value;
    const fin = document.getElementById("dtFin").value;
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
    const data = utils.generarDatosDemo(tanqueId, tIni, tFin);
    dt.clear().rows.add(data).draw();
    utils.toast("success", `Se cargaron ${data.length} registros.`);
  });

  document.getElementById("btnReporteExcel").addEventListener("click", () => {
    const headers = ["Fecha/Hora", "Evento", "Valor"];
    const rows = $("#tabla-resultados")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }

    const resumen = [
      ["Tanque", tanqueId, ""],
      ["Inicio", document.getElementById("dtInicio")?.value || "", ""],
      ["Fin", document.getElementById("dtFin")?.value || "", ""],
      ["Generado", new Date().toLocaleString(), ""],
    ];
    const blanco = [["", "", ""]];
    const aoa = [...resumen, ...blanco, headers, ...rows];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const startRow = resumen.length + blanco.length + 1;
    const endRow = startRow + rows.length;
    ws["!autofilter"] = { ref: `A${startRow}:C${endRow}` };
    ws["!freeze"] = { xSplit: 0, ySplit: startRow };
    ws["!cols"] = [{ wch: 20 }, { wch: 20 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, ws, "Datos");

    const iniVal = (document.getElementById("dtInicio")?.value || "").replace(
      /\D/g,
      ""
    );
    const finVal = (document.getElementById("dtFin")?.value || "").replace(
      /\D/g,
      ""
    );
    const filename = `reporte_${tanqueId}${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.xlsx`;
    XLSX.writeFile(wb, filename);

    utils.toast("success", "Excel generado.");
  });

  // Carga segura de imagen → retorna { dataUrl, format } o null
  async function loadLogoSafe(url) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return null;
      const blob = await res.blob();
      // Validamos tipo
      const mime = (blob.type || "").toLowerCase();
      const format = mime.includes("png")
        ? "PNG"
        : mime.includes("jpeg") || mime.includes("jpg")
        ? "JPEG"
        : null;
      if (!format) return null;

      // Blob → dataURL
      const dataUrl = await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = () => resolve(null);
        fr.readAsDataURL(blob);
      });
      return dataUrl ? { dataUrl, format } : null;
    } catch {
      return null;
    }
  }

  document
    .getElementById("btnReportePDF")
    .addEventListener("click", async () => {
      const rows = $("#tabla-resultados")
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
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const marginX = 15,
        startY = 20;

      // Cargar logo de forma segura; si falla, seguimos sin logo
      const logo = await loadLogoSafe("assets/img/logo.png");
      if (logo) {
        doc.addImage(logo.dataUrl, logo.format, marginX, startY - 10, 30, 15);
      }

      doc.setFontSize(16);
      doc.setTextColor(60, 0, 0);
      doc.text("Reporte de Tanque", marginX + 40, startY);
      doc.setFontSize(11);
      doc.text(`Tanque: ${tanqueId}`, marginX + 40, startY + 7);
      doc.text(
        `Rango: ${document.getElementById("dtInicio")?.value || "—"}  a  ${
          document.getElementById("dtFin")?.value || "—"
        }`,
        marginX + 40,
        startY + 14
      );

      const headers = ["Fecha/Hora", "Evento", "Valor"];
      doc.autoTable({
        startY: startY + 25,
        head: [headers],
        body: rows,
        styles: { fontSize: 9, cellPadding: 2 },
        headStyles: {
          fillColor: [128, 0, 0],
          textColor: 255,
          halign: "center",
        },
        alternateRowStyles: { fillColor: [248, 248, 248] },
        theme: "striped",
        didDrawPage: (data) => {
          const pw = doc.internal.pageSize.getWidth();
          const y = doc.internal.pageSize.getHeight() - 10;
          doc.setFontSize(9);
          doc.setTextColor(120);
          doc.text(
            `Generado: ${new Date().toLocaleString("es-MX")}`,
            marginX,
            y
          );
          doc.text("© Mi Empresa - Área de Operaciones", pw - marginX, y, {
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

      const fecha = new Date().toISOString().slice(0, 10);
      doc.save(`reporte_${tanqueId}_${fecha}.pdf`);
      utils.toast("success", "PDF generado.");
    });
}
