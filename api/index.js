const { handleApi } = require("../lib/api");

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  await handleApi(req, res);
};
