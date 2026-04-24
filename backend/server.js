import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE = path.join(__dirname, "data", "app-settings.json");

const DEFAULT_APP_SETTINGS = {
  language: "Cebuano",
  timezone: "GMT+8 (Philippines)",
  store_name: "Sari-Sari Store",
  store_address: "123 Barangay St, Example City",
  low_stock_alert: true,
  new_order_alert: true,
  new_user_alert: false,
};

function normalizeAppSettings(row) {
  const r = row && typeof row === "object" ? row : {};
  return {
    language: String(r.language || DEFAULT_APP_SETTINGS.language),
    timezone: String(r.timezone || DEFAULT_APP_SETTINGS.timezone),
    store_name: String(r.store_name || DEFAULT_APP_SETTINGS.store_name).trim() || DEFAULT_APP_SETTINGS.store_name,
    store_address: String(r.store_address || DEFAULT_APP_SETTINGS.store_address).trim() || DEFAULT_APP_SETTINGS.store_address,
    low_stock_alert: r.low_stock_alert === true || r.low_stock_alert === "true",
    new_order_alert: r.new_order_alert === true || r.new_order_alert === "true",
    new_user_alert: r.new_user_alert === true || r.new_user_alert === "true",
  };
}

function readSettingsFromFile() {
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, "utf8");
    return normalizeAppSettings(JSON.parse(raw));
  } catch {
    return normalizeAppSettings({});
  }
}

function writeSettingsToFile(settings) {
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf8");
}

const app = express();

// Supabase connection - MUST be before routes
const supabaseUrl = "https://hsgloysswerxirzeynwl.supabase.co"; // Fixed: supabase.co (not suppabase.co)
const supabaseKey = "sb_publishable_k2hNarOj0j1rXpOLGOPETw_JZkITGez";

const supabase = createClient(supabaseUrl, supabaseKey);

// Test connection on startup
console.log(" Testing Supabase connection...");
supabase.from('users').select('count').limit(1)
  .then(() => console.log(" Supabase connected successfully"))
  .catch((error) => {
    console.error(" Supabase connection error:", error.message);
    console.error("💡 Make sure 'users' table exists in Supabase");
  });

// CORS configuration
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5174'],
  credentials: true
}));
app.use(express.json());

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ ok: false, message: 'Internal server error' });
});

app.get("/", (req, res) => res.send("Backend is running"));

// Check if admin exists
app.get("/api/auth/check-admin", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .limit(1);

    if (error) {
      return res.status(500).json({ ok: false, hasAdmin: false });
    }

    return res.status(200).json({ ok: true, hasAdmin: data && data.length > 0 });
  } catch (error) {
    return res.status(500).json({ ok: false, hasAdmin: false });
  }
});

