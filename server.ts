import express from "express";
import path from "path";
import dns from "dns";
import { createServer as createViteServer } from "vite";
import jwt from "jsonwebtoken";
import { PRODUCTS_DATA, CATEGORIES } from "./src/data/products";
import { Product, SpringLog, MySQLTable, CartItem } from "./src/types";

// Workaround for some Node systems to prefer IPv4 over IPv6
dns.setDefaultResultOrder('ipv4first');

const app = express();
const PORT = 3000;

app.use(express.json());

const JWT_SECRET = "onyx-luxe-distributed-microservices-super-key-2026";

// ----------------------------------------------------
// DATABASE INITIALIZATION & IN-MEMORY CLUSTERS
// ----------------------------------------------------
let products: Product[] = JSON.parse(JSON.stringify(PRODUCTS_DATA));

let users = [
  {
    id: 1,
    username: 'nikhil_customer',
    email: 'nikhil@onyx.luxe',
    role: 'CUSTOMER',
    fullName: 'Nikhil Kudale',
    password: 'password123'
  },
  {
    id: 2,
    username: 'admin_flipkart',
    email: 'admin@flipkart.com',
    role: 'ADMIN',
    fullName: 'Flipkart Administrator',
    password: 'adminpassword'
  },
  {
    id: 3,
    username: 'admin_onyx',
    email: 'admin@onyx.luxe',
    role: 'ADMIN',
    fullName: 'Onyx Administrator',
    password: 'adminpassword'
  }
];

let orders: any[] = [];
let logs: SpringLog[] = [];

// Logger Helper
function addLog(
  level: "INFO" | "WARN" | "ERROR",
  service: "Gateway" | "AuthService" | "ProductService" | "OrderService",
  message: string,
  endpoint?: string,
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  reqObj?: any,
  resObj?: any,
  sqlQuery?: string
) {
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19) + '.502';
  const prefix = `com.onyx.${service.toLowerCase()}`;
  const log: SpringLog = {
    id: Math.random().toString(36).substring(7),
    timestamp,
    level,
    className: `${prefix}.controller.MainController`,
    message: `[${service.toUpperCase()}] ${message}`,
    endpoint,
    method,
    requestBody: reqObj ? JSON.stringify(reqObj, null, 2) : undefined,
    responseBody: resObj ? JSON.stringify(resObj, null, 2) : undefined,
    sqlQuery
  };
  logs.push(log);
  
  // Cap logs to prevent memory leaks
  if (logs.length > 500) {
    logs.shift();
  }
}

// Map schema state to UI developer database tables
function getDatabaseTablesView(): MySQLTable[] {
  return [
    {
      name: "products",
      columns: ["id", "title", "category", "price", "stock", "brand"],
      rows: products.map(p => ({
        id: p.id,
        title: p.title.substring(0, 30) + (p.title.length > 30 ? "..." : ""),
        category: p.category,
        price: `₹${p.price.toLocaleString("en-IN")}`,
        stock: p.stock,
        brand: p.brand
      }))
    },
    {
      name: "users",
      columns: ["id", "username", "email", "role", "full_name"],
      rows: users.map(u => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        full_name: u.fullName
      }))
    },
    {
      name: "orders",
      columns: ["id", "order_date", "total_amount", "status", "transaction_id"],
      rows: orders.map(o => ({
        id: o.id,
        order_date: (o.createdAt || "").replace('T', ' ').substring(0, 16),
        total_amount: `₹${o.finalTotal.toLocaleString("en-IN")}`,
        status: o.orderStatus,
        transaction_id: o.springOrderLogId || ""
      }))
    }
  ];
}

// Trigger standard start-up logs
addLog("INFO", "Gateway", "Spring Cloud Microservice Gateway initialized on port 8080 (Docker: 3000 Proxy proxying to 8080).");
addLog("INFO", "AuthService", "Securing user authorization routes. Spring Security filter chain instantiated with Stateless JWT filters.");
addLog("INFO", "ProductService", "JDBC Catalog loaded with 18 original handcrafted masterpieces.");
addLog("INFO", "OrderService", "Logistics gateway active. Order items mapping JPA links created successfully.");

