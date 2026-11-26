export const money = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(value),
  );
export const roles = {
  customer: "Cliente",
  producer: "Produtor",
  courier: "Entregador",
  admin: "Administrador",
};
export const categories = {
  vegetables: "Legumes",
  fruits: "Frutas",
  greens: "Verduras",
  dairy: "Laticínios",
  pantry: "Da roça",
};
export const states =
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
    " ",
  );
export const statuses = {
  placed: "Pedido recebido",
  confirmed: "Confirmado",
  ready: "Pronto",
  in_transit: "Em entrega",
  completed: "Concluído",
  canceled: "Cancelado",
};

export function orderActions(order, user) {
  if (user.role === "customer")
    return ["placed", "confirmed"].includes(order.status)
      ? [["cancel", "Cancelar pedido"]]
      : [];
  if (user.role === "producer") {
    if (order.status === "placed")
      return [
        ["confirm", "Confirmar"],
        ["cancel", "Cancelar pedido"],
      ];
    if (order.status === "confirmed")
      return [
        ["ready", "Marcar como pronto"],
        ["cancel", "Cancelar pedido"],
      ];
    if (order.status === "ready" && order.fulfillment === "pickup")
      return [["complete", "Confirmar retirada"]];
  }
  if (user.role === "courier" && order.status === "in_transit")
    return [["complete", "Concluir entrega"]];
  return [];
}
