/**
 * Insurance Claim Email Templates
 * 
 * Templates for handling insurance claims and recovery requests
 * via support@trustfun.in
 */

export const InsuranceEmailTemplates = {
  // Claim Acknowledgment Template
  claimAcknowledgment: (claimData) => ({
    subject: `Insurance Claim Received - ${claimData.claimId}`,
    body: `
Dear ${claimData.userName || 'Valued User'},

Thank you for submitting your insurance claim to TrustFun. We have received your claim and are committed to providing you with a fair and timely assessment.

📋 Claim Details:
- Claim ID: ${claimData.claimId}
- Claim Type: ${claimData.claimType}
- Amount: ${claimData.amount} SOL
- Submitted: ${new Date(claimData.submittedAt).toLocaleString()}

⏱️ Next Steps:
1. Our team will review your claim within 24 hours
2. You will receive a detailed assessment within 48 hours
3. If approved, compensation will be processed immediately

🔍 What We're Reviewing:
- Transaction details and blockchain data
- Platform logs and error reports
- Evidence and documentation provided
- Claim validity and coverage scope

📞 Need Immediate Assistance?
If you have urgent questions or need to provide additional information, please reply to this email or contact us at support@trustfun.in

We appreciate your patience and trust in TrustFun.

Best regards,
TrustFun Insurance Team
support@trustfun.in
    `.trim()
  }),

  // Claim Assessment Update Template
  claimAssessmentUpdate: (claimData) => ({
    subject: `Claim Assessment Update - ${claimData.claimId}`,
    body: `
Dear ${claimData.userName || 'Valued User'},

We have completed our assessment of your insurance claim. Here are the results:

📋 Assessment Results:
- Claim ID: ${claimData.claimId}
- Status: ${claimData.status.toUpperCase()}
- Assessment Date: ${new Date().toLocaleString()}

${claimData.status === 'approved' ? `
✅ CLAIM APPROVED
Your claim has been approved for compensation.

💰 Compensation Details:
- Approved Amount: ${claimData.approvedAmount} SOL
- Processing Time: Within 24 hours
- Payment Method: Direct wallet transfer

The compensation will be sent to your registered wallet address: ${claimData.walletAddress}
` : `
❌ CLAIM NOT APPROVED
Unfortunately, your claim could not be approved at this time.

📝 Reason: ${claimData.rejectionReason}

🔄 Appeal Process:
If you believe this decision is incorrect, you may appeal by:
1. Providing additional evidence
2. Clarifying the circumstances
3. Requesting a manual review

Please reply to this email with any additional information or questions.
`}

📞 Questions or Concerns?
If you have any questions about this assessment or need assistance, please contact us at support@trustfun.in

Thank you for your understanding.

Best regards,
TrustFun Insurance Team
support@trustfun.in
    `.trim()
  }),

  // Compensation Processed Template
  compensationProcessed: (claimData) => ({
    subject: `Compensation Processed - ${claimData.claimId}`,
    body: `
Dear ${claimData.userName || 'Valued User'},

Great news! Your compensation has been processed successfully.

💰 Compensation Details:
- Claim ID: ${claimData.claimId}
- Amount: ${claimData.compensationAmount} SOL
- Transaction Hash: ${claimData.transactionHash}
- Processed: ${new Date().toLocaleString()}

✅ What's Next:
- Funds have been sent to your wallet: ${claimData.walletAddress}
- Transaction should appear in your wallet within a few minutes
- You can verify the transaction on Solana Explorer

🔍 Verification:
You can verify this transaction by visiting:
https://explorer.solana.com/tx/${claimData.transactionHash}

📞 Need Help?
If you don't see the funds in your wallet or have any questions, please contact us immediately at support@trustfun.in

Thank you for your patience and trust in TrustFun.

Best regards,
TrustFun Insurance Team
support@trustfun.in
    `.trim()
  }),

  // Fund Recovery Request Template
  fundRecoveryRequest: (recoveryData) => ({
    subject: `Fund Recovery Request - ${recoveryData.recoveryId}`,
    body: `
Dear ${recoveryData.userName || 'Valued User'},

We have received your fund recovery request and are working to help you recover your funds.

🔍 Recovery Details:
- Recovery ID: ${recoveryData.recoveryId}
- Amount: ${recoveryData.amount} SOL
- Issue: ${recoveryData.issue}
- Submitted: ${new Date().toLocaleString()}

🛠️ Recovery Process:
1. Our technical team is analyzing the issue
2. We'll attempt to recover your funds using our recovery procedures
3. You'll receive updates within 24 hours
4. If recovery is successful, funds will be returned to your wallet

📋 Required Information:
Please ensure you've provided:
- Transaction hash (if applicable)
- Exact wallet addresses involved
- Timestamp of the issue
- Screenshots or error messages

⏱️ Timeline:
- Initial assessment: 24 hours
- Recovery attempt: 48-72 hours
- Final update: Within 1 week

📞 Urgent Assistance:
If this is an emergency or you need immediate help, please reply to this email with "URGENT" in the subject line.

We're committed to helping you recover your funds.

Best regards,
TrustFun Recovery Team
support@trustfun.in
    `.trim()
  }),


  // General Support Response Template
  generalSupportResponse: (userData) => ({
    subject: `Support Request Received - ${userData.ticketId}`,
    body: `
Dear ${userData.userName || 'Valued User'},

Thank you for contacting TrustFun support. We have received your request and are here to help.

📋 Request Details:
- Ticket ID: ${userData.ticketId}
- Category: ${userData.category}
- Submitted: ${new Date().toLocaleString()}

⏱️ Response Timeline:
- Initial response: Within 24 hours
- Resolution: 1-3 business days
- Complex issues: 3-7 business days

📞 Priority Support:
If this is urgent, please reply with "URGENT" in the subject line.

🔍 What We're Working On:
- ${userData.issue || 'Your support request'}
- Related technical analysis
- Solution development
- Testing and verification

📋 Additional Information:
If you have additional details, screenshots, or transaction hashes, please include them in your reply.

We're committed to resolving your issue quickly and efficiently.

Best regards,
TrustFun Support Team
support@trustfun.in
    `.trim()
  }),

  // Insurance Pool Status Template
  insurancePoolStatus: (poolData) => ({
    subject: `Insurance Pool Status Report`,
    body: `
TrustFun Insurance Pool Status Report

📊 Current Status:
- Pool Balance: ${poolData.balance} SOL
- Total Contributions: ${poolData.totalContributions} SOL
- Total Claims Paid: ${poolData.totalClaims} SOL
- Active Claims: ${poolData.activeClaims}
- Utilization Rate: ${(poolData.utilizationRate * 100).toFixed(2)}%

🛡️ Protection Coverage:
- Platform Issues: ✅ Covered
- Smart Contract Bugs: ✅ Covered
- Technical Failures: ✅ Covered
- Operational Errors: ✅ Covered
- Fund Recovery: ✅ Covered

📈 Pool Health:
${poolData.utilizationRate < 0.5 ? '🟢 Excellent - Pool well-funded' : 
  poolData.utilizationRate < 0.8 ? '🟡 Good - Adequate coverage' : 
  '🔴 Attention - Pool utilization high'}

💰 Recent Activity:
- New contributions: ${poolData.recentContributions || 0} SOL
- New claims: ${poolData.recentClaims || 0}
- Resolved claims: ${poolData.resolvedClaims || 0}

📞 Questions?
For questions about insurance coverage or claims, contact us at support@trustfun.in

Best regards,
TrustFun Insurance Team
support@trustfun.in
    `.trim()
  })
};

