import { useEffect, useState } from "react";
import { API_URL } from "../../utils/constants.js";
import { t } from "../../i18n/appStrings.js";

export default function NewSale({ user, language = 'English' }) {
  const tr = (key) => t(key, language);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState([]);

  const [selectedCustomerId, setSelectedCustomerId] = useState("walkin");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoDiscountEnabled, setAutoDiscountEnabled] = useState(false);
  const [showDiscountPrompt, setShowDiscountPrompt] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchCustomers();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/products`);
      const data = await res.json();
      if (data.ok) {
        setProducts(data.products || []);
      }
    } catch (err) {
      console.error("Error loading products:", err);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await fetch(`${API_URL}/api/customers`);
      const data = await res.json();
      if (data.ok) {
        setCustomers(data.customers || []);
      }
    } catch (err) {
      console.error("Error loading customers:", err);
    }
  };

  const handleAddToCart = () => {
    setMessage("");
    setMessageType("");

    if (!selectedProductId) {
      setMessage("Please select a product.");
      setMessageType("error");
      return;
    }

    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setMessage("Quantity must be at least 1.");
      setMessageType("error");
      return;
    }

    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          quantity: qty,
        },
      ];
    });
    setQuantity(1);
  };

  const handleRemoveFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discount = autoDiscountEnabled && subtotal >= 5000 ? subtotal * 0.3 : 0;
  const total = subtotal - discount;

  useEffect(() => {
    if (subtotal >= 5000 && !autoDiscountEnabled && cart.length > 0) {
      setShowDiscountPrompt(true);
    } else if (subtotal < 5000) {
      setShowDiscountPrompt(false);
      setAutoDiscountEnabled(false);
    }
  }, [subtotal, autoDiscountEnabled, cart.length]);

  const handleCheckout = async () => {
    setMessage("");
    setMessageType("");

    if (cart.length === 0) {
      setMessage("Please add at least one product to the cart.");
      setMessageType("error");
      return;
    }

    setLoading(true);
    try {
      const isWalkin = selectedCustomerId === 'walkin' || !selectedCustomerId;
      const payload = {
        items: cart.map((item) => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
          price: item.price,
          name: item.name,
        })),
        customer_id: isWalkin ? null : (selectedCustomerId || null),
        new_customer: isWalkin && newCustomerName
          ? { name: newCustomerName, phone_number: newCustomerPhone || null }
          : null,
        cashier_id: user?.id || null,
        subtotal,
        discount_amount: discount,
        total_amount: total,
      };

      const res = await fetch(`${API_URL}/api/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.ok) {
        setCart([]);
        setSelectedProductId("");
        setQuantity(1);
        setSelectedCustomerId("walkin");
        setNewCustomerName("");
        setNewCustomerPhone("");
        setMessage("Transaction completed successfully. Stock updated.");
        setMessageType("success");
        fetchProducts();
        fetchCustomers();
      } else {
        setMessage(data.message || "Checkout failed.");
        setMessageType("error");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      setMessage("Unable to complete checkout. Please check if the server is running.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="manage-section">
      <div className="section-header">
        <h3>{tr('cashier_new_sale_title')}</h3>
      </div>

      {/* Product selection */}
      <div className="info-card">
        <div className="info-icon">🛒</div>
        <div className="info-content">
          <h4>{tr('cashier_select_products')}</h4>
          <p>
            Choose products, set quantity, and the system will auto-calculate
            your total. When the subtotal reaches ₱5,000 or more, you can choose
            to apply a 30% discount for this customer.
          </p>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">{tr('cashier_product_label')}</label>
          <select
            className="form-input"
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
          >
            <option value="">Select product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ₱{Number(p.price).toFixed(2)}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">{tr('cashier_quantity_label')}</label>
          <input
            type="number"
            className="form-input"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
        <div className="form-group" style={{ alignSelf: "flex-end" }}>
          <button
            type="button"
            className="btn-primary"
            onClick={handleAddToCart}
          >
            {tr('cashier_add_to_cart')}
          </button>
        </div>
      </div>

      {/* Cart table */}
      <div className="products-table-container" style={{ marginTop: 16 }}>
        {cart.length === 0 ? (
          <div className="empty-state">
            {tr('cashier_cart_empty')}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>₱{item.price.toFixed(2)}</td>
                  <td>{item.quantity}</td>
                  <td>₱{(item.price * item.quantity).toFixed(2)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleRemoveFromCart(item.id)}
                    >
                      {tr('cashier_remove')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Customer selection */}
      <div className="info-card" style={{ marginTop: 24 }}>
        <div className="info-icon">👥</div>
        <div className="info-content">
          <h4>{tr('cashier_customer_input_title')}</h4>
          <p>
            Select an existing customer or register a new one for this
            transaction.
          </p>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">{tr('cashier_returning_customer')}</label>
          <select
            className="form-input"
            value={selectedCustomerId}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedCustomerId(val);
              // If an existing registered customer is selected, clear the new-customer fields
              if (val !== "walkin" && val !== "") {
                setNewCustomerName("");
                setNewCustomerPhone("");
              }
            }}
          >
            <option value="walkin">🚶 Walk-in Customer (No record)</option>
            <option value="" disabled>── Registered Customers ──</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone_number ? `(${c.phone_number})` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">{tr('cashier_new_customer_name')}</label>
          <input
            className="form-input"
            type="text"
            value={newCustomerName}
            onChange={(e) => setNewCustomerName(e.target.value)}
            placeholder="Enter full name"
            disabled={selectedCustomerId !== "walkin" && selectedCustomerId !== ""}
            style={{
              opacity: selectedCustomerId !== "walkin" && selectedCustomerId !== "" ? 0.5 : 1,
              cursor: selectedCustomerId !== "walkin" && selectedCustomerId !== "" ? "not-allowed" : "text",
            }}
          />
        </div>
        <div className="form-group">
          <label className="form-label">{tr('cashier_new_customer_contact')}</label>
          <input
            className="form-input"
            type="text"
            value={newCustomerPhone}
            onChange={(e) => setNewCustomerPhone(e.target.value)}
            placeholder="09XX XXX XXXX"
            disabled={selectedCustomerId !== "walkin" && selectedCustomerId !== ""}
            style={{
              opacity: selectedCustomerId !== "walkin" && selectedCustomerId !== "" ? 0.5 : 1,
              cursor: selectedCustomerId !== "walkin" && selectedCustomerId !== "" ? "not-allowed" : "text",
            }}
          />
        </div>
      </div>

      {/* Discount / total summary */}
      <div className="info-card warning" style={{ marginTop: 24 }}>
        <div className="info-icon">💸</div>
        <div className="info-content">
          <h4>{tr('cashier_discount_title')}</h4>
          <p>
            The system automatically applies a <strong>30% discount</strong>{" "}
            when the subtotal reaches <strong>₱5,000</strong> or more.
          </p>
          <p>
            <strong>Subtotal:</strong> ₱{subtotal.toFixed(2)} <br />
            <strong>Discount{subtotal >= 5000 ? " (30% if applied)" : ""}:</strong> ₱{discount.toFixed(2)}{" "}
            <br />
            <strong>Total to Pay:</strong> ₱{total.toFixed(2)}
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`form-message ${
            messageType === "success" ? "success" : "error"
          }`}
          style={{ marginTop: 16 }}
        >
          {message}
        </div>
      )}

      <div className="form-actions" style={{ marginTop: 16 }}>
        <button
          type="button"
          className="btn-primary"
          onClick={handleCheckout}
          disabled={loading}
        >
          {loading ? tr('cashier_processing') : tr('cashier_confirm_checkout')}
        </button>
      </div>

      {showDiscountPrompt && (
        <div
          className="modal-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 50,
          }}
        >
          <div
            className="modal-content"
            style={{
              background: "#fff",
              borderRadius: 12,
              padding: 24,
              maxWidth: 480,
              width: "90%",
              boxShadow: "0 10px 25px rgba(15,23,42,0.25)",
            }}
          >
            <h4 style={{ marginTop: 0 }}>Apply discount for this customer?</h4>
            <p style={{ marginBottom: 16 }}>
              The current subtotal is <strong>₱{subtotal.toFixed(2)}</strong>. You
              can apply a <strong>30% discount</strong> to this transaction for the
              selected customer.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setAutoDiscountEnabled(false);
                  setShowDiscountPrompt(false);
                }}
              >
                No discount
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setAutoDiscountEnabled(true);
                  setShowDiscountPrompt(false);
                }}
              >
                Apply 30% discount
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
