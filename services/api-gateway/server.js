require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();
const PORT = 3000;

app.use(cors());

const routes = [
  { path: "/api/auth", target: process.env.AUTH_SERVICE_URL || "http://127.0.0.1:3001", rewrite: { "^/api/auth": "" } },
  { path: "/api/users", target: process.env.USER_SERVICE_URL || "http://127.0.0.1:3002", rewrite: { "^/api/users": "" } },
  { path: "/api/products", target: process.env.PRODUCT_SERVICE_URL || "http://127.0.0.1:3003", rewrite: { "^/api/products": "" } },
  { path: "/api/cart", target: process.env.CART_SERVICE_URL || "http://127.0.0.1:3004", rewrite: { "^/api/cart": "" } },
  { path: "/api/orders", target: process.env.ORDER_SERVICE_URL || "http://127.0.0.1:3005", rewrite: { "^/api/orders": "" } },
  { path: "/api/payments", target: process.env.PAYMENT_SERVICE_URL || "http://127.0.0.1:3006", rewrite: { "^/api/payments": "" } },
  { path: "/api/inventory", target: process.env.INVENTORY_SERVICE_URL || "http://127.0.0.1:3007", rewrite: { "^/api/inventory": "" } },
  { path: "/api/notifications", target: process.env.NOTIFICATION_SERVICE_URL || "http://127.0.0.1:3008", rewrite: { "^/api/notifications": "" } },
  { path: "/api/reviews", target: process.env.REVIEW_SERVICE_URL || "http://127.0.0.1:3009", rewrite: { "^/api/reviews": "" } },
];

app.get("/health", (_req, res) => {
  res.json({ service: "api-gateway", status: "ok", routes: routes.map((route) => route.path) });
});

routes.forEach((route) => {
  app.use(
    route.path,
    createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      pathRewrite: route.rewrite,
    })
  );
});

app.listen(PORT, () => {
  console.log(`api-gateway running on port ${PORT}`);
});
