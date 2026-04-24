const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// This tells Express to serve all your static files (CSS, JS, images, and HTML)
// directly from your main project folder.
app.use(express.static(__dirname));

// When someone visits the base URL (localhost:3000), automatically redirect
// them to your login page inside the pages folder.
app.get('/', (req, res) => {
    res.redirect('/pages/index.html');
});

// Start the server
app.listen(PORT, () => {
    console.log(`🚀 Money Planner server is running!`);
    console.log(`👉 Open your browser and go to: http://localhost:${PORT}`);
});