const app = require("../server/index");

module.exports = (req, res) => {
  const route = new URL(req.url, "http://localhost").searchParams.get("route");
  if (!route) return res.status(404).json({ message: "API route not found." });

  req.url = `/api/${route}`;
  return app(req, res);
};
