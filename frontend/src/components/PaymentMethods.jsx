export const paymentMethods = { card: "Cartão", pix: "Pix", cash: "Dinheiro" };

export function PaymentMethods({ methods = [] }) {
  return (
    <div className="payment-methods">
      <strong>Formas de pagamento aceitas</strong>
      {methods.length ? (
        <div className="payment-tags">
          {methods.map((method) => (
            <span key={method}>{paymentMethods[method]}</span>
          ))}
        </div>
      ) : (
        <p className="muted small-copy">
          O produtor ainda não informou. Combine antes de pagar.
        </p>
      )}
    </div>
  );
}
