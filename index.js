const express = require('express');
const app = require('./app'); // ✅ Correct way to import in CommonJS

require('dotenv').config();
const connectdb = require('./src/utils/db.js');

app.use(express.json());

connectdb()
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      console.log(`server running on port : ${process.env.PORT}`);
      console.log(`Server is running at http://localhost:${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.log('mongodb connection failed:', err);
  });

// Import routes
const userrouter = require('./src/routes/userroutes.js');
const ownerrouter = require('./src/routes/ownerroutes.js');


// Declare routes
app.use('/api/user', userrouter);
app.use('/api/owner', ownerrouter);
