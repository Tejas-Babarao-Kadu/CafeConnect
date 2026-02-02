const jwt = require('jsonwebtoken');
require('dotenv').config();

const checkuser = (req, res, next) => {
    const token = req.cookies.accessToken;

    if(!token){
        return res.status(401).json({error : "token not presentthat means user is not login so login " })
    }
     try {
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        console.error('Authentication error:', error.message);
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
    }
};


const ownercheck = (req, res, next) => {
    const token = req.cookies.accessToken;

    if(!token){
        return res.status(401).json({error : "token not presentthat means owner is not login so login " })
    }
     try {
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        req.owner = decoded;
        next();
    } catch (error) {
        console.error('Authentication error:', error.message);
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
    }
};


module.exports = {checkuser, ownercheck};
