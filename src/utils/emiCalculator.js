/**
 * EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 * where r = monthly interest rate, n = tenure in months
 */
function calculateEMI(principal, annualRate, tenureMonths) {
  if (annualRate === 0) return parseFloat((principal / tenureMonths).toFixed(2));
  const r = annualRate / 12 / 100;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  return parseFloat(emi.toFixed(2));
}

/**
 * Given EMI amount, back-calculate the required tenure in months.
 * Finds the smallest n where EMI(n) ≤ provided emiAmount
 * (meaning the loan is payable within n months at that EMI).
 */
function calculateTenure(principal, annualRate, emiAmount) {
  if (annualRate === 0) return Math.ceil(principal / emiAmount);
  const r = annualRate / 12 / 100;
  const monthlyInterest = principal * r;
  // EMI must at least cover the very first month's interest
  if (emiAmount <= monthlyInterest) return null;

  for (let n = 1; n <= 600; n++) {
    if (calculateEMI(principal, annualRate, n) <= emiAmount) return n;
  }
  return null;
}

/**
 * Generate full amortisation schedule starting from startDate.
 * Stops early if balance reaches 0 before tenureMonths (happens when
 * user-provided emiAmount > theoretical EMI for that tenure).
 */
function generateSchedule(principal, annualRate, tenureMonths, emiAmount, startDate) {
  const schedule = [];
  let balance = principal;
  const r = annualRate / 12 / 100;

  for (let i = 1; i <= tenureMonths; i++) {
    if (balance <= 0) break;

    const interestForMonth = parseFloat((balance * r).toFixed(2));
    const isLastPayment = i === tenureMonths || balance + interestForMonth <= emiAmount;

    const principalForMonth = isLastPayment
      ? balance
      : parseFloat((emiAmount - interestForMonth).toFixed(2));

    const amount = isLastPayment
      ? parseFloat((principalForMonth + interestForMonth).toFixed(2))
      : emiAmount;

    const closingBalance = parseFloat((balance - principalForMonth).toFixed(2));

    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i);

    schedule.push({
      emiNumber: i,
      dueDate,
      amount,
      principal: principalForMonth,
      interest: interestForMonth,
      outstandingBalance: closingBalance < 0 ? 0 : closingBalance,
      status: 'pending',
      paidDate: null,
      remarks: '',
    });

    balance = closingBalance < 0 ? 0 : closingBalance;
  }
  return schedule;
}

module.exports = { calculateEMI, calculateTenure, generateSchedule };
