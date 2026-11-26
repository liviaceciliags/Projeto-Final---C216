export const marketToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const displayDate = (value) =>
  value ? value.split("-").reverse().join("/") : "Não informada";
export const productAvailability = (product, today = marketToday()) => {
  if (!product.harvested_on || !product.expires_on) return "pending_dates";
  return product.expires_on < today ? "expired" : product.availability;
};