// Get all users from Supabase (Admin only)
app.get("/api/users", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, phone_number, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching users:", error);
      return res.status(500).json({ ok: false, message: error.message });
    }

    return res.status(200).json({ ok: true, users: data || [] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Create new user (Admin only)
app.post("/api/users", async (req, res) => {
  const { name, email, password, role, phone_number } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ ok: false, message: "Name, email, password, and role are required" });
  }

  if (password.length < 4) {
    return res.status(400).json({ ok: false, message: "Password must be at least 4 characters" });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ ok: false, message: "Invalid email format" });
  }

  try {
    // Check if email already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('email')
      .eq('email', email)
      .maybeSingle();

    if (existingUser) {
      return res.status(400).json({ ok: false, message: "Email already registered" });
    }

    const userData = { name, email, password, role: role || 'cashier' };
    if (phone_number) {
      userData.phone_number = phone_number;
    }

    const { data, error } = await supabase
      .from('users')
      .insert([userData])
      .select('id, name, email, role, phone_number');

    if (error) {
      console.error("Error creating user:", error);
      return res.status(500).json({ ok: false, message: error.message });
    }

    return res.status(200).json({ ok: true, user: data[0] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Update existing user (Admin only)
app.put("/api/users/:id", async (req, res) => {
  const { id } = req.params;
  const { name, email, password, role, phone_number } = req.body;

  if (!name || !email || !role) {
    return res
      .status(400)
      .json({ ok: false, message: "Name, email, and role are required" });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ ok: false, message: "Invalid email format" });
  }

  if (password && String(password).trim().length < 4) {
    return res
      .status(400)
      .json({ ok: false, message: "Password must be at least 4 characters" });
  }

  try {
    const userData = {
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      role,
      phone_number: phone_number || null,
    };

    if (password && String(password).trim().length > 0) {
      userData.password = String(password).trim();
    }

    const { data, error } = await supabase
      .from("users")
      .update(userData)
      .eq("id", id)
      .select("id, name, email, role, phone_number");

    if (error) {
      console.error("Error updating user:", error);
      return res.status(500).json({ ok: false, message: error.message });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    return res.status(200).json({ ok: true, user: data[0] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Delete existing user (Admin only)
app.delete("/api/users/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const { error, count } = await supabase
      .from("users")
      .delete({ count: "exact" })
      .eq("id", id);

    if (error) {
      console.error("Error deleting user:", error);
      return res.status(500).json({ ok: false, message: error.message });
    }

    if (count === 0) {
      return res.status(404).json({ ok: false, message: "User not found" });
    }

    return res.status(200).json({ ok: true, message: "User deleted successfully" });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const emailNorm = String(email || "").trim().toLowerCase();
  const passwordNorm = String(password || "").trim();

  console.log("Login attempt:", { email: emailNorm, password: passwordNorm ? "***" : "missing" });

  if (!emailNorm || !passwordNorm) {
    return res.status(400).json({ ok: false, message: "Email and password are required" });
  }

  try {
    // Check if user exists in Supabase
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', emailNorm)
      .single();

    if (error || !data) {
      return res.status(401).json({ ok: false, message: "Invalid email or password" });
    }

    // Simple password comparison (NOT SECURE for production - use bcrypt!)
    if (String(data.password || "") === passwordNorm) {
      return res.status(200).json({ 
        ok: true, 
        message: "Login successful",
        user: { 
          id: data.id, 
          name: data.name, 
          email: data.email,
          role: data.role || 'cashier' // Return user role
        }
      });
  }

  return res.status(401).json({ ok: false, message: "Invalid email or password" });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ ok: false, message: "Server error. Please try again." });
  }
});

app.post("/register", async (req, res) => {
  const { name, email, password, confirmPassword, phone_number } = req.body;

  const emailNorm = String(email || "").trim().toLowerCase();
  const passwordNorm = String(password || "").trim();
  const confirmNorm = String(confirmPassword || "").trim();

  console.log("Register attempt:", { name, email: emailNorm, password: passwordNorm ? "***" : "missing", phone_number: phone_number ? "***" : "missing" });

  // Validation
  if (!name || !emailNorm || !passwordNorm || !confirmNorm) {
    return res.status(400).json({ ok: false, message: "All fields are required" });
  }

  if (passwordNorm !== confirmNorm) {
    return res.status(400).json({ ok: false, message: "Passwords do not match" });
  }

  if (passwordNorm.length < 4) {
    return res.status(400).json({ ok: false, message: "Password must be at least 4 characters" });
  }

  if (phone_number && String(phone_number).length < 10) {
    return res.status(400).json({ ok: false, message: "Invalid phone number" });
  }

  // Simple email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(emailNorm)) {
    return res.status(400).json({ ok: false, message: "Invalid email format" });
  }

  try {
    // Check if email already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('email')
      .eq('email', emailNorm)
      .maybeSingle();

    if (existingUser) {
      return res.status(400).json({ ok: false, message: "Email already registered" });
    }

    // Check if admin already exists
    const { data: adminCheck } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .limit(1);

    // If admin exists, block registration - only admin can create users
    if (adminCheck && adminCheck.length > 0) {
      return res.status(403).json({ 
        ok: false, 
        message: "Registration is disabled. Admin account already exists. Please contact the administrator to create your account." 
      });
    }

    // First registration becomes admin
    const userRole = 'admin';

    // Insert new user to Supabase
    // ⚠️ NOTE: In production, hash the password with bcrypt!
    const userData = { name, email: emailNorm, password: passwordNorm, role: userRole };
    if (phone_number) {
      userData.phone_number = phone_number;
    }
    
    const { data, error } = await supabase
      .from('users')
      .insert([userData])
      .select();

    if (error) {
      console.error("Supabase insert error:", error);
      if (error.code === 'PGRST116' || error.message?.includes('relation') || error.message?.includes('does not exist')) {
        return res.status(500).json({ 
          ok: false, 
          message: "Database table 'users' not found. Please create it in Supabase." 
        });
      }
      return res.status(500).json({ 
        ok: false, 
        message: `Registration failed: ${error.message}` 
      });
    }

    console.log("✅ User registered:", data[0].email, "Role:", userRole);
    return res.status(200).json({ 
      ok: true, 
      message: "Registration successful! You can now login.",
      user: { 
        id: data[0].id, 
        name: data[0].name, 
        email: data[0].email,
        role: userRole
      }
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ 
      ok: false, 
      message: `Server error: ${error.message}` 
    });
  }
});

// ============================================
// PRODUCTS API ENDPOINTS
// ============================================

// Get all products
app.get("/api/products", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching products:", error);
      return res.status(500).json({ ok: false, message: error.message });
    }

    return res.status(200).json({ ok: true, products: data || [] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Create new product
app.post("/api/products", async (req, res) => {
  const { name, barcode, category_id, description, price, cost, stock_quantity, reorder_point, unit } = req.body;

  if (!name || !price || stock_quantity === undefined) {
    return res.status(400).json({ ok: false, message: "Name, price, and stock quantity are required" });
  }

  if (price <= 0) {
    return res.status(400).json({ ok: false, message: "Price must be greater than 0" });
  }

  try {
    const productData = {
      name,
      barcode: barcode || null,
      category_id: category_id || null,
      description: description || null,
      price: parseFloat(price),
      cost: cost ? parseFloat(cost) : null,
      stock_quantity: parseInt(stock_quantity),
      reorder_point: reorder_point ? parseInt(reorder_point) : 10,
      unit: unit || 'piece'
    };

    const { data, error } = await supabase
      .from('products')
      .insert([productData])
      .select('*');

    if (error) {
      console.error("Error creating product:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      
      // Provide more specific error messages
      if (error.code === 'PGRST116' || error.message?.includes('relation') || error.message?.includes('does not exist')) {
        return res.status(500).json({ 
          ok: false, 
          message: "Products table not found. Please run CREATE_TABLES.sql in Supabase to create the tables." 
        });
      }
      
      return res.status(500).json({ ok: false, message: error.message || 'Failed to create product' });
    }

    console.log("✅ Product created:", data[0].name);
    return res.status(200).json({ ok: true, product: data[0] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Update existing product
app.put("/api/products/:id", async (req, res) => {
  const { id } = req.params;
  const { name, barcode, category_id, description, price, cost, stock_quantity, reorder_point, unit } = req.body;

  if (!name || !price || stock_quantity === undefined) {
    return res.status(400).json({ ok: false, message: "Name, price, and stock quantity are required" });
  }

  if (price <= 0) {
    return res.status(400).json({ ok: false, message: "Price must be greater than 0" });
  }

  try {
    const productData = {
      name,
      barcode: barcode || null,
      category_id: category_id || null,
      description: description || null,
      price: parseFloat(price),
      cost: cost ? parseFloat(cost) : null,
      stock_quantity: parseInt(stock_quantity),
      reorder_point: reorder_point ? parseInt(reorder_point) : 10,
      unit: unit || 'piece'
    };

    const { data, error } = await supabase
      .from('products')
      .update(productData)
      .eq('id', id)
      .select('*');

    if (error) {
      console.error("Error updating product:", error);
      // More specific: only treat as "table not found" when the relation itself is missing
      if (
        error.code === 'PGRST116' ||
        (typeof error.message === 'string' &&
          (error.message.includes('relation "products" does not exist') ||
           error.message.includes('relation public.products does not exist')))
      ) {
        return res.status(500).json({
          ok: false,
          message: "Products table not found. Please run CREATE_TABLES.sql in Supabase to create the tables."
        });
      }

      return res.status(500).json({ ok: false, message: error.message || 'Failed to update product' });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({ ok: false, message: "Product not found" });
    }

    const updated = Array.isArray(data) ? data[0] : data;

    console.log("✅ Product updated:", updated.name || updated.id);
    return res.status(200).json({ ok: true, product: updated });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Delete product
app.delete("/api/products/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const { error, count } = await supabase
      .from('products')
      .delete({ count: 'exact' })
      .eq('id', id);

    if (error) {
      console.error("Error deleting product:", error);
      // More specific: only treat as "table not found" when the relation itself is missing
      if (
        error.code === 'PGRST116' ||
        (typeof error.message === 'string' &&
          (error.message.includes('relation \"products\" does not exist') ||
           error.message.includes('relation public.products does not exist')))
      ) {
        return res.status(500).json({
          ok: false,
          message: "Products table not found. Please run CREATE_TABLES.sql in Supabase to create the tables."
        });
      }

      return res.status(500).json({ ok: false, message: error.message || "Failed to delete product" });
    }

    if (count === 0) {
      return res.status(404).json({ ok: false, message: "Product not found" });
    }

    return res.status(200).json({ ok: true, message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ============================================
// CUSTOMERS API ENDPOINTS
// ============================================

// Get all customers
app.get("/api/customers", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching customers:", error);
      return res.status(500).json({ ok: false, message: error.message });
    }

    return res.status(200).json({ ok: true, customers: data || [] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Create new customer
app.post("/api/customers", async (req, res) => {
  const { name, phone_number, address, email } = req.body;

  if (!name) {
    return res.status(400).json({ ok: false, message: "Name is required" });
  }

  try {
    const customerData = {
      name,
      phone_number: phone_number || null,
      address: address || null,
      email: email || null
    };

    const { data, error } = await supabase
      .from('customers')
      .insert([customerData])
      .select('*');

    if (error) {
      console.error("Error creating customer:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      
      // Provide more specific error messages
      if (error.code === 'PGRST116' || error.message?.includes('relation') || error.message?.includes('does not exist')) {
        return res.status(500).json({ 
          ok: false, 
          message: "Customers table not found. Please run CREATE_TABLES.sql in Supabase to create the tables." 
        });
      }
      
      return res.status(500).json({ ok: false, message: error.message || 'Failed to create customer' });
    }

    console.log("✅ Customer created:", data[0].name);
    return res.status(200).json({ ok: true, customer: data[0] });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Update existing customer
app.put("/api/customers/:id", async (req, res) => {
  const { id } = req.params;
  const { name, phone_number, address, email } = req.body;

  if (!name) {
    return res.status(400).json({ ok: false, message: "Name is required" });
  }

  try {
    const customerData = {
      name,
      phone_number: phone_number || null,
      address: address || null,
      email: email || null
    };

    const { data, error } = await supabase
      .from('customers')
      .update(customerData)
      .eq('id', id)
      .select('*');

    if (error) {
      console.error("Error updating customer:", error);
      if (
        error.code === 'PGRST116' ||
        (typeof error.message === 'string' &&
          (error.message.includes('relation "customers" does not exist') ||
           error.message.includes('relation public.customers does not exist')))
      ) {
        return res.status(500).json({
          ok: false,
          message: "Customers table not found. Please run CREATE_TABLES.sql in Supabase to create the tables."
        });
      }

      return res.status(500).json({ ok: false, message: error.message || 'Failed to update customer' });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({ ok: false, message: "Customer not found" });
    }

    const updated = Array.isArray(data) ? data[0] : data;
    console.log("✅ Customer updated:", updated.name || updated.id);
    return res.status(200).json({ ok: true, customer: updated });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Delete customer
app.delete("/api/customers/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const { error, count } = await supabase
      .from('customers')
      .delete({ count: 'exact' })
      .eq('id', id);

    if (error) {
      console.error("Error deleting customer:", error);
      if (
        error.code === 'PGRST116' ||
        (typeof error.message === 'string' &&
          (error.message.includes('relation \"customers\" does not exist') ||
           error.message.includes('relation public.customers does not exist')))
      ) {
        return res.status(500).json({
          ok: false,
          message: "Customers table not found. Please run CREATE_TABLES.sql in Supabase to create the tables."
        });
      }

      return res.status(500).json({ ok: false, message: error.message || "Failed to delete customer" });
    }

    if (count === 0) {
      return res.status(404).json({ ok: false, message: "Customer not found" });
    }

    return res.status(200).json({ ok: true, message: "Customer deleted successfully" });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ============================================
// SALES API ENDPOINTS
// ============================================

// Get sales (for reports) - optional ?period=daily|weekly|monthly
app.get("/api/sales", async (req, res) => {
  const { period } = req.query;

  try {
    let query = supabase
      .from('sales')
      // Include related customer info for reports
      .select('*, customers(name, phone_number)')
      .order('created_at', { ascending: false });

    if (period === 'daily' || period === 'weekly' || period === 'monthly') {
      const now = new Date();
      let start = new Date(now);

      if (period === 'daily') {
        start.setHours(0, 0, 0, 0);
      } else if (period === 'weekly') {
        start.setDate(start.getDate() - 7);
      } else if (period === 'monthly') {
        start.setMonth(start.getMonth() - 1);
      }
      const startStr = start.toISOString();
      query = query.gte('created_at', startStr);
    }

    const { data: sales, error } = await query;

    if (error) {
      console.error("Error fetching sales:", error);
      if (error.message?.includes('does not exist') || error.code === 'PGRST116') {
        return res.status(500).json({ ok: false, message: "Sales table not found. Run SALES_TABLES.sql in Supabase." });
      }
      return res.status(500).json({ ok: false, message: error.message });
    }

    const list = sales || [];
    const totalRevenue = list.reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0);
    const totalDiscount = list.reduce((sum, s) => sum + parseFloat(s.discount_amount || 0), 0);

    return res.status(200).json({
      ok: true,
      sales: list,
      summary: {
        transactionCount: list.length,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalDiscount: Math.round(totalDiscount * 100) / 100
      }
    });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// Create sale (checkout) - saves transaction, deducts stock, creates customer if new
app.post("/api/sales", async (req, res) => {
  const { items, customer_id, new_customer, cashier_id, subtotal, discount_amount, total_amount } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, message: "Cart items are required" });
  }

  if (!customer_id && !new_customer?.name) {
    return res.status(400).json({ ok: false, message: "Select a customer or enter new customer name" });
  }

  if (subtotal === undefined || total_amount === undefined) {
    return res.status(400).json({ ok: false, message: "Subtotal and total amount are required" });
  }

  try {
    let finalCustomerId = customer_id;

    // Create new customer if provided
    if (!customer_id && new_customer?.name) {
      const { data: newCust, error: custErr } = await supabase
        .from('customers')
        .insert([{
          name: new_customer.name,
          phone_number: new_customer.phone_number || null,
          address: null,
          email: null
        }])
        .select('id')
        .single();

      if (custErr) {
        console.error("Error creating customer:", custErr);
        return res.status(500).json({ ok: false, message: custErr.message || "Failed to create customer" });
      }
      finalCustomerId = newCust.id;
    }

    // Validate stock before proceeding
    for (const item of items) {
      const { data: prod } = await supabase
        .from('products')
        .select('id, name, stock_quantity')
        .eq('id', item.product_id)
        .single();

      if (!prod) {
        return res.status(400).json({ ok: false, message: `Product not found: ${item.product_id}` });
      }
      const currentStock = parseInt(prod.stock_quantity) || 0;
      const qty = parseInt(item.quantity) || 0;
      if (qty > currentStock) {
        return res.status(400).json({ ok: false, message: `Insufficient stock for "${prod.name}". Available: ${currentStock}` });
      }
    }

    const transactionNumber = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    // Create sale record
    const { data: sale, error: saleErr } = await supabase
      .from('sales')
      .insert([{
        transaction_number: transactionNumber,
        customer_id: finalCustomerId || null,
        cashier_id: cashier_id || null,
        subtotal: parseFloat(subtotal),
        discount_amount: parseFloat(discount_amount || 0),
        total_amount: parseFloat(total_amount)
      }])
      .select('id')
      .single();

    if (saleErr) {
      console.error("Error creating sale:", saleErr);
      if (saleErr.message?.includes('does not exist') || saleErr.code === 'PGRST116') {
        return res.status(500).json({ ok: false, message: "Sales table not found. Run SALES_TABLES.sql in Supabase." });
      }
      return res.status(500).json({ ok: false, message: saleErr.message });
    }

    // Create sale items and deduct stock
    for (const item of items) {
      const sub = parseFloat(item.unit_price || item.price) * parseInt(item.quantity);
      await supabase.from('sale_items').insert([{
        sale_id: sale.id,
        product_id: item.product_id,
        product_name: item.name || item.product_name,
        quantity: parseInt(item.quantity),
        unit_price: parseFloat(item.unit_price || item.price),
        subtotal: sub
      }]);

      const { data: prod } = await supabase
        .from('products')
        .select('stock_quantity')
        .eq('id', item.product_id)
        .single();

      const newStock = Math.max(0, (parseInt(prod?.stock_quantity) || 0) - parseInt(item.quantity));
      await supabase
        .from('products')
        .update({ stock_quantity: newStock })
        .eq('id', item.product_id);
    }

    console.log("✅ Sale completed:", transactionNumber);
    return res.status(200).json({ ok: true, sale: { id: sale.id, transaction_number: transactionNumber } });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ============================================
// APP SETTINGS (admin Settings page)
// ============================================

app.get("/api/settings", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.warn("app_settings read:", error.message);
      const fallback = readSettingsFromFile();
      return res.status(200).json({ ok: true, settings: fallback, source: "file" });
    }

    const settings = normalizeAppSettings({ ...DEFAULT_APP_SETTINGS, ...data });
    return res.status(200).json({ ok: true, settings, source: data ? "database" : "defaults" });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

app.put("/api/settings", async (req, res) => {
  const { language, timezone, store_name, store_address, low_stock_alert, new_order_alert, new_user_alert } = req.body || {};

  if (!String(store_name || "").trim() || !String(store_address || "").trim()) {
    return res.status(400).json({ ok: false, message: "Store name and address are required" });
  }

  const settings = normalizeAppSettings({
    language,
    timezone,
    store_name,
    store_address,
    low_stock_alert,
    new_order_alert,
    new_user_alert,
  });

  const row = {
    id: 1,
    ...settings,
    updated_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabase.from("app_settings").upsert(row, { onConflict: "id" });

    if (error) {
      console.warn("app_settings upsert:", error.message);
      writeSettingsToFile(settings);
      return res.status(200).json({
        ok: true,
        settings,
        source: "file",
        message: "Saved locally on server. Run backend/sql/app_settings.sql in Supabase to sync to the database.",
      });
    }

    return res.status(200).json({ ok: true, settings, source: "database" });
  } catch (error) {
    console.error("Error:", error);
    writeSettingsToFile(settings);
    return res.status(200).json({ ok: true, settings, source: "file" });
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running: http://localhost:${port}`));

export default app;