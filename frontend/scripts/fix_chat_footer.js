const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'app', 'chat', 'page.js');
let text = fs.readFileSync(filePath, 'utf8');

const targetStr = `                                    <Send size={16} />
                                </motion.button>
                            </div>
            </footer>
            </>
            )}
        </div>`;

const replaceStr = `                                    <Send size={16} />
                                </motion.button>
                            </div>
                        </>
                    )}
                </footer>
            </>
        )}
    </div>`;

text = text.replace(/\r\n/g, '\n');
const tNorm = targetStr.replace(/\r\n/g, '\n');
const rNorm = replaceStr.replace(/\r\n/g, '\n');

if (text.includes(tNorm)) {
  text = text.replace(tNorm, rNorm);
  fs.writeFileSync(filePath, text, 'utf8');
  console.log('Successfully fixed footer fragment structure!');
} else {
  console.log('Target string not found in fix_chat_footer.js');
}
