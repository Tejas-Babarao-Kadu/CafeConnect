const express = require('express');
const app = express();
const cookieParser = require("cookie-parser");
const cors = require('cors');




app.use(cors({
         origin: 'http://localhost:3000',
        credentials:true
}))

app.use(express.json({limit:"15kb"}));
app.use(express.urlencoded({extended: true}));
app.use(express.static("public"));
app.use(cookieParser());




module.exports = app;