// ----------------------------------------------------
// MIDDLEWARE: SECURITY AUTH HEADER extraction
// ----------------------------------------------------
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      req.user = null;
    } else {
      req.user = user;
    }
    next();
  });
}

// Use Authentication across routes
app.use(authenticateToken);

// ----------------------------------------------------
// MICROSERVICES PORTED ENDPOINTS
// ----------------------------------------------------

// [1. Auth & User Microservice Endpoints]
app.post("/api/auth/register", (req, res) => {
  const { fullName, email, username, password, role } = req.body;
  
  addLog("INFO", "AuthService", `Handling POST registration request for: ${email}`, "/api/auth/register", "POST", { fullName, email, username, role });

  if (!email || !password || !fullName || !username) {
    addLog("WARN", "AuthService", "Registration rejected: Fields are blank or corrupted.");
    return res.status(400).json({ success: false, message: "Required fields cannot be blank." });
  }

  const existing = users.find(u => u.email === email || u.username === username);
  if (existing) {
    addLog("WARN", "AuthService", `Registration aborted. Email or Username matches existing DB row: ${email}`);
    return res.status(400).json({ success: false, message: "An account with this email/username already exists." });
  }

  const newId = users.length + 1;
  const newUser = {
    id: newId,
    username,
    email,
    fullName,
    password, // store clean or simple hashing matches
    role: role || "CUSTOMER"
  };

  users.push(newUser);
  addLog("INFO", "AuthService", "User written to 'users' MySQL Table.", undefined, undefined, undefined, undefined, `INSERT INTO users (id, username, email, full_name, password) VALUES (${newId}, '${username}', '${email}', '${fullName}', '****')`);

  const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role, fullName: newUser.fullName }, JWT_SECRET, { expiresIn: '24h' });
  const clientUser = { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role, fullName: newUser.fullName };

  addLog("INFO", "AuthService", "Secured registration. JWT token successfully signed with state parameters.");
  res.status(200).json({ success: true, token, user: clientUser });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  addLog("INFO", "AuthService", `Handling POST authorization request for: ${email}`, "/api/auth/login", "POST", { email });

  const user = users.find(u => (u.email === email || u.username === email) && u.password === password);
  if (!user) {
    addLog("WARN", "AuthService", `Bad Credentials: login target matches zero database records. Email/Username: ${email}`);
    return res.status(401).json({ success: false, message: "Bad credentials: The email/username or password entered is invalid." });
  }

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, fullName: user.fullName }, JWT_SECRET, { expiresIn: '24h' });
  const clientUser = { id: user.id, username: user.username, email: user.email, role: user.role, fullName: user.fullName };

  addLog("INFO", "AuthService", "Credentials validated matching Spring specs. JWT assertion packet dispatched.", undefined, undefined, undefined, undefined, `SELECT * FROM users WHERE email = '${email}';`);
  res.status(200).json({ success: true, token, user: clientUser });
});

app.get("/api/auth/me", (req: any, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Unauthorized. Session expired." });
  }
  res.status(200).json({ success: true, user: req.user });
});

// [2. Product Catalog Microservice Endpoints]
app.get("/api/products", (req, res) => {
  const category = (req.query.category as string) || "All";
  const search = (req.query.search as string) || "";

  addLog("INFO", "ProductService", `Fetching catalog items. Filter category: ${category} | keyword: "${search}"`, "/api/products", "GET");

  let filtered = products;

  if (category && category !== "All") {
    filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const sLower = search.toLowerCase();
    filtered = filtered.filter(p => p.title.toLowerCase().includes(sLower) || p.brand.toLowerCase().includes(sLower));
  }

  addLog("INFO", "ProductService", `Returned ${filtered.length} curated masterpieces.`, undefined, undefined, undefined, undefined, `SELECT * FROM products p WHERE LOWER(p.category) = '${category}' AND p.title LIKE '%${search}%';`);
  res.status(200).json(filtered);
});

app.get("/api/products/categories", (req, res) => {
  addLog("INFO", "ProductService", "Querying distinct categories list", "/api/products/categories", "GET");
  res.status(200).json(CATEGORIES);
});

