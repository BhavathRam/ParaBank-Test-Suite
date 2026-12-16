// Fictional data shared by browser and API tests.
// Return a fresh profile so changes in one test cannot affect another.
function createCustomer() {
  return {
    firstName: "John",
    lastName: "Doe",
    "address.street": "123 Dallas St",
    "address.city": "Dallas",
    "address.state": "Texas",
    "address.zipCode": "75254",
    phoneNumber: "2141234567",
    ssn: "123456789",
  };
}

const payee = {
  name: "Electricity Services",
  "address.street": "456 Main Street",
  "address.city": "Dallas",
  "address.state": "Texas",
  "address.zipCode": "75201",
  phone: "2145550145",
  accountNumber: "987654",
};

// Case IDs, steps and expected results for tests and reporting.
const cases = [
  {
    id: "TC_REG_001",
    title: "Verify registration with valid details",
    type: "Positive",
    steps:
      "1. Open ParaBank\n2. Click Register\n3. Enter all valid registration details with a unique username\n4. Click Register.",
    expected: "Registration succeeds and a welcome message appears.",
  },
  {
    id: "TC_REG_002",
    title: "Verify registration with all empty fields",
    type: "Negative",
    steps: "1. Click Register\n2. Leave all fields empty\n3. Click Register.",
    expected: "Required-field validation messages appear.",
  },
  {
    id: "TC_REG_003",
    title: "Verify registration with missing first name",
    type: "Negative",
    steps:
      "1. Open registration page\n2. Enter valid details except First Name\n3. Click Register.",
    expected: "First Name required validation appears.",
  },
  {
    id: "TC_REG_004",
    title: "Verify registration with existing username",
    type: "Negative",
    steps:
      "1. Open registration page\n2. Enter valid details using an already registered username\n3. Click Register.",
    expected: "Duplicate username is rejected.",
  },
  {
    id: "TC_REG_005",
    title: "Verify password mismatch",
    type: "Negative",
    steps:
      "1. Enter valid registration details\n2. Enter a password and a different confirmation\n3. Click Register.",
    expected: "Password mismatch validation appears.",
  },
  {
    id: "TC_REG_006",
    title: "Verify registration with invalid phone number",
    type: "Negative",
    steps:
      "1. Enter valid registration details\n2. Enter phone number abc123\n3. Click Register.",
    expected:
      "Invalid phone number is rejected according to validation requirements.",
  },
  {
    id: "TC_REG_007",
    title: "Verify registration with invalid ZIP code",
    type: "Negative",
    steps:
      "1. Enter valid registration details\n2. Enter ZIP code ABCDE\n3. Click Register.",
    expected:
      "Invalid ZIP is rejected if numeric US ZIP validation is required.",
  },
  {
    id: "TC_REG_008",
    title: "Verify registration with whitespace-only username",
    type: "Edge Case",
    steps:
      "1. Enter valid details\n2. Enter only spaces in Username\n3. Click Register.",
    expected: "Whitespace-only username is not accepted.",
  },
  {
    id: "TC_REG_009",
    title: "Verify minimum password length",
    type: "Boundary",
    steps:
      "1. Confirm required minimum length L\n2. Enter valid details and test matching passwords of lengths L-1, L and L+1 using unique usernames\n3. Submit each registration.",
    expected:
      "Passwords shorter than L are rejected and otherwise valid lengths are accepted.",
  },
  {
    id: "TC_REG_010",
    title: "Verify excessively long username",
    type: "Boundary",
    steps:
      "1. Confirm supported maximum username length\n2. Enter valid details with a username exceeding that limit\n3. Click Register.",
    expected:
      "Input is handled gracefully without crashing or corrupting data.",
  },
  {
    id: "TC_LOGIN_001",
    title: "Verify login with valid credentials",
    type: "Positive",
    steps:
      "1. Open home page\n2. Enter registered username and password\n3. Click Log In.",
    expected: "User logs in successfully and Accounts Overview appears.",
  },
  {
    id: "TC_LOGIN_002",
    title: "Verify login with invalid username",
    type: "Negative",
    steps: "1. Enter an unregistered username and a password\n2. Click Log In.",
    expected: "Authentication fails with an appropriate error message.",
  },
  {
    id: "TC_LOGIN_003",
    title: "Verify login with incorrect password",
    type: "Negative",
    steps:
      "1. Enter registered username and incorrect password\n2. Click Log In.",
    expected: "User is not authenticated.",
  },
  {
    id: "TC_LOGIN_004",
    title: "Verify login with empty credentials",
    type: "Negative",
    steps: "1. Leave Username and Password empty\n2. Click Log In.",
    expected: "Required-field or authentication error appears.",
  },
  {
    id: "TC_LOGIN_005",
    title: "Verify password masking",
    type: "Security",
    steps: "1. Open login page\n2. Enter password\n3. Observe password field.",
    expected: "Password characters are masked.",
  },
  {
    id: "TC_LOGIN_006",
    title: "Verify password case sensitivity",
    type: "Edge Case",
    steps:
      "1. Enter valid username\n2. Enter correct password with altered letter case\n3. Click Log In.",
    expected: "Login fails.",
  },
  {
    id: "TC_LOGIN_007",
    title: "Verify successful logout",
    type: "Positive",
    steps: "1. Log in using valid credentials\n2. Click Log Out.",
    expected: "Session terminates and user returns to the login page.",
  },
  {
    id: "TC_LOGIN_008",
    title: "Verify browser Back button after logout",
    type: "Security",
    steps:
      "1. Log in\n2. Open Accounts Overview\n3. Log out\n4. Click browser Back\n5. Attempt an account operation.",
    expected:
      "Protected account operations are not accessible without logging in again.",
  },
  {
    id: "TC_ACC_001",
    title: "Verify creation of checking account",
    type: "Positive",
    steps:
      "1. Log in\n2. Click Open New Account\n3. Select CHECKING\n4. Select funding account\n5. Click Open New Account.",
    expected: "Checking account is created with a unique account number.",
  },
  {
    id: "TC_ACC_002",
    title: "Verify creation of savings account",
    type: "Positive",
    steps:
      "1. Click Open New Account\n2. Select SAVINGS\n3. Select funding account\n4. Click Open New Account.",
    expected: "Savings account is created successfully.",
  },
  {
    id: "TC_ACC_003",
    title: "Verify available account types",
    type: "Positive",
    steps:
      "1. Open New Account page\n2. Open account type dropdown\n3. Observe options.",
    expected: "CHECKING and SAVINGS options are available.",
  },
  {
    id: "TC_ACC_004",
    title: "Verify funding account dropdown",
    type: "Positive",
    steps: "1. Log in\n2. Open New Account\n3. Open funding account dropdown.",
    expected:
      "Eligible accounts belonging to the logged-in customer are displayed.",
  },
  {
    id: "TC_ACC_005",
    title: "Verify account creation with insufficient balance",
    type: "Negative",
    steps:
      "1. Select a funding account with balance below M\n2. Select account type\n3. Submit.",
    expected:
      "Creation is rejected if minimum funding is mandatory and overdrafts are not permitted.",
  },
  {
    id: "TC_ACC_006",
    title: "Verify account creation with exact minimum balance",
    type: "Boundary",
    steps:
      "1. Use a funding account with balance M\n2. Select account type\n3. Submit.",
    expected:
      "Account is created if funding requirements are satisfied and no additional reserve is required.",
  },
  {
    id: "TC_ACC_007",
    title: "Verify account creation just below minimum balance",
    type: "Boundary",
    steps:
      "1. Use funding account with balance M minus $0.01\n2. Submit account creation request.",
    expected: "Creation is rejected if minimum funding is mandatory.",
  },
  {
    id: "TC_ACC_008",
    title: "Verify account creation just above minimum balance",
    type: "Boundary",
    steps:
      "1. Use funding account with balance M plus $0.01\n2. Submit account creation request.",
    expected:
      "New account is created successfully, assuming no additional funding requirement.",
  },
  {
    id: "TC_ACC_009",
    title: "Verify initial deposit and source balance",
    type: "Positive",
    steps:
      "1. Record existing account balance\n2. Create a new account\n3. Open Accounts Overview\n4. Compare both balances.",
    expected:
      "Initial funding amount is deducted from the source and credited to the new account.",
  },
  {
    id: "TC_ACC_010",
    title: "Verify unique account number generation",
    type: "Edge Case",
    steps:
      "1. Create a checking account\n2. Record its account number\n3. Create another checking account\n4. Compare numbers.",
    expected: "Both accounts have different account numbers.",
  },
  {
    id: "TC_ACC_011",
    title: "Verify multiple account creation",
    type: "Positive",
    steps:
      "1. Create a checking account\n2. Create a savings account\n3. Open Accounts Overview.",
    expected: "Both new accounts appear correctly.",
  },
  {
    id: "TC_ACC_012",
    title: "Verify repeated clicks on Open New Account",
    type: "Edge Case",
    steps:
      "1. Enter valid account details\n2. Quickly double-click Open New Account\n3. Check Accounts Overview.",
    expected:
      "A single intended submission does not create duplicate accounts.",
  },
  {
    id: "TC_FT_001",
    title: "Verify transfer with valid amount",
    type: "Positive",
    steps:
      "1. Click Transfer Funds\n2. Enter 100\n3. Select A as From Account and B as To Account\n4. Click Transfer.",
    expected: "Transfer completes with confirmation details.",
  },
  {
    id: "TC_FT_002",
    title: "Verify transfer with empty amount",
    type: "Negative",
    steps:
      "1. Open Transfer Funds\n2. Leave Amount empty\n3. Select both accounts\n4. Click Transfer.",
    expected: "Required amount validation appears.",
  },
  {
    id: "TC_FT_003",
    title: "Verify transfer with zero amount",
    type: "Boundary",
    steps:
      "1. Enter 0\n2. Select different source and destination accounts\n3. Click Transfer.",
    expected: "Zero amount transfer is rejected.",
  },
  {
    id: "TC_FT_004",
    title: "Verify transfer with negative amount",
    type: "Negative",
    steps: "1. Enter -100\n2. Select accounts\n3. Click Transfer.",
    expected: "Negative amount is rejected without changing balances.",
  },
  {
    id: "TC_FT_005",
    title: "Verify transfer with alphabetic input",
    type: "Negative",
    steps: "1. Enter ABC\n2. Select accounts\n3. Click Transfer.",
    expected: "Numeric amount validation appears.",
  },
  {
    id: "TC_FT_006",
    title: "Verify transfer with special characters",
    type: "Negative",
    steps: "1. Enter @#$\n2. Select accounts\n3. Click Transfer.",
    expected: "Invalid amount is rejected.",
  },
  {
    id: "TC_FT_007",
    title: "Verify transfer exceeding available balance",
    type: "Negative",
    steps:
      "1. Confirm source available balance is $1,000\n2. Enter 1001\n3. Select accounts\n4. Click Transfer.",
    expected:
      "Transfer is rejected due to insufficient funds if overdrafts are not permitted.",
  },
  {
    id: "TC_FT_008",
    title: "Verify transfer of exact available balance",
    type: "Boundary",
    steps:
      "1. Confirm source available balance is $1,000\n2. Enter 1000\n3. Select accounts\n4. Click Transfer.",
    expected:
      "Transfer succeeds and source balance becomes zero if no reserve or fee is required.",
  },
  {
    id: "TC_FT_009",
    title: "Verify transfer of minimum monetary amount",
    type: "Boundary",
    steps: "1. Enter 0.01\n2. Select different accounts\n3. Click Transfer.",
    expected: "One-cent transfer succeeds if supported by configured limits.",
  },
  {
    id: "TC_FT_010",
    title: "Verify amount below minimum currency precision",
    type: "Boundary",
    steps: "1. Enter 0.001\n2. Select accounts\n3. Click Transfer.",
    expected:
      "Amount is rejected or handled according to documented currency precision rules.",
  },
  {
    id: "TC_FT_011",
    title: "Verify transfer just above available balance",
    type: "Boundary",
    steps:
      "1. Confirm source available balance is $1,000\n2. Enter 1000.01\n3. Select accounts\n4. Click Transfer.",
    expected: "Transfer is rejected if overdrafts are not permitted.",
  },
  {
    id: "TC_FT_012",
    title: "Verify transfer between the same account",
    type: "Edge Case",
    steps:
      "1. Select A as From Account and To Account\n2. Enter 100\n3. Click Transfer.",
    expected:
      "Self-transfer is rejected or safely handled without altering net balance.",
  },
  {
    id: "TC_FT_013",
    title: "Verify transfer with decimal amount",
    type: "Positive",
    steps: "1. Enter 100.50\n2. Select different accounts\n3. Click Transfer.",
    expected: "Exactly $100.50 is transferred.",
  },
  {
    id: "TC_FT_014",
    title: "Verify transfer with extremely large amount",
    type: "Edge Case",
    steps: "1. Enter 999999999999\n2. Select accounts\n3. Click Transfer.",
    expected:
      "Transaction is rejected gracefully without overflow or balance corruption.",
  },
  {
    id: "TC_FT_015",
    title: "Verify account balances after transfer",
    type: "Positive",
    steps:
      "1. Record both balances\n2. Transfer $100 from A to B\n3. Open Accounts Overview\n4. Compare balances.",
    expected: "A decreases by $100 and B increases by $100.",
  },
  {
    id: "TC_FT_016",
    title: "Verify duplicate transfer prevention",
    type: "Edge Case",
    steps:
      "1. Enter valid transfer details\n2. Double-click Transfer\n3. Check balances and history.",
    expected: "A single intended transfer is not processed twice.",
  },
  {
    id: "TC_FT_017",
    title: "Verify page refresh after successful transfer",
    type: "Edge Case",
    steps:
      "1. Complete valid transfer\n2. Refresh confirmation page\n3. Check transaction history.",
    expected: "Refresh does not initiate another transfer.",
  },
  {
    id: "TC_FT_018",
    title: "Verify transaction history after fund transfer",
    type: "Positive",
    steps:
      "1. Transfer $100 from A to B\n2. Open transaction history of both accounts.",
    expected: "A shows a $100 debit and B shows a $100 credit.",
  },
  {
    id: "TC_BP_001",
    title: "Verify bill payment with valid details",
    type: "Positive",
    steps:
      "1. Click Bill Pay\n2. Enter valid payee details and matching account numbers\n3. Enter 50\n4. Select From Account\n5. Click Send Payment.",
    expected: "Payment completes successfully with confirmation details.",
  },
  {
    id: "TC_BP_002",
    title: "Verify bill payment with all empty fields",
    type: "Negative",
    steps:
      "1. Open Bill Pay\n2. Leave payee and amount fields empty\n3. Click Send Payment.",
    expected: "Required-field validation messages appear.",
  },
  {
    id: "TC_BP_003",
    title: "Verify bill payment without payee name",
    type: "Negative",
    steps:
      "1. Enter valid bill details except Payee Name\n2. Click Send Payment.",
    expected: "Payee Name required validation appears.",
  },
  {
    id: "TC_BP_004",
    title: "Verify bill payment without address",
    type: "Negative",
    steps: "1. Enter valid bill details except Address\n2. Click Send Payment.",
    expected: "Address required validation appears.",
  },
  {
    id: "TC_BP_005",
    title: "Verify invalid payee phone number",
    type: "Negative",
    steps:
      "1. Enter valid details\n2. Enter phone number ABC123\n3. Click Send Payment.",
    expected: "Invalid phone is rejected if format validation is required.",
  },
  {
    id: "TC_BP_006",
    title: "Verify account number mismatch",
    type: "Negative",
    steps:
      "1. Enter Account Number 987654 and Verify Account 987655\n2. Enter remaining valid details\n3. Click Send Payment.",
    expected: "Account number mismatch validation appears.",
  },
  {
    id: "TC_BP_007",
    title: "Verify invalid payee account number",
    type: "Negative",
    steps:
      "1. Enter ABCDEF in Account Number and Verify Account\n2. Enter remaining valid details\n3. Click Send Payment.",
    expected: "Non-numeric account number is rejected.",
  },
  {
    id: "TC_BP_008",
    title: "Verify bill payment without amount",
    type: "Negative",
    steps:
      "1. Enter valid payee details\n2. Leave Amount empty\n3. Click Send Payment.",
    expected: "Amount required validation appears.",
  },
  {
    id: "TC_BP_009",
    title: "Verify bill payment with zero amount",
    type: "Boundary",
    steps: "1. Enter valid payee details\n2. Enter 0\n3. Click Send Payment.",
    expected: "Zero amount payment is rejected.",
  },
  {
    id: "TC_BP_010",
    title: "Verify bill payment with negative amount",
    type: "Negative",
    steps: "1. Enter valid payee details\n2. Enter -50\n3. Click Send Payment.",
    expected: "Negative amount is rejected without affecting balance.",
  },
  {
    id: "TC_BP_011",
    title: "Verify bill payment with alphabetic amount",
    type: "Negative",
    steps: "1. Enter valid payee details\n2. Enter ABC\n3. Click Send Payment.",
    expected: "Invalid amount validation appears.",
  },
  {
    id: "TC_BP_012",
    title: "Verify bill payment with insufficient funds",
    type: "Negative",
    steps:
      "1. Confirm source available balance is $1,000\n2. Enter valid payee details and amount 1500\n3. Click Send Payment.",
    expected: "Payment is rejected if overdrafts are not permitted.",
  },
  {
    id: "TC_BP_013",
    title: "Verify bill payment of exact available balance",
    type: "Boundary",
    steps:
      "1. Confirm available balance is $1,000\n2. Enter valid payee details and amount 1000\n3. Submit payment.",
    expected: "Payment succeeds if no minimum reserve or fee is required.",
  },
  {
    id: "TC_BP_014",
    title: "Verify minimum bill payment amount",
    type: "Boundary",
    steps:
      "1. Enter valid payee details and amount 0.01\n2. Click Send Payment.",
    expected: "Payment succeeds if one-cent payments are supported.",
  },
  {
    id: "TC_BP_015",
    title: "Verify bill payment with decimal amount",
    type: "Positive",
    steps:
      "1. Enter valid payee details and amount 50.75\n2. Click Send Payment.",
    expected: "Exactly $50.75 is deducted from selected account.",
  },
  {
    id: "TC_BP_016",
    title: "Verify balance after successful bill payment",
    type: "Positive",
    steps:
      "1. Record account balance\n2. Pay a $50 bill\n3. Open Accounts Overview\n4. Verify balance.",
    expected: "Account balance decreases by exactly $50.",
  },
  {
    id: "TC_BP_017",
    title: "Verify duplicate bill payment prevention",
    type: "Edge Case",
    steps:
      "1. Enter valid payment details\n2. Double-click Send Payment\n3. Check transaction history.",
    expected: "A single intended payment is not processed twice.",
  },
  {
    id: "TC_BP_018",
    title: "Verify bill payment transaction history",
    type: "Positive",
    steps:
      "1. Complete a valid bill payment\n2. Open Accounts Overview\n3. Select source account\n4. Check transaction history.",
    expected:
      "Bill payment appears as a debit with correct amount and description.",
  },
  {
    id: "TC_AO_001",
    title: "Verify Accounts Overview page",
    type: "Positive",
    steps:
      "1. Log in\n2. Click Accounts Overview\n3. Observe displayed information.",
    expected: "Account numbers, balances and available amounts appear.",
  },
  {
    id: "TC_AO_002",
    title: "Verify newly created account visibility",
    type: "Positive",
    steps: "1. Create a new bank account\n2. Click Accounts Overview.",
    expected: "New account appears in the account list.",
  },
  {
    id: "TC_AO_003",
    title: "Verify total account balance",
    type: "Positive",
    steps:
      "1. Open Accounts Overview\n2. Record all account balances\n3. Calculate sum\n4. Compare with displayed total.",
    expected: "Displayed total equals sum of individual balances.",
  },
  {
    id: "TC_AO_004",
    title: "Verify account details",
    type: "Positive",
    steps:
      "1. Open Accounts Overview\n2. Click an account number\n3. Observe Account Details.",
    expected:
      "Correct account number, type, balance and available balance appear.",
  },
  {
    id: "TC_AO_005",
    title: "Verify transaction history",
    type: "Positive",
    steps:
      "1. Open Accounts Overview\n2. Select account with transactions\n3. Observe Account Activity.",
    expected:
      "Transactions display dates, descriptions and debit/credit amounts.",
  },
  {
    id: "TC_AO_006",
    title: "Verify filtering transactions by month",
    type: "Positive",
    steps:
      "1. Open Account Activity\n2. Select month from Activity Period\n3. Click Go.",
    expected: "Only transactions belonging to selected month appear.",
  },
  {
    id: "TC_AO_007",
    title: "Verify credit transaction filter",
    type: "Positive",
    steps: "1. Open Account Activity\n2. Select Credit\n3. Click Go.",
    expected: "Only credit transactions appear.",
  },
  {
    id: "TC_AO_008",
    title: "Verify debit transaction filter",
    type: "Positive",
    steps: "1. Open Account Activity\n2. Select Debit\n3. Click Go.",
    expected: "Only debit transactions appear.",
  },
  {
    id: "TC_AO_009",
    title: "Verify filter with no matching transactions",
    type: "Edge Case",
    steps:
      "1. Open Account Activity\n2. Select month/type combination without transactions\n3. Click Go.",
    expected:
      "Empty results or an appropriate no-transactions message appears.",
  },
  {
    id: "TC_AO_010",
    title: "Verify individual transaction details",
    type: "Positive",
    steps:
      "1. Open Account Activity\n2. Click a transaction description/link\n3. Observe transaction details.",
    expected:
      "Correct transaction ID, date, description, type and amount appear.",
  },
  {
    id: "TC_AO_011",
    title: "Verify search using valid transaction ID",
    type: "Positive",
    steps:
      "1. Record existing transaction ID\n2. Click Find Transactions\n3. Select correct account\n4. Enter transaction ID\n5. Search.",
    expected: "Matching transaction appears.",
  },
  {
    id: "TC_AO_012",
    title: "Verify search using invalid transaction ID",
    type: "Negative",
    steps:
      "1. Open Find Transactions\n2. Select account\n3. Enter nonexistent transaction ID\n4. Search.",
    expected: "No matching transactions appear.",
  },
  {
    id: "TC_AO_013",
    title: "Verify search by transaction date",
    type: "Positive",
    steps:
      "1. Record existing transaction date\n2. Open Find Transactions\n3. Select account\n4. Enter date in required format\n5. Search.",
    expected: "Transactions matching specified date appear.",
  },
  {
    id: "TC_AO_014",
    title: "Verify search by valid date range",
    type: "Positive",
    steps:
      "1. Open Find Transactions\n2. Select account\n3. Enter valid start and end dates\n4. Search.",
    expected: "Transactions within selected date range appear.",
  },
  {
    id: "TC_AO_015",
    title: "Verify search with invalid date range",
    type: "Negative",
    steps:
      "1. Open Find Transactions and select account\n2. Enter From Date December 10, 2026 and To Date December 1, 2026 in the required format\n3. Search.",
    expected: "Reversed date range is rejected or clearly handled.",
  },
  {
    id: "TC_AO_016",
    title: "Verify search with same start and end date",
    type: "Boundary",
    steps:
      "1. Open Find Transactions\n2. Select account\n3. Enter same valid date in both date fields\n4. Search.",
    expected: "Transactions occurring on that date appear.",
  },
  {
    id: "TC_AO_017",
    title: "Verify search by transaction amount",
    type: "Positive",
    steps:
      "1. Complete a $100 transfer\n2. Open Find Transactions\n3. Select correct account\n4. Search by amount 100.",
    expected: "Matching $100 transactions appear.",
  },
  {
    id: "TC_AO_018",
    title: "Verify invalid date format",
    type: "Negative",
    steps:
      "1. Open Find Transactions\n2. Select account\n3. Enter invalid date 99-99-2026\n4. Search.",
    expected: "Invalid date validation appears.",
  },
  {
    id: "TC_AO_019",
    title: "Verify account overview after page refresh",
    type: "Edge Case",
    steps:
      "1. Complete a transaction\n2. Open Accounts Overview\n3. Refresh page.",
    expected: "Latest correct account balances persist.",
  },
  {
    id: "TC_AO_020",
    title: "Verify access to Accounts Overview without login",
    type: "Security",
    steps:
      "1. Log out\n2. Open https://parabank.parasoft.com/parabank/overview.htm directly.",
    expected: "User is redirected to authentication or denied access.",
  },
  {
    id: "TC_E2E_001",
    title: "Complete banking workflow",
    type: "End-to-End",
    steps:
      "Register, log out and log in. Open savings. Check funding. Transfer $100. Pay Electricity Services $50. Verify balances and history. Search by transaction ID. Log out.",
    expected:
      "Both operations reconcile, search returns the matching entry and the session ends.",
  },
  {
    id: "TC_EXT_001",
    title: "Conserve combined balance",
    steps: "Sum A and B. Transfer $12.34 from A to B. Recalculate the sum.",
    expected: "Combined balance is unchanged.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_002",
    title: "Reject transfer without posting",
    steps:
      "Record both histories. Submit a negative transfer. Compare both histories.",
    expected: "No debit or credit is posted.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_003",
    title: "Reject bill without deduction",
    steps:
      "Record balance. Submit mismatched payee account numbers. Refresh overview.",
    expected: "Payment fails and balance is unchanged.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_004",
    title: "Persist balances across login",
    steps: "Transfer $10. Sign out and back in. Read balances.",
    expected: "Both updated balances persist.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_005",
    title: "Reconcile consecutive decimals",
    steps: "Transfer $0.10 then $0.20. Read both balances.",
    expected: "Exactly $0.30 moves.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_006",
    title: "Debit selected account",
    steps: "Select B for a $1 bill. Inspect both accounts.",
    expected: "Only B loses $1.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_007",
    title: "Match submitted transaction",
    steps: "Pay $12.34. Follow the debit link. Compare details.",
    expected: "Payee and amount match.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_008",
    title: "Trim monetary whitespace",
    steps: "Submit a transfer of 1.00 with surrounding spaces. Check balances.",
    expected: "Exactly $1 moves.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_009",
    title: "Retain consecutive entries",
    steps: "Transfer $2 then pay $3. Open history for A.",
    expected: "Both debits appear once.",
    type: "Risk-based",
  },
  {
    id: "TC_EXT_010",
    title: "Select third account",
    steps: "Open C. Transfer $1 from A to C. Compare all balances.",
    expected: "C gains $1 and B is unchanged.",
    type: "Risk-based",
  },
  {
    id: "TC_API_001",
    module: "accounts",
    title: "Read account details",
    type: "Positive",
    steps:
      "Register a fictional customer and read the checking account.\nRetrieve the source account by ID. Compare balance with the account list.",
    expected: "Both views agree on balance and owner.",
    smoke: true,
    priority: "Critical",
  },
  {
    id: "TC_API_002",
    module: "accounts",
    title: "Create savings account",
    type: "Positive",
    steps:
      "Register a fictional customer and read the checking account.\nRequest account type 1. Fetch the new account.",
    expected: "A distinct savings account exists.",
    smoke: false,
    priority: "High",
  },
  {
    id: "TC_API_003",
    module: "accounts",
    title: "Reconcile initial deposit",
    type: "Boundary",
    steps:
      "Register a fictional customer and read the checking account.\nOpen savings. Compare the source deduction with the new balance.",
    expected: "The positive opening deposit is conserved exactly.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_004",
    module: "transfer",
    title: "Transfer between accounts",
    type: "Positive",
    steps:
      "Register a fictional customer and read the checking account.\nOpen savings. Send $10. Compare both balances.",
    expected: "The service confirms a $10 debit and credit.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_005",
    module: "transfer",
    title: "Check paired postings",
    type: "Positive",
    steps:
      "Register a fictional customer and read the checking account.\nOpen savings. Send $3.21. Read both histories.",
    expected: "One matching debit and credit appear.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_006",
    module: "transfer",
    title: "Reject negative transfer",
    type: "Negative",
    steps:
      "Register a fictional customer and read the checking account.\nOpen savings. Submit -$1. Check balances and history.",
    expected: "A client error prevents posting.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_007",
    module: "billpay",
    title: "Verify bill receipt",
    type: "Positive",
    steps:
      "Register a fictional customer and read the checking account.\nPay $5.25. Inspect receipt and checking balance.",
    expected: "Payee, amount, source and deduction agree.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_008",
    module: "billpay",
    title: "Reject negative bill",
    type: "Negative",
    steps:
      "Register a fictional customer and read the checking account.\nSubmit -$2. Compare balance and history.",
    expected: "The payment is rejected without a credit.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_009",
    module: "transactions",
    title: "Read transfer history",
    type: "Positive",
    steps:
      "Register a fictional customer and read the checking account.\nOpen savings. Transfer $4.56. Inspect the source history.",
    expected: "A dated debit is present.",
    smoke: false,
    priority: "Critical",
  },
  {
    id: "TC_API_010",
    module: "transactions",
    title: "Filter by amount",
    type: "Positive",
    steps:
      "Register a fictional customer.\nOpen savings and transfer $100.\nSign out and sign back in through HTTP.\nRead the first account ID.\nSearch its history by amount 100.00 and check every row.",
    expected:
      "HTTP 200 and a nonempty JSON array. All amounts equal $100 and every account ID matches.",
    smoke: true,
    priority: "Critical",
  },
  {
    id: "TC_INT_001",
    title: "Verify registered identity",
    steps:
      "Register through the UI. Retrieve the owner via the account and customer services.",
    expected: "The service returns the registered first and last names.",
    module: "registration",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_002",
    title: "Read UI checking account via REST",
    steps: "Open checking in the UI. Query the returned ID.",
    expected: "The owner and checking type match.",
    module: "accounts",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_003",
    title: "Read UI savings account via REST",
    steps: "Open savings in the UI. Query the returned ID.",
    expected: "The owner and savings type match.",
    module: "accounts",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_004",
    title: "Reconcile a UI transfer",
    steps:
      "Transfer $12.34 through the UI. Compare REST balances with the original balances.",
    expected: "Checking loses exactly $12.34 and savings gains it.",
    module: "transfer",
    type: "Integration",
    smoke: true,
  },
  {
    id: "TC_INT_005",
    title: "Verify an API transfer in the UI",
    steps: "Transfer $5.67 via REST. Open Accounts Overview.",
    expected: "Both displayed balances reflect the transfer.",
    module: "transfer",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_006",
    title: "Locate a UI bill via REST",
    steps: "Pay $8.91 in the UI. Read the source transactions via REST.",
    expected: "A matching payee debit appears once.",
    module: "billpay",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_007",
    title: "Compare account lists",
    steps:
      "Create a second account in the UI. Compare every displayed balance to the service.",
    expected: "The IDs and balances agree.",
    module: "overview",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_008",
    title: "Compare activity with the REST ledger",
    steps:
      "Transfer $6.54 in the UI. Read the activity links and service transaction IDs.",
    expected: "Both lists contain exactly the same IDs.",
    module: "history",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_009",
    title: "Check rejected payment via REST",
    steps:
      "Submit mismatched payee numbers in the UI. Read the REST balance and history again.",
    expected: "No money moves and no transaction is added.",
    module: "billpay",
    type: "Integration",
    smoke: false,
  },
  {
    id: "TC_INT_010",
    title: "Reconcile the complete workflow",
    steps:
      "Open savings. Transfer $10 through the UI. Pay $5 through REST. Compare both sources and log out.",
    expected: "The net reduction is $5 and both account totals agree.",
    module: "e2e",
    type: "Integration",
    smoke: false,
  },
];
module.exports = { createCustomer, payee, cases };
