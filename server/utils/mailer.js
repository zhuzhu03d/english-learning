function sendMail(to, subject, htmlBody) {
  // Simulated mailer - logs to console
  console.log('[Mail Simulation] To:', to, 'Subject:', subject);
  console.log('[Mail Simulation] Body:', htmlBody);
  return Promise.resolve({ success: true, simulated: true });
}

module.exports = { sendMail: sendMail };