app.get("/api/products/:id", (req, res) => {
  const id = parseInt(req.params.id);
  addLog("INFO", "ProductService", `Fetching product details for entity id: ${id}`, `/api/products/${id}`, "GET");
  
  const product = products.find(p => p.id === id);
  if (!product) {
    addLog("WARN", "ProductService", `Entity not found. Primary key: ${id}`);
    return res.status(404).json({ message: "Product not found" });
  }

  res.status(200).json(product);
});

app.put("/api/products/:id/stock", (req, res) => {
  const id = parseInt(req.params.id);
  const qty = parseInt(req.query.qty as string) || 1;

  addLog("INFO", "ProductService", `Triggering stock decrement audit. Product ID: ${id} | Decrement size: ${qty}`, `/api/products/${id}/stock`, "PUT");

  const product = products.find(p => p.id === id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  if (product.stock < qty) {
    addLog("ERROR", "ProductService", `Stock out exception. Available stock: ${product.stock} units. Blocked decrement size: ${qty}`);
    return res.status(400).json({ message: "Blocked: Insufficient Stock units available inside JDBC" });
  }

  product.stock -= qty;
  addLog("INFO", "ProductService", `Pessimistic write locked stock updated successfully. Stock remains: ${product.stock}`, undefined, undefined, undefined, undefined, `UPDATE products SET stock = ${product.stock} WHERE id = ${id};`);
  res.status(200).json(product);
});

// [3. Order Registry and Logistics Microservice Endpoints]
app.post("/api/orders/checkout", (req: any, res) => {
  const orderDetails = req.body;
  addLog("INFO", "OrderService", "Intercepting checkout payload. Initializing transactional checks...", "/api/orders/checkout", "POST");
  
  // 1. PINCODE VALIDATION (Spring style business rules)
  const pincode = orderDetails.shippingAddress?.pincode;
  if (!pincode || pincode.trim().length !== 6 || !/^\d+$/.test(pincode)) {
    addLog("WARN", "OrderService", `Pincode validation constraint tripped: "${pincode}" is unserviceable.`);
    return res.status(400).json({
      success: false,
      error: "INVALID_PINCODE",
      message: "Service Blocked: The provided pincode must be a valid 6-digit numeric Postal index."
    });
  }

  // 2. CHECK & SAVE TRANSACTION
  const listItems = orderDetails.items || [];
  
  // Check stock first
  for (const item of listItems) {
    const prod = products.find(p => p.id === item.productId);
    if (!prod) {
      addLog("ERROR", "OrderService", `Checkout exception: Product with primary key Id: ${item.productId} matching items lists does not exist.`);
      return res.status(400).json({
        success: false,
        error: "PRODUCT_NOT_FOUND",
        message: "Hibernate mapping lookup returned empty records."
      });
    }

    if (prod.stock < item.quantity) {
      addLog("WARN", "OrderService", `Checkout exception: Exceeded active stock limit. Product: ${prod.title}, Stock: ${prod.stock}, Requested: ${item.quantity}`);
      return res.status(409).json({
        success: false,
        error: "INVENTORY_FAILURE",
        message: `Oops! We are short on stock for ${prod.title}. Available in MySQL DB: ${prod.stock}.`
      });
    }
  }

  // Deduct stock on catalog microservice
  for (const item of listItems) {
    const prod = products.find(p => p.id === item.productId)!;
    prod.stock -= item.quantity;
    addLog("INFO", "OrderService", `Call to Product Service successful. Inventory decremented. Stock remains: ${prod.stock}`, undefined, undefined, undefined, undefined, `UPDATE products SET stock = ${prod.stock} WHERE id = ${item.productId};`);
  }

  // Assemble order
  const newId = orders.length + 1001;
  const transactionId = "TRANS-" + Math.random().toString(36).substring(2, 10).toUpperCase();

  const savedOrder = {
    id: newId,
    userId: orderDetails.userId || 1,
    userEmail: orderDetails.userEmail || "customer@onyx.luxe",
    shippingAddress: orderDetails.shippingAddress,
    items: listItems,
    originalSubtotal: orderDetails.originalSubtotal,
    totalDiscount: orderDetails.totalDiscount,
    deliveryCharges: orderDetails.deliveryCharges,
    taxAmount: orderDetails.taxAmount,
    finalTotal: orderDetails.finalTotal,
    paymentMethod: orderDetails.paymentMethod,
    orderStatus: "PLACED",
    springOrderLogId: transactionId,
    createdAt: new Date().toISOString(),
    estimatedDelivery: new Date(Date.now() + 4 * 86400000).toISOString()
  };

  orders.push(savedOrder);
  addLog("INFO", "OrderService", `Order records inserted matching enterprise specs. ID: ${newId} Transaction: ${transactionId}`, undefined, undefined, undefined, undefined, `INSERT INTO orders (id, final_total, status, transaction_id) VALUES (${newId}, ${orderDetails.finalTotal}, 'PLACED', '${transactionId}');`);

  res.status(200).json({
    success: true,
    order: savedOrder,
    message: "Order placed successfully matching enterprise Spring specs."
  });
});

app.get("/api/orders/user/:userId", (req, res) => {
  const userId = parseInt(req.params.userId) || 1;
  addLog("INFO", "OrderService", `Retrieving orders lists for User Primary Key: ${userId}`, `/api/orders/user/${userId}`, "GET");

  const list = orders.filter(o => o.userId === userId).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.status(200).json(list);
});

app.patch("/api/orders/:id/status", (req, res) => {
  const id = parseInt(req.params.id);
  const status = req.query.status as string;

  addLog("INFO", "OrderService", `Merchant triggered state mutation. Order ID: ${id} to status: ${status}`, `/api/orders/${id}/status`, "PATCH");

  const order = orders.find(o => o.id === id);
  if (!order) {
    return res.status(404).json({ message: "Order records not found" });
  }

  order.orderStatus = (status || "PLACED").toUpperCase();
  addLog("INFO", "OrderService", `Successfully patched order status. Status: ${order.orderStatus}`, undefined, undefined, undefined, undefined, `UPDATE orders SET status = '${order.orderStatus}' WHERE id = ${id};`);
  res.status(200).json(order);
});

// [4. Special Developer Companion APIs]
app.get("/api/developer/logs", (req, res) => {
  res.status(200).json(logs);
});

app.get("/api/developer/tables", (req, res) => {
  res.status(200).json(getDatabaseTablesView());
});

app.post("/api/developer/reset", (req, res) => {
  products = JSON.parse(JSON.stringify(PRODUCTS_DATA));
  orders = [];
  logs = [];
  users = [
    {
      id: 1,
      username: 'nikhil_customer',
      email: 'nikhil@onyx.luxe',
      role: 'CUSTOMER',
      fullName: 'Nikhil Kudale',
      password: 'password123'
    },
    {
      id: 2,
      username: 'admin_flipkart',
      email: 'admin@flipkart.com',
      role: 'ADMIN',
      fullName: 'Flipkart Administrator',
      password: 'adminpassword'
    },
    {
      id: 3,
      username: 'admin_onyx',
      email: 'admin@onyx.luxe',
      role: 'ADMIN',
      fullName: 'Onyx Administrator',
      password: 'adminpassword'
    }
  ];

  addLog("INFO", "Gateway", "Triggered global database factory reload. Dropping all user schemas.");
  addLog("INFO", "ProductService", "Resetting Hibernate product catalogs. Inventory seeded with original masterpieces.");
  addLog("INFO", "OrderService", "Orders transaction records flushed with Cascade delete mappings.");
  addLog("INFO", "AuthService", "Securing user tables with baseline users register list.");

  res.status(200).json({ success: true });
});

app.post("/api/developer/restock", (req, res) => {
  const amount = parseInt(req.query.amount as string) || 99;
  products.forEach(p => p.stock = amount);

  addLog("INFO", "ProductService", `Admin Restock execution triggered inside catalog. Restocked all items to count: ${amount}`, "/api/developer/restock");
  res.status(200).json({ success: true });
});

// Vite middleware for development vs server static serve in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("[Vite Controller] Running in DEVELOPMENT mode. Vite middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log("[Vite Controller] Running in PRODUCTION mode. Serving static built assets.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server starting up successfully! Fullstack app running on http://localhost:${PORT}`);
  });
}

startServer();
