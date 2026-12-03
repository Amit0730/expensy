const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'app', 'chat', 'page.js');
let text = fs.readFileSync(filePath, 'utf8');

text = text.replace(/\r\n/g, '\n');

// 1. Fix main closing
text = text.replace(/<\/div>\s*\{\/\* Footer Input Bar \(Always rendered at bottom\) \*\/\}/g, `</div>
                </>
            )}
            </main>

            {/* Footer Input Bar (Always rendered at bottom) */}`);

// 2. Fix footer closing
text = text.replace(/<Send size=\{16\} \/>\s*<\/motion\.button>\s*<\/div>[\s\S]*?<\/div>\s*\);\s*\}/g, `<Send size={16} />
                                </motion.button>
                            </div>
                        </>
                    )}
            </footer>
        </div>
    );
}`);

fs.writeFileSync(filePath, text, 'utf8');
console.log('Fixed chat page layout cleanly!');
