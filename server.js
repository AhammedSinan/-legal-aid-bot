require('dotenv').config();
const express = require('express');
const { MessagingResponse } = require('twilio').twiml;
const { legalFlows } = require('./flows/legalFlows');
const matcher = require('./utils/matcher');

const app = express();
const port = process.env.PORT || 3000;

// Middleware to parse Twilio's form-encoded requests
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Request Logger Middleware
app.use((req, res, next) => {
  const timestamp = new Date().toLocaleString();
  const whatsappBody = req.body.Body || 'N/A';
  console.log(`[${timestamp}] ${req.method} ${req.url} - Msg: ${whatsappBody}`);
  next();
});

/**
 * Health check route
 */
app.get('/', (req, res) => {
  res.send('Legal Aid Bot is running! 🤖⚖️');
});

/**
 * WhatsApp Webhook endpoint for Twilio
 */
app.post('/whatsapp', (req, res) => {
  const twiml = new MessagingResponse();
  
  try {
    const userMessage = req.body.Body;

    if (!userMessage) {
      twiml.message("ക്ഷമിക്കണം, സന്ദേശം ലഭിച്ചില്ല. ഒന്നുകൂടി അയക്കുക.");
      res.type('text/xml');
      return res.send(twiml.toString());
    }

    const matchedCategory = matcher.findMatchingFlow(userMessage, legalFlows);
    matcher.logQuery(matchedCategory || 'unknown', Date.now());

    if (matchedCategory) {
      const messages = legalFlows[matchedCategory].messages;
      // Send all messages in the flow
      messages.forEach(msg => {
        twiml.message(msg);
      });
    } else {
      // Fallback message in Malayalam
      twiml.message("ക്ഷമിക്കണം, എനിക്ക് ഇത് മനസ്സിലായില്ല. താഴെ പറയുന്നവയെക്കുറിച്ച് നിങ്ങൾക്ക് ചോദിക്കാവുന്നതാണ്:\n1. ഗാർഹിക പീഡനം\n2. സ്വത്ത് അവകാശം\n3. വിധവ പെൻഷൻ\n4. കുട്ടികളുടെ സംരക്ഷണം\n5. ജോലിസ്ഥലത്തെ അതിക്രമം\n6. സർക്കാർ പദ്ധതികൾ");
    }

    res.type('text/xml');
    res.send(twiml.toString());
  } catch (error) {
    console.error(`[${new Date().toLocaleString()}] Webhook Error:`, error);
    // Safe fallback message to prevent Twilio infinite retries
    twiml.message("ക്ഷമിക്കണം, സിസ്റ്റത്തിൽ ഒരു പിശക് സംഭവിച്ചു. അല്പസമയത്തിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.");
    res.type('text/xml');
    res.status(200).send(twiml.toString());
  }
});

/**
 * Admin stats JSON endpoint
 */
app.get('/admin/stats', (req, res) => {
  const stats = matcher.getStats();
  res.json(stats);
});

/**
 * Admin Dashboard HTML page
 */
app.get('/admin', (req, res) => {
  const stats = matcher.getStats();
  
  const breakdownRows = Object.keys(stats.breakdown)
    .map(key => `
      <tr>
        <td>${key}</td>
        <td>${stats.breakdown[key]}</td>
      </tr>
    `).join('');

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Legal Aid Bot - Admin Dashboard</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7f6; margin: 0; padding: 40px; color: #333; }
        .container { max-width: 900px; margin: auto; background: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
        h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; margin-top: 0; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 30px 0; }
        .stat-card { background: #f8fafc; padding: 20px; border-radius: 8px; border: 1px solid #e2e8f0; text-align: center; }
        .stat-card .value { font-size: 28px; font-weight: bold; color: #3498db; }
        .stat-card .label { font-size: 14px; color: #64748b; text-transform: uppercase; margin-top: 5px; }
        table { width: 100%; border-collapse: collapse; margin-top: 30px; }
        th, td { text-align: left; padding: 15px; border-bottom: 1px solid #e2e8f0; }
        th { background-color: #f8fafc; color: #475569; }
        .footer { margin-top: 40px; font-size: 13px; color: #94a3b8; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Legal Aid Bot - Dashboard</h1>
        
        <div class="stats-grid">
          <div class="stat-card">
            <div class="value">${stats.totalCount}</div>
            <div class="label">Total Queries</div>
          </div>
          <div class="stat-card">
            <div class="value">${stats.todayCount}</div>
            <div class="label">Today's Queries</div>
          </div>
          <div class="stat-card">
            <div class="value">${stats.mostFrequentIssue}</div>
            <div class="label">Top Issue</div>
          </div>
        </div>

        <h3>Issue Breakdown</h3>
        <table>
          <thead>
            <tr>
              <th>Issue Category</th>
              <th>Query Count</th>
            </tr>
          </thead>
          <tbody>
            ${breakdownRows || '<tr><td colspan="2">No data available yet.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          Last Updated: ${stats.lastUpdated} | v1.0.0
        </div>
      </div>
    </body>
    </html>
  `;
  
  res.send(html);
});

/**
 * Legacy chat endpoint (Optional, keeping for compatibility if needed)
 */
app.post('/chat', (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  const matchedCategory = matcher.findMatchingFlow(message, legalFlows);
  matcher.logQuery(matchedCategory || 'unknown', Date.now());
  const stats = matcher.getStats();

  if (matchedCategory) {
    const messages = legalFlows[matchedCategory].messages;
    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    res.json({ 
      response: randomMessage, 
      category: matchedCategory,
      stats: stats
    });
  } else {
    res.json({ 
      response: "ക്ഷമിക്കണം, എനിക്ക് ഇത് മനസ്സിലായില്ല. ഗാർഹിക പീഡനം, സ്വത്ത് അവകാശം തുടങ്ങിയവയെക്കുറിച്ച് ചോദിക്കാം.",
      category: "unknown",
      stats: stats
    });
  }
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
