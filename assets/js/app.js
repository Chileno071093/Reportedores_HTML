export function setNavState(state) {
  navState = state;
}

import { toast } from "./utils/toast.js";
import {
  generarDatosDemo,
  generarDatosTPDDemo,
  generarResumenCOPDemo,
  generarDatosCOPDemo,
  generarResumenCIPDemo,
  generarDatosCIPDemo,
  generarDatosAreaDemo,
  generarDatosAuditDemo,
} from "./utils/demoData.js";

import { renderTanques } from "./modules/tanques.js";
import { renderFiltrosPrensa } from "./modules/filtrosPrensa.js";
import { renderCops } from "./modules/cops.js";
import { renderCip } from "./modules/cip.js";
import { renderTransmisoresPD } from "./modules/tpd.js";
import { renderPresionesAreas } from "./modules/areas.js";
import { renderAuditTrail } from "./modules/auditTrail.js";

export let navState = "home";

export const dom = {
  contentArea: document.getElementById("content-area"),
  pageSubtitle: document.getElementById("page-subtitle"),
  btnBack: document.getElementById("btn-back"),
  sidebarEl: document.getElementById("sidebar"),
};

// Utilidades globales
export const utils = {
  toast,
  generarDatosDemo,
  generarDatosTPDDemo,
  generarResumenCOPDemo,
  generarDatosCOPDemo,
  generarResumenCIPDemo,
  generarDatosCIPDemo,
  generarDatosAreaDemo,
  generarDatosAuditDemo,
};

// Inicializar offcanvas (evita error de backdrop)
document.addEventListener("DOMContentLoaded", () => {
  if (dom.sidebarEl) {
    let inst = bootstrap.Offcanvas.getInstance(dom.sidebarEl);
    if (!inst) {
      inst = new bootstrap.Offcanvas(dom.sidebarEl, {
        backdrop: true,
        scroll: true,
      });
    }
  }
});

// Cierra el offcanvas en móvil
function closeOffcanvasIfNeeded() {
  try {
    if (!dom.sidebarEl) return;
    const inst = bootstrap.Offcanvas.getInstance(dom.sidebarEl);
    if (inst) inst.hide();
  } catch (e) {
    console.warn("Offcanvas no inicializado:", e?.message);
  }
}

// Marca el link activo del sidebar
function setActive(linkId) {
  document
    .querySelectorAll(".sidebar-link")
    .forEach((a) => a.classList.remove("active"));
  const el = document.getElementById(linkId);
  if (el) el.classList.add("active");
}

// --- Handlers del menú lateral ---
function attachSidebarHandlers() {
  const go = (fn, state, linkId, title) => {
    // título y estado visual
    document.querySelector("header h1").textContent = title;
    setActive(linkId);
    dom.pageSubtitle.classList.add("d-none");

    // renderiza la vista
    fn();
    navState = state;

    // SIEMPRE mostrar "Regresar" cuando entras desde el lateral
    dom.btnBack.classList.remove("d-none");

    closeOffcanvasIfNeeded();
  };

  document.getElementById("nav-tanques")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(
      () => renderTanques(),
      "tanques",
      "nav-tanques",
      "Tanques 02-01-0001 al 02-01-0016"
    );
  });
  document.getElementById("nav-filtros")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(() => renderFiltrosPrensa(), "filtros", "nav-filtros", "Filtros Prensa");
  });
  document.getElementById("nav-cops")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(() => renderCops(), "cops", "nav-cops", "COP´s");
  });
  document.getElementById("nav-cip")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(() => renderCip(), "cip", "nav-cip", "CIP");
  });
  document.getElementById("nav-tpd")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(
      () => renderTransmisoresPD(),
      "tpd",
      "nav-tpd",
      "Transmisores de Presión Diferencial"
    );
  });
  document.getElementById("nav-areas")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(
      () => renderPresionesAreas(),
      "areas",
      "nav-areas",
      "Presiones Diferenciales Áreas 1 al 22"
    );
  });
  document.getElementById("nav-audit")?.addEventListener("click", (e) => {
    e.preventDefault();
    go(() => renderAuditTrail(), "audit", "nav-audit", "Audit Trail");
  });
}

attachSidebarHandlers();

// --- BOTÓN REGRESAR (NAVEGACIÓN JERÁRQUICA) ---
dom.btnBack.addEventListener("click", () => {
  switch (navState) {
    // Detalles → Listas
    case "tanque-detalle":
      import("./modules/tanques.js").then((m) => m.renderTanques());
      navState = "tanques";
      document.querySelector("header h1").textContent =
        "Tanques 02-01-0001 al 02-01-0016";
      break;

    case "cop-detalle":
      import("./modules/cops.js").then((m) => m.renderCops());
      navState = "cops";
      document.querySelector("header h1").textContent = "COP´s";
      break;

    case "area-detalle":
      import("./modules/areas.js").then((m) => m.renderPresionesAreas());
      navState = "areas";
      document.querySelector("header h1").textContent =
        "Presiones Diferenciales Áreas 1 al 22";
      break;

    // Listas → Home
    case "tanques":
    case "filtros":
    case "cops":
    case "cip":
    case "tpd":
    case "areas":
    case "audit":
    default:
      dom.contentArea.innerHTML = "";
      document.querySelector("header h1").textContent = "Panel principal";
      dom.pageSubtitle.textContent = "Selecciona una opción del menú lateral.";
      dom.pageSubtitle.classList.remove("d-none");
      dom.btnBack.classList.add("d-none");
      document
        .querySelectorAll(".sidebar-link")
        .forEach((a) => a.classList.remove("active"));
      navState = "home";
      break;
  }
});
