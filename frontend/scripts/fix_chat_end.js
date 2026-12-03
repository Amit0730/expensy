const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'app', 'chat', 'page.js');
let text = fs.readFileSync(filePath, 'utf8');

text = text.replace(/<\/motion\.button>\r?\n\s*<\/div>\r?\n\s*<\/>\r?\n\s*\)}\r?\n\s*<\/footer>/g, '</motion.button>\n                            </div>\n            </footer>');

fs.writeFileSync(filePath, text, 'utf8');
console.log('Fixed end of chat page!');
