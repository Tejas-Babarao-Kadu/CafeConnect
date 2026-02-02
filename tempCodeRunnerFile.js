const express = require('express');
const app = express();
require('dotenv').config();
const connectdb = require("./src/utils/db.js");

connectdb()
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      console.log(`server running on port : ${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.log("mongodb connection failed:", err);
  });
