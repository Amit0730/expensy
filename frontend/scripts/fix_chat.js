const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'app', 'chat', 'page.js');
let text = fs.readFileSync(filePath, 'utf8');

const badChunk = `                            {isPremium
                                ? "👑 Premium: 5 daily queries to conserve API credits"
                                        boxShadow: membershipExpired
                                            ? "0 6px 20px rgba(239,68,68,0.3)"
                                            : "0 6px 20px rgba(245,158,11,0.3)",
                                        cursor: "pointer"
                                    }}
                                >
                                    <span style={{ fontSize: "16px" }}>{membershipExpired ? "🔄" : "👑"}</span>
                                    <span style={{ fontSize: "14px", fontWeight: "700", color: "white" }}>
                                        {membershipExpired ? "Renew Membership" : "Upgrade to Premium"}
                                    </span>
                                    <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.8)" }}>5 queries/day</span>
                                </motion.div>
                            </Link>
                        </motion.div>
                    )}
                </div>`;

const goodChunk = `                            {isPremium
                                ? "👑 Premium: 5 daily queries to conserve API credits"
                                : "💡 Free User: 3 daily queries (Resets at midnight)"}
                        </div>
                    )}
                </div>`;

text = text.replace(/\r\n/g, '\n');
const badNorm = badChunk.replace(/\r\n/g, '\n');
const goodNorm = goodChunk.replace(/\r\n/g, '\n');

if (text.includes(badNorm)) {
  text = text.replace(badNorm, goodNorm);
  fs.writeFileSync(filePath, text, 'utf8');
  console.log('Successfully fixed app/chat/page.js!');
} else {
  console.log('badNorm chunk not matched');
}
