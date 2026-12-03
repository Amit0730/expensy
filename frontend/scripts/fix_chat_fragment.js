const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'app', 'chat', 'page.js');
let text = fs.readFileSync(filePath, 'utf8');

text = text.replace(/<\/motion\.button>\s*<\/div>\s*<\/footer>\s*<(?:\/|>)\s*\)?\s*<\/div>/g, `</motion.button>
                            </div>
                        </footer>
                    </>
                )}
            </>
        )}
    </div>`);

fs.writeFileSync(filePath, text, 'utf8');
console.log('Done fixing chat fragment');
