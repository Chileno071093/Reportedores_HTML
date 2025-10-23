// Alertify wrapper
export const toast = (type, msg) => (alertify[type] || alertify.message)(msg);
alertify.set("notifier", "position", "top-right");