// Auto-response templates for common scenarios
export const AutoResponseTemplates = {
  // Invalid claim format
  invalidClaimFormat: {
    subject: 'Insurance Claim - Additional Information Needed',
    body: `
Dear User,

Thank you for your insurance claim request. We need some additional information to process your claim properly.

📋 Required Information:
Please provide the following details:

1. **Transaction Details:**
   - Transaction hash (if applicable)
   - Exact amount involved
   - Date and time of the issue

2. **Issue Description:**
   - Detailed description of what happened
   - Error messages or screenshots
   - Steps that led to the issue

3. **Wallet Information:**
   - Your wallet address
   - Any other addresses involved

4. **Evidence:**
   - Screenshots of the issue
   - Error messages
   - Any relevant documentation

📝 Claim Format:
Please structure your claim as follows:

Claim Type: [platform_issue/smart_contract_bug/technical_failure/operational_error/fund_recovery]
Amount: [amount in SOL]
Description: [detailed description]
Transaction Hash: [if applicable]
Wallet Address: [your wallet address]

📞 Need Help?
If you need assistance formatting your claim, please reply to this email or contact us at support@trustfun.in

Best regards,
TrustFun Support Team
support@trustfun.in
    `.trim()
  },

  // High-value claim notification
  highValueClaim: {
    subject: 'High-Value Claim - Priority Processing',
    body: `
Dear User,

We have received your high-value insurance claim and are processing it with priority.

🚨 Priority Processing:
- Your claim has been flagged for priority review
- Senior team members will assess your case
- You will receive updates within 12 hours
- Direct support contact will be provided

📋 Next Steps:
1. Our senior team will review your claim within 12 hours
2. You may receive a call or detailed email for additional information
3. Assessment will be completed within 24 hours
4. Compensation will be processed immediately if approved

📞 Direct Support:
For urgent questions about your high-value claim, please contact:
- Email: support@trustfun.in
- Subject: "HIGH VALUE CLAIM - [Your Name]"

We understand the importance of your claim and are committed to resolving it quickly.

Best regards,
TrustFun Senior Support Team
support@trustfun.in
    `.trim()
  }
};

export default InsuranceEmailTemplates; 